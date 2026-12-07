const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { spans, stamp, peak, availability, activity, playerView } = require('../utils/statusViews');
module.exports = { data: new SlashCommandBuilder().setName('changelog').setDescription('Show the configured NoodleBox changelog'), async execute(i, ctx) { const url=process.env.NOODLEBOX_CHANGELOG_URL;await i.reply({content:url&&/^https:\/\/\S+$/.test(url)?'NoodleBox changelog: '+url:'No public changelog has been configured yet.',allowedMentions:{parse:[]}}); } };
