import test from 'node:test';
import assert from 'node:assert/strict';
import {start,apply,inspect,parseSource,similar,sourceUrl} from './catalog.mjs';
import {pack,decodeFormat2} from './worker.mjs';
import {savedRoutes} from './route-check.mjs';
const site=(name,key)=>({key,name,api:`https://${key}.example.org/api/`,detail:`https://${key}.example.org`});
const first=site('银河星空资源','a'), other=site('山川影院','b');
const text=(...sites)=>pack({cache_time:7200,api_site:Object.fromEntries(sites.map(({key,...s})=>[key,s]))});
const json=(...sources)=>JSON.stringify({version:1,sources});
const raw=(...rows)=>JSON.stringify({total:rows.length,data:rows.map(r=>({...r,link:r.detail,status:'ok',health:{is_alive:true}}))});
function boot(){
 const s=start(100);s.text=text(first,other);s.seed=[first,other];s.count=2;
 s.approved={'a.example.org/api':true,'b.example.org/api':true};
 s.sources=['1','2','3'].map(id=>({id,name:'Demo '+id,url:`https://feed${id}.example.org/list`,enabled:true,rows:[],skipped:0,last:0}));
 return s;
}
const names=s=>s.text?decodeFormat2(s.text).map(r=>r.name):[];
const get=(s,code)=>inspect(s).rows.find(r=>r.id.startsWith(code+'.'));
const source=(x,y,z)=>async s=>{const r=[x,y,z][Number(s.id)-1];if(!r)throw Error('http-530');return r};
const refresh=(s,...b)=>apply(s,{action:'refresh'},200+s.rev,source(...b));
const decide=(s,code,action)=>apply(s,{action,ids:[get(s,code).id]},300+s.rev);
test('same address stays blocked across feeds; similar names on distinct URLs need separate review',async()=>{
  let s=await refresh(boot(),json(first),text(other),raw(first));
  s=await decide(s,'a','block');
  const copy=site('🎬 银河星空新版资源站（2）','c');
  const renamed={...first,name:'完全不同',api:first.api.slice(0,-1)};
  s=await refresh(s,json(renamed),text(other),raw(copy,site('遥远世界','d')));
  assert.deepEqual(names(s),[other.name]);
  assert.equal(get(s,'a').state,'blocked');assert.match(get(s,'a').reason,/网址/);
  assert.equal(get(s,'c').state,'pending');assert.match(get(s,'c').reason,/名称相似，网址不同/);
  assert.equal(get(s,'d').state,'pending');
  s=await decide(s,'c','allow');
  s=await refresh(JSON.parse(JSON.stringify(s)),json(renamed),text(other),raw(copy));
  assert.equal(get(s,'c').state,'accepted');assert.equal(get(s,'a').state,'blocked');
  assert.equal(names(s).length,2);
  assert(similar('极光森林','极光森木'));assert(!similar('电影资源','新闻资源'));
});
const gateway={...first,name:'银河星空加速',key:'proxy',api:'https://relay.example.org/?url='+encodeURIComponent(first.api)};
const alias={...first,name:'银河别名',api:first.api.slice(0,-1)};
async function legacyPair(){
 const s=await refresh(boot(),json(first),text(gateway),raw(alias));
 // Snapshot from the target-based version, before any per-link decisions.
 delete s.reviewByRoute;delete s.pendingReview;
 s.blocks={'a.example.org/api':{names:[first.name,gateway.name,alias.name],token:'deny'}};
 s.approved={};s.text='';s.count=0;
 return s;
}
test('three names, two links: release either one from a legacy block; undo, retry and refresh stay exact',async()=>{
 const old=await legacyPair(),before=structuredClone(old);
 const {rows}=inspect(old);assert.equal(rows.length,2);assert(rows.every(r=>r.permanent&&r.apis.length===1));
 assert.deepEqual(get(old,'a').names,[first.name,alias.name]);assert.deepEqual(get(old,'a').sources,['1','3']);
 assert.deepEqual(get(old,'relay').names,[gateway.name]);assert.deepEqual(get(old,'relay').sources,['2']);
 for(const [code,kept,api] of [['a','relay',first.api],['relay','a',gateway.api]]){
   const one=await decide(old,code,'allow');
   assert.deepEqual(decodeFormat2(one.text).map(r=>r.api),[api]);assert(get(one,kept).permanent);
   const off=await filter(one,false);assert.equal(off.text,one.text);
   assert.equal(inspect(one).stats.excluded,1);assert.equal(inspect(one).stats.duplicates,1);
   const undo=await apply(one,{action:'undo'},502);assert.equal(undo.count,0);assert.deepEqual(inspect(undo).rows,rows);
   const redo=await apply(undo,{action:'redo'},503);assert.equal(redo.text,one.text);
   let reload=await refresh(JSON.parse(JSON.stringify(redo)),json(first),text(gateway),raw(alias));
   assert.equal(reload.text,one.text);assert(get(reload,kept).permanent);
   reload=await decide(reload,kept,'allow');assert.equal(reload.count,2);
   reload=await decide(reload,code,'block');assert.equal(reload.count,1);assert.equal(get(reload,kept).state,'accepted');
 }
 assert.deepEqual(old,before);
});
test('legacy approval, adult exception, temporary block and pre-upgrade undo are preserved for known routes only',async()=>{
 const old=await legacyPair(),id=get(old,'a').id;
 old.flags[id]={names:[first.name],token:'flag'};old.marks={[id]:{adult:true,token:'adult'}};
 old.undo={action:'block',items:1,redo:false,patch:{entries:[['blocks',id,null],['approved',id,true],['exceptions',id,['flag','adult']]]}};
 const active=await apply(old,{action:'undo'},501);
 assert.equal(active.count,2);assert(inspect(active).released.every(r=>r.adult));
 const again=await apply(active,{action:'redo'},502);assert.equal(again.count,0);
 const one=await decide(again,'relay','allow');assert.equal(one.count,1);assert(inspect(one).released[0].adult);
 const paused={...old,approved:{[id]:true},blocks:{},paused:{[id]:[first.name]},exceptions:{[id]:['flag','adult']}};
 const onePaused=await decide(paused,'a','allow');assert.equal(onePaused.count,1);assert.equal(get(onePaused,'relay').kind,'manual');
 const extra={...gateway,api:gateway.api.replace('relay.','alt.')};
 const more=await refresh(onePaused,json(first),text(gateway),raw(extra));
 assert.equal(more.count,1);assert.equal(get(more,'alt').kind,'pending');assert(get(more,'alt').adult);
});
test('a new relay is not approved by a direct link and selection survives disappearance and reappearance',async()=>{
 let s=await refresh(boot(),json(first),text(gateway),raw(first));
 assert.equal(s.count,1);assert.equal(get(s,'relay').state,'pending');
 s=await apply(s,{action:'block',ids:inspect(s).rows.map(r=>r.id)},400);assert.equal(s.count,0);
 s=await refresh(s,json(other),text(other),raw(other));
 s=await decide(s,'a','allow');assert.deepEqual(names(s),[other.name]);
 s=await refresh(s,json(first),text(gateway),null);assert.equal(s.count,2);assert(get(s,'relay').permanent);
 s=await decide(s,'relay','allow');assert.equal(s.count,3);
});
test('manual decision persists, adult evidence beats old approvals, manual denies survive filtering off',async()=>{
 const c=site('未知站点','c');let s=await refresh(boot(),json(first),text(other),raw(c));
 assert.equal(get(s,'c').state,'pending');s=await decide(s,'c','allow');assert.equal(names(s).length,3);
 s=await refresh(s,json(first),text(other),raw({...c,tags:['成人']}));assert.equal(get(s,'c').state,'adult');
 s=await refresh(s,json(first),text(other),raw({...c,name:'改名'}));assert.equal(get(s,'c').state,'adult');
 s=await decide(s,'b','block');s=await apply(s,{action:'settings',adult:false,period:3600},500);
 assert.equal(get(s,'c').state,'accepted');assert.equal(get(s,'b').state,'blocked');
});
test('a failed upstream retains only its own rows, full outage preserves the last generated file',async()=>{
 let s=await refresh(boot(),json(first),text(other),raw(first));const next=s.next;
 s=await refresh(s,json({...first,name:'更新成功'}),null,raw(first));
 assert.deepEqual(names(s),['更新成功',other.name]);assert.equal(s.sources[1].error,'http-530');assert.equal(s.next,next);
 const old=s.text;s=await refresh(s,null,null,null);assert.equal(s.text,old);
 assert.equal(s.history[0].failed,3);
 await assert.rejects(apply(s,{action:'save',id:'2',name:'新地址',url:'https://new.example.org/s'},400,source()));
 assert.equal(s.text,old);
});
test('monitor parser rejects unhealthy rows; unsafe source URLs and fake formats fail closed',()=>{
 const m=JSON.parse(raw(first,other));m.data[0].status='down';assert.equal(parseSource(JSON.stringify(m)).rows.length,1);
 for(const x of ['file:///a','http://domain.example/a','https://127.0.0.1','https://a.local/s','https://example.com:81/','https://u:p@invalid','https://x.example/s#fragment'])assert.throws(()=>sourceUrl(x));
 for(const x of ['<html>',json(),'{"data":[]}',raw({...first,api:'http://bad.example/a'})])assert.throws(()=>parseSource(x));
 assert.equal(parseSource(JSON.stringify({api_site:{a:first}})).rows.length,1);
});

