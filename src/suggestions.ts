const base='https://mtfnthuorwcznhbcsrgg.supabase.co';
const key='sb_publishable_WJDJWk_pZ5uMV3EwFTQriQ_z1N3W2H0';
type User={id:string;app_metadata?:{rollscape_admin?:boolean}};
type Session={access_token:string;refresh_token:string;user:User};
type Suggestion={id:string;author:string;title:string;description:string;status:string;created_at:string};
type Comment={id:string;author:string;body:string;created_at:string};
let session:Session|null=null;
let profile={name:'Player',avatar:''};try{profile=JSON.parse(localStorage.getItem('rollscape-profile')||'null')||profile;}catch{}
async function anonymous(){if(!session)save(await request('/auth/v1/signup','POST',{data:{}},false));}
try{session=JSON.parse(localStorage.getItem('rollscape-community-session')||'null');}catch{}
function save(s:Session|null){session=s;try{localStorage.setItem('rollscape-community-session',JSON.stringify(s));}catch{}}
async function request(path:string,method='GET',body?:unknown,auth=true):Promise<any>{
 const res=await fetch(base+path,{method,headers:{apikey:key,...(auth&&session?{Authorization:'Bearer '+session.access_token}:{}),'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await res.json().catch(()=>null);
 if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||'Request failed');
 return data;
}
async function refresh(){if(session)try{save(await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token},false));}catch{save(null);}}
export function mountSuggestions(page:HTMLElement,initialAdmin=false){
 let filter='all',mine=false;const adminMode=initialAdmin;let selected:string|null=null,generation=0;
 const el=(tag:string,value='',cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e;};
 const button=(label:string,action:()=>void|Promise<void>)=>{const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await action();}catch(e){notice.textContent=String(e instanceof Error?e.message:e);}finally{b.disabled=false;}};return b;};
 const notice=el('p','','community-notice');
 const profilePopup=()=>{const d=document.createElement('dialog');d.className='community-dialog';const name=document.createElement('input');name.value=profile.name;name.maxLength=32;name.placeholder='Username';const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';const preview=document.createElement('img');preview.style.cssText='width:72px;height:72px;border-radius:50%;object-fit:cover';if(profile.avatar)preview.src=profile.avatar;else preview.hidden=true;let avatar=profile.avatar;file.onchange=()=>{const f=file.files?.[0];if(!f)return;if(f.size>2000000){notice.textContent='Choose an image under 2 MB';return;}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;const size=Math.min(img.width,img.height);ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,128,128);avatar=c.toDataURL('image/webp',.8);preview.src=avatar;preview.hidden=false;};img.src=String(reader.result);};reader.readAsDataURL(f);};d.append(el('h2','Edit profile'),preview,el('label','Username'),name,el('label','Profile picture'),file,button('Save',async()=>{profile={name:name.value.trim()||'Player',avatar};localStorage.setItem('rollscape-profile',JSON.stringify(profile));await anonymous();const existing=await request('/rest/v1/community_profiles?id=eq.'+session!.user.id);await request('/rest/v1/community_profiles'+(existing.length?'?id=eq.'+session!.user.id:''),existing.length?'PATCH':'POST',{username:profile.name,avatar:profile.avatar});d.close();await render();}),button('Cancel',()=>d.close()));d.onclose=()=>d.remove();page.append(d);d.showModal();};
 const admin=()=>session?.user.app_metadata?.rollscape_admin===true;
 const form=(fields:{label:string;value?:string;max:number;multiline?:boolean;type?:string}[],submit:string,action:(values:string[])=>Promise<void>)=>{
  const f=document.createElement('form');const inputs=fields.map(field=>{const l=el('label',field.label);const input=field.multiline?document.createElement('textarea'):document.createElement('input');if(input instanceof HTMLInputElement)input.type=field.type||'text';input.required=true;input.maxLength=field.max;input.value=field.value||'';l.append(input);f.append(l);return input;});
  const b=document.createElement('button');b.textContent=submit;b.type='submit';f.append(b);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await action(inputs.map(i=>i.value.trim()));}catch(err){notice.textContent=String(err instanceof Error?err.message:err);}finally{b.disabled=false;}};return f;
 };
 const edit=(s?:Suggestion)=>{const modal=document.createElement('dialog');modal.className='community-dialog';modal.append(el('h2',s?'Edit suggestion':'New suggestion'),form([{label:'Title',value:s?.title,max:100},{label:'Description',value:s?.description,max:3000,multiline:true}],s?'Save changes':'Post suggestion',async ([title,description])=>{const saved=await request('/rest/v1/suggestions'+(s?'?id=eq.'+s.id:''),s?'PATCH':'POST',{title,description});if(!Array.isArray(saved)||!saved.length)throw Error('Suggestion could not be saved');modal.close();await render();notice.textContent=s?'Changes saved successfully.':'Suggestion posted successfully.';}),button('Cancel',()=>modal.close()));modal.addEventListener('close',()=>modal.remove());page.append(modal);modal.showModal();};
 async function render(){
  const g=++generation;page.replaceChildren();notice.textContent='';const heading=el('div','','community-bar');const title=el('h2',adminMode?'Suggestions · Admin':'Suggestions');title.style.flex='1';const pencil=button('✎ Edit profile',profilePopup);pencil.title='Edit profile';pencil.setAttribute('aria-label','Edit profile');heading.append(title,pencil);page.append(heading,notice);
  const bar=el('div','','community-bar');page.append(bar);
  if(session){bar.append(button('New suggestion',()=>edit()),button(mine?'All suggestions':'My suggestions',async()=>{mine=!mine;selected=null;await render();}));}
  else bar.append(button('New suggestion',async()=>{await anonymous();edit();}));
  const filters=document.createElement('select');filters.className='community-filter';filters.setAttribute('aria-label','Filter suggestions');for(const status of ['all','open','accepted','in development']){const o=document.createElement('option');o.value=status;o.textContent=status==='all'?'All statuses':status==='in development'?'In development':status[0].toUpperCase()+status.slice(1);filters.append(o);}filters.value=filter;filters.onchange=()=>{filter=filters.value;selected=null;void render();};bar.append(filters);
  const list=el('div','','community-list');page.append(list);list.textContent='Loading…';
  try{
   const profiles: {id:string;username:string;avatar:string;verified:boolean}[]=await request('/rest/v1/community_profiles?select=*');
   const identity=(id:string)=>{const p=profiles.find(p=>p.id===id);const row=el('div','','community-identity');if(p?.avatar&&/^data:image\/(webp|png|jpeg);base64,/.test(p.avatar)){const img=document.createElement('img');img.src=p.avatar;row.append(img);}else row.append(el('span','●','community-avatar'));row.append(el('strong',p?.username||'Player'));if(p?.verified){const tick=el('span','✓','community-verified');tick.title='Verified developer';row.append(tick,el('small','Developer','community-developer'));}return row;};
   const rows:Suggestion[]=await request('/rest/v1/suggestions?select=*&order=created_at.desc&limit=100'+(filter==='all'?'':'&status=eq.'+encodeURIComponent(filter))+(mine&&session?'&author=eq.'+session.user.id:''));
   if(g!==generation)return;list.replaceChildren();if(!rows.length)list.append(el('p','No suggestions yet.'));
   for(const s of rows){const card=el('article','','community-card');card.dataset.status=s.status;const head=el('div','','community-bar');head.append(el('h3',s.title),el('span',s.status[0].toUpperCase()+s.status.slice(1),'community-status'));card.append(identity(s.author),head,el('p',s.description),el('small',new Date(s.created_at).toLocaleDateString()+(s.author===session?.user.id?' · You':'')));
    const actions=el('div','','community-bar');actions.append(button(selected===s.id?'Hide replies':'View replies',async()=>{selected=selected===s.id?null:s.id;await render();}));
    const more=document.createElement('details');more.className='community-more';more.append(el('summary','⋯'));if(s.author===session?.user.id)more.append(button('Edit',()=>edit(s)));
    if(s.author===session?.user.id||admin())more.append(button('Delete',async()=>{if(confirm('Delete this suggestion and its replies?')){await request('/rest/v1/suggestions?id=eq.'+s.id,'DELETE');await render();}}));
    if(adminMode&&admin()){const select=document.createElement('select');for(const status of ['open','accepted','in development']){const option=document.createElement('option');option.value=option.textContent=status;select.append(option);}select.value=s.status;select.onchange=async()=>{try{await request('/rest/v1/suggestions?id=eq.'+s.id,'PATCH',{status:select.value});await render();}catch(e){notice.textContent=String(e);}};actions.append(select);}
    if(more.children.length>1)actions.append(more);card.append(actions);list.append(card);
    if(selected===s.id){const replies=el('div','','community-replies');card.append(replies);const comments:Comment[]=await request('/rest/v1/suggestion_comments?suggestion_id=eq.'+s.id+'&order=created_at.asc&limit=100');if(g!==generation)return;for(const c of comments){const row=el('div','','community-reply');row.append(identity(c.author),el('p',c.body));if(c.author===session?.user.id||admin())row.append(button('Delete reply',async()=>{if(confirm('Delete reply?')){await request('/rest/v1/suggestion_comments?id=eq.'+c.id,'DELETE');await render();}}));replies.append(row);}if(session)replies.append(form([{label:'Reply',max:1000,multiline:true}],'Post reply',async([body])=>{await request('/rest/v1/suggestion_comments','POST',{suggestion_id:s.id,body});await render();}));}
   }
  }catch(e){if(g===generation)list.textContent=String(e instanceof Error?e.message:e);}
 }
 return async()=>{await refresh();try{await anonymous();if(session){const rows=await request('/rest/v1/community_profiles?id=eq.'+session.user.id);if(rows.length){profile={name:rows[0].username,avatar:rows[0].avatar};}else await request('/rest/v1/community_profiles','POST',{username:profile.name,avatar:profile.avatar});}}catch{}await render();};
}

