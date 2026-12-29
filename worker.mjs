const TTL = 7200; // Player cache hint, independent of the upstream schedule.
const MAX_BYTES = 96 * 1024;
const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const encoder = new TextEncoder();
// JSON starts with {, so there are no leading zero bytes. Work in groups of
// eight digits to avoid one large-integer division for each output character.
export function pack(config) {
  const bytes = encoder.encode(JSON.stringify(config));
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  let n = BigInt('0x' + hex);
  const radix = 58n ** 8n;
  const groups = [];
  while (n > 0n) {
    let r = Number(n % radix);
    n /= radix;
    let group = '';
    do {
      group = alphabet[r % 58] + group;
      r = Math.floor(r / 58);
    } while (r > 0);
    groups.push(n ? group.padStart(8, '1') : group);
  }
  return groups.reverse().join('');
}

function endpoint(raw, allowHttp = false) {
  if (typeof raw !== 'string' || raw.length > 1024 || /[\s<>\\]/.test(raw)) throw Error('Bad URL');
  let u;
  try { u = new URL(raw); } catch { throw Error('Bad URL'); }
  if ((u.protocol !== 'https:' && !(allowHttp && u.protocol === 'http:')) || u.username || u.password || u.port || u.hash ||
      !/^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname) || /\.(?:local|localhost|internal|lan)$/.test(u.hostname)) {
    throw Error('Unexpected source URL');
  }
  return u;
}

function checkRow(row, secondary) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error('Bad row');
  const {key, name, api, detail} = row;
  if (typeof key !== 'string' || !/^[a-zA-Z0-9_.-]{1,128}$/.test(key) || key in Object.prototype ||
      typeof name !== 'string' || !name.trim() || name.length > 100 || /[<>\x00-\x1f]/.test(name)) throw Error('Bad entry');
  const url=endpoint(api, secondary);
  if (secondary) endpoint(detail, true);
  return {key,name,api,detail:secondary?detail:url.origin};
}

// Decode only a bounded Base58 UTF-8 JSON object. Never execute source text or query a listed site.
export function unpackSites(body) {
  const text = body.trim();
  if (!text || text.length > 32768 || text.startsWith('1')) throw Error('Bad format2');
  let n = 0n;
  const radix = 58n ** 8n;
  for (let start=0; start<text.length; start+=8) {
    const group = text.slice(start,start+8);
    let part=0;
    for (const ch of group) {
      const digit = alphabet.indexOf(ch);
      if (digit < 0) throw Error('Bad base58');
      part = part * 58 + digit;
    }
    n = n * (group.length === 8 ? radix : 58n ** BigInt(group.length)) + BigInt(part);
  }
  const hex=n.toString(16);
  if (hex.length % 2 || !hex.startsWith('7b')) throw Error('Bad JSON');
  const bytes=new Uint8Array(hex.length / 2);
  for(let i=0;i<bytes.length;i++) bytes[i]=parseInt(hex.slice(i*2,i*2+2),16);
  const sites = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))?.api_site;
  if (!sites || typeof sites !== 'object' || Array.isArray(sites)) throw Error('Bad source list');
  const entries=Object.entries(sites);
  if (!entries.length || entries.length>200) throw Error('Bad source list');
  return entries;
}

export function decodeFormat2(body) {
  return unpackSites(body).map(([key,value])=>checkRow({...value,key},true));
}

function identity(api) {
  const u=endpoint(api,true);
  // Validate the nested destination without collapsing the gateway into its target.
  if (u.searchParams.size === 1 && u.searchParams.has('url')) endpoint(u.searchParams.get('url'));
  u.searchParams.sort();
  return u.hostname + u.pathname.replace(/\/+$/,'') + u.search;
}

// A relay must have one nested, validated HTTPS target and no other parameters.
export function relayTarget(api){
  const u=endpoint(api,true);
  if(u.pathname!=='/'||u.searchParams.size!==1||!u.searchParams.has('url'))return null;
  return endpoint(u.searchParams.get('url')).href;
}
const isAccelerated=site=>Boolean(relayTarget(site.api));
function brand(name) {
  const label=name.normalize('NFKC').toLowerCase().replace(/[\s🎬⚡\uFE0F_-]/gu,'');
  const stem=label.replace(/(?:资源|影视|zy)$/u,'');
  return stem.length>=2 ? stem : label;
}

// Only identical request endpoints are duplicates. Group the remaining routes for display.
function numberRoutes(sites) {
  const groups=new Map(), occupied=new Set();
  for (const site of Object.values(sites)) {
    const label=brand(site.name);
    if (!groups.has(label)) groups.set(label,[]);
    groups.get(label).push(site);
    occupied.add(label);
  }
  for (const routes of groups.values()) {
    if (routes.length < 2) continue;
    const first=routes[0].name.trim();
    const base=first.replace(/^[🎬⚡\uFE0F\s]+/u,'') || first;
    let n=0;
    for (const route of routes) {
      let name;
      do {
        const suffix=`（${++n}）`;
        const stem=base.slice(0,100-suffix.length-(isAccelerated(route) ? 1 : 0)).replace(/[\uD800-\uDBFF]$/,'').trimEnd();
        name=stem+suffix;
      } while (occupied.has(brand(name)));
      route.name=name;
      occupied.add(brand(name));
    }
  }
}

export function formatSites(sites, outputOrder) {
  numberRoutes(sites);
  for (const site of Object.values(sites)) {
    if (!isAccelerated(site)) continue;
    const title=site.name.trim().replace(/^[🎬⚡\uFE0F\s]+/u,'');
    site.name='⚡'+title.slice(0,99).replace(/[\uD800-\uDBFF]$/,'');
  }
  // Number duplicate names first. Moving a site must not move its label to a different API.
  if(outputOrder?.length){
    const rank=new Map(outputOrder.map((id,i)=>[id,i]));
    const items=Object.entries(sites).map(([key,site])=>({key,site,index:rank.get(identity(site.api))??Infinity}));
    items.sort((a,b)=>a.index-b.index);
    sites=Object.fromEntries(items.map(({key,site})=>[key,site]));
  }
  const config={cache_time:TTL, api_site:sites}, count=Object.keys(sites).length;
  return {config, text:pack(config), count};
}

async function download(url,accept) {
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000),
    headers: { Accept: accept }, cf: {cacheTtl: 0} });
  if (!res.ok) throw Error('http-' + res.status);
  if (!res.body || Number(res.headers.get('content-length')) > MAX_BYTES) throw Error('Upstream unavailable');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let total = 0, text = '';
  for await (const chunk of res.body) {
    total += chunk.byteLength;
    if (total > MAX_BYTES) throw Error('Upstream too large');
    text += decoder.decode(chunk, {stream: true});
  }
  return text + decoder.decode();
}
export function category(err) {
  if (err?.sources) return err.sources.find(Boolean);
  const reason = String(err?.message);
  return /^http-\d{3}$/.test(reason) ? reason :
    reason.startsWith('Bad ') || reason.startsWith('Unexpected source') ? 'schema' :
    /abort|timeout/i.test(reason) ? 'timeout' :
    err instanceof SyntaxError ? 'parse' : err instanceof TypeError ? 'network' : 'response';
}

// Only the cron handler writes KV. CLI seeds a new namespace once before first deployment.
function matches(value, key) {
  return typeof key === 'string' && /^[a-f0-9]{64}$/.test(key) && /^[a-f0-9]{64}$/.test(value) &&
    crypto.subtle.timingSafeEqual(encoder.encode(value), encoder.encode(key));
}
export { endpoint, identity, checkRow, download, matches };
