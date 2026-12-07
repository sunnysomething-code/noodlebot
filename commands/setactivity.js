const {SlashCommandBuilder}=require('discord.js');
module.exports={data:new SlashCommandBuilder().setName('setactivity').setDescription('Temporarily override automatic bot activity')
.addStringOption(o=>o.setName('text').setDescription('Activity text; omit to restore automatic mode').setMaxLength(128))
.addIntegerOption(o=>o.setName('minutes').setDescription('Expiry in minutes; omit for manual reset').setMinValue(1).setMaxValue(10080)),ownerOnly:true,async execute(i,ctx){const text=i.options.getString('text');ctx.setOverride(text,i.options.getInteger('minutes'));await i.reply({content:text?'Activity override saved. Maintenance takes precedence.':'Automatic activity restored.',ephemeral:true});}};
