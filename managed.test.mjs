import test from 'node:test';
import assert from 'node:assert/strict';
import {timingSafeEqual} from 'node:crypto';
import worker, {CatalogStore} from './managed.mjs';
import {pack,decodeFormat2} from './worker.mjs';
import {start} from './catalog.mjs';
crypto.subtle.timingSafeEqual??=timingSafeEqual;
const base='https://local.invalid';
const row={key:'demo',name:'Demo',api:'https://demo.example.org/api',detail:'https://demo.example.org'};
const seed=pack({cache_time:7200,api_site:{demo:{name:row.name,api:row.api,detail:row.detail}}});
function fixture(empty=false){
 const data=new Map();const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 const env={ADMIN_UUID:crypto.randomUUID(),ADMIN_PASSWORD:crypto.randomUUID(),SESSION_SECRET:crypto.randomUUID(),SUB_KEY:'1'.repeat(64),STATUS_KEY:'2'.repeat(64)};
 if(!empty){
   const s=start(100);s.text=seed;s.seed=[row];s.count=1;s.success=s.attempt=1;s.approved={'demo.example.org/api':true};
   s.sources=['1','2','3'].map(id=>({id,name:'Feed '+id,url:`https://feed${id}.example.org/list`,enabled:true,rows:[],skipped:0,last:0}));
   data.set('catalog',s);
 }
 const store=new CatalogStore({storage},env);env.CATALOG={idFromName:()=>1,get:()=>store};
 const admin='/'+env.ADMIN_UUID,sub='/sub/'+env.SUB_KEY;
 const call=(path,headers={},body)=>worker.fetch(new Request(base+path,{headers,method:body?'POST':'GET',body:body&&JSON.stringify(body)}),env);
 const post=(body,cookie='',origin=base)=>call(admin,{cookie,origin,'Content-Type':'application/json'},body);
 async function login(){const res=await post({action:'login',password:env.ADMIN_PASSWORD});assert.equal(res.status,200);const c=res.headers.get('set-cookie');assert(c.includes('Secure')&&c.includes('HttpOnly')&&c.includes('SameSite=Strict'));return c.split(';')[0]}
 return {env,data,sub,admin,call,post,login};
}
test('hidden path and password required, same-origin writes, rotated secrets and logout invalidate sessions',async()=>{
 const {env,admin,call,post,login}=fixture();
 assert.equal((await call('/')).status,404);assert.equal((await call(admin+'?a=1')).status,404);
 assert.equal((await post({action:'state'})).status,401);
 const cookie=await login();assert.equal((await post({action:'state'},cookie,'https://wrong.invalid')).status,403);
 assert.equal((await post({action:'state'},cookie)).status,200);
 assert.equal((await post({action:'logout'},cookie)).status,200);assert.equal((await post({action:'state'},cookie)).status,401);
 const other=await login();env.ADMIN_PASSWORD=crypto.randomUUID();assert.equal((await post({action:'state'},other)).status,401);
 env.SESSION_SECRET='';assert.equal((await call(admin)).status,404);
});
test('limit incorrect login attempts',async()=>{
 const {post}=fixture();for(let i=0;i<6;i++)assert.equal((await post({action:'login',password:'no'})).status,401);
 assert.equal((await post({action:'login',password:'no'})).status,429);
});
test('manual review takes effect on both paths; no fallback after last item removed or on storage failure',async()=>{
 const {call,sub,env,post,login}=fixture();const c=await login();
 assert.equal(await (await call(sub)).text(),seed);
 const info=await (await post({action:'state'},c)).json();assert.equal(info.count,1);
 const block={action:'block',ids:[info.rows[0].id],rev:info.rev};assert.equal((await post(block,c)).status,200);
 assert.equal((await post(block,c)).status,409);assert.equal((await call(sub)).status,503);
 assert.equal((await call('/status',{Authorization:'Bearer '+env.SUB_KEY})).status,404);
 const r=await call('/status',{Authorization:'Bearer '+env.STATUS_KEY});assert.equal(r.status,200);
 const data=await r.text();assert(!/https:|demo|sources/.test(data));assert.equal(JSON.parse(data).state,'snapshot');
 env.CATALOG.get=()=>{throw Error('unavailable')};assert.equal((await call(sub)).status,503);
});
test('one writer, read during refresh, scheduled due check, multi-source results and no credential forwarding',async t=>{
 const {env,sub,post,call,login}=fixture();const c=await login();
 let release;const blocked=new Promise(r=>{release=r});let started;const ready=new Promise(r=>{started=r});
 let count=0;t.mock.method(globalThis,'fetch',async (url,opts)=>{
   count++;assert.equal(opts.redirect,'manual');assert(!opts.headers.Authorization);
   if(url.includes('feed3.'))return new Response('',{status:503});
   started();await blocked;return Response.json({version:1,sources:[row]});
 });
 const r=post({action:'refresh',rev:0},c);await ready;
 assert.equal((await post({action:'refresh',rev:0},c)).status,409);assert.equal(await (await call(sub)).text(),seed);
 release();const s=await (await r).json();assert.equal(s.history[0].ok,2);assert.equal(s.history[0].failed,1);
 const status=await call('/status',{Authorization:'Bearer '+env.STATUS_KEY});assert.equal((await status.json()).state,'stale');
 assert.equal(status.headers.get('x-sub-inputs'),'ok,ok,http-503');
 await worker.scheduled({scheduledTime:(s.next-900)*1000},env);assert.equal(count,3);
 await worker.scheduled({scheduledTime:s.next*1000},env);assert.equal(count,6);
 await worker.scheduled({scheduledTime:s.next*1000},env);assert.equal(count,6);
});