test('independent approvals survive new similar blocks, feed changes and later adult lookalikes',async()=>{
  const copy=site('银河星空官方','c'), twin=site(first.name,'d');
  let s=await refresh(boot(),json(first),text(other),raw(copy,twin));
  s=await decide(s,'c','allow');s=await decide(s,'a','block');
  assert.equal(get(s,'c').state,'accepted');assert.equal(get(s,'d').state,'pending');
  assert.equal(get(s,'d').similar,true);
  s=await decide(s,'d','block');assert.equal(get(s,'c').state,'accepted');
  s=await refresh(s,json(other),text(other),raw({...copy,name:'陌生名字'}));
  s=await refresh(JSON.parse(JSON.stringify(s)),json(first),text(other),raw(copy,twin));
  assert.equal(get(s,'c').state,'accepted');assert.equal(get(s,'a').state,'blocked');assert.equal(get(s,'d').kind,'manual');
  const adult=site('偏远小屋','f'), same=site('偏远小屋采集站','g');
  s=await refresh(s,json(other),text(other),raw({...adult,tags:['成人']},same));
  assert.equal(get(s,'g').state,'pending');assert(!get(s,'g').adult);assert(get(s,'g').similar);
  s=await decide(s,'g','allow');assert.equal(get(s,'f').state,'adult');assert.equal(get(s,'g').state,'accepted');
  s=await refresh(s,json(other),text(other),raw(adult,{...same,adult:true}));
  assert.equal(get(s,'g').kind,'adult');
});

