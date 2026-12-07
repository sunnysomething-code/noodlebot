const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { DAY } = require('../services/store');
const spans = { '24h': DAY, '7d': 7*DAY, '30d': 30*DAY };
const stamp = t => t ? '<t:' + Math.floor(t/1000) + ':R>' : 'Not recorded';
function peak(rows) { return rows.filter(x => Number.isInteger(x.n)).reduce((a,b) => !a || b.n > a.n ? b : a, null); }
function availability(rows) {
  const known = rows.filter(r => typeof r.ok === 'boolean');
  return known.length ? (100 * known.filter(r => r.ok).length / known.length).toFixed(2) + '%' : 'Insufficient observations';
}
function activity(rows, range, now = Date.now()) {
  const start = now - spans[range];
  const buckets = Array.from({length: 24}, () => []);
  for (const r of rows) {
    const i = Math.min(23, Math.floor((r.t-start)*24/spans[range]));
    if (i >= 0 && Number.isInteger(r.n)) buckets[i].push(r.n);
  }
  const max = rows.reduce((m,r) => Math.max(m,r.n || 0),1);
  const bars = '▁▂▃▄▅▆▇█';
  const graph = buckets.map(b => b.length ? bars[Math.round(7 * (b.reduce((s,x)=>s+x,0)/b.length)/max)] : '·').join('');
  const p = peak(rows);
  const values = rows.filter(r => Number.isInteger(r.n));
  const avg = values.length ? (values.reduce((s,r)=>s+r.n,0)/values.length).toFixed(1) : 'N/A';
  return new EmbedBuilder().setTitle('NoodleBox activity • ' + range).setColor(0x5865f2)
    .setDescription('**Average connected players per time bucket**\n' + graph + '\n' + range + ' ago → now\n· = no successful observation')
    .addFields({name:'Recorded peak',value:p ? String(p.n) : 'N/A',inline:true},{name:'Average (successful samples)',value:avg,inline:true})
    .setFooter({text:'Polling estimates • gaps are not zero players'}).setTimestamp(now);
}
function overview(data, ctx) {
  const maintenance = ctx.getMonitorState().maintenance;
  const title = maintenance ? 'Maintenance' : data.online ? 'Reachable' : data.reachable === false ? 'Unreachable' : 'Checking';
  const e = new EmbedBuilder().setTitle('NoodleBox • ' + title).setColor(maintenance ? 0xf0b232 : data.online ? 0x23a559 : 0xf23f43)
    .addFields({name:'Players',value:data.online ? data.players.online + ' / ' + data.players.max : 'Unknown',inline:true},
      {name:'Version',value:data.version || 'Unknown',inline:true},{name:'Latency from bot',value:Number.isFinite(data.latency) ? data.latency.toFixed(1)+' ms' : 'Unavailable',inline:true},
      {name:'Address',value:ctx.minecraftServerIp},{name:'Last direct check',value:stamp(data.checkedAt)});
  if (maintenance) e.addFields({name:'Maintenance reason',value:maintenance});
  if (!data.online && data.fallback) e.addFields({name:'Cached external fallback (not live)',value:data.fallback.online ? (data.fallback.players.online ?? '?')+' players reported online' : 'Reported offline'});
  return e;
}
function playerView(data) {
  const p = data.players;
  let description = data.online ? p.online + ' / ' + p.max + ' players online.' : 'Server player count unavailable.';
  if (data.online && p.online > 0) description += p.list.length ? '\nPublicly disclosed names (may be incomplete):\n' + p.list.join(', ') : '\nThe server does not disclose player names.';
  return new EmbedBuilder().setTitle('NoodleBox • Online players').setDescription(description).setColor(0x5865f2).setTimestamp(data.checkedAt);
}
function controls(selected) {
  return new ActionRowBuilder().addComponents(...['overview','players','activity','refresh'].map(id => new ButtonBuilder().setCustomId('nb:'+id).setLabel(id[0].toUpperCase()+id.slice(1)).setStyle(id===selected ? ButtonStyle.Primary : ButtonStyle.Secondary)));
}
module.exports = { spans, stamp, peak, availability, activity, overview, playerView, controls };