test('management UI uses a nonce, offers review/restore and source controls, never embeds credentials',async()=>{
 const {env,call,admin}=fixture();const res=await call(admin);const html=await res.text();
 assert.equal(res.status,200);assert(res.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
 for(const name of ['待审核','已排除','放行','屏蔽','添加来源','更新周期','立即更新','清除成人资源'])assert(html.includes(name),name);
 for(const v of Object.values(env).filter(v=>typeof v==='string'))assert(!html.includes(v));
});

test('only opted-in status clients see redacted N-source stats',async()=>{
  const {env,call}=fixture();const hdr={Authorization:'Bearer '+env.STATUS_KEY};
  const legacy=await (await call('/status',hdr)).json();assert(!legacy.multi && !legacy.merge);
  const newer=await (await call('/status',{...hdr,'X-Service-Features':'multi-v1'})).json();
  assert.deepEqual(newer.multi,{inputs:Array(3).fill('uninitialized'),cached:0,manual:false});
});

test('empty install makes no external requests; first user feed, review and settings survive a new object instance',async t=>{
 const {env,data,post,login,sub,call}=fixture(true);const c=await login();let reads=0;
 t.mock.method(globalThis,'fetch',async()=>{reads++;return Response.json({version:1,sources:[row]})});
 const info=async()=>(await (await post({action:'state'},c)).json());
 const current=await info();assert.deepEqual(current.sources,[]);assert.deepEqual(current.released,[]);assert(current.adult);
 assert.equal((await call(sub)).status,503);await worker.scheduled({scheduledTime:(current.next+3600)*1000},env);assert.equal(reads,0);
 const write=async data=>{const r=await post({...data,rev:(await info()).rev},c);assert.equal(r.status,200);return r.json()};
 const feed=await write({action:'save',url:'https://example.org/list',name:'Example'});
 assert.equal(feed.rows[0].kind,'pending');assert.equal((await call(sub)).status,503);assert.equal(reads,1);
 await write({action:'allow',ids:[feed.rows[0].id]});await write({action:'settings',adult:true,period:3600});
 const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 const store=new CatalogStore({storage},env);env.CATALOG.get=()=>store;
 assert.equal((await info()).period,3600);assert.equal((await info()).sources.length,1);
 assert.equal(await (await call(sub)).text(),seed);assert.equal(reads,1);
 const end=await write({action:'remove',id:feed.sources[0].id});assert.deepEqual(end.sources,[]);assert.equal((await call(sub)).status,503);
});

test('emergency read-only entry keeps decisions, cannot reseed, update, or accept admin requests',async()=>{
 const {default:freeze,CatalogStore:Frozen}=await import('./freeze.mjs');
 const {env,data,admin,sub}=fixture(true);let writes=0;
 const store=new Frozen({storage:{get:async k=>structuredClone(data.get(k)),put:()=>writes++}},env);
 env.CATALOG={idFromName:id=>{assert.equal(id,'private-subscription');return 1},get:()=>store};
 const read=(path,method='GET')=>freeze.fetch(new Request(base+path,{method}),env);
 assert.equal((await read(sub)).status,503);
 data.set('catalog',{text:seed,count:1});assert.equal(await (await read(sub)).text(),seed);
 assert.equal((await read(admin)).status,404);assert.equal((await read(sub,'POST')).status,404);
 assert.equal((await read('/sub/'+'f'.repeat(64))).status,404);
 assert.equal(await (await read(sub,'HEAD')).text(),'');
 data.set('catalog',{text:seed,count:1,adult:false,paused:{}});assert.equal((await read(sub)).status,503);
 data.set('catalog',{text:seed,count:1,adult:false,pendingReview:{}});assert.equal(await (await read(sub)).text(),seed);
 data.set('catalog',{text:'',count:0});assert.equal((await read(sub)).status,503);
 await freeze.scheduled({},env);assert.equal(writes,0);
});

test('the production configuration always uses the managed entry and SQLite store',async()=>{
 const {readFile}=await import('node:fs/promises');
 const cfg=JSON.parse(await readFile(new URL('./wrangler.json',import.meta.url),'utf8'));
 assert.equal(cfg.main,'managed.mjs');assert.equal(cfg.durable_objects.bindings[0].name,'CATALOG');
 assert(cfg.migrations.some(m=>m.new_sqlite_classes?.includes('CatalogStore')));
});

test('manual checks are authenticated, limited to stored routes and never mutate review or publish media data',async t=>{
 const {post,login,data,sub,call}=fixture();const cmd={action:'check',apis:[row.api],rev:0};
 const responses=[()=>Response.json({code:1,list:[{vod_id:7,vod_name:'private fixture'}]}),
  ()=>Response.json({list:[]}),()=>new Response('<html>private fixture</html>'),()=>Response.json({list:[{}]}),
  ()=>new Response('private fixture',{status:503}),()=>new Response('x'.repeat(524289)),
  ()=>{throw new DOMException('private fixture','TimeoutError')},()=>new Response(null,{status:302,headers:{Location:row.api}}),
  ()=>Response.json({code:0,list:[{vod_id:1,vod_name:'private fixture'}]}),
  ()=>new Response('private fixture',{status:403}),()=>new Response('private fixture',{status:530}),
  ()=>Response.json({data:[]}),()=>new Response('private fixture'),()=>new Response('<?xml version="1.0"?><rss/>'),
  ()=>new Response('  '),()=>new Response(null,{status:204})];
 let calls=0;t.mock.method(globalThis,'fetch',async (url,opts)=>{
  const u=new URL(url);assert.equal(u.origin+u.pathname,row.api);assert.equal(u.searchParams.get('ac'),'list');assert.equal(u.searchParams.get('pg'),'1');
  assert.equal(opts.redirect,'manual');assert(opts.signal);assert(!new Headers(opts.headers).has('cookie'));assert(!new Headers(opts.headers).has('authorization'));
  return responses[calls++]();
 });
 assert.equal((await post(cmd)).status,401);const c=await login();const before=await (await post({action:'state'},c)).json();
 for(const apis of [[],[row.api,'https://other.example.org/api'],[row.api,row.api],Array(4).fill(row.api)])
   assert.equal((await post({...cmd,apis},c)).status,422);
 assert.equal(calls,0);assert.equal((await post({...cmd,rev:1},c)).status,409);
 for(const expected of ['ok','empty','html','fields','http-503','size','timeout','http-302','code',
   'http-403','http-530','list','not-json','xml','blank','blank']){
   const response=await post(cmd,c);assert.equal(response.status,200);
   const [result]=await response.json();assert.equal(result.status,expected);assert(result.ms>=0);
   assert(!/private|https:|vod_name/.test(JSON.stringify(result)));
 }
 assert.equal(calls,16);assert.deepEqual(await (await post({action:'state'},c)).json(),before);
 assert.equal(await (await call(sub)).text(),seed);assert.equal(data.get('catalog').history.length,0);
});
test('a slow interface check does not lock out sync or accept overlapping checks',async t=>{
 const {login,post}=fixture(),c=await login();let done,signal;
 const waiting=new Promise(r=>signal=r),latch=new Promise(r=>done=r);
 t.mock.method(globalThis,'fetch',async()=>{signal();await latch;return Response.json({list:[]})});
 const cmd={action:'check',apis:[row.api],rev:0};const r=post(cmd,c);await Promise.race([waiting,r.then(()=>assert.fail('check did not start'))]);
 assert.equal((await post(cmd,c)).status,409);
 assert.equal((await post({action:'settings',adult:true,period:3600,rev:0},c)).status,200);
 done();assert.equal((await r).status,200);
});

test('format selector returns a protected link only on request; TVBox sites and index follow the real subscription',async()=>{
 const {login,call,sub,post,env}=fixture(),c=await login();
 const getLink=async format=>(await (await post({action:'link',format},c)).json()).path;
 const sites=await getLink('tvbox'),index=await getLink('tvbox-list');
 assert.equal(await getLink('sub'),sub);assert.equal((await post({action:'link',format:'tvbox'})).status,401);
 assert.equal((await post({action:'link',format:'none'},c)).status,400);
 assert.equal((await call('/tvbox/'+env.STATUS_KEY)).status,404);
 assert.equal((await call(sites+'?x=1')).status,404);
 assert.equal((await call(sub)).status,200);assert.equal(await (await call(sub)).text(),seed);
 const config=await (await call(sites)).json();assert.deepEqual(config.sites,[{key:row.key,name:row.name,type:1,api:row.api,searchable:1,quickSearch:1,filterable:0}]);
 assert.deepEqual((await (await call(index)).json()).urls,[{name:'Moovie',url:base+sites}]);
 const info=await (await post({action:'state'},c)).json();assert(!JSON.stringify(info).includes(env.SUB_KEY));
 const edited=await (await post({action:'rename',route:info.released[0].route,name:'Edited',rev:info.rev},c)).json();
 assert.equal((await (await call(sites)).json()).sites[0].name,'Edited');
 await post({action:'block',ids:[info.rows[0].id],rev:edited.rev},c);
 for(const path of [sub,sites,index])assert.equal((await call(path)).status,503);
});

test('undo is private, revision-checked, durable across object restarts and updates both feeds atomically',async t=>{
 const {env,post,login,data,call,sub}=fixture(true),cookie=await login();let reads=0;
 t.mock.method(globalThis,'fetch',async()=>{reads++;return Response.json({version:1,sources:[row]})});
 const write=async body=>{const r=await post(body,cookie);assert.equal(r.status,200);return r.json()};
 const feed=await write({action:'save',rev:0,name:'UniqueList',url:'https://hidden.example.org/list'});
 const approved=await write({action:'allow',rev:1,ids:[feed.rows[0].id]});
 const tv='/tvbox/'+env.SUB_KEY,config=await (await call(tv)).text();assert.equal(approved.count,1);
 const deleted=await write({action:'remove',rev:2,id:feed.sources[0].id});
 assert.equal(deleted.undo.action,'remove');assert(!/UniqueList|hidden\.example|demo\.example/.test(JSON.stringify(deleted)));
 assert.equal((await call(tv)).status,503);assert.equal((await call(sub)).status,503);
 const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 const again=new CatalogStore({storage},env);env.CATALOG.get=()=>again;
 assert.deepEqual((await write({action:'state'})).undo,deleted.undo);
 assert.equal((await post({action:'undo',rev:3})).status,401);
 assert.equal((await post({action:'undo',rev:2},cookie)).status,409);
 assert.equal((await post({action:'redo',rev:3},cookie)).status,422);
 const restored=await write({action:'undo',rev:3,sources:[],undo:{action:'bad'}});
 assert.deepEqual(restored.sources,feed.sources);assert.equal(restored.rev,4);
 assert.equal(await (await call(sub)).text(),seed);assert.equal(await (await call(tv)).text(),config);
 assert.equal((await post({action:'undo',rev:3},cookie)).status,409);
 assert.equal((await write({action:'redo',rev:4})).count,0);assert.equal(reads,1);
 assert(!/UniqueList|hidden\.example|demo\.example/.test(await (await call('/status',{Authorization:'Bearer '+env.STATUS_KEY})).text()));
});

test('admin applies displayed order with a single revision to Base58 and TVBox, never from stale tabs',async t=>{
 const {env,post,login,call,sub}=fixture(true),c=await login();
 const rows=[row,{key:'123',name:'Second',api:'https://second.example.org/api'},
   {key:'third',name:'Third',api:'https://third.example.org/api'}];
 t.mock.method(globalThis,'fetch',async()=>Response.json({version:1,sources:rows}));
 const write=async cmd=>{const r=await post(cmd,c);assert.equal(r.status,200);return r.json()};
 const feed=await write({action:'save',name:'Feed',url:'https://feed.example.org/list',rev:0});
 const initial=await write({action:'allow',ids:feed.rows.map(r=>r.id),rev:feed.rev});
 const before=await (await call(sub)).text(),tv='/tvbox/'+env.SUB_KEY;
 const command={action:'reorder',positions:[3,2,1],rev:initial.rev};
 assert.equal((await post(command)).status,401);
 assert.equal((await post({...command,positions:[2,2]},c)).status,422);
 const sorted=await write(command);assert.equal((await post(command,c)).status,409);
 const expected=initial.released.map(x=>x.api).reverse();
 assert.deepEqual(sorted.released.map(x=>x.api),expected);
 assert.deepEqual(decodeFormat2(await (await call(sub)).text()).map(x=>x.api),expected);
 assert.deepEqual((await (await call(tv)).json()).sites.map(x=>x.api),expected);
 assert.equal((await (await call('/tvbox-list/'+env.SUB_KEY)).json()).urls[0].url,base+tv);
 await write({action:'undo',rev:sorted.rev});assert.equal(await (await call(sub)).text(),before);
});

test('manual-only catalog is private, persists across restarts, and never needs an upstream',async t=>{
 const {env,data,post,login,sub,call}=fixture(true);let reads=0;
 t.mock.method(globalThis,'fetch',async()=>{reads++;throw Error('unexpected fetch')});
 const add={action:'addResource',rev:0,...row};assert.equal((await post(add)).status,401);
 const c=await login();const write=async body=>{const r=await post(body,c);assert.equal(r.status,200);return r.json()};
 const pending=await write(add);assert.equal(pending.rows[0].kind,'pending');assert.equal((await call(sub)).status,503);
 const live=await write({action:'allow',rev:1,ids:[pending.rows[0].id]});assert.equal(live.count,1);
 const updated=await write({action:'editResource',rev:2,...row,name:'Edited',previous:row.api});
 assert.equal(updated.released[0].name,'Edited');assert.equal((await post(add,c)).status,409);
 const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 data.get('catalog').next=1;const store=new CatalogStore({storage},env);env.CATALOG.get=()=>store;
 assert.equal((await write({action:'state'})).editable[0].manual,true);
 assert.equal(decodeFormat2(await (await call(sub)).text())[0].name,'Edited');
 assert.equal((await (await call('/tvbox/'+env.SUB_KEY)).json()).sites[0].name,'Edited');
 const report=await (await call('/status',{Authorization:'Bearer '+env.STATUS_KEY,'X-Service-Features':'multi-v1'})).json();
 assert.equal(report.state,'ok');assert.deepEqual(report.multi,{inputs:[],cached:0,manual:true});
 await worker.scheduled({scheduledTime:Date.now()},env);assert.equal(reads,0);
});

test('a single legacy blocked link selection survives restart and is the only Moovie and TVBox route',async()=>{
 const relay={...row,key:'gateway',name:'Gateway',api:'https://relay.example.org/?url='+encodeURIComponent(row.api)};
 for(const selected of [row,relay]){
   const {env,data,post,login,call,sub}=fixture(),cookie=await login();
   const old=data.get('catalog');delete old.reviewByRoute;
   old.seed=[row,{...row,key:'alias',name:'Other name'},relay];old.approved={};old.count=0;old.text='';
   old.blocks={'demo.example.org/api':{names:old.seed.map(r=>r.name),token:'legacy'}};
   const state=async()=> (await post({action:'state'},cookie)).json();
   const initial=await state();assert.equal(initial.rows.length,2);assert(!data.get('catalog').reviewByRoute);
   const id=initial.rows.find(r=>r.apis.includes(selected.api)).id;
   const result=await post({action:'allow',ids:[id],rev:initial.rev},cookie);assert.equal(result.status,200);
   const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
   env.CATALOG.get=()=>new CatalogStore({storage},env);
   const next=await state();assert.equal(next.count,1);assert(next.rows.find(r=>r.id!==id).permanent);
   assert.deepEqual(next.released.map(r=>r.route),[id]);
   assert.deepEqual(decodeFormat2(await (await call(sub)).text()).map(r=>r.api),[selected.api]);
   const sites='/tvbox/'+env.SUB_KEY,index='/tvbox-list/'+env.SUB_KEY;
   assert.deepEqual((await (await call(sites)).json()).sites.map(r=>r.api),[selected.api]);
   assert.equal((await (await call(index)).json()).urls[0].url,base+sites);
   assert.equal((await post({action:'undo',rev:next.rev},cookie)).status,200);
   for(const path of [sub,sites,index])assert.equal((await call(path)).status,503);
 }
});

test('old cached unreviewed and paused links are excluded on the first request, before a write or refresh',async()=>{
 const {data,env,post,login,call,sub}=fixture(),cookie=await login();
 const s=data.get('catalog');delete s.pendingReview;s.adult=false;
 const b={...row,key:'other',name:'Other',api:'https://other.example.org/api'};
 const c={...row,key:'third',name:'Third',api:'https://third.example.org/api'};
 s.seed=[row,b,c];s.count=3;s.approved['other.example.org/api']=true;
 s.paused={'other.example.org/api':['Other']};
 s.text=pack({cache_time:7200,api_site:Object.fromEntries(s.seed.map(({key,...r})=>[key,r]))});
 const before=structuredClone(s),tv='/tvbox/'+env.SUB_KEY;
 assert.deepEqual(decodeFormat2(await (await call(sub)).text()).map(r=>r.api),[row.api]);
 assert.deepEqual((await (await call(tv)).json()).sites.map(r=>r.api),[row.api]);
 const info=await (await post({action:'state'},cookie)).json();
 assert.equal(info.count,1);assert.deepEqual(info.rows.map(r=>r.state),['accepted','blocked','pending']);
 assert.deepEqual(data.get('catalog'),before);
 assert.equal((await post({action:'block',ids:[info.rows[0].id],rev:before.rev},cookie)).status,409);
 assert.equal((await post({action:'pause',ids:[info.rows[0].id],rev:info.rev},cookie)).status,422);
 assert.deepEqual(data.get('catalog'),before);
 assert.equal((await post({action:'block',ids:[info.rows[0].id],rev:info.rev},cookie)).status,200);
 assert(!data.get('catalog').paused);assert(data.get('catalog').blocks['other.example.org/api']);
 for(const p of [sub,tv,'/tvbox-list/'+env.SUB_KEY])assert.equal((await call(p)).status,503);
});
