import {mkdir,writeFile} from 'node:fs/promises';
import {runExperiment} from '../server/experiments.mjs';
import {toCsv} from '../client/src/offline.js';
const scenarios=['normal','peak','shortage','disruption'],seeds=[42,43,44,45,46],counts=[200,1000];
const rows=[];for(const count of counts)for(const scenario of scenarios)for(const seed of seeds)rows.push(...runExperiment(count,seed,scenario));
const metrics=['fulfilled','unallocated','failedVisits','noShows','avgWait','p95Wait','avgTravel','utilization','equityGap'];
const mean=xs=>xs.length?+(xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(3):null;
const summary=[];for(const count of counts)for(const scenario of scenarios)for(const method of [...new Set(rows.map(r=>r.method))]){let group=rows.filter(r=>r.requests===count&&r.scenario===scenario&&r.method===method);summary.push({requests:count,scenario,method,runs:group.length,...Object.fromEntries(metrics.map(k=>[k,mean(group.map(r=>r[k]).filter(v=>v!==null))]))});}
await mkdir('research',{recursive:true});await writeFile('research/v4-runs.csv',toCsv(rows));await writeFile('research/v4-summary.csv',toCsv(summary));console.log(`${rows.length} policy runs; ${summary.length} scenario-size-policy summaries. Synthetic results only.`);
