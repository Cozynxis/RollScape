import * as T from 'three';
import {part,laserHousing,laserRing,laserCore,lasersMaterial,laserHalo,laserBase} from '../main';

export function makeMiniSpotlight(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const pivot=new T.Group();root.add(pivot);pivot.position.y=.16; pivot.scale.setScalar(.70);
 const shell=part(pivot,new T.SphereGeometry(.23,16,10),laserHousing,0,0,0);shell.scale.set(1,1,.85);
 const rim=part(pivot,new T.TorusGeometry(.145,.022,6,16),laserBase,0,0,.151);
 rim.scale.y=.82;
 const lens=part(pivot,new T.SphereGeometry(.14,16,8),laserRing,0,0,.153);lens.scale.set(1,.80,.30);
 part(pivot,new T.CylinderGeometry(.047,.075,.09,10),laserHousing,0,.235,0);
 part(pivot,new T.CylinderGeometry(.048,.048,.025,12),laserRing,0,.286,0);
 const beam=new T.Group();pivot.add(beam);beam.position.y=.299;
 for(const [radius,material] of [[.014,laserCore],[.024,lasersMaterial],[.038,laserHalo]] as [number,T.Material][]){
  const light=part(beam,new T.CylinderGeometry(radius*.65,radius,1.15,16),material,0,.575,0);
  light.castShadow=false;light.receiveShadow=false;
 }
 function animate(time:number){pivot.rotation.z=.58*Math.sin(time*Math.PI*2/2.4);}
 animate(0);return {root,animate};
}
