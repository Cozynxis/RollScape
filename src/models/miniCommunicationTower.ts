import * as T from 'three';
import { playSound, part, themes, beveledBlock, activeTheme } from '../main';

export function makeMiniCommunicationTower(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const body=new T.MeshStandardMaterial({roughness:.48,flatShading:true});
  const frame=new T.MeshStandardMaterial({roughness:.38,flatShading:true});
  const orbMat=new T.MeshStandardMaterial({roughness:.32,flatShading:true,emissiveIntensity:.35});
  const pulseMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
  part(root,beveledBlock(.70,.14,.045),frame,0,0,0);
  part(root,beveledBlock(.60,.09,.025),body,0,.14,0);
  part(root,new T.CylinderGeometry(.085,.085,1.45,4),body,0,.91,0);
  // Broad, faceted hollow collars, tapering toward the top.
  for(const [radius,y] of [[.46,.60],[.385,.99],[.32,1.36]]){
    const profile=[[radius*.52,-.065],[radius*.80,-.065],[radius,.015],[radius*.80,.13],[radius*.52,.13],[radius*.70,.015],[radius*.52,-.065]].map(([x,h])=>new T.Vector2(x,h));
    const collar=part(root,new T.LatheGeometry(profile,6),frame,0,y,0);
    collar.rotation.y=Math.PI/6;
  }
  const orb=part(root,new T.IcosahedronGeometry(.225,1),orbMat,0,1.76,0);
  const pulse=part(root,new T.TorusGeometry(.43,.032,8,48),pulseMat,0,1.6,0);pulse.rotation.x=Math.PI/2;
  let played=false;
  const animate=(time:number)=>{
    const t=((time%3.2)+3.2)%3.2,theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);
    body.color.setHex(space?0x173b4c:theme.housing);
    frame.color.setHex(space?0x597781:activeTheme===3?theme.top:0xf4f4f4);
    orbMat.color.setHex(theme.accent);orbMat.emissive.setHex(theme.accent);
    body.metalness=space?.48:0;frame.metalness=space?.55:0;frame.roughness=space?.24:.38;body.roughness=space?.32:.48;
    const p=T.MathUtils.clamp((t-.65)/1.15,0,1);
    pulse.visible=p>0&&p<1;pulse.position.y=1.65-p*1.35;pulse.scale.setScalar(.45+.60*p);
    pulseMat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.6);pulseMat.opacity=Math.min(1,Math.sin(Math.PI*p)*1.5);
    orbMat.emissiveIntensity=.25+.65*Math.sin(Math.PI*p);
    orb.scale.setScalar(1+.04*Math.sin(Math.PI*p));
    if(time<=0)played=false;
    if(time>=.65&&!played){played=true;playSound('morse');}
  };
  animate(0);return {root,animate};
}
