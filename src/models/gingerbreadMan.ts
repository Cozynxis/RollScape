import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeGingerbreadMan(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const actor=new T.Group();root.add(actor);
 const cookie=new T.MeshStandardMaterial({color:0xc98635,roughness:.85,flatShading:true});
 const icing=new T.MeshStandardMaterial({color:0xfff3d9,roughness:.65});
 const red=new T.MeshStandardMaterial({color:0xe9432c,roughness:.65,flatShading:true});
 const green=new T.MeshStandardMaterial({color:0x329b32,roughness:.65,flatShading:true});
 const candy=new T.MeshStandardMaterial({color:0xc43dce,roughness:.5});
 function slab(g:T.Group,points:number[][],depth:number,mat:T.Material,x=0,y=0,z=0){
  const shape=new T.Shape();points.forEach(([px,py],i)=>i?shape.lineTo(px,py):shape.moveTo(px,py));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1});geo.translate(0,0,-depth/2);
  return part(g,geo,mat,x,y,z);
 }
 function line(g:T.Group,points:number[][],radius=.018){
  for(let i=1;i<points.length;i++){const a=new T.Vector3(...points[i-1] as [number,number,number]),b=new T.Vector3(...points[i] as [number,number,number]);const d=b.clone().sub(a);const m=part(g,new T.CylinderGeometry(radius,radius,d.length(),6),icing,...a.clone().add(b).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 }
 slab(actor,[[-.22,.28],[-.26,.55],[-.28,.73],[-.23,.86],[-.15,.91],[.15,.91],[.23,.86],[.28,.73],[.26,.55],[.22,.28],[.20,.12],[.15,.06],[.055,.06],[.025,.12],[0,.29],[-.025,.12],[-.055,.06],[-.15,.06],[-.20,.12]],.18,cookie);
 const headPoints=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12)*.325,Math.sin(i*Math.PI/12)*.325]);slab(actor,headPoints,.18,cookie,0,1.14,0);
 const ring=part(actor,new T.TorusGeometry(.292,.018,8,24),icing,0,1.14,.119);
 ring.rotation.z=Math.PI/16;
 for(const x of [-.105,.105])part(actor,new T.SphereGeometry(.055,12,8),icing,x,1.19,.125).scale.set(.65,1.35,.35);
 part(actor,new T.SphereGeometry(.085,10,6),red,0,1.045,.112).scale.set(1.65,.55,.24);
 line(actor,[[-.17,.77,.115],[-.17,.53,.115],[-.12,.43,.115],[0,.39,.115],[.12,.43,.115],[.17,.53,.115],[.17,.77,.115]]);
 for(const y of [.52,.63,.74])part(actor,new T.SphereGeometry(.043,8,6),candy,0,y,.125).scale.z=.45;
 for(const side of [-1,1]){
  slab(actor,[[0,0],[side*.21,.09],[side*.21,-.09]],.045,green,0,.91,.14);
  line(actor,[[side*.04,.12,.12],[side*.14,.12,.12]]);
 }
 part(actor,new T.SphereGeometry(.065,10,6),green,0,.91,.17).scale.set(.8,1,.65);
 const scarfShade=new T.MeshStandardMaterial({color:0x206a28,roughness:.8});
 slab(actor,[[0,0],[.085,-.025],[.13,-.19],[.04,-.16]],.025,scarfShade,.045,.89,.13);
 const crumb=new T.MeshStandardMaterial({color:0xa96a2d,roughness:1});
 for(let i=0;i<18;i++){const angle=i*2.39996,rad=.24*Math.sqrt((i+.5)/18);const x=Math.cos(angle)*rad,y=1.14+Math.sin(angle)*rad;if(Math.abs(x)<.17&&y>1.0&&y<1.28)continue;part(actor,new T.SphereGeometry(.009+(i%3)*.002,6,4),crumb,x,y,.116).scale.z=.3;}

 const arms:T.Group[]=[];
 for(const side of [-1,1]){
  const arm=new T.Group();actor.add(arm);arm.position.set(side*.24,.80,0);arms.push(arm);
  slab(arm,[[-.09,.025],[.09,.025],[.115,-.08],[.105,-.24],[.13,-.30],[.10,-.37],[.045,-.405],[-.045,-.405],[-.10,-.37],[-.115,-.29],[-.10,-.12]],.16,cookie);
  line(arm,[[-.10,-.27,.105],[.10,-.27,.105]]);
 }
 const hat=new T.Group();actor.add(hat);hat.position.set(-.05,1.39,0);hat.rotation.z=.24;
 slab(hat,[[-.30,0],[.29,0],[.14,.17],[-.02,.31],[-.18,.27],[-.28,.13]],.19,red);
 slab(hat,[[-.29,-.035],[.29,-.035],[.31,0],[.28,.045],[-.28,.045],[-.31,0]],.23,icing);
 const hatShade=new T.MeshStandardMaterial({color:0xb92b24,roughness:.8});
 slab(hat,[[-.25,.065],[-.12,.25],[-.04,.28],[-.12,.12]],.012,hatShade,0,0,.12);
 part(hat,new T.SphereGeometry(.075,10,6),icing,-.15,.29,0);
 const animate=(time:number)=>{
  const t=((time%4)+4)%4,theme=themes[activeTheme],gray=activeTheme===11;
  const christmas=activeTheme===12||activeTheme===13||activeTheme===3;
  cookie.color.setHex(christmas?0xc98635:gray?0x888888:theme.body);
  icing.color.setHex(christmas?0xfff3d9:gray?0xffffff:theme.top);
  red.color.setHex(christmas?0xe9432c:gray?0x555555:theme.accent);
  green.color.setHex(christmas?0x329b32:gray?0x999999:theme.green);
  candy.color.setHex(christmas?0xc43dce:gray?0xdddddd:theme.jump);
  scarfShade.color.setHex(christmas?0x206a28:gray?0x666666:theme.green).multiplyScalar(christmas||gray?1:.65);
  crumb.color.setHex(christmas?0xa96a2d:gray?0x666666:theme.body).multiplyScalar(christmas||gray?1:.75);
  hatShade.color.setHex(christmas?0xb92b24:gray?0x444444:theme.accent).multiplyScalar(christmas||gray?1:.65);
  const rise=T.MathUtils.smoothstep(t,.12,.48),wave=T.MathUtils.smoothstep(t,.55,.85)*(1-T.MathUtils.smoothstep(t,2.1,2.5));
  actor.scale.set(1+.055*Math.sin(Math.PI*rise),Math.max(.025,rise),1+.055*Math.sin(Math.PI*rise));actor.position.y=.12*Math.sin(Math.PI*T.MathUtils.smoothstep(t,.48,.85));
  arms.forEach((arm,i)=>{const side=i===0?-1:1;arm.rotation.z=side*(.20+wave*(1.55+.24*Math.sin(t*12+i)));});
  actor.rotation.z=wave*.07*Math.sin(t*7);
 };
 animate(0);return {root,animate};
}
