const base='https://mtfnthuorwcznhbcsrgg.supabase.co';
const key='sb_publishable_WJDJWk_pZ5uMV3EwFTQriQ_z1N3W2H0';
type User={id:string;app_metadata?:{rollscape_admin?:boolean}};
type Session={access_token:string;refresh_token:string;user:User};
type Suggestion={id:string;author:string;title:string;description:string;status:string;created_at:string};
type Comment={id:string;author:string;body:string;created_at:string};
let session:Session|null=null;
try{session=JSON.parse(localStorage.getItem('rollscape-community-session')||'null');}catch{}
function save(s:Session|null){session=s;try{localStorage.setItem('rollscape-community-session',JSON.stringify(s));}catch{}}
async function request(path:string,method='GET',body?:unknown,auth=true):Promise<any>{
 const res=await fetch(base+path,{method,headers:{apikey:key,Authorization:'Bearer '+(auth&&session?session.access_token:key),'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await res.json().catch(()=>null);
 if(!res.ok)throw Error(data?.msg||data?.message||data?.error_description||'Request failed');
 return data;
}
async function refresh(){if(session)try{save(await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh_token},false));}catch{save(null);}}
export function mountSuggestions(page:HTMLElement){
 let filter='all',mine=false,adminMode=false,selected:string|null=null,generation=0;
 const el=(tag:string,value='',cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e;};
 const button=(label:string,action:()=>void|Promise<void>)=>{const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{b.disabled=true;try{await action();}catch(e){notice.textContent=String(e instanceof Error?e.message:e);}finally{b.disabled=false;}};return b;};
 const notice=el('p','','community-notice');
 const admin=()=>session?.user.app_metadata?.rollscape_admin===true;
 const form=(fields:{label:string;value?:string;max:number;multiline?:boolean;type?:string}[],submit:string,action:(values:string[])=>Promise<void>)=>{
  const f=document.createElement('form');const inputs=fields.map(field=>{const l=el('label',field.label);const input=field.multiline?document.createElement('textarea'):document.createElement('input');if(input instanceof HTMLInputElement)input.type=field.type||'text';input.required=true;input.maxLength=field.max;input.value=field.value||'';l.append(input);f.append(l);return input;});
  const b=document.createElement('button');b.textContent=submit;b.type='submit';f.append(b);f.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await action(inputs.map(i=>i.value.trim()));}catch(err){notice.textContent=String(err instanceof Error?err.message:err);}finally{b.disabled=false;}};return f;
 };
 const edit=(s?:Suggestion)=>{const modal=document.createElement('dialog');modal.className='community-dialog';modal.append(el('h2',s?'Edit suggestion':'New suggestion'),form([{label:'Title',value:s?.title,max:100},{label:'Description',value:s?.description,max:3000,multiline:true}],s?'Save changes':'Post suggestion',async ([title,description])=>{await request('/rest/v1/suggestions'+(s?'?id=eq.'+s.id:''),s?'PATCH':'POST',{title,description});modal.close();await render();}),button('Cancel',()=>modal.close()));modal.addEventListener('close',()=>modal.remove());page.append(modal);modal.showModal();};
 async function render(){
  const g=++generation;page.replaceChildren();notice.textContent='';page.append(el('h2',adminMode?'Suggestions · Admin':'Suggestions'),notice);
  const bar=el('div','','community-bar');page.append(bar);
  if(session){bar.append(button('New suggestion',()=>edit()),button(mine?'All suggestions':'My suggestions',async()=>{mine=!mine;selected=null;await render();}),button('Sign out',async()=>{try{await request('/auth/v1/logout','POST');}finally{save(null);adminMode=false;mine=false;await render();}}));if(admin())bar.append(button(adminMode?'Community':'Admin panel',async()=>{adminMode=!adminMode;mine=false;selected=null;await render();}));}
  else {const authBox=el('div','','community-card');authBox.append(el('p','Sign in to post and reply. Use a nickname in your posts, not personal information.'));for(const signup of [false,true])authBox.append(form([{label:'Email',max:254,type:'email'},{label:'Password',max:128,type:'password'}],signup?'Create account':'Sign in',async([email,password])=>{const result=await request(signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email,password},false);if(result.access_token){save(result);await render();}else notice.textContent='Check your email to confirm your account.';}));page.append(authBox);}
  const filters=el('div','','community-bar');for(const status of ['all','open','accepted','in development']){const b=button(status,async()=>{filter=status;selected=null;await render();});b.classList.toggle('active',status===filter);filters.append(b);}page.append(filters);
  const list=el('div','','community-list');page.append(list);list.textContent='Loading…';
  try{
   const rows:Suggestion[]=await request('/rest/v1/suggestions?select=*&order=created_at.desc&limit=100'+(filter==='all'?'':'&status=eq.'+encodeURIComponent(filter))+(mine&&session?'&author=eq.'+session.user.id:''));
   if(g!==generation)return;list.replaceChildren();if(!rows.length)list.append(el('p','No suggestions yet.'));
   for(const s of rows){const card=el('article','','community-card');const head=el('div','','community-bar');head.append(el('h3',s.title),el('span',s.status,'community-status'));card.append(head,el('p',s.description),el('small',new Date(s.created_at).toLocaleDateString()+(s.author===session?.user.id?' · You':'')));
    const actions=el('div','','community-bar');actions.append(button(selected===s.id?'Hide replies':'View replies',async()=>{selected=selected===s.id?null:s.id;await render();}));
    if(s.author===session?.user.id)actions.append(button('Edit',()=>edit(s)));
    if(s.author===session?.user.id||admin())actions.append(button('Delete',async()=>{if(confirm('Delete this suggestion and its replies?')){await request('/rest/v1/suggestions?id=eq.'+s.id,'DELETE');await render();}}));
    if(adminMode&&admin()){const select=document.createElement('select');for(const status of ['open','accepted','in development']){const option=document.createElement('option');option.value=option.textContent=status;select.append(option);}select.value=s.status;select.onchange=async()=>{try{await request('/rest/v1/suggestions?id=eq.'+s.id,'PATCH',{status:select.value});await render();}catch(e){notice.textContent=String(e);}};actions.append(select);}
    card.append(actions);list.append(card);
    if(selected===s.id){const replies=el('div','','community-replies');card.append(replies);const comments:Comment[]=await request('/rest/v1/suggestion_comments?suggestion_id=eq.'+s.id+'&order=created_at.asc&limit=100');if(g!==generation)return;for(const c of comments){const row=el('div','','community-reply');row.append(el('small',c.author===session?.user.id?'You':'Community member'),el('p',c.body));if(c.author===session?.user.id||admin())row.append(button('Delete reply',async()=>{if(confirm('Delete reply?')){await request('/rest/v1/suggestion_comments?id=eq.'+c.id,'DELETE');await render();}}));replies.append(row);}if(session)replies.append(form([{label:'Reply',max:1000,multiline:true}],'Post reply',async([body])=>{await request('/rest/v1/suggestion_comments','POST',{suggestion_id:s.id,body});await render();}));}
   }
  }catch(e){if(g===generation)list.textContent=String(e instanceof Error?e.message:e);}
 }
 return async()=>{await refresh();await render();};
}
