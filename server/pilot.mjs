import {randomUUID} from 'node:crypto';
import {adaptiveRank,serviceEstimate} from '../client/src/decision.js';
const kinds=['urea','dap','npk'];
const slots=['10:00–10:30','11:00–11:30','14:00–14:30'];
const active=b=>['waiting','serving'].includes(b.status);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const valid=(kind,qty)=>{if(!kinds.includes(kind)||!Number.isInteger(qty)||qty<1||qty>20)fail('Choose fertilizer and 1–20 bags.');};
export function centreSnapshot(s,c){const bs=s.bookings.filter(b=>b.centreId===c.id&&active(b));const available=Object.fromEntries(kinds.map(k=>[k,c.stock[k]-bs.filter(b=>b.kind===k).reduce((sum,b)=>sum+b.qty,0)]));const now=Date.now(),service=serviceEstimate(s.bookings,c.id,c.minutes),queue=c.initialQueue+bs.filter(b=>!b.startAt||Date.parse(b.startAt)<=now||b.status==='serving').length;return {...c,available,queue,wait:Math.ceil(queue*service.minutes),estimate:service};}
export function slotAvailability(s,user,input,now=Date.now()){
 const c=s.centres.find(x=>x.id===input.centreId);if(!c)fail('Centre not found.',404);valid(input.kind,input.qty);const day=String(input.day||''),demo=user.id.endsWith('-demo');
 if(!demo&&!/^\d{4}-\d{2}-\d{2}$/.test(day))fail('Choose collection date.');
 const stock=centreSnapshot(s,c).available[input.kind];const estimate=serviceEstimate(s.bookings,c.id,c.minutes),capacity=Math.max(1,Math.floor(30/c.minutes));
 return {centreId:c.id,day,stock,estimate,checkedAt:new Date(now).toISOString(),slots:slots.map(slot=>{const start=demo?now:Date.parse(day+'T'+slot.slice(0,5)+':00+05:30');const validDate=demo||(Number.isFinite(start)&&start>=now&&start<=now+7*86400000&&new Date(start+330*60000).toISOString().slice(0,10)===day);const booked=s.bookings.filter(b=>b.centreId===c.id&&b.slot===slot&&(demo||b.day===day)&&active(b)).length;const remaining=Math.max(0,capacity-booked);let reason=c.open===false?'closed':!validDate?'past_or_outside_range':stock<input.qty?'stock':!remaining?'full':null;return {slot,remaining,capacity,booked,estimatedWindowQueueMinutes:Math.ceil(booked*estimate.minutes),eligible:!reason,reason};})};
}
function watchView(s,w){const choices=adaptiveRank(s.centres.map(c=>centreSnapshot(s,c)),w.kind,w.qty);return {...w,available:choices.length>0,options:choices.slice(0,3).map(c=>({id:c.id,name:c.name,available:c.available[w.kind],wait:c.wait,distance:c.distance}))};}
export function pilotOperation(s,u,path,method,b={}){
 if(path==='/api/slots'&&method==='POST'){if(!['farmer','retailer'].includes(u.role))fail('Not allowed.',403);if(u.role==='retailer'&&u.centreId!==b.centreId)fail('Not allowed.',403);return slotAvailability(s,u,b);}
 if(path==='/api/demand'&&method==='GET'){if(u.role!=='admin')fail('Not allowed.',403);const ws=(s.watches||[]).filter(w=>w.status==='active');return kinds.map(kind=>({kind,requests:ws.filter(w=>w.kind===kind).length,bags:ws.filter(w=>w.kind===kind).reduce((n,w)=>n+w.qty,0),withStock:ws.filter(w=>w.kind===kind&&watchView(s,w).available).length}));}
 if(!path.startsWith('/api/watch'))fail('Endpoint not found.',404);if(u.role!=='farmer')fail('Not allowed.',403);s.watches??=[];
 if(path==='/api/watches'&&method==='GET')return s.watches.filter(w=>w.owner===u.id&&w.status==='active').map(w=>watchView(s,w));
 if(path==='/api/watches'&&method==='POST'){valid(b.kind,b.qty);let w=s.watches.find(x=>x.owner===u.id&&x.kind===b.kind&&x.status==='active');if(w){w.qty=b.qty;w.updatedAt=new Date().toISOString();}else{w={id:randomUUID(),owner:u.id,kind:b.kind,qty:b.qty,status:'active',createdAt:new Date().toISOString()};s.watches.push(w);}return watchView(s,w);}
 if(path==='/api/watches/cancel'&&method==='POST'){const w=s.watches.find(x=>x.owner===u.id&&x.id===b.id);if(!w)fail('Request not found.',404);w.status='cancelled';return {ok:true};}
 fail('Endpoint not found.',404);
}
