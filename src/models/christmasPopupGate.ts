import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeChristmasPopupGate(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const mat=()=>new T.MeshStandardMaterial({roughness:.88,flatShading:true});
 const paper=mat(),green=mat(),light=mat(),red=mat(),skin=mat(),dark=mat(),gold=mat(),brown=mat();
 function box(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  return part(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 }
 function shape(g:T.Group,m:T.Material,pts:number[][],x:number,y:number,z:number,depth=.025){
  const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false});return part(g,geo,m,x,y,z);
 }
 function sticker(g:T.Group,m:T.Material,pts:number[][],x:number,y:number,z:number){
  const outline=shape(g,paper,pts,x,y,z-.025);outline.scale.set(1.09,1.09,1);
  return shape(g,m,pts,x,y,z+.004);
 }
 function gift(g:T.Group,x:number,y:number,z:number,w:number,h:number){
  box(g,paper,x,y,z-.035,w+.07,h+.07,.055);
  box(g,green,x,y,z,w,h,.065);
  box(g,light,x,y+h*.39,z+.035,w+.035,h*.22,.06);
  box(g,red,x,y,z+.072,w*.19,h,.015);
  box(g,red,x,y+h*.39,z+.075,w+.035,h*.13,.015);
  box(g,light,x-w*.32,y-h*.13,z+.037,.025,h*.45,.012);
  box(g,gold,x+w*.29,y-h*.27,z+.039,.065,.045,.012);
  for(const side of [-1,1])shape(g,red,[[0,0],[side*w*.32,.09],[side*w*.36,.02],[0,-.025]],x,y+h*.5,z+.07);
 }
 function elf(g:T.Group,x:number,y:number,z:number,angle:number){
  const e=new T.Group();g.add(e);e.position.set(x,y,z);e.rotation.z=angle;
  sticker(e,green,[[-.13,-.30],[.13,-.30],[.16,-.05],[-.16,-.05]],0,0,0);
  for(const side of [-1,1]){
   box(e,paper,side*.075,-.39,0,.065,.20,.035);
   box(e,green,side*.075,-.39,.025,.038,.18,.025);
   sticker(e,red,[[0,0],[side*.12,.02],[side*.22,.20],[side*.15,.22],[side*.06,.10]],side*.12,-.14,0);
  }
  sticker(e,skin,[[-.19,.04],[-.23,.14],[-.17,.23],[.17,.23],[.23,.14],[.19,.04],[0,-.01]],0,0,.03);
  for(const side of [-1,1])part(e,new T.SphereGeometry(.023,8,6),dark,side*.075,.11,.08);
  box(e,dark,0,-.17,.045,.25,.045,.025);
  box(e,gold,0,-.17,.062,.065,.055,.015);
  shape(e,red,[[-.045,0],[.045,0],[0,-.025]],0,.055,.084,.008);
  sticker(e,green,[[-.20,0],[.20,0],[.04,.36]],0,.22,.025);
  box(e,red,0,.23,.065,.40,.09,.04);
  part(e,new T.IcosahedronGeometry(.10,0),paper,.04,.58,.04);
 }
 const panels:T.Group[]=[];
 const page=new T.Group();root.add(page);
 const pageContent=new T.Group();page.add(pageContent);
 for(const side of [-1,1]){
  const x=side*1.35;
  box(side===1?pageContent:root,red,x,.035,0,1.65,.07,1.15);
  box(side===1?pageContent:root,paper,x,.085,0,1.65,.035,1.15);
  const panel=new T.Group();(side===1?pageContent:root).add(panel);panel.position.set(x,.105,-.30);panels.push(panel);
  sticker(panel,brown,[[-.72,0],[.72,0],[.66,1.45],[-.66,1.45]],0,0,-.08);
  for(let i=0;i<4;i++)gift(panel,-side*.19,i*.57+.32,0,.64-i*.045,.56);
  elf(panel,side*.57,.53,.13,side*.12);
  elf(panel,side*.58,1.70,.12,-side*.30);
  gift(panel,side*.53,1.13,.08,.37,.38);
  gift(panel,-side*.44,.15,.13,.34,.25);
  // Printed details on both faces of the paper cutouts.
  const back=new T.Group();panel.add(back);back.rotation.y=Math.PI;back.position.z=-.16;
  for(let i=0;i<4;i++)gift(back,side*.19,i*.57+.32,0,.64-i*.045,.56);
  elf(back,-side*.57,.53,.13,-side*.12);
  elf(back,-side*.58,1.70,.12,side*.30);
  gift(back,-side*.53,1.13,.08,.37,.38);
  gift(back,side*.44,.15,.13,.34,.25);
  sticker(panel,gold,[[-.15,0],[-.18,.19],[-.08,.24],[0,.18],[.08,.24],[.18,.19],[.15,0]],-side*.19,2.52,0);
  const cane=new T.Group();panel.add(cane);cane.position.set(side*.76,.49,.18);
  const pts=[new T.Vector3(0,0,0),new T.Vector3(0,.35,0)];
  for(let j=1;j<=12;j++){const a=j*Math.PI/12;pts.push(new T.Vector3(side*.10*(1-Math.cos(a)),.35+.10*Math.sin(a),0));}
  const curve=new T.CatmullRomCurve3(pts);
  part(cane,new T.TubeGeometry(curve,24,.035,6,false),paper,0,0,0);
  for(let j=0;j<12;j+=2){const p=curve.getPointAt(j/12);part(cane,new T.SphereGeometry(.037,6,5),red,p.x,p.y,p.z);}
 }
 const banner=new T.Group();root.add(banner);banner.position.set(0,.105,-.30);
 box(banner,paper,0,2.28,0,2.15,.075,.045);
 for(let i=0;i<5;i++)sticker(banner,i%2?red:green,[[-.19,0],[.19,0],[0,-.29]],(i-2)*.40,2.23,.02);
 for(let i=0;i<5;i++){
  const flag=sticker(banner,i%2?red:green,[[-.19,0],[.19,0],[0,-.29]],(2-i)*.40,2.23,-.055);
  flag.rotation.y=Math.PI;
 }
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13,c=evening||night;
  paper.color.setHex(c?0xfffaf1:theme.top);green.color.setHex(evening?0x389c36:night?0x187d45:theme.green);
  light.color.copy(green.color).multiplyScalar(1.22);red.color.setHex(c?0xe94430:theme.accent);
  skin.color.setHex(c?0xffd5a5:theme.base);dark.color.setHex(c?0x59311d:theme.housing);
  gold.color.setHex(c?0xffce52:theme.jump);brown.color.setHex(c?0x97552e:theme.wood);
  const t=((time%4)+4)%4;
  const p=T.MathUtils.smoothstep(t,.12,.78);
  // Right page starts folded over the left page and turns around the central spine.
  page.rotation.z=Math.PI*(1-p);
  panels[0].rotation.x=-Math.PI/2*(1-T.MathUtils.smoothstep(p,.12,.85));
  panels[1].rotation.x=-Math.PI/2*(1-T.MathUtils.smoothstep(p,.22,1));
  banner.scale.x=Math.max(.001,T.MathUtils.smoothstep(p,.55,1));
  banner.visible=p>.55;
 }
 animate(0);return {root,animate};
}
