import express from 'express';
import {createServer as viteServer} from 'vite';
import {resolve} from 'node:path';
import {fileStore,mongoStore} from './store.mjs';
import {makeApi} from './api.mjs';
if(process.env.DEMO_MODE==='false')throw new Error('This release supports demo roles only. Production authentication is not implemented.');
const port=Number(process.env.PORT||3000);const store=process.env.MONGODB_URI?await mongoStore(process.env.MONGODB_URI):await fileStore(resolve('server/data/demo.json'));const api=makeApi(store);const app=express();app.disable('x-powered-by');app.use(express.json({limit:'32kb'}));app.use('/api',async(req,res)=>{res.set('Cache-Control','no-store');try{const origin=req.get('origin');if(origin&&new URL(origin).host!==req.get('host'))return res.status(403).json({error:'Cross-origin requests not allowed.'});const result=await api(req.method,req.originalUrl.split('?')[0],req.body||{},req.get('cookie')||'');if(result.cookie)res.set('Set-Cookie',result.cookie);res.json(result.data);}catch(e){res.status(e.status||500).json({error:e.status?e.message:'Server error. Check server logs.'});if(!e.status)console.error(e);}});
if(process.argv.includes('--dev')){const vite=await viteServer({server:{middlewareMode:true},appType:'spa'});app.use(vite.middlewares);}else{app.use(express.static(resolve('dist')));app.get(/.*/,(_,res)=>res.sendFile(resolve('dist/index.html')));}
app.listen(port,'127.0.0.1',()=>console.log(`KrishiQueue demo (${store.mode}): http://localhost:${port}`));
