import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeBalloonGift(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const gift=new T.Group();root.add(gift);
 const cover=new T.Group();gift.add(cover);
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
 const bodyMesh=box(.56,.055,.025,.0275,body);
 for(const side of [-1,1]){
 part(gift,new T.BoxGeometry(.56,.435,.045),body,0,.2725,side*.2575);
 part(gift,new T.BoxGeometry(.045,.435,.47),body,side*.2575,.2725,0);
 }
 const lidMesh=box(.62,.15,.025,.555,lid);cover.add(lidMesh);
 function band(w:number,h:number,y:number,target:T.Group=gift){
  for(const side of [-1,1]){
   part(target,new T.BoxGeometry(.13,h,.008),ribbon,0,y,side*(w/2+.001));
   part(target,new T.BoxGeometry(.008,h,.13),ribbon,side*(w/2+.001),y,0);
  }
 }
 band(.56,.49,.245);band(.62,.15,.555,cover);
 part(cover,new T.BoxGeometry(.13,.009,.62),ribbon,0,.634,0);
 part(cover,new T.BoxGeometry(.62,.009,.13),ribbon,0,.635,0);
 for(const side of [-1,1]){
  const loop=part(cover,new T.TorusGeometry(.09,.032,5,10),ribbon,side*.09,.67,0);
  loop.rotation.x=Math.PI/2;loop.scale.set(1.25,.65,1);
 }
 part(cover,new T.BoxGeometry(.10,.065,.10),ribbon,0,.675,0);
 bodyMesh.castShadow=lidMesh.castShadow=true;
 // Lid pivots around the rear edge; the balloon stays tethered inside the box.
 const hinge=new T.Group();gift.add(hinge);hinge.position.set(0,.49,-.30);
 cover.position.set(0,-.49,.30);hinge.add(cover);
 const balloon=new T.Group();gift.add(balloon);
 const balloonMat=new T.MeshStandardMaterial({roughness:.48});
 const balloonGeo=new T.SphereGeometry(.30,16,12);
 const colors=[];const positions=balloonGeo.attributes.position;
 for(let i=0;i<positions.count;i++){
 const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
 const edge=-.11+.10*Math.cos(Math.atan2(z,x)*8);
 colors.push(1,y<edge?.36: .12,y<edge?.09:.16);
 }
 balloonGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));balloonMat.vertexColors=true;
 const sphere=part(balloon,balloonGeo,balloonMat,0,0,0);sphere.scale.y=1.18;
 part(balloon,new T.ConeGeometry(.045,.075,8),balloonMat,0,-.37,0);
 const stringMat=new T.MeshStandardMaterial({color:0x396b35,roughness:.9});
 const string=part(gift,new T.CylinderGeometry(.006,.006,1,6),stringMat,0,0,0);
 const smooth=(x:number)=>{const p=T.MathUtils.clamp(x,0,1);return p*p*(3-2*p);};
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13;
  body.color.setHex(evening?0x4a9b25:night?0x237d49:theme.body);
  lid.color.setHex(evening?0x83c83c:night?0x42ae79:theme.top);
  ribbon.color.setHex(evening?0xf05a32:night?0xc92d43:theme.accent);
  const t=((time%5.5)+5.5)%5.5;
  const open=smooth((t-.35)/.48);
  hinge.rotation.x=-1.85*open;
  const rise=smooth((t-.62)/.85);
  balloon.visible=t>.62;
  balloon.scale.setScalar(Math.max(.01,rise));
  balloon.position.set(.045*Math.sin(t*2)*rise,.25+1.50*rise+.045*Math.sin(t*3)*rise,0);
  balloonMat.color.setHex(evening||night?0xffffff:theme.accent);
  const from=new T.Vector3(0,.10,0),to=balloon.position.clone().add(new T.Vector3(0,-.40*rise,0));
  const delta=to.clone().sub(from);string.visible=balloon.visible;
  string.position.copy(from).add(to).multiplyScalar(.5);
  string.scale.y=Math.max(.001,delta.length());
  string.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 }
 animate(0);return {root,animate};
}
