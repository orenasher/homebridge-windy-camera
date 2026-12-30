'use strict';

const fs = require('fs');
const path = require('path');
const { normalize } = require('./lib/config');
const { fetchWeather } = require('./lib/weather');
const { capture } = require('./lib/capture');
const { radarHit } = require('./lib/radarcheck');
const { imsHit } = require('./lib/ims');
const { WindyCameraDelegate } = require('./lib/camera');
const { t } = require('./lib/i18n');
const { CUSTOM_CITY_LABEL } = require('./lib/cities');

const PLUGIN_NAME = 'homebridge-windy-camera';
const PLATFORM_NAME = 'WindyCamera';

// tiny dark 320x220 JPEG placeholder served until the first radar frame exists
const PLACEHOLDER_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgQEBMQExYWFhYWFhoYGhsbGxoaGhobGxsdHR0iIiIdHR0bGx0dICAiIiUmJSMjIiMmJigoKDAwLi44ODpFRVP/xABNAAEBAAAAAAAAAAAAAAAAAAAABwEBAQEAAAAAAAAAAAAAAAAAAAMEEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgA3AFAAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8Ak4DWgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//9k=',
  'base64');

class LocationInstance {
  constructor(log, config, api, opts) {
    this.opts = opts || {};
    this.log = this.opts.label ? prefixLog(log, this.opts.label) : log;
    this.api = api;
    this.hap = api.hap;
    this.cfg = normalize(config);
    this.cachedAccessories = new Map();
    this.weather = null;
    this.capturing = false;
    this.timers = [];
    this.sensorServices = {};
    this.stopped = false;

    const base = path.join(api.user.storagePath(), 'windy-camera');
    // A relative image path is kept inside the Homebridge storage folder.
    const custom = this.opts.folder ? '' : this.cfg.imagePath;
    this.imagePath = this.opts.folder ? path.join(base, this.opts.folder, 'rain.jpg')
      : !custom ? path.join(base, 'rain.jpg')
      : path.isAbsolute(custom) ? custom : path.join(api.user.storagePath(), custom);
    this.tr = (k, a) => t(this.cfg.language, k, a);
    this.cfg.notes.forEach((n) => this.log.warn(this.tr(n)));

    if (!api.hap || !api.hap.CameraController) {
      this.log.error(this.tr('oldHap'));
      return;
    }
    try { fs.mkdirSync(path.dirname(this.imagePath), { recursive: true }); } catch (e) { /* ignore */ }

    this.uuidCamera = this.hap.uuid.generate(`${PLUGIN_NAME}:camera:${this.cfg.name}`);
    this.uuidSensors = this.hap.uuid.generate(`${PLUGIN_NAME}:sensors:${this.cfg.name}`);
    this.uuids = [this.uuidCamera, this.uuidSensors];
    this.anim = { time: 0 };
    this.delegate = new WindyCameraDelegate(this.hap, this.log, this.cfg, () => this.currentImage(), () => this.framesInfo());

    api.on('didFinishLaunching', () => this.start());
    api.on('shutdown', () => this.shutdown());
  }

  // Homebridge restores cached bridged accessories here (sensors, and the camera in "bridged" mode).
  configureAccessory(accessory) {
    this.cachedAccessories.set(accessory.UUID, accessory);
    if (accessory.UUID === this.uuidCamera && this.delegate && this.cfg.mode === 'bridged') {
      accessory.configureController(this.delegate.controller);
    }
  }

  currentImage() {
    if (fs.existsSync(this.imagePath)) return this.imagePath;
    return this.placeholderPath();
  }

  // Animated radar loop (frames written by capture.js); null -> the live view shows the still picture.
  framesInfo() {
    if (!this.cfg.map.animation) return null;
    try {
      const dir = path.join(path.dirname(this.imagePath), 'frames');
      const j = JSON.parse(fs.readFileSync(path.join(dir, 'frames.json'), 'utf8'));
      if (!j.count || Date.now() - j.written > 3 * 3600 * 1000 || !fs.existsSync(path.join(dir, 'f0.jpg'))) return null;
      return { pattern: path.join(dir, 'f%d.jpg'), fps: j.fps || this.cfg.map.animationFps, count: j.count };
    } catch (e) { return null; }
  }

