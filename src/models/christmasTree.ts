import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeChristmasTree(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const foliage=Array.from({length:5},()=>new T.MeshStandardMaterial({roughness:.82,flatShading:true}));
 const base=new T.MeshStandardMaterial({roughness:.8,flatShading:true});
 const edge=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const ornaments=Array.from({length:3},()=>new T.MeshStandardMaterial({roughness:.32,metalness:.18,flatShading:true}));
 const wire=new T.MeshStandardMaterial({roughness:.7});
 const gold=new T.MeshStandardMaterial({roughness:.48,metalness:.12,flatShading:true});
 const foot=new T.LatheGeometry([[0,0],[.40,0],[.45,.025],[.46,.045],[.46,.09],[.44,.115],[.40,.13],[0,.13]].map(p=>new T.Vector2(...p as [number,number])),8);
 part(root,foot,base,0,0,0);
 part(root,new T.CylinderGeometry(.13,.16,.22,8),edge,0,.19,0);
 // Square pyramidal skirts with deliberately overlapping silhouettes.
 const tiers=[{r:.45,b:.20,h:.66},{r:.415,b:.48,h:.66},{r:.375,b:.76,h:.66},{r:.33,b:1.04,h:.66},{r:.275,b:1.32,h:.67}];
 tiers.forEach((t,i)=>{
  const mesh=part(root,new T.ConeGeometry(t.r,t.h,4),foliage[i],0,t.b+t.h/2,0);
  mesh.rotation.y=Math.PI/4;
 });
 // A faceted star with raised centres on both sides, seated on the tree tip.
 const outline:T.Vector2[]=[];
 for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.095:.215;outline.push(new T.Vector2(Math.cos(a)*r,Math.sin(a)*r));}
 const vertices:number[]=[];
 for(let i=0;i<10;i++){
  const p=outline[i],q=outline[(i+1)%10];
  vertices.push(0,0,.065,p.x,p.y,.018,q.x,q.y,.018);
  vertices.push(0,0,-.065,q.x,q.y,-.018,p.x,p.y,-.018);
  vertices.push(p.x,p.y,.018,p.x,p.y,-.018,q.x,q.y,-.018,p.x,p.y,.018,q.x,q.y,-.018,q.x,q.y,.018);
 }
 const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));starGeo.computeVertexNormals();
 part(root,new T.CylinderGeometry(.025,.038,.15,8),gold,0,1.995,0);
 part(root,starGeo,gold,0,2.14,0);
 const bulbs:{mat:T.MeshStandardMaterial,halo:T.MeshBasicMaterial,index:number}[]=[];
 function cord(a:T.Vector3,b:T.Vector3){
  const d=b.clone().sub(a),m=a.clone().add(b).multiplyScalar(.5);
  const mesh=part(root,new T.CylinderGeometry(.008,.008,d.length(),6),wire,m.x,m.y,m.z);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 }
 // Route cords outside the maximum foliage envelope so they never disappear into the tree.
 function halfWidth(y:number){
  return Math.max(0,...tiers.map(t=>y>=t.b&&y<=t.b+t.h?t.r*Math.SQRT1_2*(1-(y-t.b)/t.h):0));
 }
 // Upper baubles hang from the foliage, with metallic caps and short stems.
 for(let face=0;face<4;face++){
  for(let j=0;j<2;j++){
   const y=j===0?1.49:1.72;
   const w=halfWidth(y)+.045;
   const p=new T.Vector3((j===0?-.42:.25)*w,y,w).applyAxisAngle(new T.Vector3(0,1,0),face*Math.PI/2);
   const radius=j===0?.049:.038;
   part(root,new T.IcosahedronGeometry(radius,1),ornaments[(face+j)%3],p.x,p.y,p.z);
   part(root,new T.CylinderGeometry(radius*.32,radius*.42,.023,8),gold,p.x,p.y+radius+.008,p.z);
   const anchor=new T.Vector3(p.x*.84,p.y+radius+.06,p.z*.84);
   cord(new T.Vector3(p.x,p.y+radius+.019,p.z),anchor);
  }
 }
 for(const height of [.60,1.15]){
  for(let face=0;face<4;face++){
   const a=face*Math.PI/2;
   const point=(u:number,y:number,extra=0)=>{const w=halfWidth(y)+.025+extra;return new T.Vector3(u*w,y,w).applyAxisAngle(new T.Vector3(0,1,0),a);};
   let previous=point(-1,height+.13);
   for(let j=1;j<=12;j++){const u=-1+2*j/12,y=height+.13*Math.abs(u);const next=point(u,y);cord(previous,next);previous=next;}
   for(const u of [-.65,.15]){
    const y=height+.13*Math.abs(u),start=point(u,y),end=point(u,y-.085,.025);cord(start,end);
    const mat=new T.MeshStandardMaterial({roughness:.4,flatShading:true});
    const bulb=part(root,new T.IcosahedronGeometry(.048,0),mat,end.x,end.y-.025,end.z);bulb.scale.y=1.25;
    const halo=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
    part(root,new T.SphereGeometry(.067,10,8),halo,end.x,end.y-.025,end.z);
    bulbs.push({mat,halo,index:bulbs.length});
   }
  }
 }
 function animate(time:number){
  const theme=themes[activeTheme],evening=activeTheme===12,night=activeTheme===13;
  foliage.forEach((m,i)=>m.color.setHex(evening?0x329d28:night?0x167b39:theme.green).multiplyScalar(.83+i*.045));
  base.color.setHex(evening?0xc17a35:night?0x9d6336:theme.wood);
  edge.color.copy(base.color).multiplyScalar(.64);
  gold.color.setHex(evening?0xffd34b:night?0xffe16a:theme.top);
  wire.color.setHex(evening?0x9af0b0:night?0x64e9df:theme.accent);
  const palette=evening?[0xffd34b,0xf34a32,0x7affbb]:night?[0xffe66a,0xff4355,0x69f5ee]:[theme.accent,theme.top,theme.jump];
  ornaments.forEach((m,i)=>m.color.setHex(palette[i]));
  for(const {mat,halo,index} of bulbs){
   const wave=.5+.5*Math.sin(time*5.2+index*2.39);
   const flash=T.MathUtils.smoothstep(wave,.25,.78);
   mat.color.setHex(palette[index%3]).multiplyScalar(.25+.75*flash);
   mat.emissive.setHex(palette[index%3]);mat.emissiveIntensity=.02+1.65*flash;
   halo.color.setHex(palette[index%3]);halo.opacity=.16*flash;
  }
 }
 animate(0);return {root,animate};
}
