import * as T from 'three';
import {part,beveledBlock,themes,activeTheme} from '../main';

export function makeCrusher(parent:T.Group,mode:'rise'|'drop'='rise'){
 const root=new T.Group();parent.add(root);
 const mat=()=>new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const base=mat(),housing=mat(),top=mat(),blade=mat();
 const accent=new T.MeshStandardMaterial({roughness:.45,emissiveIntensity:.55});
 part(root,beveledBlock(.90,.10,.035),base,0,0,0);
 // Grounded contact shadow, independent of the flying body.
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ctx=canvas.getContext('2d')!;
 ctx.shadowColor='rgba(0,0,0,0.8)';ctx.shadowBlur=7;
 ctx.fillStyle='rgba(0,0,0,0.85)';ctx.fillRect(12,12,104,104);
 const shadowMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const shadow=part(root,new T.PlaneGeometry(.68,.68),shadowMaterial,0,.103,0);
 shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;shadow.receiveShadow=false;
 const piston=new T.Group();piston.userData.crusherPiston=true;root.add(piston);
 part(piston,beveledBlock(.69,.055,.055),accent,0,0,0);
 const profile=[[0,0],[.43,0],[.43,.045],[.235,.40],[.20,.43],[0,.43]].map(([x,y])=>new T.Vector2(x,y));
 const body=part(piston,new T.LatheGeometry(profile,4),housing,0,.055,0);body.rotation.y=Math.PI/4;
 const cap=part(piston,new T.CylinderGeometry(.20,.23,.045,4),top,0,.485,0);cap.rotation.y=Math.PI/4;
 part(piston,new T.CylinderGeometry(.09,.11,.045,12),accent,0,.525,0);
 part(piston,new T.CylinderGeometry(.045,.055,.13,12),housing,0,.60,0);
 const rotor=new T.Group();piston.add(rotor);rotor.position.y=.665;
 part(rotor,new T.CylinderGeometry(.075,.085,.075,12),top,0,0,0);
 for(let i=0;i<4;i++){
  const arm=new T.Group();rotor.add(arm);arm.rotation.y=i*Math.PI/2;
  const shape=new T.Shape();shape.moveTo(.045,-.045);shape.lineTo(.16,-.075);shape.lineTo(.33,-.055);shape.lineTo(.35,.035);shape.lineTo(.15,.065);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:1,steps:1});
  const mesh=part(arm,geo,blade,0,-.012,0);mesh.rotation.x=-Math.PI/2;
 }
 const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1);
 const clamp=(x:number)=>T.MathUtils.clamp(x,0,1);
 // Analytic rotor angle: acceleration, constant speed, then braking to a full stop.
 function spin(t:number,start:number,brake:number,end:number){
  const a=clamp((t-start)/.25),b=clamp((t-brake)/(end-brake));
  return 32*(.125*a*a+Math.max(0,Math.min(t,brake)-start-.25)+(end-brake)*(b-.5*b*b));
 }
 function animate(time:number){
  const theme=themes[activeTheme];
  base.color.setHex(theme.base);housing.color.setHex(theme.housing);top.color.setHex(theme.top);
  accent.color.setHex(theme.accent);accent.emissive.setHex(theme.accent);blade.color.setHex(theme.accent);
  const t=((time%4.8)+4.8)%4.8;
  const drop=mode==='drop';
  let height:number;
  if(drop){
   height=1.65*(1-clamp((t-1.10)/.32)**2);
   if(t>2.65)height=1.65*smooth((t-2.65)/.95);
   rotor.rotation.y=t<1.10?spin(t+.25,0,.85,1.35):spin(1.35,0,.85,1.35);
   if(t>=2.4)rotor.rotation.y+=spin(t,2.4,4.55,4.8);
  }else{
   height=1.65*smooth((t-.35)/.95)*(1-clamp((t-2.05)/.32)**2);
   rotor.rotation.y=spin(t,.05,1.60,1.98);
  }
  const hover=drop?1-smooth((t-.72)/.28):smooth((t-1.25)/.15)*(1-smooth((t-1.75)/.25));
  piston.position.y=.10+height+.025*Math.sin(t*8)*hover;
  const fallStart=drop?1.10:2.05;
  const fallProgress=clamp((t-fallStart)/.32);
  shadow.visible=t>=fallStart&&t<fallStart+.32;
  shadowMaterial.opacity=.65*smooth(fallProgress/.24)*(1-smooth((fallProgress-.78)/.22));
  shadow.scale.setScalar(1.12-.12*smooth(fallProgress));
  accent.emissiveIntensity=.45+.35*hover;
 }
 animate(0);return {root,animate};
}
