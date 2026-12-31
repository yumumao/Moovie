// Staged entry point for the management edition. No request can select a DO name or internal route.
import {matches, category, decodeFormat2} from './worker.mjs';
import {apply,start,inspect,testSource,upgradeCatalog} from './catalog.mjs';
import {page} from './admin-ui.mjs';
import {savedRoutes,checkRoutes} from './route-check.mjs';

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
      if(cmd.action==='state')return reply(inspect(current));
      if(!tick && cmd.action==='link'){
        if(!['sub','tvbox','tvbox-list'].includes(cmd.format)||!matches(this.env.SUB_KEY,this.env.SUB_KEY))return empty(400);
        return reply({path:'/'+cmd.format+'/'+this.env.SUB_KEY});
      }
      if(!tick && cmd.rev!==current.rev)return reply({error:'conflict'},409);
      try {
        if(cmd.action==='test')return reply(await testSource(cmd.url));
        if(cmd.action==='check'){
          if(this.checking)return reply({error:'busy'},409);
          const urls=savedRoutes(current,cmd.apis);
          this.checking=true;
          // Return the promise without awaiting: release the catalog lock before external IO.
          return checkRoutes(urls).then(results=>reply(results)).finally(()=>{this.checking=false});
        }
        const changed=await apply(current,cmd,tick?cmd.at:epoch());
        if(changed!==current)await this.storage.put('catalog',changed);
        return tick?empty(204):reply(inspect(changed));
      } catch(e){
        if(tick)throw e;
        const error=['capacity','last','duplicate','unavailable'].includes(e.message)?e.message:category(e);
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
