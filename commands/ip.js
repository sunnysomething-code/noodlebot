const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { spans, stamp, peak, availability, activity, playerView } = require('../utils/statusViews');
module.exports = { data: new SlashCommandBuilder().setName('ip').setDescription('Show the Minecraft server address'), async execute(i, ctx) { await i.reply({content:'`'+ctx.minecraftServerIp+'`',allowedMentions:{parse:[]}}); } };
