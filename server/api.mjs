import {randomBytes} from 'node:crypto';
import {accounts,active,centreView,bookingView,createBooking,cancel,updateStock,advance,expire,rank,fail} from './domain.mjs';
import {authenticate,register,issue,revoke,sessionUser} from './auth.mjs';
import {operations} from './operations.mjs';
import {benchmark} from './research.mjs';
import {runExperiment} from './experiments.mjs';
import {pilotOperation} from './pilot.mjs';
export function makeApi(store,{demo=true,secure=false,onChange=()=>{}}={}){const sessions=new Map();const cookieFor=(id,age=28800)=>`kq_session=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`;return async function api(method,path,body={},cookie=''){
 const sid=/\bkq_session=([a-f0-9]+)/.exec(cookie)?.[1];const session=sessions.get(sid);const user=demo?(session&&session.until>Date.now()?session.user:null):await store.tx(s=>sessionUser(s,sid));
 if(path==='/api/register'&&method==='POST'){if(demo)fail('Disable demo mode to register.',403);return {data:await store.tx(s=>register(s,body))};}
 if(path==='/api/login'&&method==='POST'){if(demo)fail('Use demo login.',403);let result=await store.tx(s=>{const u=authenticate(s,body);revoke(s,sid);return {u,id:issue(s,u)};});return {data:result.u,cookie:cookieFor(result.id)};}
 if(path==='/api/demo/login'&&method==='POST'){if(!demo)fail('Demo login disabled.',403);const account=accounts.find(a=>a.role===body.role);if(!account)fail('Invalid demo role.');if(sid)sessions.delete(sid);let id=randomBytes(32).toString('hex');sessions.set(id,{user:account,until:Date.now()+8*3600000});return {data:account,cookie:cookieFor(id)};}
 if(path==='/api/logout'&&method==='POST'){sessions.delete(sid);if(!demo)await store.tx(s=>revoke(s,sid));return {data:{ok:true},cookie:cookieFor('',0)};}
 if(path==='/api/me'&&method==='GET')return {data:{user,mode:store.mode,demo}};
 if(!user)fail('Sign in first.',401);
 if(path==='/api/research/v3'&&method==='POST'){if(user.role!=='admin')fail('Not allowed.',403);return {data:runExperiment(body.count,body.seed,body.scenario)};}
 if(path==='/api/research'&&method==='POST'){if(user.role!=='admin')fail('Not allowed.',403);return {data:benchmark(body.count,body.seed)};}
 const data=await store.tx(s=>{if(!demo&&!sessionUser(s,sid))fail('Sign in first.',401);expire(s);const centres=s.centres.map(c=>centreView(s,c));
 if(path==='/api/dashboard'&&method==='GET'){return {centres,bookings:s.bookings.filter(b=>user.role==='admin'||(user.role==='retailer'?b.centreId===user.centreId:b.owner===user.id)).map(b=>bookingView(s,b)),audit:user.role==='admin'?s.audit.slice(-30).reverse():[],mode:store.mode,at:new Date().toISOString()};}
 if(path==='/api/rank'&&method==='POST')return rank(centres,body.kind,body.qty,body.method);
 if(path==='/api/bookings'&&method==='POST')return bookingView(s,createBooking(s,user,body));
 if(path==='/api/cancel'&&method==='POST')return cancel(s,user,body.id);
 if(path==='/api/stock'&&method==='POST')return updateStock(s,user,body.kind,body.qty);
 if(path==='/api/queue'&&method==='POST')return advance(s,user,body.id,body.action);
 if(path==='/api/slots'||path==='/api/demand'||path.startsWith('/api/watches'))return pilotOperation(s,user,path,method,body);
 return operations(s,user,path,method,body);
 });if(method==='POST'&&!['/api/rank','/api/slots'].includes(path))onChange();return {data};};}
