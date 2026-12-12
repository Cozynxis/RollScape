import * as T from 'three';
import {part,beveledBlock,laserBase,laserHousing,laserRing,laserCore,themes,activeTheme} from '../main';

export function makeLightBeam(parent:T.Group){
 const root=new T.Group();parent.add(root);
 for(const [w,h,y] of [[.72,.075,0],[.62,.065,.075],[.48,.065,.14]])
  part(root,beveledBlock(w,h,.07),laserBase,0,y,0);
 for(const side of [-1,1]){
  part(root,new T.BoxGeometry(.12,.43,.13),laserHousing,0,.37,side*.29);
  const pin=part(root,new T.CylinderGeometry(.09,.09,.055,12),laserBase,0,.49,side*.35);pin.rotation.x=Math.PI/2;
 }
 const pivot=new T.Group();root.add(pivot);pivot.position.y=.49;
 const profile=[[0,-.25],[.16,-.25],[.25,-.16],[.27,.19],[.29,.24],[.29,.29],[.24,.29],[.24,.22],[0,.22]].map(([x,y])=>new T.Vector2(x,y));
 part(pivot,new T.LatheGeometry(profile,12),laserHousing,0,0,0);
 part(pivot,new T.TorusGeometry(.255,.025,8,24),laserBase,0,.29,0).rotation.x=Math.PI/2;
 part(pivot,new T.CylinderGeometry(.235,.235,.025,24),laserRing,0,.29,0);
 const glow=new T.MeshBasicMaterial({transparent:true,opacity:.30,depthWrite:false,blending:T.AdditiveBlending});
 const edge=new T.MeshBasicMaterial({transparent:true,opacity:.72,depthWrite:false});
 const length=4.2;
 for(const [radius,material] of [[.205,laserCore],[.255,edge],[.31,glow]] as [number,T.Material][]){
  const beam=part(pivot,new T.CylinderGeometry(radius,radius,length,32,1,true),material,0,.305+length/2,0);
  beam.castShadow=false;beam.receiveShadow=false;
 }
 function animate(time:number){
  pivot.rotation.z=.58*Math.sin(time*Math.PI*2/2.4);
  edge.color.setHex(themes[activeTheme].accent).lerp(new T.Color(0xffffff),.35);
  glow.color.setHex(themes[activeTheme].accent);
 }
 animate(0);return {root,animate};
}
