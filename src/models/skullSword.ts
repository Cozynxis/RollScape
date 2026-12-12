import * as T from 'three';
import { part, themes, activeTheme, halloweenFaceTexture } from '../main';

export function makeSkullSword(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const bone=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const metal=new T.MeshStandardMaterial({metalness:.65,roughness:.32,flatShading:true});
 const grip=new T.MeshStandardMaterial({roughness:.7});
 const skull=new T.Group();root.add(skull);skull.position.y=.36;skull.rotation.set(-.18, .18, -.23);
 const profile=[new T.Vector2(.19,-.24),new T.Vector2(.28,-.15),new T.Vector2(.34,.02),new T.Vector2(.33,.19),new T.Vector2(.24,.30),new T.Vector2(0,.35)];
 const shapes:number[][][]=[[[-.25,.12],[-.20,.20],[-.10,.20],[-.055,.12],[-.09,.025],[-.20,.025]],[[.25,.12],[.20,.20],[.10,.20],[.055,.12],[.09,.025],[.20,.025]],[[-.045,-.065],[.045,-.065],[0,.015]]];
 part(skull,new T.LatheGeometry(profile,16),bone,0,0,0);
 const jawMat=new T.MeshStandardMaterial({roughness:.72});
 part(skull,new T.BoxGeometry(.37,.13,.28),jawMat,0,-.25,.075);
 for(let i=0;i<6;i++)part(skull,new T.BoxGeometry(.047,.075,.075),jawMat,(i-2.5)*.056,-.18,.225);
 const sword=new T.Group();root.add(sword);sword.position.set(.03,.61,0);sword.rotation.z=-.20;
 part(sword,new T.BoxGeometry(.105,.49,.035),metal,0,.19,0);
 part(sword,new T.BoxGeometry(.26,.055,.075),metal,0,.45,0);
 part(sword,new T.CylinderGeometry(.035,.035,.19,8),grip,0,.57,0);
 part(sword,new T.OctahedronGeometry(.065),metal,0,.69,0);
 let painted=-1;
 const animate=(_time:number)=>{const theme=themes[activeTheme],h=activeTheme===10||activeTheme===11;const c=new T.Color(h?0xe9e5d9:theme.top);if(activeTheme===11)c.setHex(0xdddddd);jawMat.color.copy(c);metal.color.setHex(h?0xa9a9bb:theme.accent);if(activeTheme===11)metal.color.setHex(0xaaaaaa);grip.color.setHex(h?0x333333:theme.housing);if(painted!==activeTheme){bone.map?.dispose();bone.map=halloweenFaceTexture(profile,16,shapes,c,new T.Color(h?0x080808:theme.housing));bone.needsUpdate=true;painted=activeTheme;}};
 animate(0);return {root,animate};
}
