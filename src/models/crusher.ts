import * as T from 'three';
import {part,beveledBlock,themes,activeTheme} from '../main';

export function makeCrusher(parent:T.Group,mode:'rise'|'drop'='rise'){
 const root=new T.Group();parent.add(root);
 const mat=()=>new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const base=mat(),housing=mat(),top=mat();
 const accent=new T.MeshStandardMaterial({roughness:.45,emissiveIntensity:.55});
 const warning=new T.MeshBasicMaterial({transparent:true,opacity:.65,depthWrite:false});
 part(root,beveledBlock(.90,.10,.035),base,0,0,0);
 part(root,beveledBlock(.69,.055,.055),accent,0,.10,0);
 const piston=new T.Group();root.add(piston);piston.position.y=.155;
 const profile=[[0,0],[.43,0],[.43,.045],[.235,.40],[.20,.43],[0,.43]].map(([x,y])=>new T.Vector2(x,y));
 const body=part(piston,new T.LatheGeometry(profile,4),housing,0,0,0);body.rotation.y=Math.PI/4;
 const cap=part(piston,new T.CylinderGeometry(.20,.23,.045,4),top,0,.43,0);cap.rotation.y=Math.PI/4;
 part(piston,new T.CylinderGeometry(.09,.11,.045,12),accent,0,.47,0);
 part(piston,new T.CylinderGeometry(.055,.055,.04,12),housing,0,.50,0);
 const mark=new T.Group();root.add(mark);mark.position.y=.82;
 for(const angle of [-Math.PI/4,Math.PI/4]){
  const bar=part(mark,new T.BoxGeometry(.37,.055,.10),warning,0,0,0);bar.rotation.y=angle;
 }
 const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1);
 function animate(time:number){
  const theme=themes[activeTheme];
  base.color.setHex(theme.base);housing.color.setHex(theme.housing);top.color.setHex(theme.top);
  accent.color.setHex(theme.accent);accent.emissive.setHex(theme.accent);warning.color.setHex(theme.accent);
  const t=((time%2.8)+2.8)%2.8;
  const drop=mode==='drop';
  const lift=drop?1-Math.pow(T.MathUtils.clamp((t-.48)/.16,0,1),2)*(1-smooth((t-1.25)/.65)):smooth((t-.35)/.32)*(1-smooth((t-.88)/.14));
  piston.position.y=.155+.30*lift;
  mark.position.y=.82+.30*lift+.025*Math.sin(t*7);
  warning.opacity=.35+.35*(.5+.5*Math.sin(t*12));
  mark.visible=drop?t<.48||t>1.9:t<.88||t>1.45;
  accent.emissiveIntensity=drop?.45+.65*smooth((t-.20)/.28)*(1-smooth((t-.64)/.25)):.45+.65*smooth((t-.65)/.23)*(1-smooth((t-1.02)/.25));
 }
 animate(0);return {root,animate};
}