test('legacy name-only holds move to pending without publishing; explicit choices are scoped and reversible',async()=>{
 const copy=site('银河星空官方','c'),more=site('银河星空资源','d');
 let s=await refresh(boot(),json(first),text(other),raw(copy,more));
 s=await decide(s,'a','block');const id=get(s,'c').id;
 // Simulate a decision superseded by a name-only hold in an older build.
 s.approved[id]=true;s.holds[id]=[s.blocks[get(s,'a').id].token];
 assert.equal(get(s,'c').state,'pending');assert.equal(get(s,'c').similar,true);
 const next=await refresh(s,json(first),text(other),raw(copy,more));assert.equal(next.text,s.text);
 const allowed=await decide(next,'c','allow');assert.equal(get(allowed,'c').state,'accepted');assert.equal(get(allowed,'d').state,'pending');
 assert.equal((await restore(allowed)).text,s.text);
 const denied=await decide(allowed,'d','block');assert.equal(get(denied,'c').state,'accepted');assert.equal(get(denied,'d').kind,'manual');
});

test('manual exclusion and manual adult labels also hint without cascading to unrelated URLs',async()=>{
 const copy=site('银河星空官方','c');
 const s=await refresh(boot(),json(first),text(other),raw(copy));
 const blocked=await decide(s,'a','block');assert(get(blocked,'c').similar);assert.equal(get(blocked,'c').kind,'pending');
 const approved=await decide(blocked,'c','allow');assert.equal(get(approved,'a').kind,'manual');
 const tagged=await apply(s,{action:'mark',ids:[get(s,'a').id],mark:true},900);
 assert.equal(get(tagged,'a').kind,'adult');assert(get(tagged,'c').similar);assert.equal(get(tagged,'c').kind,'pending');
 assert(!get(tagged,'c').adult);assert.equal(get(await decide(tagged,'a','allow'),'c').similar,false);
});

test('majority match also catches short three-character labels; cosmetic variants normalize',()=>{
  assert(similar('云星河资源站','云星海影视'));assert(similar('⚡银河资源（1）','🎬 银河采集站'));
  assert(!similar('南海','北海'));assert(!similar('云月影视','星空影院'));
});
test('an explicit exclusion is remembered even if an adult filter is toggled or a new near match was previously allowed',async()=>{
 const c=site('清风电影','c');let s=await refresh(boot(),json(first),text(other),raw(c));s=await decide(s,'c','block');
 s=await apply(s,{action:'settings',period:0,adult:false},500);assert.equal(s.next,0);assert.equal(get(s,'c').state,'blocked');
 assert.equal(await apply(s,{action:'tick'},600,()=>assert.fail('unexpected fetch')),s);
});

test('review keeps actual paired resource and website URLs for each route, never invents historical links',async()=>{
 const relay={...first,key:'relay',api:'https://relay.example.org/?url='+encodeURIComponent(first.api)};
 const directory={...first,detail:'https://info.example.org/path?site=a&lang=zh'};
 let s=await refresh(boot(),json(first),text(relay),raw(first,directory));
 assert.deepEqual(get(s,'a').links,[{api:first.api,detail:first.detail},{api:first.api,detail:directory.detail}]);
 assert.deepEqual(get(s,'relay').links,[{api:relay.api,detail:first.detail}]);
 assert.equal(get(s,'a').apis.length,1);
 s=await decide(s,'a','block');assert.equal(get(s,'a').links.length,2);
 s=await refresh(s,json(other),text(other),raw(other));assert.deepEqual(get(s,'a').links,[]);
});

