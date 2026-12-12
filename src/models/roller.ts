import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeRoller(parent:T.Group){
 const root=new T.Group();parent.add(root);const wheel=new T.Group();root.add(wheel);wheel.position.y=.43;
 const rubber=new T.MeshStandardMaterial({roughness:.7,flatShading:true}),hub=new T.MeshStandardMaterial({roughness:.38,metalness:.3,flatShading:true}),glow=new T.MeshBasicMaterial({side:T.DoubleSide});
 const rimMat=new T.MeshStandardMaterial({metalness:.65,roughness:.27,flatShading:true});
 const classic=new T.Group(),spaceParts=new T.Group();wheel.add(classic,spaceParts);
 function disc(group:T.Group,r:number,d:number,mat:T.Material,z=0){const m=part(group,new T.CylinderGeometry(r,r,d,12),mat,0,0,z);m.rotation.x=Math.PI/2;}
 disc(classic,.43,.38,rubber);disc(spaceParts,.43,.40,hub);
 for(let i=0;i<12;i++){const angle=i*Math.PI/6;const panel=part(spaceParts,new T.BoxGeometry(.195,.035,.32),rimMat,Math.sin(angle)*.416,Math.cos(angle)*.416,0);panel.rotation.z=-angle;}

 for(let i=0;i<12;i++){const a=i*Math.PI/6;const m=part(classic,new T.BoxGeometry(.17,.035,.32),hub,Math.sin(a)*.416,Math.cos(a)*.416,0);m.rotation.z=-a;}
 for(const sign of [-1,1]){disc(classic,.35,.035,hub,sign*.20);disc(classic,.15,.045,rubber,sign*.23);disc(spaceParts,.35,.035,rubber,sign*.21);
 part(spaceParts,new T.TorusGeometry(.402,.031,6,12),glow,0,0,sign*.24);
 part(spaceParts,new T.TorusGeometry(.35,.035,6,12),rimMat,0,0,sign*.245);
 part(spaceParts,new T.TorusGeometry(.285,.019,6,12),glow,0,0,sign*.255);
 for(let i=0;i<3;i++){const shape=new T.Shape();shape.moveTo(0,0);shape.bezierCurveTo(.15,-.09,.29,.03,.24,.17);shape.bezierCurveTo(.20,.05,.08,.08,.025,.13);shape.bezierCurveTo(-.04,.10,-.06,.035,0,0);shape.closePath();const blade=part(spaceParts,new T.ShapeGeometry(shape,16),glow,0,0,sign*.265);blade.rotation.z=i*Math.PI*2/3;}}
 const animate=(time:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);classic.visible=!space;spaceParts.visible=space;rubber.color.setHex(space?(activeTheme===9?0x142344:0x102b29):0x55514d);hub.color.setHex(space?(activeTheme===9?0x4168b5:0x146b65):theme.top);glow.color.setHex(space?(activeTheme===9?0x83baff:0x62ffe0):theme.accent);hub.metalness=space?.55:.15;rimMat.color.setHex(activeTheme===9?0x9aaecb:0x237d75);const p=(1-Math.cos(time*Math.PI/1.40))*.5;root.position.x=-2+4*p;wheel.rotation.z=-4*p/.43;};
 animate(0);return {root,animate};
}
