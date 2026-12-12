import * as T from 'three';
import { trim, part, themes, activeTheme } from '../main';

export function makeSpaceTower(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const metal=new T.MeshStandardMaterial({color:0x30363b,metalness:.45,roughness:.43,flatShading:true});
  const trim=new T.MeshStandardMaterial({color:0x505b61,metalness:.5,roughness:.35,flatShading:true});
  const light=new T.MeshBasicMaterial({color:0x00eaff});
  function tier(r:number,h:number,y:number,mat:T.Material){
    const mesh=part(root,new T.CylinderGeometry(r,r,h,8),mat,0,y,0);mesh.rotation.y=Math.PI/8;
  }
  tier(.46,.13,.065,trim);tier(.43,.76,.49,metal);tier(.435,.035,.88,light);
  tier(.38,.47,1.13,metal);
  for(const y of [1.37,1.49,1.61]){tier(.405,.095,y,trim);tier(.409,.022,y-.05,light);}
  for(const side of [-1,1]){
    const shape=new T.Shape();shape.moveTo(.025,0);shape.lineTo(.29,0);shape.lineTo(.29,.64);shape.lineTo(.025,.91);shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:.44,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2});g.translate(0,0,-.22);
    const crown=part(root,g,metal,0,1.65,0);crown.scale.x=side;
    for(const z of [-.25,.25]){
      const points=[new T.Vector3(side*.07,1.70,z),new T.Vector3(side*.07,2.38,z),new T.Vector3(side*.24,2.22,z),new T.Vector3(side*.24,1.70,z)];
      for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],d=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);const strip=part(root,new T.BoxGeometry(.016,d.length(),.018),light,c.x,c.y,c.z);strip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
    }
  }
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const panel=new T.Group();root.add(panel);panel.rotation.y=a;
    part(panel,new T.BoxGeometry(.12,.52,.045),trim,0,.47,.414);
    part(panel,new T.BoxGeometry(.035,.43,.025),light,0,.49,.445);
  }
  const animate=(_time:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);metal.color.setHex(space?(activeTheme===9?0x26374a:0x30363b):theme.housing);trim.color.setHex(space?(activeTheme===9?0x526d85:0x505b61):theme.top);light.color.setHex(space?(activeTheme===9?0x59d9ff:0x00eaff):theme.accent);};
  animate(0);return {root,animate};
}
