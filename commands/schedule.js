const {SlashCommandBuilder,ChannelType}=require('discord.js');
const {addMessageOptions,readMessage,confirm}=require('../utils/messageOptions');
function timeOption(s){return s.addStringOption(o=>o.setName('time').setDescription('ISO time with offset, e.g. 2027-01-01T18:00:00+10:00').setRequired(true));}
function idOption(s){return s.addStringOption(o=>o.setName('id').setDescription('Schedule ID').setRequired(true));}
function parseTime(s){return /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?(?:Z|[+-]\d\d:\d\d)$/.test(s)?Date.parse(s):NaN;}
module.exports={
 data:new SlashCommandBuilder().setName('schedule').setDescription('Manage persistent scheduled messages')
 .addSubcommand(s=>addMessageOptions(timeOption(s.setName('create').setDescription('Schedule a new message')),{channel:true,required:true}))
 .addSubcommand(s=>s.setName('list').setDescription('List scheduled and recent messages'))
 .addSubcommand(s=>idOption(s.setName('cancel').setDescription('Cancel a pending message')))
 .addSubcommand(s=>timeOption(idOption(s.setName('edit').setDescription('Change the time of a pending message')))),
 ownerOnly:true,
 async execute(i,ctx){
   const sub=i.options.getSubcommand();
   if(sub==='list'){
     const jobs=ctx.listJobs(i.guildId).sort((a,b)=>b.at-a.at);
     const shown=[...jobs.filter(j=>j.state==='pending'),...jobs.filter(j=>j.state!=='pending')].slice(0,12);
     return i.reply({content:shown.length?shown.map(j=>j.id+' • '+j.state+' • <#'+j.channelId+'> • <t:'+Math.floor(j.at/1000)+':f>').join('\n'):'No scheduled messages.',ephemeral:true,allowedMentions:{parse:[]}});
   }
   if(sub==='cancel')return i.reply({content:ctx.cancelJob(i.guildId,i.options.getString('id',true))?'Cancelled.':'No matching pending schedule.',ephemeral:true});
   const at=parseTime(i.options.getString('time',true));
   if(!Number.isFinite(at)||at<=Date.now())return i.reply({content:'Use a future ISO timestamp with timezone, e.g. 2027-01-01T18:00:00+10:00.',ephemeral:true});
   if(sub==='edit')return i.reply({content:ctx.rescheduleJob(i.guildId,i.options.getString('id',true),at)?'Schedule updated.':'No matching pending schedule.',ephemeral:true});
   const channel=i.options.getChannel('channel',true);
   const spec=readMessage(i.options);
   return confirm(i,spec,async()=>{const j=ctx.addJob(i.guildId,channel.id,i.user.id,at,spec);return 'Scheduled '+j.id+' in <#'+channel.id+'> for <t:'+Math.floor(at/1000)+':F>';},'Schedule');
 }
};
