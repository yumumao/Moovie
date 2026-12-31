// Emergency maintenance entry. Keep the same class, binding, object and reviewed text.
// No KV fallback, no source fetch, no admin or schedule writes. Monitoring fails closed.
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
const empty=status=>new Response(null,{status,headers});
const bytes=new TextEncoder();
export class CatalogStore {
  constructor(ctx){this.storage=ctx.storage;}
  async fetch(request){
    const s=await this.storage.get('catalog');
    // A pre-upgrade cache built with filtering off can include pending or paused links.
    if(s?.adult===false && (!s.pendingReview || s.paused))return empty(503);
    if(!(s?.count>0 && typeof s.text==='string' && /^[1-9A-HJ-NP-Za-km-z]{1,32768}$/.test(s.text)))return empty(503);
    return new Response(request.method==='HEAD'?null:s.text,{headers:{...headers,
      'Content-Type':'text/plain; charset=UTF-8','X-Sub-State':'stale','X-Sub-Error':'storage'}});
  }
}
export default {
  async scheduled(){},
  async fetch(request,env){
    try {
      const u=new URL(request.url),key=/^\/sub\/([0-9a-f]{64})$/.exec(u.pathname)?.[1];
      if(u.protocol!=='https:'||u.search||!['GET','HEAD'].includes(request.method)||!key||
        !/^[a-f0-9]{64}$/.test(env.SUB_KEY)||!crypto.subtle.timingSafeEqual(bytes.encode(key),bytes.encode(env.SUB_KEY)))return empty(404);
      const obj=env.CATALOG.get(env.CATALOG.idFromName('private-subscription'));
      return await obj.fetch(new Request('https://internal.invalid/sub',{method:request.method}));
    } catch {return empty(503);}
  }
};
