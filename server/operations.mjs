import {randomUUID} from 'node:crypto';
import {fail,kinds,centreView,active,createBooking,rank} from './domain.mjs';
import {register,safeUser} from './auth.mjs';
export const audit=(s,u,action,details)=>{s.audit.push({id:randomUUID(),at:new Date().toISOString(),actor:u.id,action,details});};
const text=(v,max=120)=>String(v??'').trim().slice(0,max);
export function operations(s,u,path,method,b){
 const admin=()=>{if(u.role!=='admin')fail('Not allowed.',403);};const retailer=()=>{if(u.role!=='retailer')fail('Not allowed.',403);};
 if(path==='/api/users'&&method==='GET'){admin();return (s.users||[]).map(safeUser);}
 if(path==='/api/retailers'&&method==='POST'){admin();if(!s.centres.some(c=>c.id===b.centreId))fail('Centre not found.',404);let r=register(s,b,'retailer');audit(s,u,'create-retailer',{id:r.id,centreId:r.centreId});return r;}
 if(path==='/api/users/status'&&method==='POST'){admin();const x=s.users?.find(x=>x.id===b.id);if(!x||x.role==='admin'||typeof b.enabled!=='boolean')fail('Invalid account.');x.enabled=b.enabled;audit(s,u,'account-status',{id:x.id,enabled:x.enabled});return safeUser(x);}
 if(path==='/api/centres'&&method==='POST'){admin();const name=text(b.name),distance=Number(b.distance),minutes=Number(b.minutes);if(!name||!Number.isFinite(distance)||distance<0||distance>1000||!Number.isInteger(minutes)||minutes<1||minutes>60)fail('Invalid centre details.');const lat=b.lat===''||b.lat==null?null:Number(b.lat),lon=b.lon===''||b.lon==null?null:Number(b.lon);if((lat===null)!==(lon===null)||lat!==null&&(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180))fail('Invalid centre coordinates.');let c={id:randomUUID(),name,distance,lat,lon,minutes,initialQueue:0,stock:Object.fromEntries(kinds.map(k=>[k,0])),updatedAt:new Date().toISOString(),village:text(b.village),address:text(b.address,200),open:true};s.centres.push(c);audit(s,u,'create-centre',{id:c.id});return c;}
 if(path==='/api/centres/status'&&method==='POST'){admin();const c=s.centres.find(x=>x.id===b.id);if(!c||typeof b.open!=='boolean')fail('Invalid centre.');c.open=b.open;audit(s,u,'centre-status',{id:c.id,open:c.open});return c;}
 if(path==='/api/assisted'&&method==='POST'){retailer();const farmer=s.users?.find(x=>x.role==='farmer'&&x.enabled&&x.mobile===String(b.mobile));if(!farmer)fail('Farmer account not found. Register farmer first.',404);const booking=createBooking(s,farmer,{...b,centreId:u.centreId});audit(s,u,'assisted-booking',{token:booking.token});return booking;}
 if(path==='/api/verify'&&method==='POST'){retailer();const token=text(b.token,80);const booking=s.bookings.find(x=>x.centreId===u.centreId&&x.token===token);if(!booking)fail('Token not found at this centre.',404);return {token:booking.token,status:booking.status,kind:booking.kind,qty:booking.qty,slot:booking.slot};}
 if(path==='/api/complaints'&&method==='POST'){if(u.role!=='farmer')fail('Not allowed.',403);const message=text(b.message,500);if(message.length<5)fail('Describe the issue.');s.complaints??=[];const c={id:randomUUID(),owner:u.id,message,status:'open',at:new Date().toISOString()};s.complaints.push(c);return c;}
 if(path==='/api/complaints'&&method==='GET')return (s.complaints||[]).filter(c=>u.role==='admin'||c.owner===u.id);
 if(path==='/api/complaints/resolve'&&method==='POST'){admin();const c=s.complaints?.find(x=>x.id===b.id);if(!c)fail('Complaint not found.',404);c.status='resolved';audit(s,u,'resolve-complaint',{id:c.id});return c;}
 if(path==='/api/profile'&&method==='POST'){const x=s.users?.find(x=>x.id===u.id);if(!x)fail('Real account required.');const name=text(b.name,80),village=text(b.village,100);if(name.length<2)fail('Enter name.');x.name=name;x.village=village;return safeUser(x);}
 fail('Endpoint not found.',404);
}
