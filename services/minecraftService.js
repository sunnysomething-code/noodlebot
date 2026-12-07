const { status } = require('minecraft-server-util');
const { ActivityType } = require('discord.js');
const { MINECRAFT_SERVER_IP, MC_CHANNELS } = require('../config');
const { openStore, openHistory } = require('./store');

const POLL_MS = 10000;
const CHANNEL_MS = 300000;
const ZERO = /^0{8}-?0{4}-?0{4}-?0{4}-?0{12}$/;
function publicNames(sample) {
  return [...new Set((sample || []).filter(x => x && typeof x.name === 'string' &&
    /^[A-Za-z0-9_]{1,16}$/.test(x.name) && x.id && !ZERO.test(x.id) &&
    !/^anonymous/i.test(x.name)).map(x => x.name))];
}
async function fetchMinecraftData() {
  const result = await status(MINECRAFT_SERVER_IP, 25565, { timeout: 4500, enableSRV: true });
  return {
    online: true, reachable: true, checkedAt: Date.now(), source: 'direct',
    players: { online: result.players.online, max: result.players.max, list: publicNames(result.players.sample) },
    version: result.version.name, latency: result.roundTripLatency,
    motd: result.motd?.clean || '',
  };
}
async function apiFallback() {
  const response = await fetch('https://api.mcsrvstat.us/2/' + MINECRAFT_SERVER_IP, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw Error('Fallback HTTP ' + response.status);
  const data = await response.json();
  return { online: !!data.online, reachable: null, source: 'cached fallback', checkedAt: Date.now(),
    players: { online: data.players?.online ?? null, max: data.players?.max ?? null, list: [] }, version: data.version || null };
}
function createMinecraftService(client) {
  const store = openStore('monitor', { peak: null, maintenance: null, override: null });
  const history = openHistory();
  let latest = null, pending = null, fallback = null, fallbackAt = 0, failures = 0, lastPresence = '', lastChannelAt = 0;
  let lastError = null, storageError = null, channelError = null, timer = null;
  async function poll() {
    if (pending) return pending;
    pending = (async () => {
      let data;
      try {
        data = await fetchMinecraftData();
        failures = 0; lastError = null;
      } catch (e) {
        failures++; lastError = String(e.message || e).slice(0,300);
        if (Date.now() - fallbackAt > CHANNEL_MS) {
          fallbackAt = Date.now();
          try { fallback = await apiFallback(); } catch { fallback = null; }
        }
        // A cached result is never treated as a successful direct observation.
        data = { online: false, reachable: failures >= 2 ? false : null, source: 'direct failed',
          checkedAt: Date.now(), players: { online: null, max: null, list: [] }, fallback };
      }
      latest = data;
      try {
        history.append({ t: data.checkedAt, ok: data.reachable, n: data.online ? data.players.online : null, ms: data.latency ?? null });
        if (data.online && Number.isInteger(data.players.online)) {
          const peak = store.get().peak;
          if (!peak || peak.n < data.players.online) store.update(s => ({ ...s, peak: { n: data.players.online, t: data.checkedAt } }));
        }
        storageError = null;
      } catch(e) { storageError = e.message; console.error('History write failed:', e); }
      return data;
    })().finally(() => { pending = null; });
    return pending;
  }
  function refreshPresence() {
    const state = store.get();
    const override = state.override && (!state.override.until || state.override.until > Date.now()) ? state.override : null;
    let name, presence;
    if (state.maintenance) { name = 'NoodleBox | Maintenance'; presence = 'dnd'; }
    else if (override) { name = override.text; presence = 'online'; }
    else if (latest?.online) {
      const p = latest.players;
      const prefix = 'NoodleBox | ' + p.online + '/' + p.max + ' online';
      const names = p.list.length && p.list.length === p.online ? ' | ' + p.list.join(', ') : '';
      name = (prefix + names).length <= 128 ? prefix + names : prefix;
      presence = p.online ? 'online' : 'idle';
    } else { name = failures >= 2 ? 'NoodleBox | Unreachable' : 'NoodleBox | Checking server'; presence = failures >= 2 ? 'dnd' : 'idle'; }
    const key = presence + ':' + name;
    if (client.user && key !== lastPresence) {
      client.user.setPresence({ status: presence, activities: [{ name, type: ActivityType.Watching }] });
      lastPresence = key;
    }
  }
  async function updateChannels(force = false) {
    if (!latest || (!force && Date.now() - lastChannelAt < CHANNEL_MS)) return;
    lastChannelAt = Date.now();
    const statusText = store.get().maintenance ? 'Maintenance' : latest.online ? 'Online' : failures >= 2 ? 'Unreachable' : 'Checking';
    const playerText = latest.online ? latest.players.online + ' / ' + latest.players.max : 'Unavailable';
    try {
      for (const [id, name] of [[MC_CHANNELS.STATUS, '╿ Status: ' + statusText], [MC_CHANNELS.PLAYERS, '│ Players:  ' + playerText]]) {
        const channel = await client.channels.fetch(id);
        if (channel && channel.name !== name) await channel.setName(name);
      }
      channelError = null;
    } catch(e) { channelError = e.message; console.error('Channel update failed:',e); }
  }
  async function updateMinecraftStats() {
    await poll(); refreshPresence(); await updateChannels();
  }
  async function tick() { try { await updateMinecraftStats(); } catch(e) { console.error('Monitor error:', e); } }
  function startMonitoring() {
    if (timer) return;
    // Recursive timer prevents overlapping network and channel updates.
    const loop = async () => { const start = Date.now(); await tick(); timer = setTimeout(loop, Math.max(1000, POLL_MS - (Date.now()-start))); };
    timer = setTimeout(loop, POLL_MS);
  }
  async function getStatus() {
    if (!latest || Date.now() - latest.checkedAt > POLL_MS) await poll();
    refreshPresence();
    return latest;
  }
  function setMaintenance(reason) { store.update(s => ({ ...s, maintenance: reason || null })); refreshPresence(); }
  function setOverride(text, minutes) { store.update(s => ({ ...s, override: text ? { text, until: minutes ? Date.now() + minutes*60000 : null } : null })); refreshPresence(); }
  return {
    fetchMinecraftData: getStatus, getStatus, updateMinecraftStats, startMonitoring,
    getHistory: t => history.since(t), getMonitorState: () => store.get(), setMaintenance, setOverride,
    monitorDiagnostics: () => ({ failures, lastError, storageError, channelError, latest, pollingMs: POLL_MS }),
  };
}
module.exports = { createMinecraftService, fetchMinecraftData, publicNames };
