const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
function addMessageOptions(builder, { required = false, channel = false } = {}) {
  if (channel) builder.addChannelOption(o=>o.setName('channel').setDescription('Destination channel').addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement).setRequired(required));
  return builder.addStringOption(o=>o.setName('message').setDescription('Plain message text').setMaxLength(2000))
    .addStringOption(o=>o.setName('title').setDescription('Embed title').setMaxLength(256))
    .addStringOption(o=>o.setName('description').setDescription('Embed description').setMaxLength(4000))
    .addStringOption(o=>o.setName('colour').setDescription('Embed hex colour, e.g. #5865F2').setMaxLength(7))
    .addStringOption(o=>o.setName('image').setDescription('HTTPS image URL').setMaxLength(1000))
    .addStringOption(o=>o.setName('link').setDescription('HTTPS title link').setMaxLength(1000))
    .addStringOption(o=>o.setName('footer').setDescription('Embed footer').setMaxLength(1000))
    .addBooleanOption(o=>o.setName('allow_mentions').setDescription('Allow user mentions (never everyone or role mentions)'));
}
function readMessage(options) {
  return Object.fromEntries(['message','title','description','colour','image','link','footer'].map(k=>[k,options.getString(k)]).concat([['allow_mentions',options.getBoolean('allow_mentions')||false]]));
}
function payload(spec, preview = false) {
  const {message,title,description,colour,image,link,footer,allow_mentions} = spec;
  if (!message && !title && !description && !image) throw Error('Provide message text, an embed title, description or image.');
  if (colour && !/^#?[0-9a-f]{6}$/i.test(colour)) throw Error('Use a six-digit hex colour, e.g. #5865F2.');
  for (const v of [image,link]) if (v && !/^https:\/\/[^\s]+$/i.test(v)) throw Error('Image and link URLs must use HTTPS.');
  if (link && !title) throw Error('A title is required for a clickable embed link.');
  const embed = title||description||image||link||footer||colour ? new EmbedBuilder().setColor(colour?parseInt(colour.replace('#',''),16):0x5865f2) : null;
  if (embed) {
    if (!title&&!description&&!image) throw Error('An embed needs a title, description or image.');
    if (title) embed.setTitle(title); if (description) embed.setDescription(description);
    if (image) embed.setImage(image); if (link) embed.setURL(link); if (footer) embed.setFooter({text:footer});
    if ((title||'').length+(description||'').length+(footer||'').length>6000) throw Error('Embed exceeds Discord size limit.');
  }
  return {content:message||'',embeds:embed?[embed.toJSON()]:[],allowedMentions:{parse:!preview&&allow_mentions?['users']:[],repliedUser:false}};
}
async function confirm(i,spec,action,label='Send') {
  let preview;
  try { preview=payload(spec,true); } catch(e) { return i.reply({content:e.message,ephemeral:true}); }
  const buttons = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('confirm').setLabel(label).setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId('cancel').setLabel('Cancel').setStyle(ButtonStyle.Secondary));
  await i.reply({...preview,components:[buttons],ephemeral:true});
  try {
    const msg=await i.fetchReply();
    const b=await msg.awaitMessageComponent({filter:x=>x.user.id===i.user.id,time:60000});
    await b.deferUpdate();
    if (b.customId==='cancel') return i.editReply({content:'Cancelled.',embeds:[],components:[]});
    const result=await action(payload(spec));
    await i.editReply({content:result||'Done.',embeds:[],components:[],allowedMentions:{parse:[]}});
  } catch(e) { await i.editReply({content:'Not completed: '+String(e.message||e).slice(0,500),embeds:[],components:[],allowedMentions:{parse:[]}}).catch(()=>{}); }
}
module.exports={addMessageOptions,readMessage,payload,confirm};
