const { randomUUID } = require('node:crypto');
const { openStore } = require('./store');
const { payload } = require('../utils/messageOptions');
function createAdminService(client) {
  const store=openStore('schedule',{jobs:[]});
  let running=false,timer=null,lastSchedulerError=null;
  function listJobs(guildId) { return store.get().jobs.filter(j=>j.guildId===guildId); }
  function addJob(guildId,channelId,ownerId,at,spec) {
    if (!Number.isFinite(at)||at<=Date.now()) throw Error('Schedule must be in the future.');
    payload(spec);
    const job={id:randomUUID().slice(0,12),guildId,channelId,ownerId,at,spec,state:'pending'};
    store.update(s=>({...s,jobs:[...s.jobs,job]}));
    return job;
  }
  function patch(id,changes) { store.update(s=>({...s,jobs:s.jobs.map(j=>j.id===id?{...j,...changes}:j)})); }
  function cancelJob(guildId,id) {
    const j=listJobs(guildId).find(x=>x.id===id&&x.state==='pending');
    if (!j) return false; patch(id,{state:'cancelled'});return true;
  }
  function rescheduleJob(guildId,id,at) {
    if (!Number.isFinite(at)||at<=Date.now()) throw Error('Schedule must be in the future.');
    const j=listJobs(guildId).find(x=>x.id===id&&x.state==='pending');
    if (!j) return false; patch(id,{at});return true;
  }
  async function tick() {
    if(running)return;
    running=true;
    try {
      for(const j of store.get().jobs.filter(x=>x.state==='pending'&&x.at<=Date.now())) {
        if(!store.get().jobs.some(x=>x.id===j.id&&x.state==='pending'))continue;
        patch(j.id,{state:'sending'});
        try {
          const channel=await client.channels.fetch(j.channelId);
          if(!channel?.isTextBased()||channel.guildId!==j.guildId)throw Error('Destination unavailable.');
          const sent=await channel.send(payload(j.spec));
          patch(j.id,{state:'sent',messageId:sent.id,sentAt:Date.now()});
        } catch(e) { patch(j.id,{state:'failed',error:String(e.message||e).slice(0,250)}); }
      }
      lastSchedulerError=null;
    } catch(e) { lastSchedulerError=String(e.message||e);console.error('Scheduler error:',e); }
    finally { running=false; }
  }
  function startScheduler() {
    if(timer)return;
    // A crash during send is ambiguous; avoid automatically sending duplicates.
    if(store.get().jobs.some(j=>j.state==='sending'))store.update(s=>({...s,jobs:s.jobs.map(j=>j.state==='sending'?{...j,state:'uncertain'}:j)}));
    timer=setInterval(()=>void tick(),5000);void tick();
  }
  return {addJob,cancelJob,rescheduleJob,listJobs,startScheduler,schedulerDiagnostics:()=>({pending:store.get().jobs.filter(j=>j.state==='pending').length,uncertain:store.get().jobs.filter(j=>j.state==='uncertain').length,lastSchedulerError})};
}
module.exports={createAdminService};
