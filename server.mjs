import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,mkdir,open,rename,readdir,stat} from 'node:fs/promises';
import {randomBytes,randomUUID,createHash,timingSafeEqual} from 'node:crypto';
import {validate,businesses} from './public/assets/schema.mjs';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.ttf':'font/ttf','.txt':'text/plain'};
const CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'";
const cookie=(r,n)=>(r.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(n+'='))?.slice(n.length+1);
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const error=(message,status=400)=>Object.assign(new Error(message),{status});
export async function createDemoServer(options={}){
 const dataDir=options.dataDir||path.join(ROOT,'private/enquiries'),publicDir=path.join(ROOT,'public');
 await mkdir(dataDir,{recursive:true,mode:0o700});
 const sessions=new Map(),owners=new Map(),rates=new Map();let queue=Promise.resolve();
 const valid=(map,t)=>{const expiry=map.get(t);if(!expiry||expiry<Date.now()){map.delete(t);return false}return true};
 const originOK=r=>r.headers.origin===`http://${r.headers.host}`&&r.headers['sec-fetch-site']!=='cross-site';
 const readOK=r=>r.headers['sec-fetch-site']!=='cross-site'&&(!r.headers.origin||originOK(r));
 const json=(res,status,v)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(v))};
 function issue(map){for(const [k,v] of map)if(v<Date.now())map.delete(k);const t=randomBytes(32).toString('hex');map.set(t,Date.now()+3600000);return t}
 async function store(body){
  const input=validate(body),fingerprint=createHash('sha256').update(JSON.stringify(input)).digest('hex'),filename=path.join(dataDir,input.requestId+'.json');
  const receipt=r=>({reference:r.reference,receivedAt:r.receivedAt,business:r.business,contact:r.contact,summary:r.summary,delivery:'private-demo-inbox'});
  try{const old=JSON.parse(await readFile(filename,'utf8'));if(old.fingerprint!==fingerprint)throw error('Those details changed. Start a new sample enquiry.',409);return {status:200,body:receipt(old)}}catch(e){if(e.code!=='ENOENT')throw e}
  const record={...input,reference:businesses[input.business].prefix+'-'+Date.now().toString(36).toUpperCase()+'-'+randomBytes(4).toString('hex').toUpperCase(),receivedAt:new Date().toISOString(),fingerprint,demo:true};
  await options.beforeSave?.(record);
  const tmp=filename+'.'+randomUUID()+'.tmp',file=await open(tmp,'wx',0o600);
  try{await file.writeFile(JSON.stringify(record,null,2));await file.sync()}finally{await file.close()}
  await rename(tmp,filename);
  const dir=await open(dataDir,'r');try{await dir.sync()}finally{await dir.close()}
  const saved=JSON.parse(await readFile(filename,'utf8'));
  return {status:201,body:receipt(saved)};
 }
 const serial=fn=>{const next=queue.then(fn);queue=next.catch(()=>{});return next};
 return http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Content-Security-Policy',CSP);res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  try{
   if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||''))return json(res,403,{error:'This demo is available on this computer only.'});
   const url=new URL(req.url,`http://${req.headers.host}`),route=url.pathname;
   if(route==='/api/bootstrap'&&req.method==='GET'){
    if(!readOK(req))return json(res,403,{error:'Open the demo directly.'});
    let token=cookie(req,'acme_csrf');if(!valid(sessions,token))token=issue(sessions);
    res.setHeader('Set-Cookie',`acme_csrf=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600`);return json(res,200,{csrfToken:token});
   }
   if(route==='/api/enquiries'&&req.method==='POST'){
    if(!originOK(req)||!valid(sessions,req.headers['x-csrf-token'])||!equal(req.headers['x-csrf-token'],cookie(req,'acme_csrf')))return json(res,403,{error:'Your demo session expired. Please retry.'});
    const key=req.socket.remoteAddress,now=Date.now();let rate=rates.get(key);if(!rate||rate.until<now)rate={count:0,until:now+60000};rates.set(key,rate);if(++rate.count>(options.rateLimit??20))return json(res,429,{error:'Please wait a minute before sending another test.'});
    if(!(req.headers['content-type']||'').startsWith('application/json'))return json(res,415,{error:'Use a JSON enquiry.'});
    let size=0,chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192)throw error('This sample is too large.',413);chunks.push(chunk)}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString())}catch{throw error('The sample could not be read.')}
    const result=await serial(()=>store(body));return json(res,result.status,result.body);
   }
   if(route==='/owner/'&&req.method==='GET'){
    const navigation=req.headers['sec-fetch-mode']==='navigate'&&req.headers['sec-fetch-dest']==='document'&&!req.headers.origin;
    if(!readOK(req)&&!navigation)return json(res,403,{error:'Open the inbox directly on this computer.'});
    res.setHeader('Set-Cookie',`acme_owner=${issue(owners)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=3600`);res.setHeader('Content-Security-Policy',CSP.replace("frame-ancestors 'self'","frame-ancestors 'none'"));res.setHeader('X-Frame-Options','DENY');res.writeHead(200,{'Content-Type':MIME['.html'],'Cache-Control':'no-store'});return res.end(await readFile(path.join(ROOT,'private/owner.html')));
   }
   if(route==='/api/owner/enquiries'&&req.method==='GET'){
    if(!readOK(req)||!valid(owners,cookie(req,'acme_owner')))return json(res,403,{error:'Open the private inbox first.'});
    const files=(await readdir(dataDir)).filter(f=>/^[0-9a-f-]{36}\.json$/.test(f));const rows=await Promise.all(files.map(async f=>{const r=JSON.parse(await readFile(path.join(dataDir,f),'utf8'));delete r.fingerprint;delete r.requestId;return r}));rows.sort((a,b)=>b.receivedAt.localeCompare(a.receivedAt));return json(res,200,{enquiries:rows});
   }
   if(route.startsWith('/api/')||!['GET','HEAD'].includes(req.method))return json(res,404,{error:'Not found.'});
   let pathname;try{pathname=decodeURIComponent(route)}catch{throw error('Invalid path.')}
   if(pathname.includes('\\')||pathname.includes('\0')||pathname.split('/').some(p=>p.startsWith('.')))return json(res,404,{error:'Not found.'});
   let filename=path.resolve(publicDir,'.'+pathname);if(!filename.startsWith(publicDir+path.sep)&&filename!==publicDir)return json(res,404,{error:'Not found.'});
   try{if((await stat(filename)).isDirectory())filename=path.join(filename,'index.html');const content=await readFile(filename);const type=MIME[path.extname(filename)];if(!type)return json(res,404,{error:'Not found.'});
    res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');
    if(req.headers.range&&type==='video/mp4'){
     const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!match){res.writeHead(416,{'Content-Range':`bytes */${content.length}`});return res.end()}
     const start=Number(match[1]),end=match[2]?Math.min(Number(match[2]),content.length-1):content.length-1;if(start>end||start>=content.length){res.writeHead(416,{'Content-Range':`bytes */${content.length}`});return res.end()}
     res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${content.length}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});return res.end(req.method==='HEAD'?undefined:content.subarray(start,end+1));
    }
    res.writeHead(200,{'Content-Length':content.length,'Accept-Ranges':'bytes'});return res.end(req.method==='HEAD'?undefined:content);
   }catch(e){if(e.code==='ENOENT'||e.code==='EISDIR'){res.writeHead(404,{'Content-Type':MIME['.html']});return res.end(await readFile(path.join(publicDir,'404.html')))}throw e}
  }catch(e){json(res,e.status||500,{error:e.status?e.message:'We could not save that test enquiry. Your choices are still here. Please retry.'})}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.ACME_DEMO_PORT||4322);const server=await createDemoServer();server.listen(port,'127.0.0.1',()=>console.log(`Acme websites: http://127.0.0.1:${port}/`));
}
