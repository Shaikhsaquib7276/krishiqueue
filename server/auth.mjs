import {randomBytes,scryptSync,timingSafeEqual,createHash,randomUUID} from 'node:crypto';
import {fail} from './domain.mjs';
const hash=t=>createHash('sha256').update(t).digest('hex');
export const safeUser=({passwordHash,...u})=>u;
export function passwordHash(p){if(typeof p!=='string'||p.length<10||p.length>128)fail('Use a password of 10–128 characters.');const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex');}
export function verify(p,h){if(typeof p!=='string'||p.length>128||!h)return false;if(typeof h!=='string')return false;const [salt,key]=h.split(':');if(!/^[a-f0-9]{32}$/.test(salt||'')||! /^[a-f0-9]{128}$/.test(key||''))return false;return timingSafeEqual(Buffer.from(key,'hex'),scryptSync(p,salt,64));}
export function phone(value){const p=String(value??'').replace(/[ +()-]/g,'').replace(/^91(?=\d{10}$)/,'');if(!/^[6-9]\d{9}$/.test(p))fail('Enter a valid 10-digit Indian mobile number.');return p;}
export function register(s,input,role='farmer'){s.users??=[];const mobile=phone(input.mobile);if(s.users.some(u=>u.mobile===mobile))fail('Account already exists.',409);const name=String(input.name??'').trim(),village=String(input.village??'').trim();if(name.length<2||name.length>80||village.length>100)fail('Enter a valid name and village.');const u={id:randomUUID(),name,mobile,village,role,passwordHash:passwordHash(input.password),enabled:true,...(role==='retailer'?{centreId:input.centreId}: {})};s.users.push(u);return safeUser(u);}
export function issue(s,u,now=Date.now()){s.sessions??=[];s.sessions=s.sessions.filter(x=>x.until>now);const id=randomBytes(32).toString('hex');s.sessions.push({hash:hash(id),userId:u.id,until:now+8*3600000});return id;}
export function sessionUser(s,id,now=Date.now()){if(!id)return null;const session=s.sessions?.find(x=>x.hash===hash(id)&&x.until>now);const u=s.users?.find(x=>x.id===session?.userId&&x.enabled);return u?safeUser(u):null;}
export function revoke(s,id){if(id)s.sessions=(s.sessions||[]).filter(x=>x.hash!==hash(id));}
export function authenticate(s,input){const mobile=phone(input.mobile);const u=s.users?.find(x=>x.mobile===mobile&&x.enabled);if(!u||!verify(input.password,u.passwordHash))fail('Invalid mobile number or password.',401);return safeUser(u);}
