const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { spans, stamp, peak, availability, activity, playerView } = require('../utils/statusViews');
module.exports = { data: new SlashCommandBuilder().setName('player').setDescription('Look up a public Minecraft Java profile').addStringOption(o=>o.setName('username').setDescription('Java username').setRequired(true).setMaxLength(16)), async execute(i, ctx) { await i.deferReply({ephemeral:true});
const name = i.options.getString('username',true);
if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) return i.editReply('Enter a valid Java username.');
try {
 const r = await fetch('https://api.mojang.com/users/profiles/minecraft/'+encodeURIComponent(name), {signal:AbortSignal.timeout(5000)});
 if (r.status === 404 || r.status === 204) return i.editReply('No public Java profile found.');
 if (!r.ok) return i.editReply('Minecraft profile lookup temporarily unavailable.');
 const p = await r.json();
 if (!/^[0-9a-f]{32}$/i.test(p.id)) return i.editReply('Unexpected profile response.');
 const d = await ctx.getStatus();
 const seen = d.players.list.some(n=>n.toLowerCase()===p.name.toLowerCase());
 await i.editReply({embeds:[new EmbedBuilder().setTitle(p.name).setThumbnail('https://mc-heads.net/avatar/'+p.id+'/128').setDescription('UUID: '+p.id+'\nServer status: '+(seen?'Publicly listed online':'Unknown — server does not guarantee player names')+'\nIndividual playtime and last seen are unavailable.')],allowedMentions:{parse:[]}});
} catch { await i.editReply('Public profile lookup unavailable.'); } } };
