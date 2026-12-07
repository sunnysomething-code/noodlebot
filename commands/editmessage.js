const {SlashCommandBuilder}=require('discord.js');
const {addMessageOptions,readMessage,confirm}=require('../utils/messageOptions');
module.exports={
 data:addMessageOptions(new SlashCommandBuilder().setName('editmessage').setDescription('Replace a message previously sent by NoodleBot').addStringOption(o=>o.setName('message_link').setDescription('Discord message link or ID in this channel').setRequired(true))),
 ownerOnly:true,
 async execute(i){
   const ref=i.options.getString('message_link',true);
   const match=ref.match(/^https:\/\/(?:canary\.|ptb\.)?discord\.com\/channels\/(\d+)\/(\d+)\/(\d+)$/);
   if(match&&match[1]!==i.guildId)return i.reply({content:'Message must be in this server.',ephemeral:true});
   if(!match&&!/^\d+$/.test(ref))return i.reply({content:'Provide a valid Discord message link or ID.',ephemeral:true});
   await confirm(i,readMessage(i.options),async data=>{
     const channel=match?await i.client.channels.fetch(match[2]):i.channel;
     if(!channel?.isTextBased()||channel.guildId!==i.guildId)throw Error('Invalid destination.');
     const msg=await channel.messages.fetch(match?match[3]:ref);
     if(msg.author.id!==i.client.user.id)throw Error('NoodleBot can only edit its own messages.');
     if(msg.components.length)throw Error('Interactive bot messages cannot be edited with this command.');
     await msg.edit(data);return 'Edited: '+msg.url;
   },'Replace message');
 }
};
