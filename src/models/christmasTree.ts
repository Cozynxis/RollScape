import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeChristmasTree(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const foliage=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const base=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const wire=new T.MeshStandardMaterial({roughness:.7});
 const gold=new T.MeshStandardMaterial({roughness:.55,flatShading:true});
 part(root,new T.CylinderGeometry(.46,.43,.09,8),base,0,.045,0);
 const tiers=[{r:.43,y:.38,h:.58},{r:.40,y:.65,h:.59},{r:.37,y:.94,h:.62},{r:.32,y:1.22,h:.62},{r:.27,y:1.53,h:.66}];
 for(const tier of tiers){
  const mesh=part(root,new T.ConeGeometry(tier.r,tier.h,4),foliage,0,tier.y,0);
  mesh.rotation.y=Math.PI/4;
 }
 const starShape=new T.Shape();
 for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.09:.20;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?starShape.lineTo(x,y):starShape.moveTo(x,y);}
 starShape.closePath();
 const starGeo=new T.ExtrudeGeometry(starShape,{depth:.045,bevelEnabled:false});starGeo.translate(0,0,-.0225);
 part(root,starGeo,gold,0,2.01,0);
 const bulbs:{mat:T.MeshStandardMaterial,index:number}[]=[];
 function cord(a:T.Vector3,b:T.Vector3){
  const d=b.clone().sub(a),m=a.clone().add(b).multiplyScalar(.5);
  const mesh=part(root,new T.CylinderGeometry(.009,.009,d.length(),6),wire,m.x,m.y,m.z);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 }
 for(const [radius,height] of [[.285,1.15],[.365,.52]]){
  for(let i=0;i<4;i++){
   const a=Math.PI/4+i*Math.PI/2,b=a+Math.PI/2;
   const p=new T.Vector3(Math.cos(a)*radius,height+.16,Math.sin(a)*radius);
   const q=new T.Vector3(Math.cos(b)*radius,height+.16,Math.sin(b)*radius);
   const mid=p.clone().add(q).multiplyScalar(.5);mid.y=height;mid.x*=1.24;mid.z*=1.24;
   cord(p,mid);cord(mid,q);
   const end=mid.clone();end.y-=.075;end.x*=1.12;end.z*=1.12;cord(mid,end);
   const mat=new T.MeshStandardMaterial({roughness:.45,emissiveIntensity:.35,flatShading:true});
   const bulb=part(root,new T.IcosahedronGeometry(.048,0),mat,end.x,end.y-.025,end.z);bulb.scale.y=1.25;
   bulbs.push({mat,index:bulbs.length});
  }
 }
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13;
  foliage.color.setHex(evening?0x329d28:night?0x167b39:theme.green);
  base.color.setHex(evening?0xc17a35:night?0x9d6336:theme.wood);
  gold.color.setHex(evening?0xffd34b:night?0xffe16a:theme.top);
  wire.color.setHex(evening?0x9af0b0:night?0x64e9df:theme.accent);
  const palette=evening?[0xffd34b,0xf34a32,0x7affbb]:night?[0xffe66a,0xff4355,0x69f5ee]:[theme.accent,theme.top,theme.jump];
  for(const {mat,index} of bulbs){mat.color.setHex(palette[index%3]);mat.emissive.copy(mat.color);mat.emissiveIntensity=.30+.20*(.5+.5*Math.sin(time*2.7+index*2.1));}
 }
 animate(0);return {root,animate};
}
