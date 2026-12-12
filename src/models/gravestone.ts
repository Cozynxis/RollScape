import * as T from 'three';
import { part, themes, beveledBlock, activeTheme } from '../main';

export function makeGravestone(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const stone=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const rim=new T.MeshStandardMaterial({roughness:.52});
 const cross=new T.MeshStandardMaterial({roughness:.6});
 function slab(w:number,h:number,d:number,cut:number,bevel:number,mat:T.Material,y:number,z:number){
 const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h-cut);sh.lineTo(w/2-cut,h);sh.lineTo(-w/2+cut,h);sh.lineTo(-w/2,h-cut);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1});g.translate(0,0,-d/2+bevel);return part(root,g,mat,0,y,z);
 }
 part(root,beveledBlock(.56,.075,.025),rim,0,0,0);
 part(root,beveledBlock(.46,.095,.025),stone,0,.075,0);
 slab(.36,.88,.25,.085,.025,stone,.17,0);
 slab(.30,.79,.035,.065,.008,rim,.205,.135);
 slab(.265,.75,.018,.055,.005,stone,.225,.155);
 part(root,new T.BoxGeometry(.045,.23,.012),cross,0,.66,.173);
 part(root,new T.BoxGeometry(.14,.045,.012),cross,0,.705,.173);
 for(const [x,z,k] of [[-.31,.23,0],[.30,.20,1],[-.26,-.22,2],[.34,-.16,3],[-.12,.34,4]]){
 const rock=part(root,new T.DodecahedronGeometry(.075+(k%2)*.018,0),stone,x,.045,z);rock.scale.set(1,.55,.75);rock.rotation.y=k*1.7;
 }
 const animate=(_time:number)=>{const theme=themes[activeTheme];stone.color.setHex(activeTheme===10?0x515778:activeTheme===11?0x777777:theme.body);rim.color.setHex(activeTheme===10?0x777da0:activeTheme===11?0xaaaaaa:theme.top);cross.color.setHex(activeTheme===10||activeTheme===11?0xeeeeee:theme.accent);};
 animate(0);return {root,animate};
}
