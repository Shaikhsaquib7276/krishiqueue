// Compute each centre's service estimate once, and each active queue position once.
import {centreView,active} from './domain.mjs';
const order=(a,b)=>((Date.parse(a.startAt)||0)-(Date.parse(b.startAt)||0)||Number(a.token.slice(3))-Number(b.token.slice(3)));
export function dashboardProjection(s,user,mode){
 const byCentre=new Map();for(const b of s.bookings){if(active(b)){if(!byCentre.has(b.centreId))byCentre.set(b.centreId,[]);byCentre.get(b.centreId).push(b);}}
 const views=s.centres.map(c=>centreView(s,c));const map=new Map(views.map(c=>[c.id,c])),positions=new Map();for(const [id,bs] of byCentre){bs.sort(order);let n=map.get(id)?.initialQueue||0;for(const b of bs){positions.set(b.id,b.status==='serving'?0:n);n++;}}
 const bookings=s.bookings.filter(b=>user.role==='admin'||(user.role==='retailer'?b.centreId===user.centreId:b.owner===user.id)).map(b=>{const c=map.get(b.centreId);const ahead=active(b)?positions.get(b.id)||0:0;const estimate=c?.estimate||{minutes:3,samples:0,source:'configured estimate'};return {...b,centreName:c?.name||'Distribution centre',ahead,wait:Math.ceil(ahead*estimate.minutes),estimate};});
 return {centres:views,bookings,audit:user.role==='admin'?s.audit.slice(-30).reverse():[],mode,at:new Date().toISOString()};
}
