import {randomUUID} from 'node:crypto';
import {adaptiveRank,serviceEstimate} from '../client/src/decision.js';
import {recordStock} from './v4.mjs';
export const kinds=['urea','dap','npk'];
export const slots=['10:00–10:30','11:00–11:30','14:00–14:30'];
export const accounts=[{id:'farmer-demo',role:'farmer',name:'Demo farmer'},{id:'retailer-demo',role:'retailer',name:'Demo retailer',centreId:'B'},{id:'admin-demo',role:'admin',name:'Demo administrator'}];
export const active=b=>['waiting','serving'].includes(b.status);
export const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function seed(){return {version:0,seq:20,centres:[{id:'A',name:'Centre A',distance:2,stock:{urea:12,dap:30,npk:10},initialQueue:40,minutes:3},{id:'B',name:'Centre B',distance:5,stock:{urea:40,dap:24,npk:36},initialQueue:12,minutes:3},{id:'C',name:'Centre C',distance:8,stock:{urea:10,dap:8,npk:25},initialQueue:5,minutes:3}].map(c=>({...c,updatedAt:new Date().toISOString()})),bookings:[],audit:[]};}
export function centreView(s,c){let bs=s.bookings.filter(b=>b.centreId===c.id&&active(b));let reserved=Object.fromEntries(kinds.map(k=>[k,bs.filter(b=>b.kind===k).reduce((n,b)=>n+b.qty,0)]));let available=Object.fromEntries(kinds.map(k=>[k,c.stock[k]-reserved[k]]));let queue=c.initialQueue+bs.filter(b=>!b.startAt||Date.parse(b.startAt)<=Date.now()||b.status==='serving').length;const estimate=serviceEstimate(s.bookings,c.id,c.minutes);return {...c,reserved,available,queue,wait:Math.ceil(queue*estimate.minutes),estimate};}
export function rank(centres,kind,qty,method='smart'){if(!kinds.includes(kind)||!Number.isInteger(qty)||qty<1||qty>20)fail('Choose fertilizer and 1–20 bags.');if(!['smart','nearest','queue','stock','adaptive'].includes(method))fail('Unknown ranking method.');if(method==='adaptive')return adaptiveRank(centres,kind,qty);return centres.filter(c=>c.open!==false&&c.available[kind]>=qty).map(c=>({...c,score:100*(.3*Math.max(0,1-c.distance/10)+.4*Math.max(0,1-c.wait/150)+.3*Math.min(c.available[kind]/50,1))})).sort((a,b)=>(method==='nearest'?a.distance-b.distance:method==='queue'?a.wait-b.wait:method==='stock'?b.available[kind]-a.available[kind]:b.score-a.score)||a.id.localeCompare(b.id));}
function audit(s,actor,action,details){s.audit.push({id:randomUUID(),at:new Date().toISOString(),actor:actor.id,action,details});}
export function expire(s,now=Date.now()){let changed=false;for(const b of s.bookings){if(b.status==='waiting'&&Date.parse(b.expiresAt)<=now){b.status='expired';audit(s,{id:'system'},'expire',{token:b.token});changed=true;}}return changed;}
export function createBooking(s,user,input,now=Date.now()){
 const {centreId,kind,qty,slot,requestId}=input;const demo=user.id.endsWith('-demo');const day=String(input.day||'');const start=demo?now:Date.parse(day+'T'+String(slot??'').slice(0,5)+':00+05:30');const end=demo?now+3600000:start+30*60000;
 if(typeof requestId!=='string'||requestId.length<8||requestId.length>100)fail('Invalid request ID.');
 const duplicate=s.bookings.find(b=>b.owner===user.id&&b.requestId===requestId);if(duplicate){if(duplicate.centreId!==centreId||duplicate.kind!==kind||duplicate.qty!==qty||duplicate.slot!==slot||(!demo&&duplicate.day!==day))fail('Request ID already used with different details.',409);return duplicate;}
 if(!kinds.includes(kind)||!Number.isInteger(qty)||qty<1||qty>20||!slots.includes(slot))fail('Invalid product, quantity or slot.');
 if(!demo&&(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(start)||start<now||start>now+7*86400000||new Date(start+330*60000).toISOString().slice(0,10)!==day))fail('Choose an upcoming collection window within seven days (IST).');
 const c=s.centres.find(c=>c.id===centreId);if(!c)fail('Centre not found.',404);if(c.open===false)fail('Centre is closed.',409);
 if(user.role==='retailer'&&user.centreId!==centreId)fail('Wrong centre.',403);
 if(!['farmer','retailer'].includes(user.role))fail('Not allowed.',403);
 if(!demo&&s.bookings.some(b=>b.owner===user.id&&b.kind===kind&&active(b)))fail('You already have an active reservation for this product.',409);
 const view=centreView(s,c);if(view.available[kind]<qty)fail('Stock changed. Choose a different centre or quantity.',409);
 if(s.bookings.filter(b=>b.centreId===centreId&&b.slot===slot&&(demo||b.day===day)&&active(b)).length>=Math.max(1,Math.floor(30/c.minutes)))fail('This collection window is full. Choose another.',409);
 const b={id:randomUUID(),requestId,owner:user.id,centreId,kind,qty,slot,...(!demo?{day,startAt:new Date(start).toISOString(),endAt:new Date(end).toISOString()}:{}),token:`KQ-${String(++s.seq).padStart(4,'0')}`,status:'waiting',createdAt:new Date(now).toISOString(),expiresAt:new Date(end).toISOString()};s.bookings.push(b);audit(s,user,'reserve',{token:b.token,qty,kind});return b;
}
const earlier=(x,b)=>((Date.parse(x.startAt)||0)-(Date.parse(b.startAt)||0)||Number(x.token.slice(3))-Number(b.token.slice(3)))<0;
export function bookingView(s,b){const c=s.centres.find(x=>x.id===b.centreId);let ahead=active(b)?c.initialQueue+s.bookings.filter(x=>x.centreId===c.id&&active(x)&&x.id!==b.id&&earlier(x,b)).length:0;if(b.status==='serving')ahead=0;const estimate=serviceEstimate(s.bookings,c.id,c.minutes);return {...b,centreName:c.name,ahead,wait:Math.ceil(ahead*estimate.minutes),estimate};}
export function cancel(s,user,id){const b=s.bookings.find(b=>b.id===id);if(!b||b.owner!==user.id)fail('Booking not found.',404);if(b.status==='cancelled')return b;if(b.status!=='waiting')fail('Only waiting bookings can be cancelled.',409);b.status='cancelled';audit(s,user,'cancel',{token:b.token});return b;}
export function updateStock(s,user,kind,qty){if(user.role!=='retailer')fail('Not allowed.',403);const c=s.centres.find(x=>x.id===user.centreId);if(!kinds.includes(kind)||!Number.isInteger(qty)||qty<0||qty>100000)fail('Invalid stock.');if(qty<centreView(s,c).reserved[kind])fail('Physical stock cannot be below reserved quantity.',409);const old=c.stock[kind];c.stock[kind]=qty;c.updatedAt=new Date().toISOString();recordStock(s,user,c,kind,old,qty,'adjustment',{at:c.updatedAt});audit(s,user,'stock',{centreId:c.id,kind,old,qty});return centreView(s,c);}
export function advance(s,user,id,action){if(user.role!=='retailer')fail('Not allowed.',403);const c=s.centres.find(x=>x.id===user.centreId);if(action==='sample'){if(c.initialQueue>0)c.initialQueue--;audit(s,user,'sample-queue',{remaining:c.initialQueue});return centreView(s,c);}
 const b=s.bookings.find(x=>x.id===id&&x.centreId===c.id);if(!b)fail('Booking not found.',404);
 if(action==='serve'){if(b.status==='serving')return b;if(b.startAt&&Date.now()<Date.parse(b.startAt))fail('Collection window has not started.',409);if(b.status!=='waiting'||c.initialQueue>0||s.bookings.some(x=>x.centreId===c.id&&active(x)&&earlier(x,b)))fail('Serve earlier waiting farmers first.',409);b.status='serving';b.servedAt=new Date().toISOString();}
 else if(action==='complete'){if(b.status==='completed')return b;if(b.status!=='serving')fail('Start service first.',409);const before=c.stock[b.kind];c.stock[b.kind]-=b.qty;c.updatedAt=new Date().toISOString();b.status='completed';b.completedAt=new Date().toISOString();recordStock(s,user,c,b.kind,before,c.stock[b.kind],'collection',{bookingId:b.id,at:b.completedAt});// Service history is used for advisory ETA, without changing configured slot capacity.
}
 else if(action==='no-show'){if(b.startAt&&Date.now()<Date.parse(b.startAt))fail('Collection window has not started.',409);if(b.status==='no-show')return b;if(b.status!=='waiting')fail('Booking is not waiting.',409);b.status='no-show';}
 else fail('Invalid action.');audit(s,user,action,{token:b.token});return b;
}
