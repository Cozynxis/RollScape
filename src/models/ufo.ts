import * as T from 'three';
import { playSound, part, themes, activeTheme } from '../main';

export function makeUfo(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const ship=new T.Group();root.add(ship);
  const hull=new T.MeshStandardMaterial({metalness:.65,roughness:.32,flatShading:true});
  const panel=hull.clone();
  const light=new T.MeshBasicMaterial({color:0x00ffdb});
  const core=new T.MeshBasicMaterial({color:0xffffff});
  const halo=new T.MeshBasicMaterial({color:0x00ffdb,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending});
  const profile=[[0,-.17],[.36,-.17],[.58,-.09],[.66,.015],[.57,.12],[.43,.19],[.24,.19],[0,.19]].map(([x,y])=>new T.Vector2(x,y));
  part(ship,new T.LatheGeometry(profile,12),hull,0,0,0);
  part(ship,new T.CylinderGeometry(.28,.28,.018,12),panel,0,.202,0);
  part(ship,new T.CylinderGeometry(.235,.235,.025,12),light,0,.218,0);
  const rim=part(ship,new T.TorusGeometry(.61,.012,6,12),light,0,.055,0);rim.rotation.x=Math.PI/2;
  const lower=part(ship,new T.TorusGeometry(.36,.018,6,12),light,0,-.155,0);lower.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const vent=part(ship,new T.BoxGeometry(.075,.018,.035),panel,.49*Math.cos(a),-.102,.49*Math.sin(a));vent.rotation.y=-a;}
  part(ship,new T.CylinderGeometry(.16,.19,.035,12),light,0,-.18,0);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+Math.PI/6;
    const points=[new T.Vector3(.43*Math.cos(a),.197,.43*Math.sin(a)),new T.Vector3(.57*Math.cos(a),.125,.57*Math.sin(a)),new T.Vector3(.57*Math.cos(b),.125,.57*Math.sin(b)),new T.Vector3(.43*Math.cos(b),.197,.43*Math.sin(b))];
    const g=new T.BufferGeometry().setFromPoints(points);g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
    part(ship,g,i%3===0?light:panel,0,0,0);
    const seam=new T.Line(new T.BufferGeometry().setFromPoints([...points,points[0]]),new T.LineBasicMaterial({color:0x46dce8,transparent:true,opacity:.38}));seam.userData.ufoSeam=true;ship.add(seam);
  }
  const beam=new T.Group();root.add(beam);
  const shaft=part(beam,new T.CylinderGeometry(.055,.055,1,16),core,0,-.5,0);
  const glow=part(beam,new T.CylinderGeometry(.105,.105,1,16),halo,0,-.5,0);
  const ringMat=new T.MeshBasicMaterial({color:0x00ffdb,transparent:true,opacity:1,depthWrite:false});
  const ring=part(beam,new T.TorusGeometry(.23,.027,8,12),ringMat,0,0,0);ring.rotation.x=Math.PI/2;
  const ringGlow=part(beam,new T.TorusGeometry(.23,.052,8,12),halo,0,0,0);ringGlow.rotation.x=Math.PI/2;
  let wasFiring=false;
  const animate=(time:number)=>{
    const t=((time%3.6)+3.6)%3.6,theme=themes[activeTheme];
    hull.color.setHex((activeTheme>=8&&activeTheme<=9)?0x30363c:theme.housing);panel.color.setHex((activeTheme>=8&&activeTheme<=9)?0x42494e:theme.top);hull.metalness=panel.metalness=(activeTheme>=8&&activeTheme<=9)?.28:.65;hull.roughness=panel.roughness=(activeTheme>=8&&activeTheme<=9)?.48:.32;light.color.setHex(theme.accent);halo.color.setHex(theme.accent);ringMat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.55);
    ship.children.forEach(child=>{if(child instanceof T.Line&&child.userData.ufoSeam&&child.material instanceof T.LineBasicMaterial){child.material.color.setHex(theme.accent);child.material.opacity=(activeTheme>=8&&activeTheme<=9)?.38:.65;}});
    const arrival=1-Math.pow(1-T.MathUtils.clamp(time/.65,0,1),3);
    ship.position.set(2.8*(1-arrival),1.48+2.2*(1-arrival)+Math.sin(time*2.8)*.055*arrival,-3.5*(1-arrival));ship.rotation.y=time*.55;ship.rotation.z=-.35*(1-arrival);
    const firing=time>=.85&&t>=.85&&t<1.95;
    if(time<=0)wasFiring=false;
    if(firing&&!wasFiring){wasFiring=true;playSound('portal');}
    const strength=firing?Math.min(T.MathUtils.smoothstep(t,.85,1.02),1-T.MathUtils.smoothstep(t,1.79,1.95)):0;
    beam.visible=strength>.001;beam.position.y=ship.position.y-.19;
    const len=beam.position.y*strength;
    for(const m of [shaft,glow]){m.scale.y=Math.max(.001,len);m.position.y=-len/2;}
    const pulse=T.MathUtils.clamp((t-.85)/.94,0,1);
    ring.position.y=ringGlow.position.y=-Math.max(0,pulse)*len;
    ring.scale.setScalar(.85+Math.max(0,pulse)*.55);ringGlow.scale.copy(ring.scale);
    ringMat.opacity=Math.sin(Math.PI*pulse)*strength;ring.visible=ringGlow.visible=pulse>0&&pulse<1;halo.opacity=.22*strength;
  };
  animate(0);return {root,animate};
}