export async function verifyAdmin(){await refresh();if(!session)return false;try{const user=await request('/auth/v1/user');return user.app_metadata?.rollscape_admin===true;}catch{return false;}}
async function showAdmin(page:HTMLElement){
 const nav=document.createElement('nav');nav.style.cssText='display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px';
 for(const [label,tool] of [['Model Browser','models'],['Effects Browser','effects']]){const a=document.createElement('a');a.textContent=label;a.href='../?adminTool='+tool;a.style.cssText='padding:12px;background:#263f4c;color:white;border-radius:8px';nav.append(a);}
 const content=document.createElement('section');page.replaceChildren(nav,content);await mountSuggestions(content,true)();
}
export async function mountAdmin(page:HTMLElement){
 await refresh();
 if(session?.user.app_metadata?.rollscape_admin===true){await showAdmin(page);return;}
 const form=document.createElement('form');const h=document.createElement('h2');h.textContent='RollScape Admin';
 const password=document.createElement('input');password.type='password';password.required=true;password.placeholder='Admin password';password.autocomplete='current-password';
 const b=document.createElement('button');b.textContent='Sign in';const msg=document.createElement('p');form.append(password,b,msg);page.replaceChildren(h,form);
 form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{const result=await request('/auth/v1/token?grant_type=password','POST',{email:'admin@rollscape.invalid',password:password.value},false);if(result.user?.app_metadata?.rollscape_admin!==true)throw Error('Access denied');save(result);password.value='';await mountSuggestions(page,true)();}catch{msg.textContent='Access denied';}finally{b.disabled=false;}};
}

