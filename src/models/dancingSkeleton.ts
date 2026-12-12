import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeDancingSkeleton(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const bone=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const hat=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const darkFace=new T.MeshBasicMaterial({color:0x08080d});
 const pelvis=new T.Group();root.add(pelvis);pelvis.position.y=.69;
 const torso=new T.Group();pelvis.add(torso);
 const head=new T.Group();torso.add(head);head.position.y=.61;
 function block(g:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:T.Material=bone){return part(g,new T.BoxGeometry(w,h,d),mat,x,y,z);}
 block(pelvis,.32,.16,.22,0,0,0);
 block(torso,.10,.55,.13,0,.27,0);
 for(let i=0;i<4;i++){const w=.31-i*.025;block(torso,w,.065,.18,0,.19+i*.09,0);block(torso,w*.7,.045,.045,0,.19+i*.09,.11);}
 const skull=part(head,new T.SphereGeometry(.24,8,6),bone,0,.15,0);skull.scale.set(1,1.05,.82);
 block(head,.32,.12,.27,0,-.015,.035);
 for(const side of [-1,1]){const eye=part(head,new T.CircleGeometry(.076,8),darkFace,side*.098,.18,.188);eye.rotation.y=side*.22;}
 const nose=part(head,new T.CircleGeometry(.036,3),darkFace,0,.085,.202);nose.rotation.z=Math.PI;
 for(let i=0;i<5;i++)block(head,.009,.045,.012,(i-2)*.048,-.015,.177,darkFace);
 const brim=part(head,new T.CylinderGeometry(.32,.33,.065,10),hat,0,.35,0);
 brim.scale.z=.85;
 part(head,new T.CylinderGeometry(.19,.235,.40,7),hat,0,.57,0);
 part(head,new T.CylinderGeometry(.205,.205,.055,7),hat,0,.40,0);
 const legs:{hip:T.Group;knee:T.Group;foot:T.Group}[]=[],arms:{shoulder:T.Group;elbow:T.Group}[]=[];
 for(const side of [-1,1]){
 const hip=new T.Group();hip.position.set(side*.105,-.05,0);pelvis.add(hip);
 block(hip,.075,.32,.075,0,-.16,0);
 const knee=new T.Group();knee.position.y=-.32;hip.add(knee);block(knee,.065,.30,.065,0,-.15,0);
 const foot=new T.Group();foot.position.y=-.30;knee.add(foot);block(foot,.19,.075,.20,side*.025,0,.05);legs.push({hip,knee,foot});
 const shoulder=new T.Group();shoulder.position.set(side*.18,.49,0);torso.add(shoulder);block(shoulder,.075,.26,.075,0,-.13,0);
 const elbow=new T.Group();elbow.position.y=-.26;shoulder.add(elbow);block(elbow,.065,.24,.065,0,-.12,0);block(elbow,.10,.09,.07,0,-.27,0);arms.push({shoulder,elbow});
 }
 const animate=(time:number)=>{
 const theme=themes[activeTheme],halloween=activeTheme===10||activeTheme===11;
 bone.color.setHex(halloween?0xffffff:theme.top);hat.color.setHex(activeTheme===10?0x353557:activeTheme===11?0x333333:theme.housing);darkFace.color.setHex(halloween?0x08080d:theme.housing);
 const t=Math.max(0,time),p=(start:number)=>T.MathUtils.smoothstep(t,start,start+.13);
 pelvis.scale.setScalar(Math.max(.001,p(.10)));torso.scale.setScalar(Math.max(.001,p(.26)));head.scale.setScalar(Math.max(.001,p(.48)));
 const dance=T.MathUtils.smoothstep(t,.65,.95),phase=Math.max(0,t-.65)*Math.PI*2/1.05;
 pelvis.position.y=.69+.055*dance*(1-Math.cos(phase*2));pelvis.position.x=.055*dance*Math.sin(phase);
 torso.rotation.z=.13*dance*Math.sin(phase);head.rotation.z=-.20*dance*Math.sin(phase+.5);head.rotation.y=.23*dance*Math.sin(phase*.5);
 legs.forEach(({hip,knee,foot},i)=>{const side=i===0?-1:1;hip.scale.setScalar(Math.max(.001,p(0)));hip.rotation.z=side*.65+.12*dance*Math.sin(phase+i*Math.PI);knee.rotation.z=-side*1.25+.15*dance*Math.sin(phase+i*Math.PI);foot.rotation.z=-hip.rotation.z-knee.rotation.z;});
 arms.forEach(({shoulder,elbow},i)=>{const side=i===0?-1:1;shoulder.scale.setScalar(Math.max(.001,p(.38)));shoulder.rotation.z=side*(1.15+.52*dance*Math.sin(phase+i*Math.PI));elbow.rotation.z=side*(.35+.55*dance*Math.cos(phase+i*Math.PI));});
 };
 animate(0);return {root,animate};
}
