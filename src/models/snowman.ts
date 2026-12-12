import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeSnowman(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const actor=new T.Group();root.add(actor);
 const material=()=>new T.MeshStandardMaterial({roughness:.8,flatShading:true});
 const snow=material(),green=material(),red=material(),orange=material(),dark=material(),wood=material();
 const scarf=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
 const ctx=canvas.getContext('2d')!;
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;scarf.map=texture;
 function oval(g:T.Group,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){
  const mesh=part(g,new T.SphereGeometry(1,10,8),m,x,y,z);mesh.scale.set(rx,ry,rz);return mesh;
 }
 function rod(g:T.Group,a:T.Vector3,b:T.Vector3,r:number,m:T.Material){
  const d=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);
  const mesh=part(g,new T.CylinderGeometry(r*.75,r,d.length(),6),m,c.x,c.y,c.z);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 }
 oval(actor,snow,0,.43,0,.43,.45,.36);
 const head=new T.Group();actor.add(head);head.position.y=.99;
 oval(head,snow,0,0,0,.31,.30,.29);
 for(const side of [-1,1])oval(head,dark,side*.105,.065,.263,.029,.035,.021);
 const carrot=part(head,new T.ConeGeometry(.075,.19,7),orange,0,-.015,.34);carrot.rotation.x=Math.PI/2;
 for(let i=0;i<7;i++){
  const x=(i-3)*.045,y=-.13+.055*Math.pow((i-3)/3,2);
  oval(head,dark,x,y,.29*Math.sqrt(Math.max(0,1-(x/.31)**2-(y/.30)**2))+.012,.021,.022,.018);
 }
 const hat=new T.Group();head.add(hat);hat.position.y=.27;hat.rotation.z=.10;
 part(hat,new T.CylinderGeometry(.37,.35,.065,8),green,0,0,0);
 part(hat,new T.CylinderGeometry(.245,.19,.72,8),green,0,.39,0);
 part(hat,new T.CylinderGeometry(.207,.20,.085,8),red,0,.075,0);
 part(hat,new T.CylinderGeometry(.255,.245,.045,8),green,0,.76,0);
 part(actor,new T.TorusGeometry(.285,.075,6,12),scarf,0,.77,0).rotation.x=Math.PI/2;
 const tail=part(actor,new T.BoxGeometry(.14,.55,.055),scarf,-.15,.48,.35);tail.rotation.z=-.12;
 for(let i=0;i<5;i++)rod(actor,new T.Vector3(-.21+i*.027,.21,.35),new T.Vector3(-.21+i*.027,.15,.35),.008,green);
 for(let i=0;i<3;i++){const y=.48-i*.14;oval(actor,red,.08,y,.36*Math.sqrt(1-((y-.43)/.45)**2),.034,.034,.022);}
 for(const side of [-1,1]){
  const a=new T.Vector3(side*.32,.56,0),b=new T.Vector3(side*.53,.73,.02),c=new T.Vector3(side*.67,.79,.04);
  rod(actor,a,b,.035,wood);rod(actor,b,c,.028,wood);
  rod(actor,b,new T.Vector3(side*.54,.90,.02),.023,wood);
  rod(actor,c,new T.Vector3(side*.75,.87,.04),.019,wood);
 }
 let last=-1;
 const smooth=(p:number)=>{p=T.MathUtils.clamp(p,0,1);return p*p*(3-2*p);};
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13,christmas=evening||night;
  if(last!==activeTheme){
   last=activeTheme;
   snow.color.setHex(christmas?0xfffaf4:theme.top);green.color.setHex(evening?0x69a92b:night?0x287e48:theme.green);
   red.color.setHex(christmas?0xd84432:theme.accent);orange.color.setHex(christmas?0xf36b32:theme.jump);
   dark.color.setHex(christmas?0x71352c:theme.housing);wood.color.setHex(christmas?0xa44930:theme.wood);
   ctx.fillStyle='#'+green.color.getHexString();ctx.fillRect(0,0,256,256);
   ctx.fillStyle='#'+red.color.getHexString();
   for(let x=-256;x<512;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+25,0);ctx.lineTo(x+281,256);ctx.lineTo(x+256,256);ctx.closePath();ctx.fill();}
   texture.needsUpdate=true;
  }
  const t=((time%4.8)+4.8)%4.8;
  head.rotation.y=-.48*smooth((t-.35)/.55)+.96*smooth((t-1.10)/.85)-.48*smooth((t-2.15)/.55);
  const hop=T.MathUtils.clamp((t-2.95)/.42,0,1);
  actor.position.y=.10*4*hop*(1-hop);
 }
 animate(0);return {root,animate};
}
