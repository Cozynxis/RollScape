import type {ApiRequest} from './releases';
import './earlyAccess.css';
type Release={id:string;release_at:string;published:boolean;launch_enabled:boolean;level_release_cards:{title:string}|null};
type Player={id:string;username:string};
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;};
export async function mountEarlyAccess(page:HTMLElement,request:ApiRequest,verify:()=>Promise<boolean>){
 if(!await verify())throw Error('Admin access required.');
 const root=el('section','','ea-root');
 const header=el('header','','ea-header');header.append(el('h1','Early Access'),el('p','Manage private access to upcoming levels.'));
 const layout=el('div','','ea-layout');
 const left=el('section','','ea-panel ea-players');const leftHead=el('div','','ea-panel-head');leftHead.append(el('h2','Players'),el('span','Select a player','ea-muted'));
 const search=el('input');search.type='search';search.placeholder='Search players…';search.setAttribute('aria-label','Search username or player ID');
 const list=el('div','','ea-player-list');list.setAttribute('aria-label','Players');left.append(leftHead,search,list);
 const right=el('section','','ea-panel ea-access');
 const rightHead=el('div','','ea-panel-head');const title=el('h2','Level access');const subtitle=el('span','Select a player to manage access.','ea-muted');rightHead.append(title,subtitle);
 const choices=el('div','','ea-levels');const notice=el('p','Loading players and releases…','ea-notice');notice.setAttribute('role','status');
 const footer=el('footer','','ea-footer');const actions=el('div','','ea-actions');
 const save=el('button','Save changes','ea-save');const revoke=el('button','Revoke all','ea-revoke');
 save.type=revoke.type='button';save.disabled=revoke.disabled=true;actions.append(revoke,save);footer.append(notice,actions);
 right.append(rightHead,choices,footer);layout.append(left,right);root.append(header,layout);page.replaceChildren(root);
 const [players,releases]:[Player[],Release[]]=await Promise.all([
 request('/rest/v1/community_profiles?select=id,username&order=username.asc&limit=1000'),
 request('/rest/v1/level_release_schedule?select=id,release_at,published,launch_enabled,level_release_cards(title)&order=release_at.asc')]);
 let seq=0,selectedId='',loadedId='',busy=false,active=new Set<string>();const checks=new Map<string,HTMLInputElement>();
 const upcoming=()=>releases.filter(r=>r.published&&r.launch_enabled&&Date.parse(r.release_at)>Date.now());
 const changed=()=>[...checks].some(([key,c])=>c.checked!==active.has(key));
 function sync(){
  const ready=!!loadedId&&loadedId===selectedId&&!busy;
  save.disabled=!ready||!changed();revoke.disabled=!ready||!active.size;
  if(ready){const n=[...checks.values()].filter(c=>c.checked).length;subtitle.textContent=n+' of '+checks.size+' upcoming levels selected';}
  for(const [key,c] of checks){c.disabled=busy;const row=c.closest<HTMLElement>('.ea-level');if(row){row.classList.toggle('ea-on',c.checked);const state=row.querySelector('.ea-state');if(state)state.textContent=c.checked?'Enabled':'Locked';}}
 }
 function drawPlayers(){
  const q=search.value.trim().toLowerCase();list.replaceChildren();
  const matches=players.filter(p=>(p.username+' '+p.id).toLowerCase().includes(q));
  for(const p of matches){
   const b=el('button','','ea-player');b.type='button';b.disabled=busy;b.classList.toggle('ea-selected',p.id===selectedId);b.setAttribute('aria-pressed',String(p.id===selectedId));
   const initial=el('span',(p.username||'P').slice(0,2).toUpperCase(),'ea-avatar');
   const identity=el('span','','ea-identity');identity.append(el('strong',p.username||'Player'),el('small',p.id.slice(0,8)));
   b.append(initial,identity,el('span',p.id===selectedId?'✓':'›','ea-player-mark'));
   b.onclick=()=>{if(busy||selectedId===p.id)return;if(changed()&&!confirm('Discard unsaved access changes?'))return;selectedId=p.id;drawPlayers();void load();};list.append(b);
  }
  if(!matches.length)list.append(el('p',q?'No matching players.':'No players found.','ea-empty'));
 }
 async function load(message=''){
  const token=++seq,id=selectedId;loadedId='';active=new Set();save.disabled=revoke.disabled=true;choices.replaceChildren();checks.clear();
  const selected=players.find(p=>p.id===id);title.textContent=selected?selected.username:'Level access';subtitle.textContent=selected?'Loading access…':'Select a player to manage access.';
  if(!id){choices.append(el('p','Choose a player on the left.','ea-empty'));notice.textContent='';return;}
  notice.textContent='Loading…';
  try{
   const grants:{release_id:string}[]=await request('/rest/v1/level_early_access?select=release_id&player_id=eq.'+encodeURIComponent(id));if(token!==seq)return;
   active=new Set(grants.map(g=>g.release_id));
   for(const r of upcoming()){
    const label=el('label','','ea-level');const input=el('input');input.type='checkbox';input.checked=active.has(r.id);checks.set(r.id,input);
    const card=Array.isArray(r.level_release_cards)?r.level_release_cards[0]:r.level_release_cards;
    const details=el('span','','ea-level-info');details.append(el('strong',card?.title||'Untitled level'),el('small','Releases '+new Date(r.release_at).toLocaleString('en-GB',{timeZone:'Europe/Amsterdam',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})));
    const state=el('span','','ea-state');const toggle=el('span','','ea-switch');toggle.append(input,el('span','','ea-slider'));label.append(details,state,toggle);choices.append(label);input.onchange=()=>{notice.textContent=changed()?'Unsaved changes':'';sync();};
   }
   if(!checks.size)choices.append(el('p','No upcoming releases available.','ea-empty'));
   loadedId=id;notice.textContent=message;sync();
  }catch(e){if(token===seq){notice.textContent=e instanceof Error?e.message:String(e);subtitle.textContent='Unable to load access';}}
 }
 async function persist(clear=false){
  if(busy||!loadedId||loadedId!==selectedId)return;const id=loadedId;if(clear&&!confirm('Revoke all early access for this player?'))return;
  busy=true;search.disabled=true;drawPlayers();sync();notice.textContent='Saving…';
  try{if(!await verify())throw Error('Admin access required.');await request('/rest/v1/rpc/rollscape_set_early_access','POST',{p_player:id,p_releases:clear?[]:[...checks].filter(([,c])=>c.checked).map(([key])=>key)});await load(clear?'Early access revoked.':'Changes saved.');}
  catch(e){notice.textContent=e instanceof Error?e.message:String(e);}
  finally{busy=false;search.disabled=false;drawPlayers();sync();}
 }
 search.oninput=drawPlayers;save.onclick=()=>void persist();revoke.onclick=()=>void persist(true);drawPlayers();await load();
}
