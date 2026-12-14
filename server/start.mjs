import express from 'express';
import {resolve} from 'node:path';
import {fileStore,collectionStore} from './store.mjs';
import {makeApi} from './api.mjs';
import {seed,expire} from './domain.mjs';
import {passwordHash,phone} from './auth.mjs';
import {randomUUID} from 'node:crypto';
const demo=process.env.DEMO_MODE!=='false',secure=process.env.COOKIE_SECURE==='true';
const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1';
if(host!=='127.0.0.1'&&host!=='localhost'&&(demo||!secure||!process.env.PUBLIC_HOST||!process.env.MONGODB_URI))throw Error('Public binding requires account mode, secure cookies, PUBLIC_HOST, persistent MongoDB and HTTPS.');
const initial=seed();initial.users=[];initial.sessions=[];initial.complaints=[];initial.stockLedger=[];
if(!demo){initial.centres=[];initial.seq=0;}
const store=process.env.MONGODB_URI?await collectionStore(process.env.MONGODB_URI,initial,demo?'demo':'accounts'):await fileStore(resolve('server/data/'+(demo?'v2-demo.json':'v2-real.json')),initial);
if(!demo)await store.tx(s=>{s.users??=[];if(!s.users.some(u=>u.role==='admin')){if(!process.env.ADMIN_MOBILE||!process.env.ADMIN_PASSWORD)throw Error('Configure ADMIN_MOBILE and ADMIN_PASSWORD for first startup.');s.users.push({id:randomUUID(),name:'Administrator',role:'admin',mobile:phone(process.env.ADMIN_MOBILE),passwordHash:passwordHash(process.env.ADMIN_PASSWORD),enabled:true});}});
const streams=new Set();let lastBroadcast=0;const notify=()=>{if(Date.now()-lastBroadcast<150)return;lastBroadcast=Date.now();for(const res of streams)res.write('event: changed\ndata: {}\n\n');};
const api=makeApi(store,{demo,secure,onChange:notify}),app=express();app.disable('x-powered-by');app.use(express.json({limit:'32kb'}));app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','same-origin');res.set('X-Frame-Options','DENY');next();});
app.get('/healthz',(_req,res)=>res.set('Cache-Control','no-store').json({status:'ok'}));
const mutationLimit=Number(process.env.MUTATION_LIMIT||180),mutations=new Map();if(!Number.isInteger(mutationLimit)||mutationLimit<10||mutationLimit>10000)throw Error('MUTATION_LIMIT must be an integer between 10 and 10000.');
app.use('/api',(req,res,next)=>{if(req.method!=='POST')return next();const key=req.ip,now=Date.now();let v=mutations.get(key);if(!v||v.until<now)v={n:0,until:now+60000};v.n++;mutations.set(key,v);if(v.n>mutationLimit)return res.status(429).json({error:'Too many requests. Try again in one minute.'});next();});setInterval(()=>{for(const [k,v] of mutations)if(v.until<Date.now())mutations.delete(k);},60000).unref();
let expiryBusy=false;setInterval(async()=>{if(expiryBusy)return;expiryBusy=true;try{if(await store.tx(s=>expire(s)))notify();}catch(e){console.error('Expiry sweep failed',e.message);}finally{expiryBusy=false;}},60000).unref();
const attempts=new Map();const limiter=(req,res,next)=>{const key=req.ip,now=Date.now();let v=attempts.get(key);if(!v||v.until<now)v={n:0,until:now+60000};v.n++;attempts.set(key,v);if(v.n>10)return res.status(429).json({error:'Too many sign-in attempts. Try again in one minute.'});next();};app.use(['/api/login','/api/register'],limiter);setInterval(()=>{for(const [k,v] of attempts)if(v.until<Date.now())attempts.delete(k);},60000).unref();
app.get('/api/events',async(req,res)=>{try{const r=await api('GET','/api/me',{},req.get('cookie')||'');if(!r.data.user)return res.sendStatus(401);res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});res.flushHeaders();res.write(': connected\n\n');streams.add(res);const heartbeat=setInterval(()=>res.write(': ping\n\n'),20000);const timeout=setTimeout(()=>res.end(),5*60000);req.on('close',()=>{clearInterval(heartbeat);clearTimeout(timeout);streams.delete(res);});}catch{res.sendStatus(500);}});
app.use('/api',async(req,res)=>{res.set('Cache-Control','no-store');try{const origin=req.get('origin');if(origin&&new URL(origin).host!==(process.env.PUBLIC_HOST||req.get('host')))return res.status(403).json({error:'Cross-origin requests not allowed.'});const result=await api(req.method,req.originalUrl.split('?')[0],req.body||{},req.get('cookie')||'');if(result.cookie)res.set('Set-Cookie',result.cookie);res.json(result.data);}catch(e){res.status(e.status||500).json({error:e.status?e.message:'Server error. Check server logs.'});if(!e.status)console.error(e);}});
if(process.argv.includes('--dev')){const {createServer}=await import('vite');const vite=await createServer({server:{middlewareMode:true},appType:'spa'});app.use(vite.middlewares);}else{app.use(express.static(resolve('dist')));app.get(/.*/,(_,res)=>res.sendFile(resolve('dist/index.html')));}
app.listen(port,host,()=>console.log(`KrishiQueue ${demo?'demo':'account mode'} (${store.mode}): http://${host}:${port}`));
