import {adaptiveRank} from '../client/src/decision.js';
const methods=['walkin-nearest','nearest','queue','stock','smart','adaptive'];
const scenarios={normal:{stock:1.25,gap:2.0,noShow:.06},peak:{stock:1.05,gap:.45,noShow:.10},shortage:{stock:.55,gap:1.2,noShow:.08},disruption:{stock:.95,gap:.8,noShow:.25}};
const fail=()=>{throw Object.assign(new Error('Use 10–5000 requests, an integer seed and a valid scenario.'),{status:400})};
function rng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};}
const round=n=>+n.toFixed(2),mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,p95=a=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]:null;
export function runExperiment(count=100,seed=42,scenario='peak'){
 if(!Number.isInteger(count)||count<10||count>5000||!Number.isSafeInteger(seed)||!Object.hasOwn(scenarios,scenario))fail();
 const p=scenarios[scenario],r=rng(seed);let time=0;const requests=Array.from({length:count},(_,i)=>{time+=Math.max(.05,p.gap*(.3+1.4*r()));const remote=r()<.35;return {id:i,at:time,qty:1+Math.floor(r()*5),group:remote?'remote':'near',distances:[2+r()*4,4+r()*5,1+r()*8].map(d=>d+(remote?7:0)),noShow:r()<p.noShow,serviceFactor:.65+r()*.7};});
 const base=Math.max(1,Math.round(requests.reduce((s,x)=>s+x.qty,0)*p.stock));const groupTotals={near:requests.filter(x=>x.group==='near').length,remote:requests.filter(x=>x.group==='remote').length};
 return methods.map(method=>{
 const cs=[{id:'A',physical:Math.floor(base*.3),service:4},{id:'B',physical:Math.floor(base*.4),service:3},{id:'C',physical:base-Math.floor(base*.3)-Math.floor(base*.4),service:5}].map(c=>({...c,reserved:0,pending:0,end:0}));
 const events=requests.map(q=>({at:q.at,type:'request',q}));let fulfilled=0,unallocated=0,failedVisits=0,noShows=0,used=0,distances=[],waits=[],groupServed={near:0,remote:0};
 // Binary insertion into the sorted event list avoids repeatedly sorting the whole workload.
 function schedule(event){let lo=0,hi=events.length;while(lo<hi){let m=(lo+hi)>>1;if(events[m].at<=event.at)lo=m+1;else hi=m;}events.splice(lo,0,event);}
 while(events.length){const e=events.shift(),q=e.q,t=e.at;if(e.type==='request'){
 const candidates=cs.map((c,i)=>({id:c.id,distance:q.distances[i],wait:Math.max(0,c.end-t)+c.pending*c.service,available:{urea:c.physical-c.reserved}}));
 let options=method==='walkin-nearest'?candidates:[...candidates].filter(c=>c.available.urea>=q.qty);if(method==='adaptive')options=adaptiveRank(options,'urea',q.qty);else options.sort((a,b)=>{let score=x=>.3*Math.max(0,1-x.distance/10)+.4*Math.max(0,1-x.wait/150)+.3*Math.min(x.available.urea/50,1);return (method==='queue'?a.wait-b.wait:method==='stock'?b.available.urea-a.available.urea:method==='smart'?score(b)-score(a):a.distance-b.distance)||a.id.localeCompare(b.id);});
 const pick=options[0];if(!pick){unallocated++;continue;}const c=cs.find(x=>x.id===pick.id),reserved=method!=='walkin-nearest';if(reserved){c.reserved+=q.qty;c.pending++;}const travel=pick.distance/25*60;
 schedule({at:t+travel+(q.noShow?30:0),type:q.noShow?'noshow':'arrival',q,c,reserved,distance:pick.distance});
 }else if(e.type==='noshow'){if(e.reserved){e.c.reserved-=q.qty;e.c.pending--;}noShows++;
 }else{const c=e.c;if(e.reserved){c.reserved-=q.qty;c.pending--;}distances.push(e.distance);if(c.physical-c.reserved<q.qty){failedVisits++;continue;}const start=Math.max(t,c.end);waits.push(start-t);c.end=start+c.service*q.serviceFactor;c.physical-=q.qty;used+=q.qty;fulfilled++;groupServed[q.group]++;}
 }
 const near=groupTotals.near?100*groupServed.near/groupTotals.near:null,remote=groupTotals.remote?100*groupServed.remote/groupTotals.remote:null;
 if(fulfilled+unallocated+failedVisits+noShows!==count||cs.some(c=>c.physical<0||c.reserved!==0)||used+cs.reduce((s,c)=>s+c.physical,0)!==base)throw Error('Simulation conservation violated');
 return {scenario,seed,method,requests:count,fulfilled,unallocated,failedVisits,noShows,avgWait:waits.length?round(mean(waits)):null,p95Wait:waits.length?round(p95(waits)):null,avgTravel:distances.length?round(mean(distances)):null,utilization:round(100*used/base),nearFulfilment:near===null?null:round(near),remoteFulfilment:remote===null?null:round(remote),equityGap:near===null||remote===null?null:round(Math.abs(near-remote))};});
}
