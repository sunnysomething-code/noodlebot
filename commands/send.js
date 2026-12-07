const { SlashCommandBuilder } = require('discord.js');
const {addMessageOptions,readMessage,confirm}=require('../utils/messageOptions');
module.exports={
 data:addMessageOptions(new SlashCommandBuilder().setName('send').setDescription('Preview and send a message or embed'),{channel:true}),
 ownerOnly:true,
 async execute(i){
   const channel=i.options.getChannel('channel')||i.channel;
   if(!channel?.isTextBased()||channel.guildId!==i.guildId)return i.reply({content:'Choose a text channel in this server.',ephemeral:true});
   await confirm(i,readMessage(i.options),async data=>{const msg=await channel.send(data);return 'Sent: '+msg.url;});
 }
};
