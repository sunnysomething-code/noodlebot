const { SlashCommandBuilder } = require('discord.js');
const { spans, overview, playerView, activity, controls } = require('../utils/statusViews');
module.exports = {
  data: new SlashCommandBuilder().setName('status').setDescription('Interactive NoodleBox server dashboard'),
  async execute(i, ctx) {
    await i.deferReply();
    let tab = 'overview';
    const render = async () => {
      const data = await ctx.getStatus();
      const embed = tab === 'players' ? playerView(data) : tab === 'activity' ? activity(ctx.getHistory(Date.now()-spans['24h']),'24h') : overview(data,ctx);
      return { embeds:[embed], components:[controls(tab)], allowedMentions:{parse:[]} };
    };
    const message = await i.editReply(await render());
    const collector = message.createMessageComponentCollector({ time: 120000 });
    collector.on('collect', async b => {
      try {
        if (b.user.id !== i.user.id) return await b.reply({content:'Run /status to open your own dashboard.',ephemeral:true});
        await b.deferUpdate();
        const next = b.customId.split(':')[1];
        if (next !== 'refresh') tab = next;
        await b.editReply(await render());
      } catch(e) { console.error('Dashboard button:',e.message); }
    });
    collector.on('end', () => i.editReply({components:[]}).catch(()=>{}));
  }
};
