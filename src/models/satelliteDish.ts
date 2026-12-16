import * as T from 'three';
import { playSound, trim, part, themes, beveledBlock, activeTheme } from '../main';

export function makeSatelliteDish(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const metal=new T.MeshStandardMaterial({metalness:.45,roughness:.36,flatShading:true});
  const trim=new T.MeshStandardMaterial({metalness:.55,roughness:.28});
  const glow=new T.MeshBasicMaterial();
  part(root,beveledBlock(.76,.15,.055),metal,0,0,0);
  part(root,new T.CylinderGeometry(.24,.32,.24,8),trim,0,.25,0);
  part(root,new T.CylinderGeometry(.13,.19,.38,8),metal,0,.53,0);
  const swivel=new T.Group();root.add(swivel);swivel.position.y=.79;
  part(swivel,new T.SphereGeometry(.19,12,8),trim,0,0,0);
  const dish=new T.Group();swivel.add(dish);dish.rotation.x=Math.PI*.29;
  const profile=Array.from({length:13},(_,i)=>{const r=.43*i/12;return new T.Vector2(r,.18*(r/.43)**2);});
  const shell=metal.clone();shell.side=T.DoubleSide;
  part(dish,new T.LatheGeometry(profile,32),shell,0,.10,0);
  const rim=part(dish,new T.TorusGeometry(.43,.025,8,40),trim,0,.28,0);rim.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const p=new T.Vector3(Math.cos(a)*.35,.22,Math.sin(a)*.35),q=new T.Vector3(0,.48,0),d=q.clone().sub(p),c=p.clone().add(q).multiplyScalar(.5);const rod=part(dish,new T.CylinderGeometry(.018,.018,d.length(),8),trim,c.x,c.y,c.z);rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
  part(dish,new T.SphereGeometry(.075,12,8),glow,0,.48,0);
  const pulseMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
  const pulse=part(dish,new T.TorusGeometry(.35,.023,8,40),pulseMat,0,.48,0);pulse.rotation.x=Math.PI/2;
  let played=false;
  const animate=(time:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9),t=((time%3.2)+3.2)%3.2;
    swivel.rotation.y=time*Math.PI/2;
    metal.color.setHex(space?(activeTheme===9?0x26374a:0x303b40):theme.housing);shell.color.setHex(space?(activeTheme===9?0x496580:0x486367):theme.top);trim.color.setHex(space?(activeTheme===9?0x7898b4:0x648487):theme.base);
    glow.color.setHex(theme.accent);pulseMat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.45);
    const p=T.MathUtils.clamp((t-.65)/1.15,0,1);pulse.visible=p>0&&p<1;pulse.position.y=.48+p*.95;pulse.scale.setScalar(.2+1.15*p);pulseMat.opacity=Math.min(1,Math.sin(Math.PI*p)*1.5);
    if(time<=0)played=false;
    if(time>=.65&&!played){played=true;playSound('morse');}
  };animate(0);return {root,animate};
}
