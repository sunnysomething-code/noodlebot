const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { spans, stamp, peak, availability, activity, playerView } = require('../utils/statusViews');
module.exports = { data: new SlashCommandBuilder().setName('ping').setDescription('Measure Minecraft and Discord latency'), async execute(i, ctx) { await i.deferReply(); const d=await ctx.getStatus(); await i.editReply('Minecraft (from bot): '+(Number.isFinite(d.latency)?d.latency.toFixed(1)+' ms':'Unavailable')+'\nDiscord gateway: '+Math.round(i.client.ws.ping)+' ms\nLast direct check: '+stamp(d.checkedAt)); } };
