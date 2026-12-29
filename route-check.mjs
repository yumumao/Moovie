// Only called on explicit, authenticated requests. No browsing, playback or storage of titles.
import {sourceUrl} from './catalog.mjs';
const maxBytes=512*1024;
export function savedRoutes(s,apis){
  if(!Array.isArray(apis)||!apis.length||apis.length>3||new Set(apis).size!==apis.length)throw Error('Bad selection');
  const stored=new Set((s.seed||[]).map(r=>r.api));
  for(const src of s.sources)if(src.enabled)for(const row of src.rows)stored.add(row.api);
  return apis.map(api=>{
    if(!stored.has(api))throw Error('Bad selection');
    const u=new URL(sourceUrl(api));
    u.searchParams.set('ac','list');u.searchParams.set('pg','1');return u.href;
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
export async function checkRoutes(urls){return Promise.all(urls.map(check))}
