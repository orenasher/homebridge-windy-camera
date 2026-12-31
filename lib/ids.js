'use strict';

const fs = require('fs');
const path = require('path');

// The identity (UUIDs) of every camera and its sensors, saved once in the windy-camera folder. Until 2.11.1 it was made
// from the camera name, so a new name removed the accessories from Apple Home. The first start of a newer version saves
// the identity the name gives now, which is the one existing accessories already have; from then on a name is only a name.
//
// Every settings block has its own file, ids-<bridge>.json (two child bridges are two processes, so they never write
// the same file). 2.11.2 kept all blocks in ids.json, which is only read to take over what it saved.
const inUse = new Set(); // settings blocks of this Homebridge process

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } };
const isEntry = (e) => !!(e && e.key && e.camera && e.sensors);
const keyOf = (bridge) => bridge.replace(/[^\w]/g, '');
const plain = (block) => { const c = { ...block }; delete c._bridge; return JSON.stringify(c); };

// The settings blocks of this plugin in config.json: [{ bridge, config }]. Homebridge does not tell a plugin on which
// child bridge it runs (it removes "_bridge" from the settings it hands over), so it is looked up there.
function blocksOf(configPath, platform) {
  const json = configPath && readJson(configPath);
  return ((json && Array.isArray(json.platforms) && json.platforms) || []).filter((p) => p && String(p.platform).split('.').pop() === platform)
    .map((p) => ({ bridge: (p._bridge && p._bridge.username) || 'main', config: plain(p), name: p.name }));
}

class Ids {
  /** @param {{storagePath: string, configPath?: string, platform: string, config: object, mainName: string}} o */
  constructor({ storagePath, configPath, platform, config, mainName }) {
    this.dir = path.join(storagePath, 'windy-camera');
    const blocks = blocksOf(configPath, platform);
    const mine = blocks.length === 1 ? blocks[0]
      : blocks.find((b) => b.config === plain(config) && !inUse.has(this.dir + keyOf(b.bridge))) || blocks.find((b) => b.config === plain(config));
    const bridge = (config._bridge && config._bridge.username) || (mine && mine.bridge) || 'main';
    let key = keyOf(bridge);
    for (let n = 2; inUse.has(this.dir + key); n++) key = `${keyOf(bridge)}-${n}`;
    this.key = key;
    inUse.add(this.dir + key);
    this.file = path.join(this.dir, `ids-${key}.json`);

    // cameras of the other settings blocks: never use the identity of one of them
    this.others = new Set(blocks.map((b) => keyOf(b.bridge)).filter((k) => k !== key)
      .flatMap((k) => readJson(path.join(this.dir, `ids-${k}.json`)) || []).filter(isEntry).map((e) => e.camera));

    let saved = readJson(this.file);
    if (!Array.isArray(saved)) saved = this.takeOver(blocks.map((b) => keyOf(b.bridge)), blocks.length, mainName);
    this.saved = (saved || []).filter(isEntry);
  }

  // No file yet: the block was moved to (or from) a child bridge, or it was saved by 2.11.2
  takeOver(current, count, mainName) {
    const lists = [];
    let files = [];
    try { files = fs.readdirSync(this.dir); } catch (e) { /* first start */ }
    for (const f of files) {
      const m = /^ids-(.+)\.json$/.exec(f);
      if (!m || current.includes(m[1]) || inUse.has(this.dir + m[1])) continue; // it belongs to another block
      lists.push(readJson(path.join(this.dir, f)));
    }
    const old = readJson(path.join(this.dir, 'ids.json'));
    if (old && typeof old === 'object') lists.push(...Object.values(old));
    const valid = lists.filter((l) => Array.isArray(l) && l.some(isEntry) && !l.some((e) => isEntry(e) && this.others.has(e.camera)));
    const named = valid.find((l) => l.some((e) => isEntry(e) && e.key === 'main' && e.name === mainName));
    return named || (count === 1 && valid.length === 1 ? valid[0] : null);
  }

  release() { inUse.delete(this.dir + this.key); }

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
    const next = JSON.stringify([...entries, ...rest], null, 2);
    try { if (fs.readFileSync(this.file, 'utf8') === next) return; } catch (e) { /* first time */ }
    fs.mkdirSync(this.dir, { recursive: true });
    fs.writeFileSync(this.file + '.tmp', next, { mode: 0o600 });
    fs.renameSync(this.file + '.tmp', this.file);
  }
}

module.exports = { Ids };
