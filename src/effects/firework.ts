import * as T from 'three';

export const FIREWORK_DURATION=3.4;
export function makeFirework(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
 const ctx=canvas.getContext('2d')!;
 const glow=ctx.createRadialGradient(32,32,0,32,32,32);
 glow.addColorStop(0,'white');glow.addColorStop(.22,'rgba(255,255,255,.9)');glow.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
 const texture=new T.CanvasTexture(canvas);
 const colors=[0xff547c,0xffd45c,0x66eaff,0x9b82ff,0xffffff];
 const sparks=Array.from({length:120},(_,i)=>{
  const y=1-2*(i+.5)/120, a=i*2.39996323,r=Math.sqrt(1-y*y);
  const direction=new T.Vector3(r*Math.cos(a),y,r*Math.sin(a)).multiplyScalar(1.3+.7*Math.sin(i*17.3)**2);
  const material=new T.SpriteMaterial({map:texture,color:colors[i%colors.length],transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const sprite=new T.Sprite(material);root.add(sprite);return {sprite,material,direction};
 });
 const trail=Array.from({length:20},(_,i)=>{
  const material=new T.SpriteMaterial({map:texture,color:i%2?0xffce65:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const sprite=new T.Sprite(material);root.add(sprite);return {sprite,material};
 });
 function animate(time:number){
  const t=Math.max(0,time),age=t-.85;
  trail.forEach(({sprite,material},i)=>{
   const p=(t-i*.024)/.85;sprite.visible=p>=0&&p<1&&t<1.12;
   sprite.position.set(.08*Math.sin(p*4),.15+2.6*Math.max(0,p),0);
   sprite.scale.setScalar(.23*(1-i/24));material.opacity=(1-i/20)*.9;
  });
  sparks.forEach(({sprite,material,direction},i)=>{
   sprite.visible=age>=0&&t<FIREWORK_DURATION;
   const a=Math.max(0,age),travel=(1-Math.exp(-a*1.35))*1.45;
   sprite.position.copy(direction).multiplyScalar(travel);sprite.position.y+=2.75-.32*a*a;
   const fade=Math.max(0,1-a/(FIREWORK_DURATION-.85));
   sprite.scale.setScalar(.18*fade+.035);material.opacity=fade*(.65+.35*Math.sin(a*18+i)**2);
  });
 }
 root.userData.disposeEffect=()=>{texture.dispose();for(const p of [...sparks,...trail])p.material.dispose();};
 animate(0);return {root,animate};
}
