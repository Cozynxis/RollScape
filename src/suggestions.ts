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
function hasPanelPermission(permission:string) {
  const meta=session?.user.app_metadata as Record<string,any>|undefined;
  return meta?.rollscape_admin===true || (meta?.panel_access===true && meta?.rollscape_permissions?.[permission]===true);
}
export function mountSuggestions(page:HTMLElement,initialAdmin=false){
 let filter='all',mine=false;const adminMode=initialAdmin;let selected:string|null=null,generation=0;
 const el=(tag:string,value='',cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e;};
 const button=(label:string,action:()=>void|Promise<void>)=>{const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await action();}catch(e){notice.textContent=String(e instanceof Error?e.message:e);}finally{b.disabled=false;}};return b;};
 const notice=el('p','','community-notice');
 const profilePopup=()=>{const d=document.createElement('dialog');d.className='community-dialog';const name=document.createElement('input');name.value=profile.name;name.maxLength=32;name.placeholder='Username';const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';const preview=document.createElement('img');preview.style.cssText='width:72px;height:72px;border-radius:50%;object-fit:cover';if(profile.avatar)preview.src=profile.avatar;else preview.hidden=true;let avatar=profile.avatar;file.onchange=()=>{const f=file.files?.[0];if(!f)return;if(f.size>2000000){notice.textContent='Choose an image under 2 MB';return;}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;const size=Math.min(img.width,img.height);ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,128,128);avatar=c.toDataURL('image/webp',.8);preview.src=avatar;preview.hidden=false;};img.src=String(reader.result);};reader.readAsDataURL(f);};d.append(el('h2','Edit profile'),preview,el('label','Username'),name,el('label','Profile picture'),file,button('Save',async()=>{profile={name:name.value.trim()||'Player',avatar};localStorage.setItem('rollscape-profile',JSON.stringify(profile));await anonymous();const existing=await request('/rest/v1/community_profiles?id=eq.'+session!.user.id);await request('/rest/v1/community_profiles'+(existing.length?'?id=eq.'+session!.user.id:''),existing.length?'PATCH':'POST',{username:profile.name,avatar:profile.avatar});d.close();await render();}),button('Cancel',()=>d.close()));d.onclose=()=>d.remove();page.append(d);d.showModal();};
 const admin=()=>hasPanelPermission('suggestions');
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
const panelKeys = ["can_login","model_browser","effect_browser","model_engine","animator","stats","suggestions","update_manager"] as const;
type PanelPermission = typeof panelKeys[number];
type PanelRequest = {user_id:string;username:string;email:string;status:string;permissions:Record<string,boolean>;created_at:string};

function hasPanelPermission(permission:string) {
  const meta = session?.user.app_metadata as Record<string,any> | undefined;
  return meta?.rollscape_admin === true || (meta?.panel_access === true && meta?.rollscape_permissions?.[permission] === true);
}

async function panelAccessRequest(action:string, values:Record<string,unknown> = {}) {
  const response = await fetch(base + "/functions/v1/rollscape-panel-access", {
    method:"POST",
    headers:{apikey:key,"Content-Type":"application/json",...(session?.access_token ? {Authorization:"Bearer " + session.access_token} : {})},
    body:JSON.stringify({action,...values})
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw Error(result?.error || "Panel Access request failed");
  return result;
}

async function showPanelPermissions(page:HTMLElement) {
  page.replaceChildren();
  const heading=document.createElement("h1"); heading.textContent="Panel Access";
  const intro=document.createElement("p"); intro.textContent="Review accounts, assign permissions and approve access.";
  const list=document.createElement("div"); list.className="panel-access-list";
  const refreshButton=document.createElement("button"); refreshButton.textContent="Refresh";
  page.append(heading,intro,refreshButton,list);

  const load=async()=>{
    refreshButton.disabled=true; list.textContent="Loading…";
    try {
      const result=await panelAccessRequest("list_requests");
      list.replaceChildren();
      for (const item of result.requests as PanelRequest[]) {
        const card=document.createElement("article"); card.className="panel-access-card";
        const name=document.createElement("strong"); name.textContent=item.username;
        const email=document.createElement("p"); email.textContent=item.email;
        const status=document.createElement("small"); status.textContent=item.status.toUpperCase();
        const edit=document.createElement("button"); edit.textContent="Manage permissions";
        edit.onclick=()=>openEditor(item,load);
        card.append(name,email,status,edit); list.append(card);
      }
      if (!list.children.length) list.textContent="No access requests yet.";
    } catch(error) { list.textContent=String(error); }
    finally { refreshButton.disabled=false; }
  };
  refreshButton.onclick=()=>void load();
  await load();
}

function openEditor(item:PanelRequest, reload:()=>Promise<void>) {
  const dialog=document.createElement("dialog"); dialog.className="community-dialog panel-permission-dialog";
  const title=document.createElement("h2"); title.textContent=item.username;
  const email=document.createElement("p"); email.textContent=item.email;
  const list=document.createElement("div"); list.className="panel-permission-list";
  const names:[PanelPermission,string][]=[
    ["can_login","Can login"],["model_browser","Can use model browser"],
    ["effect_browser","Can use effect browser"],["model_engine","Can use model engine"],
    ["animator","Can use animator"],["stats","Can see stats"],
    ["suggestions","Can manage suggestions"],["update_manager","Can use update manager"]
  ];
  const checks=new Map<string,HTMLInputElement>();
  for (const [keyName,label] of names) {
    const row=document.createElement("label"); row.className="panel-permission-row";
    const text=document.createElement("span"); text.textContent=label;
    const input=document.createElement("input"); input.type="checkbox";
    input.checked=item.permissions?.[keyName]===true || (keyName==="can_login" && item.status==="pending");
    checks.set(keyName,input); row.append(text,input); list.append(row);
  }
  const message=document.createElement("p");
  const actions=document.createElement("div"); actions.className="panel-permission-actions";
  const saveButton=document.createElement("button");
  saveButton.textContent=item.status==="pending"?"Approve & save":"Save permissions";
  saveButton.onclick=async()=>{
    saveButton.disabled=true;
    try {
      const values=Object.fromEntries([...checks].map(([keyName,input])=>[keyName,input.checked]));
      await panelAccessRequest(item.status==="pending"?"approve":"update_permissions",{user_id:item.user_id,permissions:values});
      dialog.close(); await reload();
    } catch(error) { message.textContent=String(error); }
    finally { saveButton.disabled=false; }
  };
  const cancel=document.createElement("button"); cancel.textContent="Cancel"; cancel.onclick=()=>dialog.close();
  actions.append(cancel,saveButton);
  if(item.status==="pending"){
    const reject=document.createElement("button"); reject.textContent="Reject";
    reject.onclick=async()=>{try{await panelAccessRequest("reject",{user_id:item.user_id});dialog.close();await reload();}catch(error){message.textContent=String(error);}};
    actions.prepend(reject);
  }
  dialog.append(title,email,list,message,actions);
  dialog.onclose=()=>dialog.remove(); document.body.append(dialog); dialog.showModal();
}

function mountPanelSignup(page:HTMLElement) {
  const card=document.createElement("section"); card.className="panel-auth-card";
  const title=document.createElement("h1"); title.textContent="Request Panel Access";
  const description=document.createElement("p"); description.textContent="Create an account request. An admin must approve it before you can sign in.";
  const form=document.createElement("form"); form.className="panel-auth-form";
  const makeField=(label:string,type:string,min=1,max=120)=>{
    const wrap=document.createElement("label"); wrap.textContent=label;
    const input=document.createElement("input"); input.type=type; input.required=true; input.minLength=min; input.maxLength=max;
    wrap.append(input); form.append(wrap); return input;
  };
  const username=makeField("Username","text",2,32);
  const email=makeField("Email address","email");
  const password=makeField("Password","password",8,72);
  const submit=document.createElement("button"); submit.type="submit"; submit.textContent="Send request";
  const message=document.createElement("p"); form.append(submit,message);
  form.onsubmit=async event=>{
    event.preventDefault(); submit.disabled=true; message.textContent="Sending…";
    try {
      await panelAccessRequest("signup",{username:username.value.trim(),email:email.value.trim(),password:password.value});
      form.replaceChildren(); message.textContent="Request sent. Wait for an admin to approve your access.";
    } catch(error) { message.textContent=String(error); }
    finally { submit.disabled=false; }
  };
  const login=document.createElement("a"); login.href="/admin/"; login.textContent="Already have an account? Sign in";
  card.append(title,description,form,login); page.replaceChildren(card);
}

async function showAdmin(page:HTMLElement) {
  const isAdmin=session?.user.app_metadata?.rollscape_admin===true;
  page.classList.add("admin-shell");
  const nav=document.createElement("nav"); nav.className="admin-sidebar";
  const brand=document.createElement("h2"); brand.textContent="ROLLSCAPE";
  const sub=document.createElement("small"); sub.textContent=isAdmin?"Administration":"Panel Access";
  nav.append(brand,sub);
  const content=document.createElement("section"); content.className="admin-workspace";
  page.replaceChildren(nav,content);
  const addTab=(label:string,action:()=>Promise<void>)=>{
    const button=document.createElement("button"); button.textContent=label;
    button.onclick=()=>{nav.querySelectorAll("button[data-panel-tab]").forEach(el=>el.classList.toggle("active",el===button));content.replaceChildren();void action().catch(error=>content.textContent=String(error));};
    button.dataset.panelTab="true"; nav.append(button); return button;
  };
  let first:HTMLButtonElement|null=null;
  if(isAdmin) first=addTab("Panel Access",()=>showPanelPermissions(content));
  if(hasPanelPermission("suggestions")) first ||= addTab("Suggestions",async()=>{await mountSuggestions(content,true)();});
  if(hasPanelPermission("stats")) first ||= addTab("Stats",()=>mountStats(content));
  if(hasPanelPermission("update_manager")) first ||= addTab("Update Manager",()=>manageUpdates(content));
  if(hasPanelPermission("model_browser")) {const link=document.createElement("a");link.textContent="Model Browser";link.href="../?adminTool=models";nav.append(link);}
  if(hasPanelPermission("effect_browser")) {const link=document.createElement("a");link.textContent="Effects Browser";link.href="../?adminTool=effects";nav.append(link);}
  const spacer=document.createElement("div");spacer.style.flex="1";nav.append(spacer);
  const account=document.createElement("div");account.className="admin-account";
  const trigger=document.createElement("button");trigger.className="admin-account-trigger";
  const avatar=document.createElement("span");avatar.className="admin-account-avatar";avatar.textContent=(profile.name||"R").slice(0,1).toUpperCase();
  const copy=document.createElement("span");copy.className="admin-account-copy";
  const name=document.createElement("strong");name.textContent=isAdmin?(profile.name||"Admin"):(session?.user.user_metadata?.display_name||"Panel user");
  const role=document.createElement("small");role.textContent=isAdmin?"Admin":"Panel Access";copy.append(name,role);
  const arrow=document.createElement("span");arrow.textContent="⌃";trigger.append(avatar,copy,arrow);
  const menu=document.createElement("div");menu.className="admin-account-menu";menu.hidden=true;
  const permissions=document.createElement("button");permissions.textContent=isAdmin?"Manage permissions":"My permissions";
  permissions.onclick=()=>{
    menu.hidden=true;content.replaceChildren();
    const heading=document.createElement("h1");heading.textContent=isAdmin?"Panel Access":"My permissions";content.append(heading);
    if(isAdmin) void showPanelPermissions(content);
    else {
      const list=document.createElement("div");list.className="panel-permission-list";
      for(const [keyName,label] of [["can_login","Can login"],["model_browser","Can use model browser"],["effect_browser","Can use effect browser"],["model_engine","Can use model engine"],["animator","Can use animator"],["stats","Can see stats"],["suggestions","Can manage suggestions"],["update_manager","Can use update manager"]] as [string,string][]) {
        const row=document.createElement("div");row.className="panel-permission-row";
        const text=document.createElement("span");text.textContent=label;
        const value=document.createElement("strong");value.textContent=hasPanelPermission(keyName)?"✓ Enabled":"— Disabled";
        row.append(text,value);list.append(row);
      }
      content.append(list);
    }
  };
  const logout=document.createElement("button");logout.textContent="Sign out";logout.onclick=()=>{save(null);location.assign("/admin/");};
  menu.append(permissions,logout);trigger.onclick=()=>{menu.hidden=!menu.hidden;arrow.textContent=menu.hidden?"⌃":"⌄";};
  account.append(trigger,menu);nav.append(account);
  const back=document.createElement("a");back.textContent="← Back to game";back.href="../";nav.insertBefore(back,spacer);
  if(first) first.click(); else content.textContent="No panel permissions have been assigned to this account.";
}

export async function verifyPanelPermission(permission:string) {
  await refresh();
  return hasPanelPermission(permission);
}

export async function verifyAdmin() {
  await refresh();
  if(!session)return false;
  try {const user=await request("/auth/v1/user");return user.app_metadata?.rollscape_admin===true;} catch {return false;}
}

export async function mountAdmin(page:HTMLElement) {
  await refresh();
  if(location.pathname.endsWith("/admin/signup") || location.pathname.endsWith("/admin/signup/")) {mountPanelSignup(page);return;}
  const meta=session?.user.app_metadata;
  if(meta?.rollscape_admin===true || (meta?.panel_access===true && meta?.rollscape_permissions?.can_login===true)) {await showAdmin(page);return;}
  const card=document.createElement("section");card.className="panel-auth-card";
  const title=document.createElement("h1");title.textContent="Admin Panel";
  const form=document.createElement("form");form.className="panel-auth-form";
  const emailLabel=document.createElement("label");emailLabel.textContent="Email address";
  const email=document.createElement("input");email.type="email";email.required=true;email.autocomplete="username";email.value="admin@rollscape.invalid";emailLabel.append(email);
  const passwordLabel=document.createElement("label");passwordLabel.textContent="Password";
  const password=document.createElement("input");password.type="password";password.required=true;password.autocomplete="current-password";passwordLabel.append(password);
  const submit=document.createElement("button");submit.type="submit";submit.textContent="Sign in";
  const message=document.createElement("p");form.append(emailLabel,passwordLabel,submit,message);
  form.onsubmit=async event=>{
    event.preventDefault();submit.disabled=true;
    try {
      const result=await request("/auth/v1/token?grant_type=password","POST",{email:email.value.trim(),password:password.value},false);
      save(result);const data=result.user?.app_metadata;
      if(data?.rollscape_admin===true || (data?.panel_access===true && data?.rollscape_permissions?.can_login===true)) await showAdmin(page);
      else {save(null);message.textContent="Your account is waiting for admin approval or login access is disabled.";}
    } catch {message.textContent="Sign in failed. Check your email and password.";}
    finally {submit.disabled=false;}
  };
  const signup=document.createElement("a");signup.href="/admin/signup/";signup.textContent="Request Panel Access";
  card.append(title,form,signup);page.replaceChildren(card);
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

let rankAuth:Promise<void>|null=null;
async function rankingAuth(){if(!rankAuth)rankAuth=(async()=>{await refresh();await anonymous();})().finally(()=>{rankAuth=null;});await rankAuth;}
export async function recordPerfectRun(level:string){try{await rankingAuth();await request('/rest/v1/perfect_runs','POST',{id:crypto.randomUUID(),level});}catch(e){console.warn('Perfect run not saved',e);}}
export async function perfectCount(level:string){await rankingAuth();const res=await fetch(base+'/rest/v1/perfect_runs?select=id&level=eq.'+encodeURIComponent(level),{headers:{apikey:key,Authorization:'Bearer '+session!.access_token,Prefer:'count=exact',Range:'0-0'}});if(!res.ok)throw Error('Count unavailable');return Number(res.headers.get('content-range')?.split('/')[1]||0);}
const analyticsSessionId=crypto.randomUUID();
export async function trackGameOpen(){
 try{await rankingAuth();if(session?.user.app_metadata?.rollscape_admin===true)return;await request('/rest/v1/game_analytics','POST',{event_type:'game_open',session_id:analyticsSessionId});}
 catch(e){console.warn('Game open analytics unavailable',e);}
}
export async function trackLevelStart(level:string,runId:string){
 try{await rankingAuth();if(session?.user.app_metadata?.rollscape_admin===true)return;await request('/rest/v1/game_analytics','POST',{event_type:'level_start',session_id:analyticsSessionId,run_id:runId,level});}
 catch(e){console.warn('Level start analytics unavailable',e);}
}
export async function trackLevelEnd(level:string,runId:string,durationMs:number,outcome:'completed'|'failed',progressPercent:number){
 try{await rankingAuth();if(session?.user.app_metadata?.rollscape_admin===true)return;await request('/rest/v1/game_analytics','POST',{event_type:'level_end',session_id:analyticsSessionId,run_id:runId,level,outcome,duration_ms:durationMs,progress_percent:progressPercent});}
 catch(e){console.warn('Level result analytics unavailable',e);}
}
type AdminStats={totals:{opens:number;unique_sessions:number;runs_started:number;runs_completed:number;runs_failed:number;average_play_seconds:number|null;average_completion_seconds:number|null};levels:{level:string;starts:number;completed:number;failed:number;completion_rate:number;average_play_seconds:number|null;average_completion_seconds:number|null;average_progress:number|null}[];updated_at:string};
async function mountStats(page:HTMLElement){
 await refresh();
 if(!hasPanelPermission('stats'))throw Error('Stats permission required');
 const header=document.createElement('div');header.className='admin-stats-header';
 const heading=document.createElement('div');const title=document.createElement('h1');title.textContent='Game Stats';const subtitle=document.createElement('p');subtitle.textContent='Live overzicht van gamebezoeken en levelprestaties. Adminbezoeken zijn uitgesloten.';heading.append(title,subtitle);
 const refreshButton=document.createElement('button');refreshButton.textContent='↻ Vernieuwen';header.append(heading,refreshButton);page.append(header);
 const metrics=document.createElement('div');metrics.className='admin-stat-cards';const levelsTitle=document.createElement('h2');levelsTitle.textContent='Statistieken per level';const updated=document.createElement('p');updated.className='admin-stats-updated';const tableWrap=document.createElement('div');tableWrap.className='admin-stats-table-wrap';page.append(metrics,levelsTitle,tableWrap,updated);
 const value=(n:number|null|undefined,suffix='')=>n===null||n===undefined?'—':n.toLocaleString('nl-NL')+suffix;
 const duration=(n:number|null|undefined)=>n===null||n===undefined?'—':n<60?Math.round(n)+' sec':Math.floor(n/60)+' min '+Math.round(n%60)+' sec';
 async function load(){
  refreshButton.disabled=true;refreshButton.textContent='Laden…';
  try{
   await refresh();if(session?.user.app_metadata?.rollscape_admin!==true)throw Error('Admin access required');
   const data:AdminStats=await request('/rest/v1/rpc/rollscape_admin_stats','POST',{});
   const items:[string,string,string][]=[
    ['Game geopend',value(data.totals.opens),'Aantal geregistreerde gamebezoeken'],
    ['Unieke sessies',value(data.totals.unique_sessions),'Unieke geopende browsersessies'],
    ['Gestarte runs',value(data.totals.runs_started),'Alle levelstarts'],
    ['Uitgespeeld',value(data.totals.runs_completed),'Voltooide levels'],
    ['Niet gehaald',value(data.totals.runs_failed),'Afgebroken of mislukte runs'],
    ['Gemiddelde speeltijd',duration(data.totals.average_play_seconds),'Per beëindigde run'],
    ['Gem. tijd tot uitspelen',duration(data.totals.average_completion_seconds),'Alleen voltooide runs']
   ];
   metrics.replaceChildren(...items.map(([label,number,detail])=>{const card=document.createElement('article');card.className='admin-stat-card';const l=document.createElement('span');l.textContent=label;const n=document.createElement('strong');n.textContent=number;const d=document.createElement('small');d.textContent=detail;card.append(l,n,d);return card;}));
   const table=document.createElement('table');table.className='admin-stats-table';const head=document.createElement('thead');const tr=document.createElement('tr');for(const label of ['Level','Gestart','Uitgespeeld','Niet gehaald','Succesratio','Gem. speeltijd','Gem. voltooiing','Gem. voortgang']){const th=document.createElement('th');th.textContent=label;tr.append(th);}head.append(tr);const body=document.createElement('tbody');
   for(const row of data.levels){const tr=document.createElement('tr');const cells=[row.level,value(row.starts),value(row.completed),value(row.failed),value(row.completion_rate,'%'),duration(row.average_play_seconds),duration(row.average_completion_seconds),value(row.average_progress,'%')];for(const cell of cells){const td=document.createElement('td');td.textContent=cell;tr.append(td);}body.append(tr);}
   if(!data.levels.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=8;td.textContent='Nog geen levelstatistieken beschikbaar.';tr.append(td);body.append(tr);}
   table.append(head,body);tableWrap.replaceChildren(table);updated.textContent='Laatst bijgewerkt: '+new Date(data.updated_at).toLocaleString('nl-NL');
  }finally{refreshButton.disabled=false;refreshButton.textContent='↻ Vernieuwen';}
 }
 refreshButton.onclick=()=>void load().catch(e=>{updated.textContent='Stats laden mislukt: '+String(e);});
 await load();
}

export function mountRankings(page:HTMLElement){
 let filter:string|null=null;let busy=false;
 const el=(tag:string,value='',cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e;};
 const avatar=(value:string)=>{const a=document.createElement('img');a.alt='';a.style.cssText='width:42px;height:42px;border-radius:50%;object-fit:cover;flex-shrink:0';a.src=/^data:image\/(webp|png|jpeg);base64,/.test(value)?value:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#ccc"/><circle cx="32" cy="28" r="12" fill="#999"/><path d="M11 56a22 22 0 0 1 42 0A32 32 0 0 1 11 56" fill="#999"/></svg>');return a;};
 async function render(){if(busy)return;busy=true;page.replaceChildren();const bar=el('div','','community-bar');const title=el('h2','Leaderboards');title.style.flex='1';const edit=el('button','✎ Edit profile') as HTMLButtonElement;const pick=el('button',filter||'All Levels') as HTMLButtonElement;bar.append(title,pick,edit);pick.onclick=()=>{const d=document.createElement('dialog');d.className='community-dialog';d.style.width='min(850px,90vw)';const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px';const all=el('button','All Levels');all.onclick=()=>{filter=null;d.close();void render();};for(const level of ['Forest']){const card=el('button');const img=document.createElement('img');img.src=new URL('Levelcovers/'+level+'.png',document.baseURI).href;img.style.cssText='width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px';card.append(img,el('div',level));card.onclick=()=>{filter=level;d.close();void render();};grid.append(card);}const close=el('button','Close');close.onclick=()=>d.close();d.append(el('h2','Select level'),all,grid,close);d.onclose=()=>d.remove();page.append(d);d.showModal();};const notice=el('p','Loading…','community-notice');page.append(bar,el('h3','★ Perfect Runs'),el('p','Complete levels with every diamond and no checkpoint. '+(filter||'All levels combined.')),notice);
 edit.onclick=()=>{const d=document.createElement('dialog');d.className='community-dialog';const name=document.createElement('input');name.maxLength=32;name.value=profile.name;const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';let picture=profile.avatar;const preview=avatar(picture);const saveButton=el('button','Save') as HTMLButtonElement;const cancel=el('button','Cancel') as HTMLButtonElement;const clear=el('button','Use default icon') as HTMLButtonElement;clear.onclick=()=>{picture='';preview.src=avatar('').src;};file.onchange=async()=>{const f=file.files?.[0];if(!f||f.size>2000000)return;saveButton.disabled=true;try{const img=await createImageBitmap(f);const c=document.createElement('canvas');c.width=c.height=128;const size=Math.min(img.width,img.height);c.getContext('2d')!.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,128,128);img.close();picture=c.toDataURL('image/webp',.8);preview.src=picture;}finally{saveButton.disabled=false;}};const status=el('p');saveButton.onclick=async()=>{saveButton.disabled=true;try{await rankingAuth();const existing=await request('/rest/v1/community_profiles?id=eq.'+session!.user.id);const next={name:name.value.trim()||'Player',avatar:picture};await request('/rest/v1/community_profiles'+(existing.length?'?id=eq.'+session!.user.id:''),existing.length?'PATCH':'POST',{username:next.name,avatar:next.avatar});profile=next;localStorage.setItem('rollscape-profile',JSON.stringify(profile));d.close();await render();}catch(e){status.textContent=String(e);}finally{saveButton.disabled=false;}};cancel.onclick=()=>d.close();d.onclose=()=>d.remove();d.append(el('h2','Edit profile'),preview,el('label','Nickname (avoid personal information)'),name,el('label','Optional profile icon'),file,clear,saveButton,cancel,status);page.append(d);d.showModal();};
 try{const loading=el('div');loading.style.cssText='display:grid;justify-items:center;gap:12px;padding:35px';const logo=document.querySelector('.rollscape-mark')?.cloneNode(true) as SVGElement|undefined;if(logo){logo.style.width='65px';logo.style.height='65px';loading.append(logo);logo.animate([{opacity:.5,transform:'scale(.9)'},{opacity:1,transform:'scale(1.05)'}],{duration:500,iterations:Infinity,direction:'alternate'});}loading.append(el('span','Loading…'));notice.replaceWith(loading);await rankingAuth();const rows=await request('/rest/v1/rpc/filtered_perfect_rankings','POST',{level_filter:filter});loading.replaceWith(notice);notice.textContent=rows.length?'Top 100 players':'No perfect runs yet.';type Rank={username:string;avatar:string;total:number;mine:boolean;verified:boolean;rank_no:number};const makeRow=(v:Rank,i:number)=>{const row=el('div','','community-bar');row.style.cssText='display:flex;align-items:center;gap:12px;padding:12px;margin:6px 0;border-radius:10px;background:#102e36;border:1px solid '+(['#eac55c','#bac9d2','#bc875d'][i]||'#36525a');const rank=el('strong',v.rank_no===0?'—':v.rank_no>100?'#100+':'#'+v.rank_no);rank.style.color=['#eac55c','#bac9d2','#bc875d'][i]||'#fff';const user=el('strong',v.username+(v.mine?' (You)':''));user.style.flex='1';if(v.verified){const tick=el('span',' ✓');tick.style.color='#58c9ff';tick.title='Verified developer';user.append(tick);}const score=el('strong','★ '+v.total);score.style.color='#ffd66b';row.append(rank,avatar(v.avatar),user,score);return row;};rows.filter((v:Rank)=>v.rank_no>0&&v.rank_no<=100).forEach((v:Rank)=>page.append(makeRow(v,v.rank_no-1)));const own=rows.find((v:Rank)=>v.mine);if(own){page.append(el('h3','Your Position'),makeRow(own,own.rank_no-1));}}catch(e){page.querySelectorAll('div').forEach(x=>{if(x.textContent==='Loading…')x.remove();});page.append(notice);notice.textContent='Leaderboard unavailable. Please try again.';}finally{busy=false;}
 }setInterval(()=>{if(!page.hidden&&!document.hidden&&!page.querySelector('dialog[open]'))void render();},60000);return render;
}

type UpdateCard={category:string;title:string;body:string;effect:string;color:string};
type GameUpdate={id:string;version:string;title:string;cards:UpdateCard[];published:boolean;published_at:string|null};
const updateEl=(tag:string,value='')=>{const e=document.createElement(tag);e.textContent=value;return e;};
function updateButton(label:string,action:()=>void|Promise<void>){const b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=async()=>{b.disabled=true;try{await action();}catch(e){alert(String(e));}finally{b.disabled=false;}};return b;}
function updateCard(c:UpdateCard){const e=updateEl('article');const color=/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#57b98a';const colors:Record<string,string>={Gold:'#efc45b',Neon:'#65e9ff',Glow:color,Gradient:color,'Animated Border':color,Custom:color};const accent=colors[c.effect]||'#46665e';e.style.cssText='padding:14px;margin:10px 0;border-radius:12px;border:2px solid '+accent+';background:#18332e;overflow-wrap:anywhere';if(['Gold','Neon','Glow','Animated Border','Custom'].includes(c.effect))e.style.boxShadow='0 0 16px '+accent+'55';if(c.effect==='Gradient')e.style.background='linear-gradient(120deg,#18332e,'+accent+'55)';if(c.effect==='Animated Border'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)e.animate([{boxShadow:'0 0 4px '+accent},{boxShadow:'0 0 20px '+accent}],{duration:1400,direction:'alternate',iterations:Infinity});const h=updateEl('strong',c.title);h.style.color=accent;const p=updateEl('p',c.body);p.style.whiteSpace='pre-wrap';e.append(h,p);return e;}
function updateContent(u:GameUpdate){const e=updateEl('section');e.append(updateEl('h2','Version '+u.version+' — '+u.title));for(const category of ['New','Fixed','Other']){const cards=u.cards.filter(c=>c.category===category);if(cards.length)e.append(updateEl('h3',category),...cards.map(updateCard));}return e;}
async function publicUpdates():Promise<GameUpdate[]>{return request('/rest/v1/game_updates?published=eq.true&order=published_at.desc.nullslast,created_at.desc','GET',undefined,false);}
export async function openChangelog(auto=false){const rows=await publicUpdates();const latest=rows[0];if(!latest)return;document.querySelectorAll('[data-game-version]').forEach(e=>e.textContent='VERSION '+latest.version);if(auto&&localStorage.getItem('rollscape-update-seen-'+latest.version))return;if(document.querySelector('#rollscape-changelog'))return;const d=document.createElement('dialog');d.id='rollscape-changelog';d.className='community-dialog';d.style.cssText='width:min(720px,92vw);max-height:80vh;overflow:auto;background:#102b26;color:white;border:1px solid #47796a;border-radius:16px;padding:24px';const heading=updateEl('h2',"What's New");const select=document.createElement('select');for(const u of rows){const o=document.createElement('option');o.value=u.id;o.textContent='Version '+u.version;select.append(o);}const content=updateEl('div');const render=()=>content.replaceChildren(updateContent(rows.find(u=>u.id===select.value)||latest));select.onchange=render;render();const footer=updateEl('div');footer.className='changelog-footer';footer.append(updateButton('Close',()=>d.close()));d.append(heading,select,content,footer);d.onclose=()=>d.remove();document.body.append(d);d.showModal();localStorage.setItem('rollscape-update-seen-'+latest.version,'1');}
async function manageUpdates(page:HTMLElement){await refresh();if(!hasPanelPermission('update_manager'))throw Error('Update Manager permission required');const rows:GameUpdate[]=await request('/rest/v1/game_updates?order=created_at.desc');page.replaceChildren(updateEl('h2','Update Manager'));const edit=(existing?:GameUpdate)=>{const d=document.createElement('dialog');d.className='community-dialog update-editor';d.style.cssText='width:min(1200px,94vw);max-height:85vh;overflow:auto;background:#102b26;color:white;padding:20px';const version=document.createElement('input');version.placeholder='Version (e.g. 1.1.0)';version.maxLength=32;version.value=existing?.version||'';const title=document.createElement('input');title.placeholder='Update title';title.maxLength=120;title.value=existing?.title||'';let cards:UpdateCard[]=structuredClone(existing?.cards||[]);const list=updateEl('div');const preview=updateEl('div');const refreshPreview=()=>preview.replaceChildren(updateContent({id:'',version:version.value,title:title.value,cards,published:false,published_at:null}));const render=()=>{list.replaceChildren();cards.forEach((c,i)=>{const row=updateEl('section');row.style.cssText='display:grid;gap:6px;padding:12px;border:1px solid #46665e;margin:8px 0';const category=document.createElement('select');for(const v of ['New','Fixed','Other'])category.add(new Option(v,v));category.value=c.category;const name=document.createElement('input');name.placeholder='Card title';name.value=c.title;const body=document.createElement('textarea');body.placeholder='Description';body.value=c.body;const effect=document.createElement('select');for(const v of ['Default','Gold','Neon','Glow','Gradient','Animated Border','Custom'])effect.add(new Option(v,v));effect.value=c.effect;const color=document.createElement('input');color.type='color';color.value=c.color;const sync=()=>{Object.assign(c,{category:category.value,title:name.value,body:body.value,effect:effect.value,color:color.value});refreshPreview();};for(const input of [category,name,body,effect,color])input.oninput=sync;row.append(updateEl('strong','Card '+(i+1)),updateEl('label','Category'),category,updateEl('label','Title'),name,updateEl('label','Description'),body,updateEl('label','Frame effect'),effect,updateEl('label','Accent color'),color,updateButton('Remove card',()=>{cards.splice(i,1);render();}));list.append(row);});refreshPreview();};version.oninput=title.oninput=refreshPreview;const persist=async(published:boolean)=>{if(!version.value.trim()||!title.value.trim())throw Error('Version and title required');if(cards.some(c=>!c.title.trim()||!c.body.trim()))throw Error('Complete every card');const data={version:version.value.trim(),title:title.value.trim(),cards,published,published_at:published?(existing?.published_at||new Date().toISOString()):null};await request('/rest/v1/game_updates'+(existing?'?id=eq.'+existing.id:''),existing?'PATCH':'POST',data);d.close();await manageUpdates(page);};const grid=updateEl('div');grid.className='update-editor-grid';const fields=updateEl('div');fields.className='update-editor-fields';fields.append(updateEl('h3','Release details'),updateEl('label','Version'),version,updateEl('label','Title'),title,updateEl('h3','Update cards'),list,updateButton('+ Add card',()=>{cards.push({category:'New',title:'',body:'',effect:'Default',color:'#57b98a'});render();}));const previewPanel=updateEl('aside');previewPanel.className='update-preview';previewPanel.append(updateEl('h3','Live preview'),preview);grid.append(fields,previewPanel);const actions=updateEl('div');actions.className='update-actions';actions.append(updateButton('Cancel',()=>d.close()),updateButton('Save draft',()=>persist(false)),updateButton('Publish',()=>persist(true)));d.append(updateEl('h2',existing?'Edit update':'New update'),grid,actions);d.onclose=()=>d.remove();document.body.append(d);render();d.showModal();};page.append(updateButton('Create update',()=>edit()));for(const u of rows){const row=updateEl('section');row.className='update-list-row';row.style.cssText='padding:12px;margin:10px 0;border:1px solid #46665e;border-radius:10px';row.append(updateEl('h3',u.version+' — '+u.title+(u.published?' · Published':' · Draft')),updateButton('Edit',()=>edit(u)),updateButton('Delete',async()=>{if(confirm('Delete version '+u.version+'?')){await request('/rest/v1/game_updates?id=eq.'+u.id,'DELETE');await manageUpdates(page);}}));page.append(row);}}
