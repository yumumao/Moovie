// Only validated, stored endpoints. No browsing, playback or storage of titles.
import {sourceUrl,entries} from './catalog.mjs';
const maxBytes=512*1024;
export function savedRoutes(s,apis){
  if(!Array.isArray(apis)||!apis.length||apis.length>3||new Set(apis).size!==apis.length)throw Error('Bad selection');
  const stored=new Set(entries(s).map(r=>r.api));
  return apis.map(api=>{
    if(!stored.has(api))throw Error('Bad selection');
    return listUrl(api);
  });
}
async function check(url){
  const started=Date.now(),signal=AbortSignal.timeout(7000);
  const result=status=>({status,ms:Math.max(0,Date.now()-started)});
  try{
    const res=await fetch(url,{redirect:'manual',signal,headers:{Accept:'application/json'},cf:{cacheTtl:0}});
    if(!res.ok || Number(res.headers.get('content-length'))>maxBytes){
      await res.body?.cancel();return result(res.ok?'size':'http-'+res.status);
    }
    if(!res.body)return result('blank');
    const decoder=new TextDecoder();let size=0,body='';
    for await(const chunk of res.body){
      size+=chunk.byteLength;if(size>maxBytes)return result('size');
      body+=decoder.decode(chunk,{stream:true});
    }
    const text=(body+decoder.decode()).trim();
    if(!text)return result('blank');
    if(/^(?:<!doctype\s+html\b|<html\b|<head\b|<body\b)/i.test(text))return result('html');
    if(/^<(?:\?xml\b|rss\b|list\b)/i.test(text))return result('xml');
    const parsed=JSON.parse(text);
    if(parsed?.code!=null && ![1,200,'1','200'].includes(parsed.code))return result('code');
    if(!Array.isArray(parsed?.list))return result('list');
    if(!parsed.list.length)return result('empty');
    const valid=parsed.list.some(r=>typeof r?.vod_name==='string' && r.vod_name.trim() &&
      (typeof r.vod_id==='number' || (typeof r.vod_id==='string' && r.vod_id.trim())));
    return result(valid?'ok':'fields');
  }catch(e){
    return result(signal.aborted||['TimeoutError','AbortError'].includes(e.name)?'timeout':e instanceof SyntaxError?'not-json':'network');
  }
}


function listUrl(api){
  const u=new URL(sourceUrl(api));
  u.searchParams.set('ac','list');u.searchParams.set('pg','1');return u.href;
}
// Never use a client-supplied comparison address. Candidates are derived from
// unmodified feed rows, independently of whether they are currently published.
export function targets(view){
  const published=new Set(view.released.map(r=>r.api)),all=new Set(),automatic=new Set(),pairs=new Map();
  for(const r of view.editable){
    const active=published.has(r.api),enabled=active?view.speed.released:view.speed.excluded;
    all.add(r.api);if(enabled)automatic.add(r.api);
    const candidates=(r.candidates||[]).filter(c=>c.api!==r.api);
    if(r.corrected)pairs.set(r.api,{token:r.token,active,candidates});
    for(const c of candidates){
      all.add(c.api);if(enabled&&view.speed.compare)automatic.add(c.api);
    }
  }
  return {all,automatic,pairs};
}
export async function probe(apis,auto){
  const items=[];
  for(let i=0;i<apis.length;i+=3){
    const group=apis.slice(i,i+3);
    items.push(...await Promise.all(group.map(async api=>{
      let result;
      try{result=await check(listUrl(api));}catch{result={status:'invalid',ms:0};}
      return {api,...result,at:Math.floor(Date.now()/1000),auto};
    })));
  }
  return items;
}
export function newHealth(){return {queue:[],latest:{},history:{},last:0}}
const dayOf=t=>Math.floor((t+8*3600)/86400);
function countDay(days,day){
  days[day]=Math.min(999,(days[day]||0)+1);
  for(const d of Object.keys(days))if(Number(d)<day-30)delete days[d];
}
function streak(days,minimum,day){
  if(!days)return 0;
  // Today's checks may still be in progress. Yesterday's streak remains visible
  // until a full day without enough failures has passed.
  if(!(days[day]>=minimum))day--;
  let n=0;while(days[day-n]>=minimum)n++;return n;
}
function signature(pair){return JSON.stringify([pair.token,...pair.candidates.map(c=>c.api).sort()])}
export function trimHealth(h,plan,cmd,action){
  // Only keep the small one-step review snapshot while its catalog undo is valid.
  const undo=h.reviewUndo;delete h.reviewUndo;
  const restoring=cmd.action==='undo'||cmd.action==='redo';
  if((restoring&&action==='keep'&&undo)||cmd.action==='keep'){
    const api=restoring?undo.api:cmd.previous;
    h.reviewUndo={api,log:h.history[api]};
    if(restoring&&undo.log)h.history[api]=undo.log;else delete h.history[api];
  }
  for(const api of Object.keys(h.latest))if(!plan.all.has(api))delete h.latest[api];
  for(const [api,log] of Object.entries(h.history)){
    if(!plan.all.has(api)){delete h.history[api];continue;}
    const pair=plan.pairs.get(api);
    if(!pair?.active||pair.token!==log.token){
      delete log.token;delete log.alert;delete log.hits;delete log.signature;
    }else if(signature(pair)!==log.signature){
      // New evidence starts a new counter, but an open review needs a human.
      log.hits={};log.signature=signature(pair);
    }
  }
}
export function rememberChecks(h,items){
  for(const {api,...info} of items)if((h.latest[api]?.at||0)<=info.at)h.latest[api]=info;
}
// Only a completed automatic round can count once. A manual retry never
// increments a counter. A positive comparison must come from this same round.
export function finishRound(h,plan,options,now){
  const results=h.run.done;
  for(const [api,result] of Object.entries(results)){
    if(!plan.automatic.has(api))continue;
    const log=h.history[api]??={failures:{}};
    const day=dayOf(result.at);
    const pair=plan.pairs.get(api);
    if(result.status==='ok')continue;
    countDay(log.failures,day);
    if(!options.compare||!pair?.active||!pair.candidates.length)continue;
    const sig=signature(pair);
    if(log.signature!==sig){log.token=pair.token;log.signature=sig;log.hits={};}
    const available=pair.candidates.some(c=>results[c.api]?.status==='ok'&&!c.blocked);
    if(options.requireSource&&(!options.compare||!available))continue;
    countDay(log.hits,day);
    if(log.hits[day]>=options.daily&&streak(log.hits,options.daily,day)>=options.days)log.alert??=now;
  }
  h.last=now;delete h.run;
}
export function showHealth(h,view,now){
  const plan=targets(view),results=[],day=dayOf(now);
  for(const api of plan.all){
    const last=h.latest[api];if(!last)continue;
    const log=h.history[api],pair=plan.pairs.get(api);
    const matches=pair?.active&&log?.signature===signature(pair);
    // General reminders use the existing automatic failures, not comparison
    // hits or the latest (possibly manual) probe. No new persistent decision.
    const failureDays=streak(log?.failures,view.speed.daily,day);
    const failureAlert=view.speed.auto&&plan.automatic.has(api)&&failureDays>=view.speed.days;
    results.push({api,...last,failureAlert,failureDays,days:streak(log?.failures,1,day),today:log?.failures[day]||0,
      qualifying:matches?streak(log.hits,view.speed.daily,day):0,review:Boolean(matches&&log.alert)});
  }
  return {last:h.last,next:h.queue[0]?Math.ceil(h.queue[0]/1000):0,running:Boolean(h.run),results};
}
