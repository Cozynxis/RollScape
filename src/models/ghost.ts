import * as T from 'three';
import { part, themes, activeTheme, halloweenFaceTexture } from '../main';

export function makeGhost(parent:T.Group){
 const root=new T.Group();parent.add(root);const body=new T.Group();root.add(body);
 const white=new T.MeshStandardMaterial({color:0xffffff,emissive:0xdedaff,emissiveIntensity:.35,roughness:.7,flatShading:true});
 const black=new T.MeshBasicMaterial({color:0x111019,side:T.DoubleSide});
 const profile=[new T.Vector2(.43,0),new T.Vector2(.35,.25),new T.Vector2(.28,.48),new T.Vector2(.33,.85),new T.Vector2(.32,1.08),new T.Vector2(.25,1.24),new T.Vector2(.13,1.32),new T.Vector2(0,1.34)];
 const g=new T.LatheGeometry(profile,16);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<.01)p.setY(i,Math.round(Math.atan2(p.getX(i),p.getZ(i))*8/Math.PI)%2===0?-.19:.08);g.computeVertexNormals();part(body,g,white,0,0,0);const armMat=white.clone();
 const arms:T.Group[]=[];for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.29,.83,0);body.add(arm);arms.push(arm);const shoulder=part(arm,new T.IcosahedronGeometry(.17,1),armMat,side*.12,0,0);shoulder.scale.set(1,1.2,.8);const hand=part(arm,new T.ConeGeometry(.17,.38,5),armMat,side*.15,-.17,0);hand.rotation.z=Math.PI;}
 const shapes:number[][][]=[];function face(points:number[][]){shapes.push(points);}let paintedTheme=-1;
 face([[-.20,.85],[-.15,.90],[-.08,.87],[-.025,.79],[-.14,.79]]);
 face([[.20,.85],[.15,.90],[.08,.87],[.025,.79],[.14,.79]]);
 face([[-.20,.76],[-.13,.69],[-.09,.73],[-.045,.67],[0,.73],[.045,.67],[.09,.73],[.13,.69],[.20,.76],[.18,.59],[.10,.52],[.05,.55],[0,.50],[-.05,.55],[-.10,.52],[-.18,.59]]);
 const animate=(t:number)=>{body.position.y=.23+.10*Math.sin(t*3);arms[0].rotation.z=.15+.18*Math.sin(t*3);arms[1].rotation.z=-arms[0].rotation.z;const halloween=activeTheme===10||activeTheme===11,theme=themes[activeTheme];white.color.setHex(halloween?0xffffff:theme.top);white.emissive.setHex(halloween?0xffffff:theme.accent);black.color.setHex(halloween?0x000000:theme.housing);if(paintedTheme!==activeTheme){white.map?.dispose();white.emissiveMap?.dispose();white.map=halloweenFaceTexture(profile,16,shapes,white.color,black.color);white.emissiveMap=halloweenFaceTexture(profile,16,shapes,new T.Color(0xffffff),new T.Color(0x000000));white.needsUpdate=true;paintedTheme=activeTheme;}armMat.color.copy(white.color);armMat.emissive.copy(white.emissive);white.color.setHex(0xffffff);};animate(0);return {root,animate};
}
