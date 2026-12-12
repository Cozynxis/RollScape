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
 // Separate UV scale for the hanging fabric keeps stripes diagonal in world space.
 const tailCanvas=document.createElement('canvas');tailCanvas.width=256;tailCanvas.height=256;
 const tailCtx=tailCanvas.getContext('2d')!;
 const tailTexture=new T.CanvasTexture(tailCanvas);tailTexture.colorSpace=T.SRGBColorSpace;tailTexture.repeat.set(.26,1);tailTexture.wrapS=T.RepeatWrapping;tailTexture.wrapT=T.RepeatWrapping;
 const tailMat=scarf.clone();tailMat.map=tailTexture;
 const tailGroup=new T.Group();actor.add(tailGroup);tailGroup.position.set(-.15,.49,.35);tailGroup.rotation.z=-.12;
 part(tailGroup,new T.BoxGeometry(.14,.52,.035),tailMat,0,0,0);
 for(let i=0;i<6;i++){
  const x=-.057+i*.023;
  rod(tailGroup,new T.Vector3(x,-.255,0),new T.Vector3(x,-.294-(i%2)*.008,0),.006,i%2?red:green);
 }
 for(let i=0;i<3;i++){const y=.48-i*.14;oval(actor,red,.08,y,.36*Math.sqrt(1-((y-.43)/.45)**2),.034,.034,.022);}
 const arms:{pivot:T.Group,side:number}[]=[];
 for(const side of [-1,1]){
  const pivot=new T.Group();actor.add(pivot);pivot.position.set(side*.32,.56,0);
  const a=new T.Vector3(),b=new T.Vector3(side*.21,.17,.02),c=new T.Vector3(side*.35,.23,.04);
  rod(pivot,a,b,.035,wood);rod(pivot,b,c,.028,wood);
  rod(pivot,b,new T.Vector3(side*.22,.34,.02),.023,wood);
  rod(pivot,c,new T.Vector3(side*.43,.31,.04),.019,wood);
  arms.push({pivot,side});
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
   tailCtx.clearRect(0,0,256,256);tailCtx.drawImage(canvas,0,0);
   texture.needsUpdate=true;tailTexture.needsUpdate=true;
  }
  const t=((time%2.8)+2.8)%2.8;
  const hop=T.MathUtils.clamp((t-.10)/.32,0,1);
  actor.position.y=.10*4*hop*(1-hop);
  head.rotation.y=-.48*smooth((t-.44)/.28)+.96*smooth((t-.82)/.40)-.48*smooth((t-1.32)/.28);
  const envelope=smooth((t-.10)/.18)*(1-smooth((t-1.55)/.30));
  for(const {pivot,side} of arms){
   pivot.rotation.z=side*.16*Math.sin((t-.10)*Math.PI*2/ .55)*envelope;
   pivot.rotation.y=side*.08*Math.sin((t-.10)*Math.PI*2/.72)*envelope;
  }
 }
 animate(0);return {root,animate};
}