const filter=(s,adult)=>apply(s,{action:'settings',adult,period:s.period},1000+s.rev);
test('filter off only releases adult-only exclusions, never pending, similar or manually blocked routes',async()=>{
 const adult={...site('远洋乐园','c'),adult:true}, pending=site('玉石翡翠','d'), alias=site('银河星空官方','e');
 let s=await refresh(boot(),json(first),text(other),raw(adult,pending,alias));
 s=await decide(s,'a','block');
 const reasons=()=>['a','b','c','d','e'].map(k=>get(s,k).kind);
 assert.deepEqual(reasons(),['manual','accepted','adult','pending','pending']);
 assert.deepEqual(names(s),[other.name]);
 s=await filter(s,false);assert.deepEqual(names(s),[other.name,adult.name]);
 assert(get(s,'c').auto);assert(get(s,'e').similar);assert(!get(s,'d').auto);
 assert.equal(get(s,'a').state,'blocked');assert.equal(get(s,'d').state,'pending');
 assert.equal(get(s,'e').state,'pending');assert.equal(inspect(s).stats.excluded,3);
 const f=site('新天地','f');s=await refresh(s,json(first),text(other),raw(adult,pending,alias,f));
 assert.equal(get(s,'f').state,'pending');assert.equal(s.count,2);
 const manual=await resource(s,'addResource',site('手动添加','g'));assert.equal(get(manual,'g').state,'pending');
 const edited=await resource(s,'editResource',{previous:other.api,...site('新地址','edited')});
 assert.equal(get(edited,'edited').state,'pending');assert.deepEqual(names(edited),[adult.name]);
 s=await filter(JSON.parse(JSON.stringify(s)),true);
 assert.deepEqual(reasons(),['manual','accepted','adult','pending','pending']);
 assert.equal(get(s,'f').state,'pending');assert.deepEqual(names(s),[other.name]);
 s=await decide(s,'c','allow');s=await decide(s,'d','allow');assert.equal(s.count,3);
 await assert.rejects(decide(s,'b','pause'));
});
test('manual and feed adult tags cannot promote a pending link, including after undo or reappearance',async()=>{
 const pending=site('未审新站','j'),feed=site('海滨','k');
 let s=await filter(await refresh(boot(),json(first),text(other),raw(pending,feed)),false);
 s=await apply(s,{action:'mark',ids:[get(s,'j').id],mark:true},801);
 assert.equal(get(s,'j').state,'pending');assert(get(s,'j').adult);
 s=await refresh(s,json(first),text(other),raw(first));
 s=await refresh(s,json(first),text(other),raw(pending,{...feed,adult:true}));
 assert(get(s,'k').adult);assert.equal(get(s,'k').state,'pending');assert.equal(s.count,2);
 const allowed=await decide(s,'j','allow');assert.equal(allowed.count,3);
 const undo=await restore(allowed);assert.equal(undo.text,s.text);assert.equal(get(undo,'j').kind,'pending');
 const redo=await restore(undo,'redo');assert.equal(redo.text,allowed.text);
});
test('legacy pauses merge with blocks, including missing links, old undo and redo',async()=>{
 let s=await refresh(boot(),json(first),text(other),raw(first));
 const id=get(s,'a').id,missing='absent.example.org/api';delete s.pendingReview;
 s.paused={[id]:[first.name],[missing]:['已消失']};s.adult=false;
 s.undo={action:'pause',items:1,at:502,redo:false,count:2,adult:false,patch:{entries:[['paused',id,null]]}};
 const before=structuredClone(s),info=inspect(s);assert.deepEqual(s,before);
 assert.equal(info.undo.action,'block');assert.equal(info.undo.count,2);assert.equal(info.count,1);
 assert.equal(info.rows.filter(r=>r.kind==='manual').length,2);assert.deepEqual(info.released.map(r=>r.api),[other.api]);
 const undone=await restore(s);assert.equal(undone.count,2);assert(!undone.paused);assert(undone.blocks[missing]);
 const redone=await restore(undone,'redo');assert.equal(redone.count,1);assert(redone.blocks[id]);
 const allowed=await decide(s,'a','allow');assert(!allowed.paused);assert.equal(allowed.count,2);
 assert.equal((await restore(allowed)).text,redone.text);
 const back=await refresh(redone,json(first),text(other),raw(site('回来','absent')));
 assert.equal(get(back,'absent').kind,'manual');assert.equal(back.count,1);
});
test('an old allow or redo that restores a pause becomes a manual block even with filtering off',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(first));
 const id=get(s,'a').id;delete s.pendingReview;s.adult=false;
 for(const redo of [true,false]){
   s.undo={action:redo?'pause':'allow',items:1,at:501,redo,count:2,adult:false,patch:{entries:[['paused',id,[first.name]]]}};
   const info=inspect(s);assert.equal(info.undo.count,1);assert.equal(info.undo.action,redo?'block':'allow');
   const next=await restore(s,redo?'redo':'undo');assert.deepEqual(names(next),[other.name]);
   assert(!next.paused);assert.equal(get(next,'a').kind,'manual');
   assert.equal((await restore(next,redo?'undo':'redo')).text,s.text);
 }
});
test('a similar link with adult evidence cannot skip review through settings, refresh, undo or redo',async()=>{
 const twin={...site('银河星空官方','c'),adult:true};
 let s=await decide(await refresh(boot(),json(first),text(other),raw(first)),'a','block');
 s=await refresh(s,json(first),text(other),raw(twin));
 assert(get(s,'c').similar);assert(get(s,'c').adult);assert.equal(get(s,'c').kind,'pending');
 const off=await filter(s,false);assert.equal(off.text,s.text);
 const undo=await restore(off);assert(undo.adult);assert.equal(undo.text,s.text);
 const redo=await restore(undo,'redo');assert(!redo.adult);assert.equal(redo.text,s.text);
 const synced=await apply(redo,{action:'tick'},redo.next,source(json(first),text(other),raw({...twin,name:'后来改名'})));
 assert.equal(get(synced,'c').state,'pending');assert.deepEqual(names(synced),[other.name]);
 const allowed=await decide(synced,'c','allow');assert.equal(allowed.count,2);assert.equal((await filter(allowed,true)).count,2);
});
test('released rows are exactly what the player sees; route aliases and ordering survive exclusions and refresh',async()=>{
 const relay={...first,key:'relay',api:'https://relay.example.org/?url='+encodeURIComponent(first.api)};
 let s=await decide(await refresh(boot(),json(first),text(other,relay),raw(first)),'relay','allow');
 const list=()=>inspect(s).released;
 assert.deepEqual(list().map(r=>r.name),names(s));assert.equal(list().length,3);
 const id=list()[1].route;
 const edit=(action,params)=>apply(s,{action,route:id,...params},2000+s.rev);
 s=await edit('rename',{name:'  我的频道  '});s=await edit('position',{position:1});
 assert.equal(names(s)[0],'我的频道');assert.deepEqual(list().map(r=>r.name),names(s));
 await assert.rejects(edit('rename',{name:'<bad>'}));await assert.rejects(edit('position',{position:4}));
 s=await decide(s,'b','block');assert.equal(list().length,2);
 await assert.rejects(edit('rename',{name:'隐藏项'}));
 s=await refresh(JSON.parse(JSON.stringify(s)),json(first),text(other,relay),raw(first));
 s=await decide(s,'b','allow');assert.equal(list()[0].name,'我的频道');
 s=await edit('rename',{name:''});assert.equal(list()[0].name,other.name);
 s=await decide(s,'a','block');assert.equal(list().length,2);assert.equal(get(s,'relay').state,'accepted');
 s=await filter(s,false);assert.equal(list().length,2);assert.equal(list()[0].route,id);
});

