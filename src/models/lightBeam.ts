import * as T from 'three';
import {part,beveledBlock,laserBase,laserHousing,laserRing,themes,activeTheme} from '../main';

export function makeLightBeam(parent:T.Group){
 const root=new T.Group();parent.add(root);
 for(const [w,h,y] of [[.72,.075,0],[.62,.065,.075],[.48,.065,.14]])
  part(root,beveledBlock(w,h,.07),laserBase,0,y,0);
 for(const side of [-1,1]){
  part(root,new T.BoxGeometry(.12,.43,.13),laserHousing,0,.37,side*.29);
  const pin=part(root,new T.CylinderGeometry(.09,.09,.055,12),laserBase,0,.49,side*.35);pin.rotation.x=Math.PI/2;
 }
 const pivot=new T.Group();root.add(pivot);pivot.position.y=.49;
 const profile=[[0,-.25],[.16,-.25],[.25,-.16],[.27,.19],[.29,.24],[.29,.29],[.24,.29],[.24,.22],[0,.22]].map(([x,y])=>new T.Vector2(x,y));
 part(pivot,new T.LatheGeometry(profile,12),laserHousing,0,0,0);
 part(pivot,new T.TorusGeometry(.255,.025,8,24),laserBase,0,.29,0).rotation.x=Math.PI/2;
 part(pivot,new T.CylinderGeometry(.235,.235,.025,24),laserRing,0,.29,0);
 // A single closed volume with a soft axial fade avoids overlapping open shells.
 const length=4.2;
 const beamMaterial=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.FrontSide,
  uniforms:{tint:{value:new T.Color(0x7dffff)}},
  vertexShader:`
   varying vec3 localPosition;
   varying vec3 viewNormal;
   varying vec3 viewDirection;
   void main(){
    localPosition=position;
    vec4 mv=modelViewMatrix*vec4(position,1.0);
    viewNormal=normalize(normalMatrix*normal);
    viewDirection=normalize(-mv.xyz);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform vec3 tint;
   varying vec3 localPosition;
   varying vec3 viewNormal;
   varying vec3 viewDirection;
   void main(){
    float facing=abs(dot(normalize(viewNormal),normalize(viewDirection)));
    float fade=1.0-smoothstep(1.55,2.1,localPosition.y);
    vec3 color=mix(tint,vec3(1.0),smoothstep(0.0,1.0,facing)*0.32);
    float alpha=mix(0.24,0.80,smoothstep(0.0,0.85,facing))*fade;
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const beam=part(pivot,new T.CylinderGeometry(.215,.215,length,48,1,false),beamMaterial,0,.305+length/2,0);
 beam.castShadow=false;beam.receiveShadow=false;
 function animate(time:number){
  pivot.rotation.z=.58*Math.sin(time*Math.PI*2/2.4);
  beamMaterial.uniforms.tint.value.setHex(themes[activeTheme].accent);
 }
 animate(0);return {root,animate};
}
