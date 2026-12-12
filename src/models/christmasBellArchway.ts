import * as T from 'three';
import { part, hammerHead, themes, activeTheme } from '../main';

export function makeChristmasBellArchway(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const green=new T.MeshStandardMaterial({roughness:.78,flatShading:true});
 const trim=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const ribbon=new T.MeshStandardMaterial({roughness:.85,flatShading:true,side:T.DoubleSide});
 const red=new T.MeshStandardMaterial({roughness:.7,flatShading:true});
 const gold=new T.MeshStandardMaterial({roughness:.55,metalness:.18,flatShading:true});
 const inner=new T.MeshStandardMaterial({color:0x79501c,roughness:.85,side:T.DoubleSide});
 for(const x of [-1,1]){
  part(root,hammerHead(.84,.12,.84,.035),green,x,.06,0);
  part(root,hammerHead(.70,.32,.70,.045),green,x,.26,0);
  part(root,hammerHead(.79,.09,.79,.025),trim,x,.455,0);
  part(root,hammerHead(.61,.13,.61,.025),green,x,.55,0);
  part(root,hammerHead(.67,.065,.67,.018),trim,x,.645,0);
 }
 const path=new T.CurvePath<T.Vector3>();
 path.add(new T.LineCurve3(new T.Vector3(-1,.66,0),new T.Vector3(-1,1.98,0)));
 const pts=[];for(let i=0;i<=24;i++){const a=Math.PI-i*Math.PI/24;pts.push(new T.Vector3(Math.cos(a),1.98+Math.sin(a),0));}
 for(let i=1;i<pts.length;i++)path.add(new T.LineCurve3(pts[i-1],pts[i]));
 path.add(new T.LineCurve3(new T.Vector3(1,1.98,0),new T.Vector3(1,.66,0)));
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=128;
 const ctx=canvas.getContext('2d')!;
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapT=T.RepeatWrapping;
 const candy=new T.MeshStandardMaterial({map:texture,roughness:.75,flatShading:true});
 part(root,new T.TubeGeometry(path,112,.155,10,false),candy,0,0,0);
 for(const side of [-1,1]){
  const lower=part(root,new T.CylinderGeometry(.169,.169,.13,10),ribbon,side,1.68,0);
  lower.rotation.z=0;
  const upper=part(root,new T.CylinderGeometry(.17,.17,.13,10),trim,side*.94,2.32,0);upper.rotation.z=-side*.36;
 }
 function polygon(points:number[][],depth:number,mat:T.Material,x:number,y:number,z:number){
  const shape=new T.Shape();points.forEach((p,i)=>i?shape.lineTo(p[0],p[1]):shape.moveTo(p[0],p[1]));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});geo.translate(0,0,-depth/2);
  return part(root,geo,mat,x,y,z);
 }
 for(const side of [-1,1]){
  const wing=polygon([[0,-.08],[.65,-.28],[.65,.34],[0,.10]],.14,green,0,3.04,.17);wing.scale.x=side;
  const fold=polygon([[0,-.07],[.42,-.22],[.42,.30],[0,.10]],.10,trim,0,3.04,.25);fold.scale.x=side;
  const tail=polygon([[.04,0],[.25,-.43],[.37,-.34],[.49,-.40],[.21,.04]],.055,ribbon,0,2.95,.10);tail.scale.x=side;
  part(root,new T.IcosahedronGeometry(.125,0),red,side*.14,3.24,.32);
  const sideTail=polygon([[0,0],[.12,-.30],[.21,-.24],[.27,-.32],[.19,0]],.045,ribbon,side*.98,1.65,.13);sideTail.scale.x=side;
 }
 part(root,hammerHead(.20,.24,.18,.025),green,0,3.04,.27);
 const pivot=new T.Group();root.add(pivot);pivot.position.set(0,2.91,0);
 part(pivot,new T.CylinderGeometry(.025,.025,.14,8),inner,0,-.07,0);
 const profile=[[0,-.14],[.13,-.19],[.24,-.31],[.30,-.46],[.30,-.77],[.36,-.87],[.39,-.91],[.32,-.91],[.26,-.80],[.24,-.48],[.10,-.23],[0,-.20]].map(p=>new T.Vector2(p[0],p[1]));
 part(pivot,new T.LatheGeometry(profile,10),gold,0,0,0);
 part(pivot,new T.CylinderGeometry(.308,.32,.035,10),red,0,-.77,0);
 const clapper=new T.Group();pivot.add(clapper);clapper.position.y=-.43;
 part(clapper,new T.CylinderGeometry(.035,.035,.49,8),inner,0,-.245,0);
 part(clapper,new T.IcosahedronGeometry(.115,0),red,0,-.55,0);
 let lastTheme=-1;
 function animate(time:number){
  if(lastTheme!==activeTheme){
   lastTheme=activeTheme;const theme=themes[activeTheme],christmas=activeTheme===3||activeTheme===12||activeTheme===13;
   green.color.setHex(christmas?(activeTheme===12?0x43a52e:0x27851c):theme.green);trim.color.setHex(christmas?(activeTheme===12?0x76ce45:0x58b32c):theme.top);ribbon.color.setHex(christmas?(activeTheme===12?0x328c39:0x196c28):theme.green).multiplyScalar(christmas?1:.75);
   red.color.setHex(christmas?0xd94430:theme.accent);gold.color.setHex(christmas?(activeTheme===12?0xf3bd43:0xe1b45a):theme.base);
   ctx.fillStyle=christmas?'#fff5df':'#'+new T.Color(theme.top).getHexString();ctx.fillRect(0,0,2048,128);
   ctx.fillStyle=christmas?'#d94b30':'#'+new T.Color(theme.accent).getHexString();
   for(let x=-128;x<2176;x+=128){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+58,0);ctx.lineTo(x+186,128);ctx.lineTo(x+128,128);ctx.closePath();ctx.fill();}
   texture.needsUpdate=true;
  }
  const t=((time%4.5)+4.5)%4.5-.55;
  const envelope=t>0?Math.min(1,t/.22)*Math.max(0,1-t/3.3):0;
  pivot.rotation.x=Math.sin(Math.max(0,t)*Math.PI*2/1.05)*.48*envelope;
  clapper.rotation.x=-Math.sin(Math.max(0,t)*Math.PI*2/1.05-.35)*.19*envelope;
 }
 animate(0);return {root,animate};
}
