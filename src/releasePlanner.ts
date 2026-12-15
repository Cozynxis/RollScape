import {ApiRequest,PublicRelease,releaseKeys,coverFallback,validCover,formatCountdown,toAmsterdamInput,fromAmsterdamInput,stageAt} from './releases';

type Card={level_key:string;title:string;description:string;cover:string|null};
type Plan=Omit<PublicRelease,'card'|'stage'>&{published:boolean;level_release_cards:Card|null;updated_at:string};
type Field='teaser_at'|'countdown_at'|'reveal_at'|'release_at';
const phases:{key:Field;label:string;detail:string}[]=[
 {key:'teaser_at',label:'Mystery card appears',detail:'A question-mark card becomes visible in Levels.'},
 {key:'countdown_at',label:'Reveal countdown starts',detail:'Show the live countdown below the mystery card.'},
 {key:'reveal_at',label:'Level card reveal',detail:'Reveal the artwork, title and release countdown.'},
 {key:'release_at',label:'Level release',detail:'The countdown ends and gameplay unlocks if enabled.'}
];
const labels:Record<string,string>={hidden:'Scheduled',teaser:'Mystery card',countdown:'Reveal countdown',revealed:'Card revealed',released:'Released',draft:'Draft',locked:'Awaiting gameplay'};
function node<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;}
function button(text:string,fn:()=>void|Promise<void>,cls=''){const b=node('button',text,cls);b.type='button';b.onclick=()=>void fn();return b;}
function field(label:string,input:HTMLElement,detail=''){const el=node('label','','rp-field');el.append(node('span',label),input);if(detail)el.append(node('small',detail));return el;}
function coverImage(card:Card){const img=node('img');img.alt=card.title+' cover';img.src=validCover(card.cover)?card.cover:coverFallback(card.level_key);return img;}
function shortDate(t:string){return new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Amsterdam',dateStyle:'medium',timeStyle:'short'}).format(new Date(t));}
function status(plan:Plan){if(!plan.published)return 'draft';const stage=stageAt(plan,Date.now());return stage==='released'&&!plan.launch_enabled?'locked':stage;}
function errorMessage(e:unknown){return e instanceof Error?e.message:String(e);}
async function prepareCover(file:File):Promise<string>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPG or WebP image.');
 if(file.size>20*1024*1024)throw Error('Choose an image smaller than 20 MB.');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;await image.decode();
  if(!image.naturalWidth||!image.naturalHeight)throw Error('The image could not be decoded.');
  const scale=Math.min(1,1000/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable.');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.9,.8,.65,.5,.35]){const data=canvas.toDataURL('image/webp',quality);if(validCover(data))return data;}
  throw Error('This image is too large after compression. Try a smaller cover.');
 }finally{URL.revokeObjectURL(url);}
}

