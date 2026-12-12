import * as T from 'three';
import { mats, box, lasersMaterial, trim, part, beveledBlock, laserHalo, laserBase, laserHousing, laserRing, laserCore } from '../main';

export function makeLaserTower(parent:T.Group) {
  const root=new T.Group();parent.add(root);
  part(root,box,trim,0,-.12,0);
  part(root,new T.BoxGeometry(.94,.035,.94),mats[0],0,.006,0);
  const tower=new T.Group();root.add(tower);
  tower.scale.set(1.75,1.95,1.75);
  const marker=part(root,new T.BoxGeometry(.24,.035,.24),laserRing,0,.045,0);
  const markerCore=part(root,new T.BoxGeometry(.13,.04,.13),laserCore,0,.065,0);
  const blocks:T.Group[]=[];
  for(let i=0;i<3;i++){
    const block=new T.Group();tower.add(block);blocks.push(block);
    part(block,beveledBlock(.52,.46,.035),laserBase,0,0,0);
    part(block,new T.BoxGeometry(.24,.24,.025),laserHousing,0,.24,.264);
    part(block,new T.BoxGeometry(.15,.15,.028),laserRing,0,.24,.28);
  }
  part(blocks[2],new T.BoxGeometry(.30,.045,.30),laserRing,0,.48,0);
  part(blocks[2],new T.BoxGeometry(.22,.045,.22),laserBase,0,.52,0);
  const beam=new T.Group();blocks[0].add(beam);
  for(const [radius,material] of [[.055,laserCore],[.085,lasersMaterial],[.12,laserHalo]] as [number,T.Material][]){
    const light=part(beam,new T.CylinderGeometry(radius,radius,3.8,16),material,0,.24,2.18);
    light.rotation.x=Math.PI/2;light.castShadow=false;light.receiveShadow=false;
  }
  const sparks:T.Mesh[]=[];
  for(let i=0;i<8;i++){const spark=part(blocks[0],new T.OctahedronGeometry(.025),laserCore,0,.24,.31);spark.castShadow=false;sparks.push(spark);}
  const animate=(time:number)=>{
    const t=((time%3.2)+3.2)%3.2;
    const rise=T.MathUtils.smoothstep(t,0,.65)*(1-T.MathUtils.smoothstep(t,2.6,3.2));
    blocks.forEach((block,i)=>{block.position.y=-.46+(i+1)*.47*rise;block.visible=block.position.y>-.44;});
    marker.visible=rise<.15; markerCore.visible=marker.visible;
    const power=T.MathUtils.smoothstep(t,.75,.9)*(1-T.MathUtils.smoothstep(t,2.25,2.45));
    const charge=T.MathUtils.smoothstep(t,.25,.75)*(1-T.MathUtils.smoothstep(t,.75,.95));
    tower.position.x=Math.sin(t*35)*charge*.012;
    sparks.forEach((spark,i)=>{const a=i*Math.PI/4+t*3;spark.visible=charge+power>.03;spark.position.set(Math.cos(a)*.12,.24+Math.sin(a)*.12,.31+power*((t+i/8)%1));spark.scale.setScalar(Math.max(.001,charge+power));});
    beam.visible=power>.01;beam.scale.set(Math.max(.001,power),Math.max(.001,power),Math.max(.001,power));
    return power>.01;
  };
  animate(0);return {root,animate,beam};
}
