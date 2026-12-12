import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeChristmasPresent(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const gift=new T.Group();root.add(gift);
 const body=new T.MeshStandardMaterial({roughness:.82,flatShading:true});
 const lid=new T.MeshStandardMaterial({roughness:.76,flatShading:true});
 const ribbon=new T.MeshStandardMaterial({roughness:.65});
 // Symmetrical rounded-square profiles.
 function box(w:number,h:number,bevel:number,y:number,mat:T.MeshStandardMaterial){
  const a=w/2-bevel,b=h/2-bevel;
  const shape=new T.Shape();shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:w-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1});
  geo.translate(0,0,-(w-2*bevel)/2);
  const pos=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),ny=Math.abs(normal.getY(i)),nx=Math.abs(normal.getX(i));
   if(ny>.7)uv.setXY(i,x/w+.5,z/w+.5);
   else uv.setXY(i,(nx>.7?z:x)/w+.5,pos.getY(i)/h+.5);
  }
  uv.needsUpdate=true;
  const mesh=part(gift,geo,mat,0,y,0);
  return mesh;
 }
 // Continuous ribbon panels and top cross.
 const bodyMesh=box(.56,.49,.035,.245,body);
 const lidMesh=box(.62,.15,.025,.555,lid);
 function band(w:number,h:number,y:number){
  for(const side of [-1,1]){
   part(gift,new T.BoxGeometry(.13,h,.008),ribbon,0,y,side*(w/2+.001));
   part(gift,new T.BoxGeometry(.008,h,.13),ribbon,side*(w/2+.001),y,0);
  }
 }
 band(.56,.49,.245);band(.62,.15,.555);
 part(gift,new T.BoxGeometry(.13,.009,.62),ribbon,0,.634,0);
 part(gift,new T.BoxGeometry(.62,.009,.13),ribbon,0,.635,0);
 for(const side of [-1,1]){
  const loop=part(gift,new T.TorusGeometry(.09,.032,5,10),ribbon,side*.09,.67,0);
  loop.rotation.x=Math.PI/2;loop.scale.set(1.25,.65,1);
 }
 part(gift,new T.BoxGeometry(.10,.065,.10),ribbon,0,.675,0);
 bodyMesh.castShadow=lidMesh.castShadow=true;
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13;
  body.color.setHex(evening?0x4a9b25:night?0x237d49:theme.body);
  lid.color.setHex(evening?0x83c83c:night?0x42ae79:theme.top);
  ribbon.color.setHex(evening?0xf05a32:night?0xc92d43:theme.accent);
  const t=((time%1.8)+1.8)%1.8;
  const jump=T.MathUtils.clamp((t-.18)/.30,0,1);
  gift.position.y=.075*4*jump*(1-jump);
  const shake=T.MathUtils.clamp((t-.48)/.58,0,1);
  const envelope=Math.sin(Math.PI*shake);
  gift.position.x=.045*Math.sin(shake*Math.PI*10)*envelope;
  gift.rotation.y=0;
 }
 animate(0);return {root,animate};
}
