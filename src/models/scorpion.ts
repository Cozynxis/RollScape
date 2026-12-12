import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeScorpion(parent:T.Group) {
  const root=new T.Group();parent.add(root);
  const animal=new T.Group();root.add(animal);
  const shell=new T.MeshStandardMaterial({color:0xc67b32,roughness:.72,flatShading:true});
  const gold=shell.clone(), joint=shell.clone();
  const eye=new T.MeshStandardMaterial({color:0x171312,roughness:.25});
  const glint=new T.MeshStandardMaterial({color:0xfff3d4});
  const oval=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>{
    const mesh=part(p,new T.SphereGeometry(1,10,6),m,x,y,z);mesh.scale.set(a,b,c);return mesh;
  };
  const link=(p:T.Object3D,a:T.Vector3,b:T.Vector3,r:number,m:T.Material)=>{
    const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const mesh=part(p,new T.CylinderGeometry(r*.78,r,d.length(),7),m,mid.x,mid.y,mid.z);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return mesh;
  };
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  for(let i=0;i<5;i++)oval(animal,i%2?gold:shell,0,.24,-.24+i*.105,.25-i*.008,.14,.12);
  oval(animal,shell,0,.25,.29,.23,.16,.19);
  for(const side of [-1,1]){
    oval(animal,eye,side*.09,.33,.435,.048,.052,.037);
    oval(animal,glint,side*.09-.012,.35,.463,.012,.012,.009);
  }
  const legs:{pivot:T.Group;side:number;index:number}[]=[];
  const claws:{arm:T.Group;fingers:T.Group[];side:number}[]=[];
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const pivot=new T.Group();animal.add(pivot);pivot.position.set(side*.18,.22,-.25+i*.15);
      const knee=v(side*.19,.07,(i-1.5)*.045),foot=v(side*.32,-.20,(i-1.5)*.085);
      link(pivot,v(0,0,0),knee,.043,shell);oval(pivot,joint,knee.x,knee.y,knee.z,.045,.045,.045);
      link(pivot,knee,foot,.032,gold);legs.push({pivot,side,index:i});
    }
    const arm=new T.Group();animal.add(arm);arm.position.set(side*.16,.24,.31);
    link(arm,v(0,0,0),v(side*.16,.02,.15),.065,joint);
    link(arm,v(side*.16,.02,.15),v(side*.19,.02,.30),.075,shell);
    oval(arm,gold,side*.19,.02,.31,.12,.085,.12);
    const fingers:T.Group[]=[];
    for(const direction of [-1,1]){
      const finger=new T.Group();arm.add(finger);finger.position.set(side*.19+direction*.065,.02,.36);
      link(finger,v(0,0,0),v(direction*.045,0,.105),.047,shell);
      link(finger,v(direction*.045,0,.105),v(-direction*.045,0,.19),.035,gold);
      fingers.push(finger);
    }
    claws.push({arm,fingers,side});
  }
  const tail=new T.Group();animal.add(tail);tail.position.set(0,.25,-.30);
  const points=[v(0,0,0),v(0,.09,-.15),v(0,.24,-.25),v(0,.42,-.24),v(0,.56,-.13),v(0,.59,.02)];
  for(let i=1;i<points.length;i++){
    link(tail,points[i-1],points[i],.085-i*.008,i%2?gold:shell);
    oval(tail,joint,points[i].x,points[i].y,points[i].z,.077-i*.006,.077-i*.006,.077-i*.006);
  }
  link(tail,points[5],v(0,.47,.12),.048,joint);
  const animate=(t:number)=>{
    shell.color.setHex(activeTheme===4?0xc67b32:themes[activeTheme].wood);
    gold.color.copy(shell.color).lerp(new T.Color(activeTheme===4?0xffc66b:themes[activeTheme].accent),.42);
    joint.color.copy(shell.color).multiplyScalar(.53);
    const crouch=T.MathUtils.smoothstep(t,.12,.32)*(1-T.MathUtils.smoothstep(t,.32,.40));
    const jump=T.MathUtils.clamp((t-.36)/.55,0,1);
    const air=4*jump*(1-jump);
    const land=T.MathUtils.smoothstep(t,.90,.98)*(1-T.MathUtils.smoothstep(t,.98,1.18));
    animal.position.y=.48*air-.06*crouch-.045*land;
    animal.scale.set(1+.08*(crouch+land),1-.18*(crouch+land)+.07*air,1+.06*land);
    legs.forEach(({pivot,side,index})=>{pivot.rotation.z=side*(.35*air-.18*(crouch+land));pivot.rotation.y=side*.09*air*(index%2?1:-1);});
    const opening=T.MathUtils.smoothstep(t,1.05,1.28)*(1-T.MathUtils.smoothstep(t,1.28,1.43));
    claws.forEach(({arm,fingers,side})=>{arm.rotation.x=-.25*air-.12*opening;arm.rotation.y=side*.12*opening;fingers.forEach((f,i)=>f.rotation.y=(i===0?-1:1)*(.08+.60*opening));});
    tail.rotation.x=.24*crouch-.30*air+.16*land-.12*opening;
  };
  animate(0);return {root,animate};
}
