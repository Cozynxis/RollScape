import * as T from 'three';
import { playSound, part, themes, beveledBlock, activeTheme } from '../main';

export function makeCommunicationTower(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const metal=new T.MeshStandardMaterial({metalness:.18,roughness:.38,flatShading:false});
  const trimMat=metal.clone();
  const seamMat=new T.MeshBasicMaterial({color:0x5ca7b8,transparent:true,opacity:.65});
  const luminous=new T.MeshBasicMaterial({color:0xeaffff});
  const pulseMat=new T.MeshBasicMaterial({transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});
  const cylinder=(top:number,bottom:number,h:number,y:number,mat:T.Material)=>{
    const bevel=Math.min(.045,h*.22);
    const profile=[new T.Vector2(0,-h/2),new T.Vector2(bottom-bevel,-h/2),new T.Vector2(bottom,-h/2+bevel),new T.Vector2(top,h/2-bevel),new T.Vector2(top-bevel,h/2),new T.Vector2(0,h/2)];
    return part(root,new T.LatheGeometry(profile,8),mat,0,y,0);
  };
  cylinder(.36,.43,.12,.06,trimMat);
  cylinder(.37,.34,.65,.445,metal);
  cylinder(.46,.37,.14,.82,trimMat);
  cylinder(.43,.43,.035,.905,luminous);
  cylinder(.31,.43,.17,1.005,metal);
  cylinder(.34,.34,.035,1.11,luminous);
  cylinder(.27,.34,.15,1.205,trimMat);
  cylinder(.23,.27,.25,1.405,metal);
  cylinder(.29,.23,.12,1.59,trimMat);
  cylinder(.235,.235,.48,1.89,luminous);
  cylinder(.25,.30,.13,2.195,trimMat);
  cylinder(.18,.24,.45,2.485,metal);
  cylinder(.025,.18,.17,2.795,trimMat);
  function link(a:T.Vector3,b:T.Vector3,width:number,mat:T.Material){
    const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const g=beveledBlock(width,d.length(),width*.18);g.translate(0,-d.length()/2,0);
    const m=part(root,g,mat,mid.x,mid.y,mid.z);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
  }
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,dx=Math.cos(a),dz=Math.sin(a);
    const p=(r:number,y:number)=>new T.Vector3(dx*r,y,dz*r);
    for(const [top,bottom,h,y,mat] of [[.23,.27,.12,.06,trimMat],[.19,.23,.37,.305,metal],[.25,.19,.10,.54,trimMat],[.20,.20,.035,.607,luminous]] as [number,number,number,number,T.Material][])
      part(root,new T.CylinderGeometry(top,bottom,h,8),mat,dx,y,dz);
    const points=[p(.25,1.46),p(.52,1.46),p(1.12,1.10),p(1,.62)];
    for(let j=1;j<points.length;j++){
      link(points[j-1],points[j],.17,metal);
      const offset=new T.Vector3(-dz*.089,0,dx*.089);
      link(points[j-1].clone().add(offset),points[j].clone().add(offset),.028,luminous);
    }
    for(const point of points.slice(1,-1))part(root,new T.SphereGeometry(.15,8,4),trimMat,point.x,point.y,point.z);
  }
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/3;
    part(root,new T.BoxGeometry(.024,.33,.024),luminous,.195*Math.cos(a),2.48,.195*Math.sin(a));
  }
  for(const [radius,y] of [[.40,.13],[.45,.87],[.33,1.18],[.29,1.59],[.28,2.22]]){
    const seam=part(root,new T.TorusGeometry(radius,.009,5,8),seamMat,0,y,0);seam.rotation.x=Math.PI/2;
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const strip=part(root,new T.BoxGeometry(.018,.54,.018),seamMat,.345*Math.cos(a),.44,.345*Math.sin(a));strip.rotation.y=-a;
  }
  const pulse=part(root,new T.TorusGeometry(1.12,.038,8,48),pulseMat,0,.7,0);pulse.rotation.x=Math.PI/2;
  let played=false;
  const animate=(time:number)=>{
    const t=((time%3.2)+3.2)%3.2,theme=themes[activeTheme];
    metal.color.setHex(activeTheme===8?0x13505b:activeTheme===9?0x16465d:theme.housing);trimMat.color.setHex(activeTheme===8?0x286d77:activeTheme===9?0x2b657f:theme.top);seamMat.color.setHex(theme.accent).lerp(new T.Color(0x9caeb7),.55);
    luminous.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.83);
    pulseMat.color.copy(luminous.color);
    const p=T.MathUtils.clamp((t-.65)/1.15,0,1);
    pulse.visible=p>0&&p<1;pulse.position.y=1.48-p*1.12;pulse.scale.setScalar(.42+p*.68);pulseMat.opacity=Math.sin(p*Math.PI)*.8;
    if(time<=0)played=false;
    if(time>=.65&&!played){played=true;playSound('morse');}
  };
  animate(0);return {root,animate};
}
