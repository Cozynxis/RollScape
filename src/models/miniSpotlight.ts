import * as T from 'three';
import {part,laserHousing,laserRing,laserCore,lasersMaterial,laserHalo} from '../main';

export function makeMiniSpotlight(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const pivot=new T.Group();root.add(pivot);pivot.position.y=.23;
 const shell=part(pivot,new T.SphereGeometry(.23,12,8),laserHousing,0,0,0);shell.scale.set(1,1,.85);
 const lens=part(pivot,new T.CylinderGeometry(.135,.15,.045,12),laserRing,0,0,.19);lens.rotation.x=Math.PI/2;
 part(pivot,new T.CylinderGeometry(.045,.065,.13,8),laserHousing,0,.24,0);
 const beam=new T.Group();pivot.add(beam);beam.position.y=.30;
 for(const [radius,material] of [[.027,laserCore],[.046,lasersMaterial],[.065,laserHalo]] as [number,T.Material][]){
  const light=part(beam,new T.CylinderGeometry(radius,radius,2.1,12),material,0,1.05,0);
  light.castShadow=false;light.receiveShadow=false;
 }
 function animate(time:number){pivot.rotation.z=.58*Math.sin(time*Math.PI*2/2.4);}
 animate(0);return {root,animate};
}
