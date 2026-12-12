import * as T from 'three';
import { part, hammerHead, themes, activeTheme } from '../main';

export function makeSweeper(parent:T.Group) {
  const root=new T.Group(); parent.add(root);
  const gold=new T.MeshStandardMaterial({roughness:.82});
  const housing=new T.MeshStandardMaterial({roughness:.78});
  const edge=new T.MeshStandardMaterial({roughness:.72});
  const dark=new T.MeshStandardMaterial({roughness:.85});
  const accent=new T.MeshStandardMaterial({roughness:.65,emissiveIntensity:.12});
  const cyl=(g:T.Group,r:number,h:number,y:number,m:T.Material,r2=r)=>part(g,new T.CylinderGeometry(r,r2,h,20),m,0,y,0);
  part(root,new T.BoxGeometry(.98,.105,.98),gold,0,.0525,0);
  part(root,new T.BoxGeometry(.91,.025,.91),gold,0,.117,0);
  cyl(root,.32,.035,.15,edge);
  cyl(root,.275,.035,.18,accent);
  cyl(root,.205,.07,.22,dark);
  cyl(root,.18,.09,.28,edge);
  const rotor=new T.Group();root.add(rotor);
  cyl(rotor,.185,.07,.34,housing,.15);
  cyl(rotor,.185,.24,.49,housing);
  cyl(rotor,.20,.055,.635,edge);
  cyl(rotor,.16,.025,.675,dark);
  cyl(rotor,.065,.045,.71,accent);
  part(rotor,new T.BoxGeometry(.63,.145,.16),housing,.39,.49,0);
  part(rotor,new T.BoxGeometry(.19,.19,.20),edge,.22,.49,0);
  const head=new T.Group();head.position.set(.82,.49,0);rotor.add(head);
  part(head,hammerHead(.48,.46,.50,.045),housing,0,0,0);
  for(const x of [-.12,.12])part(head,hammerHead(.035,.465,.505,.012),edge,x,0,0);
  for(const side of [-1,1]){
    part(head,hammerHead(.37,.37,.025,.035),edge,0,0,side*.253);
    part(head,hammerHead(.30,.30,.018,.025),accent,0,0,side*.272);
    part(head,hammerHead(.22,.22,.018,.018),housing,0,0,side*.286);
  }
  function animate(time:number){
    const theme=themes[activeTheme];
    const classic=activeTheme===3;
    gold.color.setHex(classic?0xd4aa39:theme.base);
    housing.color.setHex(classic?0x777773:theme.housing);
    edge.color.setHex(classic?0x92928a:theme.top);
    dark.color.setHex(classic?0x50504d:theme.housing).multiplyScalar(.7);
    accent.color.setHex(classic?0x39c5ce:theme.accent);
    accent.emissive.copy(accent.color);
    rotor.rotation.y=-Math.PI*.75+time*Math.PI*2/1.5;
  }
  animate(0);
  return {root,animate};
}