test('adult labels may be set during a block and edited later without releasing it',async()=>{
 let s=await refresh(boot(),json(first),text(other),raw({...other,tags:['成人']}));
 const act=(code,action,mark)=>apply(s,{action,ids:[get(s,code).id],mark},300+s.rev);
 s=await act('a','block',true);assert.equal(get(s,'a').kind,'manual');assert(get(s,'a').adult);
 s=await act('b','block',false);assert.equal(get(s,'b').kind,'manual');assert(!get(s,'b').adult);
 s=await act('a','mark',false);assert(get(s,'a').permanent);assert(!get(s,'a').adult);
 s=await act('a','mark',true);s=await filter(s,false);
 assert.deepEqual(names(s),[]);assert(get(s,'a').adult);
 s=await act('b','mark',null);assert(get(s,'b').adult);assert.equal(s.count,0);
 s=await filter(s,true);assert.equal(get(s,'b').kind,'manual');assert(get(s,'a').permanent);
 s=await act('a','allow');assert(get(s,'a').adult);assert(inspect(s).released[0].adult);
 s=await refresh(JSON.parse(JSON.stringify(s)),json(first),text(other),raw(first));
 assert(get(s,'a').adult);assert.equal(get(s,'a').state,'accepted');
 await assert.rejects(act('b','mark','not-a-boolean'));
});

test('marking alone cannot undo a block, approve a new target, or disable a name rule',async()=>{
 const copy=site('银河星空官方','c'), fresh=site('白玉山','d');
 let s=await refresh(boot(),json(first),text(other),raw(copy,fresh,{...other,adult:true}));
 const mark=(key,value)=>apply(s,{action:'mark',ids:[get(s,key).id],mark:value},900+s.rev);
 s=await decide(s,'a','block');s=await mark('c',false);assert.equal(get(s,'c').kind,'pending');
 s=await mark('d',true);assert.equal(get(s,'d').kind,'pending');assert(get(s,'d').adult);
 s=await mark('d',false);assert.equal(get(s,'d').kind,'pending');
 s=await mark('b',false);assert.equal(get(s,'b').kind,'pending');assert(!get(s,'b').adult);
 s=await mark('b',null);assert.equal(get(s,'b').kind,'pending');assert(get(s,'b').adult);
 s=await decide(s,'b','allow');assert(get(s,'b').adult);assert.equal(get(s,'b').state,'accepted');
 s=await mark('b',true);assert.equal(get(s,'b').state,'accepted');
 s=await mark('b',true);assert.equal(get(s,'b').state,'accepted');assert.equal(get(s,'b').mark,true);
 await assert.rejects(mark('d',undefined));
});

test('duplicate counts precede filters; first-seen survives renames, absence and later sync',async()=>{
 const copy={...first,key:'copy',api:first.api.slice(0,-1)},third=site('橙子频道','c');
 const mon=JSON.parse(raw(other,third,first));mon.data[2].status='down';
 let s=await refresh(boot(),json(first),text(other,copy),JSON.stringify(mon));
 let v=inspect(s);assert.deepEqual(v.stats,{raw:6,skipped:1,duplicates:2,unique:3,seed:0,excluded:1});
 assert.deepEqual(v.sources.map(r=>r.duplicates),[0,1,1]);assert.equal(get(s,'c').added,200);
 s=await decide(s,'a','block');assert.equal(inspect(s).stats.duplicates,2);assert.equal(inspect(s).stats.excluded,2);
 s=await refresh(s,json(other),text(other),raw(other));assert(!get(s,'c'));
 s=await refresh(s,json(first),text(other),raw({...third,name:'雪莲花'}));assert.equal(get(s,'c').added,200);
 s=await decide(s,'c','allow');const line=inspect(s).released.find(r=>r.id===get(s,'c').id);
 assert.equal(line.added,200);assert.deepEqual(line.sources,['3']);
 s=await apply(s,{action:'save',name:'新来源',url:'https://extra.example.org/source'},800,async()=>json(third));
 assert.equal(inspect(s).sources.at(-1).added,800);assert.equal(inspect(s).sources.at(-1).duplicates,1);
 delete s.firstSeen;assert.equal(get(s,'c').added,0);
 s=await refresh(s,json(first),text(other),raw(other,third,site('雪山湖泊','d')));
 assert.equal(get(s,'c').added,0);assert(get(s,'d').added>0);
});

