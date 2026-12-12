import * as T from 'three';
import { part, themes, activeTheme } from '../main';

export function makePalm(parent:T.Group) {
  const root=new T.Group();parent.add(root);
  const trunk=new T.Group(),crown=new T.Group();root.add(trunk,crown);
  const bark=new T.MeshStandardMaterial({roughness:1,flatShading:true});
  const leaf=new T.MeshStandardMaterial({roughness:1,flatShading:true,side:T.DoubleSide});
  const shade=leaf.clone();
  const vein=leaf.clone();
  for(let i=0;i<8;i++){
    const bottom=.23*Math.pow(1-i/9,1.7)+.035;
    const top=.23*Math.pow(1-(i+1)/9,1.7)+.035;
    part(trunk,new T.CylinderGeometry(top,bottom,.16,6),bark,0,i*.155+.08,0);
  }
  const leaves:T.Group[]=[];
  for(let i=0;i<6;i++){
    const pivot=new T.Group();crown.add(pivot);pivot.rotation.y=i*Math.PI/3;pivot.rotation.order='YXZ';
    const points=[new T.Vector3(0,0,0),new T.Vector3(-.19,0,.30),new T.Vector3(-.12,-.06,.72),new T.Vector3(0,-.19,1.04),new T.Vector3(.12,-.06,.72),new T.Vector3(.19,0,.30),new T.Vector3(0,.12,.43)];
    const verts:number[]=[];
    for(let j=0;j<6;j++){for(const k of [j,(j+1)%6,6])verts.push(...points[k].toArray());}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
    for(let j=0;j<6;j++)g.addGroup(j*3,3,j<3?0:1);
    const blade=new T.Mesh(g,[leaf,shade]);pivot.add(blade);blade.castShadow=true;
    const spine=new T.BufferGeometry();spine.setAttribute('position',new T.Float32BufferAttribute([-.012,.005,0,.012,.005,0,0,.126,.43,-.012,.126,.43,.012,.126,.43,0,-.185,1.04],3));spine.computeVertexNormals();pivot.add(new T.Mesh(spine,vein));leaves.push(pivot);
  }
  const animate=(t:number)=>{
    const open=T.MathUtils.smoothstep(t,.15,.65);
    trunk.scale.set(1,1,1);
    crown.position.set(0,1.24,0);
    bark.color.setHex(activeTheme===4?0xb58238:themes[activeTheme].wood);
    leaf.color.setHex(activeTheme===4?0x20b34b:themes[activeTheme].green);
    shade.color.copy(leaf.color).multiplyScalar(.72);
    vein.color.copy(leaf.color).lerp(new T.Color(0x9ee66b),.22);
    leaves.forEach((l,i)=>{
      l.rotation.x=T.MathUtils.lerp(-Math.PI*.46,.25+(i%3)*.09,open);
      l.scale.set(1,1,1);
      l.position.set(Math.sin(i*Math.PI/3)*.045,0,Math.cos(i*Math.PI/3)*.045);
    });
  };
  animate(0);return {root,animate};
}
