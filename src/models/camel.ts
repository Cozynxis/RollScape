import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makeCamel(parent:T.Group, direction:number) {
  const root=new T.Group();parent.add(root);root.rotation.y=direction*Math.PI/2;
  const animal=new T.Group();root.add(animal);
  const fur=new T.MeshStandardMaterial({color:0xc68b48,flatShading:true,roughness:.9});
  const light=fur.clone(),darkFur=fur.clone();
  const eyes=new T.MeshStandardMaterial({color:0x201711,roughness:.3});
  const shine=new T.MeshStandardMaterial({color:0xfff4df});
  const oval=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>{
    const mesh=part(p,new T.SphereGeometry(1,12,8),m,x,y,z);mesh.scale.set(a,b,c);return mesh;
  };
  oval(animal,fur,0,.79,-.08,.34,.34,.62);
  for(const z of [-.32,.15])oval(animal,light,0,1.10,z,.27,.39,.25);
  const neck=new T.Group();animal.add(neck);neck.position.set(0,.84,.38);
  oval(neck,fur,0,.18,.16,.19,.32,.19).rotation.x=.62;
  oval(neck,light,0,.40,.32,.15,.25,.16).rotation.x=.38;
  const head=new T.Group();neck.add(head);head.position.set(0,.56,.42);
  oval(head,fur,0,0,.04,.19,.17,.24);
  oval(head,light,0,-.065,.23,.18,.13,.19);
  for(const side of [-1,1]){
    oval(head,darkFur,side*.065,-.025,.365,.025,.018,.012);
    oval(head,eyes,side*.17,.045,.12,.035,.045,.045);
    oval(head,shine,side*.192,.058,.135,.012,.014,.014);
    oval(head,fur,side*.15,.12,-.045,.065,.065,.06).rotation.z=-side*.35;
    oval(head,darkFur,side*.17,.13,-.01,.035,.035,.025).rotation.z=-side*.35;
  }
  oval(head,darkFur,0,-.135,.29,.145,.012,.09);
  const legs:{hip:T.Group;knee:T.Group;front:boolean}[]=[];
  for(const side of [-1,1])for(const front of [false,true]){
    const hip=new T.Group();animal.add(hip);hip.position.set(side*.19,.68,front?.31:-.43);
    oval(hip,fur,0,-.14,0,.095,.23,.095);
    const knee=new T.Group();hip.add(knee);knee.position.y=-.32;
    oval(knee,light,0,-.14,0,.055,.19,.06);
    oval(knee,darkFur,0,-.30,.035,.083,.055,.10);
    legs.push({hip,knee,front});
  }
  const tail=new T.Group();animal.add(tail);tail.position.set(0,.88,-.62);
  oval(tail,fur,0,-.15,-.06,.045,.20,.045).rotation.x=.3;
  oval(tail,darkFur,0,-.32,-.11,.065,.09,.065);
  const animate=(t:number)=>{
    fur.color.setHex(activeTheme===4?0xc68b48:themes[activeTheme].wood);
    light.color.copy(fur.color).lerp(new T.Color(activeTheme===4?0xffdb9c:themes[activeTheme].top),.4);
    darkFur.color.copy(fur.color).multiplyScalar(.48);
    const rise=T.MathUtils.smoothstep(t,.25,1.05);
    animal.position.y=-.40*(1-rise);
    legs.forEach(({hip,knee,front})=>{hip.rotation.x=(front?1:-1)*1.12*(1-rise);knee.rotation.x=(front?-1:1)*1.75*(1-rise);});
    const nod=T.MathUtils.smoothstep(t,1.05,1.28)*(1-T.MathUtils.smoothstep(t,1.28,1.65));
    neck.rotation.x=.25*(1-rise)+.14*nod;head.rotation.y=.23*nod;head.rotation.x=.20*nod;
    tail.rotation.z=.35*Math.sin(t*9)*T.MathUtils.smoothstep(t,.3,.6)*(1-T.MathUtils.smoothstep(t,1.5,1.9));
  };
  animate(0);return {root,animate};
}