const restore=(s,action='undo')=>apply(JSON.parse(JSON.stringify(s)),{action},400+s.rev,()=>assert.fail('unexpected fetch'));
test('one step reverts the entire review decision, including manual marks, exceptions and name warnings',async()=>{
 const copy=site('银河星空官方','c');
 let s=await refresh(boot(),json(first),text(other),raw(copy));
 assert.equal(inspect(s).undo,null);await assert.rejects(restore(s),/unavailable/);
 const a=get(s,'a').id,b=get(s,'b').id;
 const block=await apply(s,{action:'block',ids:[a,b,a],mark:true},301);
 assert.equal(block.count,0);assert.equal(get(block,'c').state,'pending');
 assert.deepEqual(inspect(block).undo,{action:'block',items:2,at:301,redo:false,count:2,adult:true});
 const restored=await restore(block);assert.equal(restored.text,s.text);assert.deepEqual(inspect(restored).rows,inspect(s).rows);
 assert.deepEqual(restored.holds,s.holds);assert.equal(restored.rev,block.rev+1);assert.equal(restored.history[0].target,'block');
 assert.equal(inspect(restored).undo.redo,true);await assert.rejects(restore(restored),/unavailable/);
 const again=await restore(restored,'redo');assert.deepEqual(again.blocks,block.blocks);assert.deepEqual(again.marks,block.marks);
 const allow=await apply(again,{action:'allow',ids:[a,b,get(again,'c').id]},308);
 assert.equal(allow.count,3);const revoked=await restore(allow);
 assert.deepEqual(inspect(revoked).rows,inspect(again).rows);assert.deepEqual(revoked.exceptions,again.exceptions);
 const newer=await apply(restored,{action:'block',ids:[b],mark:false},309);
 await assert.rejects(restore(newer,'redo'),/unavailable/);assert.equal((await restore(newer)).text,s.text);
});
test('source changes, aliases, position, settings and labels are reversible without extra reads',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(first));const route=inspect(s).released[1].route;
 for(const cmd of [{action:'move',id:'1',by:1},{action:'toggle',id:'2'},{action:'remove',id:'1'},
    {action:'save',id:'1',url:s.sources[0].url,name:'renamed'},
    {action:'save',id:'1',url:'https://new.example.org/list',name:'replaced'},
    {action:'save',url:'https://other.example.org/list',name:'added'},
    {action:'settings',period:0,adult:false},{action:'position',route,position:1},{action:'rename',route,name:'new name'},
    {action:'mark',ids:[get(s,'a').id],mark:true}]){
   const edited=await apply(s,cmd,330,async()=>json({...site('added','c'),adult:true}));
   assert.equal(inspect(edited).undo.action,cmd.action);
   const back=await restore(edited),again=await restore(back,'redo');
   for(const [actual,expected] of [[back,s],[again,edited]]){
     for(const k of ['sources','firstSeen','flags','period','next','adult','text'])assert.deepEqual(actual[k],expected[k],cmd.action+' '+k);
     assert.deepEqual(inspect(actual).released,inspect(expected).released);assert.deepEqual(inspect(actual).rows,inspect(expected).rows);
   }
 }
});
test('no-ops and failed edits preserve the last step, a real sync invalidates it without rolling back new data',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(first));
 const edited=await decide(s,'a','block');
 assert.equal(await apply(edited,{action:'tick'},220),edited);
 assert.equal(await apply(edited,{action:'settings',adult:edited.adult,period:edited.period},221),edited);
 await assert.rejects(apply(edited,{action:'remove',id:'absent'},222));
 assert.equal((await restore(edited)).text,s.text);
 const changed=await refresh(edited,json(first),text({...other,name:'changed'}),raw(first));
 assert.equal(inspect(changed).undo,null);await assert.rejects(restore(changed),/unavailable/);assert.deepEqual(names(changed),['changed']);
 const tick=await apply(edited,{action:'tick'},edited.next,source(json(first),text(other),raw(first)));
 assert.equal(inspect(tick).undo,null);assert.equal(tick.next,edited.next+edited.period);
});

test('reversal keeps legacy dates unknown, previews filter changes and does not keep older patches',async()=>{
 const old=await refresh(boot(),json(first),text(other),raw(first));delete old.firstSeen;
 assert.equal(await apply(old,{action:'tick'},250),old);
 const edit=await apply(old,{action:'settings',adult:false,period:0},300);
 assert.equal(inspect(edit).undo.adult,true);assert.equal(edit.undo.patch.sources,undefined);
 const restored=await restore(edit);assert.equal(inspect(restored).undo.adult,false);
 assert(inspect(restored).released.every(r=>r.added===0));assert.equal(old.firstSeen,undefined);
 const renamed=await apply(restored,{action:'save',id:'1',url:old.sources[0].url,name:'new'},305);
 assert(!JSON.stringify(renamed.undo).includes('example.org'));assert.equal((await restore(renamed)).sources[0].name,old.sources[0].name);
 const blocked=await decide(renamed,'b','block');assert.equal(inspect(blocked).undo.count,2);
 assert(!JSON.stringify(blocked.undo).includes('Demo 1'));assert.equal((await restore(blocked)).sources[0].name,'new');
});

test('applying a preview permutes only its slots, survives refresh, and is a single reversible step',async()=>{
 const c=site('铜铃','c'),d=site('水杉','d'),e=site('帆船','e');
 const data=[json(first,other,c),text(d),raw(e)];
 let s=await refresh(boot(),...data);
 s=await apply(s,{action:'allow',ids:['c','d','e'].map(code=>get(s,code).id)},240);
 const before=inspect(s).released;
 const sorted=await apply(s,{action:'reorder',positions:[5,1,3]},241);
 assert.deepEqual(inspect(sorted).released,[before[4],before[1],before[0],before[3],before[2]]);
 assert.deepEqual(names(sorted),[e.name,other.name,first.name,d.name,c.name]);
 assert.equal(sorted.rev,s.rev+1);assert.equal(inspect(sorted).undo.items,3);
 const undo=await restore(sorted);assert.equal(undo.text,s.text);
 const redo=await restore(undo,'redo');assert.equal(redo.text,sorted.text);
 const blocked=await decide(redo,'b','block');
 const full=await apply(blocked,{action:'reorder',positions:[4,3,2,1]},250);
 assert.deepEqual(names(full),[c.name,d.name,first.name,e.name]);
 const next=await refresh(JSON.parse(JSON.stringify(full)),json(c,other,first,site('新站','f')),text(d),raw(e));
 assert.equal(next.text,full.text);assert.equal(get(next,'f').state,'pending');
 const back=await decide(next,'b','allow');assert.deepEqual(names(back),[c.name,other.name,d.name,first.name,e.name]);
 const append=await decide(back,'f','allow');assert.deepEqual(names(append),[...names(back),'新站']);
 const moved=await apply(append,{action:'position',route:before[2].route,position:3},299);
 assert.deepEqual(names(moved),[other.name,d.name,c.name,first.name,e.name,'新站']);
});
test('sorting keeps duplicate labels, colliding keys and relay identities bound to the same routes',async()=>{
 const relay={...first,api:'https://relay.example.org/?url='+encodeURIComponent(first.api)};
 const same={...other,key:first.key,name:first.name};
 const s=await decide(await refresh(boot(),json(first),text(relay),raw(same)),'relay','allow');
 const before=decodeFormat2(s.text);assert.equal(before.length,3);
 const after=await apply(s,{action:'reorder',positions:[3,2,1]},400);
 assert.deepEqual(decodeFormat2(after.text),before.reverse());
 assert.deepEqual(after.approved,s.approved);assert.deepEqual(after.sources,s.sources);
 assert.equal((await restore(after)).text,s.text);
});
test('invalid and unchanged sort requests cannot publish targets or replace the previous undo',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(site('新站','c')));
 const current=await apply(s,{action:'rename',route:inspect(s).released[0].route,name:'优先'},290);
 for(const positions of [null,{},[],[1],[0,1],[1,1],[2,1,3],['2',1],[1.5,2],[2,3]]){
   await assert.rejects(apply(current,{action:'reorder',positions},301),/Bad input/);
 }
 assert.equal(await apply(current,{action:'reorder',positions:[1,2]},302),current);
 assert.equal(inspect(current).undo.action,'rename');assert.equal(get(current,'c').state,'pending');
});

