// Shared release timing and public feed. No admin credentials are used for public reads.
export type ReleaseStage = 'teaser'|'countdown'|'revealed'|'released';
export type ReleaseCard = {level_key:string;title:string;description:string;has_cover:boolean;updated_at:string};
export type PublicRelease = {id:string;teaser_at:string;countdown_at:string;reveal_at:string;release_at:string;launch_enabled:boolean;stage:ReleaseStage;early_access?:boolean;card:ReleaseCard|null};
export type ReleaseFeed = {server_now:string;releases:PublicRelease[]};
export type ApiRequest = (path:string,method?:string,body?:unknown,auth?:boolean)=>Promise<any>;
export const releaseKeys=['Desert','Seaworld','Space','Halloween'] as const;
export const fallbackCovers:Record<string,string>={Forest:'Levelcovers/Forest.png',Desert:'desert-background.svg',Seaworld:'Tsunami.webp',Space:'AlienPlanet.webp',Halloween:'Skeleton_Night.webp'};
export function coverFallback(level:string){return new URL(fallbackCovers[level]||'Dark_Universe_And_Nighttime_Tech.webp',/\/admin(?:\/index\.html)?\/?$/.test(location.pathname)?new URL('../',document.baseURI):document.baseURI).href;}
export function validCover(cover:unknown):cover is string{return typeof cover==='string'&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(cover)&&cover.length<=1050000;}
export function formatCountdown(at:string,now=Date.now()){
 const total=Math.max(0,Math.ceil((Date.parse(at)-now)/1000));
 const pad=(v:number)=>String(v).padStart(2,'0');
 return (total>=86400?Math.floor(total/86400)+'D ':'')+pad(Math.floor(total/3600)%24)+':'+pad(Math.floor(total/60)%60)+':'+pad(total%60);
}
const wallFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function toAmsterdamInput(iso:string){
 const p=Object.fromEntries(wallFormat.formatToParts(new Date(iso)).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;
}
export function fromAmsterdamInput(value:string){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Choose a valid date and time for every phase.');
 const wall=Date.parse(value+'Z');
 if(!Number.isFinite(wall))throw Error('Invalid date.');
 // Match the wall time against both DST offsets; ambiguous times choose the earlier occurrence.
 const candidates=[wall-7200000,wall-3600000].filter(ms=>toAmsterdamInput(new Date(ms).toISOString())===value);
 if(!candidates.length)throw Error('This time does not exist in Amsterdam because of daylight saving. Choose another time.');
 return new Date(Math.min(...candidates)).toISOString();
}
export function stageAt(r:Pick<PublicRelease,'teaser_at'|'countdown_at'|'reveal_at'|'release_at'>,now:number):ReleaseStage|'hidden'{
 if(now>=Date.parse(r.release_at))return 'released';
 if(now>=Date.parse(r.reveal_at))return 'revealed';
 if(now>=Date.parse(r.countdown_at))return 'countdown';
 if(now>=Date.parse(r.teaser_at))return 'teaser';
 return 'hidden';
}
let snapshot:PublicRelease[]=[];let timeOffset=0;let pending:Promise<PublicRelease[]>|null=null;let lastFetch=0;
export function canPlayRelease(r:PublicRelease){return !!r.card&&r.launch_enabled&&(r.stage==='released'||r.early_access===true);}
export const releaseNow=()=>Date.now()+timeOffset;
export const currentReleases=()=>snapshot;
export function refreshReleases(request:ApiRequest,force=false):Promise<PublicRelease[]>{
 if(pending)return pending;
 if(!force&&lastFetch&&Date.now()-lastFetch<15000)return Promise.resolve(snapshot);
 pending=(async()=>{
   const before=Date.now();const data:ReleaseFeed=await request('/rest/v1/rpc/rollscape_release_feed','POST',{},true);
   if(!Array.isArray(data?.releases)||!Number.isFinite(Date.parse(data.server_now)))throw Error('Invalid release schedule');
   timeOffset=Date.parse(data.server_now)-(before+Date.now())/2;
   snapshot=data.releases;lastFetch=Date.now();return snapshot;
 })().finally(()=>{pending=null;});return pending;
}
const covers=new Map<string,Promise<string|null>>();
export function releaseCover(request:ApiRequest,r:PublicRelease):Promise<string|null>{
 if(!r.card?.has_cover)return Promise.resolve(null);
 if(r.early_access)return request('/rest/v1/level_release_cards?release_id=eq.'+encodeURIComponent(r.id)+'&select=cover','GET',undefined,true).then((rows:any[])=>validCover(rows[0]?.cover)?rows[0].cover:null).catch(()=>null);
 const key=r.id+':'+r.card.updated_at;
 let load=covers.get(key);
 if(!load){load=request('/rest/v1/level_release_cards?release_id=eq.'+encodeURIComponent(r.id)+'&select=cover','GET',undefined,false).then((rows:any[])=>validCover(rows[0]?.cover)?rows[0].cover:null).catch(()=>{covers.delete(key);return null;});covers.set(key,load);}
 return load;
}

