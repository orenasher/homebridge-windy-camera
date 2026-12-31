'use strict';

const fs = require('fs');
const path = require('path');

// The identity (UUIDs) of every camera and its sensors, saved once in windy-camera/ids.json. Until 2.11.1 it was made
// from the camera name, so a new name removed the accessories from Apple Home. The first start of a newer version saves
// the identity the name gives now, which is the one existing accessories already have; from then on a name is only a name.
const inUse = new Set(); // settings blocks of this Homebridge process

class Ids {
  constructor(storagePath, config, mainName) {
    this.file = path.join(storagePath, 'windy-camera', 'ids.json');
    const all = this.read();
    const bridge = (config._bridge && config._bridge.username) || 'main';
    let block = bridge;
    for (let n = 2; inUse.has(this.file + block); n++) block = `${bridge}#${n}`;
    this.block = block;
    inUse.add(this.file + block);
    let saved = all[block];
    if (!Array.isArray(saved)) { // moved to / from a child bridge
      saved = Object.entries(all).filter(([k]) => !inUse.has(this.file + k)).map(([, v]) => v)
        .find((v) => Array.isArray(v) && v.some((e) => e && e.key === 'main' && e.name === mainName));
    }
    this.saved = (saved || []).filter((e) => e && e.key && e.camera && e.sensors);
    this.entries = [];
  }

  read() {
    try { const j = JSON.parse(fs.readFileSync(this.file, 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { return {}; }
  }

  release() { inUse.delete(this.file + this.block); }

  /** Finds the saved entry of every location. `locs`: [{ key, id, slot, name, place }] -> Map(loc -> entry) */
  match(locs) {
    const found = new Map();
    const taken = new Set();
    const pass = (ok) => locs.forEach((l) => {
      if (found.has(l)) return;
      const e = this.saved.find((x) => !taken.has(x) && x.key === l.key && ok(l, x));
      if (e) { found.set(l, e); taken.add(e); }
    });
    pass((l) => l.key !== 'loc'); // the main and the close-up camera: there is only one of each
    pass((l, e) => l.id && e.id === l.id);
    // no fixed id on one of the sides (older settings, or the JSON editor): the settings screen uses the position as
    // the first id; otherwise the same name and place, the same name, or the same place
    const open = (l, e) => !l.id || !e.id;
    pass((l, e) => l.id && !e.id && e.slot === l.id);
    pass((l, e) => open(l, e) && e.name === l.name && e.place === l.place);
    pass((l, e) => open(l, e) && e.name === l.name);
    pass((l, e) => open(l, e) && l.place && e.place === l.place);
    this.unmatched = this.saved.filter((e) => !taken.has(e));
    return found;
  }

  /** @param {boolean} keepAll also keep entries that no location uses now (a location was skipped by a mistake) */
  save(entries, keepAll) {
    const rest = (this.unmatched || []).filter((e) => keepAll || e.key !== 'loc');
    const all = this.read();
    const next = [...entries, ...rest];
    if (JSON.stringify(all[this.block]) === JSON.stringify(next)) return;
    all[this.block] = next;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(all, null, 2), { mode: 0o600 });
    fs.renameSync(this.file + '.tmp', this.file);
  }
}

module.exports = { Ids };
