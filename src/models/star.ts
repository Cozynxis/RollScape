import * as T from 'three';
import { mats, box, playSound, trim, part, themes, activeTheme } from '../main';

export function makeStar(parent:T.Group) {
  const root=new T.Group(); parent.add(root);
  part(root,box,trim,0,-.12,0);
  part(root,new T.BoxGeometry(.94,.035,.94),mats[0],0,.006,0);
  const star=new T.Group(); root.add(star);
  const starSurface=new T.MeshStandardMaterial({color:0xb8c5c8,roughness:.38,metalness:.12,flatShading:true});
  const edgeMat=new T.MeshStandardMaterial({color:0x45d9dc,emissive:0x178b91,emissiveIntensity:.42,roughness:.45});
  const geometry=new T.TetrahedronGeometry(.39);
  const first=new T.Mesh(geometry,starSurface);
  const second=new T.Mesh(geometry.clone(),starSurface);
  // A quarter turn about the vertical axis exchanges the two complementary tetrahedra.
  second.rotation.y=Math.PI/2;
  for(const item of [first,second]){
    star.add(item);
    const edges=new T.EdgesGeometry(item.geometry);
    const points=edges.getAttribute('position');
    for(let i=0;i<points.count;i+=2){
      const start=new T.Vector3().fromBufferAttribute(points,i);
      const end=new T.Vector3().fromBufferAttribute(points,i+1);
      const direction=end.clone().sub(start);
      const edge=new T.Mesh(new T.CylinderGeometry(.008,.008,direction.length(),6),edgeMat);
      edge.position.copy(start).add(end).multiplyScalar(.5);
      edge.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
      item.add(edge);
    }
    edges.dispose();
  }
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d')!;
  const shadowTexture=new T.CanvasTexture(shadowCanvas);
  const shadowMat=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.26,depthWrite:false});
  const shadow=part(root,new T.PlaneGeometry(.94,.94),shadowMat,0,.027,0);
  shadow.rotation.x=-Math.PI/2;
  let played=false;
  const animate=(time:number)=>{
    const palette=themes[activeTheme];
    starSurface.color.setHex(palette.top).lerp(new T.Color(palette.accent),.42);
    edgeMat.color.setHex(palette.accent);
    edgeMat.emissive.setHex(palette.accent);
    const t=((time%2.25)+2.25)%2.25;
    const lift=T.MathUtils.smoothstep(t,0,.68);
    const open=T.MathUtils.smoothstep(t,.68,1.22);
    const close=T.MathUtils.smoothstep(t,1.85,2.25);
    const spread=open*(1-close);
    star.position.y=.23+lift*(1-close)*1.95;
    const upright=new T.Quaternion().setFromUnitVectors(new T.Vector3(-1,-1,1).normalize(),new T.Vector3(0,-1,0));
    const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),0.65);
    star.quaternion.copy(yaw).multiply(upright);
    if(time<=0)played=false;
    if(spread>.001&&!played){played=true;playSound('sharp');}
    second.visible=spread>.001;
    second.scale.setScalar(Math.max(.001,spread));
    second.position.y=-.12*(1-spread);
    root.updateMatrixWorld(true);
    ctx.clearRect(0,0,128,128);
    ctx.fillStyle='#172c3c';
    for(const item of [first,second]){
      if(!item.visible)continue;
      const pos=item.geometry.getAttribute('position');
      for(let i=0;i<pos.count;i+=3){
        ctx.beginPath();
        for(let j=0;j<3;j++){
          const q=root.worldToLocal(item.localToWorld(new T.Vector3().fromBufferAttribute(pos,i+j)));
          const px=64+(q.x+q.y*.035)*128/.94;
          const py=64+(q.z+q.y*.025)*128/.94;
          if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        }
        ctx.closePath();ctx.fill();
      }
    }
    shadowTexture.needsUpdate=true;
    shadowMat.opacity=.53-lift*(1-close)*.10;
  };
  animate(0); return {root,animate};
}
