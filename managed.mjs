// Staged entry point for the management edition. No request can select a DO name or internal route.
import {matches, category, decodeFormat2} from './worker.mjs';
import {apply,start,inspect,testSource,upgradeCatalog} from './catalog.mjs';
import {page} from './admin-ui.mjs';
import {savedRoutes,newHealth,probe,targets,rememberChecks,trimHealth,finishRound,showHealth} from './route-check.mjs';

const epoch=()=>Math.floor(Date.now()/1000);
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-DNS-Prefetch-Control':'off','X-Robots-Tag':'noindex, nofollow',
  'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin'};
const reply=(data,status=200,extra={})=>Response.json(data,{status,headers:{...headers,...extra}});
const empty=(status)=>new Response(null,{status,headers});
const enc=new TextEncoder();
const digest=async input=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(input))),b=>b.toString(16).padStart(2,'0')).join('');
const validAdmin=e=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(e.ADMIN_UUID)&&
  e.ADMIN_PASSWORD?.length>=12&&e.ADMIN_PASSWORD.length<=256&&e.SESSION_SECRET?.length>=32&&
  new Set([e.ADMIN_PASSWORD,e.SESSION_SECRET,e.ADMIN_UUID,e.SUB_KEY,e.STATUS_KEY]).size===5;
const cookie=(value,age)=>({'Set-Cookie':`__Host-mv=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`});
function stub(env){return env.CATALOG.get(env.CATALOG.idFromName('private-subscription'))}
function internal(env,path,options){return stub(env).fetch(new Request('https://internal.invalid/'+path,options))}
async function readCommand(request){
  if(!request.body || Number(request.headers.get('content-length'))>65536)throw Error('Bad size');
  let total=0,body='';const decoder=new TextDecoder('utf8',{fatal:true});
  for await(const chunk of request.body){total+=chunk.byteLength;if(total>65536)throw Error('Bad size');body+=decoder.decode(chunk,{stream:true});}
  const obj=JSON.parse(body+decoder.decode());if(!obj || typeof obj.action!=='string')throw Error('Bad command');return obj;
}
function report(s){
  const sources=s.sources.filter(r=>r.enabled);
  const errors=sources.map(r=>r.error||(!r.last?'uninitialized':null));
  const ready=Boolean(s.text&&s.success),failed=errors.some(Boolean);
  const stale=ready && (failed||Boolean(s.seed));
  const scheduled=sources.length>0 && Boolean(s.period);
  const overdue=scheduled && epoch()>s.next+900;
  const state=!ready?'snapshot':stale?'stale':overdue?'overdue':'ok';
  const error=state==='ok'?null:state==='overdue'?'overdue':errors.find(Boolean)||'uninitialized';
  const status={version:1,state,last_attempt:ready?(s.attempt||s.success):null,last_success:ready?s.success:null,
    last_change:ready?(s.changed||s.success):null,last_scheduled:ready?(s.scheduled||null):null,
    count:ready?s.count:null,bytes:ready?s.text.length:null,interval:s.period||86400,next_run:scheduled?s.next:4102444800,
    failures:stale?Math.max(1,s.failures):0,error};
  const h={'X-Sub-State':state==='ok'?'cached':state==='overdue'?'stale':state,'X-Sub-Interval':String(s.period),
    'X-Sub-Inputs':errors.map(e=>e||'ok').join(','),'X-Sub-Next':String(scheduled?s.next:0),'X-Sub-Managed':'1',
    'X-Sub-Cached':String(sources.filter(r=>r.error&&r.last).length),'X-Sub-Count':String(s.count)};
  if(error)h['X-Sub-Error']=error;
  if(s.success)h['X-Sub-Success']=String(s.success);
  if(s.scheduled)h['X-Sub-Scheduled']=String(s.scheduled);
  return {status,h};
}
export class CatalogStore {
  constructor(ctx,env){this.storage=ctx.storage;this.env=env;this.busy=false;}
  async health(){return await this.storage.get('health')||newHealth()}
  async state(s){
    const view=inspect(s);view.health=showHealth(await this.health(),view,epoch());return view;
  }
  // Serialize only the short read/modify/write phase. Network checks must not
  // hold the catalog lock. Never replace the catalog from an alarm or a test.
  write(fn){
    const next=(this.writes||Promise.resolve()).then(fn);
    this.writes=next.catch(()=>{});return next;
  }
  async store(h,s,arm=true){
    const save=async tx=>{
      if(s)await tx.put('catalog',s);
      await tx.put('health',h);
      if(!arm||!tx.setAlarm)return;
      if(h.run)await tx.setAlarm(Date.now()+1000);
      else if(h.queue.length)await tx.setAlarm(Math.max(Date.now()+1,h.queue[0]));
      else await tx.deleteAlarm();
    };
    if(this.storage.transaction)await this.storage.transaction(save);else await save(this.storage);
  }
  async commit(s,cmd){
    const view=inspect(s),plan=targets(view),options=view.speed;
    await this.write(async()=>{
      const h=await this.health();trimHealth(h,plan,cmd,s.undo?.action);
      if(!options.auto){h.queue=[];delete h.run;}
      else {
        const updated=['refresh','tick'].includes(cmd.action)||
          (cmd.action==='save'&&s.history[0].ok)||(cmd.action==='toggle'&&s.sources.find(x=>x.id===cmd.id)?.enabled);
        if(updated&&plan.automatic.size){
          h.queue.push(Date.now()+options.delay*60000);h.queue.sort((a,b)=>a-b);
        }
        if(h.run)h.run={rev:s.rev,done:{}};
      }
      await this.store(h,s);
    });
  }
  async alarm(){
    if(this.running)return;
    this.running=true;
    try{
      const job=await this.write(async()=>{
        const h=await this.health();
        if(!h.run&&(!h.queue.length||h.queue[0]>Date.now())){
          if(h.queue.length)await this.storage.setAlarm(h.queue[0]);return;
        }
        const s=await this.load(),view=inspect(s),plan=targets(view);
        if(!h.run){h.queue.shift();h.run={rev:s.rev,done:{}};await this.store(h,null,false);}
        const remaining=[...plan.automatic].filter(api=>!h.run.done[api]);
        return {rev:s.rev,plan,options:view.speed,apis:remaining.slice(0,6)};
      });
      if(!job)return;
      const results=await probe(job.apis,true);
      await this.write(async()=>{
        const h=await this.health();
        if(!h.run||h.run.rev!==job.rev)return; // A concurrent edit already re-armed the job.
        rememberChecks(h,results);
        for(const {api,status,at} of results)h.run.done[api]={status,at};
        if(Object.keys(h.run.done).length>=job.plan.automatic.size)finishRound(h,job.plan,job.options,epoch());
        await this.store(h);
      });
    }finally{this.running=false;}
  }
  async manualCheck(current,cmd){
    savedRoutes(current,cmd.apis);
    const plan=targets(inspect(current)),apis=new Set(cmd.apis);
    if(cmd.compare===true)for(const api of cmd.apis){
      for(const c of plan.pairs.get(api)?.candidates||[])apis.add(c.api);
    }
    const items=await probe([...apis],false);
    await this.write(async()=>{
      if((await this.load()).rev!==current.rev)return;
      const h=await this.health();rememberChecks(h,items);await this.store(h,null,false);
    });
    // A comparison includes the server-selected upstreams, keyed by URL. Keep
    // ordinary single/batch replies positional and free of address metadata.
    return reply(items.map(({api,status,ms,at})=>cmd.compare===true?{api,status,ms,at}:{status,ms,at}));
  }
  async load(){
    const saved=await this.storage.get('catalog');
    if(saved!==undefined){
      // Reuse only a legacy conversion of this storage revision until the first real write.
      // A manual-only installation may serve many subscription reads before that happens.
      if(this.legacy && this.legacy.rev===saved.rev)return this.legacy.view;
      const view=upgradeCatalog(saved,epoch());
      this.legacy=view===saved?null:{rev:saved.rev,view};
      return view;
    }
    // No preloaded sources, and no cold read can overwrite a concurrent first write.
    return start(epoch());
  }
  async authenticate(cmd,request){
    const now=epoch(),auth=(await this.storage.get('auth'))||{tries:[],sessions:[]};
    auth.tries=auth.tries.filter(t=>t>now-600);auth.sessions=auth.sessions.filter(s=>s.until>now);
    const e=this.env;
    const key=token=>digest(JSON.stringify([e.SESSION_SECRET,e.ADMIN_UUID,e.ADMIN_PASSWORD,token]));
    if(cmd.action==='login'){
      if(auth.tries.length>=6)return reply({error:'rate'},429);
      const password=typeof cmd.password==='string'?cmd.password:'';
      if(!matches(await digest(password),await digest(e.ADMIN_PASSWORD))){
        auth.tries.push(now);await this.storage.put('auth',auth);return reply({error:'login'},401);
      }
      const value=crypto.randomUUID()+crypto.randomUUID(),age=cmd.remember===true?7*86400:12*3600;
      auth.sessions=[{id:await key(value),until:now+age},...auth.sessions.slice(0,4)];auth.tries=[];
      await this.storage.put('auth',auth);return reply({ok:true},200,cookie(value,age));
    }
    const token=/(?:^|;\s*)__Host-mv=([0-9a-f-]{72})(?:;|$)/.exec(request.headers.get('Cookie')||'')?.[1];
    if(!token)return reply({error:'session'},401);
    const id=await key(token);
    if(!auth.sessions.some(s=>matches(s.id,id)))return reply({error:'session'},401);
    if(cmd.action==='logout'){
      auth.sessions=auth.sessions.filter(s=>s.id!==id);await this.storage.put('auth',auth);
      return reply({ok:true},200,cookie('',0));
    }
    return null;
  }
  async fetch(request){
    const path=new URL(request.url).pathname;
    if(path==='/status'||path==='/sub'||path==='/tvbox'){
      const s=await this.load();const {status,h}=report(s);
      if(path==='/status'){
        if(request.headers.get('X-Service-Features')==='multi-v1'){
          Object.assign(status,{multi:{inputs:h['X-Sub-Inputs'].split(',').filter(Boolean).map(e=>e==='ok'?null:e),
            cached:Number(h['X-Sub-Cached']),manual:!s.period||!h['X-Sub-Inputs']}});
        }
        return reply(status,200,h);
      }
      // Never fall back to unfiltered bundled data, even when the last approved item was blocked.
      if(!s.text)return empty(503);
      if(path==='/tvbox'){
        const sites=decodeFormat2(s.text).map(({key,name,api})=>({key,name,type:1,api,searchable:1,quickSearch:1,filterable:0}));
        return request.method==='HEAD'?new Response(null,{headers:{...headers,...h,'Content-Type':'application/json'}}):reply({sites},200,h);
      }
      return new Response(request.method==='HEAD'?null:s.text,{headers:{...headers,...h,'Content-Type':'text/plain; charset=UTF-8'}});
    }
    if(this.busy)return reply({error:'busy'},409);
    this.busy=true;
    try {
      const tick=path==='/tick';let cmd;
      try{cmd=await readCommand(request)}catch{return reply({error:'input'},400)}
      if(!tick){
        if(path!=='/admin'||cmd.action==='tick'||!validAdmin(this.env))return empty(404);
        const stop=await this.authenticate(cmd,request);if(stop)return stop;
      }
      const current=await this.load();
      if(cmd.action==='state')return reply(await this.state(current));
      if(!tick && cmd.action==='link'){
        if(!['sub','tvbox','tvbox-list'].includes(cmd.format)||!matches(this.env.SUB_KEY,this.env.SUB_KEY))return empty(400);
        return reply({path:'/'+cmd.format+'/'+this.env.SUB_KEY});
      }
      if(!tick && cmd.rev!==current.rev)return reply({error:'conflict'},409);
      try {
        if(cmd.action==='test')return reply(await testSource(cmd.url));
        if(cmd.action==='check'){
          if(this.checking)return reply({error:'busy'},409);
          this.checking=true;
          return this.manualCheck(current,cmd).catch(()=>reply({error:'input'},422)).finally(()=>{this.checking=false});
        }
        const changed=await apply(current,cmd,tick?cmd.at:epoch());
        if(changed!==current)await this.commit(changed,cmd);
        return tick?empty(204):reply(await this.state(changed));
      } catch(e){
        if(tick)throw e;
        const error=['capacity','last','duplicate','unavailable','blocked'].includes(e.message)?e.message:category(e);
        return reply({error},422);
      }
    } finally {this.busy=false;}
  }
}
export default {
  async fetch(request,env){
    try{
      const u=new URL(request.url);if(u.protocol!=='https:'||u.search)return empty(404);
      const delivery=/^\/(sub|tvbox|tvbox-list)\/([0-9a-f]{64})$/.exec(u.pathname);
      if(['GET','HEAD'].includes(request.method)&&delivery&&matches(delivery[2],env.SUB_KEY)){
        if(delivery[1]!=='tvbox-list')return await internal(env,delivery[1],{method:request.method});
        const ready=await internal(env,'sub',{method:'HEAD'});
        if(!ready.ok)return ready;
        return request.method==='HEAD'?new Response(null,{headers:{...headers,'Content-Type':'application/json'}}):
          reply({urls:[{name:'Moovie',url:u.origin+'/tvbox/'+env.SUB_KEY}]});
      }
      const bearer=/^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization')||'')?.[1];
      if(request.method==='GET' && u.pathname==='/status' && env.SUB_KEY!==env.STATUS_KEY && matches(bearer,env.STATUS_KEY))
        return await internal(env,'status',{headers:{'X-Service-Features':request.headers.get('X-Service-Features')||''}});
      if(!validAdmin(env)||u.pathname!=='/'+env.ADMIN_UUID)return empty(404);
      if(request.method==='GET'){
        const nonce=crypto.randomUUID().replaceAll('-','');
        return new Response(page(nonce),{headers:{...headers,'Content-Type':'text/html; charset=utf-8',
          'Content-Security-Policy':`default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`}});
      }
      if(request.method!=='POST'||request.headers.get('Origin')!==u.origin||request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return empty(403);
      if(!request.body)return empty(400);
      return await internal(env,'admin',{method:'POST',body:request.body,duplex:'half',headers:{Cookie:request.headers.get('Cookie')||''}});
    } catch {return empty(503)}
  },
  async scheduled(controller,env){
    const response=await internal(env,'tick',{method:'POST',body:JSON.stringify({action:'tick',at:Math.floor(controller.scheduledTime/1000)})});
    if(!response.ok)throw Error('Refresh unavailable');
  }
};
