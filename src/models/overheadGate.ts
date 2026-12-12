import * as T from 'three';
import { playSound, part, themes, beveledBlock, activeTheme } from '../main';

export function makeOverheadGate(parent:T.Group,mode:'open'|'static'|'close'='open'){
  const root=new T.Group();parent.add(root);
  const pillars=new T.MeshStandardMaterial({roughness:.65});
  const bar=pillars.clone(),trimMat=pillars.clone();
  const panel=new T.MeshStandardMaterial({roughness:.4,metalness:.25});
  const neon=new T.MeshBasicMaterial();
  const details=new T.Group();root.add(details);
  const legs:T.Group[]=[];
  const normalParts:T.Object3D[]=[];
  const alloy=new T.MeshStandardMaterial({color:0x303b40,metalness:.48,roughness:.36});
  const edge=new T.MeshStandardMaterial({color:0x65777b,metalness:.55,roughness:.32});
  const glow=new T.MeshBasicMaterial({color:0x00eaff});
  const inset=new T.MeshStandardMaterial({color:0x14252d,metalness:.3,roughness:.65});
  const rivet=new T.MeshStandardMaterial({color:0x91a6ad,metalness:.6,roughness:.3});
  function rounded(w:number,h:number,d:number,r:number){
    r=Math.min(r,w*.45,h*.45,d*.45);
    const x=w/2-r,y=h/2-r;
    const shape=new T.Shape();shape.moveTo(-x,-y);shape.lineTo(x,-y);shape.lineTo(x,y);shape.lineTo(-x,y);shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:6,steps:1});
    g.translate(0,0,-(d-2*r)/2);return g;
  }
  const beam=part(root,rounded(2.84,.43,.55,.14),bar,0,1.53,0);
  for(const x of [-1,1]){
    normalParts.push(part(root,beveledBlock(.69,.12,.10),bar,x,0,0));
    part(details,beveledBlock(.78,.15,.06),alloy,x,0,0);
    part(details,beveledBlock(.74,.035,.05),glow,x,.15,0);
    part(details,beveledBlock(.66,.105,.05),alloy,x,.185,0);
    normalParts.push(part(root,beveledBlock(.59,.17,.09),trimMat,x,.12,0));
    const leg=new T.Group();root.add(leg);leg.position.set(x,.29,0);legs.push(leg);
    normalParts.push(part(leg,rounded(.43,.99,.43,.12),pillars,0,.495,0));
    normalParts.push(part(leg,rounded(.56,.14,.56,.06),trimMat,0,1,0));
    const legDetails=new T.Group();leg.add(legDetails);legDetails.userData.spaceDetail=true;
    part(legDetails,rounded(.60,.96,.58,.075),alloy,0,.48,0);
    part(legDetails,rounded(.64,.065,.62,.025),glow,0,.10,0);
    part(legDetails,rounded(.66,.15,.64,.045),edge,0,.96,0);
    part(legDetails,rounded(.57,.045,.55,.018),glow,0,1.055,0);
    for(const z of [-.315,.315]){
      part(legDetails,rounded(.32,.43,.025,.009),inset,0,.39,z);
      for(const x of [-.21,.21])for(const y of [.23,.68])part(legDetails,new T.SphereGeometry(.027,8,6),rivet,x,y,z*1.07);
      for(let i=0;i<4;i++)part(legDetails,rounded(.23,.023,.022,.006),edge,0,.28+i*.065,z*1.09);
      part(legDetails,rounded(.38,.66,.035,.012),panel,0,.49,z);
      part(legDetails,new T.BoxGeometry(.035,.65,.025),edge,-.19,.49,z);
      part(legDetails,new T.BoxGeometry(.035,.65,.025),edge,.19,.49,z);
      part(legDetails,rounded(.18,.20,.035,.012),glow,0,.79,z*1.08);
    }
  }
  const beamDetails=new T.Group();root.add(beamDetails);
  part(beamDetails,rounded(2.84,.24,.64,.08),alloy,0,1.46,0);
  part(beamDetails,rounded(1.48,.30,.57,.12),alloy,0,1.68,0);
  part(beamDetails,rounded(1.28,.045,.60,.02),glow,0,1.54,0);
  for(const z of [-.35,.35]){
    for(const x of [-1.12,-.87,.87,1.12])part(beamDetails,rounded(.13,.065,.035,.01),glow,x,1.46,z*1.09);
    for(const x of [-.48,.48])part(beamDetails,rounded(.29,.12,.04,.012),inset,x,1.69,z);
    for(const x of [-.61,.61])part(beamDetails,new T.SphereGeometry(.027,8,6),rivet,x,1.49,z*1.1);
    part(beamDetails,rounded(2.75,.09,.05,.02),edge,0,1.49,z);
    part(beamDetails,rounded(.30,.30,.09,.035),alloy,0,1.43,z);
    for(const x of [-.57,-.19,.19,.57])part(beamDetails,new T.BoxGeometry(.025,.20,.035),edge,x,1.70,z*.88);
  }
  let lastCycle=-1;
  const animate=(time:number)=>{
    const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);
    details.visible=space;beamDetails.visible=space;beam.visible=!space;normalParts.forEach(p=>p.visible=!space);glow.color.setHex(activeTheme===9?0x59d9ff:0x00eaff);
    alloy.color.setHex(activeTheme===9?0x28384e:0x303b40);edge.color.setHex(activeTheme===9?0x758eaa:0x65777b);inset.color.setHex(activeTheme===9?0x14243d:0x102e30);rivet.color.setHex(activeTheme===9?0xb2c9e2:0x91b7b4);
    const t=((time%3.6)+3.6)%3.6;
    const progress=T.MathUtils.clamp((t-.18)/.16,0,1);
    const extension=mode==='static'?1:.08+.92*(mode==='close'?1-progress:progress);
    legs.forEach(leg=>{leg.rotation.set(0,0,0);leg.scale.y=extension;leg.children.forEach(c=>{if(c.userData.spaceDetail)c.visible=space;});});
    beam.position.set(0,.29+1.07*extension+.215,0);
    beamDetails.position.set(0,beam.position.y-1.53,0);
    beam.scale.x=1;beamDetails.scale.x=1;
    if(mode!=='static'&&t>=.18&&(lastCycle<.18||t<lastCycle))playSound('movement2');lastCycle=t;
    pillars.color.setHex(space?0x263e49:theme.housing);
    bar.color.setHex(space?0x344c58:theme.top);
    trimMat.color.setHex(space?0x52717c:theme.base);
    panel.color.setHex(activeTheme===9?0x183a50:0x17454b);
    neon.color.setHex(theme.accent);
    for(const m of [pillars,bar,trimMat]){m.metalness=space?.28:0;m.roughness=space?.42:.65;}
  };
  animate(0);return {root,animate};
}