export function mountWeeklyRating(level:string){
 const root=document.createElement('section');root.className='weekly-rating';
 const title=document.createElement('strong');title.textContent='RATE THIS LEVEL';
 const buttons=document.createElement('div');buttons.className='weekly-rating-buttons';
 const count=document.createElement('small');count.setAttribute('aria-live','polite');count.textContent='Loading votes…';
 const week=()=>{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const get=(k:string)=>Number(parts.find(p=>p.type===k)?.value);const d=new Date(Date.UTC(get('year'),get('month')-1,get('day'),get('hour')-12));d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);};
 let currentWeek=week(),busy=false;
 const query=()=>'?level_key=eq.'+encodeURIComponent(level)+'&week_start=eq.'+currentWeek;
 const choices=['fire','poop'] as const;
 const controls=choices.map((vote,i)=>{const b=document.createElement('button');b.type='button';b.textContent=i?'💩':'🔥';b.setAttribute('aria-label',i?'Dislike level':'Like level');b.onclick=async()=>{if(busy)return;busy=true;controls.forEach(c=>c.disabled=true);try{await refresh();await anonymous();currentWeek=week();const own=await request('/rest/v1/weekly_ratings'+query()+'&voter=eq.'+session!.user.id);if(own.length&&own[0].vote===vote){await request('/rest/v1/weekly_ratings'+query()+'&voter=eq.'+session!.user.id,'DELETE');}else{await request('/rest/v1/weekly_ratings'+(own.length?query()+'&voter=eq.'+session!.user.id:''),own.length?'PATCH':'POST',own.length?{vote}:{level_key:level,vote});}await load();}catch(e){count.textContent=e instanceof Error?e.message:'Could not vote';}finally{busy=false;controls.forEach(c=>c.disabled=false);}};buttons.append(b);return b;});
 async function load(){try{const rows:{vote:string;voter:string}[]=await request('/rest/v1/weekly_ratings'+query()+'&select=vote,voter');controls.forEach((b,i)=>{b.textContent=(i?'💩':'🔥')+' '+rows.filter(r=>r.vote===choices[i]).length;b.setAttribute('aria-pressed',String(rows.some(r=>r.voter===session?.user.id&&r.vote===choices[i])));});count.textContent=rows.length+' '+(rows.length===1?'player':'players')+' voted';}catch{count.textContent='Votes unavailable';}}
 root.append(title,buttons,count);void load();const timer=window.setInterval(()=>{if(!root.isConnected){clearInterval(timer);return;}if(currentWeek!==week())currentWeek=week();if(!busy)void load();},30000);return root;
}
