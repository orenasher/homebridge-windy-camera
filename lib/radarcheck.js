'use strict';

const https = require('https');
const { decode } = require('./pngmini');

const MAPS_URL = 'https://api.rainviewer.com/public/weather-maps.json';
const Z = 7; // highest zoom the free RainViewer tiles offer

function get(url, timeoutMs, asBuffer) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'homebridge-windy-camera' }, timeout: timeoutMs || 15000 }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      let size = 0;
      res.on('data', (c) => { size += c.length; if (size > 3e6) req.destroy(new Error('response too large')); else chunks.push(c); });
      res.on('end', () => {
        const b = Buffer.concat(chunks);
        if (asBuffer) { resolve(b); return; }
        try { resolve(JSON.parse(b.toString('utf8'))); } catch (e) { reject(e); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function tileAndPixel(lat, lon, z) {
  const n = Math.pow(2, z) * 256;
  const wx = (lon + 180) / 360 * n;
  const r = lat * Math.PI / 180;
  const wy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  return { tx: Math.floor(wx / 256), ty: Math.floor(wy / 256), px: Math.floor(wx % 256), py: Math.floor(wy % 256) };
}

const cache = new Map(); // frame path|lat|lon|radius -> hit (frames never change once published)

function echoNear(png, px, py, radiusPx) {
  for (let dy = -radiusPx; dy <= radiusPx; dy++) {
    for (let dx = -radiusPx; dx <= radiusPx; dx++) {
      if (dx * dx + dy * dy <= radiusPx * radiusPx + 1 && png.alphaAt(px + dx, py + dy) > 0) return true;
    }
  }
  return false;
}

/**
 * Is there a radar echo within `radiusPx` pixels (~1 km each at zoom 7) of the location?
 * `frames` (default 1) = how many of the newest radar frames to look at (rain counts if ANY of them has an echo;
 * 2-3 smooths scattered showers that flicker between frames).
 * Returns { hit, frameTime } or null when the radar cannot be read (caller keeps the model value).
 * `io` can be injected for tests: { json(url), buffer(url) }.
 */
async function radarHit(lat, lon, radiusPx, io, frames) {
  const json = (io && io.json) || ((u) => get(u, 15000, false));
  const buffer = (io && io.buffer) || ((u) => get(u, 15000, true));
  const n = Math.max(1, Math.min(3, frames || 1));
  try {
    const j = await json(MAPS_URL);
    const past = (j.radar && j.radar.past) || [];
    if (!past.length) return null;
    const use = past.slice(-n);
    const { tx, ty, px, py } = tileAndPixel(lat, lon, Z);
    let hit = false;
    let readable = 0;
    for (const f of use.slice().reverse()) {
      const key = f.path + '|' + lat + '|' + lon + '|' + radiusPx;
      let h = (io && io.noCache) ? undefined : cache.get(key);
      if (h === undefined) {
        try {
          const url = `${j.host || 'https://tilecache.rainviewer.com'}${f.path}/256/${Z}/${tx}/${ty}/2/0_0.png`;
          h = echoNear(decode(await buffer(url)), px, py, radiusPx);
          cache.set(key, h);
          if (cache.size > 40) cache.delete(cache.keys().next().value);
        } catch (e) { h = null; }
      }
      if (h === null) continue;
      readable++;
      if (h) { hit = true; break; }
    }
    if (!readable) return null;
    return { hit, frameTime: past[past.length - 1].time };
  } catch (e) {
    return null;
  }
}

module.exports = { radarHit, tileAndPixel };
