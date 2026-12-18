'use strict';

const https = require('https');
const { decode } = require('./pngmini');

// Israel Meteorological Service (IMS) radar. Frames: https://ims.gov.il/he/radar_satellite (JSON, no key),
// 940x940 PNGs with transparency, one every 5 minutes. Overlay bounds are the ones the IMS viewer itself uses
// (RADAR_IMAGE_BOUNDS.IMSRadar); the picture is stretched between these corners in Web Mercator (Leaflet imageOverlay).
const HOST = 'https://ims.gov.il';
const LIST_URL = HOST + '/he/radar_satellite';
const BOUNDS = { north: 34.5318966003582659, south: 29.4468656950938161, west: 31.7662931774178858, east: 37.864813247553009 };
const TZ = 'Asia/Jerusalem';

function get(url, timeoutMs, asBuffer) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'homebridge-windy-camera (rain radar; attribution: Israel Meteorological Service)' }, timeout: timeoutMs || 20000 }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = []; let size = 0;
      res.on('data', (c) => { size += c.length; if (size > 4e6) req.destroy(new Error('response too large')); else chunks.push(c); });
      res.on('end', () => { const b = Buffer.concat(chunks); resolve(asBuffer ? b : b.toString('utf8')); });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

/** "2026-12-18 21:55:00" in Israel local time -> unix seconds. */
function localToUnix(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s || '');
  if (!m) return NaN;
  const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const off = (ms) => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms));
    const g = (t) => +p.find((x) => x.type === t).value;
    return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - ms;
  };
  let t = asUtc - off(asUtc);
  t = asUtc - off(t); // second pass handles the DST edge
  return Math.round(t / 1000);
}

/** Parses the IMS list: valid frames only (file must end in _0.png), oldest first: [{ url, time }]. */
function parseFrames(body) {
  let j;
  try { j = JSON.parse(body); } catch (e) {
    const i = body.indexOf('{"data"');
    if (i < 0) throw new Error('unexpected IMS response');
    j = JSON.parse(body.slice(i, body.lastIndexOf('}') + 1));
  }
  const list = (j && j.data && j.data.types && j.data.types.IMSRadar) || [];
  const out = [];
  list.forEach((it) => {
    if (!it || !/_0\.png$/.test(it.file_name || '')) return;
    const time = localToUnix(it.forecast_time);
    if (!Number.isFinite(time)) return;
    out.push({ url: HOST + it.file_name, time });
  });
  out.sort((a, b) => a.time - b.time);
  return out;
}

const cache = { at: 0, frames: null };
async function imsFrames(io) {
  if (!(io && io.noCache) && cache.frames && Date.now() - cache.at < 60000) return cache.frames;
  const body = await ((io && io.text) || ((u) => get(u, 20000, false)))(LIST_URL);
  const frames = parseFrames(body);
  if (!frames.length) throw new Error('no IMS radar frames');
  cache.frames = frames; cache.at = Date.now();
  return frames;
}

/** Last N frames (oldest first) for the map / animation. */
async function lastFrames(n, io) { return (await imsFrames(io)).slice(-n); }

// ---- Web Mercator helpers (normalised 0..1) ----
const mx = (lon) => (lon + 180) / 360;
const my = (lat) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; };

/** Pixel of (lat, lon) inside a width x height IMS frame, or null when outside the picture. */
function pixelOf(lat, lon, width, height) {
  const fx = (mx(lon) - mx(BOUNDS.west)) / (mx(BOUNDS.east) - mx(BOUNDS.west));
  const fy = (my(lat) - my(BOUNDS.north)) / (my(BOUNDS.south) - my(BOUNDS.north));
  if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return null;
  return { px: Math.floor(fx * width), py: Math.floor(fy * height) };
}

const hitCache = new Map();

/**
 * Radar echo within `radiusKm` of the location, in the newest `frames` IMS frames.
 * Same contract as radarcheck.radarHit: { hit, frameTime } or null when the radar cannot be read.
 */
async function imsHit(lat, lon, radiusKm, frames, io) {
  try {
    const list = await lastFrames(Math.max(1, Math.min(3, frames || 1)), io);
    const buffer = (io && io.buffer) || ((u) => get(u, 20000, true));
    let hit = false, readable = 0;
    for (const f of list.slice().reverse()) {
      const key = f.url + '|' + lat + '|' + lon + '|' + radiusKm;
      let h = (io && io.noCache) ? undefined : hitCache.get(key);
      if (h === undefined) {
        try {
          const png = decode(await buffer(f.url));
          const p = pixelOf(lat, lon, png.width, png.height);
          if (!p) throw new Error('location outside the IMS radar picture');
          const kmPerPx = 40075 * Math.cos(lat * Math.PI / 180) * (mx(BOUNDS.east) - mx(BOUNDS.west)) / png.width;
          const r = Math.max(0, Math.round(radiusKm / kmPerPx));
          h = false;
          for (let dy = -r; dy <= r && !h; dy++) for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy <= r * r + 1 && png.alphaAt(p.px + dx, p.py + dy) > 0) { h = true; break; }
          }
          hitCache.set(key, h);
          if (hitCache.size > 40) hitCache.delete(hitCache.keys().next().value);
        } catch (e) { h = null; }
      }
      if (h === null) continue;
      readable++;
      if (h) { hit = true; break; }
    }
    if (!readable) return null;
    return { hit, frameTime: list[list.length - 1].time };
  } catch (e) { return null; }
}

module.exports = { BOUNDS, LIST_URL, parseFrames, localToUnix, imsFrames, lastFrames, pixelOf, imsHit };
