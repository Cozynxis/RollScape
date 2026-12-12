import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeWitchCauldron(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const pot=new T.MeshStandardMaterial({roughness:.48,flatShading:true});
 const rim=new T.MeshStandardMaterial({roughness:.38});
 const liquid=new T.MeshStandardMaterial({roughness:.22,emissiveIntensity:.65});
 const iris=new T.MeshStandardMaterial({roughness:.35});
 const white=new T.MeshStandardMaterial({color:0xffffff,flatShading:true});
 const pupil=new T.MeshBasicMaterial({color:0x101018});
 const profile=[new T.Vector2(0,0),new T.Vector2(.24,0),new T.Vector2(.36,.12),new T.Vector2(.44,.35),new T.Vector2(.38,.57),new T.Vector2(.40,.65),new T.Vector2(.32,.65),new T.Vector2(.30,.48)];
 part(root,new T.LatheGeometry(profile,10),pot,0,0,0);
 const lip=part(root,new T.TorusGeometry(.36,.055,5,10),rim,0,.65,0);lip.rotation.x=Math.PI/2;
 part(root,new T.CylinderGeometry(.32,.32,.025,10),liquid,0,.60,0);
 const bubbleMat=new T.MeshStandardMaterial({roughness:.22,transparent:true,opacity:.8,emissiveIntensity:.35});
 const bubbles=Array.from({length:7},(_,i)=>part(root,new T.IcosahedronGeometry(.045+(i%3)*.015,1),bubbleMat,0,.61,0));
 const eye=new T.Group();root.add(eye);
 part(eye,new T.IcosahedronGeometry(.20,1),white,0,0,0);
 part(eye,new T.SphereGeometry(.125,10,6),iris,0,0,.115);
 part(eye,new T.SphereGeometry(.066,8,5),pupil,0,0,.212);
 const animate=(t:number)=>{const theme=themes[activeTheme],gray=activeTheme===11,h=activeTheme===10;pot.color.setHex(gray?0x555555:h?0x225d65:theme.housing);rim.color.setHex(gray?0x999999:h?0x36b8bf:theme.top);liquid.color.setHex(gray?0xdddddd:h?0x16e9d8:theme.accent);liquid.emissive.copy(liquid.color);iris.color.copy(liquid.color);bubbleMat.color.copy(liquid.color);bubbleMat.emissive.copy(liquid.color);
 const time=Math.max(0,t)%4.4;
 const ease=(a:number,b:number)=>T.MathUtils.smoothstep(time,a,b);
 bubbles.forEach((bubble,i)=>{const p=((time+i*.117)% .72)/.72;const angle=i*2.399;const radius=.08+(i%3)*.065;bubble.visible=time<1.05&&p<.92;bubble.position.set(Math.cos(angle)*radius,.60+p*.26,Math.sin(angle)*radius);bubble.scale.setScalar(Math.max(.01,Math.sin(p*Math.PI)*1.25));});
 const rise=ease(.85,1.07),sink=ease(3.75,4.12);
 eye.visible=time>=.85&&time<4.12;
 eye.position.set(0,.37+.86*rise-.86*sink+.045*Math.sin(Math.PI*ease(1.07,1.30)),0);
 eye.rotation.y=-.82*ease(1.35,1.58)+1.64*ease(1.90,2.18)-.82*ease(2.55,2.82);
 eye.rotation.x=.12*ease(1.35,1.58)-.24*ease(1.90,2.18)+.12*ease(2.55,2.82);};
 animate(0);return {root,animate};
}
