import * as T from 'three';
import {part,themes,activeTheme} from '../main';

export function makeChristmasPopupSanta(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const mat=()=>new T.MeshStandardMaterial({roughness:.88,flatShading:true});
 const paper=mat(),red=mat(),shade=mat(),green=mat(),light=mat(),skin=mat(),dark=mat(),gold=mat(),cyan=mat();
 const page=new T.Group();root.add(page);
 function box(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){return part(g,new T.BoxGeometry(w,h,d),m,x,y,z);}
 function cut(g:T.Group,m:T.Material,pts:number[][],x:number,y:number,z:number,depth=.032){
  const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false});geo.translate(0,0,-depth/2);
  return part(g,geo,m,x,y,z);
 }
 function print(g:T.Group,m:T.Material,pts:number[][],x:number,y:number,z:number){
  const edge=cut(g,paper,pts,x,y,z,.025);edge.scale.set(1.075,1.075,1);
  return cut(g,m,pts,x,y,z,.04);
 }
 function oval(rx:number,ry:number,n=16){return Array.from({length:n},(_,i)=>[rx*Math.cos(i*2*Math.PI/n),ry*Math.sin(i*2*Math.PI/n)]);}
 function gift(g:T.Group,x:number,y:number,z:number,w:number,h:number){
  box(g,paper,x,y,z,w+.065,h+.065,.035);
  box(g,green,x,y,z,w,h,.05);
  box(g,light,x,y+h*.39,z,w+.04,h*.22,.075);
  box(g,red,x,y,z,w*.17,h,.09);
  for(const side of [-1,1])cut(g,red,[[0,.015],[side*w*.32,.015],[side*w*.32,.105],[side*w*.09,.105],[side*w*.09,.06],[0,.06]],x,y+h*.5,z,.092);
 }
 for(const side of [-1,1]){
  const g=side===1?page:root;
  box(g,red,side*.80,.035,0,1.59,.07,1.10);
  for(let i=0;i<3;i++)box(g,paper,side*.80,.075+i*.018,0,1.54-i*.018,.018,1.05-i*.018);
 }
 const santa=new T.Group();page.add(santa);santa.position.set(0,.13,-.30);
 // Each printed layer has its own depth, on both sides of the same cardboard.
 cut(santa,paper,oval(1.19,1.09),0,1.13,0,.030);
 cut(santa,red,oval(1.12,1.02),0,1.13,0,.042);
 cut(santa,shade,oval(.91,.88),0,1.13,0,.054);
 cut(santa,red,oval(.78,.81),0,1.13,0,.066);
 cut(santa,dark,[[-.70,0],[.70,0],[.70,.22],[-.70,.22]],0,.25,0,.078);
 cut(santa,paper,[[-.48,.65],[.48,.65],[.43,-.65],[-.43,-.65]],0,.91,0,.090);
 cut(santa,paper,oval(.65,.39),0,1.57,0,.102);
 cut(santa,skin,[[-.21,-.12],[.21,-.12],[.21,.17],[-.21,.17]],0,1.62,0,.114);
 for(const side of [-1,1]){
  cut(santa,dark,oval(.035,.035,10),side*.13,1.68,0,.126);
  cut(santa,paper,oval(.36,.15),side*.30,1.43,0,.138+side*.002);
  const ring=new T.Shape();for(let i=0;i<8;i++){const a=i*Math.PI/4;const x=.083*Math.cos(a),y=.083*Math.sin(a);i?ring.lineTo(x,y):ring.moveTo(x,y);}ring.closePath();
  const hole=new T.Path();for(let i=0;i<8;i++){const a=-i*Math.PI/4;const x=.060*Math.cos(a),y=.060*Math.sin(a);i?hole.lineTo(x,y):hole.moveTo(x,y);}hole.closePath();ring.holes.push(hole);
  const geo=new T.ExtrudeGeometry(ring,{depth:.154,bevelEnabled:false});geo.translate(0,0,-.077);part(santa,geo,green,side*.13,1.56,0);
 }
 box(santa,skin,0,1.55,0,.105,.18,.166);
 for(const side of [-1,1])cut(santa,paper,[[-.13,-.23],[.13,-.23],[.13,.23],[-.13,.23]],side*.30,2.14,0,.178);
 gift(santa,0,2.16,.11,.48,.48);
 const left=new T.Group();root.add(left);left.position.z=.30;
 const right=new T.Group();page.add(right);right.position.z=.30;
 gift(left,-1.03,.47,0,.76,.67);gift(left,-.48,.35,.04,.58,.48);
 gift(left,-1.35,.24,.08,.28,.24);gift(left,-1.02,.24,.09,.28,.24);
 gift(right,.54,.32,0,.55,.44);gift(right,.54,.72,0,.50,.40);
 gift(right,1.12,.58,0,.54,.58);gift(right,1.12,1.10,0,.50,.50);
 print(right,gold,[[ -.34,0],[.34,0],[.31,.24],[.18,.40],[-.10,.42],[-.29,.25]],1.15,.12,.08);
 const star=Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.085:.19;return [r*Math.cos(a),r*Math.sin(a)];});
 print(left,gold,star,-.34,.27,.12);print(left,cyan,oval(.11,.08,6),-.61,.19,.12);
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13,c=evening||night;
  paper.color.setHex(c?0xfffaf4:theme.top);red.color.setHex(c?0xef4430:theme.accent);shade.color.copy(red.color).multiplyScalar(.73);
  green.color.setHex(evening?0x49a82c:night?0x197e43:theme.green);light.color.copy(green.color).multiplyScalar(1.25);
  skin.color.setHex(c?0xffc49b:theme.base);dark.color.setHex(c?0x512d22:theme.housing);gold.color.setHex(c?0xffcf53:theme.jump);cyan.color.setHex(c?0x64e9db:theme.accent);
  const t=((time%4)+4)%4,p=T.MathUtils.smoothstep(t,.10,.85);
  page.rotation.y=-Math.PI*(1-p);page.position.y=.045*Math.sin(Math.PI*p);
  santa.rotation.y=Math.PI*.5*(1-p);
 }
 animate(0);return {root,animate};
}
