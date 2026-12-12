import * as T from 'three';
import { pulseMaterial, part, themes, beveledBlock, activeTheme } from '../main';

export function makeJumpPad(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const base=new T.MeshStandardMaterial({roughness:.48,metalness:.2});
 const surface=new T.MeshStandardMaterial({roughness:.36,metalness:.15,emissiveIntensity:.24});
 const accent=new T.MeshBasicMaterial();
 const arrowWhite=new T.MeshBasicMaterial({color:0xffffff});
 const arrowOutline=new T.MeshBasicMaterial({color:0x101923});
 part(root,beveledBlock(.96,.075,.025),base,0,0,0);
 part(root,beveledBlock(.83,.035,.012),surface,0,.075,0);
 for(const x of [-.40,.40])part(root,new T.BoxGeometry(.035,.015,.70),accent,x,.118,0);
 for(const z of [-.19,.15]){
 const shape=new T.Shape();shape.moveTo(-.30,-.12);shape.lineTo(0,.16);shape.lineTo(.30,-.12);shape.lineTo(.17,-.12);shape.lineTo(0,.025);shape.lineTo(-.17,-.12);shape.closePath();
 const outline=part(root,new T.ShapeGeometry(shape),arrowOutline,0,.119,z);outline.rotation.x=-Math.PI/2;outline.scale.set(1.13,1.15,1);
 const mark=part(root,new T.ShapeGeometry(shape),arrowWhite,0,.122,z);mark.rotation.x=-Math.PI/2;
 }
 const flashMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
 const flash=part(root,new T.PlaneGeometry(.85,.85),flashMat,0,.125,0);flash.rotation.x=-Math.PI/2;
 const animate=(age:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);base.color.setHex(space?(activeTheme===9?0x253750:0x183e40):theme.housing);surface.color.copy(pulseMaterial.color);surface.emissive.copy(pulseMaterial.color);accent.color.setHex(space?theme.accent:0xffffff);base.metalness=space?.55:.15;flashMat.opacity=age>=0&&age<.24?.85*Math.pow(1-age/.24,2):0;flash.visible=flashMat.opacity>0;};
 animate(-1);return {root,animate};
}
