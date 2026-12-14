import {randomUUID} from 'node:crypto';
const kinds=['urea','dap','npk'];
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const active=b=>['waiting','serving'].includes(b.status);
const dayOf=value=>{const t=Date.parse(value);return Number.isFinite(t)?new Date(t+330*60000).toISOString().slice(0,10):null;};
const nowDay=()=>dayOf(new Date().toISOString());
const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const allowedCentre=(u,id)=>u.role==='admin'||(u.role==='retailer'&&u.centreId===id);
const staff=u=>{if(!['admin','retailer'].includes(u.role))fail('Not allowed.',403);};
export function recordStock(s,u,c,kind,before,after,type,{requestId=null,reference='',bookingId=null,at=new Date().toISOString()}={}){
 if(!kinds.includes(kind)||!Number.isInteger(before)||!Number.isInteger(after)||before<0||after<0||!['arrival','adjustment','collection'].includes(type))fail('Invalid inventory movement.');
 if(before===after)return null;
 s.stockLedger??=[];const movement={id:randomUUID(),centreId:c.id,kind,before,after,delta:after-before,type,requestId,reference,bookingId,actor:u.id,at};s.stockLedger.push(movement);return movement;
}
export function addArrival(s,u,b){
 if(u.role!=='retailer')fail('Not allowed.',403);const c=s.centres.find(c=>c.id===u.centreId);if(!c)fail('Centre not found.',404);
 const {kind,qty,requestId}=b;const reference=String(b.reference??'').trim();if(!kinds.includes(kind)||!Number.isInteger(qty)||qty<1||qty>100000||typeof requestId!=='string'||requestId.length<8||requestId.length>100||reference.length>100)fail('Invalid stock receipt.');
 const prior=(s.stockLedger||[]).find(x=>x.centreId===c.id&&x.requestId===requestId);if(prior){if(prior.type!=='arrival'||prior.kind!==kind||prior.delta!==qty||prior.reference!==reference)fail('Request ID already used with different details.',409);return prior;}
 const before=c.stock[kind],after=before+qty;if(after>100000)fail('Maximum supported stock is 100,000 bags per product.');c.stock[kind]=after;c.updatedAt=new Date().toISOString();
 const movement=recordStock(s,u,c,kind,before,after,'arrival',{requestId,reference});s.audit??=[];s.audit.push({id:randomUUID(),at:movement.at,actor:u.id,action:'stock-arrival',details:{centreId:c.id,kind,qty,movementId:movement.id}});return movement;
}
export function receiptFor(s,u,id){
 const b=s.bookings.find(x=>x.id===id);if(!b||!(u.role==='farmer'&&b.owner===u.id||allowedCentre(u,b.centreId)))fail('Receipt not found.',404);
 if(b.status!=='completed')fail('Receipt is available after completed collection.',409);
 const c=s.centres.find(x=>x.id===b.centreId);return {token:b.token,centreName:c?.name||'Distribution centre',kind:b.kind,qty:b.qty,day:b.day||null,slot:b.slot||null,completedAt:b.completedAt||null,notice:'Academic pilot collection acknowledgement. Not a tax invoice, subsidy approval or official sale receipt.'};
}
export function rangeOf(b={}){const end=b.end||nowDay();if(!validDay(end))fail('Choose a valid date range of at most 366 days.');const start=b.start||new Date(Date.parse(end+'T00:00:00Z')-29*86400000).toISOString().slice(0,10);if(!validDay(start)||start>end||Date.parse(end)-Date.parse(start)>365*86400000)fail('Choose a valid date range of at most 366 days.');const group=b.group||'day';if(!['day','month'].includes(group))fail('Choose daily or monthly report.');return {start,end,group};}
export function reportFor(s,u,b={}){
 staff(u);const {start,end,group}=rangeOf(b);const centres=s.centres.filter(c=>allowedCentre(u,c.id)&&(!b.centreId||b.centreId===c.id));if(b.centreId&&!centres.length)fail('Centre not found.',404);const ids=new Set(centres.map(c=>c.id)),names=new Map(centres.map(c=>[c.id,c.name]));const inRange=d=>d&&d>=start&&d<=end;const period=d=>group==='month'?d.slice(0,7):d;const rows=new Map();
 const row=(date,centreId,kind)=>{const p=period(date),key=JSON.stringify([p,centreId,kind]);if(!rows.has(key))rows.set(key,{period:p,centreId,centre:names.get(centreId)||centreId,kind,booked:0,requestedBags:0,completed:0,distributedBags:0,cohortCompleted:0,cohortCancelled:0,cohortExpired:0,cohortNoShow:0,cohortActive:0,receivedBags:0,adjustmentNet:0,serviceSamples:0,serviceMinutes:0});return rows.get(key);};
 for(const booking of s.bookings){if(!ids.has(booking.centreId)||!kinds.includes(booking.kind))continue;const created=dayOf(booking.createdAt),completed=dayOf(booking.completedAt);if(inRange(created)){let r=row(created,booking.centreId,booking.kind);r.booked++;r.requestedBags+=booking.qty;if(booking.status==='completed')r.cohortCompleted++;else if(booking.status==='cancelled')r.cohortCancelled++;else if(booking.status==='expired')r.cohortExpired++;else if(booking.status==='no-show')r.cohortNoShow++;else if(active(booking))r.cohortActive++;}if(booking.status==='completed'&&inRange(completed)){let r=row(completed,booking.centreId,booking.kind);r.completed++;r.distributedBags+=booking.qty;const minutes=(Date.parse(booking.completedAt)-Date.parse(booking.servedAt))/60000;if(Number.isFinite(minutes)&&minutes>=0&&minutes<=1440){r.serviceSamples++;r.serviceMinutes+=minutes;}}}
 const ledger=(s.stockLedger||[]).filter(x=>ids.has(x.centreId)&&inRange(dayOf(x.at))).sort((a,b)=>b.at.localeCompare(a.at));for(const x of ledger){let r=row(dayOf(x.at),x.centreId,x.kind);if(x.type==='arrival')r.receivedBags+=x.delta;else if(x.type==='adjustment')r.adjustmentNet+=x.delta;}
 const data=[...rows.values()].sort((a,b)=>a.period.localeCompare(b.period)||a.centre.localeCompare(b.centre)||a.kind.localeCompare(b.kind)).map(({serviceMinutes,...r})=>({...r,meanServiceMinutes:r.serviceSamples?+(serviceMinutes/r.serviceSamples).toFixed(2):null}));
 const sum=k=>data.reduce((n,r)=>n+r[k],0);const inventory=centres.map(c=>({centreId:c.id,centre:c.name,products:kinds.map(kind=>{const reserved=s.bookings.filter(b=>b.centreId===c.id&&b.kind===kind&&active(b)).reduce((n,b)=>n+b.qty,0);return {kind,physical:c.stock[kind],reserved,available:c.stock[kind]-reserved};})}));
 return {start,end,group,generatedAt:new Date().toISOString(),totals:{booked:sum('booked'),requestedBags:sum('requestedBags'),completed:sum('completed'),distributedBags:sum('distributedBags'),receivedBags:sum('receivedBags'),cohortFulfilment:sum('booked')?+(100*sum('cohortCompleted')/sum('booked')).toFixed(2):null},rows:data,inventory,ledger:ledger.slice(0,500).map(({id,centreId,kind,before,after,delta,type,reference,at})=>({id,centreId,centre:names.get(centreId)||centreId,kind,before,after,delta,type,reference,at})),ledgerCount:ledger.length,notes:'IST dates. Booking counts use creation date, completion counts use completion date, cohort outcomes reflect status at report time. Inventory is current, not historical. Ledger starts in V4; no fabricated opening history. Latest 500 movements shown.'};
}
export function v4Operation(s,u,path,method,b){if(path==='/api/v4/arrival'&&method==='POST')return addArrival(s,u,b);if(path==='/api/v4/report'&&method==='POST')return reportFor(s,u,b);if(path==='/api/v4/receipt'&&method==='POST')return receiptFor(s,u,b.id);fail('Endpoint not found.',404);}
