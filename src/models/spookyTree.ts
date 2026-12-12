import * as T from 'three';
import { part, themes, activeTheme, halloweenFaceTexture } from '../main';

export function makeSpookyTree(parent:T.Group){
 const root=new T.Group();parent.add(root);const body=new T.Group();root.add(body);
 const bark=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const branchMat=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const inside=new T.MeshStandardMaterial({roughness:.9,flatShading:true});
 const face=new T.MeshBasicMaterial();
 const profile=[new T.Vector2(.39,0),new T.Vector2(.34,.32),new T.Vector2(.29,.76),new T.Vector2(.34,1.14),new T.Vector2(.39,1.43),new T.Vector2(.27,1.43),new T.Vector2(.22,1.12)];
 const geo=new T.LatheGeometry(profile,10);const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>1.4){const k=Math.round(Math.atan2(pos.getX(i),pos.getZ(i))*5/Math.PI);pos.setY(i,1.43+(k%2===0?.23:-.09)+.035*Math.sin(k*2));}
 geo.computeVertexNormals();part(body,geo,bark,0,0,0);bark.side=T.DoubleSide;
 part(body,new T.CylinderGeometry(.22,.22,.025,10),inside,0,1.10,0);
 function branch(a:T.Vector3,b:T.Vector3,w:number){const d=b.clone().sub(a);const m=part(body,new T.CylinderGeometry(w*.72,w,d.length()+.025,5),branchMat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 for(const side of [-1,1]){
 const points=[[.25,.48],[.40,.57],[.47,.72],[.48,.89],[.43,1.00]].map(([x,y])=>new T.Vector3(side*x,y,0));
 for(let i=1;i<points.length;i++)branch(points[i-1],points[i],.105-i*.012);
 branch(points[2],new T.Vector3(side*.35,.79,.10),.065);
 branch(new T.Vector3(side*.35,.79,.10),new T.Vector3(side*.31,.91,.11),.043);
 branch(points[3],new T.Vector3(side*.38,1.02,-.07),.05);
 branch(new T.Vector3(side*.38,1.02,-.07),new T.Vector3(side*.30,.99,-.07),.028);
 }
 const shapes:number[][][]=[[[-.245,1.06],[-.17,.95],[-.045,.93],[-.13,.98]],[[.245,1.06],[.17,.95],[.045,.93],[.13,.98]],[[-.23,.81],[-.16,.71],[-.095,.77],[0,.70],[.095,.77],[.16,.71],[.23,.81],[.22,.65],[.15,.69],[.085,.61],[0,.66],[-.085,.61],[-.15,.69],[-.22,.65]]];
 let painted=-1;
 const animate=(t:number)=>{const theme=themes[activeTheme],gray=activeTheme===11;const c=new T.Color(activeTheme===10?0x50547e:gray?0x555555:theme.wood);face.color.setHex(activeTheme===10?0x80c51c:gray?0xeeeeee:theme.accent);branchMat.color.copy(c);inside.color.copy(c).multiplyScalar(.45);if(painted!==activeTheme){bark.map?.dispose();bark.map=halloweenFaceTexture(profile,10,shapes,c,face.color);bark.needsUpdate=true;painted=activeTheme;}body.scale.y=.035+.965*T.MathUtils.clamp((t-.18)/.16,0,1);};
 animate(0);return {root,animate};
}
