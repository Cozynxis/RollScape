import * as T from 'three';
import { playSound, part, themes, activeTheme } from '../main';

export function makeSideUfo(parent:T.Group,right=false){
  const root=new T.Group();parent.add(root);const side=right?-1:1;
  const crystal=new T.Group();root.add(crystal);
  const metal=new T.MeshStandardMaterial({metalness:.6,roughness:.36,flatShading:true});
  const energy=new T.MeshBasicMaterial();
  const white=new T.MeshBasicMaterial({color:0xffffff});
  const glow=new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending});
  const geo=new T.IcosahedronGeometry(.34,0);
  part(crystal,geo,energy,0,0,0);
  const frame=new T.EdgesGeometry(geo);
  const pos=frame.getAttribute('position');
  function rod(a:T.Vector3,b:T.Vector3,r:number,mat:T.Material){
    const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const mesh=part(crystal,new T.CylinderGeometry(r,r,d.length(),5),mat,mid.x,mid.y,mid.z);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  }
  for(let i=0;i<pos.count;i+=2)rod(new T.Vector3().fromBufferAttribute(pos,i),new T.Vector3().fromBufferAttribute(pos,i+1),.027,metal);
  frame.dispose();
  const handle=[[-.17,.23],[-.17,.48],[0,.58],[.17,.48],[.17,.23]].map(([x,y])=>new T.Vector3(x,y,0));
  for(let i=1;i<handle.length;i++)rod(handle[i-1],handle[i],.025,metal);
  part(crystal,new T.CylinderGeometry(.13,.105,.12,6),metal,0,-.34,0);
  const beam=new T.Group();crystal.add(beam);beam.position.y=-.4;
  const shaft=part(beam,new T.CylinderGeometry(.045,.045,1,12),white,0,-.5,0);
  const halo=part(beam,new T.CylinderGeometry(.085,.085,1,12),glow,0,-.5,0);
  const rings=[0].map(()=>{const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false});const ring=part(beam,new T.TorusGeometry(.14,.015,6,12),mat,0,0,0);ring.rotation.x=Math.PI/2;return {ring,mat};});
  let fired=false;
  const animate=(time:number)=>{
    const t=((time%3.6)+3.6)%3.6,theme=themes[activeTheme];
    metal.color.setHex((activeTheme>=8&&activeTheme<=9)?0x3c474c:theme.housing);metal.metalness=(activeTheme>=8&&activeTheme<=9)?.28:.6;metal.roughness=(activeTheme>=8&&activeTheme<=9)?.48:.36;energy.color.setHex(theme.accent);glow.color.setHex(theme.accent);
    const arrival=1-Math.pow(1-T.MathUtils.clamp(time/.65,0,1),3);
    crystal.position.set(side*(-.68-3.2*(1-arrival)),1.52+1.6*(1-arrival)+Math.sin(time*2.5)*.035*arrival,-2*(1-arrival));crystal.rotation.z=side*(Math.atan2(.68,crystal.position.y)+.3*(1-arrival));
    const firing=time>=.85&&t>=.85&&t<2.1;
    if(time<=0)fired=false;
    if(firing&&!fired){fired=true;playSound('portal');}
    const power=firing?Math.min(T.MathUtils.smoothstep(t,.85,1.02),1-T.MathUtils.smoothstep(t,1.94,2.1)):0;
    beam.visible=power>.001;
    const len=Math.max(.001,(Math.hypot(crystal.position.y,.68)-.4)*power);
    for(const m of [shaft,halo]){m.scale.y=len;m.position.y=-len/2;}
    rings.forEach(({ring,mat},i)=>{const p=T.MathUtils.clamp((t-.85-i*.24)/.78,0,1);ring.visible=p>0&&p<1;ring.position.y=-p*len;ring.scale.setScalar(.85+p*.4);mat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.65);mat.opacity=Math.sin(Math.PI*p)*power;});
  };
  animate(0);return {root,animate};
}
