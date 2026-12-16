import * as T from 'three';
export function makeChessPiece(parent:T.Object3D,kind:number,black=false){
 const root=new T.Group();parent.add(root);
 const body=new T.MeshStandardMaterial({color:black?0x23434b:0xf4e7cd,roughness:.48,flatShading:true});
 const gold=new T.MeshStandardMaterial({color:black?0x4ca7ad:0xd7a24e,metalness:.45,roughness:.35,flatShading:true});
 const add=(g:T.BufferGeometry,y:number,mat=body,x=0,z=0)=>{const m=new T.Mesh(g,mat);m.position.set(x,y,z);root.add(m);return m;};
 const cyl=(a:number,b:number,h:number,y:number,mat=body)=>add(new T.CylinderGeometry(a,b,h,10),y,mat);
 cyl(.36,.40,.12,.06);cyl(.30,.36,.10,.17,gold);cyl(.17,.30,.22,.33);cyl(.20,.15,.28,.58);cyl(.27,.20,.09,.765,gold);
 if(kind===0)add(new T.IcosahedronGeometry(.23,0),1.01);
 if(kind===1){cyl(.29,.25,.24,.92);for(let i=0;i<6;i++){const a=i*Math.PI/3;add(new T.BoxGeometry(.14,.16,.14),1.12,body,Math.cos(a)*.22,Math.sin(a)*.22);}}
 if(kind===2){const neck=add(new T.BoxGeometry(.29,.48,.30),1.0);neck.rotation.x=-.25;const head=add(new T.BoxGeometry(.29,.25,.48),1.25,body,0,-.12);head.rotation.x=.25;for(const x of [-.10,.10])add(new T.ConeGeometry(.065,.19,4),1.43,body,x,.04);}
 if(kind===3){add(new T.OctahedronGeometry(.27),1.04).scale.y=1.35;add(new T.IcosahedronGeometry(.075,0),1.47,gold);}
 if(kind===4||kind===5){cyl(.30,.16,.34,1.0);for(let i=0;i<6;i++){const a=i*Math.PI/3;add(new T.ConeGeometry(.09,.24,4),1.28,gold,Math.cos(a)*.23,Math.sin(a)*.23);}if(kind===4)add(new T.IcosahedronGeometry(.12,0),1.44,gold);else{add(new T.BoxGeometry(.11,.38,.11),1.45,gold);add(new T.BoxGeometry(.32,.11,.11),1.50,gold);}}
 return {root,animate:(t:number)=>{const phase=t*1.35+kind*.7;root.rotation.y=Math.sin(phase)*.075;root.position.y=(1-Math.cos(phase))*.018;root.rotation.z=Math.sin(phase*.75)*.012;}};
}
