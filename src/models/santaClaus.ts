import * as T from 'three';
import { part, hammerHead, themes, activeTheme } from '../main';

export function makeSantaClaus(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const actor=new T.Group();root.add(actor);
 const material=()=>new T.MeshStandardMaterial({roughness:.78,flatShading:true});
 const coat=material(), sleeve=material(), white=material(), skin=material(), nose=material(), green=material(), lid=material(), ribbon=material(), boots=material(), eyes=material();
 function oval(g:T.Group,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){
  const mesh=part(g,new T.SphereGeometry(1,16,12),m,x,y,z);mesh.scale.set(rx,ry,rz);return mesh;
 }
 function block(g:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,b=.025){
  return part(g,hammerHead(w,h,d,b),m,x,y,z);
 }
 function slab(g:T.Group,points:number[][],depth:number,m:T.Material,x:number,y:number,z:number){
  const shape=new T.Shape();points.forEach((p,i)=>i?shape.lineTo(p[0],p[1]):shape.moveTo(p[0],p[1]));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1});geo.translate(0,0,-depth/2);
  return part(g,geo,m,x,y,z);
 }
 block(actor,green,0,.065,0,.77,.13,.65,.045);
 block(actor,boots,0,.23,0,.65,.24,.53,.04);
 oval(actor,coat,0,.99,-.08,.88,.79,.53);
 const head=new T.Group();actor.add(head);head.position.set(0,1.56,.31);
 oval(head,white,0,.13,0,.39,.39,.30);
 block(head,skin,0,.025,.25,.32,.26,.12);
 for(const side of [-1,1]){
  oval(head,eyes,side*.112,.06,.325,.035,.041,.018);
  const brow=block(head,white,side*.112,.135,.329,.105,.035,.035,.009);brow.rotation.z=side*-.22;
 }
 block(head,nose,0,.015,.35,.13,.27,.15,.014);
 slab(head,[[-.39,-.07],[-.40,-.25],[-.32,-.48],[-.22,-.72],[0,-.82],[.22,-.72],[.32,-.48],[.40,-.25],[.39,-.07]],.16,white,0,0,.25);
 for(const side of [-1,1]){
  const moustache=slab(head,[[0,.03],[.52,.03],[.48,-.10],[.38,-.20],[.22,-.24],[0,-.14]],.10,white,0,-.085,.39);moustache.scale.x=side;
 }
 const hat=new T.Group();head.add(hat);hat.position.y=.36;
 block(hat,white,0,0,0,.69,.15,.55,.055);
 const hatGeo=new T.LatheGeometry([[.29,0],[.26,.14],[.19,.29],[.12,.42],[.045,.52],[0,.54]].map(p=>new T.Vector2(p[0],p[1])),9);
 const hp=hatGeo.attributes.position;
 for(let i=0;i<hp.count;i++)hp.setX(i,hp.getX(i)-.29*Math.pow(hp.getY(i)/.54,1.6));
 hp.needsUpdate=true;hatGeo.computeVertexNormals();
 part(hat,hatGeo,coat,0,.07,0);
 oval(hat,white,-.31,.57,0,.12,.12,.12);
 const arms=new T.Group();actor.add(arms);arms.position.set(0,.82,.22);
 for(const side of [-1,1]){
  const arm=new T.Group();arms.add(arm);
  const points=[new T.Vector3(side*.58,.57,-.19),new T.Vector3(side*.77,.26,-.04),new T.Vector3(side*.70,-.06,.22),new T.Vector3(side*.39,-.31,.40)];
  part(arm,new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.18,9,false),sleeve,0,0,0);
  block(arm,white,side*.35,-.28,.45,.20,.27,.24,.035);
  oval(arm,green,side*.29,-.34,.49,.15,.12,.14);
 }
 const gift=new T.Group();arms.add(gift);gift.position.set(0,-.24,.48);
 block(gift,green,0,0,0,.52,.45,.46,.045);
 block(gift,lid,0,.24,0,.57,.13,.51,.025);
 for(const side of [-1,1]){
  block(gift,ribbon,0,0,side*.233,.11,.45,.012,.003);
  block(gift,ribbon,side*.263,0,0,.012,.45,.11,.003);
  block(gift,ribbon,0,.24,side*.258,.11,.13,.012,.003);
  block(gift,ribbon,side*.288,.24,0,.012,.13,.11,.003);
 }
 block(gift,ribbon,0,.31,0,.11,.015,.51,.003);
 block(gift,ribbon,0,.312,0,.57,.015,.11,.003);
 for(const side of [-1,1]){
  const loop=part(gift,new T.TorusGeometry(.09,.025,5,10),ribbon,side*.09,.34,0);loop.rotation.x=Math.PI/2;loop.scale.set(1.2,.65,1);
 }
 block(gift,ribbon,0,.35,0,.10,.055,.10,.01);
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13,christmas=evening||night;
  coat.color.setHex(christmas?0xe94332:theme.body);sleeve.color.copy(coat.color).multiplyScalar(1.12);
  white.color.setHex(christmas?0xfffaf3:theme.top);skin.color.setHex(christmas?0xffd0a1:theme.base);nose.color.setHex(christmas?0xf5a07e:theme.accent);
  green.color.setHex(evening?0x69b72b:night?0x258b4a:theme.green);lid.color.copy(green.color).multiplyScalar(1.24);
  ribbon.color.setHex(christmas?0xf0442c:theme.accent);boots.color.setHex(christmas?0x863c25:theme.housing);eyes.color.setHex(christmas?0x35251c:theme.housing);
  const t=((time%3.6)+3.6)%3.6;
  const p=T.MathUtils.clamp((t-.35)/1.1,0,1),motion=Math.sin(Math.PI*p);
  actor.position.y=.065*motion;actor.scale.y=1+.035*motion;
  arms.position.z=.22+.15*motion;arms.position.y=.82+.08*motion;
  head.rotation.x=-.07*motion;hat.rotation.z=.055*Math.sin(p*Math.PI*2)*motion;
 }
 animate(0);return {root,animate};
}
