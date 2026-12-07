const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { spans, stamp, peak, availability, activity, playerView } = require('../utils/statusViews');
module.exports = { data: new SlashCommandBuilder().setName('online').setDescription('Show current Minecraft player count and publicly available names'), async execute(i, ctx) { await i.deferReply({ephemeral:true}); await i.editReply({embeds:[playerView(await ctx.getStatus())],allowedMentions:{parse:[]}}); } };
