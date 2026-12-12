import * as T from 'three';
import { part, hammerHead, themes, activeTheme } from '../main';

export function makeSlasher(parent:T.Group) {
  const outer=new T.Group(); parent.add(outer);
  const root=new T.Group();outer.add(root);
  const gold=new T.MeshStandardMaterial({roughness:.82});
  const housing=new T.MeshStandardMaterial({roughness:.78});
  const edge=new T.MeshStandardMaterial({roughness:.72});
  const dark=new T.MeshStandardMaterial({roughness:.85});
  const accent=new T.MeshStandardMaterial({roughness:.65,emissiveIntensity:.12});
  const cyl=(g:T.Group,r:number,h:number,y:number,m:T.Material,r2=r)=>part(g,new T.CylinderGeometry(r,r2,h,20),m,0,y,0);
  part(root,hammerHead(.98,.105,.98,.025),gold,0,.0525,0);
  part(root,hammerHead(.91,.025,.91,.008),gold,0,.117,0);
  cyl(root,.32,.035,.15,edge);
  cyl(root,.275,.035,.18,accent);
  cyl(root,.205,.07,.22,dark);
  cyl(root,.18,.09,.28,edge);
  const rotor=new T.Group();root.add(rotor);
  cyl(rotor,.185,.07,.34,housing,.15);
  cyl(rotor,.185,.24,.49,housing);
  cyl(rotor,.19,.025,.385,edge);
  cyl(rotor,.20,.055,.635,edge);
  cyl(rotor,.16,.025,.675,dark);
  cyl(rotor,.12,.035,.705,dark);
  // Long faceted arm, reaching across two adjacent track tiles.
  part(rotor,hammerHead(1.84,.22,.24,.045),housing,1.04,.49,0);
  part(rotor,hammerHead(1.76,.045,.18,.012),edge,1.04,.615,0);
  for(const side of [-1,1]){
    part(rotor,new T.BoxGeometry(1.70,.075,.012),dark,1.04,.48,side*.116);
    part(rotor,new T.BoxGeometry(.20,.20,.035),housing,.23,.49,side*.115);
  }
  part(rotor,hammerHead(.12,.19,.21,.025),edge,1.96,.49,0);
  // Christmas-only geometry, sharing the normal slasher's rotation clock.
  const festive=new T.Group();outer.add(festive);
  const festiveRotor=new T.Group();festive.add(festiveRotor);
  const festiveBase=new T.MeshStandardMaterial({roughness:.8});
  const festiveTrim=new T.MeshStandardMaterial({roughness:.72});
  const festiveRed=new T.MeshStandardMaterial({color:0xe94335,roughness:.65});
  part(festive,hammerHead(.98,.105,.98,.025),festiveBase,0,.0525,0);
  part(festive,hammerHead(.76,.10,.76,.025),festiveBase,0,.15,0);
  part(festive,new T.CylinderGeometry(.24,.30,.15,8),festiveBase,0,.255,0);
  part(festiveRotor,new T.CylinderGeometry(.20,.24,.31,8),festiveBase,0,.46,0);
  part(festiveRotor,new T.CylinderGeometry(.235,.20,.09,8),festiveTrim,0,.65,0);
  part(festiveRotor,new T.CylinderGeometry(.13,.15,.06,8),festiveRed,0,.725,0);
  // A continuous tube with diagonal candy stripes following the curved hook.
  const points=[new T.Vector3(-.25,.57,0),new T.Vector3(1.76,.57,0)];
  for(let i=1;i<=16;i++){const angle=Math.PI*i/16;points.push(new T.Vector3(1.76+.22*Math.sin(angle),.57,.22*(1-Math.cos(angle))));}
  const path=new T.CurvePath<T.Vector3>();
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]));
  const textureCanvas=document.createElement('canvas');textureCanvas.width=1024;textureCanvas.height=128;
  const ctx=textureCanvas.getContext('2d')!;
  ctx.fillStyle='#fff4e8';ctx.fillRect(0,0,1024,128);
  ctx.fillStyle='#e94335';
  for(let x=-128;x<1152;x+=128){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+58,0);ctx.lineTo(x+186,128);ctx.lineTo(x+128,128);ctx.closePath();ctx.fill();}
  const stripeTexture=new T.CanvasTexture(textureCanvas);stripeTexture.colorSpace=T.SRGBColorSpace;
  stripeTexture.wrapS=T.RepeatWrapping;stripeTexture.wrapT=T.RepeatWrapping;
  const candyMat=new T.MeshStandardMaterial({map:stripeTexture,roughness:.64});
  part(festiveRotor,new T.TubeGeometry(path,96,.085,10,false),candyMat,0,0,0);
  const tip=points[points.length-1];
  part(festiveRotor,new T.SphereGeometry(.085,10,6),festiveRed,tip.x,tip.y,tip.z);
  function animate(time:number){
    const theme=themes[activeTheme];
    const classic=activeTheme===3;
    const christmas=activeTheme===12||activeTheme===13;
    root.visible=!christmas;festive.visible=christmas;
    festiveBase.color.setHex(activeTheme===13?0x438fc4:0x439c23);
    festiveTrim.color.setHex(activeTheme===13?0x82c9ef:0x85cb39);
    gold.color.setHex(classic?0xd4aa39:theme.base);
    housing.color.setHex(classic?0x777773:theme.housing);
    edge.color.setHex(classic?0x92928a:theme.top);
    dark.color.setHex(classic?0x50504d:theme.housing).multiplyScalar(.7);
    accent.color.setHex(classic?0x39c5ce:theme.accent);
    accent.emissive.copy(accent.color);
    // Constant-speed half turns with a short mechanical stop at each end.
    const swing=.75, pause=.1, half=swing+pause;
    const phase=((time%(half*2))+half*2)%(half*2);
    const secondHalf=phase>=half;
    const progress=Math.min(1,(phase%half)/swing);
    rotor.rotation.y=Math.PI*((secondHalf?1:0)+progress);
    festiveRotor.rotation.y=rotor.rotation.y;
  }
  animate(0);
  return {root:outer,animate};
}
