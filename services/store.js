const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(process.env.NOODLEBOT_DATA_DIR || path.join(__dirname, '..', 'data'));
const DAY = 86400000;
function openStore(name, defaults) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name + '.json');
  let state;
  try { state = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') throw e; state = { ...defaults }; }
  return {
    get: () => state,
    update(fn) {
      const next = fn(structuredClone(state));
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(next), { mode: 0o600 });
      fs.renameSync(tmp, file);
      state = next;
      return state;
    }
  };
}
function openHistory() {
  fs.mkdirSync(dir, { recursive: true });
  let rows = [];
  const name = t => 'history-' + new Date(t).toISOString().slice(0,10) + '.jsonl';
  const cutoff = Date.now() - 30 * DAY;
  for (const file of fs.readdirSync(dir).sort()) {
    if (!/^history-\d{4}-\d{2}-\d{2}\.jsonl$/.test(file) || file < name(cutoff)) continue;
    for (const line of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
      if (!line) continue;
      try { const row = JSON.parse(line); if (row.t >= cutoff) rows.push(row); }
      catch { console.warn('Ignored malformed history row in ' + file); }
    }
  }
  let lastPrune = 0;
  return {
    append(row) {
      fs.appendFileSync(path.join(dir, name(row.t)), JSON.stringify(row) + '\n', { mode: 0o600 });
      rows.push(row);
      if (row.t - lastPrune > 3600000) {
        lastPrune = row.t;
        rows = rows.filter(x => x.t >= row.t - 30 * DAY);
        for (const file of fs.readdirSync(dir)) {
          if (/^history-\d{4}-\d{2}-\d{2}\.jsonl$/.test(file) && file < name(row.t - 30 * DAY)) fs.unlinkSync(path.join(dir,file));
        }
      }
    },
    since(t) { return rows.filter(row => row.t >= t); },
  };
}
module.exports = { openStore, openHistory, DAY };