test('an existing manual order and duplicate numbers remain intact until explicitly changed',async()=>{
 const s=boot(),copy={...other,name:first.name};
 s.order=['b.example.org/api','a.example.org/api'];
 const old=await refresh(s,json(first),text(copy),raw(first));
 assert.equal(inspect(old).released[0].api,other.api);
 const swapped=await apply(old,{action:'reorder',positions:[2,1]},300);
 assert.deepEqual(decodeFormat2(swapped.text),decodeFormat2(old.text).reverse());
 assert.equal((await restore(swapped)).text,old.text);
});

const resource=(s,action,fields)=>apply(s,{action,...fields},600+s.rev,()=>assert.fail('resource writes must not fetch'));
test('manual resources need no feeds, honor review, survive refresh, and can be edited, removed and restored',async()=>{
 let s=await resource(start(10),'addResource',{...first,detail:''});
 assert.equal(s.sources.length,0);assert.equal(s.count,0);assert.equal(get(s,'a').kind,'pending');
 assert.equal(inspect(s).stats.manual,1);assert.deepEqual(get(s,'a').sources,['manual']);
 assert.equal((await restore(s)).text,'');assert.equal(inspect(await restore(s)).rows.length,0);
 s=await decide(s,'a','allow');assert.deepEqual(names(s),[first.name]);
 assert.equal(savedRoutes(s,[first.api]).length,1);
 const second=await resource(s,'addResource',other);
 const ready=await decide(second,'b','allow');
 const edited=await resource(ready,'editResource',{previous:first.api,...first,name:'新名称',detail:'https://news.example.org/'});
 assert.deepEqual(names(edited),['新名称',other.name]);assert.equal(inspect(edited).released[0].detail,'https://news.example.org/');
 const removed=await resource(edited,'deleteResource',{previous:first.api});assert.deepEqual(names(removed),[other.name]);
 assert.equal((await restore(removed)).text,edited.text);
 const feed=await apply(edited,{action:'save',url:'https://feed.example.org/list',name:'feed'},800,async()=>json(first));
 const updated=await apply(feed,{action:'refresh'},850,async()=>json(first));
 assert.equal(inspect(updated).stats.duplicates,1);assert.deepEqual(names(updated),names(edited));
 const manualOnly=await apply(updated,{action:'remove',id:feed.sources[0].id},900);assert.equal(manualOnly.text,edited.text);
});
test('edits overlay every duplicate without touching feed cache; new targets return to review; reset and undo work',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(first));
 const original=await apply(s,{action:'reorder',positions:[2,1]},300);
 const fixed=site('正确名称','fixed');
 const edited=await resource(original,'editResource',{previous:first.api,...fixed});
 assert.deepEqual(edited.sources,original.sources);assert.deepEqual(names(edited),[other.name]);assert.equal(get(edited,'a'),undefined);
 assert.equal(inspect(edited).stats.duplicates,1);assert.equal(get(edited,'fixed').kind,'pending');
 assert.throws(()=>savedRoutes(edited,[first.api]));assert.equal(savedRoutes(edited,[fixed.api]).length,1);
 assert.equal((await restore(edited)).text,original.text);
 const allow=await decide(edited,'fixed','allow');assert.deepEqual(names(allow),[other.name,fixed.name]);
 const synced=await refresh(JSON.parse(JSON.stringify(allow)),json(first),text(other),raw(first));assert.equal(synced.text,allow.text);
 const reset=await resource(synced,'resetResource',{previous:fixed.api});assert.equal(reset.text,original.text);
 assert.equal((await restore(reset)).text,allow.text);
});
test('manual edits cannot evade a permanent block or adult detection, add a duplicate or link to an unsafe address',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(first));
 const blocked=await decide(s,'a','block');const fixed=site('新地址','fixed');
 const edited=await resource(blocked,'editResource',{previous:first.api,...fixed});
 assert.equal(get(edited,'fixed').kind,'pending');assert(get(edited,'a').permanent);assert.deepEqual(names(edited),[other.name]);
 const adult=await resource(s,'addResource',site('成人标记','adult'));assert.equal(get(adult,'adult').kind,'adult');
 const copy=await resource(blocked,'addResource',site('银河星空官方','copy'));assert.equal(get(copy,'copy').kind,'pending');
 for(const fields of [first,{...first,api:first.api.slice(0,-1)},{...fixed,api:'http://a.example.org/api'},
    {...fixed,detail:'https://127.0.0.1'},{...fixed,api:'https://u:p@invalid'},{...fixed,name:'<bad>'}]){
   await assert.rejects(resource(s,'addResource',fields));
 }
 await assert.rejects(resource(s,'editResource',{previous:first.api,...other}));
 await assert.rejects(resource(s,'deleteResource',{previous:first.api}));
 await assert.rejects(resource(s,'resetResource',{previous:first.api}));
});

