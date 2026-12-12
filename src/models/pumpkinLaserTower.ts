import * as T from 'three';
import { playSound, part, themes, activeTheme, halloweenFaceTexture } from '../main';

export function makePumpkinLaserTower(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const stack=new T.Group();root.add(stack);
 const profile=[new T.Vector2(0,0),new T.Vector2(.29,.025),new T.Vector2(.40,.14),new T.Vector2(.44,.34),new T.Vector2(.38,.56),new T.Vector2(.27,.65),new T.Vector2(0,.66)];
 const skins:T.MeshStandardMaterial[]=[];
 const hatMat=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const band=new T.MeshStandardMaterial({roughness:.45});
 const faces:number[][][][]=[];
 let height=0;
 for(let i=0;i<3;i++){
 const scale=1-i*.12;
 const skin=new T.MeshStandardMaterial({roughness:.55,flatShading:true,emissiveIntensity:.65});skins.push(skin);
 const pumpkin=part(stack,new T.LatheGeometry(profile,12),skin,0,height,0);pumpkin.scale.setScalar(scale);
 faces.push([[[-.28,.46],[-.075,.38],[-.19,.30]],[[.28,.46],[.075,.38],[.19,.30]],[[-.045,.255],[.045,.255],[0,.325]],i===0?[[-.27,.24],[-.16,.17],[-.09,.22],[0,.16],[.09,.22],[.16,.17],[.27,.24],[.24,.12],[0,.095],[-.24,.12]]:i===1?[[-.26,.22],[-.13,.14],[0,.20],[.13,.14],[.26,.22],[.20,.10],[0,.14],[-.20,.10]]:[[-.25,.23],[-.13,.15],[0,.18],[.13,.15],[.25,.23],[.20,.12],[0,.10],[-.20,.12]]]);
 height+=.61*scale;
 }
 part(stack,new T.CylinderGeometry(.40,.44,.065,7),hatMat,0,height+.025,0);
 const hatGeo=new T.LatheGeometry([new T.Vector2(.25,0),new T.Vector2(.21,.12),new T.Vector2(.13,.33),new T.Vector2(.07,.49),new T.Vector2(.015,.57),new T.Vector2(0,.57)],7);
 const hp=hatGeo.attributes.position;for(let i=0;i<hp.count;i++){const y=hp.getY(i);hp.setX(i,hp.getX(i)+.21*Math.pow(y/.57,2));}hatGeo.computeVertexNormals();
 part(stack,hatGeo,hatMat,0,height+.05,0);
 part(stack,new T.CylinderGeometry(.235,.25,.075,7),band,0,height+.10,0);
 part(stack,new T.BoxGeometry(.09,.08,.025),band,0,height+.11,.24);
 const beam=new T.Group();root.add(beam);beam.position.set(0,.17,.35);
 const core=new T.MeshBasicMaterial({color:0xffffdf});
 const halo=new T.MeshBasicMaterial({color:0xffcb35,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending});
 for(const [radius,mat] of [[.055,core],[.105,halo]] as [number,T.Material][]){const m=part(beam,new T.CylinderGeometry(radius,radius,6,12),mat,0,0,3);m.rotation.x=Math.PI/2;}
 let painted=-1,wasFiring=false;
 const animate=(time:number)=>{
 const gray=activeTheme===11,h=activeTheme===10,theme=themes[activeTheme];const color=new T.Color(gray?0x777777:h?0x438e29:theme.body),light=new T.Color(gray?0xffffff:h?0xffe66a:theme.accent);
 if(painted!==activeTheme){skins.forEach((skin,i)=>{skin.map?.dispose();skin.emissiveMap?.dispose();skin.map=halloweenFaceTexture(profile,12,faces[i],color,light);skin.emissiveMap=halloweenFaceTexture(profile,12,faces[i],new T.Color(0),new T.Color(0xffffff));skin.emissive.copy(light);skin.needsUpdate=true;});painted=activeTheme;}
 hatMat.color.setHex(gray?0x555555:h?0x49436d:theme.housing);band.color.setHex(gray?0xaaaaaa:h?0x8c83ae:theme.top);core.color.setHex(gray?0xffffff:h?0xffffdf:theme.accent);halo.color.setHex(gray?0xdddddd:h?0xffcb35:theme.accent);
 const t=((time%4.5)+4.5)%4.5;const charge=T.MathUtils.smoothstep(t,.55,1.55);const firing=t>=1.55&&t<3.15;
 stack.scale.y=.035+.965*T.MathUtils.clamp((t-.12)/.22,0,1);
 stack.position.x=t>.55&&t<1.55?Math.sin(t*90)*.012*charge:0;
 skins[0].emissiveIntensity=.65+charge*(firing?1.8:.65);
 beam.visible=firing;const power=T.MathUtils.smoothstep(t,1.55,1.65)*(1-T.MathUtils.smoothstep(t,3.0,3.15));beam.scale.set(Math.max(.01,power),Math.max(.01,power),1);
 if(firing&&!wasFiring)playSound('explosion');wasFiring=firing;return firing;
 };
 animate(0);return {root,animate,beam};
}
