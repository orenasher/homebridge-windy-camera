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
const { Ids } = require('./lib/ids');
const { CUSTOM_CITY_LABEL } = require('./lib/cities');

const PLUGIN_NAME = 'homebridge-windy-camera';
const PLATFORM_NAME = 'WindyCamera';

// tiny dark 320x220 JPEG placeholder served until the first radar frame exists
const PLACEHOLDER_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgQEBMQExYWFhYWFhoYGhsbGxoaGhobGxsdHR0iIiIdHR0bGx0dICAiIiUmJSMjIiMmJigoKDAwLi44ODpFRVP/xABNAAEBAAAAAAAAAAAAAAAAAAAABwEBAQEAAAAAAAAAAAAAAAAAAAMEEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgA3AFAAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8Ak4DWgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//9k=',
  'base64');

// An error text that is safe for the log: addresses in it (such as the Windy map) hold the exact location.
const safe = (e) => String((e && e.message) || e).replace(/\b(\w+:\/\/[^\s/?#"'`)]+)[^\s"'`)]*/g, '$1/…');

// The start of a name that fits in `max` bytes. A Hebrew letter is 2 bytes.
function fitName(name, max) {
  let out = '';
  for (const ch of name) { if (Buffer.byteLength(out + ch) > max) break; out += ch; }
  if (out === name) return name;
  const word = out.lastIndexOf(' '); // not in the middle of a word
  return (word > out.length / 2 ? out.slice(0, word) : out).trim();
}
const CAMERA_NAME_BYTES = 58; // a longer name does not fit in the network name of the camera, and it never appears in Home

class LocationInstance {
  constructor(log, config, api, opts) {
    this.opts = opts || {};
    this.log = this.opts.logLabel || this.opts.label ? prefixLog(log, this.opts.logLabel || this.opts.label) : log;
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

    // The name shown in Home. The identity never depends on it.
    const wantedName = this.opts.shownName || this.cfg.name;
    this.shownName = fitName(wantedName, CAMERA_NAME_BYTES);
    if (this.shownName !== wantedName) this.log.warn(this.tr('longName', CAMERA_NAME_BYTES));
    this.setIdentity(this.opts.identity || LocationInstance.identityOf(this.hap, this.cfg.name));
    this.anim = { time: 0 };
    this.delegate = new WindyCameraDelegate(this.hap, this.log, this.cfg, () => this.currentImage(), () => this.framesInfo());

    api.on('didFinishLaunching', () => this.start());
    api.on('shutdown', () => this.shutdown());
  }

  // The identity that versions up to 2.11.1 made from the camera name. Now only the start value: see lib/ids.js
  static identityOf(hap, name) {
    return { camera: hap.uuid.generate(`${PLUGIN_NAME}:camera:${name}`), sensors: hap.uuid.generate(`${PLUGIN_NAME}:sensors:${name}`) };
  }

  sensorsName() { return fitName(this.shownName, 64 - ' Sensors'.length) + ' Sensors'; }

  setIdentity(identity) {
    this.uuidCamera = identity.camera;
    this.uuidSensors = identity.sensors;
    this.uuids = [this.uuidCamera, this.uuidSensors];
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
    this.log.info(this.tr('ready', { q: this.cfg.image.quality, w: this.cfg.image.width, h: this.cfg.image.height, s: Math.round(this.cfg.captureIntervalMs / 1000) }));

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
        acc = new this.api.platformAccessory(this.shownName, this.uuidCamera, this.hap.Categories.IP_CAMERA);
        acc.configureController(this.delegate.controller);
        this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [acc]);
      }
      this.showName(acc, this.shownName);
      this.fillInfo(acc);
      this.log.info(this.tr('bridged'));
      return;
    }
    // external (unbridged) accessory - default. Paired separately with the same PIN as the bridge.
    const stale = this.cachedAccessories.get(this.uuidCamera);
    if (stale) this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [stale]);
    const acc = new this.api.platformAccessory(this.shownName, this.uuidCamera, this.hap.Categories.IP_CAMERA);
    acc.configureController(this.delegate.controller);
    this.fillInfo(acc);
    this.api.publishExternalAccessories(PLUGIN_NAME, [acc]);
    this.log.info(this.tr('external'));
  }

  // A new name in the settings: only the shown name of the existing accessory changes
  showName(acc, name) {
    if (acc.displayName === name) return;
    const { Service, Characteristic } = this.hap;
    acc.displayName = name;
    const info = acc.getService(Service.AccessoryInformation);
    if (info) info.setCharacteristic(Characteristic.Name, name);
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
    const acc = cached || new this.api.platformAccessory(this.sensorsName(), this.uuidSensors, this.hap.Categories.SENSOR);
    this.showName(acc, this.sensorsName());
    acc.context.windy = { key: this.opts.key || 'main', id: this.opts.id, camera: this.uuidCamera }; // finds its camera again if the saved identities are lost
    this.fillInfoGeneric(acc, 'Windy Weather Sensors', 'WINDY-S-' + this.uuidSensors.slice(0, 8));

    const kinds = {
      motion: [Service.MotionSensor, 'MotionDetected'],
      leak: [Service.LeakSensor, 'LeakDetected'],
      occupancy: [Service.OccupancySensor, 'OccupancyDetected'],
      contact: [Service.ContactSensor, 'ContactSensorState'],
    };
    // Still raining after a restart? Keep the last state until there are enough readings to change it.
    if (this.rainOn === undefined) this.rainOn = typeof acc.context.rainOn === 'boolean' ? acc.context.rainOn : this.lastRain(acc, kinds);
    const wanted = new Set();
    const ensure = (type, name, subtype) => {
      // extra cameras: keep their sensors apart from the main ones
      if (this.opts.label) name = `${name} - ${this.opts.label}`; // a plain hyphen: HomeKit does not accept a dash, and warned about it with the full name in the log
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

  // The last state the rain sensor showed in Home (saved by an older version)
  lastRain(acc, kinds) {
    for (const [kind, [type, charName]] of Object.entries(kinds)) {
      const svc = acc.getServiceById(type, 'rain-' + kind);
      if (svc) { const v = svc.getCharacteristic(this.hap.Characteristic[charName]).value; return v === true || v === 1; }
    }
    return false;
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
      if (this.sensorAccessory && this.sensorAccessory.context.rainOn !== c.raining) {
        this.sensorAccessory.context.rainOn = c.raining;
        this.api.updatePlatformAccessories([this.sensorAccessory]);
      }
      this.log.info(this.tr('weather', { t: c.temp, h: c.humidity, c: c.weatherCode, r: c.raining, w: raw, p: Math.max(c.precipitation || 0, c.rain || 0, c.showers || 0), d: c.radarHit }));
      this.updateSensors();
    } catch (e) {
      this.log.warn(this.tr('weatherFail', safe(e)));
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
        onRadarFail: (m) => { if (!this.radarWarned) { this.radarWarned = true; this.log.warn(this.tr('radarFail', safe(m))); } },
        onAnimFail: (m) => { if (!this.animWarned) { this.animWarned = true; this.log.warn(this.tr('animFail', safe(m))); } },
      });
      const fi = this.framesInfo();
      if (fi && !this.animAnnounced) { this.animAnnounced = true; this.log.info(this.tr('animReady', { n: fi.count })); }
      if (this.cfg.debug) this.log.info('Radar frame updated');
    } catch (e) {
      this.log.warn(e && e.code === 'NO_TILES' ? this.tr('noTiles') : this.tr('captureFail', safe(e)));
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
    if (!api.hap || !api.hap.CameraController) { this.instances.push(new LocationInstance(log, base, api, {})); return; }
    const he = raw.language === 'he';
    const mainName = normalize(base).name;

    // Every camera gets its saved identity, whatever its name is now
    const extra = (Array.isArray(raw.extraLocations) ? raw.extraLocations : []).slice(0, MAX_EXTRA)
      .map((loc, i) => ({ loc, i })).filter(({ loc }) => loc && typeof loc === 'object');
    const closeName = (raw.closeUp && raw.closeUp.name) || (base.name || 'Rain Radar') + (he ? ' – קרוב' : ' – Close-up');
    const locs = [{ key: 'main', name: mainName }];
    if (raw.closeUp && raw.closeUp.enabled) locs.push({ key: 'closeup', name: normalize({ ...base, name: closeName }).name });
    for (const { loc, i } of extra) {
      const at = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v).toFixed(4) : '');
      locs.push({ key: 'loc', id: loc.id ? String(loc.id) : undefined, slot: `loc${i + 2}`, name: normalize({ ...base, name: loc.name || `${base.name || 'Rain Radar'} ${i + 2}` }).name, place: loc.city || (at(loc.lat) && at(loc.lon) ? `${at(loc.lat)},${at(loc.lon)}` : '') });
    }
    this.ids = new Ids({ storagePath: api.user.storagePath(), configPath: api.user.configPath && api.user.configPath(), platform: PLATFORM_NAME, config: raw, mainName });
    const saved = this.ids.match(locs);
    this.locs = new Map(); // location -> its identity
    const used = new Set([...this.ids.others, ...[...saved.values()].map((e) => e.camera)]);
    for (const l of locs) {
      const e = saved.get(l);
      if (e) { this.locs.set(l, { camera: e.camera, sensors: e.sensors }); continue; }
      let identity = LocationInstance.identityOf(api.hap, l.name);
      // two locations with one name, or a name that another camera had before
      for (let n = 2; used.has(identity.camera); n++) identity = LocationInstance.identityOf(api.hap, `${l.name}#${n}`);
      used.add(identity.camera);
      this.locs.set(l, identity);
    }
    this.fresh = new Set(locs.filter((l) => !saved.has(l)));
    const optsOf = (l) => ({ key: l.key, id: l.id, identity: this.locs.get(l), loc: l });
    api.on('didFinishLaunching', () => this.recover()); // before the cameras start
    api.on('shutdown', () => this.ids.release());

    const main = new LocationInstance(log, base, api, optsOf(locs[0]));
    this.instances.push(main);

    const z = (main.cfg.windy && main.cfg.windy.zoom) || 9;
    const cu = raw.closeUp || {};
    if (cu.enabled) {
      const c = Object.assign({}, base, {
        map: mapWithStyle(base.map, cu.mapStyle),
        name: closeName,
        zoom: Math.round(num(cu.zoom, Math.min(12, z + 3), 3, 12)),
        captureIntervalMs: Math.round(num(cu.captureIntervalMs, main.cfg.captureIntervalMs, 30000, 3600000)),
      });
      this.instances.push(new LocationInstance(log, c, api, { ...optsOf(locs[1]), folder: 'closeup', label: he ? 'קרוב' : 'Close-up', noSensors: !cu.sensors }));
    }
    extra.forEach(({ loc, i }) => {
      const l = locs.find((x) => x.slot === `loc${i + 2}`);
      // for the log: never the name, because the settings screen used the typed address as the name
      const logLabel = `${he ? 'מיקום' : 'Location'} ${i + 2}`;
      const c = Object.assign({}, base, loc, {
        name: loc.name || `${base.name || 'Rain Radar'} ${i + 2}`,
        city: loc.city || CUSTOM_CITY_LABEL, lat: loc.lat, lon: loc.lon, locationName: loc.locationName,
      });
      if (!loc.city && !(Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lon)))) {
        this.skipped = true;
        log.warn(`[${logLabel}] extra location needs a city or lat/lon - skipped / למיקום הנוסף חסרה עיר או קואורדינטות - מדלג`);
        return;
      }
      c.map = mapWithStyle(base.map, loc.mapStyle);
      c.zoom = Math.round(num(loc.zoom, z, 3, 12));
      c.captureIntervalMs = Math.round(num(loc.captureIntervalMs, main.cfg.captureIntervalMs, 30000, 3600000));
      if (loc.sensors === false) c.sensors = { rain: false, temperature: false, humidity: false };
      // Until 2.11.1 the settings screen saved the typed address as the name. Homebridge writes camera names to its log.
      const isAddress = loc.name && loc.locationName && !loc.city && String(loc.name).trim() === String(loc.locationName).trim() && /[\d,]/.test(loc.name);
      const shownName = isAddress ? `${main.cfg.name} ${i + 2}` : undefined;
      this.instances.push(new LocationInstance(log, c, api, { ...optsOf(l), shownName, folder: 'loc' + (i + 2), label: c.name, logLabel }));
    });
    api.on('didFinishLaunching', () => this.cleanup());
  }

  // Cached accessories go to the instance that owns their UUID; leftovers (a removed location) are unregistered.
  configureAccessory(accessory) {
    const owner = this.instances.find((i) => i.uuids && i.uuids.includes(accessory.UUID));
    if (owner) owner.configureAccessory(accessory);
    else (this.orphans = this.orphans || []).push(accessory);
  }

  // Runs once at the start, before the cameras: finds accessories whose saved identity is missing, and saves all identities.
  recover() {
    const { Service, Characteristic } = this.api.hap;
    const orphans = this.orphans || [];
    const adopt = (inst, camera, sensors) => {
      const identity = { camera, sensors };
      this.locs.set(inst.opts.loc, identity);
      inst.setIdentity(identity);
      this.orphans = (this.orphans || []).filter((a) => {
        if (!inst.uuids.includes(a.UUID)) return true;
        inst.configureAccessory(a);
        return false;
      });
    };
    const lost = this.instances.filter((i) => i.opts.loc && this.fresh.has(i.opts.loc) && !i.cachedAccessories.size);
    for (const inst of lost) {
      // the saved identities were deleted: the sensors know which camera they belong to
      const a = orphans.find((x) => {
        const w = x.context && x.context.windy;
        return w && w.camera && w.key === inst.opts.key && (w.key !== 'loc' || (w.id && w.id === inst.opts.id));
      });
      if (a) { adopt(inst, a.context.windy.camera, a.UUID); continue; }
      if (inst.opts.key !== 'main') continue;
      // updated and renamed at the same time: the only camera left without an owner is this one
      const names = new Set();
      for (const x of orphans) {
        const info = x.getService(Service.AccessoryInformation);
        const shown = [x.displayName, info && info.getCharacteristic(Characteristic.Name).value].filter(Boolean).map(String);
        for (const n of shown.flatMap((s) => [s, s.replace(/ Sensors$/, '')])) {
          const old = LocationInstance.identityOf(this.api.hap, n);
          if (old.camera === x.UUID || old.sensors === x.UUID) names.add(n);
        }
      }
      if (names.size === 1) { const old = LocationInstance.identityOf(this.api.hap, [...names][0]); adopt(inst, old.camera, old.sensors); }
    }
    const entries = [...this.locs].map(([l, identity]) => ({ ...l, ...identity }));
    try { this.ids.save(entries, this.skipped); } catch (e) { this.instances[0].log.warn(`Could not save the camera identities: ${e.message}`); }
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
