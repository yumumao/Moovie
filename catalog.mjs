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
function entries(s){
  const rows=active(s).flatMap(src=>src.rows.map(row=>({...row,source:src.id})));
  if(s.seed)rows.push(...s.seed.map(row=>({...row,source:'0'})));
  return rows;
}
// Zero means a legacy entry whose actual date was never recorded, not the last refresh.
function rememberDates(s,now){
  s.firstSeen??={routes:{},targets:{}};
  const add=r=>{
    s.firstSeen.routes[identity(r.api)]??=now;
    s.firstSeen.targets[target(r.api)]??=now;
  };
  for(const r of s.seed||[])add(r);
  for(const x of s.sources)for(const r of x.rows)add(r);
}
function group(s){
  const byId=new Map();
  for(const r of entries(s)){
    const id=target(r.api);
    if(!byId.has(id))byId.set(id,{id,names:[],sources:[],apis:[],links:[]});
    const row=byId.get(id);
    if(!row.names.includes(r.name))row.names.push(r.name);
    if(!row.sources.includes(r.source))row.sources.push(r.source);
    const api=row.apis.find(api=>identity(api)===identity(r.api));
    if(!api)row.apis.push(r.api);
    // Preserve the actual endpoints rather than linking to a normalized grouping key.
    if(!row.links.some(link=>link.api===(api||r.api) && endpoint(link.detail).href===endpoint(r.detail).href))
      row.links.push({api:api||r.api,detail:r.detail});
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
  for(const {id,names} of excluded)if(!groups.has(id))groups.set(id,{id,names,sources:[],apis:[],links:[]});
  for(const [id,names] of Object.entries(s.paused||{}))if(!groups.has(id))groups.set(id,{id,names,sources:[],apis:[],links:[]});
  const result=[];
  for(const row of groups.values()){
    const manual=s.marks?.[row.id],mark=manual?.adult??null;
    const hits=[];let adult=mark===true;
    if(adult&&!s.exceptions[row.id]?.includes(manual.token))
      hits.push({type:'adult',token:manual.token,exact:true,reason:'人工标记'});
    for(const rule of excluded){
      if(rule.type==='adult' && mark===false)continue;
      const same=rule.id===row.id;
      const previous=s.holds[row.id]?.includes(rule.token); if(!same&&!previous&&!rule.names.some(n=>row.names.some(m=>similar(m,n))))continue;
      if(rule.type==='adult')adult=true; // A release changes access, not the content label.
      if(s.exceptions[row.id]?.includes(rule.token))continue;
      hits.push({token:rule.token,type:rule.type,exact:same,reason:(same?'网址一致':previous?'名称相似 · 已拦截网址':'名称相似')+' · '+rule.names[0]});
    }
    hits.sort((a,b)=>Number(b.exact)-Number(a.exact));
    // A direct manual block follows all aliases of the same target. Similar names
    // are quarantined, not promoted to new permanent blocking rules.
    const permanent=Boolean(s.blocks[row.id]), paused=Boolean(s.paused?.[row.id]);
    const adultHit=hits.some(h=>h.type==='adult');
    const kind=permanent?'manual':paused?'temporary':adultHit?'adult':hits.length?'temporary':s.approved[row.id]?'accepted':'pending';
    const auto=!s.adult && !permanent && kind!=='accepted';
    const state=auto?'accepted':['manual','temporary'].includes(kind)?'blocked':kind;
    const reasons=hits.slice(0,3).map(h=>(h.type==='adult'?'成人网址 · ':'手动屏蔽规则 · ')+h.reason);
    if(paused)reasons.unshift('已手动暂时屏蔽，放行后解除');
    if(!row.apis.length && !permanent && !paused && (state==='accepted'||!hits.length))continue;
    result.push({...row,added:s.firstSeen?.targets[row.id]??0,state,kind,permanent,paused,adult,mark,auto,hits,reason:reasons.join('；')});
  }
  return result;
}
function rebuild(s,now){
  const decisions=classify(s);
  for(const r of decisions){
    const inferred=r.hits.filter(h=>!h.exact).map(h=>h.token);
    if(inferred.length)s.holds[r.id]=unique([...(s.holds[r.id]||[]),...inferred]);
  }
  const allowed=new Set(decisions.filter(r=>r.state==='accepted').map(r=>r.id));
  const paths=new Set(),routes=[];let duplicates=0;
  for(const {api,name,detail,key} of entries(s)){
    if(!allowed.has(target(api)))continue;
    const addr=identity(api);
    if(paths.has(addr)){duplicates++;continue;}
    paths.add(addr);
    routes.push({key,api,detail,name:s.renames?.[addr]||name,addr});
  }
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
    let id=order.size && /^(0|[1-9]\d{0,9})$/.test(key)?'site_'+key:key;
    if(id in sites && s.routeKeys[identity(api)] && !(s.routeKeys[identity(api)] in sites))id=s.routeKeys[identity(api)];
    for(let i=1;id in sites;i++)id=`site_${i}_${key.slice(0,114)}`;
    sites[id]={name,api,detail};
  }
  requireValue(paths.size<=200 && encoder.encode(JSON.stringify(sites)).length<=24000,'capacity');
  const result=paths.size?formatSites(sites):{text:'',count:0};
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
export function start(now){
  return {rev:0,period:28800,next:(Math.floor(now/28800)+1)*28800,adult:true,history:[],seed:null,text:'',
    sources:[],count:0,duplicates:0,approved:{},blocks:{},flags:{},exceptions:{},holds:{},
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
  for(const row of parsed.rows)rememberFlag(s,row);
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
    const route=identity(api),id=target(api),row=byId.get(id);
    return {route,id,name,api,detail,added:s.firstSeen?.routes[route]??0,sources:owners.get(route)||[],mark:row?.mark??null,alias:s.renames?.[route]||'',adult:Boolean(row?.adult),auto:Boolean(row?.auto)};
  });
}
function editRoute(s,cmd){
  const ids=(s.text?decodeFormat2(s.text):[]).map(r=>identity(r.api));
  const i=ids.indexOf(cmd.route);requireValue(i>=0);
  if(cmd.action==='rename'){
    requireValue(typeof cmd.name==='string' && cmd.name.length<=80 && !/[<>\x00-\x1f\x7f]/.test(cmd.name));
    const value=cmd.name.trim();s.renames??={};
    if(value)s.renames[cmd.route]=value;else delete s.renames[cmd.route];
    return;
  }
  requireValue(Number.isInteger(cmd.position)&&cmd.position>=1&&cmd.position<=ids.length);
  ids.splice(i,1);ids.splice(cmd.position-1,0,cmd.route);
  // Replace only visible slots; a temporarily hidden or missing route keeps its slot.
  const activeIds=new Set(ids),slots=unique([...(s.order||[]),...ids]);let j=0;
  s.order=slots.map(id=>activeIds.has(id)?ids[j++]:id);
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
    s.paused??={};
    if(cmd.action==='pause'){
      requireValue(s.adult && !r.permanent && r.sources.length);
      s.paused[id]=r.names;continue;
    }
    delete s.paused[id];
    if(cmd.action==='block'){
      s.blocks[id]={names:r.names,token:crypto.randomUUID()};delete s.approved[id];delete s.exceptions[id];
    }else{
      // A false-positive release covers this target and only rules currently seen by the reviewer.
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
  for(const key of ['adult','period','next','seed','order']){
    const previous=key==='order'?(before.order||[]):before[key];
    if(!same(previous,key==='order'?(after.order||[]):after[key]))patch[key]=previous;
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
  for(const name of ['approved','blocks','flags','holds','paused','marks','exceptions','renames','routes','targets']){
    if(!sourceEdit&&['flags','routes','targets'].includes(name))continue;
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
export async function apply(old,cmd,now,read=fetchSource){
  if(cmd.action==='tick'&&(!old.period||now<old.next||!active(old).length))return old;
  if(!old.firstSeen){old={...old};rememberDates(old,0);}
  const s=structuredClone(old),x=s.sources.find(r=>r.id===cmd.id);
  const sync=cmd.action==='refresh'||cmd.action==='tick';
  const restoring=cmd.action==='undo'||cmd.action==='redo';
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
      if(cmd.action==='remove')s.sources=s.sources.filter(r=>r!==x);
      else { if(!x.enabled)await readSource(s,x,now,read);x.enabled=!x.enabled; }
      if(!s.sources.length)s.seed=null;else requireValue(active(s).length,'last');break;
    case 'settings':
      requireValue(typeof cmd.adult==='boolean'&&periods.includes(cmd.period));s.adult=cmd.adult;
      if(s.period!==cmd.period){s.period=cmd.period;s.next=s.period?Math.ceil((now+s.period)/900)*900:0;}break;
    case 'rename': case 'position':editRoute(s,cmd);break;
    case 'mark': case 'pause': case 'block': case 'allow':decide(s,cmd);break;
    default: throw Error('Bad action');
  }
  // Only legacy stores can have a seed. Never populate one on a new installation.
  if(!restoring && s.seed && active(s).filter(r=>['1','2'].includes(r.id)).every(r=>r.last))s.seed=null;
  rememberDates(s,now);rebuild(s,now);
  const event={at:now,action:cmd.action,ok,failed,count:s.count};
  // A completed source refresh is a boundary: no older cache can replace it.
  // A skipped timer tick already returned above; reads and tests never call apply.
  if(sync)delete s.undo;
  else {
    const action=restoring?old.undo.action:cmd.action;
    const patch=inverse(old,s,action);
    if(!Object.keys(patch).length)return old;
    const items=restoring?old.undo.items:['allow','block','pause','mark'].includes(action)?unique(cmd.ids).length:1;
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
  const rows=classify(s),owners=new Map();
  const stats={raw:0,skipped:0,duplicates:0,unique:0,seed:0,excluded:0};
  function add(api,id){
    const route=identity(api),ids=owners.get(route)||[];
    const duplicate=ids.length>0;
    if(!ids.includes(id))ids.push(id);
    owners.set(route,ids);return duplicate;
  }
  // Count duplicates before applying policy; a blocked copy is still a duplicate.
  const sources=s.sources.map(({rows,...x})=>{
    let duplicates=0;
    if(x.enabled){
      stats.raw+=rows.length+x.skipped;stats.skipped+=x.skipped;
      for(const r of rows)if(add(r.api,x.id))duplicates++;
      stats.duplicates+=duplicates;
    }
    return {...x,added:x.added||0,count:rows.length,duplicates};
  });
  for(const r of s.seed||[])if(!add(r.api,'0'))stats.seed++;
  stats.unique=owners.size;stats.excluded=owners.size-s.count;
  return {rev:s.rev,undo:undoInfo(s.undo),period:s.period,next:s.next,adult:s.adult,count:s.count,stats,duplicates:stats.duplicates,changed:s.changed,history:s.history,
    sources,rows:rows.map(({hits,...row})=>row),released:released(s,rows,owners)};
}
