import * as T from 'three';
import './style.css';
const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const menu=document.querySelector<HTMLDivElement>('#menu')!;
const message=document.querySelector<HTMLParagraphElement>('#message')!;
const play=document.querySelector<HTMLButtonElement>('#play')!;
const progress=document.querySelector<HTMLSpanElement>('#progress')!;
const record=document.querySelector<HTMLParagraphElement>('#record')!;
const scene=new T.Scene();
 scene.background=new T.Color(0x9bd6e5);
 scene.fog=new T.Fog(0x9bd6e5,25,90);
const camera=new T.PerspectiveCamera(49,1,.1,150);
const renderer=new T.WebGLRenderer( {
  canvas,antialias:true
});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.add(new T.HemisphereLight(0xffffff,0x557c82,2));
const sun=new T.DirectionalLight(0xfff4db,2.4);
sun.position.set(-8,14,6);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera, {
  left:-12,right:12,top:15,bottom:-15,far:45
});
scene.add(sun,sun.target);
const mats=[0x52b9b0,0x63c8bb,0x45a7a4].map(color=>new T.MeshStandardMaterial( {
  color,roughness:.8
}));
const danger=new T.MeshStandardMaterial( {
  color:0xe98744,roughness:.6
});
const jumpMat=new T.MeshStandardMaterial( {
  color:0xf9db69
});
const box=new T.BoxGeometry(.97,.35,.97);
const length=220;
const tiles=new Set<string>();
interface Obstacle {
  mesh: T.Mesh;
  lane: number;
  row: number;
  moving: boolean;
}

const obstacles: Obstacle[] = [];
const jumps=new Set<string>();
function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number) {
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);
  o.castShadow=true;
  o.receiveShadow=true;
  scene.add(o);
  return o;
}
for(let row=-8;row<=length+5;row++) {
  for(let lane=-2;lane<=2;lane++) {
    const gap=row>15&&row<length-8&&row%19===0&&lane!==0&&lane!==1;
    if(gap)continue;
    tiles.add(lane+':'+row);
    mesh(box,mats[(lane+row+1000)%3],lane,-.175,-row);
    if(row>12&&row<length-8&&row%9===0&&lane===((row*7)%5)-2) {
      const o=mesh(new T.BoxGeometry(.85,1.15,.85),danger,lane,.575,-row);
      obstacles.push( {
        mesh:o,lane,row,moving:row%18===0
      });
    }
    if(row>10&&row%27===0&&lane===0) {
      jumps.add(lane+':'+row);
      mesh(new T.BoxGeometry(.8,.06,.8),jumpMat,lane,.03,-row);
    }
  }
}
const rockMat=new T.MeshStandardMaterial( {
  color:0x74a9a0,flatShading:true
});
for(let i=0;i<60;i++) {
  const side=i%2?1:-1;
  const h=4+(i*13%9);
  mesh(new T.ConeGeometry(2+i%4,h,4),rockMat,side*(7+i%5),-3,-i*4);
}
const ball=mesh(new T.SphereGeometry(.36,32,24),new T.MeshStandardMaterial( {
  color:0xf5f8ff,roughness:.28
}),0,.36,0);
const stripe=new T.Mesh(new T.TorusGeometry(.355,.035,8,40),new T.MeshStandardMaterial( {
  color:0x2689c2
}));
ball.add(stripe);
let state:'menu'|'playing'|'paused'|'ended'='menu',x=0,target=0,distance=0,y=.36,vy=0,last=0,drag=false,px=0,prevRow=-1;
const keys=new Set<string>();
let best=0;
try {
  best=Number(localStorage.getItem('rollscape-best')||0)||0;
}catch {
}
function showRecord() {
  record.textContent='Best: '+best+'%';
}
showRecord();
function start() {
  x=target=distance=0;
  y=.36;
  vy=0;
  prevRow=-1;
  ball.rotation.set(0,0,0);
  state='playing';
  menu.hidden=true;
}
function end(win:boolean) {
  state='ended';
  best=Math.max(best,Math.min(100,Math.floor(distance/length*100)));
  try {
    localStorage.setItem('rollscape-best',String(best));
  }catch {
  }
  showRecord();
  message.textContent=win?'Level complete!':'Run ended · '+Math.floor(distance/length*100)+'%';
  play.textContent='Play again';
  menu.hidden=false;
}
function pause() {
  if(state==='playing') {
    state='paused';
    message.textContent='Paused';
    play.textContent='Resume';
    menu.hidden=false;
  }else if(state==='paused') {
    state='playing';
    menu.hidden=true;
  }
}
play.onclick=()=> {
  if(state==='paused')pause();
  else start();
};
document.querySelector<HTMLButtonElement>('#pause')!.onclick=pause;
addEventListener('keydown',e=> {
  keys.add(e.key.toLowerCase());if(e.key==='Escape')pause();if(['ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=> {
  keys.clear();drag=false;if(state==='playing')pause();
});
canvas.onpointerdown=e=> {
  drag=true;
  px=e.clientX;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=> {
  if(drag) {
    target=T.MathUtils.clamp(target+(e.clientX-px)*5/Math.min(innerWidth,600),-2.15,2.15);
    px=e.clientX;
  }
};
canvas.onpointerup=canvas.onpointercancel=()=> {
  drag=false;
};
function resize() {
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);
resize();
function frame(now:number) {
  requestAnimationFrame(frame);
  const dt=Math.min(.04,(now-last)/1000||0);
  last=now;
  if(state==='playing') {
    const dx=(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')))*5*dt;
    target=T.MathUtils.clamp(target+dx,-2.15,2.15);
    const oldX=x;
    x+=(target-x)*(1-Math.exp(-18*dt));
    distance+=6*dt;
    const row=Math.round(distance),lane=Math.round(x);
    const ground=tiles.has(lane+':'+row);
    if(row!==prevRow&&jumps.has(lane+':'+row)&&y<=.38)vy=5.5;
    prevRow=row;
    if(y>.36||vy>0||!ground) {
      vy-=15*dt;
      y+=vy*dt;
    }
    if(ground&&y<=.36&&y>-.15&&vy<=0) {
      y=.36;
      vy=0;
    }
    ball.rotation.x-=6*dt/.36;
    ball.rotation.z-=(x-oldX)/.36;
    for(const o of obstacles) {
      if(o.moving)o.mesh.position.x=o.lane+Math.sin(distance*.45+o.row)*.65;
      if(Math.abs(o.row-distance)<.66&&Math.abs(o.mesh.position.x-x)<.72&&y<1.45&&y>-.3) {
        end(false);
        break;
      }
    }
    if(state==='playing') {
      if(y< -2)end(false);
      else if(distance>=length)end(true);
    }
    progress.textContent=Math.min(100,Math.floor(distance/length*100))+'%';
  }
  ball.position.set(x,y,-distance);
  camera.position.set(0,6.8,-distance+8.8);
  camera.lookAt(0,0,-distance-4.8);
  sun.position.set(-8,14,-distance+6);
  sun.target.position.set(0,0,-distance-5);
  renderer.render(scene,camera);
}
requestAnimationFrame(frame);