export async function mountReleasePlanner(page:HTMLElement,request:ApiRequest,verify:()=>Promise<boolean>,initialKey?:string){
 const root=node('div','','rp-root');page.replaceChildren(root);
 const header=node('header','','rp-header');const heading=node('div');heading.append(node('h1','Release Planner'),node('p','Plan level teasers, artwork reveals and playable releases. All dates use Europe/Amsterdam.'));header.append(heading);root.append(header);
 const notice=node('p','Loading releases…','rp-notice');notice.setAttribute('role','status');
 const list=node('div','','rp-list');root.append(notice,list);
 let plans:Plan[]=[];let loading=false;let builds:{level_key:string;name:string}[]=[];const available=()=>[...releaseKeys.map(k=>({key:k,name:k})),...builds.map(b=>({key:b.level_key,name:b.name}))];
 const create=button('+ New release',()=>edit(), 'rp-primary');create.disabled=true;
 const reload=button('Refresh',()=>load());header.append(reload,create);
 async function load(message=''){
  if(loading)return;loading=true;reload.disabled=create.disabled=true;notice.textContent='Loading releases…';
  try{
   if(!await verify())throw Error('Admin access required. Sign in again.');
   [plans,builds]=await Promise.all([request('/rest/v1/level_release_schedule?select=*,level_release_cards(*)&order=release_at.asc'),request('/rest/v1/custom_level_builds?select=level_key,name&order=name.asc')]);
   // PostgREST returns a to-one relation as an object; normalize older API configurations too.
   for(const p of plans){if(Array.isArray(p.level_release_cards))p.level_release_cards=p.level_release_cards[0]||null;}
   render();notice.textContent=message||plans.length+' planned release'+(plans.length===1?'':'s');create.disabled=available().every(k=>plans.some(p=>p.level_release_cards?.level_key===k.key));if(initialKey){const key=initialKey;initialKey=undefined;const existing=plans.find(p=>p.level_release_cards?.level_key===key);edit(existing,key);}
  }catch(e){notice.textContent=errorMessage(e);create.disabled=true;}finally{loading=false;reload.disabled=false;}
 }
 function render(){
  list.replaceChildren();
  if(!plans.length){list.append(node('div','No releases yet. Create a release to get started.','rp-empty'));return;}
  for(const p of plans){
   const c=p.level_release_cards;const item=node('article','','rp-plan');const art=node('div','','rp-plan-art');if(c)art.append(coverImage(c));else art.textContent='?';
   const details=node('div','','rp-plan-details');const top=node('div','','rp-plan-title');top.append(node('h2',c?.title||'Untitled release'),node('span',labels[status(p)],'rp-badge '+status(p)));details.append(top,node('p',(available().find(k=>k.key===c?.level_key)?.name||c?.level_key||'No gameplay linked')+' · '+(p.published?'Public schedule':'Private draft')+' · '+(p.launch_enabled?'Auto-unlock enabled':'Gameplay locked')));
   const timeline=node('div','','rp-timeline');
   for(const {key,label} of phases){const event=node('div','','rp-event');if(Date.parse(p[key])<=Date.now())event.classList.add('done');event.append(node('small',label),node('strong',shortDate(p[key])));timeline.append(event);}
   details.append(timeline);
   const actions=node('div','','rp-row-actions');actions.append(button('Edit release',()=>edit(p),'rp-primary'),button('Delete',async()=>{
    if(!confirm('Delete '+(c?.title||'this release')+'? Its card and schedule will disappear from the game.'))return;
    try{if(!await verify())throw Error('Admin access required');const rows=await request('/rest/v1/level_release_schedule?id=eq.'+encodeURIComponent(p.id),'DELETE');if(!rows?.length)throw Error('Release was not deleted.');await load('Release deleted.');}catch(e){notice.textContent=errorMessage(e);}
   },'rp-danger'));item.append(art,details,actions);list.append(item);
  }
 }
 function edit(existing?:Plan,preferred?:string){
  const old=existing?.level_release_cards;const modal=node('dialog','','rp-modal');const form=node('form','','rp-form');modal.append(form);
  const head=node('header','','rp-editor-head');head.append(node('div',existing?'Edit release':'Create release','rp-editor-title'),button('✕',()=>close()));form.append(head);
  const grid=node('div','','rp-editor-grid');const fields=node('div','','rp-fields');const preview=node('aside','','rp-preview');grid.append(fields,preview);form.append(grid);
  const level=node('select');for(const k of available()){if(k.key===old?.level_key||!plans.some(p=>p.level_release_cards?.level_key===k.key))level.add(new Option(k.name,k.key));}
  level.value=old?.level_key||preferred||level.options[0]?.value||'';level.required=true;
  const title=node('input');title.required=true;title.maxLength=80;title.value=old?.title||level.selectedOptions[0]?.text||'';
  const description=node('textarea');description.maxLength=500;description.rows=3;description.value=old?.description||'';description.placeholder='Optional description shown after the reveal';
  fields.append(node('h3','Level details'),field('Linked gameplay',level,'Select an existing RollScape level.'),field('Level title',title),field('Description',description));
  const file=node('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';let cover=old?.cover||null;let reading=false;
  const uploadMessage=node('small',cover?'Custom cover saved.':'No custom cover — current level background will be used.','rp-upload-message');const remove=button('Remove custom cover',()=>{cover=null;file.value='';uploadMessage.textContent='Default level background selected.';updatePreview();});
  const upload=node('div','','rp-upload');upload.append(field('Upload level cover',file,'PNG, JPG or WebP · up to 20 MB · portrait 5:8 recommended.'),uploadMessage,remove);fields.append(upload);
  const timeBox=node('section','','rp-time-box');timeBox.append(node('h3','Release timeline'),node('p','Amsterdam time (CET / CEST). Choose a date and time for each phase.'));
  const inputs={} as Record<Field,HTMLInputElement>;const base=Date.now();
  phases.forEach(({key,label,detail},i)=>{const input=node('input');input.type='datetime-local';input.required=true;input.value=toAmsterdamInput(existing?.[key]||new Date(base+[0,3600000,86400000,3*86400000][i]).toISOString());inputs[key]=input;timeBox.append(field(label,input,detail));});
  fields.append(timeBox);
  const launch=node('input');launch.type='checkbox';launch.checked=existing?.launch_enabled??true;
  const launchLabel=node('label','','rp-check');launchLabel.append(launch,node('span','Automatically unlock gameplay at release'));fields.append(launchLabel,node('small','Turn this off if the level is not ready. The revealed card stays locked until you enable gameplay.'));
  const previewStage=node('select');for(const [v,l] of [['teaser','Mystery card'],['countdown','Reveal countdown'],['revealed','Artwork revealed'],['released','Release day']])previewStage.add(new Option(l,v));previewStage.value=existing?(status(existing)==='draft'||status(existing)==='hidden'? 'countdown':stageAt(existing,Date.now())==='hidden'?'teaser':stageAt(existing,Date.now())):'countdown';
  const previewCard=node('div','','rp-preview-card');const previewNote=node('p','','rp-preview-note');preview.append(node('h3','Card preview'),previewStage,previewCard,previewNote);
  const footer=node('footer','','rp-editor-footer');const msg=node('p','','rp-form-message');msg.setAttribute('role','alert');const cancel=button('Cancel',()=>close());const draft=button('Save draft',()=>persist(false));const publish=button(existing?.published?'Save & update live':'Publish schedule',()=>persist(true),'rp-primary');footer.append(msg,cancel,draft,publish);form.append(footer);
  let busy=false,dirty=false;
  function close(){if(busy||reading)return;if(dirty&&!confirm('Discard unsaved release changes?'))return;modal.close();}
  function syncButtons(){draft.disabled=publish.disabled=busy||reading;remove.disabled=!cover||reading;}
  function updatePreview(){
   syncButtons();const phase=previewStage.value;const revealed=phase==='revealed'||phase==='released';previewCard.replaceChildren(node('strong',revealed?(title.value||level.value):'COMING SOON','rp-preview-name'));
   const art=node('div','','rp-preview-art');if(revealed)art.append(coverImage({title:title.value,level_key:level.value,description:description.value,cover}));else art.append(node('span','?'));previewCard.append(art);
   if(revealed&&description.value)previewCard.append(node('p',description.value));
   if(phase==='countdown'||phase==='revealed'){
    let time='—';try{const target=fromAmsterdamInput(inputs[phase==='countdown'?'reveal_at':'release_at'].value);time=formatCountdown(target);}catch{}
    previewCard.append(node('small',phase==='countdown'?'LEVEL CARD REVEALED IN':'RELEASES IN'),node('b',time,'rp-preview-clock'));
   }else if(phase==='released')previewCard.append(node('b',launch.checked?'PLAY LEVEL':'COMING SOON','rp-preview-clock'));else previewCard.append(node('small','NEW LEVEL'));
   try{const t=fromAmsterdamInput(inputs[phase==='teaser'?'teaser_at':phase==='countdown'?'countdown_at':phase==='revealed'?'reveal_at':'release_at'].value);previewNote.textContent='Phase begins '+shortDate(t)+' (Amsterdam).';}catch{previewNote.textContent='Choose a valid date.';}
  }
  file.onchange=async()=>{if(!file.files?.[0])return;reading=true;syncButtons();uploadMessage.textContent='Processing cover…';try{cover=await prepareCover(file.files[0]);dirty=true;uploadMessage.textContent='Cover ready · '+Math.round(cover.length*.75/1024)+' KB. Save to publish.';}catch(e){uploadMessage.textContent=errorMessage(e);file.value='';}finally{reading=false;updatePreview();}};
  for(const input of [title,description,launch,...Object.values(inputs)])input.addEventListener('input',()=>{dirty=true;updatePreview();});
  level.onchange=()=>{title.value=level.selectedOptions[0]?.text||'';dirty=true;updatePreview();};previewStage.onchange=updatePreview;remove.addEventListener('click',()=>{dirty=true;});
  async function persist(published:boolean){
   if(busy||reading)return;msg.textContent='';
   try{
    if(!form.reportValidity()||!title.value.trim())throw Error('Complete the level details and all dates.');
    const dates=Object.fromEntries(phases.map(p=>[p.key,fromAmsterdamInput(inputs[p.key].value)])) as Record<Field,string>;
    if(phases.some((p,i)=>i>0&&Date.parse(dates[p.key])<Date.parse(dates[phases[i-1].key])))throw Error('The timeline must be in order: teaser → countdown → reveal → release.');
    if(published&&launch.checked&&Date.parse(dates.release_at)<=Date.now()&&!confirm('The release time has passed. Publish and unlock this level immediately?'))return;
    busy=true;syncButtons();msg.textContent='Saving…';
    if(!await verify())throw Error('Admin access required. Sign in again.');
    const id=await request('/rest/v1/rpc/rollscape_save_release','POST',{payload:{id:existing?.id||null,level_key:level.value,title:title.value.trim(),description:description.value.trim(),cover,published,launch_enabled:launch.checked,...dates}});
    if(!id)throw Error('The database did not confirm the save.');
    dirty=false;modal.close();await load(published?'Live release saved. Players receive the new schedule automatically.':'Draft saved. This release is hidden from players.');
   }catch(e){msg.textContent=errorMessage(e);}finally{busy=false;syncButtons();}
  }
  form.onsubmit=e=>{e.preventDefault();void persist(existing?.published??false);};
  modal.addEventListener('cancel',e=>{e.preventDefault();close();});
  modal.onclose=()=>modal.remove();document.body.append(modal);updatePreview();modal.showModal();
 }
 await load();
}
