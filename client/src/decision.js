// Shared, dependency-free decision model. No personal data is required.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function median(xs){const a=[...xs].sort((x,y)=>x-y),n=a.length;return n?n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2:null;}
export function serviceEstimate(bookings,centreId,fallback=3){
 const durations=bookings.filter(b=>b.centreId===centreId&&b.status==='completed'&&!String(b.owner||'').endsWith('-demo')&&b.servedAt&&b.completedAt).sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt)).map(b=>(Date.parse(b.completedAt)-Date.parse(b.servedAt))/60000).filter(n=>Number.isFinite(n)&&n>=0.25&&n<=60).slice(0,30);
 const base=clamp(Number(fallback)||3,1,60);if(durations.length<5)return {minutes:base,samples:durations.length,source:'configured estimate'};
 // Blend median with configured fallback for small samples; avoid a single outlier.
 const weight=Math.min(1,durations.length/15);return {minutes:+clamp(base*(1-weight)+median(durations)*weight,1,60).toFixed(2),samples:durations.length,source:'recent service history'};
}
export function decision(c,kind,qty,{speed=25}={}){
 const distance=Math.max(0,Number(c.distance)||0),wait=Math.max(0,Number(c.wait)||0),available=Math.max(0,Number(c.available?.[kind])||0);
 const travel=distance/Math.max(5,speed)*60;
 // Wait is current backlog, not guaranteed future wait. Stock pressure is a bounded penalty.
 const pressure=12*qty/Math.max(qty,available,1);
 const cost=travel+wait+pressure;
 return {cost:+cost.toFixed(2),travel:+travel.toFixed(2),wait,pressure:+pressure.toFixed(2),score:+(100/(1+cost/60)).toFixed(2)};
}
export function adaptiveRank(centres,kind,qty){return centres.filter(c=>c.open!==false&&c.available?.[kind]>=qty).map(c=>({...c,...decision(c,kind,qty)})).sort((a,b)=>a.cost-b.cost||String(a.id).localeCompare(String(b.id)));}
