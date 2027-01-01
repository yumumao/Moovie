import {identity,endpoint,checkRow,category,download,unpackSites,decodeFormat2,formatSites,relayTarget} from './worker.mjs';
export const periods=[0,1800,3600,7200,14400,21600,28800,43200,86400];
const requireValue=(ok,message='Bad input')=>{if(!ok)throw Error(message)};
const unique=values=>[...new Set(values)];
const encoder=new TextEncoder();
export function sourceUrl(raw) {
  const u=endpoint(raw);
  requireValue(!/^https:\/\/[^/?#]*@/i.test(raw) && !/\.(?:home|intranet|onion|arpa)$/.test(u.hostname));
  return u.href;
}
// Match the resource separately from the exact delivery route.
export function target(api){return identity(relayTarget(api)||api)}
function label(name) {
  const base=name.normalize('NFKC').toLowerCase().replace(/\(\d+\)\s*$/u,'').replace(/[^\p{L}\p{N}]/gu,'');
  const core=base.replace(/(?:影视资源站|资源采集站|资源站|采集站|资源库|资源|影视|影院|zy|新版|备用|线路\d*|官方)+$/u,'');
  return core.length>=2?core:base;
}
// A shared two-character core must cover most of the longer label. For other
// near matches allow one edit per three characters, never a single shared glyph.
export function similar(one,two) {
  const x=label(one), y=label(two);
  if(!x||!y)return false;
  if(x===y)return true;
  const n=Math.max(x.length,y.length), m=Math.min(x.length,y.length);
  if(m>=2 && 3*m>=2*n && (x.includes(y)||y.includes(x)))return true;
  const limit=Math.floor(n/3);
  if(!limit || n-m>limit || m<3)return false;
  let prev=Array.from({length:y.length+1},(_,j)=>j);
  for(let i=1;i<=x.length;i++){
    const next=[i];let best=i;
    for(let j=1;j<=y.length;j++){
      next[j]=Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+Number(x[i-1]!==y[j-1]));
      best=Math.min(best,next[j]);
    }
    if(best>limit)return false;
    prev=next;
  }
  return prev[y.length]<=limit;
}
function flagged(r) {
  const meta=[r.name,r.description,r.category,...(Array.isArray(r.tags)?r.tags:[r.tags])].filter(s=>typeof s==='string').join(' ').normalize('NFKC');
  return r.adult===true || r.is_adult===true || /🔞|18\s*\+|成人|色情|情色|无码|番号|\b(?:nsfw|adult|porn|xxx)\b|黄av|搜av|老色|麻豆|黄色仓库|湿乐园|杏吧|色猫/iu.test(meta);
}
export function parseSource(body) {
  const text=body.trim();requireValue(text.length>0 && encoder.encode(text).length<=96*1024);
  const obj=text[0]==='{'?JSON.parse(text):null;
  let items,format;
  if(!obj){format='Base58';items=unpackSites(text).map(([key,r])=>({...r,key}));}
  else if(String(obj.version)==='1' && Array.isArray(obj.sources)){format='Moovie';items=obj.sources;}
  else if(obj.api_site && typeof obj.api_site==='object' && !Array.isArray(obj.api_site)){
    format='LunaTV';items=Object.entries(obj.api_site).map(([key,r])=>({...r,key}));
  } else {
    requireValue(Array.isArray(obj.data) && obj.total===obj.data.length);format='资源站监测';items=obj.data;
  }
  requireValue(items.length && items.length<=200);
  const rows=[],keys=new Set();
  for(const r of items){
    try {
      let entry=r;
      if(format==='资源站监测'){
        requireValue(r.status==='ok' && r.health?.is_alive===true);
        entry={...r,detail:r.link,key:'zyz_'+endpoint(r.api).hostname.slice(0,120)};
      }
      const site=checkRow(entry,format!=='Moovie');
      endpoint(site.api);endpoint(site.detail);identity(site.api);
      if(format==='Moovie'){requireValue(!keys.has(site.key));keys.add(site.key);}
      rows.push({...site,adult:flagged(r)});
    }catch(err){
      // A monitoring directory can mix protocols and offline rows. JSON subscriptions
      // must validate as a unit, except legacy HTTP aliases which are never emitted.
      if(format!=='资源站监测' && !r?.api?.startsWith?.('http://'))throw err;
    }
  }
  requireValue(rows.length);return {rows,format,skipped:items.length-rows.length};
}
const active=s=>s.sources.filter(x=>x.enabled);
const manualRows=s=>Object.values(s.manual||{}).sort((a,b)=>a.rank-b.rank);
// Retain the actual feed entry for diagnostics. Never match a replacement by name
// alone: a unique, stable key must belong to the same feed and route type.
function pinCorrection(s,id,fix){
  if(fix.pins?.length)return;
  fix.pins=[];
  for(const src of s.sources){
    for(const r of src.rows){
      if(identity(r.api)!==id)continue;
      fix.original??=r.api;
      fix.pins.push({feed:src.id,key:r.key,format:src.format,name:r.name,
        stable:src.rows.filter(x=>x.key===r.key).length===1});
    }
  }
  fix.original??=s.seed?.find(r=>identity(r.api)===id)?.api;
  fix.token??=crypto.randomUUID();
}
function corrections(s){
  const fixes=Object.entries(s.overrides||{}),map=new Map(fixes.map(([id])=>[id,id]));
  if(!fixes.length)return map;
  const feeds=new Map();
  for(const src of active(s)){
    const routes=new Set(),keys=new Map();
    for(const row of src.rows){
      routes.add(identity(row.api));keys.set(row.key,keys.has(row.key)?null:row);
    }
    feeds.set(src.id,{routes,keys,format:src.format});
  }
  for(const [id,fix] of fixes){
    // If the upstream adopts our address under a different key, retain the
    // operator's name/detail and the ability to reset the correction.
    const current=identity(fix.api);
    if(!map.has(current)&&fix.pins?.some(p=>feeds.has(p.feed)))map.set(current,id);
  }
  for(const [id,fix] of fixes)for(const pin of fix.pins||[]){
    const src=feeds.get(pin.feed),row=src?.keys.get(pin.key);
    if(!row||!pin.stable||src.format!==pin.format||src.routes.has(id))continue;
    const next=identity(row.api);
    if(s.overrides[next]||Boolean(relayTarget(row.api))!==Boolean(relayTarget(fix.original))||
       !similar(row.name,pin.name))continue;
    // Competing claims are never resolved by source order.
    if(map.has(next)&&map.get(next)!==id)map.set(next,null);else map.set(next,id);
  }
  return map;
}
function effective(s,row,bindings){
  if(!s.overrides)return row;
  const addr=identity(row.api),origin=bindings?.get(addr)||addr,override=s.overrides[origin];
  if(!override)return {...row,origin};
  const {name,api,detail}=override;
  return {...row,name,api,detail,origin,corrected:true,upstream:row};
}
export function entries(s){
  const rows=manualRows(s).map(row=>({...row,source:'manual'}));
  const bindings=corrections(s),feeds=active(s);
  for(const src of feeds)for(const row of src.rows)rows.push({...effective(s,row,bindings),source:src.id});
  for(const row of s.seed||[])rows.push({...effective(s,row,bindings),source:'0'});
  // A vanished key must not silently drop a corrected route from the subscription.
  const seen=new Set(rows.map(r=>r.origin));
  for(const [origin,fix] of Object.entries(s.overrides||{})){
    if(seen.has(origin))continue;
    const pin=fix.pins?.find(p=>feeds.some(src=>src.id===p.feed));
    if(pin)rows.push({name:fix.name,api:fix.api,detail:fix.detail,key:pin.key,source:pin.feed,origin,corrected:true,detached:true});
  }
  return rows;
}
function editableRows(s){
  const byApi=new Map();
  for(const r of entries(s)){
    if(!byApi.has(r.api))byApi.set(r.api,{name:r.name,api:r.api,detail:r.detail,manual:r.source==='manual',corrected:Boolean(r.corrected)});
    const item=byApi.get(r.api);
    if(!item.corrected||!r.corrected)continue;
    const fix=s.overrides[r.origin];
    item.original=fix.original||r.upstream?.api;
    item.token=fix.token||r.origin;
    item.candidates??=[];
    if(r.upstream&&!item.candidates.some(c=>c.api===r.upstream.api)){
      const {api,detail,name}=r.upstream;
      item.candidates.push({api,detail,name,source:r.source,blocked:Boolean(s.blocks[identity(api)])});
    }
  }
  return [...byApi.values()];
}
// Zero means a legacy entry whose actual date was never recorded, not the last refresh.
function rememberDates(s,now){
  s.firstSeen??={routes:{},targets:{}};
  const add=r=>{
    s.firstSeen.routes[identity(r.api)]??=now;
    s.firstSeen.targets[target(r.api)]??=now;
  };
  for(const r of manualRows(s))add(r);
  for(const r of Object.values(s.overrides||{}))add(r);
  for(const r of s.seed||[])add(r);
  for(const x of s.sources)for(const r of x.rows)add(r);
}
// Historical route IDs have no scheme and no trailing slash. Recognize only
// the root gateway form accepted by relayTarget, even for a missing source.
function savedDestination(route){
  const match=/^[^/?]+\?url=([^&]+)$/.exec(route);
  return match?identity(new URLSearchParams(route.slice(route.indexOf('?')+1)).get('url')):route;
}
// Old decisions used the unwrapped target. Give each previously seen route its
// own copy before applying new edits or discovering any new routes. Inspection
// alone must not mutate the stored catalog or consume an old undo.
function byRoute(s){
  if(s.reviewByRoute)return s;
  const view={...s,reviewByRoute:true};
  const known=new Set(Object.keys(s.firstSeen?.routes||{}));
  for(const r of entries(s))known.add(identity(r.api));
  for(const feed of s.sources)for(const r of feed.rows)known.add(identity(r.api));
  for(const route of known){
    const original=savedDestination(route);
    if(original===route)continue;
    for(const key of ['approved','blocks','paused','marks','holds','exceptions']){
      if(s[key]?.[original]===undefined)continue;
      if(view[key]===s[key])view[key]={...s[key]};
      view[key][route]=s[key][original];
      // A relay-only site never had a direct link to approve.
      if(!known.has(original))delete view[key][original];
    }
  }
  return view;
}
function group(s){
  const byId=new Map();
  for(const r of entries(s)){
    // Use exactly the same identity as delivery and deduplication. Keep aliases
    // together, but never put the direct URL and a gateway in the same review row.
    const id=identity(r.api);
    if(!byId.has(id))byId.set(id,{id,names:[],sources:[],apis:[r.api],links:[]});
    const row=byId.get(id);
    if(!row.names.includes(r.name))row.names.push(r.name);
    if(!row.sources.includes(r.source))row.sources.push(r.source);
    if(!row.links.some(link=>endpoint(link.detail).href===endpoint(r.detail).href))
      row.links.push({api:row.apis[0],detail:r.detail});
  }
  return byId;
}
function rules(s){
  return [...Object.entries(s.blocks).map(([id,r])=>({...r,id,type:'blocked'})),
    ...Object.entries(s.flags).map(([id,r])=>({...r,id,type:'adult'}))];
}
function classify(s){
  const groups=group(s), excluded=rules(s);
  // Keep missing blocked targets manageable, but never feed inferred similarities back as rules.
  const targets=new Set([...groups.keys()].map(savedDestination));
  for(const {id,names,type} of excluded){
    if(groups.has(id)||(type==='adult'&&targets.has(id)))continue;
    groups.set(id,{id,names,sources:[],apis:[],links:[]});
  }
  // Manual adult labels are review hints, not cross-link decisions.
  const hintsOnly=[];
  for(const [id,mark] of Object.entries(s.marks||{})){
    if(mark.adult&&groups.has(id)&&!s.exceptions[id]?.includes(mark.token))hintsOnly.push(groups.get(id));
  }
  const result=[];
  for(const row of groups.values()){
    // Feed evidence is about the content. It still applies through a relay,
    // but a human approval or manual label is specific to the selected link.
    const destination=savedDestination(row.id);
    const manual=s.marks?.[row.id],mark=manual?.adult??null;
    const hits=[];let adult=mark===true;
    if(adult&&!s.exceptions[row.id]?.includes(manual.token))
      hits.push({type:'adult',token:manual.token,exact:true,reason:'人工标记'});
    // A different URL gets a review hint, never a denial or an adult label.
    // Old builds recorded inferred holds even on previously approved URLs.
    // Keep those unpublished until an explicit review clears the legacy hold.
    const hints=[];
    for(const rule of excluded){
      if(rule.type==='adult' && mark===false)continue;
      const except=s.exceptions[row.id]?.includes(rule.token);
      if(rule.id!==(rule.type==='adult'?destination:row.id)){
        const held=s.holds[row.id]?.includes(rule.token);
        if(except||(!held&&s.approved[row.id]))continue;
        if(held||rule.names.some(n=>row.names.some(m=>similar(m,n))))hints.push(rule.names[0]);
        continue;
      }
      if(rule.type==='adult')adult=true;
      if(!except)hits.push({token:rule.token,type:rule.type,exact:true,reason:'网址一致 · '+rule.names[0]});
    }
    const permanent=Boolean(s.blocks[row.id]);
    const adultHit=hits.some(h=>h.type==='adult');
    if(!permanent&&!s.approved[row.id])for(const other of hintsOnly){
      if(other.id!==row.id&&other.names.some(n=>row.names.some(m=>similar(m,n))))hints.push(other.names[0]);
    }
    // A pending link stays pending even if its label or feed classification changes later.
    const pending=s.pendingReview[row.id] || hints.length>0 || (!s.approved[row.id]&&!adultHit);
    const kind=permanent?'manual':pending?'pending':adultHit?'adult':'accepted';
    const auto=!s.adult && kind==='adult';
    const state=auto?'accepted':permanent?'blocked':kind;
    const reasons=hits.slice(0,3).map(h=>(h.type==='adult'?'成人网址 · ':'手动屏蔽规则 · ')+h.reason);
    const near=kind==='pending'&&hints.length>0;
    if(near)reasons.push('名称相似，网址不同 · 请单独审核（参考：'+unique(hints).slice(0,3).join('、')+'）');
    if(!row.apis.length && !permanent && (state==='accepted'||!hits.length))continue;
    result.push({...row,relay:destination!==row.id,added:s.firstSeen?.routes[row.id]??0,state,kind,permanent,adult,mark,auto,similar:near,hits,reason:reasons.join('；')});
  }
  return result;
}
function rebuild(s,now){
  const decisions=classify(s);
  // Remember pending links across later relabels, disappearance, and re-import.
  for(const r of decisions)if(r.kind==='pending' && r.apis.length)s.pendingReview[r.id]=true;
  const allowed=new Set(decisions.filter(r=>r.state==='accepted').map(r=>r.id));
  const paths=new Set(),routes=[];let duplicates=0;
  for(const {api,name,detail,key} of entries(s)){
    const addr=identity(api);
    if(!allowed.has(addr))continue;
    if(paths.has(addr)){duplicates++;continue;}
    paths.add(addr);
    routes.push({key,api,detail,name:s.renames?.[addr]||name,addr});
  }
  // Legacy order assigned keys and duplicate labels. Keep that baseline stable;
  // new sorting is applied after naming, for both subscription formats.
  const order=new Map((s.order||[]).map((id,i)=>[id,i]));
  if(order.size)routes.sort((a,b)=>(order.get(a.addr)??Infinity)-(order.get(b.addr)??Infinity));
  const sites=Object.create(null);
  // Preserve generated collision keys when upgrading an existing catalog.
  if(!s.routeKeys){
    s.routeKeys={};
    for(const r of s.text?decodeFormat2(s.text):[])s.routeKeys[identity(r.api)]=r.key;
  }
  for(const {key,api,detail,name} of routes){
    // Integer property keys otherwise jump ahead of the explicit subscription order.
    let id=(order.size||s.outputOrder?.length) && /^(0|[1-9]\d{0,9})$/.test(key)?'site_'+key:key;
    if(id in sites && s.routeKeys[identity(api)] && !(s.routeKeys[identity(api)] in sites))id=s.routeKeys[identity(api)];
    for(let i=1;id in sites;i++)id=`site_${i}_${key.slice(0,114)}`;
    sites[id]={name,api,detail};
  }
  requireValue(paths.size<=200 && encoder.encode(JSON.stringify(sites)).length<=24000,'capacity');
  const result=paths.size?formatSites(sites,s.outputOrder):{text:'',count:0};
  if(result.text){
    requireValue(result.text.length<=32768,'capacity');
    const decoded=decodeFormat2(result.text);
    requireValue(decoded.length===result.count && decoded.every(r=>{
      const expected=sites[r.key];return expected && ['name','api','detail'].every(k=>r[k]===expected[k]);
    }));
  }
  if(result.text!==s.text)s.changed=now;
  Object.assign(s,{text:result.text,count:result.count,duplicates});
}
function makeSource(id,name,url){return {id,name,url,enabled:true,rows:[],format:'',skipped:0,error:null,last:0,attempt:0}}
const defaults={auto:true,delay:10,released:true,excluded:true,compare:true,days:3,daily:1,requireSource:true};
function speedSettings(input){
  requireValue(input&&typeof input==='object');
  const limits={delay:[1,60],days:[1,30],daily:[1,48]};
  const value={};
  for(const key of Object.keys(defaults)){
    const v=input[key],range=limits[key];
    requireValue(range?Number.isInteger(v)&&v>=range[0]&&v<=range[1]:typeof v==='boolean');
    value[key]=v;
  }
  requireValue(!value.auto||value.released||value.excluded);
  return value;
}
export function start(now){
  return {rev:0,period:28800,next:(Math.floor(now/28800)+1)*28800,adult:true,history:[],seed:null,text:'',
    reviewByRoute:true,pendingReview:{},sources:[],count:0,duplicates:0,approved:{},blocks:{},flags:{},exceptions:{},holds:{},
    firstSeen:{routes:{},targets:{}},scheduled:0,success:0,attempt:0,changed:0,failures:0};
}
function rememberFlag(s,row){
  if(!row.adult)return;
  const id=target(row.api);
  s.flags[id]??={token:crypto.randomUUID(),names:[row.name]};
}
async function fetchSource(x){return download(sourceUrl(x.url),'application/json, text/plain, */*')}
async function readSource(s,x,now,read){
  const parsed=parseSource(await read(x));
  for(const row of parsed.rows){
    rememberFlag(s,row);
    if(row.adult&&s.overrides?.[identity(row.api)])rememberFlag(s,effective(s,row));
  }
  // Some feeds omit website links. Preserve previously supplied HTTPS details from this feed only.
  if(parsed.format==='Moovie'){
    const known=new Map(x.rows.map(r=>[identity(r.api),r.detail]));
    for(const r of parsed.rows)r.detail=known.get(identity(r.api))||r.detail;
  }
  Object.assign(x,parsed,{last:now,attempt:now,error:null});
}
function released(s,rows,owners){
  const byId=new Map(rows.map(r=>[r.id,r]));
  return (s.text?decodeFormat2(s.text):[]).map(({name,api,detail})=>{
    const route=identity(api),row=byId.get(route);
    return {route,id:route,name,api,detail,added:s.firstSeen?.routes[route]??0,sources:owners.get(route)||[],mark:row?.mark??null,alias:s.renames?.[route]||'',adult:Boolean(row?.adult),auto:Boolean(row?.auto)};
  });
}
const resourceActions=['addResource','editResource','deleteResource','resetResource','adopt','keep'];
function editResource(s,cmd){
  const adding=cmd.action==='addResource',rows=entries(s);
  const old=adding?null:rows.find(r=>r.api===cmd.previous);
  requireValue(adding||old);
  const manual=old?.source==='manual';
  const published=s.text?decodeFormat2(s.text).map(r=>identity(r.api)):[];
  const confirm=cmd.action==='adopt'||(cmd.action==='editResource'&&cmd.publish===true);
  if(confirm||cmd.action==='keep')requireValue(old&&published.includes(identity(old.api)));
  if(cmd.action==='adopt'||cmd.action==='keep'){
    requireValue(old.corrected);
    if(cmd.action==='keep'){s.overrides[old.origin].token=crypto.randomUUID();return;}
    const candidate=editableRows(s).find(r=>r.api===old.api)?.candidates?.find(r=>r.api===cmd.api);
    requireValue(candidate&&candidate.api!==old.api);
    cmd={...cmd,name:old.name,detail:candidate.detail};
  }
  if(cmd.action==='deleteResource'){
    requireValue(manual);delete s.manual[old.key];return;
  }
  let row;
  if(cmd.action==='resetResource'){
    requireValue(old.corrected&&!manual&&old.upstream);delete s.overrides[old.origin];
    row=old.upstream;
  }else{
    requireValue(typeof cmd.name==='string'&&typeof cmd.api==='string'&&typeof cmd.detail==='string');
    const api=cmd.api.trim(),url=sourceUrl(api),detail=cmd.detail.trim()||new URL(url).origin;
    sourceUrl(detail);
    const key=old?.key||'manual_'+crypto.randomUUID();
    row=checkRow({key,name:cmd.name.trim(),api,detail},true);
    const addr=identity(api);
    if(confirm)requireValue(!s.blocks[addr],'blocked');
    if(!old||identity(old.api)!==addr)requireValue(!rows.some(r=>identity(r.api)===addr),'duplicate');
    if(adding||manual){
      const all=manualRows(s);requireValue(!adding||all.length<200,'capacity');
      (s.manual??={})[key]={...row,rank:old?.rank??((all.at(-1)?.rank||0)+1)};
    }else{
      if(['api','name','detail'].every(k=>row[k]===old[k]))return;
      const id=old.origin||identity(old.api),fix={...s.overrides?.[id],name:row.name,api,detail};
      pinCorrection(s,id,fix);
      if(api!==old.api||confirm)fix.token=crypto.randomUUID();
      (s.overrides??={})[id]=fix;
    }
  }
  // Access decisions and manual labels belong to the exact delivery route, never
  // to a similar name or an unrelated URL entered while correcting a typo.
  if(cmd.action!=='resetResource')rememberFlag(s,{...row,adult:flagged(row)});
  if(old&&identity(old.api)!==identity(row.api)){
    const prev=identity(old.api),next=identity(row.api);
    const order=s.outputOrder?.length?s.outputOrder:(s.order||[]);
    if(confirm){
      if(s.renames?.[prev])s.renames[next]=s.renames[prev];
      saveOrder(s,published.map(id=>id===prev?next:id));
      decide(s,{action:'allow',ids:[next]});
      return;
    }
    if(order.includes(prev))s.outputOrder=order.filter(addr=>addr!==next).map(addr=>addr===prev?next:addr);
  }
}
function editRoute(s,cmd){
  const ids=(s.text?decodeFormat2(s.text):[]).map(r=>identity(r.api));
  if(cmd.action==='reorder'){
    // Positions refer to this exact published revision. Only rearrange the
    // selected slots; omitted (filtered-out) sites stay at the same indices.
    const {positions}=cmd;
    requireValue(Array.isArray(positions)&&positions.length>=2&&positions.length<=ids.length&&
      positions.every(n=>Number.isInteger(n)&&n>=1&&n<=ids.length)&&new Set(positions).size===positions.length);
    const slots=[...positions].sort((a,b)=>a-b);
    if(slots.every((n,i)=>n===positions[i]))return;
    const ordered=positions.map(n=>ids[n-1]);
    slots.forEach((n,i)=>ids[n-1]=ordered[i]);
    return saveOrder(s,ids);
  }
  const i=ids.indexOf(cmd.route);requireValue(i>=0);
  if(cmd.action==='rename'){
    requireValue(typeof cmd.name==='string' && cmd.name.length<=80 && !/[<>\x00-\x1f\x7f]/.test(cmd.name));
    const value=cmd.name.trim();s.renames??={};
    if(value)s.renames[cmd.route]=value;else delete s.renames[cmd.route];
    return;
  }
  requireValue(Number.isInteger(cmd.position)&&cmd.position>=1&&cmd.position<=ids.length);
  if(i===cmd.position-1)return;
  ids.splice(i,1);ids.splice(cmd.position-1,0,cmd.route);
  saveOrder(s,ids);
}
function saveOrder(s,ids){
  // Previously positioned sites that are now blocked or missing retain their slots.
  const previous=s.outputOrder?.length?s.outputOrder:(s.order||[]);
  const activeIds=new Set(ids),slots=unique([...previous,...ids]);let j=0;
  s.outputOrder=slots.map(id=>activeIds.has(id)?ids[j++]:id);
}
function decide(s,cmd){
  requireValue(Array.isArray(cmd.ids)&&cmd.ids.length>0&&cmd.ids.length<=200);
  if(cmd.action==='mark'||cmd.mark!==undefined)
    requireValue(cmd.action!=='allow'&&(cmd.mark===null||typeof cmd.mark==='boolean'));
  const available=new Map(classify(s).map(r=>[r.id,r]));
  for(const id of unique(cmd.ids)){
    const r=available.get(id);requireValue(r);
    if(cmd.mark!==undefined && cmd.mark!==r.mark){
      s.marks??={};
      if(cmd.mark===null)delete s.marks[id];
      else {
        const token=crypto.randomUUID();s.marks[id]={adult:cmd.mark,token};
        // Relabeling an explicitly released adult item does not revoke its exception.
        if(cmd.mark && r.adult && r.kind==='accepted')s.exceptions[id]=[...(s.exceptions[id]||[]),token];
      }
      // Correcting a false positive is not itself permission to publish it.
      if(r.kind==='adult' && cmd.mark!==true)delete s.approved[id];
    }
    if(cmd.action==='mark')continue;
    delete s.pendingReview[id];
    if(cmd.action==='block'){
      s.blocks[id]={names:r.names,token:crypto.randomUUID()};delete s.approved[id];delete s.exceptions[id];
    }else{
      // Approval is scoped to this delivery link. Future exact adult evidence can still require review.
      delete s.blocks[id];delete s.holds[id];s.approved[id]=true;
      s.exceptions[id]=unique([...(s.exceptions[id]||[]),...r.hits.filter(h=>!(h.exact&&h.type==='blocked')).map(h=>h.token)]);
    }
  }
}
export async function testSource(url,read=fetchSource){
  const {format,rows,skipped}=parseSource(await read({url:sourceUrl(url)}));return {format,count:rows.length,skipped};
}
// Keep just one inverse patch in the same atomic write as the catalog. Never
// checkpoint auth, history, revisions, health timestamps or the encoded output.
function inverse(before,after,action){
  const patch={},same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
  for(const key of ['adult','period','next','seed']){
    if(!same(before[key],after[key]))patch[key]=before[key];
  }
  if(!same(before.speed||defaults,after.speed||defaults))patch.speed=before.speed||defaults;
  for(const key of ['order','outputOrder']){
    if(!same(before[key]||[],after[key]||[]))patch[key]=before[key]||[];
  }
  // Reference unchanged feeds by ID. Retain a full feed only for a deletion;
  // a name change, for example, does not need another copy of its cached rows.
  const sourceEdit=['save','move','remove','toggle'].includes(action);
  if(sourceEdit){
    const feeds=new Map(after.sources.map(x=>[x.id,x]));
    const sources=before.sources.map(row=>{
      const next=feeds.get(row.id);
      if(!next)return {removed:row};
      const fields=Object.keys(row).filter(k=>!same(row[k],next[k]));
      const unset=Object.keys(next).filter(k=>!(k in row));
      if(!fields.length&&!unset.length)return row.id;
      return {id:row.id,fields:fields.map(k=>[k,row[k]]),unset};
    });
    if(sources.length!==after.sources.length||sources.some((x,i)=>x!==after.sources[i].id))patch.sources=sources;
  }
  // Map values are never null. A null entry removes a key added by this edit,
  // including an inferred hold, a new first-seen date or an adult rule token.
  for(const name of ['approved','blocks','flags','holds','pendingReview','marks','exceptions','renames','routes','targets','manual','overrides']){
    if(!sourceEdit&&!resourceActions.includes(action)&&['flags','routes','targets'].includes(name))continue;
    const prev=decisionMap(before,name)||{},next=decisionMap(after,name)||{};
    for(const id of new Set([...Object.keys(prev),...Object.keys(next)])){
      if(!same(prev[id],next[id]))(patch.entries??=[]).push([name,id,prev[id]??null]);
    }
  }
  return patch;
}
function decisionMap(s,name){
  return name==='routes'||name==='targets'?s.firstSeen?.[name]:s[name];
}
function restorePatch(s,patch,now){
  const {sources,entries,...fields}=patch;
  if(sources){
    const feeds=new Map(s.sources.map(x=>[x.id,x]));
    s.sources=sources.map(x=>{
      if(typeof x==='string')return feeds.get(x);
      if(x.removed)return x.removed;
      const row=feeds.get(x.id);
      for(const [k,v] of x.fields)row[k]=v;
      for(const k of x.unset)delete row[k];
      return row;
    });
  }
  for(const [name,id,value] of entries||[]){
    const map=decisionMap(s,name)??(s[name]={});
    if(value===null)delete map[id];else map[id]=value;
  }
  Object.assign(s,fields);
  if(fields.next!==undefined&&s.period&&s.next<=now)s.next=Math.ceil((now+s.period)/900)*900;
}
function undoInfo(step){
  if(!step)return null;
  const {action,items,at,redo,count,adult}=step;return {action,items,at,redo,count,adult};
}
// Convert in memory before any admin or subscription read. Persist only with the next
// normal write, so a read never races a refresh or overwrites another request.
function normalizedSnapshot(saved,now){
  const s=byRoute(structuredClone(saved));
  s.pendingReview??={};
  for(const [id,names] of Object.entries(s.paused||{})){
    // A stable token also lets the old and new sides of an undo compare equal.
    s.blocks[id]??={names,token:'legacy-pause:'+id};
    delete s.approved[id];delete s.exceptions[id];
  }
  delete s.paused;
  rebuild(s,now);
  return s;
}
export function upgradeCatalog(saved,now){
  if(saved.reviewByRoute && saved.pendingReview && !saved.paused)return saved;
  const current=normalizedSnapshot(saved,now);
  // Old patches describe the grouped/paused maps. Normalize both sides instead of
  // replaying their changes on a different schema, including for a pending redo.
  if(saved.undo){
    const previous=structuredClone(saved),step=saved.undo;
    restorePatch(previous,step.patch,now);
    const before=normalizedSnapshot(previous,now);
    const action=step.action==='pause'?'block':step.action;
    const patch=inverse(before,current,action);
    if(Object.keys(patch).length)current.undo={...step,action,patch,count:before.count,adult:before.adult};
    else delete current.undo;
  }
  if(current.text!==saved.text)current.rev++; // A stale reorder must not target different slots.
  return current;
}
export async function apply(old,cmd,now,read=fetchSource){
  old=upgradeCatalog(old,now);
  if(cmd.action==='tick'&&(!old.period||now<old.next||!active(old).length))return old;
  if(!old.firstSeen){old={...old};rememberDates(old,0);}
  const sync=cmd.action==='refresh'||cmd.action==='tick';
  const restoring=cmd.action==='undo'||cmd.action==='redo';
  const s=structuredClone(old);
  if(sync||['toggle','save','remove'].includes(cmd.action)){
    for(const [id,fix] of Object.entries(s.overrides||{}))pinCorrection(s,id,fix);
  }
  const x=s.sources.find(r=>r.id===cmd.id);
  let ok=0,failed=0;
  switch(cmd.action){
    case 'tick':
    case 'refresh': {
      if(cmd.action==='tick'){
        s.scheduled=now;s.next+=s.period*(1+Math.floor((now-s.next)/s.period));
      }
      const list=cmd.id?[x]:active(s);requireValue(list.length && list.every(r=>r?.enabled));
      for(let i=0;i<list.length;i+=4)await Promise.all(list.slice(i,i+4).map(async row=>{
        try {await readSource(s,row,now,read);ok++;}
        catch(e){row.error=category(e);row.attempt=now;failed++;}
      }));
      s.attempt=now;
      if(failed)s.failures++;else if(active(s).every(r=>r.last&&!r.error))s.failures=0;
      break;
    }
    case 'undo':case 'redo':
      requireValue(s.undo && s.undo.redo===(cmd.action==='redo'),'unavailable');
      restorePatch(s,s.undo.patch,now);break;
    case 'save': {
      const url=sourceUrl(cmd.url);requireValue(typeof cmd.name==='string' && cmd.name.trim() && cmd.name.length<=48);
      requireValue(!s.sources.some(r=>r!==x && r.url===url),'duplicate');
      requireValue(cmd.id?x:s.sources.length<12);
      if(!s.sources.length&&s.period&&now>=s.next)s.next=Math.ceil((now+s.period)/900)*900;
      const candidate=makeSource(x?.id||crypto.randomUUID(),cmd.name.trim(),url);
      candidate.added=x?(x.added||0):now;
      if(x?.url===url)x.name=candidate.name;
      else {
        await readSource(s,candidate,now,read);
        if(x)for(const fix of Object.values(s.overrides||{}))fix.pins=fix.pins.filter(p=>p.feed!==x.id);
        if(x)Object.assign(x,candidate,{enabled:x.enabled});else s.sources.push(candidate);
        ok++;
      }
      break;
    }
    case 'move': {
      requireValue(x && [-1,1].includes(cmd.by));const i=s.sources.indexOf(x),j=i+cmd.by;
      requireValue(s.sources[j]);[s.sources[i],s.sources[j]]=[s.sources[j],x];break;
    }
    case 'remove':case 'toggle':
      requireValue(x);
      if(cmd.action==='remove'){
        s.sources=s.sources.filter(r=>r!==x);
        for(const fix of Object.values(s.overrides||{}))fix.pins=fix.pins.filter(p=>p.feed!==x.id);
      }
      else { if(!x.enabled)await readSource(s,x,now,read);x.enabled=!x.enabled; }
      if(!s.sources.length)s.seed=null;else requireValue(active(s).length,'last');break;
    case 'settings':
      if(cmd.speed!==undefined)s.speed=speedSettings(cmd.speed);
      requireValue(typeof cmd.adult==='boolean'&&periods.includes(cmd.period));s.adult=cmd.adult;
      if(s.period!==cmd.period){s.period=cmd.period;s.next=s.period?Math.ceil((now+s.period)/900)*900:0;}break;
    case 'rename': case 'position': case 'reorder':editRoute(s,cmd);break;
    case 'mark': case 'block': case 'allow':decide(s,cmd);break;
    default:
      if(!resourceActions.includes(cmd.action))throw Error('Bad action');
      editResource(s,cmd);
  }
  // Only legacy stores can have a seed. Never populate one on a new installation.
  if(!restoring && s.seed && active(s).filter(r=>['1','2'].includes(r.id)).every(r=>r.last))s.seed=null;
  if(s.overrides){
    if(sync||['toggle','save','remove'].includes(cmd.action)){
      for(const [id,fix] of Object.entries(s.overrides))pinCorrection(s,id,fix);
    }
    for(const r of entries(s))if(r.corrected&&r.adult)rememberFlag(s,r);
  }
  rememberDates(s,now);rebuild(s,now);
  const event={at:now,action:cmd.action,ok,failed,count:s.count};
  // A completed source refresh is a boundary: no older cache can replace it.
  // A skipped timer tick already returned above; reads and tests never call apply.
  if(sync)delete s.undo;
  else {
    const action=restoring?old.undo.action:cmd.action;
    const patch=inverse(old,s,action);
    if(!Object.keys(patch).length)return old;
    const items=restoring?old.undo.items:action==='reorder'?cmd.positions.length:
      ['allow','block','mark'].includes(action)?unique(cmd.ids).length:1;
    s.undo={action,items,at:now,redo:cmd.action==='undo',count:old.count,adult:old.adult,patch};
    if(restoring)event.target=action;
  }
  s.rev++;
  if(s.text && (ok || s.changed!==old.changed))s.success=now;
  s.history.unshift(event);s.history.length=Math.min(40,s.history.length);
  requireValue(encoder.encode(JSON.stringify(s)).length<=1700000,'capacity');
  return s;
}
export function inspect(s){
  s=upgradeCatalog(s,s.changed||s.success||0);
  const rows=classify(s),owners=new Map();
  const stats={raw:0,skipped:0,duplicates:0,unique:0,seed:0,excluded:0};
  function add(api,id){
    const route=identity(api),ids=owners.get(route)||[];
    const duplicate=ids.length>0;
    if(!ids.includes(id))ids.push(id);
    owners.set(route,ids);return duplicate;
  }
  const manual=manualRows(s),bindings=corrections(s);
  if(manual.length)stats.manual=manual.length;
  for(const row of manual)add(row.api,'manual');
  // Count duplicates before applying policy; a blocked copy is still a duplicate.
  const sources=s.sources.map(({rows,...x})=>{
    let duplicates=0;
    if(x.enabled){
      stats.raw+=rows.length+x.skipped;stats.skipped+=x.skipped;
      for(const r of rows)if(add(effective(s,r,bindings).api,x.id))duplicates++;
      stats.duplicates+=duplicates;
    }
    return {...x,added:x.added||0,count:rows.length,duplicates};
  });
  for(const r of s.seed||[])if(!add(effective(s,r,bindings).api,'0'))stats.seed++;
  for(const r of entries(s))if(r.detached){add(r.api,r.source);stats.retained=(stats.retained||0)+1;}
  stats.unique=owners.size;stats.excluded=owners.size-s.count;
  return {rev:s.rev,undo:undoInfo(s.undo),period:s.period,next:s.next,adult:s.adult,count:s.count,stats,duplicates:stats.duplicates,changed:s.changed,history:s.history,
    sources,speed:{...defaults,...s.speed},editable:editableRows(s),rows:rows.map(({hits,...row})=>row),released:released(s,rows,owners)};
}