  placeholderPath() {
    const p = path.join(path.dirname(this.imagePath), 'placeholder.jpg');
    if (!fs.existsSync(p)) { try { fs.writeFileSync(p, PLACEHOLDER_JPEG); } catch (e) { /* ignore */ } }
    return p;
  }

  start() {
    this.setupCamera();
    this.setupSensors();
    this.legacyCheck();

    if (!this.cfg.chromiumPath) {
      this.log.warn(this.tr('noChromium'));
    }
    this.log.info(this.tr('ready', { where: this.cfg.locationName || this.cfg.cityLabel, lat: this.cfg.lat, lon: this.cfg.lon, q: this.cfg.image.quality, w: this.cfg.image.width, h: this.cfg.image.height, s: Math.round(this.cfg.captureIntervalMs / 1000) }));

    if (this.cfg.weather.enabled) {
      this.refreshWeather().finally(() => this.scheduleCapture(500));
      this.scheduleWeather();
    } else {
      this.scheduleCapture(500);
    }
  }

  // ---------- accessories ----------
  setupCamera() {
    if (this.cfg.mode === 'bridged') {
      let acc = this.cachedAccessories.get(this.uuidCamera);
      if (!acc) {
        acc = new this.api.platformAccessory(this.cfg.name, this.uuidCamera, this.hap.Categories.IP_CAMERA);
        acc.configureController(this.delegate.controller);
        this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [acc]);
      }
      this.fillInfo(acc);
      this.log.info(this.tr('bridged'));
      return;
    }
    // external (unbridged) accessory - default. Paired separately with the same PIN as the bridge.
    const stale = this.cachedAccessories.get(this.uuidCamera);
    if (stale) this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [stale]);
    const acc = new this.api.platformAccessory(this.cfg.name, this.uuidCamera, this.hap.Categories.IP_CAMERA);
    acc.configureController(this.delegate.controller);
    this.fillInfo(acc);
    this.api.publishExternalAccessories(PLUGIN_NAME, [acc]);
    this.log.info(this.tr('external'));
  }

  fillInfo(acc) {
    const { Service, Characteristic } = this.hap;
    const info = acc.getService(Service.AccessoryInformation) || acc.addService(Service.AccessoryInformation);
    info.setCharacteristic(Characteristic.Manufacturer, 'homebridge-windy-camera')
      .setCharacteristic(Characteristic.Model, 'Windy Radar Camera')
      .setCharacteristic(Characteristic.SerialNumber, 'WINDY-' + this.uuidCamera.slice(0, 8));
  }

  setupSensors() {
    const s = this.cfg.sensors;
    const want = !this.opts.noSensors && ( s.rain || s.temperature || s.humidity || s.rainSoon || s.storm || s.windy || s.uvHigh);
    const cached = this.cachedAccessories.get(this.uuidSensors);
    if (!want) {
      if (cached) this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [cached]);
      return;
    }
    const { Service, Characteristic } = this.hap;
    const acc = cached || new this.api.platformAccessory(this.cfg.name + ' Sensors', this.uuidSensors, this.hap.Categories.SENSOR);
    this.fillInfoGeneric(acc, 'Windy Weather Sensors', 'WINDY-S-' + this.uuidSensors.slice(0, 8));

    const kinds = {
      motion: [Service.MotionSensor, 'MotionDetected'],
      leak: [Service.LeakSensor, 'LeakDetected'],
      occupancy: [Service.OccupancySensor, 'OccupancyDetected'],
      contact: [Service.ContactSensor, 'ContactSensorState'],
    };
    const wanted = new Set();
    const ensure = (type, name, subtype) => {
      if (this.opts.label) name = `${name} – ${this.opts.label}`; // extra cameras: keep their sensors apart from the main ones
      wanted.add(subtype);
      let svc = acc.getServiceById(type, subtype);
      if (!svc) svc = acc.addService(type, name, subtype);
      svc.setCharacteristic(Characteristic.Name, name);
      try { svc.setCharacteristic(Characteristic.ConfiguredName, name); } catch (e) { /* optional */ }
      return svc;
    };

    if (s.rain) {
      const [type, charName] = kinds[s.rainType];
      const svc = ensure(type, s.rainName, 'rain-' + s.rainType);
      this.sensorServices.rain = { svc, charName };
    }
    // extra on/off sensors use the same HomeKit sensor type as the rain sensor
    [['rainSoon', 'soon'], ['storm', 'storm'], ['windy', 'wind'], ['uvHigh', 'uv']].forEach(([key, id]) => {
      if (!s[key]) return;
      const [type, charName] = kinds[s.rainType];
      this.sensorServices[key] = { svc: ensure(type, s[key + 'Name'], id + '-' + s.rainType), charName };
    });
    if (s.temperature) {
      const svc = ensure(Service.TemperatureSensor, s.temperatureName, 'temp');
      svc.getCharacteristic(Characteristic.CurrentTemperature).setProps({ minValue: -50, maxValue: 70 });
      this.sensorServices.temp = svc;
    }
    if (s.humidity) {
      this.sensorServices.hum = ensure(Service.HumiditySensor, s.humidityName, 'hum');
    }
    // remove services that are no longer wanted (e.g. user switched sensor type)
    acc.services.slice().forEach((svc) => {
      if (svc.UUID === Service.AccessoryInformation.UUID) return;
      if (svc.subtype && !wanted.has(svc.subtype)) acc.removeService(svc);
    });

    if (!cached) this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [acc]);
    else this.api.updatePlatformAccessories([acc]);
    this.sensorAccessory = acc;
  }

  fillInfoGeneric(acc, model, serial) {
    const { Service, Characteristic } = this.hap;
    const info = acc.getService(Service.AccessoryInformation) || acc.addService(Service.AccessoryInformation);
    info.setCharacteristic(Characteristic.Manufacturer, 'homebridge-windy-camera')
      .setCharacteristic(Characteristic.Model, model)
      .setCharacteristic(Characteristic.SerialNumber, serial);
  }

  updateSensors() {
    if (!this.weather) return;
    const { Characteristic } = this.hap;
    const cur = this.weather.current;
    const setBool = (entry, on) => {
      if (!entry) return;
      let value;
      if (entry.charName === 'ContactSensorState') value = on ? Characteristic.ContactSensorState.CONTACT_NOT_DETECTED : Characteristic.ContactSensorState.CONTACT_DETECTED;
      else if (entry.charName === 'LeakDetected') value = on ? Characteristic.LeakDetected.LEAK_DETECTED : Characteristic.LeakDetected.LEAK_NOT_DETECTED;
      else if (entry.charName === 'OccupancyDetected') value = on ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED;
      else value = !!on;
      entry.svc.updateCharacteristic(Characteristic[entry.charName], value);
    };
    setBool(this.sensorServices.rain, cur.raining);
    setBool(this.sensorServices.rainSoon, cur.rainSoon);
    setBool(this.sensorServices.storm, cur.storm);
    setBool(this.sensorServices.windy, cur.windy);
    setBool(this.sensorServices.uvHigh, cur.uvHigh);
    if (this.sensorServices.temp) this.sensorServices.temp.updateCharacteristic(Characteristic.CurrentTemperature, cur.temp);
    if (this.sensorServices.hum) this.sensorServices.hum.updateCharacteristic(Characteristic.CurrentRelativeHumidity, cur.humidity);
  }

  // The weather is not known: show "No Response" instead of an old (or guessed) reading. The next good reading clears it.
  sensorsUnknown() {
    const { Characteristic, HapStatusError, HAPStatus } = this.hap;
    const fail = () => new HapStatusError(HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    for (const [key, entry] of Object.entries(this.sensorServices)) {
      if (key === 'temp') entry.updateCharacteristic(Characteristic.CurrentTemperature, fail());
      else if (key === 'hum') entry.updateCharacteristic(Characteristic.CurrentRelativeHumidity, fail());
      else entry.svc.updateCharacteristic(Characteristic[entry.charName], fail());
    }
  }

  // ---------- weather + capture ----------
  // Next weather refresh: the normal interval, or (weather.fastRefresh) every few minutes while it rains / the model reports rain.
  scheduleWeather() {
    if (this.stopped) return;
    const w = this.cfg.weather;
    const active = w.fastRefresh && this.weatherActive;
    const mins = active ? w.fastRefreshMinutes : w.refreshMinutes;
    clearTimeout(this.weatherTimer);
    this.weatherTimer = setTimeout(async () => { await this.refreshWeather(); this.scheduleWeather(); }, mins * 60 * 1000);
  }

  async refreshWeather() {
    try {
      this.weather = await fetchWeather(this.cfg.lat, this.cfg.lon, this.cfg.weather, this.weather && this.weather.timezone);
      const c = this.weather.current;
      if (this.weather.fellBack && !this.fallbackWarned) { this.fallbackWarned = true; this.log.warn(this.tr('fallbackUsed')); }
      if (!this.weather.fellBack) this.fallbackWarned = false;
      // optional confirmation against the real radar (RainViewer): is there an echo near the location?
      let raw = !!c.raining;
      const modelRain = raw;
      const mm = Math.max(c.precipitation || 0, c.rain || 0, c.showers || 0);
      const mode = this.cfg.weather.rainConfirm;
      if (mode !== 'none') {
        const r = this.cfg.weather.radarSource === 'ims'
          ? await imsHit(this.cfg.lat, this.cfg.lon, this.cfg.weather.radarRadiusPx, this.cfg.weather.radarFrames)
          : await radarHit(this.cfg.lat, this.cfg.lon, this.cfg.weather.radarRadiusPx, undefined, this.cfg.weather.radarFrames);
        if (r) {
          raw = mode === 'radarOnly' ? r.hit : (raw && r.hit);
          // light rain the radar cannot see: the model reports at least lightRainMm, so it counts without an echo
          const lm = this.cfg.weather.lightRainMm;
          if (!raw && mode === 'radar' && lm > 0 && modelRain && mm >= lm) raw = true;
          c.radarHit = r.hit;
          this.radarCheckWarned = false;
          if (this.cfg.debug) this.log.info(this.tr('radarCheck', { h: r.hit, t: r.frameTime, r: raw }));
        } else if (!this.radarCheckWarned) { this.radarCheckWarned = true; this.log.warn(this.tr('radarCheckFail')); }
      }
      // Rain must be seen in N consecutive readings before the sensor turns on (filters one-off model "showers").
      // It turns off after rainHoldReadings dry readings in a row (1 = right away; 2-3 keeps it on between scattered showers).
      this.rainStreak = raw ? (this.rainStreak || 0) + 1 : 0;
      this.dryStreak = raw ? 0 : (this.dryStreak || 0) + 1;
      if (raw && this.rainStreak >= (this.cfg.weather.rainConfirmReadings || 1)) this.rainOn = true;
      else if (!raw && this.dryStreak >= (this.cfg.weather.rainHoldReadings || 1)) this.rainOn = false;
      this.weatherActive = !!(raw || this.rainOn || modelRain || mm > 0 || c.radarHit);
      c.rainingRaw = raw;
      c.raining = !!this.rainOn;
      this.log.info(this.tr('weather', { t: c.temp, h: c.humidity, c: c.weatherCode, r: c.raining, w: raw, p: Math.max(c.precipitation || 0, c.rain || 0, c.showers || 0), d: c.radarHit }));
      this.updateSensors();
    } catch (e) {
      this.log.warn(this.tr('weatherFail', e.message));
      if (this.weather && Date.now() - this.weather.fetchedAt > 3 * 3600 * 1000) {
        this.log.warn(this.tr('weatherOld'));
        this.weather = null;
      }
      if (!this.weather) this.sensorsUnknown();
    }
  }

  scheduleCapture(delay) {
    if (this.stopped) return;
    const t = setTimeout(async () => {
      await this.doCapture();
      this.scheduleCapture(this.cfg.captureIntervalMs);
    }, delay);
    this.timers.push(t);
  }

  async doCapture() {
    if (this.capturing || this.stopped) return;
    this.capturing = true;
    try {
      const fresh = this.weather && Date.now() - this.weather.fetchedAt < 3 * 3600 * 1000 ? this.weather : null;
      await capture(this.cfg, fresh, this.imagePath, undefined, {
        anim: this.anim,
        onRadarFail: (m) => { if (!this.radarWarned) { this.radarWarned = true; this.log.warn(this.tr('radarFail', m)); } },
        onAnimFail: (m) => { if (!this.animWarned) { this.animWarned = true; this.log.warn(this.tr('animFail', m)); } },
      });
      const fi = this.framesInfo();
      if (fi && !this.animAnnounced) { this.animAnnounced = true; this.log.info(this.tr('animReady', { n: fi.count })); }
      if (this.cfg.debug) this.log.info('Radar frame updated');
    } catch (e) {
      this.log.warn(e && e.code === 'NO_TILES' ? this.tr('noTiles') : this.tr('captureFail', e.message));
    } finally {
      this.capturing = false;
    }
  }

  // Detects the pieces left by v1.x (camera-ui injection hook) that are no longer needed.
  legacyCheck() {
    try {
      const dir = '/etc/hb-service/homebridge/prestart.d';
      if (!fs.existsSync(dir)) return;
      const hits = fs.readdirSync(dir).filter((f) => {
        try { return /windy-camera|inject-camera/.test(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { return false; }
      });
      if (hits.length) {
        this.log.warn(this.tr('legacy', hits.map((h) => path.join(dir, h)).join(', ')));
      }
    } catch (e) { /* ignore */ }
  }

  shutdown() {
    this.stopped = true;
    this.timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
    clearTimeout(this.weatherTimer);
    if (this.delegate) this.delegate.shutdown();
  }
}

// Logger wrapper that tags every line of an extra location / close-up camera.
function prefixLog(log, label) {
  const wrap = (fn) => (...a) => { if (typeof a[0] === 'string') a[0] = `[${label}] ${a[0]}`; else a.unshift(`[${label}]`); return fn.apply(log, a); };
  const f = wrap(log.info ? log.info.bind(log) : log);
  f.info = wrap(log.info.bind(log)); f.warn = wrap(log.warn.bind(log)); f.error = wrap(log.error.bind(log)); f.debug = log.debug ? wrap(log.debug.bind(log)) : f.info;
  return f;
}

const MAX_EXTRA = 3;
const MAP_STYLES = ['satellite', 'streets', 'voyager', 'dark', 'topo'];
// A camera may use its own map style; empty / unknown = same as the main camera.
const mapWithStyle = (baseMap, style) => (MAP_STYLES.includes(style) ? Object.assign({}, baseMap, { style }) : baseMap);
const num = (v, d, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

// The platform: the main location plus (optionally) a close-up camera and up to 3 extra locations.
// Every one of them is a LocationInstance with its own camera, picture folder and (extra locations only) sensors.
class WindyCameraPlatform {
  constructor(log, config, api) {
    this.api = api;
    this.instances = [];
    const raw = config || {};
    const base = Object.assign({}, raw);
    delete base.closeUp; delete base.extraLocations;
    const main = new LocationInstance(log, base, api, {});
    this.instances.push(main);
    if (!api.hap || !api.hap.CameraController) return;

    const z = (main.cfg.windy && main.cfg.windy.zoom) || 9;
    const cu = raw.closeUp || {};
    if (cu.enabled) {
      const he = main.cfg.language === 'he';
      const c = Object.assign({}, base, {
        map: mapWithStyle(base.map, cu.mapStyle),
        name: cu.name || (base.name || 'Rain Radar') + (he ? ' – קרוב' : ' – Close-up'),
        zoom: Math.round(num(cu.zoom, Math.min(12, z + 3), 3, 12)),
        captureIntervalMs: Math.round(num(cu.captureIntervalMs, main.cfg.captureIntervalMs, 30000, 3600000)),
      });
      this.instances.push(new LocationInstance(log, c, api, { folder: 'closeup', label: he ? 'קרוב' : 'Close-up', noSensors: !cu.sensors }));
    }
    (Array.isArray(raw.extraLocations) ? raw.extraLocations : []).slice(0, MAX_EXTRA).forEach((loc, i) => {
      if (!loc || typeof loc !== 'object') return;
      const c = Object.assign({}, base, loc, {
        name: loc.name || `${base.name || 'Rain Radar'} ${i + 2}`,
        city: loc.city || CUSTOM_CITY_LABEL, lat: loc.lat, lon: loc.lon, locationName: loc.locationName,
      });
      if (!loc.city && !(Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lon)))) {
        this.skipped = true;
        log.warn(`[${c.name}] extra location needs a city or lat/lon - skipped / למיקום הנוסף חסרה עיר או קואורדינטות - מדלג`);
        return;
      }
      c.map = mapWithStyle(base.map, loc.mapStyle);
      c.zoom = Math.round(num(loc.zoom, z, 3, 12));
      c.captureIntervalMs = Math.round(num(loc.captureIntervalMs, main.cfg.captureIntervalMs, 30000, 3600000));
      if (loc.sensors === false) c.sensors = { rain: false, temperature: false, humidity: false };
      this.instances.push(new LocationInstance(log, c, api, { folder: 'loc' + (i + 2), label: c.name }));
    });
    api.on('didFinishLaunching', () => this.cleanup());
  }

  // Cached accessories go to the instance that owns their UUID; leftovers (a removed location) are unregistered.
  configureAccessory(accessory) {
    const owner = this.instances.find((i) => i.uuids && i.uuids.includes(accessory.UUID));
    if (owner) owner.configureAccessory(accessory);
    else (this.orphans = this.orphans || []).push(accessory);
  }

  // Shows "No Response" for accessories that are kept but that nothing controls right now.
  noResponse(accessory) {
    const { Service, HapStatusError, HAPStatus } = this.api.hap;
    const fail = () => new HapStatusError(HAPStatus.SERVICE_COMMUNICATION_FAILURE);
    for (const service of accessory.services) {
      if (service.UUID === Service.AccessoryInformation.UUID) continue;
      for (const c of service.characteristics || []) {
        if (c.displayName === 'Name' || c.displayName === 'Configured Name') continue;
        c.onGet(() => { throw fail(); });
        c.onSet(() => { throw fail(); });
        c.updateValue(fail());
      }
    }
  }

  cleanup() {
    if (this.orphans && this.orphans.length) {
      // A mistake in the settings of one location must not remove its sensors (and their rooms and automations).
      if (this.skipped) {
        this.instances[0].log.warn(`${this.orphans.length} accessories were kept because an extra location was skipped. Fix its city or lat/lon and restart. / האביזרים נשמרו כי מיקום נוסף דולג. תקנו את העיר או הקואורדינטות והפעילו מחדש.`);
        this.orphans.forEach((a) => this.noResponse(a));
        return;
      }
      this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, this.orphans);
      this.orphans = [];
    }
  }
}

module.exports = (api) => {
  api.registerPlatform(PLATFORM_NAME, WindyCameraPlatform);
};
module.exports.WindyCameraPlatform = WindyCameraPlatform;
module.exports.LocationInstance = LocationInstance;
