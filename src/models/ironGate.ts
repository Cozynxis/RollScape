import * as T from 'three';
import { part, themes, beveledBlock, activeTheme } from '../main';

export function makeIronGate(parent:T.Group){
 const root=new T.Group();parent.add(root);root.scale.y=1.2;
 const stone=new T.MeshStandardMaterial({roughness:.7,flatShading:true});
 const edge=new T.MeshStandardMaterial({roughness:.48,flatShading:true});
 const iron=new T.MeshStandardMaterial({roughness:.45,metalness:.35});
 const skull=new T.MeshStandardMaterial({roughness:.45});
 const inset=new T.MeshStandardMaterial({roughness:.65});
 const socket=new T.MeshBasicMaterial({color:0x17171c});
 const doors:T.Group[]=[];
 function rod(g:T.Group,x1:number,y1:number,x2:number,y2:number,w=.055){
  const dx=x2-x1,dy=y2-y1;
  const m=part(g,new T.BoxGeometry(w,Math.hypot(dx,dy),w),iron,(x1+x2)/2,(y1+y2)/2,0);
  m.rotation.z=-Math.atan2(dx,dy);
 }
 for(const side of [-1,1]){
  const x=side*1.65;
  for(const [w,h,y,mat] of [[.66,.10,0,edge],[.57,.14,.10,stone],[.48,.29,.24,stone],[.64,.15,.53,edge],[.45,1.12,.68,stone],[.64,.22,1.80,edge],[.54,.09,2.02,stone]] as [number,number,number,T.Material][])part(root,beveledBlock(w,h,.07),mat,x,y,0);
  for(const z of [-.23,.23]){
 part(root,new T.BoxGeometry(.29,.83,.035),inset,x,1.24,z);
 for(const dx of [-.16,.16])part(root,new T.BoxGeometry(.035,.88,.045),edge,x+dx,1.24,z);
 }
 part(root,beveledBlock(.44,.07,.07),edge,x,2.11,0);
 const door=new T.Group();door.position.set(x-side*.23,0,0);root.add(door);doors.push(door);
  const leaf=new T.Group();leaf.scale.x=-side;door.add(leaf);
  const width=1.42;
  for(let i=0;i<4;i++){
   const u=.04+i*(width-.08)/3,h=1.48+i*.16;
   rod(leaf,u,.10,u,h,.065);
   part(leaf,new T.ConeGeometry(.085,.24,4),edge,u,h+.12,0);
   if(i>0){const prev=.04+(i-1)*(width-.08)/3;rod(leaf,prev,h-.16,u,h);rod(leaf,prev,.15,u,.15);rod(leaf,prev,.83+(i-1)*.08,u,.83+i*.08);}
  }
  rod(leaf,.08,1.19,.49,1.40,.045);rod(leaf,.49,1.40,.94,1.56,.045);rod(leaf,.94,1.56,1.38,1.68,.045);
  rod(leaf,.15,.25,.40,.48,.045);rod(leaf,.40,.48,.65,.25,.045);rod(leaf,.65,.25,.90,.48,.045);rod(leaf,.90,.48,1.15,.25,.045);
  rod(leaf,.20,.25,.68,.78);rod(leaf,.68,.78,1.12,.34);rod(leaf,.40,.35,.40,.63);rod(leaf,.40,.63,.88,.63);rod(leaf,.88,.63,.88,.40);
  for(const z of [-.055,.055]){
   const emblem=part(leaf,new T.CylinderGeometry(.19,.19,.055,8),skull,1.18,1.03,z);emblem.rotation.x=Math.PI/2;
   part(leaf,new T.BoxGeometry(.20,.12,.055),skull,1.18,.88,z);
   for(const eye of [-1,1])part(leaf,new T.BoxGeometry(.065,.075,.015),socket,1.18+eye*.075,1.055,z+Math.sign(z)*.036);
   for(const tooth of [-1,0,1])part(leaf,new T.BoxGeometry(.018,.055,.015),socket,1.18+tooth*.055,.86,z+Math.sign(z)*.036);
  }
 }
 const animate=(time:number)=>{
  const theme=themes[activeTheme];stone.color.setHex(activeTheme===10?0x48466b:theme.housing);edge.color.setHex(activeTheme===10?0x77759a:theme.top);iron.color.setHex(activeTheme===10?0x303047:theme.body);inset.color.copy(stone.color).multiplyScalar(.65);skull.color.setHex(activeTheme===10?0x9bd52b:activeTheme===11?0xdddddd:theme.accent);
  const p=T.MathUtils.smoothstep(time,.35,1.95);
  doors[0].rotation.y=p*Math.PI/2;doors[1].rotation.y=-p*Math.PI/2;
 };
 animate(0);return {root,animate};
}
