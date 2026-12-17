import type {ApiRequest} from './releases';
type Release={id:string;release_at:string;published:boolean;launch_enabled:boolean;level_release_cards:{title:string}|null};
type Player={id:string;username:string};
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
export async function mountEarlyAccess(page:HTMLElement,request:ApiRequest,verify:()=>Promise<boolean>){
 if(!await verify())throw Error('Admin access required.');
 const root=el('section');root.className='rp-root';
 const title=el('h1','Early Access');const intro=el('p','Unlock upcoming levels for individual players. Access lasts until you revoke it or the level releases normally.');
 const search=el('input');search.type='search';search.placeholder='Search username or player ID';search.setAttribute('aria-label','Search players');
 const player=el('select');player.setAttribute('aria-label','Select player');
 const notice=el('p','Loading players and releases…');notice.setAttribute('role','status');
 const choices=el('div');choices.className='rp-list';
 const actions=el('div');actions.className='rp-row-actions';
 const save=el('button','Save access');save.className='rp-primary';const revoke=el('button','Revoke all');revoke.className='rp-danger';
 save.disabled=revoke.disabled=true;actions.append(save,revoke);
 root.append(title,intro,search,player,notice,choices,actions);page.replaceChildren(root);
 const [players,releases]:[Player[],Release[]]=await Promise.all([
 request('/rest/v1/community_profiles?select=id,username&order=username.asc&limit=1000'),
 request('/rest/v1/level_release_schedule?select=id,release_at,published,launch_enabled,level_release_cards(title)&order=release_at.asc')]);
 const upcoming=releases.filter(r=>r.published&&r.launch_enabled&&Date.parse(r.release_at)>Date.now());
 let seq=0,loadedId='',busy=false;const checks=new Map<string,HTMLInputElement>();
 function drawPlayers(){const prev=player.value;player.replaceChildren(new Option('Choose a player',''));for(const p of players.filter(p=>(p.username+' '+p.id).toLowerCase().includes(search.value.trim().toLowerCase())))player.add(new Option(p.username+' · '+p.id.slice(0,8),p.id));if(Array.from(player.options).some(o=>o.value===prev))player.value=prev;else void load();}
 async function load(message=''){const token=++seq,id=player.value;loadedId='';save.disabled=revoke.disabled=true;choices.replaceChildren();checks.clear();if(!id){notice.textContent=players.length?'Select a player.':'No player profiles found.';return;}notice.textContent='Loading access…';
 try{const grants:{release_id:string}[]=await request('/rest/v1/level_early_access?select=release_id&player_id=eq.'+encodeURIComponent(id));if(token!==seq)return;
 const active=new Set(grants.map(g=>g.release_id));for(const r of upcoming){const label=el('label');label.className='rp-check';const c=el('input');c.type='checkbox';c.checked=active.has(r.id);checks.set(r.id,c);const card=Array.isArray(r.level_release_cards)?r.level_release_cards[0]:r.level_release_cards;label.append(c,el('span',(card?.title||'Untitled level')+' · '+new Date(r.release_at).toLocaleString('en-GB',{timeZone:'Europe/Amsterdam'})));choices.append(label);}
 loadedId=id;save.disabled=!upcoming.length;revoke.disabled=!grants.length;notice.textContent=message||(upcoming.length?'Select the levels this player may play early.':'No published, enabled upcoming releases.');
 }catch(e){if(token===seq)notice.textContent=e instanceof Error?e.message:String(e);}}
 async function persist(clear=false){if(busy||!loadedId||loadedId!==player.value)return;const id=loadedId;if(clear&&!confirm('Revoke all early access for this player?'))return;
 busy=true;player.disabled=search.disabled=save.disabled=revoke.disabled=true;for(const c of checks.values())c.disabled=true;
 try{if(!await verify())throw Error('Admin access required.');await request('/rest/v1/rpc/rollscape_set_early_access','POST',{p_player:id,p_releases:clear?[]:[...checks].filter(([,c])=>c.checked).map(([key])=>key)});await load(clear?'Early access revoked.':'Early access saved.');}
 catch(e){notice.textContent=e instanceof Error?e.message:String(e);save.disabled=false;revoke.disabled=false;for(const c of checks.values())c.disabled=false;}finally{busy=false;player.disabled=search.disabled=false;}}
 search.oninput=drawPlayers;player.onchange=()=>void load();save.onclick=()=>void persist();revoke.onclick=()=>void persist(true);drawPlayers();await load();
}