test('editing a detail does not turn a manual label into an automatic adult rule',async()=>{
 const manual=await resource(start(5),'addResource',first);
 const marked=await apply(manual,{action:'mark',ids:[get(manual,'a').id],mark:true},100);
 const edited=await resource(marked,'editResource',{previous:first.api,...first,detail:'https://page.example.org'});
 const reset=await apply(edited,{action:'mark',ids:[get(edited,'a').id],mark:null},200);
 assert.equal(get(reset,'a').state,'pending');assert(!get(reset,'a').adult);
});

test('old relay-only decisions do not implicitly approve a direct link first seen after upgrade',async()=>{
 const s=await legacyPair();s.blocks={};s.approved={'a.example.org/api':true};
 delete s.firstSeen.routes['a.example.org/api'];s.sources[0].rows=[];s.sources[2].rows=[];
 assert.equal(get(s,'relay').state,'accepted');
 const more=await refresh(s,json(first),text(gateway),raw(alias));
 assert.equal(get(more,'a').state,'pending');assert.deepEqual(inspect(more).released.map(r=>r.api),[gateway.api]);
});
test('old missing relay remains blocked when only direct was released before it returned',async()=>{
 const s=await legacyPair();s.sources[1].rows=[];
 const one=await decide(s,'a','allow');assert.equal(one.count,1);assert(get(one,'relay').permanent);
 const more=await refresh(one,json(first),text(gateway),raw(alias));
 assert.equal(get(more,'relay').kind,'manual');assert.deepEqual(inspect(more).released.map(r=>r.api),[first.api]);
});

const fixedSite=site('手改线路','fixed');
const switched={...first,api:'https://next.example.org/api/'};
const publishEdit=(s,fields=fixedSite,previous=first.api)=>apply(s,{action:'editResource',previous,...fields,publish:true},700);
test('approved address correction keeps slot and alias across upstream changes, until explicit adoption',async()=>{
 let s=await refresh(boot(),json(first),text(other),raw(first));
 s=await apply(s,{action:'rename',route:get(s,'a').id,name:'置顶'},400);
 s=await apply(s,{action:'reorder',positions:[2,1]},401);
 const edited=await publishEdit(s);assert.deepEqual(names(edited),[other.name,'置顶']);
 assert.equal((await restore(edited)).text,s.text);
 const changed=await refresh(structuredClone(edited),json(switched),text(other),raw(first));
 assert.equal(changed.text,edited.text);assert.equal(get(changed,'next'),undefined);
 const correction=inspect(changed).editable.find(r=>r.api===fixedSite.api);
 assert.equal(correction.original,first.api);assert.deepEqual(correction.candidates.map(r=>r.api),[switched.api,first.api]);
 const kept=await apply(changed,{action:'keep',previous:fixedSite.api},900);assert.equal(kept.text,changed.text);
 await assert.rejects(apply(kept,{action:'adopt',previous:fixedSite.api,api:site('其他','fake').api},901));
 const adopted=await apply(kept,{action:'adopt',previous:fixedSite.api,api:switched.api},902);
 assert.deepEqual(decodeFormat2(adopted.text).map(r=>r.api),[other.api,switched.api]);assert.deepEqual(names(adopted),names(edited));
 assert.equal((await restore(adopted)).text,edited.text);
});
test('manual correction stays when the original disappears; a same-name different key remains separate',async()=>{
 const s=await refresh(boot(),json(first),text(other),raw(other));const edited=await publishEdit(s);
 const otherLink=site(first.name,'different');
 const changed=await refresh(edited,json(otherLink),text(other),raw(other));
 assert.equal(get(changed,'fixed').state,'accepted');assert.equal(get(changed,'different').state,'pending');
 assert.equal(inspect(changed).stats.unique,3);assert.deepEqual(inspect(changed).editable.find(r=>r.corrected).candidates,[]);
 assert.equal((await refresh(changed,json(switched),text(other),raw(other))).text,edited.text);
});
test('publish on edit requires an already released route, never unblocks a denied link',async()=>{
 const s=await refresh(boot(),json(first,fixedSite),text(other),raw(other));
 await assert.rejects(publishEdit(s,switched,fixedSite.api));
 const blocked=await decide(s,'fixed','block');const gone=await refresh(blocked,json(first),text(other),raw(other));
 await assert.rejects(publishEdit(gone),/blocked/);assert(get(gone,'fixed').permanent);
});
test('check policy defaults, validation, undo and redo are independent of source schedule',async()=>{
 const s=start(100),defaults=inspect(s).speed;assert.equal(defaults.days,3);assert.equal(defaults.delay,10);
 const settings=speed=>apply(s,{action:'settings',period:7200,adult:true,speed},200);
 for(const bad of [{days:0},{daily:1.2},{delay:-1},{auto:1},{requireSource:'yes'}])await assert.rejects(settings({...defaults,...bad}));
 const speed={...defaults,days:2,daily:2,delay:15,excluded:false};const a=await settings(speed);
 assert.deepEqual(inspect(a).speed,speed);const b=await restore(a);assert.deepEqual(inspect(b).speed,defaults);
 assert.deepEqual(inspect(await apply(b,{action:'redo'},600)).speed,speed);
});

test('an upstream that catches up to the correction cannot mask the manual record, including a legacy override',async()=>{
 let s=await refresh(boot(),json(first),text(other),raw(other));s=await publishEdit(s);
 s.overrides['a.example.org/api']={name:fixedSite.name,api:fixedSite.api,detail:fixedSite.detail};
 s=await refresh(s,json({...fixedSite,name:'上游改名'}),text(other),raw(other));
 assert.equal(get(s,'fixed').state,'accepted');const item=inspect(s).editable.find(x=>x.api===fixedSite.api);
 assert(item.corrected);assert.equal(item.name,fixedSite.name);assert.equal(item.candidates[0].api,fixedSite.api);
});
