import * as T from 'three';
import { part, themes, activeTheme, halloweenFaceTexture } from '../main';

export function makePumpkin(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const body=new T.Group();root.add(body);
 const skin=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const stem=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const cut=new T.MeshStandardMaterial({roughness:.8});
 const glow=new T.MeshStandardMaterial({emissiveIntensity:.65,roughness:.5});
 const profile=[new T.Vector2(0,0),new T.Vector2(.29,.025),new T.Vector2(.40,.14),new T.Vector2(.44,.34),new T.Vector2(.38,.56),new T.Vector2(.27,.65),new T.Vector2(0,.66)];
 part(body,new T.LatheGeometry(profile,12),skin,0,0,0);
 const stalk=part(body,new T.CylinderGeometry(.065,.085,.20,5),stem,0,.72,0);stalk.rotation.z=-.20;
 const shapes:number[][][]=[];function face(points:number[][]){shapes.push(points);}let paintedTheme=-1;
 face([[-.28,.46],[-.075,.38],[-.19,.30]]);
 face([[.28,.46],[.075,.38],[.19,.30]]);
 face([[-.045,.255],[.045,.255],[0,.325]]);
 face([[-.29,.245],[-.18,.18],[-.11,.225],[0,.165],[.11,.225],[.18,.18],[.29,.245],[.25,.13],[.15,.105],[.10,.15],[0,.105],[-.10,.15],[-.15,.105],[-.25,.13]]);
 const animate=(time:number)=>{
  const gray=activeTheme===11,halloween=activeTheme===10,theme=themes[activeTheme];skin.color.setHex(gray?0x777777:halloween?0xb6532b:theme.body);stem.color.setHex(gray?0x555555:halloween?0x39712c:theme.green);cut.color.setHex(gray?0x333333:halloween?0x754321:theme.housing);glow.color.setHex(gray?0xffffff:halloween?0xffe16a:theme.accent);glow.emissive.copy(glow.color);if(paintedTheme!==activeTheme){skin.map?.dispose();skin.map=halloweenFaceTexture(profile,12,shapes,skin.color,glow.color,cut.color);skin.needsUpdate=true;paintedTheme=activeTheme;}skin.color.setHex(0xffffff);
  const t=((time%2.6)+2.6)%2.6,p=T.MathUtils.clamp((t-.35)/.8,0,1);
  body.position.y=.48*4*p*(1-p);
  const squash=.10*Math.sin(Math.PI*T.MathUtils.clamp((t-1.15)/.20,0,1));
  body.scale.set(1+squash*.5,1-squash,1+squash*.5);
 };
 animate(0);return {root,animate};
}
