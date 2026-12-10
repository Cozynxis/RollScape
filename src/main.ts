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
const camera=new T.PerspectiveCamera(42, 1, 0.1, 150);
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
const mats=[0x67cbb0, 0x79d6b9, 0x67cbb0].map(color=>new T.MeshStandardMaterial( {
  color,roughness:.8
}));
const danger=new T.MeshStandardMaterial( {
  color:0xe98744,roughness:.6
});
const jumpMat=new T.MeshStandardMaterial( {
  color:0xf9db69
});
const box=new T.BoxGeometry(0.995, 0.24, 0.995);
let length = 220;
let selected = 0;
const levels = [
  { name: 'Emerald Peaks', length: 220, speed: 6, sky: 0x9bd6e5, colors: [0x67cbb0, 0x79d6b9, 0x67cbb0], stars: 1 },
  { name: 'Sunset Valley', length: 240, speed: 7, sky: 0xf6b78a, colors: [0xd9a35d, 0xe8b776, 0xd9a35d], stars: 2 },
  { name: 'Frozen Heights', length: 260, speed: 8, sky: 0xa5c7f5, colors: [0x7ea8db, 0x99bce9, 0x7ea8db], stars: 3 }
];
const course = new T.Group();
scene.add(course);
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
  course.add(o);
  return o;
}
function buildCourse() {
  for (const child of [...course.children]) {
    course.remove(child);
    if (child instanceof T.Mesh && child.geometry !== box) child.geometry.dispose();
  }
  tiles.clear();
  jumps.clear();
  obstacles.length = 0;
  const level = levels[selected];
  length = level.length;
  scene.background = new T.Color(level.sky);
  scene.fog = new T.Fog(level.sky, 25, 90);
  mats.forEach((mat, i) => mat.color.setHex(level.colors[i]));
  for(let row=-8;row<=length+5;row++) {
  for(let lane=-2;lane<=2;lane++) {
    const gap=row>15&&row<length-8&&row%19===0&&lane!==0&&lane!==1;
    if(gap)continue;
    tiles.add(lane+':'+row);
    mesh(box,mats[(lane+row+1000)%3],lane,-.12,-row);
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
}
buildCourse();
const ball=mesh(new T.SphereGeometry(.36,32,24),new T.MeshStandardMaterial( {
  color: 0xe51624, roughness: 0.32
}),0,.36,0);

scene.add(ball);
let state:'menu'|'playing'|'paused'|'ended'='menu',x=0,target=0,distance=0,y=.36,vy=0,last=0,drag=false,px=0,prevRow=-1;
const keys=new Set<string>();
let best=0;
try {
  best=Number(localStorage.getItem('rollscape-best-' + selected)||0)||0;
}catch {
}
function showRecord() {
  record.textContent='Best: '+best+'%';
}
showRecord();
function selectLevel(index: number) {
  selected = (index + levels.length) % levels.length;
  buildCourse();
  distance = x = target = 0;
  y = 0.36;
  state = 'menu';
  message.textContent = levels[selected].name;
  document.querySelector('#stars')!.textContent = '★'.repeat(levels[selected].stars) + '☆'.repeat(3 - levels[selected].stars);
  document.querySelector('#level-number')!.textContent = String(selected + 1).padStart(2, '0') + ' / 03';
  try { best = Number(localStorage.getItem('rollscape-best-' + selected) || 0) || 0; } catch { best = 0; }
  showRecord();
  play.textContent = 'Play';
  progress.textContent = '0%';
}
document.querySelector<HTMLButtonElement>('#prev')!.onclick = () => selectLevel(selected - 1);
document.querySelector<HTMLButtonElement>('#next')!.onclick = () => selectLevel(selected + 1);
function start() {
  x=target=distance=0;
  y=.36;
  vy=0;
  prevRow=-1;
  ball.rotation.set(0,0,0);
  state='playing';
  menu.hidden=true;
  document.body.classList.add('playing');
}
function end(win:boolean) {
  state='ended';
  document.body.classList.remove('playing');
  best=Math.max(best,Math.min(100,Math.floor(distance/length*100)));
  try {
    localStorage.setItem('rollscape-best-' + selected,String(best));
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
    document.body.classList.remove('playing');
    message.textContent='Paused';
    play.textContent='Resume';
    menu.hidden=false;
  }else if(state==='paused') {
    state='playing';
    menu.hidden=true;
    document.body.classList.add('playing');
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
  if (state === 'playing' && (e.pointerType === 'mouse' || drag)) {
    const movement = e.pointerType === 'mouse' ? e.movementX : e.clientX - px;
    target = T.MathUtils.clamp(target + movement * 5 / Math.min(innerWidth, 600), -2.15, 2.15);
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
    x = target;
    distance += levels[selected].speed * dt;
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
    ball.rotation.x -= levels[selected].speed * dt / 0.36;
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
  camera.position.set(0, 7.8, -distance + 7.2);
  camera.lookAt(0, 0, -distance - 3.2);
  sun.position.set(-8,14,-distance+6);
  sun.target.position.set(0,0,-distance-5);
  renderer.render(scene,camera);
}
requestAnimationFrame(frame);
