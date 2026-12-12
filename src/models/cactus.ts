import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeCactus(parent:T.Group) {
  const root=new T.Group(); parent.add(root);
  const body=new T.Group(); root.add(body);
  const green=new T.MeshStandardMaterial({color:0x249b45,roughness:.86,flatShading:true});
  const black=new T.MeshStandardMaterial({color:0x171b18,roughness:.9});
  const bud=new T.Group();root.add(bud);
  part(bud,new T.SphereGeometry(.13,8,5),green,0,.065,0).scale.y=.65;
  part(bud,new T.SphereGeometry(.055,6,4),green,.075,.09,0);
  const spikes:T.Mesh[]=[];
  const segment=(x:number,y:number,z:number,height:number,radius:number,tilt=0)=>{
    const stem=new T.Group();stem.position.set(x,y,z);stem.rotation.z=tilt;body.add(stem);
    part(stem,new T.CylinderGeometry(radius*.86,radius,height,8),green,0,height/2,0);
    part(stem,new T.SphereGeometry(radius*.86,8,4),green,0,height,0);
    for(let j=0;j<Math.ceil(height/.22);j++)for(let k=0;k<6;k++){
      const a=k*Math.PI/3+j*.37;
      const n=new T.Vector3(Math.cos(a),.12,Math.sin(a)).normalize();
      const spike=part(stem,new T.ConeGeometry(.023,.12,4),black,Math.cos(a)*radius*.94,.12+j*.21,Math.sin(a)*radius*.94);
      spike.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);
      spikes.push(spike);
    }
  };
  segment(0,0,0,1.05,.17);
  segment(-.16,.34,0,.43,.105,.95);
  segment(-.50,.58,0,.34,.105);
  segment(.15,.53,0,.34,.10,-.95);
  segment(.42,.73,0,.27,.10);
  const animate=(t:number)=>{
    green.color.setHex(activeTheme===4?0x249b45:themes[activeTheme].green);
    black.color.setHex(activeTheme===4?0x171b18:themes[activeTheme].housing).multiplyScalar(activeTheme===4?1:.45);
    const growth=T.MathUtils.smoothstep(t,.12,.60);
    body.visible=growth>.001;
    body.scale.set(1,Math.max(.001,growth),1);
    const budScale=1-T.MathUtils.smoothstep(t,.12,.32);
    bud.visible=budScale>.001;
    bud.scale.setScalar(Math.max(.001,budScale));
    spikes.forEach((spike,i)=>{
      const start=.60+(i%9)*.025;
      const p=T.MathUtils.smoothstep(t,start,start+.24);
      spike.visible=p>.001;spike.scale.setScalar(Math.max(.001,p));
    });
  };
  animate(0);return {root,animate};
}
