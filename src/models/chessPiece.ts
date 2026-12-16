import * as T from 'three';
export function makeChessPiece(parent:T.Object3D,kind:number,black=false){
 const root=new T.Group();parent.add(root);
 const body=new T.MeshPhysicalMaterial({color:black?0x17191e:0xf4e7cd,roughness:.25,metalness:.12,clearcoat:.85,clearcoatRoughness:.22});
 const gold=new T.MeshStandardMaterial({color:black?0xb89453:0xd7a24e,metalness:.65,roughness:.32});
 const add=(g:T.BufferGeometry,y:number,mat:T.Material=body,x=0,z=0)=>{const m=new T.Mesh(g,mat);m.position.set(x,y,z);root.add(m);return m;};
 const lathe=(points:number[][],mat:T.Material=body)=>add(new T.LatheGeometry(points.map(p=>new T.Vector2(p[0],p[1])),32),0,mat);
 const h=[.73,.85,.82,.92,1.04,1.10][kind]??.8;
 lathe([[0,0],[.35,0],[.39,.035],[.39,.09],[.37,.13],[.32,.16],[.31,.20],[.34,.23],[.30,.27],[.23,.32],[.17,.40],[.13,h-.16],[.16,h-.10],[.23,h-.06],[.24,h],[0,h]]);
 lathe([[.365,.095],[.373,.105],[.369,.12],[.36,.13]],gold);
 lathe([[.22,h-.07],[.245,h-.05],[.245,h-.025],[.23,h]],gold);
 if(kind===0)add(new T.SphereGeometry(.205,24,16),h+.18);
 if(kind===1){lathe([[0,h],[.25,h],[.28,h+.06],[.28,h+.23],[.21,h+.23],[.21,h+.11],[0,h+.11]]);for(let i=0;i<6;i++){const a=i*Math.PI/3;const m=add(new T.BoxGeometry(.14,.14,.12),h+.29,body,Math.cos(a)*.24,Math.sin(a)*.24);m.rotation.y=-a;}}
 if(kind===2){const shape=new T.Shape();shape.moveTo(-.23,0);shape.bezierCurveTo(-.25,.25,-.16,.52,.06,.65);shape.lineTo(.12,.77);shape.lineTo(.18,.61);shape.bezierCurveTo(.26,.55,.31,.38,.34,.31);shape.lineTo(.25,.23);shape.lineTo(.08,.27);shape.bezierCurveTo(.02,.18,.12,.08,.23,0);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,steps:1,curveSegments:12});geo.translate(0,0,-.10);const horse=add(geo,h);horse.rotation.y=Math.PI/2;for(const x of [-.135,.135])add(new T.SphereGeometry(.026,12,8),h+.48,gold,x,-.16);}
 if(kind===3){const cap=new T.SphereGeometry(.235,32,20,0,Math.PI*2,0,Math.PI*.83);const m=add(cap,h+.22);m.scale.y=1.38;add(new T.SphereGeometry(.07,16,12),h+.55);const slit=add(new T.BoxGeometry(.035,.24,.025),h+.31,new T.MeshStandardMaterial({color:black?0x08090a:0x9e8869}),0,.19);slit.rotation.z=-.55;}
 if(kind===4||kind===5){lathe([[0,h],[.16,h],[.18,h+.08],[.28,h+.23],[.27,h+.29],[.19,h+.26],[0,h+.26]]);if(kind===4){for(let i=0;i<8;i++){const a=i*Math.PI/4;add(new T.SphereGeometry(.065,16,12),h+.32,body,Math.cos(a)*.245,Math.sin(a)*.245);}add(new T.SphereGeometry(.11,20,14),h+.36);}else{add(new T.BoxGeometry(.10,.31,.10),h+.43);add(new T.BoxGeometry(.29,.095,.10),h+.48);}}
 const phaseOffset=kind*.63;
 const smooth=(x:number)=>{const v=T.MathUtils.clamp(x,0,1);return v*v*(3-2*v);};
 return {root,animate:(t:number)=>{
 const p=((t+phaseOffset)%5+5)%5;const u=smooth((p-.8)/.55)-smooth((p-2.0)/.65);
 root.position.set(0,0,0);root.rotation.set(0,0,0);
 if(kind===0){root.position.z=-.22*u;root.position.y=.045*Math.sin(Math.PI*u);}
 if(kind===1){root.position.x=.25*u;}
 if(kind===2){root.position.x=.20*u;root.position.z=-.12*u;root.position.y=.19*Math.sin(Math.PI*u);}
 if(kind===3){root.position.x=.17*u;root.position.z=-.17*u;}
 if(kind===4){root.position.x=-.20*u;root.position.z=-.20*u;}
 if(kind===5){root.position.z=-.13*u;root.position.y=.025*Math.sin(Math.PI*u);}
 }};
}
