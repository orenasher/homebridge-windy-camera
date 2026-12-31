'use strict';

const https = require('https');

/**
 * GET -> Buffer. Always settles: `timeoutMs` of silence, or 2x that for the whole answer, ends the request, also when
 * the server stops in the middle of an answer.
 */
function get(url, { headers, timeoutMs = 20000, maxBytes = 4e6, client = https } = {}) {
  return new Promise((resolve, reject) => {
    let req;
    let total;
    let settled = false;
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(total);
      if (err) { if (req) req.destroy(); reject(err); } else resolve(value);
    };
    total = setTimeout(() => finish(new Error('timeout')), timeoutMs * 2);
    req = client.get(url, { headers, timeout: timeoutMs }, (res) => {
      if (res.statusCode !== 200) { res.on('error', () => {}); res.resume(); finish(new Error('HTTP ' + res.statusCode)); return; }
      const chunks = [];
      let size = 0;
      res.on('data', (c) => { size += c.length; if (size > maxBytes) finish(new Error('response too large')); else chunks.push(c); });
      res.on('end', () => finish(null, Buffer.concat(chunks)));
      res.on('error', (e) => finish(e));
      res.on('close', () => finish(new Error('connection closed')));
    });
    req.on('timeout', () => finish(new Error('timeout')));
    req.on('error', (e) => finish(e));
  });
}

const getJson = async (url, opts) => JSON.parse((await get(url, opts)).toString('utf8'));

module.exports = { get, getJson };
