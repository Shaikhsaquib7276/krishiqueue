import {randomBytes} from 'node:crypto';
import {accounts,active,centreView,bookingView,createBooking,cancel,updateStock,advance,expire,rank,fail} from './domain.mjs';
import {benchmark} from './research.mjs';
export function makeApi(store){const sessions=new Map();return async function api(method,path,body={},cookie=''){
 const sid=/\bkq_session=([a-f0-9]+)/.exec(cookie)?.[1];const session=sessions.get(sid);const user=session&&session.until>Date.now()?session.user:null;
 if(path==='/api/demo/login'&&method==='POST'){const account=accounts.find(a=>a.role===body.role);if(!account)fail('Invalid demo role.');if(sid)sessions.delete(sid);let id=randomBytes(32).toString('hex');sessions.set(id,{user:account,until:Date.now()+8*3600000});return {data:account,cookie:`kq_session=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800`};}
 if(path==='/api/logout'&&method==='POST'){sessions.delete(sid);return {data:{ok:true},cookie:'kq_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'};}
 if(path==='/api/me'&&method==='GET')return {data:{user,mode:store.mode}};
 if(!user)fail('Choose a demo account first.',401);
 if(path==='/api/research'&&method==='POST'){if(user.role!=='admin')fail('Not allowed.',403);return {data:benchmark(body.count,body.seed)};}
 return {data:await store.tx(s=>{expire(s);const centres=s.centres.map(c=>centreView(s,c));
 if(path==='/api/dashboard'&&method==='GET'){return {centres,bookings:s.bookings.filter(b=>user.role==='admin'||(user.role==='retailer'?b.centreId===user.centreId:b.owner===user.id)).map(b=>bookingView(s,b)),audit:user.role==='admin'?s.audit.slice(-30).reverse():[],mode:store.mode,at:new Date().toISOString()};}
 if(path==='/api/rank'&&method==='POST')return rank(centres,body.kind,body.qty,body.method);
 if(path==='/api/bookings'&&method==='POST')return bookingView(s,createBooking(s,user,body));
 if(path==='/api/cancel'&&method==='POST')return cancel(s,user,body.id);
 if(path==='/api/stock'&&method==='POST')return updateStock(s,user,body.kind,body.qty);
 if(path==='/api/queue'&&method==='POST')return advance(s,user,body.id,body.action);
 fail('Endpoint not found.',404);
 })};};}
