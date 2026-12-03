'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {seed,normalize,fromApi}=require('./core.cjs');
class Catalog{
 constructor(dir,fetcher=globalThis.fetch){this.file=path.join(dir,'catalog-v1.json');this.fetcher=fetcher;this.items=seed;this.etag=null;this.status='offline seed';this.busy=false;this.retryAt=0;}
 async load(){try{const c=JSON.parse(await fs.readFile(this.file,'utf8'));const items=normalize(c.items);if(items.length>=4){this.items=items;this.etag=typeof c.etag==='string'?c.etag:null;this.status='cached';}}catch{}return this.items;}
 async refresh(){if(this.busy||Date.now()<this.retryAt)return false;this.busy=true;try{const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'RepoPulse-V30'};if(this.etag)headers['If-None-Match']=this.etag;const res=await this.fetcher('https://api.github.com/search/repositories?q=stars%3A%3E10000+archived%3Afalse+fork%3Afalse&sort=updated&order=desc&per_page=60',{headers,signal:AbortSignal.timeout(12000),redirect:'error'});if(res.status===304){this.status='live';return true;}if(!res.ok){const reset=Number(res.headers.get('x-ratelimit-reset'))*1000,retry=Number(res.headers.get('retry-after'))*1000;this.retryAt=Math.max(Date.now()+60000,reset||0,Date.now()+(retry||0));throw Error('GitHub '+res.status);}const data=await res.json();if(data.incomplete_results)throw Error('Incomplete GitHub results');const items=fromApi(data.items);if(items.length<4)throw Error('Insufficient results');const etag=res.headers.get('etag');this.items=items;this.etag=etag;this.status='live';try{await fs.mkdir(path.dirname(this.file),{recursive:true});await fs.writeFile(this.file+'.tmp',JSON.stringify({items,etag}));await fs.rename(this.file+'.tmp',this.file);}catch{this.status='live (cache unavailable)';}return true;}catch{this.status=this.items===seed?'offline seed':'cached (offline)';return false;}finally{this.busy=false;}}
}
module.exports={Catalog};

