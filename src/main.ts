import * as T from 'three';
import './style.css';
import { createMiniTree, createMediumTree, createLargeTree, setTreeTheme } from './models/trees';
const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const menu=document.querySelector<HTMLDivElement>('#menu')!;
const message=document.querySelector<HTMLParagraphElement>('#message')!;
const play=document.querySelector<HTMLButtonElement>('#play')!;
const progress=document.querySelector<HTMLSpanElement>('#progress')!;
const record=document.querySelector<HTMLParagraphElement>('#record')!;
const scene=new T.Scene();
 scene.background=new T.Color(0x9bd6e5);
 scene.fog=new T.Fog(0x9bd6e5,25,90);
const camera = new T.PerspectiveCamera(49, 1, 0.1, 150);
const BALL_RADIUS = 0.34;
const renderer=new T.WebGLRenderer( {
  canvas,antialias:true,alpha:true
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
const box=new T.BoxGeometry(0.995, 0.24, 0.995);
let length = 220;
let selected = 0;
const themeLevels = [
  { name: 'Forest', length: 220, speed: 6, sky: 0x09bde5, colors: [0x559d65, 0x72b87b, 0x386f49], stars: 1 },
  { name: 'Sunset Valley', length: 240, speed: 7, sky: 0xf6b78a, colors: [0xd9a35d, 0xe8b776, 0xd9a35d], stars: 2 },
  { name: 'Neon Circuit', length: 260, speed: 8, sky: 0x15151e, colors: [0x17192b, 0x202136, 0x17192b], stars: 3 },
  { name: 'Untextured', length: 240, speed: 6, sky: 0x09bde5, colors: [0x408ee1,0x519ce9,0x408ee1], stars: 2 }
];
const levels = [{ ...themeLevels[0] }, {name:'Desert',length:780,speed:6.5,sky:0xe9faff,colors:[0xd0c8a4,0xe6dfc5,0xb6ab89],stars:2},{name:'Seaworld',length:420,speed:6.5,sky:0x29bce9,colors:[0x287bb6,0x53c7e9,0x164c87],stars:2}];
themeLevels.push({ ...levels[1], name:'Desert',sky:0xd98639,colors:[0xc49b36,0xe1b94c,0xa77b25] },{...levels[1],name:'Desert Intro'});
levels.push({name:'Space',length:480,speed:7,sky:0x071d29,colors:[0x102536,0x18394a,0x0a1928],stars:3});
themeLevels.push({...levels[2],name:'Seaworld Blue'},{...levels[2],name:'Seaworld Purple',sky:0xe9a087,colors:[0x985cae,0xd18acb,0x633e8c]});
themeLevels.push({...levels[3],name:'Alien Planet'},{...levels[3],name:'Alien Territory',sky:0x132b40,colors:[0x13273c,0x1b3951,0x101e32]});
levels.push({name:'Halloween',length:480,speed:7,sky:0x536ee2,colors:[0x423b79,0x665ba3,0x29233f],stars:3});
themeLevels.push({...levels[4],name:'Skeleton Night'},{...levels[4],name:'Hurricane Night',sky:0x999999,colors:[0x555555,0x999999,0x292929]});
themeLevels.push({...levels[4],name:'Evening Christmas',sky:0x350d43,colors:[0xe6bf67,0xffe6a1,0x9b6246]},{...levels[4],name:'Christmas Night',sky:0x171b53,colors:[0x9ba9e8,0xe7edff,0x5b62a4]});
const forestBackgroundUrl = new URL('./forest-background.svg', document.baseURI).href;
const course = new T.Group();
const chunks = new Map<number, T.Group>();
const themeCannons: { row: number; theme: number; animate: (time: number) => boolean; fired: boolean; beam: T.Group }[] = [];
scene.add(course);
const tiles=new Set<string>();
type SpecialTile = { root: T.Group; lane: number; row: number; dx: number; dz: number; kind: 'move'|'auto'|'fall'|'instant'; age: number; touched: boolean };
const specialTiles: SpecialTile[] = [];
const fallingSurfaces: { material:T.MeshStandardMaterial; instant:boolean }[]=[];
const fragments: T.Mesh[] = [];
let deathTime = 0, deathCamera = 0, deathFall = false;
const soundFiles={morse:['Morse Code.ogg',.35],portal:['07_Portal2.ogg',.35],jump:['02_Jump.ogg',.35],crash:['03_Crash.ogg',.40],pickup:['04_Pickup.ogg',.30],fragile:['05_Fragile.ogg',.30],boom:['06_Boom_2.ogg',.30],explosion:['09_Explosion.ogg',.25],movement1:['10_Movement1.ogg',.25],sharp:['10_Sharp.ogg',.25],movement2:['11_Movement2.ogg',.30]} as const;
type SoundName=keyof typeof soundFiles;
const soundPool=new Map<SoundName,HTMLAudioElement[]>();
const soundLast=new Map<SoundName,number>();
let silentPreviewDepth=0;
function stopPreviewSounds(){for(const pool of soundPool.values())for(const audio of pool){audio.pause();audio.currentTime=0;}}
function playSound(name:SoundName){
  if(silentPreviewDepth>0||(!menu.hidden&&!(currentPage==='models'&&viewerOpen&&previewPlaying)))return;
  const now=performance.now();
  if(now-(soundLast.get(name)??-Infinity)<85)return;
  soundLast.set(name,now);
  const [file,volume]=soundFiles[name];
  let pool=soundPool.get(name);
  if(!pool){pool=[];soundPool.set(name,pool);}
  let audio=pool.find(a=>a.paused||a.ended);
  if(!audio){if(pool.length>=4)return;audio=new Audio(new URL('sounds/'+file,document.baseURI).href);pool.push(audio);}
  audio.volume=volume;audio.currentTime=0;void audio.play().catch(()=>{});
}
const heardCubes=new Set<T.Object3D>();
function activateTile(tile: SpecialTile) {
  if (tile.age >= 0) return;
  tile.age = 0;
  if(tile.kind==='instant')playSound('fragile');
  if(tile.kind==='move')playSound('movement2');
  tiles.delete(tile.lane+':'+tile.row);
  if(tile.kind==='instant') {
    for(const neighbor of specialTiles) {
      if(neighbor.kind==='instant' && neighbor.age<0 && Math.abs(neighbor.lane-tile.lane)+Math.abs(neighbor.row-tile.row)===1) activateTile(neighbor);
    }
  }
  if (tile.kind === 'move' || tile.kind === 'auto') {
    if(selected===4&&tile.kind==='move'){for(const neighbor of specialTiles){if(neighbor.kind==='move'&&neighbor.age<0&&neighbor.row===tile.row&&Math.abs(neighbor.lane-tile.lane)===1)activateTile(neighbor);}}
    const nextLane = tile.lane + tile.dx, nextRow = tile.row + tile.dz;
    const next = specialTiles.find(t => t.kind === 'auto' && t.age < 0 && t.lane === nextLane && t.row === nextRow);
    if (next) activateTile(next);
    tiles.add(nextLane+':'+nextRow);
  }
}
function makeSpecialTile(lane:number,row:number,kind:SpecialTile['kind'],dx=0,dz=0) {
  const root = new T.Group();
  root.position.set(lane,0,-row);
  course.add(root);
  const falling=kind==='fall'||kind==='instant';
  if(falling) {
    const instant=kind==='instant';
    const stripeCanvas=document.createElement('canvas');
    stripeCanvas.width=stripeCanvas.height=128;
    const ctx=stripeCanvas.getContext('2d')!;
    ctx.fillStyle=instant?'#73d6b3':'#f6b345'; ctx.fillRect(0,0,128,128);
    ctx.strokeStyle=instant?'#286b69':'#54322d'; ctx.lineWidth=7;
    for(let i=-128;i<256;i+=16){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+128,128);ctx.stroke();}
    ctx.clearRect(15,15,98,98);
    const texture=new T.CanvasTexture(stripeCanvas); texture.colorSpace=T.SRGBColorSpace;
    const surface=new T.MeshStandardMaterial({color:instant?0x447caa:0x302438,roughness:.95,transparent:instant,opacity:instant?.48:1,depthWrite:!instant});
    surface.color.copy(mats[0].color).lerp(new T.Color(instant?0x447caa:0x302438),instant?.35:.72);
    fallingSurfaces.push({material:surface,instant});
    part(root,new T.BoxGeometry(.78,.09,.78),surface,0,-.025,0);
    const border=part(root,new T.PlaneGeometry(.98,.98),new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.1,depthWrite:false}),0,.025,0);
    border.rotation.x=-Math.PI/2;
  } else {
    part(root,box,kind==='auto'?pulseMaterial:pink,0,-.12,0);
    part(root,new T.BoxGeometry(.83,.035,.83),mats[0],0,.006,0);
  }
  const arrow = new T.Shape();
  arrow.moveTo(-.22,-.15); arrow.lineTo(0,.23); arrow.lineTo(.22,-.15); arrow.closePath();
  const mark = part(root,new T.ShapeGeometry(arrow),kind==='auto'?pulseMaterial:dark,0,.03,0);
  mark.rotation.x=-Math.PI/2;
  mark.rotation.z=dx===1?-Math.PI/2:dx===-1?Math.PI/2:0;
  if(falling) mark.visible=false;
  specialTiles.push({root,lane,row,kind,dx,dz,age:-1,touched:false});
  tiles.add(lane+':'+row);
}

interface Obstacle {
  mesh: T.Object3D;
  lane: number;
  row: number;
  moving: boolean;
}

const obstacles: Obstacle[] = [];
const jumps = new Set<string>();
const gems: T.Mesh[] = [];
const jumpPads:{root:T.Group;animate:(age:number)=>void;hit:number}[]=[];
const pulseMaterial = new T.MeshStandardMaterial({ color: 0xffdd39, emissive: 0xffa500, emissiveIntensity: 0.3 });
const lasers: { beam: T.Group; row: number; lane: number }[] = [];
const lasersMaterial = new T.MeshBasicMaterial({ color: 0x7dffff, transparent: true, opacity: 0.55, depthWrite: false });
const hammers: { pivot: T.Group; row: number; lane: number }[] = [];
const trim = new T.MeshStandardMaterial({ color: 0x9ad7ff });
const pink = new T.MeshStandardMaterial({ color: 0xff168c, emissive: 0x9c0751, emissiveIntensity: 0.5 });
const dark = new T.MeshStandardMaterial({ color: 0x20202a });


const gemMaterial = new T.MeshStandardMaterial({ color: 0xff7935, flatShading: true });
function part(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const item = new T.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

const ballMaterial = new T.MeshStandardMaterial({ color: 0xe51624, roughness: 0.32 });
const themes = [
  { tree: ['#61462d','#235a39','#3b8050','#76ad65'], ball: 0xd7e9a1, base: 0x927342, housing: 0x344c39, rock: 0x245d42, body: 0x3e5940, top: 0xa2c58a, accent: 0x9de56c, wood: 0x795335, green: 0x4b9158, gem: 0xffd66b, jump: 0xd8e96b },
  { tree: ['#684535','#a75b28','#d98b42','#ffbd70'], ball: 0xff6a24, base: 0xb87936, housing: 0x633e32, rock: 0xb96c4b, body: 0x704638, top: 0xe9b77d, accent: 0xffb13b, wood: 0xa66c42, green: 0xd98b42, gem: 0xffe18a, jump: 0xffce68 },
  { tree: ['#463046','#5c294e','#92316b','#ff78c4'], ball: 0xc13cff, base: 0xb82c75, housing: 0x242038, rock: 0x35304f, body: 0x20202a, top: 0x625781, accent: 0xff168c, wood: 0x54465d, green: 0x92316b, gem: 0x46f6ff, jump: 0x9a65ff },
  { tree: ['#754C35','#287E70','#328E7E','#59B5A2'], ball: 0xe51624, base: 0xd5ad42, housing: 0x55595a, rock: 0x087d82, body: 0x55595a, top: 0xa6adaa, accent: 0x48dfe0, wood: 0x94684e, green: 0x318d79, gem: 0xff7935, jump: 0xffdd39 },
  {tree:['#98632e','#16834b','#209953','#3db65f'],ball:0xe7b23a,base:0xd8ad48,housing:0x916331,rock:0xb95b32,body:0x96602c,top:0xe0b75b,accent:0xffd65b,wood:0xa96b30,green:0x168c49,gem:0xffe994,jump:0xf9e17a},
  {tree:['#888888','#77a9aa','#99cccc','#bceeee'],ball:0x448ecb,base:0xadc4d0,housing:0x637b8a,rock:0xc9e7ed,body:0x647b8a,top:0xc0dce5,accent:0x56c9df,wood:0x9caab0,green:0x75b9bc,gem:0x55cbe5,jump:0xf1d66a}
];
themes.push({...themes[3],ball:0x72e9ff,base:0x185b99,housing:0x18447e,rock:0x256fa8,body:0x154e85,top:0x70d9f3,accent:0x39e8ff,gem:0x8ffaff,jump:0x9ff5ff},{...themes[3],ball:0xffb6df,base:0x8e4a9e,housing:0x61356f,rock:0x995aa5,body:0x743c8a,top:0xe5a1d9,accent:0xff92d8,gem:0xffd5a5,jump:0xffd2a3});
themes.push({...themes[3],tree:['#153d43','#16474e','#23616a','#37c7c8'],ball:0xffa43c,base:0x174c55,housing:0x13262f,rock:0x15353f,body:0x172b35,top:0x285864,accent:0x00ffdb,wood:0x17434c,green:0x24717b,gem:0xafffff,jump:0xffc42c},{...themes[3],tree:['#19364b','#24485e','#34647e','#70caff'],ball:0xffa43c,base:0x234d69,housing:0x182b40,rock:0x1b3d58,body:0x182c40,top:0x345d78,accent:0x59d9ff,wood:0x23455f,green:0x34758e,gem:0xd5faff,jump:0xffc42c});
const cubeTop = new T.MeshStandardMaterial({ roughness: 0.7 });
function beveledBlock(width: number, height: number, cut: number) {
  const h = width / 2;
  const shape = new T.Shape();
  [[-h+cut,-h],[h-cut,-h],[h,-h+cut],[h,h-cut],[h-cut,h],[-h+cut,h],[-h,h-cut],[-h,-h+cut]].forEach(([x,z],i) => i ? shape.lineTo(x,z) : shape.moveTo(x,z));
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(-Math.PI/2);
  return geometry;
}
function addClassicCube(group: T.Group) {
    group.userData.classicCube=true;
    part(group, beveledBlock(0.86, 0.08, 0.10), pink, 0, 0, 0);
    part(group, beveledBlock(0.80, 0.54, 0.10), dark, 0, 0.08, 0);
    part(group, beveledBlock(0.86, 0.08, 0.10), cubeTop, 0, 0.62, 0);
    part(group, beveledBlock(0.60, 0.025, 0.07), pink, 0, 0.70, 0);
    part(group, beveledBlock(0.48, 0.025, 0.06), cubeTop, 0, 0.725, 0);
}
const palms:{row:number;animate:(t:number)=>void}[]=[];
function makePalm(parent:T.Group) {
  const root=new T.Group();parent.add(root);
  const trunk=new T.Group(),crown=new T.Group();root.add(trunk,crown);
  const bark=new T.MeshStandardMaterial({roughness:1,flatShading:true});
  const leaf=new T.MeshStandardMaterial({roughness:1,flatShading:true,side:T.DoubleSide});
  const shade=leaf.clone();
  const vein=leaf.clone();
  for(let i=0;i<8;i++){
    const bottom=.23*Math.pow(1-i/9,1.7)+.035;
    const top=.23*Math.pow(1-(i+1)/9,1.7)+.035;
    part(trunk,new T.CylinderGeometry(top,bottom,.16,6),bark,0,i*.155+.08,0);
  }
  const leaves:T.Group[]=[];
  for(let i=0;i<6;i++){
    const pivot=new T.Group();crown.add(pivot);pivot.rotation.y=i*Math.PI/3;pivot.rotation.order='YXZ';
    const points=[new T.Vector3(0,0,0),new T.Vector3(-.19,0,.30),new T.Vector3(-.12,-.06,.72),new T.Vector3(0,-.19,1.04),new T.Vector3(.12,-.06,.72),new T.Vector3(.19,0,.30),new T.Vector3(0,.12,.43)];
    const verts:number[]=[];
    for(let j=0;j<6;j++){for(const k of [j,(j+1)%6,6])verts.push(...points[k].toArray());}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
    for(let j=0;j<6;j++)g.addGroup(j*3,3,j<3?0:1);
    const blade=new T.Mesh(g,[leaf,shade]);pivot.add(blade);blade.castShadow=true;
    const spine=new T.BufferGeometry();spine.setAttribute('position',new T.Float32BufferAttribute([-.012,.005,0,.012,.005,0,0,.126,.43,-.012,.126,.43,.012,.126,.43,0,-.185,1.04],3));spine.computeVertexNormals();pivot.add(new T.Mesh(spine,vein));leaves.push(pivot);
  }
  const animate=(t:number)=>{
    const open=T.MathUtils.smoothstep(t,.15,.65);
    trunk.scale.set(1,1,1);
    crown.position.set(0,1.24,0);
    bark.color.setHex(activeTheme===4?0xb58238:themes[activeTheme].wood);
    leaf.color.setHex(activeTheme===4?0x20b34b:themes[activeTheme].green);
    shade.color.copy(leaf.color).multiplyScalar(.72);
    vein.color.copy(leaf.color).lerp(new T.Color(0x9ee66b),.22);
    leaves.forEach((l,i)=>{
      l.rotation.x=T.MathUtils.lerp(-Math.PI*.46,.25+(i%3)*.09,open);
      l.scale.set(1,1,1);
      l.position.set(Math.sin(i*Math.PI/3)*.045,0,Math.cos(i*Math.PI/3)*.045);
    });
  };
  animate(0);return {root,animate};
}
function makeLaserTower(parent:T.Group) {
  const root=new T.Group();parent.add(root);
  part(root,box,trim,0,-.12,0);
  part(root,new T.BoxGeometry(.94,.035,.94),mats[0],0,.006,0);
  const tower=new T.Group();root.add(tower);
  tower.scale.set(1.75,1.95,1.75);
  const marker=part(root,new T.BoxGeometry(.24,.035,.24),laserRing,0,.045,0);
  const markerCore=part(root,new T.BoxGeometry(.13,.04,.13),laserCore,0,.065,0);
  const blocks:T.Group[]=[];
  for(let i=0;i<3;i++){
    const block=new T.Group();tower.add(block);blocks.push(block);
    part(block,beveledBlock(.52,.46,.035),laserBase,0,0,0);
    part(block,new T.BoxGeometry(.24,.24,.025),laserHousing,0,.24,.264);
    part(block,new T.BoxGeometry(.15,.15,.028),laserRing,0,.24,.28);
  }
  part(blocks[2],new T.BoxGeometry(.30,.045,.30),laserRing,0,.48,0);
  part(blocks[2],new T.BoxGeometry(.22,.045,.22),laserBase,0,.52,0);
  const beam=new T.Group();blocks[0].add(beam);
  for(const [radius,material] of [[.055,laserCore],[.085,lasersMaterial],[.12,laserHalo]] as [number,T.Material][]){
    const light=part(beam,new T.CylinderGeometry(radius,radius,3.8,16),material,0,.24,2.18);
    light.rotation.x=Math.PI/2;light.castShadow=false;light.receiveShadow=false;
  }
  const sparks:T.Mesh[]=[];
  for(let i=0;i<8;i++){const spark=part(blocks[0],new T.OctahedronGeometry(.025),laserCore,0,.24,.31);spark.castShadow=false;sparks.push(spark);}
  const animate=(time:number)=>{
    const t=((time%3.2)+3.2)%3.2;
    const rise=T.MathUtils.smoothstep(t,0,.65)*(1-T.MathUtils.smoothstep(t,2.6,3.2));
    blocks.forEach((block,i)=>{block.position.y=-.46+(i+1)*.47*rise;block.visible=block.position.y>-.44;});
    marker.visible=rise<.15; markerCore.visible=marker.visible;
    const power=T.MathUtils.smoothstep(t,.75,.9)*(1-T.MathUtils.smoothstep(t,2.25,2.45));
    const charge=T.MathUtils.smoothstep(t,.25,.75)*(1-T.MathUtils.smoothstep(t,.75,.95));
    tower.position.x=Math.sin(t*35)*charge*.012;
    sparks.forEach((spark,i)=>{const a=i*Math.PI/4+t*3;spark.visible=charge+power>.03;spark.position.set(Math.cos(a)*.12,.24+Math.sin(a)*.12,.31+power*((t+i/8)%1));spark.scale.setScalar(Math.max(.001,charge+power));});
    beam.visible=power>.01;beam.scale.set(Math.max(.001,power),Math.max(.001,power),Math.max(.001,power));
    return power>.01;
  };
  animate(0);return {root,animate,beam};
}
function makeCactus(parent:T.Group) {
  const root=new T.Group(); parent.add(root);
  const body=new T.Group(); root.add(body);
  const green=new T.MeshStandardMaterial({color:0x249b45,roughness:.86,flatShading:true});
  const black=new T.MeshStandardMaterial({color:0x171b18,roughness:.9});
  const bud=new T.Group();root.add(bud);
  part(bud,new T.SphereGeometry(.13,8,5),green,0,.065,0).scale.y=.65;
  part(bud,new T.SphereGeometry(.055,6,4),green,.075,.09,0);
  const spikes:T.Mesh[]=[];
  const segment=(x:number,y:number,z:number,height:number,radius:number,tilt=0)=>{
    const stem=new T.Group();stem.position.set(x,y,z);stem.rotation.z=tilt;body.add(stem);
    part(stem,new T.CylinderGeometry(radius*.86,radius,height,8),green,0,height/2,0);
    part(stem,new T.SphereGeometry(radius*.86,8,4),green,0,height,0);
    for(let j=0;j<Math.ceil(height/.22);j++)for(let k=0;k<6;k++){
      const a=k*Math.PI/3+j*.37;
      const n=new T.Vector3(Math.cos(a),.12,Math.sin(a)).normalize();
      const spike=part(stem,new T.ConeGeometry(.023,.12,4),black,Math.cos(a)*radius*.94,.12+j*.21,Math.sin(a)*radius*.94);
      spike.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);
      spikes.push(spike);
    }
  };
  segment(0,0,0,1.05,.17);
  segment(-.16,.34,0,.43,.105,.95);
  segment(-.50,.58,0,.34,.105);
  segment(.15,.53,0,.34,.10,-.95);
  segment(.42,.73,0,.27,.10);
  const animate=(t:number)=>{
    green.color.setHex(activeTheme===4?0x249b45:themes[activeTheme].green);
    black.color.setHex(activeTheme===4?0x171b18:themes[activeTheme].housing).multiplyScalar(activeTheme===4?1:.45);
    const growth=T.MathUtils.smoothstep(t,.12,.60);
    body.visible=growth>.001;
    body.scale.set(1,Math.max(.001,growth),1);
    const budScale=1-T.MathUtils.smoothstep(t,.12,.32);
    bud.visible=budScale>.001;
    bud.scale.setScalar(Math.max(.001,budScale));
    spikes.forEach((spike,i)=>{
      const start=.60+(i%9)*.025;
      const p=T.MathUtils.smoothstep(t,start,start+.24);
      spike.visible=p>.001;spike.scale.setScalar(Math.max(.001,p));
    });
  };
  animate(0);return {root,animate};
}
function makeScorpion(parent:T.Group) {
  const root=new T.Group();parent.add(root);
  const animal=new T.Group();root.add(animal);
  const shell=new T.MeshStandardMaterial({color:0xc67b32,roughness:.72,flatShading:true});
  const gold=shell.clone(), joint=shell.clone();
  const eye=new T.MeshStandardMaterial({color:0x171312,roughness:.25});
  const glint=new T.MeshStandardMaterial({color:0xfff3d4});
  const oval=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>{
    const mesh=part(p,new T.SphereGeometry(1,10,6),m,x,y,z);mesh.scale.set(a,b,c);return mesh;
  };
  const link=(p:T.Object3D,a:T.Vector3,b:T.Vector3,r:number,m:T.Material)=>{
    const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const mesh=part(p,new T.CylinderGeometry(r*.78,r,d.length(),7),m,mid.x,mid.y,mid.z);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return mesh;
  };
  const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  for(let i=0;i<5;i++)oval(animal,i%2?gold:shell,0,.24,-.24+i*.105,.25-i*.008,.14,.12);
  oval(animal,shell,0,.25,.29,.23,.16,.19);
  for(const side of [-1,1]){
    oval(animal,eye,side*.09,.33,.435,.048,.052,.037);
    oval(animal,glint,side*.09-.012,.35,.463,.012,.012,.009);
  }
  const legs:{pivot:T.Group;side:number;index:number}[]=[];
  const claws:{arm:T.Group;fingers:T.Group[];side:number}[]=[];
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const pivot=new T.Group();animal.add(pivot);pivot.position.set(side*.18,.22,-.25+i*.15);
      const knee=v(side*.19,.07,(i-1.5)*.045),foot=v(side*.32,-.20,(i-1.5)*.085);
      link(pivot,v(0,0,0),knee,.043,shell);oval(pivot,joint,knee.x,knee.y,knee.z,.045,.045,.045);
      link(pivot,knee,foot,.032,gold);legs.push({pivot,side,index:i});
    }
    const arm=new T.Group();animal.add(arm);arm.position.set(side*.16,.24,.31);
    link(arm,v(0,0,0),v(side*.16,.02,.15),.065,joint);
    link(arm,v(side*.16,.02,.15),v(side*.19,.02,.30),.075,shell);
    oval(arm,gold,side*.19,.02,.31,.12,.085,.12);
    const fingers:T.Group[]=[];
    for(const direction of [-1,1]){
      const finger=new T.Group();arm.add(finger);finger.position.set(side*.19+direction*.065,.02,.36);
      link(finger,v(0,0,0),v(direction*.045,0,.105),.047,shell);
      link(finger,v(direction*.045,0,.105),v(-direction*.045,0,.19),.035,gold);
      fingers.push(finger);
    }
    claws.push({arm,fingers,side});
  }
  const tail=new T.Group();animal.add(tail);tail.position.set(0,.25,-.30);
  const points=[v(0,0,0),v(0,.09,-.15),v(0,.24,-.25),v(0,.42,-.24),v(0,.56,-.13),v(0,.59,.02)];
  for(let i=1;i<points.length;i++){
    link(tail,points[i-1],points[i],.085-i*.008,i%2?gold:shell);
    oval(tail,joint,points[i].x,points[i].y,points[i].z,.077-i*.006,.077-i*.006,.077-i*.006);
  }
  link(tail,points[5],v(0,.47,.12),.048,joint);
  const animate=(t:number)=>{
    shell.color.setHex(activeTheme===4?0xc67b32:themes[activeTheme].wood);
    gold.color.copy(shell.color).lerp(new T.Color(activeTheme===4?0xffc66b:themes[activeTheme].accent),.42);
    joint.color.copy(shell.color).multiplyScalar(.53);
    const crouch=T.MathUtils.smoothstep(t,.12,.32)*(1-T.MathUtils.smoothstep(t,.32,.40));
    const jump=T.MathUtils.clamp((t-.36)/.55,0,1);
    const air=4*jump*(1-jump);
    const land=T.MathUtils.smoothstep(t,.90,.98)*(1-T.MathUtils.smoothstep(t,.98,1.18));
    animal.position.y=.48*air-.06*crouch-.045*land;
    animal.scale.set(1+.08*(crouch+land),1-.18*(crouch+land)+.07*air,1+.06*land);
    legs.forEach(({pivot,side,index})=>{pivot.rotation.z=side*(.35*air-.18*(crouch+land));pivot.rotation.y=side*.09*air*(index%2?1:-1);});
    const opening=T.MathUtils.smoothstep(t,1.05,1.28)*(1-T.MathUtils.smoothstep(t,1.28,1.43));
    claws.forEach(({arm,fingers,side})=>{arm.rotation.x=-.25*air-.12*opening;arm.rotation.y=side*.12*opening;fingers.forEach((f,i)=>f.rotation.y=(i===0?-1:1)*(.08+.60*opening));});
    tail.rotation.x=.24*crouch-.30*air+.16*land-.12*opening;
  };
  animate(0);return {root,animate};
}
function makeCamel(parent:T.Group, direction:number) {
  const root=new T.Group();parent.add(root);root.rotation.y=direction*Math.PI/2;
  const animal=new T.Group();root.add(animal);
  const fur=new T.MeshStandardMaterial({color:0xc68b48,flatShading:true,roughness:.9});
  const light=fur.clone(),darkFur=fur.clone();
  const eyes=new T.MeshStandardMaterial({color:0x201711,roughness:.3});
  const shine=new T.MeshStandardMaterial({color:0xfff4df});
  const oval=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>{
    const mesh=part(p,new T.SphereGeometry(1,12,8),m,x,y,z);mesh.scale.set(a,b,c);return mesh;
  };
  oval(animal,fur,0,.79,-.08,.34,.34,.62);
  for(const z of [-.32,.15])oval(animal,light,0,1.10,z,.27,.39,.25);
  const neck=new T.Group();animal.add(neck);neck.position.set(0,.84,.38);
  oval(neck,fur,0,.18,.16,.19,.32,.19).rotation.x=.62;
  oval(neck,light,0,.40,.32,.15,.25,.16).rotation.x=.38;
  const head=new T.Group();neck.add(head);head.position.set(0,.56,.42);
  oval(head,fur,0,0,.04,.19,.17,.24);
  oval(head,light,0,-.065,.23,.18,.13,.19);
  for(const side of [-1,1]){
    oval(head,darkFur,side*.065,-.025,.365,.025,.018,.012);
    oval(head,eyes,side*.17,.045,.12,.035,.045,.045);
    oval(head,shine,side*.192,.058,.135,.012,.014,.014);
    oval(head,fur,side*.15,.12,-.045,.065,.065,.06).rotation.z=-side*.35;
    oval(head,darkFur,side*.17,.13,-.01,.035,.035,.025).rotation.z=-side*.35;
  }
  oval(head,darkFur,0,-.135,.29,.145,.012,.09);
  const legs:{hip:T.Group;knee:T.Group;front:boolean}[]=[];
  for(const side of [-1,1])for(const front of [false,true]){
    const hip=new T.Group();animal.add(hip);hip.position.set(side*.19,.68,front?.31:-.43);
    oval(hip,fur,0,-.14,0,.095,.23,.095);
    const knee=new T.Group();hip.add(knee);knee.position.y=-.32;
    oval(knee,light,0,-.14,0,.055,.19,.06);
    oval(knee,darkFur,0,-.30,.035,.083,.055,.10);
    legs.push({hip,knee,front});
  }
  const tail=new T.Group();animal.add(tail);tail.position.set(0,.88,-.62);
  oval(tail,fur,0,-.15,-.06,.045,.20,.045).rotation.x=.3;
  oval(tail,darkFur,0,-.32,-.11,.065,.09,.065);
  const animate=(t:number)=>{
    fur.color.setHex(activeTheme===4?0xc68b48:themes[activeTheme].wood);
    light.color.copy(fur.color).lerp(new T.Color(activeTheme===4?0xffdb9c:themes[activeTheme].top),.4);
    darkFur.color.copy(fur.color).multiplyScalar(.48);
    const rise=T.MathUtils.smoothstep(t,.25,1.05);
    animal.position.y=-.40*(1-rise);
    legs.forEach(({hip,knee,front})=>{hip.rotation.x=(front?1:-1)*1.12*(1-rise);knee.rotation.x=(front?-1:1)*1.75*(1-rise);});
    const nod=T.MathUtils.smoothstep(t,1.05,1.28)*(1-T.MathUtils.smoothstep(t,1.28,1.65));
    neck.rotation.x=.25*(1-rise)+.14*nod;head.rotation.y=.23*nod;head.rotation.x=.20*nod;
    tail.rotation.z=.35*Math.sin(t*9)*T.MathUtils.smoothstep(t,.3,.6)*(1-T.MathUtils.smoothstep(t,1.5,1.9));
  };
  animate(0);return {root,animate};
}
function makeObstacle(lane: number, row: number) {
  const group = new T.Group();
  group.position.set(lane, 0, -row);
  course.add(group);
  if(selected===1&&row>=72&&row%36!==9){const plant=row%18===0?makeCactus(group):row%3===0?makeScorpion(group):makePalm(group);palms.push({row,animate:plant.animate});}
  else if (selected===1 || row % 36 === 9) {
    addClassicCube(group);
  } else {
    const { tree } = row % 27 === 0 ? createLargeTree() : row % 18 === 0 ? createMediumTree() : createMiniTree();
    group.add(tree);
    animateTreeRise(tree,0);
    palms.push({row,animate:t=>animateTreeRise(tree,t)});
  }
  return group;
}

function animateTreeRise(tree:T.Group,time:number){
 const crown=tree.children.find(child=>child instanceof T.Group);
 const trunk=tree.children.find(child=>child instanceof T.Mesh);
 if(!crown||!trunk)return;
 const pieces=[trunk,...crown.children];
 const mini=crown.children.some(child=>child.name.startsWith('side_'));
 for(let i=0;i<pieces.length;i++){
   const piece=pieces[i];
   const stage=mini?(i===0?0:i===1?1:2):i===0?0:1+Math.floor((i-1)/2);
   const p=T.MathUtils.clamp((time-.08-stage*.095)/.09,0,1);
   const rise=1-Math.pow(1-p,2);
   if(piece.userData.treeRestY===undefined)piece.userData.treeRestY=piece.position.y;
   piece.visible=p>0;
   piece.position.y=piece.userData.treeRestY-(1-rise)*.65;
 }
}

function hammerHead(width: number, height: number, depth: number, bevel: number) {
  const shape = new T.Shape();
  const w = width / 2;
  const h = height / 2;
  shape.moveTo(-w, -h);
  shape.lineTo(w, -h * 0.78);
  shape.lineTo(w, h * 0.78);
  shape.lineTo(-w, h);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    steps: 1
  });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return geometry;
}

function hammerSwing(time: number, phase = 0) {
  const cycle = ((time + phase * 0.17) % 2 + 2) % 2;
  const p=cycle<1?cycle:2-cycle;
  return Math.PI*(p<.5?.5*Math.pow(p*2,2.8):1-.5*Math.pow((1-p)*2,2.8));
}

function laserSwing(time: number, phase = 0) {
  return Math.sin(time * 0.95 + phase) * T.MathUtils.degToRad(35);
}

function makeHammer(lane: number, row: number, parent: T.Group = course) {
  const pivot = new T.Group();
  pivot.position.set(lane, 0.35, -row);
  parent.add(pivot);

  // The stationary circular bearing uses the same palette as the laser.
  const bearing = new T.Group();
  bearing.position.copy(pivot.position);
  parent.add(bearing);
  const cylinder = (parent: T.Group, radius: number, depth: number, material: T.Material, z: number) => {
    const mesh = part(parent, new T.CylinderGeometry(radius, radius, depth, 24), material, 0, 0, z);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  cylinder(bearing, 0.34, 0.46, laserHousing, 0);
  for (const side of [-1, 1]) {
    cylinder(bearing, 0.36, 0.08, laserBase, side * 0.23);
    cylinder(bearing, 0.275, 0.045, laserRing, side * 0.285);
    cylinder(bearing, 0.215, 0.045, dark, side * 0.32);
    cylinder(bearing, 0.18, 0.05, cubeTop, side * 0.35);
  }

  // A tapered, faceted handle and collar.
  part(pivot, new T.BoxGeometry(1.03, 0.15, 0.17), laserHousing, 0.57, 0, 0);
  part(pivot, new T.BoxGeometry(0.65, 0.035, 0.12), cubeTop, 0.65, 0.08, 0);
  part(pivot, new T.BoxGeometry(0.25, 0.21, 0.23), dark, 0.36, 0, 0);
  part(pivot, new T.BoxGeometry(0.19, 0.19, 0.21), cubeTop, 0.91, 0, 0);

  // Broad trapezoidal head with two turquoise end bands.
  const head = new T.Group();
  head.position.x = 1.18;
  pivot.add(head);
  part(head, hammerHead(0.56, 0.82, 0.64, 0.045), laserHousing, 0, 0, 0);
  for (const side of [-1, 1]) {
    part(head, hammerHead(0.57, 0.115, 0.65, 0.025), laserRing, 0, side * 0.32, 0);
    part(head, hammerHead(0.54, 0.055, 0.61, 0.015), dark, 0, side * 0.405, 0);
  }
  hammers.push({ pivot, row, lane });
}

function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number) {
  const o=new T.Mesh(g,m);
  o.position.set(x,y,z);
  o.castShadow=true;
  o.receiveShadow=true;
  course.add(o);
  return o;
}
const rockMat = new T.MeshStandardMaterial({ flatShading: true });
const laserHalo = new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false });
let activeTheme = 0;
const laserBase = new T.MeshStandardMaterial({ roughness: 0.65 });
const laserHousing = new T.MeshStandardMaterial({ roughness: 0.8 });
const laserRing = new T.MeshStandardMaterial({ roughness: 0.55, emissiveIntensity: 0.35 });
const laserCore = new T.MeshBasicMaterial({ color: 0xffffff });

function makeRotatingLaser(lane: number, row: number, parent: T.Group = course) {
  const base = new T.Group();
  base.position.set(lane, 0.02, -row);
  parent.add(base);
  part(base, beveledBlock(0.94, 0.09, 0.08), laserBase, 0, 0, 0);
  part(base, beveledBlock(0.82, 0.06, 0.08), laserHousing, 0, 0.09, 0);
  for (const side of [-1, 1]) {
    part(base, new T.BoxGeometry(0.07, 0.30, 0.16), laserBase, 0, 0.19, side * 0.34);
  }
  const pivot = new T.Group();
  pivot.position.y = 0.40;
  base.add(pivot);
  const drum = part(pivot, new T.CylinderGeometry(0.34, 0.34, 0.52, 24), laserHousing, 0, 0, 0);
  drum.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const cap = part(pivot, new T.CylinderGeometry(0.36, 0.36, 0.07, 24), laserBase, 0, 0, side * 0.27);
    cap.rotation.x = Math.PI / 2;
    const ring = part(pivot, new T.TorusGeometry(0.25, 0.035, 6, 24), laserRing, 0, 0, side * 0.315);
    ring.rotation.z = Math.PI / 12;
    const hub = part(pivot, new T.CylinderGeometry(0.14, 0.14, 0.035, 16), laserHousing, 0, 0, side * 0.32);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const spoke = part(pivot, new T.BoxGeometry(0.025, 0.075, 0.018), laserRing, Math.sin(angle)*0.20, Math.cos(angle)*0.20, side*0.34);
      spoke.rotation.z = -angle;
    }
  }
  part(pivot, new T.CylinderGeometry(0.15, 0.19, 0.30, 8), laserHousing, 0, 0.40, 0);
  part(pivot, new T.CylinderGeometry(0.18, 0.18, 0.065, 16), laserHousing, 0, 0.53, 0);
  part(pivot, new T.CylinderGeometry(0.16, 0.16, 0.065, 16), laserRing, 0, 0.57, 0);
  const beam = new T.Group();
  pivot.add(beam);
  beam.position.y = 0.60;
  for (const [radius, material] of [[0.065, laserCore], [0.105, lasersMaterial], [0.15, laserHalo]] as [number, T.Material][]) {
    const light = part(beam, new T.CylinderGeometry(radius, radius, 3.8, 16), material, 0, 1.9, 0);
    light.castShadow = false;
    light.receiveShadow = false;
  }
  lasers.push({ beam: pivot, row, lane });
}

// Stylized theme-transition prop, independent of the rotating obstacle.
function makeThemeCannon(parent: T.Group) {
  const root = new T.Group();
  parent.add(root);
  part(root, beveledBlock(0.94, 0.09, 0.08), laserBase, 0, 0, 0);
  part(root, beveledBlock(0.76, 0.08, 0.07), laserHousing, 0, 0.09, 0);
  part(root, beveledBlock(0.62, 0.10, 0.06), cubeTop, 0, 0.17, 0);
  const head = new T.Group();
  head.position.y = 0.55;
  root.add(head);
  const shell = part(head, new T.CylinderGeometry(0.36, 0.36, 0.25, 32), laserHousing, 0, 0, 0);
  shell.rotation.x = Math.PI / 2;
  const rim = part(head, new T.TorusGeometry(0.30, 0.045, 8, 32), cubeTop, 0, 0, 0.14);
  const glow = new T.MeshStandardMaterial({ color: laserRing.color, emissive: laserRing.color, emissiveIntensity: 0.2, roughness: 0.4 });
  const face = part(head, new T.CircleGeometry(0.275, 32), glow, 0, 0, 0.145);
  for (const side of [-1, 1]) {
    part(root, beveledBlock(0.16, 0.34, 0.025), laserBase, side * 0.33, 0.16, 0);
    part(head, new T.TorusGeometry(0.32, 0.025, 8, 32), laserRing, 0, 0, side * 0.13);
  }
  const effects = new T.Group();
  head.add(effects);
  const sparks: T.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const spark = part(effects, new T.OctahedronGeometry(0.035), laserCore, 0, 0, 0);
    spark.castShadow = false;
    sparks.push(spark);
  }
  const rings: T.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = part(effects, new T.TorusGeometry(0.36, 0.018, 6, 32), laserRing, 0, 0, 0.18);
    ring.castShadow = false;
    rings.push(ring);
  }
  face.visible = false;
  const beam = new T.Group();
  head.add(beam);
  for (const [radius, material] of [[0.12, laserCore], [0.21, lasersMaterial], [0.32, laserHalo]] as [number, T.Material][]) {
    const light = part(beam, new T.CylinderGeometry(radius, radius, 5.2, 24), material, 0, 0, 2.75);
    light.rotation.x = Math.PI / 2;
    light.castShadow = false;
    light.receiveShadow = false;
  }
  const animate = (time: number) => {
    const t = ((time % 4.5) + 4.5) % 4.5;
    const charge = T.MathUtils.smoothstep(t, 0.65, 1.82) * (1 - T.MathUtils.smoothstep(t, 1.82, 2.05));
    const firing = t >= 1.82 && t < 3.85;
    const strength = firing ? Math.min(T.MathUtils.smoothstep(t, 1.82, 1.94), 1 - T.MathUtils.smoothstep(t, 3.55, 3.85)) : 0;
    head.position.x = Math.sin(t * 43) * charge * 0.035;
    head.position.y = 0.55 + Math.cos(t * 36) * charge * 0.018;
    head.rotation.set(0, 0, 0);
    glow.color.copy(laserRing.color);
    glow.emissive.copy(laserRing.color);
    glow.emissiveIntensity = 0.2 + charge * 3 + strength * 4;
    face.visible = true;
    beam.visible = firing;
    beam.scale.setScalar(Math.max(0.001, strength));
    rim.scale.setScalar(1 + charge * 0.08);
    effects.visible = charge > 0.01 || firing;
    sparks.forEach((spark, i) => {
      const a = i * Math.PI * 2 / sparks.length + t * 2;
      const radius = 0.38 + 0.17 * Math.sin(t * 8 + i);
      spark.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.18 + strength * ((t * 2 + i / 16) % 1));
      spark.scale.setScalar(Math.max(0.001, charge + strength));
    });
    rings.forEach((ring, i) => {
      const p = (t * 1.4 + i / 3) % 1;
      ring.position.z = 0.18 + p * strength * 3;
      ring.scale.setScalar(0.7 + p * (charge + strength));
    });
    return firing;
  };
  animate(0);
  return {root,animate,beam};
}

function makeStar(parent:T.Group) {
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
    star.position.y=.23+lift*(1-close)*.72;
    const upright=new T.Quaternion().setFromUnitVectors(new T.Vector3(-1,-1,1).normalize(),new T.Vector3(0,-1,0));
    const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),0.65);
    star.quaternion.copy(yaw).multiply(upright);
    if(spread>.001&&!second.visible)playSound('sharp');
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
themes.push({...themes[3],tree:['#33263d','#40316a','#62508e','#9680c4'],ball:0xff982e,base:0x55417e,housing:0x29213d,rock:0x4c3a72,body:0x34284c,top:0x8173bc,accent:0xbba4ff,wood:0x49364f,green:0x66518e,gem:0xff9a27,jump:0xc2aaff},{...themes[3],tree:['#333333','#555555','#888888','#bbbbbb'],ball:0xff982e,base:0x777777,housing:0x292929,rock:0x555555,body:0x333333,top:0xaaaaaa,accent:0xeeeeee,wood:0x444444,green:0x777777,gem:0xff9a27,jump:0xdddddd});
themes.push({...themes[3],ball:0xffb7e5,base:0xa96b42,housing:0x9e593b,body:0xc99150,top:0xffe6a1,accent:0xffd77b,gem:0xffa4e8,jump:0xffe08a},{...themes[3],ball:0xffa43c,base:0x5965ad,housing:0x414c91,body:0x8594cf,top:0xe7edff,accent:0x9fe5ff,gem:0xffd76b,jump:0xc1e8ff});
function applyTheme(index: number) {
  activeTheme = index;
  const theme = themes[index];
  const level = themeLevels[index];
  setTreeTheme(theme.tree);
  ballMaterial.color.setHex(theme.ball);
  dark.color.setHex(theme.body);
  cubeTop.color.setHex(theme.top);
  pink.color.setHex(theme.accent);
  pink.emissive.setHex(theme.accent);
  gemMaterial.color.setHex(theme.gem);
  pulseMaterial.color.setHex(theme.jump);
  pulseMaterial.emissive.setHex(theme.jump);
  scene.background = [0,4,5,6,7,8,9,10,11].includes(index) ? null : new T.Color(level.sky);
  renderer.setClearColor(level.sky, [0,4,5,6,7,8,9,10,11].includes(index) ? 0 : 1);
  canvas.style.background = index>=12?'url("'+new URL(index===12?'./Evening_Christmas2.webp':'./Christmas2.webp',document.baseURI).href+'") center / cover no-repeat':index>=10?'url("'+new URL(index===10?'./Skeleton_Night.webp':'./Hurricane_Night.webp',document.baseURI).href+'") center / cover no-repeat, linear-gradient(#111111,'+(index===10?'#536ee2':'#999999')+')':(index>=8&&index<=9)?'url("'+new URL(index===8?'./AlienPlanet.webp':'./Alien_Territory_BG.webp',document.baseURI).href+'") center / cover no-repeat, linear-gradient(#071522,#00a8ad)':index===6||index===7?'url("'+new URL(index===6?'./Tsunami.webp':'./Purpur_Waters_BG.webp',document.baseURI).href+'") center / cover no-repeat':index === 0 ? `url("${forestBackgroundUrl}") center / cover no-repeat` : index===5?'linear-gradient(#a0e8f7, #ffffff 65%)':index===4?'url("'+new URL('./desert-background.svg',document.baseURI).href+'") center / cover no-repeat':'none';
  document.documentElement.dataset.gameTheme = ['forest', 'sunset', 'neon', 'untextured','desert','desert-intro','seaworld-blue','seaworld-purple','alien-planet','alien-territory','skeleton-night','hurricane-night'][index];
  scene.fog = new T.Fog(level.sky, 25, 90);
  mats.forEach((mat,i) => mat.color.setHex(level.colors[i]));
  for(const entry of fallingSurfaces) entry.material.color.setHex(level.colors[0]).lerp(new T.Color(index===11?(entry.instant?0xaaaaaa:0x333333):(entry.instant?0x447caa:0x302438)),entry.instant?.35:.72);
  trim.color.setHex((index>=8&&index<=9)?theme.accent:index===0?level.colors[2]:level.colors[0]);
  trim.emissive.setHex((index>=8&&index<=9)?theme.accent:index === 2 ? 0x12aacc : 0);
  trim.emissiveIntensity=(index>=8&&index<=9)?.65:1;
  for(const mat of [dark,cubeTop,laserBase,laserHousing,rockMat]){mat.metalness=(index>=8&&index<=9)?.65:0;mat.roughness=(index>=8&&index<=9)?.32:.7;}
  rockMat.color.setHex(theme.rock);
  lasersMaterial.color.setHex(theme.accent);
  laserHalo.color.setHex(theme.accent);
  laserBase.color.setHex(theme.base);
  laserHousing.color.setHex(theme.housing);
  laserRing.color.setHex(theme.accent);
  laserRing.emissive.setHex(theme.accent);
  laserCore.color.setHex(theme.accent).lerp(new T.Color(0xffffff), 0.75);
}
function buildCourse() {
  for (const child of [...course.children]) {
    course.remove(child);
    child.traverse(item => {
      if (item instanceof T.Mesh && item.geometry !== box) item.geometry.dispose();
    });
  }
  chunks.clear();
  themeCannons.length = 0;
  tiles.clear();
  specialTiles.length = 0;
  palms.length=0;
  fallingSurfaces.length = 0;
  jumps.clear();
  obstacles.length = 0;
  gems.length = 0;
  jumpPads.length = 0;
  hammers.length = 0;
  lasers.length = 0;
  const level = levels[selected];
  applyTheme(selected===4?10:selected===3?8:selected===2?6:selected===1?5:0);
  length = level.length;
  const occupied = new Set<string>();
  const free = (lane: number, row: number) => tiles.has(lane + ':' + row) && !occupied.has(lane + ':' + row);
  const reserve = (lane: number, row: number) => occupied.add(lane + ':' + row);
  for(let row=-8;row<=length+5;row++) {
  for(let lane=-2;lane<=2;lane++) {
    const jumpStarts=selected===4?[32,40,48,88,96,144,168,176,208,272,280,288,336,344,392,400,440,448]:selected===3?[40,104,168,232,296,360,424]:selected===2?[32,88,144,200,256,312,376]:selected===1?[24,112,208,304,400,496,592,688,744]:[24,80,136,200];
    if(jumpStarts.some(start=>row>start&&row<=start+4)) continue;
    const jumpApproach=jumpStarts.some(start=>row>=start-2&&row<=start+6);
    const section = Math.floor(Math.max(0,row-12)/(selected===1?24:16))%4;
    const center = jumpApproach?0:section===1?-1:section===3?1:0;
    const width = (selected===4&&[120,121,122,123,124,125,312,313,314,315,316,317].includes(row))||row<12||row>length-8||(selected===1?row%24<8:row%16<4)?2:1;
    if(Math.abs(lane-center)>width && !(selected===1&&Math.abs(row-72)<=1) && !(selected===4&&[120,236,240,376,380].includes(row))) continue;
    if(selected===1&&Math.abs(row-72)<=1&&Math.abs(lane)===2) continue;
    if(jumpStarts.includes(row)&&lane!==0) continue;
    if(selected===4&&!jumpApproach){
      const start=[120,312].find(n=>row>=n&&row<=n+2);
      if(start!==undefined&&(lane===0||lane===1)){makeSpecialTile(lane,row,row===start?'move':'auto',0,1);reserve(lane,row);continue;}
      if([123,315].includes(row)&&(lane===0||lane===1))continue;
    }
    if(selected>=2&&selected<4&&!jumpApproach){
      const chain=[48,112,168,224,280,344].find(start=>row>=start&&row<=start+3);
      if(chain!==undefined&&lane===0){makeSpecialTile(lane,row,row===chain?'move':'auto',0,1);reserve(lane,row);continue;}
      if([48,112,168,224,280,344].some(start=>row===start+4)&&lane===0)continue;
      if(row%40>=18&&row%40<=20&&lane!==center&&lane!==0)continue;
    }
    if(selected<2&&(selected===1?[150,270,366,462,558,654]:[30,90,150]).includes(row)&&lane===0) {
      makeSpecialTile(lane,row,'move',0,1); reserve(lane,row); continue;
    }
    if(selected<2&&(selected===1?[151,271,367,463,559,655]:[31,91,151]).includes(row)&&lane===0) continue;
    if(selected<2&&(selected===1?[96,180,252,348,444,540,636,732]:[48,112,176]).includes(row)) {
      makeSpecialTile(lane,row,'fall'); reserve(lane,row); continue;
    }
    if(selected<2&&(selected===1?[165,237,333,429,525,621,717]:[65,129,193]).some(start=>row>=start&&row<=start+2)&&lane!==0&&lane!==center) {
      makeSpecialTile(lane,row,'instant'); reserve(lane,row); continue;
    }
    tiles.add(lane+':'+row);
    mesh(box, trim, lane, -0.12, -row);
    mesh(new T.BoxGeometry(0.94, 0.035, 0.94), mats[0], lane, 0.006, -row);
    if(selected===0&&row>12&&row<length-8&&row%9===0&&lane!==0&&lane===((row*7)%5)-2 && !jumpApproach) {
      reserve(lane,row);
      const o = makeObstacle(lane, row);
      obstacles.push({mesh:o,lane,row,moving:false});
    }
    if(jumpStarts.includes(row)&&lane===0) {
      reserve(lane,row);
      jumps.add(lane+':'+row);
      const pad=makeJumpPad(course);pad.root.position.set(lane,0,-row);jumpPads.push({...pad,hit:-Infinity});
    }
  }
}
if(selected===3){
  const footprint=[[0,0],[-1,0],[1,0],[0,-1],[0,1]];
  for(let row=36;row<length-12;row+=48){
    if(![-2,-1,0,1,2].every(l=>free(l,row)))continue;
    const roller=makeRoller(course);roller.root.position.z=-row;roller.root.userData.roller=roller.animate;
    obstacles.push({mesh:roller.root,lane:0,row,moving:false});
    for(let l=-2;l<=2;l++)reserve(l,row);
  }
  for(let row=20;row<length-12;row+=24){
    const lane=[-1,1,0].find(l=>footprint.every(([dx,dz])=>free(l+dx,row+dz))&&[-2,-1,0,1,2].some(side=>Math.abs(side-l)>1&&[-2,-1,0,1,2].every(dz=>free(side,row+dz))));
    if(lane===undefined)continue;
    const tower=makeCommunicationTower(course);tower.root.position.set(lane,0,-row);
    palms.push({row,animate:t=>{if(t<3.2)tower.animate(t);}});
    for(const [dx,dz] of footprint){
      reserve(lane+dx,row+dz);
      const hit=new T.Group();hit.position.set(lane+dx,0,-row-dz);course.add(hit);
      obstacles.push({mesh:hit,lane:lane+dx,row:row+dz,moving:false});
    }
  }
}
if(selected===1) {
  // Alternate sides with a clear escape lane; place only after all tiles exist.
  for(let row=18;row<length-12;row+=6){
    if(Math.abs(row-72)<8||[24,112,208,304,400,496,592,688,744].some(j=>Math.abs(row-j)<9))continue;
    const available=[-2,-1,0,1,2].filter(l=>free(l,row)&&free(l,row-1)&&free(l,row+1));
    if(available.length<3)continue;
    const lane=(Math.floor(row/6)%2?available[0]:available[available.length-1]);
    reserve(lane,row);
    const group=new T.Group();group.position.set(lane,0,-row);course.add(group);
    if(row<72)addClassicCube(group);
    else {
      const kind=Math.floor(row/6)%3;
      const plant=kind===0?makePalm(group):kind===1?makeCactus(group):makeScorpion(group);
      palms.push({row,animate:plant.animate});
    }
    obstacles.push({mesh:group,lane,row,moving:false});
  }
}
if(selected===1) for(const [row,direction] of [[100,-1],[156,1],[228,-1],[288,1],[384,-1],[480,1],[576,-1],[672,1],[756,-1]]){
  const pair=([-2,-1,0,1]).filter(lane=>free(lane,row)&&free(lane+1,row)&&[-2,-1,0,1,2].some(l=>l!==lane&&l!==lane+1&&free(l,row)&&free(l,row-1)&&free(l,row+1)));
  const lane=pair.find(lane=>direction<0?lane>=0:lane<0)??pair[0];
  if(lane===undefined)continue;
  reserve(lane,row);reserve(lane+1,row);
  const camel=makeCamel(course,direction);camel.root.position.set(lane+.5,0,-row);
  palms.push({row,animate:camel.animate});
  for(const l of [lane,lane+1]){
    const hit=new T.Group();hit.position.set(l,0,-row);course.add(hit);
    obstacles.push({mesh:hit,lane:l,row,moving:false});
  }
}
if(selected<2) for (let row = 20; row < length - 8; row += 32) {
  const lane = row % 64 === 20 ? -1 : 1;
  if (row % 64 === 52) {
    if (free(lane,row)) { makeRotatingLaser(lane,row); reserve(lane,row); }
  } else {
    if (free(-1,row)) { makeHammer(-1,row); reserve(-1,row); }
  }
}
if(selected===4){
  const makers=[makePumpkin,makeGhost,makeDancingSkeleton,makeSkullSword,makeSpookyTree,makeGravestone,makeWitchCauldron];
  for(let row=16;row<length-10;row+=7){
    const available=[-2,-1,0,1,2].filter(l=>free(l,row)&&free(l,row-1)&&free(l,row+1));
    if(available.length<3||[120,240,312,380].some(n=>Math.abs(row-n)<8))continue;
    const lane= Math.floor(row/7)%2?available[0]:available[available.length-1];
    const model=makers[Math.floor(row/7)%makers.length](course);
    model.root.position.set(lane,0,-row);
    palms.push({row,animate:model.animate});
    reserve(lane,row);
    obstacles.push({mesh:model.root,lane,row,moving:false});
  }
}
  if(selected===4){
    for(const row of [120,240,380]){
      const gate=makeIronGate(course);gate.root.position.set(0,.024,-row);
      gate.root.scale.x=2/1.65;
      palms.push({row,animate:t=>gate.animate(Math.max(0,t-.35))});
    }
    for(const row of [240,380]){
      for(const side of [-1,1]){
        const tower=makePumpkinLaserTower(course);tower.root.position.set(side*2,.024,-row+4);
        tower.root.rotation.y=0;
        palms.push({row,animate:t=>{tower.animate(Math.min(Math.max(0,t+.2),3.3));}});
        reserve(side*2,row-4);
        obstacles.push({mesh:tower.root,lane:side*2,row:row-4,moving:false});
      }
    }
  }
  // Exactly twenty diamonds, distributed across the whole course.
  const candidates:{lane:number;row:number}[]=[];
  for(let row=8;row<length-5;row++){
    const lane=[0,1,-1,2,-2].find(l=>free(l,row)&&free(l,row-1)&&free(l,row+1)&&!hammers.some(h=>Math.abs(h.row-row)<=2)&&!lasers.some(o=>Math.abs(o.row-row)<=2)&&!obstacles.some(o=>Math.abs(o.row-row)<=1&&o.lane===l));
    if(lane!==undefined)candidates.push({lane,row});
  }
  for(let i=0;i<Math.min(20,candidates.length);i++){
    const {lane,row}=candidates[Math.floor((i+.5)*candidates.length/20)];
    reserve(lane,row);
    gems.push(mesh(new T.OctahedronGeometry(.23),gemMaterial,lane,.55,-row));
  }

  if(selected<2) for (const [row, theme, side] of (selected===1?[[72,4,-1],[72,4,1]]:[[72,1,-1],[144,2,-1],[204,0,-1]])) {
    const cannon = selected===1?makeLaserTower(course):makeThemeCannon(course);
    const edge = [-2, -1, 0, 1, 2].find(lane => tiles.has(lane + ':' + row)) ?? -2;
    const platform = selected===1?side*2:edge-1;
    cannon.root.position.set(platform, 0.024, -row);
    // Track progression is along world -Z; the cannon beam points along local +Z.
    cannon.root.rotation.y = 0;
    for (let offset = -1; offset <= 1; offset++) {
      mesh(box, trim, platform, -0.12, -(row + offset));
      mesh(new T.BoxGeometry(0.94, 0.035, 0.94), mats[0], platform, 0.006, -(row + offset));
    }
    themeCannons.push({ row, theme, animate: cannon.animate, fired: false, beam: cannon.beam });
  }
  // Low-poly mountain scenery alongside the forest track.
  if(selected<2) for (let i = 0; i < Math.ceil(length / 4) + 4; i++) {
    const side = i % 2 ? 1 : -1;
    const height = 4 + (i * 13 % 9);
    mesh(new T.ConeGeometry(2 + i % 4, height, 4), rockMat, side * (8 + i % 5), -5, -i * 4);
  }
  for (const child of [...course.children]) {
    const index = Math.floor(-child.position.z / 8);
    let chunk = chunks.get(index);
    if (!chunk) { chunk = new T.Group(); chunks.set(index, chunk); course.add(chunk); }
    chunk.add(child);
  }
}
  // Group static and animated objects by their original track position.
buildCourse();
const ball=mesh(new T.SphereGeometry(BALL_RADIUS, 48, 32),ballMaterial, 0, BALL_RADIUS, 0);

scene.add(ball);
let state:'menu'|'ready'|'playing'|'paused'|'dying'|'celebrating'|'ended'='menu',x=0,target=0,distance=0,y=BALL_RADIUS,vy=0,last=0,drag=false,px=0,prevRow=-1;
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
  y = BALL_RADIUS;
  state = 'menu';
  message.textContent = levels[selected].name;
  document.querySelector('#stars')!.textContent = '★'.repeat(levels[selected].stars) + '☆'.repeat(3 - levels[selected].stars);
  document.querySelector('#level-number')!.textContent = String(selected + 1).padStart(2, '0') + ' / ' + String(levels.length).padStart(2, '0');
  try { best = Number(localStorage.getItem('rollscape-best-' + selected) || 0) || 0; } catch { best = 0; }
  showRecord();
  play.textContent = 'Play';
  progress.textContent = '0%'; document.querySelector('#diamond-count')!.textContent='◆ 0 / 20'; document.querySelector<HTMLElement>('#hud')!.style.setProperty('--progress','0%');
}
document.querySelector<HTMLButtonElement>('#prev')!.onclick = () => selectLevel(selected - 1);
document.querySelector<HTMLButtonElement>('#next')!.onclick = () => selectLevel(selected + 1);
let transitioning = false;
const fade = document.querySelector<HTMLElement>('#level-fade')!;
const ready = document.querySelector<HTMLElement>('#ready-overlay')!;
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
async function enterLevel(index: number) {
  if (transitioning) return;
  transitioning = true;
  fade.style.pointerEvents = 'auto';
  const paint = () => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  try {
    fade.style.opacity = '0';
    await paint();
    await fade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-in-out', fill: 'forwards' }).finished;
    fade.style.opacity = '1';
    fade.getAnimations().forEach(animation => animation.cancel());
    await paint();
    selectLevel(index);
    start();
    await paint();
    await wait(0);
    await fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-in-out', fill: 'forwards' }).finished;
  } finally {
    fade.style.opacity = '0';
    fade.getAnimations().forEach(animation => animation.cancel());
    fade.style.pointerEvents = 'none';
    transitioning = false;
  }
}
function beginRun() {
  if (state !== 'ready' || transitioning) return;
  state = 'playing';
  ready.hidden = true;
  document.body.classList.remove('ready');
  document.body.classList.add('playing');
}
ready.onclick = beginRun;
let shake=0, finishTime=0;
const fxGeometry=new T.OctahedronGeometry(.065);
const fxMaterials=[0xffe26b,0xffffff,0x68eaff,0xffa64a].map(color=>new T.MeshBasicMaterial({color}));
const effects:{mesh:T.Mesh;velocity:T.Vector3;age:number;life:number}[]=[];
function burst(position:T.Vector3,count:number,celebrate=false){
  for(let i=0;i<count;i++){
    const m=new T.Mesh(fxGeometry,fxMaterials[i%fxMaterials.length]);
    m.position.copy(position);scene.add(m);
    const a=i*2.399;
    effects.push({mesh:m,velocity:new T.Vector3(Math.cos(a)*(celebrate?3:1.6),1+Math.random()*2,Math.sin(a)*(celebrate?3:1.6)),age:0,life:celebrate?1.4:.65});
  }
}
function clearEffects(){for(const p of effects)scene.remove(p.mesh);effects.length=0;}
function sphereBox(cx:number,cy:number,cz:number,hx:number,hy:number,hz:number){
  const dx=Math.max(Math.abs(x-cx)-hx,0),dy=Math.max(Math.abs(y-cy)-hy,0),dz=Math.max(Math.abs(-distance-cz)-hz,0);
  return dx*dx+dy*dy+dz*dz<=BALL_RADIUS*BALL_RADIUS;
}
function start() {
  switchPage('home');
  applyTheme(selected===4?10:selected===3?8:selected===2?6:selected===1?5:0);
  x=target=distance=0;
  shake=finishTime=0;clearEffects();ball.scale.setScalar(1);
  y=BALL_RADIUS;
  vy=0;
  prevRow=-1;
  heardCubes.clear();soundLast.clear();
  gems.forEach(gem => { gem.visible = true; });
  ball.rotation.set(0,0,0);
  ball.visible=true;
  for(const tile of specialTiles) { tile.age=-1; tile.touched=false; tile.root.visible=true; tile.root.position.set(tile.lane,0,-tile.row); tile.root.rotation.set(0,0,0); tiles.add(tile.lane+':'+tile.row); }
  for(const f of fragments) { scene.remove(f); f.geometry.dispose(); }
  fragments.length=0;
  state='ready';
  menu.hidden=true;
  menu.classList.remove('run-summary');
  document.body.classList.remove('playing');
  document.body.classList.add('ready');
  ready.hidden = false;
  progress.textContent = '0%'; document.querySelector('#diamond-count')!.textContent='◆ 0 / 20'; document.querySelector<HTMLElement>('#hud')!.style.setProperty('--progress','0%');
  for (const chunk of chunks.values()) chunk.visible = true;
  for (const cannon of themeCannons) { cannon.fired = false; cannon.animate(0); }
  for (const hammer of hammers) hammer.pivot.rotation.z = hammerSwing(0, hammer.row);
  for (const laser of lasers) laser.beam.rotation.z = laserSwing(0, laser.row);
}
function end(win:boolean) {
  if(win&&state==='playing'){state='celebrating';finishTime=0;distance=length;deathCamera=distance;burst(new T.Vector3(x,y,-distance),96,true);return;}
  if(!win && state==='playing') {
    state='dying'; deathTime=0; deathCamera=distance; deathFall=y< BALL_RADIUS-.08;
    if(!deathFall) {
      playSound('crash');
      ball.visible=false;
      for(let i=0;i<18;i++) {
        const f=new T.Mesh(new T.TetrahedronGeometry(.09),ballMaterial);
        f.position.set(x,y,-distance); scene.add(f); fragments.push(f);
      }
    }
    return;
  }
  if(win) deathCamera=distance;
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
  switchPage('home');
  menu.classList.add('run-summary');
}
function pause() {
  if(state==='playing') {
    state='paused';
    document.body.classList.remove('playing');
    message.textContent='Paused';
    play.textContent='Resume';
    menu.hidden=false;
    switchPage('home');
    menu.classList.add('run-summary');
  }else if(state==='paused') {
    state='playing';
    menu.hidden=true;
    document.body.classList.add('playing');
  }
}
play.onclick=()=> {
  if(state==='paused')pause();
  else void enterLevel(selected);
};
document.querySelector<HTMLButtonElement>('#pause')!.onclick=pause;
addEventListener('keydown',e=> {
  keys.add(e.key.toLowerCase());if(e.code==='Space' && !e.repeat) beginRun();if(e.key==='Escape') { if (state === 'ready' && !transitioning) { ready.hidden = true; document.body.classList.remove('ready'); state = 'menu'; menu.hidden = false; switchPage('levels'); } else pause(); }if(['ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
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
  camera.aspect = innerWidth / innerHeight;
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(54 / 2)) * Math.max(1, 0.95 / camera.aspect)));
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);
resize();
function frame(now:number) {
  requestAnimationFrame(frame);
  const dt=Math.min(.04,(now-last)/1000||0);
  last=now;
  if(state==='playing') {
    const dx=(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')))*6.5*dt;
    target=T.MathUtils.clamp(target+dx,-2.15,2.15);
    const oldX=x;
    x=target;
    distance += levels[selected].speed * dt;
    if(selected===2&&activeTheme===6&&distance>=210)applyTheme(7);
    if(selected===3&&activeTheme===8&&distance>=240)applyTheme(9);
    if(selected===4&&activeTheme===10&&distance>=237)applyTheme(11);
    for (const cannon of themeCannons) {
      const elapsed = (distance - cannon.row) / levels[selected].speed + (selected===1?1.55:2.65);
      if (elapsed < 0 || elapsed >= (selected===1?3.2:4.5)) { cannon.animate(0); continue; }
      const firing = cannon.animate(elapsed);
      if (firing && !cannon.fired) {
        cannon.fired = true;
        playSound('explosion');shake=Math.max(shake,.32);
        applyTheme(cannon.theme);
      }
      if (firing && cannon.beam.visible) {
        cannon.beam.updateWorldMatrix(true,true);
        const bounds = new T.Box3().setFromObject(cannon.beam);
        if (bounds.distanceToPoint(new T.Vector3(x,y,-distance)) <= BALL_RADIUS) end(false);
      }
    }

    const row=Math.round(distance),lane=Math.round(x);
    for(const tile of specialTiles) {
      const on = Math.abs(x-tile.lane)<.5 && Math.abs(distance-tile.row)<.5 && y<=BALL_RADIUS+.05;
      if(tile.age<0) {
        if(on && (tile.kind==='move'||tile.kind==='instant')) activateTile(tile);
        if(tile.kind==='fall') {
          if(Math.min(oldX,x)<=tile.lane+.5 && Math.max(oldX,x)>=tile.lane-.5 && distance>=tile.row-.5 && distance-levels[selected].speed*dt<=tile.row+.5) tile.touched=true;
          if(tile.touched && (distance>=tile.row+.5 || Math.abs(x-tile.lane)>.55) && tiles.has(lane+':'+row) && (lane!==tile.lane||row!==tile.row)) activateTile(tile);
        }
      }
      if(tile.age>=0) {
        tile.age+=dt;
        const p=T.MathUtils.smoothstep(tile.age,0,.13);
        if(tile.kind==='move'||tile.kind==='auto') {
          tile.root.position.set(tile.lane+tile.dx*p,0,-tile.row-tile.dz*p);
        } else {
          tile.root.position.y=-.12*tile.age-5.2*tile.age*tile.age;
          tile.root.rotation.x=tile.age*.48;
          if(tile.age>1.5) tile.root.visible=false;
        }
      }
    }
    const ground=tiles.has(lane+':'+row) || specialTiles.some(t=>t.kind==='fall'&&t.touched&&t.age<0&&Math.abs(t.lane-x)<.5&&distance>=t.row-.5&&distance<=t.row+.5+BALL_RADIUS) || specialTiles.some(t=>t.age>=0&&t.age<.13&&(t.kind==='move'||t.kind==='auto')&&Math.abs(t.root.position.x-x)<.55&&Math.abs(t.root.position.z+distance)<.55);
    if(jumps.has(lane+':'+row)&&y <= BALL_RADIUS + 0.02&&vy<=0){vy=23*5.65/(2*levels[selected].speed);for(const pad of jumpPads)if(pad.root.position.x===lane&&pad.root.position.z===-row)pad.hit=distance/levels[selected].speed;playSound('jump');}
    prevRow=row;
    if(y > BALL_RADIUS||vy>0||!ground) {
      vy-=23*dt;
      y+=vy*dt;
    }
    if(ground&&y <= BALL_RADIUS&&y>-.15&&vy<=0) {
      y=BALL_RADIUS;
      vy=0;
    }
    ball.rotation.x -= levels[selected].speed * dt / BALL_RADIUS;
    ball.rotation.z -= (x - oldX) / BALL_RADIUS;
    for (const gem of gems) {
      if (Math.abs(gem.position.z + distance) > 100 || gem.position.z + distance > 14) continue;
      gem.rotation.y += dt * 3.5;
      gem.rotation.z = Math.sin(distance * 0.9 + gem.position.z) * 0.18;
      gem.position.y = 0.55 + Math.sin(distance * 1.4 + gem.position.z) * 0.12;
      if (gem.visible && Math.abs(gem.position.z + distance) < 0.65 && Math.abs(gem.position.x - x) < 0.62 && Math.abs(gem.position.y-y)<0.65){gem.visible=false;document.querySelector('#diamond-count')!.textContent='◆ '+gems.filter(g=>!g.visible).length+' / 20';playSound('pickup');burst(gem.position,16);}
    }
    for (const laser of lasers) {
      if (laser.row < distance - 14 || laser.row > distance + 100) continue;
      const angle = laserSwing(distance / levels[selected].speed, laser.row);
      laser.beam.rotation.z = angle;
      // Only the solid mechanical base is collidable; the light beam is decorative.
      const dx = Math.max(Math.abs(x - laser.lane) - 0.47, 0);
      const dz = Math.max(Math.abs(distance - laser.row) - 0.47, 0);
      const dy = Math.max(0.02 - y, y - 0.78, 0);
      if (dx * dx + dy * dy + dz * dz < BALL_RADIUS * BALL_RADIUS) {
        end(false);
        break;
      }
    }
    for (const hammer of hammers) {
      if (state !== 'playing') break;
      if (hammer.row < distance - 14 || hammer.row > distance + 100) continue;
      const angle = hammerSwing(distance / levels[selected].speed, hammer.row);
      const previousAngle=hammer.pivot.rotation.z;
      hammer.pivot.rotation.z = angle;
      if(Math.abs(hammer.row-distance)<12&&((previousAngle>.18&&angle<=.18)||(previousAngle<Math.PI-.18&&angle>=Math.PI-.18))){playSound('boom');shake=Math.max(shake,.23);}
      const headX = hammer.lane + Math.cos(angle) * 1.18;
      const headY = 0.35 + Math.sin(angle) * 1.18;
      if (sphereBox(headX,headY,-hammer.row,.40,.40,.40)) { end(false); break; }
    }
    for(const o of obstacles) {
      if (o.row < distance - 14 || o.row > distance + 100) continue;
      if(o.mesh.userData.classicCube&&!heardCubes.has(o.mesh)&&o.row-distance<=10&&o.row>=distance){heardCubes.add(o.mesh);playSound('movement1');}
      if(o.mesh.userData.roller){o.mesh.userData.roller(Math.max(0,(distance-o.row+4)/levels[selected].speed));}
      if (o.moving) {
        o.mesh.position.x = o.lane + Math.sin(distance * 0.7 + o.row) * 0.65;
        o.mesh.rotation.y = Math.sin(distance * 0.7 + o.row) * 0.12;
      }
      if(state === 'playing' && sphereBox(o.mesh.position.x,o.mesh.userData.roller?.43:.48,-o.row,o.mesh.userData.roller?.43:.40,o.mesh.userData.roller?.43:.48,o.mesh.userData.roller?.22:.40)) {
        end(false);
        break;
      }
    }
    if(state==='playing') {
      if(y< BALL_RADIUS-.22)end(false);
      else if(distance>=length)end(true);
    }
    progress.textContent=Math.min(100,Math.floor(distance/length*100))+'%';document.querySelector<HTMLElement>('#hud')!.style.setProperty('--progress',progress.textContent);
  }
  if(state==='celebrating'){
    finishTime+=dt;
    const p=Math.min(1,finishTime/1.65);
    y=BALL_RADIUS+Math.sin(p*Math.PI)*.95;
    ball.rotation.y+=dt*7;
    ball.rotation.x-=dt*3;
    if(finishTime-dt<.65&&finishTime>=.65)burst(new T.Vector3(x,y,-distance),48,true);
    if(finishTime>=2.1){y=BALL_RADIUS;end(true);}
  }
  if(state!=='paused')for(let i=effects.length-1;i>=0;i--){const p=effects[i];p.age+=dt;p.velocity.y-=dt*4;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*5;p.mesh.scale.setScalar(Math.max(.01,1-p.age/p.life));if(p.age>=p.life){scene.remove(p.mesh);effects.splice(i,1);}}
  if(state==='dying') {
    deathTime+=dt;
    deathCamera+=levels[selected].speed*dt*Math.max(0,1-deathTime/.22);
    if(deathFall) { vy-=18*dt; y+=vy*dt; }
    fragments.forEach((f,i)=>{
      const a=i*2.399;
      f.position.x+=Math.cos(a)*dt*2;
      f.position.z+=Math.sin(a)*dt*2;
      f.position.y+=(2-deathTime*9)*dt;
      f.rotation.x+=dt*5; f.rotation.y+=dt*7;
      f.scale.setScalar(Math.max(.01,1-deathTime/.55));
    });
    if(deathTime>.55) { for(const f of fragments) f.visible=false; end(false); }
  }
  for(const palm of palms) palm.animate(Math.max(0,(distance-palm.row+12)/levels[selected].speed));
  const animationTime = state === 'menu' ? now / 1000 : distance / levels[selected].speed;
  for (const pad of jumpPads) {
    if (pad.root.position.z + distance > 14 || pad.root.position.z + distance < -100) continue;
    pad.animate(animationTime-pad.hit);
  }
  pulseMaterial.emissiveIntensity = 0.35 + Math.sin(animationTime * 5) * 0.2;
  pink.emissiveIntensity = activeTheme === 2 ? 0.65 : 0.12;
  trim.emissiveIntensity = activeTheme === 2 ? 0.85 + Math.sin(animationTime * 3) * 0.15 : 0;
  for (const [index, chunk] of chunks) {
    chunk.visible = (index + 1) * 8 >= distance - 14 && index * 8 <= distance + 100;
  }
  ball.position.set(x, y, -distance);
  const cameraDistance=state==='dying'||state==='ended'?deathCamera:distance;
  shake*=Math.exp(-dt*8);
  const sx=Math.sin(now*.071)*shake,sy=Math.cos(now*.083)*shake*.65;
  const finishZoom=state==='celebrating'||(state==='ended'&&finishTime>=2.1)?T.MathUtils.smoothstep(finishTime,0,1.4)*.85:0;
  camera.position.set(sx,3.65+sy-finishZoom*.45,-cameraDistance+4.15-finishZoom);
  camera.lookAt(0,.15,-cameraDistance-4.1+finishZoom);
  sun.position.set(-8,14,-distance+6);
  sun.target.position.set(0,0,-distance-5);
  if (!menu.hidden && currentPage === 'models') { if(viewerOpen)renderPreview(now); }
  else renderer.render(scene,camera);
}
requestAnimationFrame(frame);

type MenuPage = 'home' | 'levels' | 'models';
let currentPage: MenuPage = 'home';
const previewScene = new T.Scene();
previewScene.add(new T.HemisphereLight(0xffffff, 0x64778a, 2.4));
const previewLight = new T.DirectionalLight(0xffffff, 3);
previewLight.position.set(4, 8, 5);
previewScene.add(previewLight);
const previewCamera = new T.PerspectiveCamera(42, 1, 0.001, 10000);
const previewRoot = new T.Group();
const spaceEdgeMaterial=new T.LineBasicMaterial({color:0x00ffdb,transparent:true,opacity:.22});
function styleSpacePreview(){
  const space=(activeTheme>=8&&activeTheme<=9);
  spaceEdgeMaterial.color.setHex(themes[activeTheme].accent);
  const meshes:T.Mesh[]=[];
  previewRoot.traverse(obj=>{if(obj instanceof T.Mesh)meshes.push(obj);});
  for(const obj of meshes){
    let edge=obj.children.find(child=>child.userData.spaceEdge);
    if(space&&!edge&&obj.geometry!==ball.geometry&&obj.material instanceof T.MeshStandardMaterial){
      edge=new T.LineSegments(new T.EdgesGeometry(obj.geometry,55),spaceEdgeMaterial);
      edge.userData.spaceEdge=true;obj.add(edge);
    }
    if(edge)edge.visible=space&&previewSoundModel!==19&&previewSoundModel!==20&&previewSoundModel!==21&&previewSoundModel!==22&&previewSoundModel!==23&&previewSoundModel!==24&&previewSoundModel!==25&&previewSoundModel!==26&&previewSoundModel!==27&&previewSoundModel!==28;
  }
}
previewScene.add(previewRoot);
const previewCanvas = document.querySelector<HTMLCanvasElement>('#model-canvas')!;
const previewRenderer = new T.WebGLRenderer({ canvas: previewCanvas, antialias: true, alpha: true });
previewRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
let previewAnimation: (time: number) => void = () => {};
const previewCenter = new T.Vector3();
let previewPlaying = false, previewTime = 0, previewLast = 0;
let orbit = 0.65, elevation = 0.35, zoom = 1, modelSize = 1;
let viewerOpen=false, libraryTheme=3;
const panOffset=new T.Vector3();
const modelNames = ['Mini Tree', 'Medium Tree', 'Large Tree', 'Classic Cube', 'Classic Hammer', 'Rotating Laser', 'Gem', 'Jump Pad', 'Ball', 'Track Tile', 'Mountain', 'Laser Cannon', 'Star', 'Palm Tree', 'Laser Tower', 'Cactus', 'Scorpion', 'Camel Left', 'Camel Right', 'UFO', 'UFO Side Beam', 'Space Communication Tower', 'Overhead Gate', 'Static Gate', 'Troll Gate', 'Mini Communication Tower', 'Space Tower', 'Satellite Dish', 'Roller', 'Halloween Iron Gate', 'Pumpkin', 'Ghost', 'Dancing Skeleton', 'Skull & Sword', 'Spooky Tree', 'Gravestone', 'Pumpkin Laser Tower', 'Witch Cauldron','Gingerbread Man'];
let previewSoundModel=-1, previewSoundTime=-1;
function previewCue(index:number,from:number,to:number){
  const cues:Record<number,[SoundName,number,number][]>={3:[['movement1',.1,100000]],5:[['explosion',.1,6.61]],6:[['pickup',.65,3.2]],7:[['jump',.65,3.2]],13:[['movement1',.15,3.2]],15:[['movement1',.12,3.2],['sharp',.60,3.2]],16:[['jump',.36,3.2],['sharp',1.43,3.2]],17:[['movement1',.25,3.2]],18:[['movement1',.25,3.2]]};
  for(const [sound,at,period] of cues[index]??[])if(Math.floor((to-at)/period)>Math.floor((from-at)/period))playSound(sound);
}
function makeUfo(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const ship=new T.Group();root.add(ship);
  const hull=new T.MeshStandardMaterial({metalness:.65,roughness:.32,flatShading:true});
  const panel=hull.clone();
  const light=new T.MeshBasicMaterial({color:0x00ffdb});
  const core=new T.MeshBasicMaterial({color:0xffffff});
  const halo=new T.MeshBasicMaterial({color:0x00ffdb,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending});
  const profile=[[0,-.17],[.36,-.17],[.58,-.09],[.66,.015],[.57,.12],[.43,.19],[.24,.19],[0,.19]].map(([x,y])=>new T.Vector2(x,y));
  part(ship,new T.LatheGeometry(profile,12),hull,0,0,0);
  part(ship,new T.CylinderGeometry(.28,.28,.018,12),panel,0,.202,0);
  part(ship,new T.CylinderGeometry(.235,.235,.025,12),light,0,.218,0);
  const rim=part(ship,new T.TorusGeometry(.61,.012,6,12),light,0,.055,0);rim.rotation.x=Math.PI/2;
  const lower=part(ship,new T.TorusGeometry(.36,.018,6,12),light,0,-.155,0);lower.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;const vent=part(ship,new T.BoxGeometry(.075,.018,.035),panel,.49*Math.cos(a),-.102,.49*Math.sin(a));vent.rotation.y=-a;}
  part(ship,new T.CylinderGeometry(.16,.19,.035,12),light,0,-.18,0);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+Math.PI/6;
    const points=[new T.Vector3(.43*Math.cos(a),.197,.43*Math.sin(a)),new T.Vector3(.57*Math.cos(a),.125,.57*Math.sin(a)),new T.Vector3(.57*Math.cos(b),.125,.57*Math.sin(b)),new T.Vector3(.43*Math.cos(b),.197,.43*Math.sin(b))];
    const g=new T.BufferGeometry().setFromPoints(points);g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
    part(ship,g,i%3===0?light:panel,0,0,0);
    const seam=new T.Line(new T.BufferGeometry().setFromPoints([...points,points[0]]),new T.LineBasicMaterial({color:0x46dce8,transparent:true,opacity:.38}));seam.userData.ufoSeam=true;ship.add(seam);
  }
  const beam=new T.Group();root.add(beam);
  const shaft=part(beam,new T.CylinderGeometry(.055,.055,1,16),core,0,-.5,0);
  const glow=part(beam,new T.CylinderGeometry(.105,.105,1,16),halo,0,-.5,0);
  const ringMat=new T.MeshBasicMaterial({color:0x00ffdb,transparent:true,opacity:1,depthWrite:false});
  const ring=part(beam,new T.TorusGeometry(.23,.027,8,12),ringMat,0,0,0);ring.rotation.x=Math.PI/2;
  const ringGlow=part(beam,new T.TorusGeometry(.23,.052,8,12),halo,0,0,0);ringGlow.rotation.x=Math.PI/2;
  let wasFiring=false;
  const animate=(time:number)=>{
    const t=((time%3.6)+3.6)%3.6,theme=themes[activeTheme];
    hull.color.setHex((activeTheme>=8&&activeTheme<=9)?0x30363c:theme.housing);panel.color.setHex((activeTheme>=8&&activeTheme<=9)?0x42494e:theme.top);hull.metalness=panel.metalness=(activeTheme>=8&&activeTheme<=9)?.28:.65;hull.roughness=panel.roughness=(activeTheme>=8&&activeTheme<=9)?.48:.32;light.color.setHex(theme.accent);halo.color.setHex(theme.accent);ringMat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.55);
    ship.children.forEach(child=>{if(child instanceof T.Line&&child.userData.ufoSeam&&child.material instanceof T.LineBasicMaterial){child.material.color.setHex(theme.accent);child.material.opacity=(activeTheme>=8&&activeTheme<=9)?.38:.65;}});
    ship.position.y=1.48+Math.sin(time*2.8)*.055;ship.rotation.y=time*.55;
    const firing=t>=.85&&t<1.95;
    if(firing&&!wasFiring)playSound('portal');wasFiring=firing;
    const strength=firing?Math.min(T.MathUtils.smoothstep(t,.85,1.02),1-T.MathUtils.smoothstep(t,1.79,1.95)):0;
    beam.visible=strength>.001;beam.position.y=ship.position.y-.19;
    const len=beam.position.y*strength;
    for(const m of [shaft,glow]){m.scale.y=Math.max(.001,len);m.position.y=-len/2;}
    const pulse=T.MathUtils.clamp((t-.85)/.94,0,1);
    ring.position.y=ringGlow.position.y=-Math.max(0,pulse)*len;
    ring.scale.setScalar(.85+Math.max(0,pulse)*.55);ringGlow.scale.copy(ring.scale);
    ringMat.opacity=Math.sin(Math.PI*pulse)*strength;ring.visible=ringGlow.visible=pulse>0&&pulse<1;halo.opacity=.22*strength;
  };
  animate(0);return {root,animate};
}

function makeSideUfo(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const crystal=new T.Group();root.add(crystal);
  const metal=new T.MeshStandardMaterial({metalness:.6,roughness:.36,flatShading:true});
  const energy=new T.MeshBasicMaterial();
  const white=new T.MeshBasicMaterial({color:0xffffff});
  const glow=new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending});
  const geo=new T.IcosahedronGeometry(.34,0);
  part(crystal,geo,energy,0,0,0);
  const frame=new T.EdgesGeometry(geo);
  const pos=frame.getAttribute('position');
  function rod(a:T.Vector3,b:T.Vector3,r:number,mat:T.Material){
    const d=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
    const mesh=part(crystal,new T.CylinderGeometry(r,r,d.length(),5),mat,mid.x,mid.y,mid.z);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  }
  for(let i=0;i<pos.count;i+=2)rod(new T.Vector3().fromBufferAttribute(pos,i),new T.Vector3().fromBufferAttribute(pos,i+1),.027,metal);
  frame.dispose();
  const handle=[[-.17,.23],[-.17,.48],[0,.58],[.17,.48],[.17,.23]].map(([x,y])=>new T.Vector3(x,y,0));
  for(let i=1;i<handle.length;i++)rod(handle[i-1],handle[i],.025,metal);
  part(crystal,new T.CylinderGeometry(.13,.105,.12,6),metal,0,-.34,0);
  const beam=new T.Group();crystal.add(beam);beam.position.y=-.4;
  const shaft=part(beam,new T.CylinderGeometry(.045,.045,1,12),white,0,-.5,0);
  const halo=part(beam,new T.CylinderGeometry(.085,.085,1,12),glow,0,-.5,0);
  const rings=[0].map(()=>{const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false});const ring=part(beam,new T.TorusGeometry(.14,.015,6,12),mat,0,0,0);ring.rotation.x=Math.PI/2;return {ring,mat};});
  let fired=false;
  const animate=(time:number)=>{
    const t=((time%3.6)+3.6)%3.6,theme=themes[activeTheme];
    metal.color.setHex((activeTheme>=8&&activeTheme<=9)?0x3c474c:theme.housing);metal.metalness=(activeTheme>=8&&activeTheme<=9)?.28:.6;metal.roughness=(activeTheme>=8&&activeTheme<=9)?.48:.36;energy.color.setHex(theme.accent);glow.color.setHex(theme.accent);
    crystal.position.set(-.68,1.52+Math.sin(time*2.5)*.035,0);crystal.rotation.z=Math.atan2(.68,crystal.position.y);
    const firing=t>=.85&&t<2.1;
    if(firing&&!fired)playSound('portal');fired=firing;
    const power=firing?Math.min(T.MathUtils.smoothstep(t,.85,1.02),1-T.MathUtils.smoothstep(t,1.94,2.1)):0;
    beam.visible=power>.001;
    const len=Math.max(.001,(Math.hypot(crystal.position.y,.68)-.4)*power);
    for(const m of [shaft,halo]){m.scale.y=len;m.position.y=-len/2;}
    rings.forEach(({ring,mat},i)=>{const p=T.MathUtils.clamp((t-.85-i*.24)/.78,0,1);ring.visible=p>0&&p<1;ring.position.y=-p*len;ring.scale.setScalar(.85+p*.4);mat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.65);mat.opacity=Math.sin(Math.PI*p)*power;});
  };
  animate(0);return {root,animate};
}

function makeCommunicationTower(parent:T.Group){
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
  let previous=-1;
  const animate=(time:number)=>{
    const t=((time%3.2)+3.2)%3.2,theme=themes[activeTheme];
    metal.color.setHex(activeTheme===8?0x13505b:activeTheme===9?0x16465d:theme.housing);trimMat.color.setHex(activeTheme===8?0x286d77:activeTheme===9?0x2b657f:theme.top);seamMat.color.setHex(theme.accent).lerp(new T.Color(0x9caeb7),.55);
    luminous.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.83);
    pulseMat.color.copy(luminous.color);
    const p=T.MathUtils.clamp((t-.65)/1.15,0,1);
    pulse.visible=p>0&&p<1;pulse.position.y=1.48-p*1.12;pulse.scale.setScalar(.42+p*.68);pulseMat.opacity=Math.sin(p*Math.PI)*.8;
    if(t>=.65&&(previous<.65||t<previous))playSound('morse');previous=t;
  };
  animate(0);return {root,animate};
}

function makeOverheadGate(parent:T.Group,mode:'open'|'static'|'close'='open'){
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

function makeMiniCommunicationTower(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const body=new T.MeshStandardMaterial({roughness:.48,flatShading:true});
  const frame=new T.MeshStandardMaterial({roughness:.38,flatShading:true});
  const orbMat=new T.MeshStandardMaterial({roughness:.32,flatShading:true,emissiveIntensity:.35});
  const pulseMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
  part(root,beveledBlock(.70,.14,.045),frame,0,0,0);
  part(root,beveledBlock(.60,.09,.025),body,0,.14,0);
  part(root,new T.CylinderGeometry(.085,.085,1.45,4),body,0,.91,0);
  // Broad, faceted hollow collars, tapering toward the top.
  for(const [radius,y] of [[.46,.60],[.385,.99],[.32,1.36]]){
    const profile=[[radius*.52,-.065],[radius*.80,-.065],[radius,.015],[radius*.80,.13],[radius*.52,.13],[radius*.70,.015],[radius*.52,-.065]].map(([x,h])=>new T.Vector2(x,h));
    const collar=part(root,new T.LatheGeometry(profile,6),frame,0,y,0);
    collar.rotation.y=Math.PI/6;
  }
  const orb=part(root,new T.IcosahedronGeometry(.225,1),orbMat,0,1.76,0);
  const pulse=part(root,new T.TorusGeometry(.43,.032,8,48),pulseMat,0,1.6,0);pulse.rotation.x=Math.PI/2;
  let previous=-1;
  const animate=(time:number)=>{
    const t=((time%3.2)+3.2)%3.2,theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);
    body.color.setHex(space?0x173b4c:theme.housing);
    frame.color.setHex(space?0x597781:0xf4f4f4);
    orbMat.color.setHex(theme.accent);orbMat.emissive.setHex(theme.accent);
    body.metalness=space?.48:0;frame.metalness=space?.55:0;frame.roughness=space?.24:.38;body.roughness=space?.32:.48;
    const p=T.MathUtils.clamp((t-.65)/1.15,0,1);
    pulse.visible=p>0&&p<1;pulse.position.y=1.65-p*1.35;pulse.scale.setScalar(.45+.60*p);
    pulseMat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.6);pulseMat.opacity=Math.min(1,Math.sin(Math.PI*p)*1.5);
    orbMat.emissiveIntensity=.25+.65*Math.sin(Math.PI*p);
    orb.scale.setScalar(1+.04*Math.sin(Math.PI*p));
    if(t>=.65&&(previous<.65||t<previous))playSound('morse');previous=t;
  };
  animate(0);return {root,animate};
}

function makeSpaceTower(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const metal=new T.MeshStandardMaterial({color:0x30363b,metalness:.45,roughness:.43,flatShading:true});
  const trim=new T.MeshStandardMaterial({color:0x505b61,metalness:.5,roughness:.35,flatShading:true});
  const light=new T.MeshBasicMaterial({color:0x00eaff});
  function tier(r:number,h:number,y:number,mat:T.Material){
    const mesh=part(root,new T.CylinderGeometry(r,r,h,8),mat,0,y,0);mesh.rotation.y=Math.PI/8;
  }
  tier(.46,.13,.065,trim);tier(.43,.76,.49,metal);tier(.435,.035,.88,light);
  tier(.38,.47,1.13,metal);
  for(const y of [1.37,1.49,1.61]){tier(.405,.095,y,trim);tier(.409,.022,y-.05,light);}
  for(const side of [-1,1]){
    const shape=new T.Shape();shape.moveTo(.025,0);shape.lineTo(.29,0);shape.lineTo(.29,.64);shape.lineTo(.025,.91);shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:.44,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2});g.translate(0,0,-.22);
    const crown=part(root,g,metal,0,1.65,0);crown.scale.x=side;
    for(const z of [-.25,.25]){
      const points=[new T.Vector3(side*.07,1.70,z),new T.Vector3(side*.07,2.38,z),new T.Vector3(side*.24,2.22,z),new T.Vector3(side*.24,1.70,z)];
      for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],d=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);const strip=part(root,new T.BoxGeometry(.016,d.length(),.018),light,c.x,c.y,c.z);strip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
    }
  }
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const panel=new T.Group();root.add(panel);panel.rotation.y=a;
    part(panel,new T.BoxGeometry(.12,.52,.045),trim,0,.47,.414);
    part(panel,new T.BoxGeometry(.035,.43,.025),light,0,.49,.445);
  }
  const animate=(_time:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);metal.color.setHex(space?(activeTheme===9?0x26374a:0x30363b):theme.housing);trim.color.setHex(space?(activeTheme===9?0x526d85:0x505b61):theme.top);light.color.setHex(space?(activeTheme===9?0x59d9ff:0x00eaff):theme.accent);};
  animate(0);return {root,animate};
}

function makeSatelliteDish(parent:T.Group){
  const root=new T.Group();parent.add(root);
  const metal=new T.MeshStandardMaterial({metalness:.45,roughness:.36,flatShading:true});
  const trim=new T.MeshStandardMaterial({metalness:.55,roughness:.28});
  const glow=new T.MeshBasicMaterial();
  part(root,beveledBlock(.76,.15,.055),metal,0,0,0);
  part(root,new T.CylinderGeometry(.24,.32,.24,8),trim,0,.25,0);
  part(root,new T.CylinderGeometry(.13,.19,.38,8),metal,0,.53,0);
  const swivel=new T.Group();root.add(swivel);swivel.position.y=.79;
  part(swivel,new T.SphereGeometry(.19,12,8),trim,0,0,0);
  const dish=new T.Group();swivel.add(dish);dish.rotation.x=Math.PI*.29;
  const profile=Array.from({length:13},(_,i)=>{const r=.43*i/12;return new T.Vector2(r,.18*(r/.43)**2);});
  const shell=metal.clone();shell.side=T.DoubleSide;
  part(dish,new T.LatheGeometry(profile,32),shell,0,.10,0);
  const rim=part(dish,new T.TorusGeometry(.43,.025,8,40),trim,0,.28,0);rim.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const p=new T.Vector3(Math.cos(a)*.35,.22,Math.sin(a)*.35),q=new T.Vector3(0,.48,0),d=q.clone().sub(p),c=p.clone().add(q).multiplyScalar(.5);const rod=part(dish,new T.CylinderGeometry(.018,.018,d.length(),8),trim,c.x,c.y,c.z);rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
  part(dish,new T.SphereGeometry(.075,12,8),glow,0,.48,0);
  const pulseMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
  const pulse=part(dish,new T.TorusGeometry(.35,.023,8,40),pulseMat,0,.48,0);pulse.rotation.x=Math.PI/2;
  let previous=-1;
  const animate=(time:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9),t=((time%3.2)+3.2)%3.2;
    swivel.rotation.y=time*Math.PI/2;
    metal.color.setHex(space?(activeTheme===9?0x26374a:0x303b40):theme.housing);shell.color.setHex(space?(activeTheme===9?0x496580:0x486367):theme.top);trim.color.setHex(space?(activeTheme===9?0x7898b4:0x648487):theme.base);
    glow.color.setHex(theme.accent);pulseMat.color.setHex(theme.accent).lerp(new T.Color(0xffffff),.45);
    const p=T.MathUtils.clamp((t-.65)/1.15,0,1);pulse.visible=p>0&&p<1;pulse.position.y=.48+p*.95;pulse.scale.setScalar(.2+1.15*p);pulseMat.opacity=Math.min(1,Math.sin(Math.PI*p)*1.5);
    if(t>=.65&&(previous<.65||t<previous))playSound('morse');previous=t;
  };animate(0);return {root,animate};
}

function makeRoller(parent:T.Group){
 const root=new T.Group();parent.add(root);const wheel=new T.Group();root.add(wheel);wheel.position.y=.43;
 const rubber=new T.MeshStandardMaterial({roughness:.7,flatShading:true}),hub=new T.MeshStandardMaterial({roughness:.38,metalness:.3,flatShading:true}),glow=new T.MeshBasicMaterial({side:T.DoubleSide});
 const rimMat=new T.MeshStandardMaterial({metalness:.65,roughness:.27,flatShading:true});
 const classic=new T.Group(),spaceParts=new T.Group();wheel.add(classic,spaceParts);
 function disc(group:T.Group,r:number,d:number,mat:T.Material,z=0){const m=part(group,new T.CylinderGeometry(r,r,d,12),mat,0,0,z);m.rotation.x=Math.PI/2;}
 disc(classic,.43,.38,rubber);disc(spaceParts,.43,.40,hub);
 for(let i=0;i<12;i++){const angle=i*Math.PI/6;const panel=part(spaceParts,new T.BoxGeometry(.195,.035,.32),rimMat,Math.sin(angle)*.416,Math.cos(angle)*.416,0);panel.rotation.z=-angle;}

 for(let i=0;i<12;i++){const a=i*Math.PI/6;const m=part(classic,new T.BoxGeometry(.17,.035,.32),hub,Math.sin(a)*.416,Math.cos(a)*.416,0);m.rotation.z=-a;}
 for(const sign of [-1,1]){disc(classic,.35,.035,hub,sign*.20);disc(classic,.15,.045,rubber,sign*.23);disc(spaceParts,.35,.035,rubber,sign*.21);
 part(spaceParts,new T.TorusGeometry(.402,.031,6,12),glow,0,0,sign*.24);
 part(spaceParts,new T.TorusGeometry(.35,.035,6,12),rimMat,0,0,sign*.245);
 part(spaceParts,new T.TorusGeometry(.285,.019,6,12),glow,0,0,sign*.255);
 for(let i=0;i<3;i++){const shape=new T.Shape();shape.moveTo(0,0);shape.bezierCurveTo(.15,-.09,.29,.03,.24,.17);shape.bezierCurveTo(.20,.05,.08,.08,.025,.13);shape.bezierCurveTo(-.04,.10,-.06,.035,0,0);shape.closePath();const blade=part(spaceParts,new T.ShapeGeometry(shape,16),glow,0,0,sign*.265);blade.rotation.z=i*Math.PI*2/3;}}
 const animate=(time:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);classic.visible=!space;spaceParts.visible=space;rubber.color.setHex(space?(activeTheme===9?0x142344:0x102b29):0x55514d);hub.color.setHex(space?(activeTheme===9?0x4168b5:0x146b65):theme.top);glow.color.setHex(space?(activeTheme===9?0x83baff:0x62ffe0):theme.accent);hub.metalness=space?.55:.15;rimMat.color.setHex(activeTheme===9?0x9aaecb:0x237d75);const p=(1-Math.cos(time*Math.PI/1.40))*.5;root.position.x=-2+4*p;wheel.rotation.z=-4*p/.43;};
 animate(0);return {root,animate};
}

function makeJumpPad(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const base=new T.MeshStandardMaterial({roughness:.48,metalness:.2});
 const surface=new T.MeshStandardMaterial({roughness:.36,metalness:.15,emissiveIntensity:.24});
 const accent=new T.MeshBasicMaterial();
 const arrowWhite=new T.MeshBasicMaterial({color:0xffffff});
 const arrowOutline=new T.MeshBasicMaterial({color:0x101923});
 part(root,beveledBlock(.96,.075,.025),base,0,0,0);
 part(root,beveledBlock(.83,.035,.012),surface,0,.075,0);
 for(const x of [-.40,.40])part(root,new T.BoxGeometry(.035,.015,.70),accent,x,.118,0);
 for(const z of [-.19,.15]){
 const shape=new T.Shape();shape.moveTo(-.30,-.12);shape.lineTo(0,.16);shape.lineTo(.30,-.12);shape.lineTo(.17,-.12);shape.lineTo(0,.025);shape.lineTo(-.17,-.12);shape.closePath();
 const outline=part(root,new T.ShapeGeometry(shape),arrowOutline,0,.119,z);outline.rotation.x=-Math.PI/2;outline.scale.set(1.13,1.15,1);
 const mark=part(root,new T.ShapeGeometry(shape),arrowWhite,0,.122,z);mark.rotation.x=-Math.PI/2;
 }
 const flashMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});
 const flash=part(root,new T.PlaneGeometry(.85,.85),flashMat,0,.125,0);flash.rotation.x=-Math.PI/2;
 const animate=(age:number)=>{const theme=themes[activeTheme],space=(activeTheme>=8&&activeTheme<=9);base.color.setHex(space?(activeTheme===9?0x253750:0x183e40):theme.housing);surface.color.copy(pulseMaterial.color);surface.emissive.copy(pulseMaterial.color);accent.color.setHex(space?theme.accent:0xffffff);base.metalness=space?.55:.15;flashMat.opacity=age>=0&&age<.24?.85*Math.pow(1-age/.24,2):0;flash.visible=flashMat.opacity>0;};
 animate(-1);return {root,animate};
}

function makeIronGate(parent:T.Group){
 const root=new T.Group();parent.add(root);root.scale.y=1.2;
 const stone=new T.MeshStandardMaterial({roughness:.7,flatShading:true});
 const edge=new T.MeshStandardMaterial({roughness:.48,flatShading:true});
 const iron=new T.MeshStandardMaterial({roughness:.45,metalness:.35});
 const skull=new T.MeshStandardMaterial({roughness:.45});
 const inset=new T.MeshStandardMaterial({roughness:.65});
 const socket=new T.MeshBasicMaterial({color:0x17171c});
 const doors:T.Group[]=[];
 function rod(g:T.Group,x1:number,y1:number,x2:number,y2:number,w=.055){
  const dx=x2-x1,dy=y2-y1;
  const m=part(g,new T.BoxGeometry(w,Math.hypot(dx,dy),w),iron,(x1+x2)/2,(y1+y2)/2,0);
  m.rotation.z=-Math.atan2(dx,dy);
 }
 for(const side of [-1,1]){
  const x=side*1.65;
  for(const [w,h,y,mat] of [[.66,.10,0,edge],[.57,.14,.10,stone],[.48,.29,.24,stone],[.64,.15,.53,edge],[.45,1.12,.68,stone],[.64,.22,1.80,edge],[.54,.09,2.02,stone]] as [number,number,number,T.Material][])part(root,beveledBlock(w,h,.07),mat,x,y,0);
  for(const z of [-.23,.23]){
 part(root,new T.BoxGeometry(.29,.83,.035),inset,x,1.24,z);
 for(const dx of [-.16,.16])part(root,new T.BoxGeometry(.035,.88,.045),edge,x+dx,1.24,z);
 }
 part(root,beveledBlock(.44,.07,.07),edge,x,2.11,0);
 const door=new T.Group();door.position.set(x-side*.23,0,0);root.add(door);doors.push(door);
  const leaf=new T.Group();leaf.scale.x=-side;door.add(leaf);
  const width=1.42;
  for(let i=0;i<4;i++){
   const u=.04+i*(width-.08)/3,h=1.48+i*.16;
   rod(leaf,u,.10,u,h,.065);
   part(leaf,new T.ConeGeometry(.085,.24,4),edge,u,h+.12,0);
   if(i>0){const prev=.04+(i-1)*(width-.08)/3;rod(leaf,prev,h-.16,u,h);rod(leaf,prev,.15,u,.15);rod(leaf,prev,.83+(i-1)*.08,u,.83+i*.08);}
  }
  rod(leaf,.08,1.19,.49,1.40,.045);rod(leaf,.49,1.40,.94,1.56,.045);rod(leaf,.94,1.56,1.38,1.68,.045);
  rod(leaf,.15,.25,.40,.48,.045);rod(leaf,.40,.48,.65,.25,.045);rod(leaf,.65,.25,.90,.48,.045);rod(leaf,.90,.48,1.15,.25,.045);
  rod(leaf,.20,.25,.68,.78);rod(leaf,.68,.78,1.12,.34);rod(leaf,.40,.35,.40,.63);rod(leaf,.40,.63,.88,.63);rod(leaf,.88,.63,.88,.40);
  for(const z of [-.055,.055]){
   const emblem=part(leaf,new T.CylinderGeometry(.19,.19,.055,8),skull,1.18,1.03,z);emblem.rotation.x=Math.PI/2;
   part(leaf,new T.BoxGeometry(.20,.12,.055),skull,1.18,.88,z);
   for(const eye of [-1,1])part(leaf,new T.BoxGeometry(.065,.075,.015),socket,1.18+eye*.075,1.055,z+Math.sign(z)*.036);
   for(const tooth of [-1,0,1])part(leaf,new T.BoxGeometry(.018,.055,.015),socket,1.18+tooth*.055,.86,z+Math.sign(z)*.036);
  }
 }
 const animate=(time:number)=>{
  const theme=themes[activeTheme];stone.color.setHex(activeTheme===10?0x48466b:theme.housing);edge.color.setHex(activeTheme===10?0x77759a:theme.top);iron.color.setHex(activeTheme===10?0x303047:theme.body);inset.color.copy(stone.color).multiplyScalar(.65);skull.color.setHex(activeTheme===10?0x9bd52b:activeTheme===11?0xdddddd:theme.accent);
  const p=T.MathUtils.smoothstep(time,.35,1.95);
  doors[0].rotation.y=p*Math.PI/2;doors[1].rotation.y=-p*Math.PI/2;
 };
 animate(0);return {root,animate};
}

// Project face artwork into the surface UVs, rather than adding floating meshes.
function halloweenFaceTexture(profile:T.Vector2[],segments:number,shapes:number[][][],base:T.Color,face:T.Color,border?:T.Color){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const ctx=canvas.getContext('2d')!;
 ctx.fillStyle='#'+base.getHexString();ctx.fillRect(0,0,1024,512);
 
 function uv(x:number,y:number){
 let radius=profile[0].x,v=0;for(let i=1;i<profile.length;i++){if(y<=profile[i].y){const a=profile[i-1],b=profile[i];const fraction=T.MathUtils.clamp((y-a.y)/Math.max(.00001,b.y-a.y),0,1);radius=T.MathUtils.lerp(a.x,b.x,fraction);v=(i-1+fraction)/(profile.length-1);break;}}
 const angle=Math.asin(T.MathUtils.clamp(x/Math.max(radius,.001),-.98,.98));
 const step=2*Math.PI/segments;
 const k=Math.floor(angle/step),a=k*step,b=a+step;
 const f=T.MathUtils.clamp((x-radius*Math.sin(a))/(radius*(Math.sin(b)-Math.sin(a))),0,1);
 return [(k+f)/segments*1024,(1-v)*512];
 }
 for(const points of shapes){for(const shift of [0,1024]){
 ctx.beginPath();for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];for(let j=0;j<16;j++){const f=j/16,[u,v]=uv(T.MathUtils.lerp(a[0],b[0],f),T.MathUtils.lerp(a[1],b[1],f));if(i===0&&j===0)ctx.moveTo(u+shift,v);else ctx.lineTo(u+shift,v);}}ctx.closePath();
 if(border){ctx.strokeStyle='#'+border.getHexString();ctx.lineWidth=8;ctx.lineJoin='round';ctx.stroke();}
 ctx.fillStyle='#'+face.getHexString();ctx.fill();
 }}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function makePumpkin(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const body=new T.Group();root.add(body);
 const skin=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const stem=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const cut=new T.MeshStandardMaterial({roughness:.8});
 const glow=new T.MeshStandardMaterial({emissiveIntensity:.65,roughness:.5});
 const profile=[new T.Vector2(0,0),new T.Vector2(.29,.025),new T.Vector2(.40,.14),new T.Vector2(.44,.34),new T.Vector2(.38,.56),new T.Vector2(.27,.65),new T.Vector2(0,.66)];
 part(body,new T.LatheGeometry(profile,12),skin,0,0,0);
 const stalk=part(body,new T.CylinderGeometry(.065,.085,.20,5),stem,0,.72,0);stalk.rotation.z=-.20;
 const shapes:number[][][]=[];function face(points:number[][]){shapes.push(points);}let paintedTheme=-1;
 face([[-.28,.46],[-.075,.38],[-.19,.30]]);
 face([[.28,.46],[.075,.38],[.19,.30]]);
 face([[-.045,.255],[.045,.255],[0,.325]]);
 face([[-.29,.245],[-.18,.18],[-.11,.225],[0,.165],[.11,.225],[.18,.18],[.29,.245],[.25,.13],[.15,.105],[.10,.15],[0,.105],[-.10,.15],[-.15,.105],[-.25,.13]]);
 const animate=(time:number)=>{
  const gray=activeTheme===11,halloween=activeTheme===10,theme=themes[activeTheme];skin.color.setHex(gray?0x777777:halloween?0xb6532b:theme.body);stem.color.setHex(gray?0x555555:halloween?0x39712c:theme.green);cut.color.setHex(gray?0x333333:halloween?0x754321:theme.housing);glow.color.setHex(gray?0xffffff:halloween?0xffe16a:theme.accent);glow.emissive.copy(glow.color);if(paintedTheme!==activeTheme){skin.map?.dispose();skin.map=halloweenFaceTexture(profile,12,shapes,skin.color,glow.color,cut.color);skin.needsUpdate=true;paintedTheme=activeTheme;}skin.color.setHex(0xffffff);
  const t=((time%2.6)+2.6)%2.6,p=T.MathUtils.clamp((t-.35)/.8,0,1);
  body.position.y=.48*4*p*(1-p);
  const squash=.10*Math.sin(Math.PI*T.MathUtils.clamp((t-1.15)/.20,0,1));
  body.scale.set(1+squash*.5,1-squash,1+squash*.5);
 };
 animate(0);return {root,animate};
}

function makeGhost(parent:T.Group){
 const root=new T.Group();parent.add(root);const body=new T.Group();root.add(body);
 const white=new T.MeshStandardMaterial({color:0xffffff,emissive:0xdedaff,emissiveIntensity:.35,roughness:.7,flatShading:true});
 const black=new T.MeshBasicMaterial({color:0x111019,side:T.DoubleSide});
 const profile=[new T.Vector2(.43,0),new T.Vector2(.35,.25),new T.Vector2(.28,.48),new T.Vector2(.33,.85),new T.Vector2(.32,1.08),new T.Vector2(.25,1.24),new T.Vector2(.13,1.32),new T.Vector2(0,1.34)];
 const g=new T.LatheGeometry(profile,16);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<.01)p.setY(i,Math.round(Math.atan2(p.getX(i),p.getZ(i))*8/Math.PI)%2===0?-.19:.08);g.computeVertexNormals();part(body,g,white,0,0,0);const armMat=white.clone();
 const arms:T.Group[]=[];for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.29,.83,0);body.add(arm);arms.push(arm);const shoulder=part(arm,new T.IcosahedronGeometry(.17,1),armMat,side*.12,0,0);shoulder.scale.set(1,1.2,.8);const hand=part(arm,new T.ConeGeometry(.17,.38,5),armMat,side*.15,-.17,0);hand.rotation.z=Math.PI;}
 const shapes:number[][][]=[];function face(points:number[][]){shapes.push(points);}let paintedTheme=-1;
 face([[-.20,.85],[-.15,.90],[-.08,.87],[-.025,.79],[-.14,.79]]);
 face([[.20,.85],[.15,.90],[.08,.87],[.025,.79],[.14,.79]]);
 face([[-.20,.76],[-.13,.69],[-.09,.73],[-.045,.67],[0,.73],[.045,.67],[.09,.73],[.13,.69],[.20,.76],[.18,.59],[.10,.52],[.05,.55],[0,.50],[-.05,.55],[-.10,.52],[-.18,.59]]);
 const animate=(t:number)=>{body.position.y=.23+.10*Math.sin(t*3);arms[0].rotation.z=.15+.18*Math.sin(t*3);arms[1].rotation.z=-arms[0].rotation.z;const halloween=activeTheme===10||activeTheme===11,theme=themes[activeTheme];white.color.setHex(halloween?0xffffff:theme.top);white.emissive.setHex(halloween?0xffffff:theme.accent);black.color.setHex(halloween?0x000000:theme.housing);if(paintedTheme!==activeTheme){white.map?.dispose();white.emissiveMap?.dispose();white.map=halloweenFaceTexture(profile,16,shapes,white.color,black.color);white.emissiveMap=halloweenFaceTexture(profile,16,shapes,new T.Color(0xffffff),new T.Color(0x000000));white.needsUpdate=true;paintedTheme=activeTheme;}armMat.color.copy(white.color);armMat.emissive.copy(white.emissive);white.color.setHex(0xffffff);};animate(0);return {root,animate};
}

function makeDancingSkeleton(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const bone=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const hat=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const darkFace=new T.MeshBasicMaterial({color:0x08080d});
 const pelvis=new T.Group();root.add(pelvis);pelvis.position.y=.69;
 const torso=new T.Group();pelvis.add(torso);
 const head=new T.Group();torso.add(head);head.position.y=.61;
 function block(g:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:T.Material=bone){return part(g,new T.BoxGeometry(w,h,d),mat,x,y,z);}
 block(pelvis,.32,.16,.22,0,0,0);
 block(torso,.10,.55,.13,0,.27,0);
 for(let i=0;i<4;i++){const w=.31-i*.025;block(torso,w,.065,.18,0,.19+i*.09,0);block(torso,w*.7,.045,.045,0,.19+i*.09,.11);}
 const skull=part(head,new T.SphereGeometry(.24,8,6),bone,0,.15,0);skull.scale.set(1,1.05,.82);
 block(head,.32,.12,.27,0,-.015,.035);
 for(const side of [-1,1]){const eye=part(head,new T.CircleGeometry(.076,8),darkFace,side*.098,.18,.188);eye.rotation.y=side*.22;}
 const nose=part(head,new T.CircleGeometry(.036,3),darkFace,0,.085,.202);nose.rotation.z=Math.PI;
 for(let i=0;i<5;i++)block(head,.009,.045,.012,(i-2)*.048,-.015,.177,darkFace);
 const brim=part(head,new T.CylinderGeometry(.32,.33,.065,10),hat,0,.35,0);
 brim.scale.z=.85;
 part(head,new T.CylinderGeometry(.19,.235,.40,7),hat,0,.57,0);
 part(head,new T.CylinderGeometry(.205,.205,.055,7),hat,0,.40,0);
 const legs:{hip:T.Group;knee:T.Group;foot:T.Group}[]=[],arms:{shoulder:T.Group;elbow:T.Group}[]=[];
 for(const side of [-1,1]){
 const hip=new T.Group();hip.position.set(side*.105,-.05,0);pelvis.add(hip);
 block(hip,.075,.32,.075,0,-.16,0);
 const knee=new T.Group();knee.position.y=-.32;hip.add(knee);block(knee,.065,.30,.065,0,-.15,0);
 const foot=new T.Group();foot.position.y=-.30;knee.add(foot);block(foot,.19,.075,.20,side*.025,0,.05);legs.push({hip,knee,foot});
 const shoulder=new T.Group();shoulder.position.set(side*.18,.49,0);torso.add(shoulder);block(shoulder,.075,.26,.075,0,-.13,0);
 const elbow=new T.Group();elbow.position.y=-.26;shoulder.add(elbow);block(elbow,.065,.24,.065,0,-.12,0);block(elbow,.10,.09,.07,0,-.27,0);arms.push({shoulder,elbow});
 }
 const animate=(time:number)=>{
 const theme=themes[activeTheme],halloween=activeTheme===10||activeTheme===11;
 bone.color.setHex(halloween?0xffffff:theme.top);hat.color.setHex(activeTheme===10?0x353557:activeTheme===11?0x333333:theme.housing);darkFace.color.setHex(halloween?0x08080d:theme.housing);
 const t=Math.max(0,time),p=(start:number)=>T.MathUtils.smoothstep(t,start,start+.13);
 pelvis.scale.setScalar(Math.max(.001,p(.10)));torso.scale.setScalar(Math.max(.001,p(.26)));head.scale.setScalar(Math.max(.001,p(.48)));
 const dance=T.MathUtils.smoothstep(t,.65,.95),phase=Math.max(0,t-.65)*Math.PI*2/1.05;
 pelvis.position.y=.69+.055*dance*(1-Math.cos(phase*2));pelvis.position.x=.055*dance*Math.sin(phase);
 torso.rotation.z=.13*dance*Math.sin(phase);head.rotation.z=-.20*dance*Math.sin(phase+.5);head.rotation.y=.23*dance*Math.sin(phase*.5);
 legs.forEach(({hip,knee,foot},i)=>{const side=i===0?-1:1;hip.scale.setScalar(Math.max(.001,p(0)));hip.rotation.z=side*.65+.12*dance*Math.sin(phase+i*Math.PI);knee.rotation.z=-side*1.25+.15*dance*Math.sin(phase+i*Math.PI);foot.rotation.z=-hip.rotation.z-knee.rotation.z;});
 arms.forEach(({shoulder,elbow},i)=>{const side=i===0?-1:1;shoulder.scale.setScalar(Math.max(.001,p(.38)));shoulder.rotation.z=side*(1.15+.52*dance*Math.sin(phase+i*Math.PI));elbow.rotation.z=side*(.35+.55*dance*Math.cos(phase+i*Math.PI));});
 };
 animate(0);return {root,animate};
}

function makeSkullSword(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const bone=new T.MeshStandardMaterial({roughness:.72,flatShading:true});
 const metal=new T.MeshStandardMaterial({metalness:.65,roughness:.32,flatShading:true});
 const grip=new T.MeshStandardMaterial({roughness:.7});
 const skull=new T.Group();root.add(skull);skull.position.y=.36;skull.rotation.set(-.18, .18, -.23);
 const profile=[new T.Vector2(.19,-.24),new T.Vector2(.28,-.15),new T.Vector2(.34,.02),new T.Vector2(.33,.19),new T.Vector2(.24,.30),new T.Vector2(0,.35)];
 const shapes:number[][][]=[[[-.25,.12],[-.20,.20],[-.10,.20],[-.055,.12],[-.09,.025],[-.20,.025]],[[.25,.12],[.20,.20],[.10,.20],[.055,.12],[.09,.025],[.20,.025]],[[-.045,-.065],[.045,-.065],[0,.015]]];
 part(skull,new T.LatheGeometry(profile,16),bone,0,0,0);
 const jawMat=new T.MeshStandardMaterial({roughness:.72});
 part(skull,new T.BoxGeometry(.37,.13,.28),jawMat,0,-.25,.075);
 for(let i=0;i<6;i++)part(skull,new T.BoxGeometry(.047,.075,.075),jawMat,(i-2.5)*.056,-.18,.225);
 const sword=new T.Group();root.add(sword);sword.position.set(.03,.61,0);sword.rotation.z=-.20;
 part(sword,new T.BoxGeometry(.105,.49,.035),metal,0,.19,0);
 part(sword,new T.BoxGeometry(.26,.055,.075),metal,0,.45,0);
 part(sword,new T.CylinderGeometry(.035,.035,.19,8),grip,0,.57,0);
 part(sword,new T.OctahedronGeometry(.065),metal,0,.69,0);
 let painted=-1;
 const animate=(_time:number)=>{const theme=themes[activeTheme],h=activeTheme===10||activeTheme===11;const c=new T.Color(h?0xe9e5d9:theme.top);if(activeTheme===11)c.setHex(0xdddddd);jawMat.color.copy(c);metal.color.setHex(h?0xa9a9bb:theme.accent);if(activeTheme===11)metal.color.setHex(0xaaaaaa);grip.color.setHex(h?0x333333:theme.housing);if(painted!==activeTheme){bone.map?.dispose();bone.map=halloweenFaceTexture(profile,16,shapes,c,new T.Color(h?0x080808:theme.housing));bone.needsUpdate=true;painted=activeTheme;}};
 animate(0);return {root,animate};
}

function makeSpookyTree(parent:T.Group){
 const root=new T.Group();parent.add(root);const body=new T.Group();root.add(body);
 const bark=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const branchMat=new T.MeshStandardMaterial({roughness:.85,flatShading:true});
 const inside=new T.MeshStandardMaterial({roughness:.9,flatShading:true});
 const face=new T.MeshBasicMaterial();
 const profile=[new T.Vector2(.39,0),new T.Vector2(.34,.32),new T.Vector2(.29,.76),new T.Vector2(.34,1.14),new T.Vector2(.39,1.43),new T.Vector2(.27,1.43),new T.Vector2(.22,1.12)];
 const geo=new T.LatheGeometry(profile,10);const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++)if(pos.getY(i)>1.4){const k=Math.round(Math.atan2(pos.getX(i),pos.getZ(i))*5/Math.PI);pos.setY(i,1.43+(k%2===0?.23:-.09)+.035*Math.sin(k*2));}
 geo.computeVertexNormals();part(body,geo,bark,0,0,0);bark.side=T.DoubleSide;
 part(body,new T.CylinderGeometry(.22,.22,.025,10),inside,0,1.10,0);
 function branch(a:T.Vector3,b:T.Vector3,w:number){const d=b.clone().sub(a);const m=part(body,new T.CylinderGeometry(w*.72,w,d.length()+.025,5),branchMat,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 for(const side of [-1,1]){
 const points=[[.25,.48],[.40,.57],[.47,.72],[.48,.89],[.43,1.00]].map(([x,y])=>new T.Vector3(side*x,y,0));
 for(let i=1;i<points.length;i++)branch(points[i-1],points[i],.105-i*.012);
 branch(points[2],new T.Vector3(side*.35,.79,.10),.065);
 branch(new T.Vector3(side*.35,.79,.10),new T.Vector3(side*.31,.91,.11),.043);
 branch(points[3],new T.Vector3(side*.38,1.02,-.07),.05);
 branch(new T.Vector3(side*.38,1.02,-.07),new T.Vector3(side*.30,.99,-.07),.028);
 }
 const shapes:number[][][]=[[[-.245,1.06],[-.17,.95],[-.045,.93],[-.13,.98]],[[.245,1.06],[.17,.95],[.045,.93],[.13,.98]],[[-.23,.81],[-.16,.71],[-.095,.77],[0,.70],[.095,.77],[.16,.71],[.23,.81],[.22,.65],[.15,.69],[.085,.61],[0,.66],[-.085,.61],[-.15,.69],[-.22,.65]]];
 let painted=-1;
 const animate=(t:number)=>{const theme=themes[activeTheme],gray=activeTheme===11;const c=new T.Color(activeTheme===10?0x50547e:gray?0x555555:theme.wood);face.color.setHex(activeTheme===10?0x80c51c:gray?0xeeeeee:theme.accent);branchMat.color.copy(c);inside.color.copy(c).multiplyScalar(.45);if(painted!==activeTheme){bark.map?.dispose();bark.map=halloweenFaceTexture(profile,10,shapes,c,face.color);bark.needsUpdate=true;painted=activeTheme;}body.scale.y=.035+.965*T.MathUtils.clamp((t-.18)/.16,0,1);};
 animate(0);return {root,animate};
}

function makeGravestone(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const stone=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const rim=new T.MeshStandardMaterial({roughness:.52});
 const cross=new T.MeshStandardMaterial({roughness:.6});
 function slab(w:number,h:number,d:number,cut:number,bevel:number,mat:T.Material,y:number,z:number){
 const sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,h-cut);sh.lineTo(w/2-cut,h);sh.lineTo(-w/2+cut,h);sh.lineTo(-w/2,h-cut);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1});g.translate(0,0,-d/2+bevel);return part(root,g,mat,0,y,z);
 }
 part(root,beveledBlock(.56,.075,.025),rim,0,0,0);
 part(root,beveledBlock(.46,.095,.025),stone,0,.075,0);
 slab(.36,.88,.25,.085,.025,stone,.17,0);
 slab(.30,.79,.035,.065,.008,rim,.205,.135);
 slab(.265,.75,.018,.055,.005,stone,.225,.155);
 part(root,new T.BoxGeometry(.045,.23,.012),cross,0,.66,.173);
 part(root,new T.BoxGeometry(.14,.045,.012),cross,0,.705,.173);
 for(const [x,z,k] of [[-.31,.23,0],[.30,.20,1],[-.26,-.22,2],[.34,-.16,3],[-.12,.34,4]]){
 const rock=part(root,new T.DodecahedronGeometry(.075+(k%2)*.018,0),stone,x,.045,z);rock.scale.set(1,.55,.75);rock.rotation.y=k*1.7;
 }
 const animate=(_time:number)=>{const theme=themes[activeTheme];stone.color.setHex(activeTheme===10?0x515778:activeTheme===11?0x777777:theme.body);rim.color.setHex(activeTheme===10?0x777da0:activeTheme===11?0xaaaaaa:theme.top);cross.color.setHex(activeTheme===10||activeTheme===11?0xeeeeee:theme.accent);};
 animate(0);return {root,animate};
}

function makePumpkinLaserTower(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const stack=new T.Group();root.add(stack);
 const profile=[new T.Vector2(0,0),new T.Vector2(.29,.025),new T.Vector2(.40,.14),new T.Vector2(.44,.34),new T.Vector2(.38,.56),new T.Vector2(.27,.65),new T.Vector2(0,.66)];
 const skins:T.MeshStandardMaterial[]=[];
 const hatMat=new T.MeshStandardMaterial({roughness:.65,flatShading:true});
 const band=new T.MeshStandardMaterial({roughness:.45});
 const faces:number[][][][]=[];
 let height=0;
 for(let i=0;i<3;i++){
 const scale=1-i*.12;
 const skin=new T.MeshStandardMaterial({roughness:.55,flatShading:true,emissiveIntensity:.65});skins.push(skin);
 const pumpkin=part(stack,new T.LatheGeometry(profile,12),skin,0,height,0);pumpkin.scale.setScalar(scale);
 faces.push([[[-.28,.46],[-.075,.38],[-.19,.30]],[[.28,.46],[.075,.38],[.19,.30]],[[-.045,.255],[.045,.255],[0,.325]],i===0?[[-.27,.24],[-.16,.17],[-.09,.22],[0,.16],[.09,.22],[.16,.17],[.27,.24],[.24,.12],[0,.095],[-.24,.12]]:i===1?[[-.26,.22],[-.13,.14],[0,.20],[.13,.14],[.26,.22],[.20,.10],[0,.14],[-.20,.10]]:[[-.25,.23],[-.13,.15],[0,.18],[.13,.15],[.25,.23],[.20,.12],[0,.10],[-.20,.12]]]);
 height+=.61*scale;
 }
 part(stack,new T.CylinderGeometry(.40,.44,.065,7),hatMat,0,height+.025,0);
 const hatGeo=new T.LatheGeometry([new T.Vector2(.25,0),new T.Vector2(.21,.12),new T.Vector2(.13,.33),new T.Vector2(.07,.49),new T.Vector2(.015,.57),new T.Vector2(0,.57)],7);
 const hp=hatGeo.attributes.position;for(let i=0;i<hp.count;i++){const y=hp.getY(i);hp.setX(i,hp.getX(i)+.21*Math.pow(y/.57,2));}hatGeo.computeVertexNormals();
 part(stack,hatGeo,hatMat,0,height+.05,0);
 part(stack,new T.CylinderGeometry(.235,.25,.075,7),band,0,height+.10,0);
 part(stack,new T.BoxGeometry(.09,.08,.025),band,0,height+.11,.24);
 const beam=new T.Group();root.add(beam);beam.position.set(0,.17,.35);
 const core=new T.MeshBasicMaterial({color:0xffffdf});
 const halo=new T.MeshBasicMaterial({color:0xffcb35,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending});
 for(const [radius,mat] of [[.055,core],[.105,halo]] as [number,T.Material][]){const m=part(beam,new T.CylinderGeometry(radius,radius,6,12),mat,0,0,3);m.rotation.x=Math.PI/2;}
 let painted=-1,wasFiring=false;
 const animate=(time:number)=>{
 const gray=activeTheme===11,h=activeTheme===10,theme=themes[activeTheme];const color=new T.Color(gray?0x777777:h?0x438e29:theme.body),light=new T.Color(gray?0xffffff:h?0xffe66a:theme.accent);
 if(painted!==activeTheme){skins.forEach((skin,i)=>{skin.map?.dispose();skin.emissiveMap?.dispose();skin.map=halloweenFaceTexture(profile,12,faces[i],color,light);skin.emissiveMap=halloweenFaceTexture(profile,12,faces[i],new T.Color(0),new T.Color(0xffffff));skin.emissive.copy(light);skin.needsUpdate=true;});painted=activeTheme;}
 hatMat.color.setHex(gray?0x555555:h?0x49436d:theme.housing);band.color.setHex(gray?0xaaaaaa:h?0x8c83ae:theme.top);core.color.setHex(gray?0xffffff:h?0xffffdf:theme.accent);halo.color.setHex(gray?0xdddddd:h?0xffcb35:theme.accent);
 const t=((time%4.5)+4.5)%4.5;const charge=T.MathUtils.smoothstep(t,.55,1.55);const firing=t>=1.55&&t<3.15;
 stack.scale.y=.035+.965*T.MathUtils.clamp((t-.12)/.22,0,1);
 stack.position.x=t>.55&&t<1.55?Math.sin(t*90)*.012*charge:0;
 skins[0].emissiveIntensity=.65+charge*(firing?1.8:.65);
 beam.visible=firing;const power=T.MathUtils.smoothstep(t,1.55,1.65)*(1-T.MathUtils.smoothstep(t,3.0,3.15));beam.scale.set(Math.max(.01,power),Math.max(.01,power),1);
 if(firing&&!wasFiring)playSound('explosion');wasFiring=firing;return firing;
 };
 animate(0);return {root,animate,beam};
}

function makeWitchCauldron(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const pot=new T.MeshStandardMaterial({roughness:.48,flatShading:true});
 const rim=new T.MeshStandardMaterial({roughness:.38});
 const liquid=new T.MeshStandardMaterial({roughness:.22,emissiveIntensity:.65});
 const iris=new T.MeshStandardMaterial({roughness:.35});
 const white=new T.MeshStandardMaterial({color:0xffffff,flatShading:true});
 const pupil=new T.MeshBasicMaterial({color:0x101018});
 const profile=[new T.Vector2(0,0),new T.Vector2(.24,0),new T.Vector2(.36,.12),new T.Vector2(.44,.35),new T.Vector2(.38,.57),new T.Vector2(.40,.65),new T.Vector2(.32,.65),new T.Vector2(.30,.48)];
 part(root,new T.LatheGeometry(profile,10),pot,0,0,0);
 const lip=part(root,new T.TorusGeometry(.36,.055,5,10),rim,0,.65,0);lip.rotation.x=Math.PI/2;
 part(root,new T.CylinderGeometry(.32,.32,.025,10),liquid,0,.60,0);
 const bubbleMat=new T.MeshStandardMaterial({roughness:.22,transparent:true,opacity:.8,emissiveIntensity:.35});
 const bubbles=Array.from({length:7},(_,i)=>part(root,new T.IcosahedronGeometry(.045+(i%3)*.015,1),bubbleMat,0,.61,0));
 const eye=new T.Group();root.add(eye);
 part(eye,new T.IcosahedronGeometry(.20,1),white,0,0,0);
 part(eye,new T.SphereGeometry(.125,10,6),iris,0,0,.115);
 part(eye,new T.SphereGeometry(.066,8,5),pupil,0,0,.212);
 const animate=(t:number)=>{const theme=themes[activeTheme],gray=activeTheme===11,h=activeTheme===10;pot.color.setHex(gray?0x555555:h?0x225d65:theme.housing);rim.color.setHex(gray?0x999999:h?0x36b8bf:theme.top);liquid.color.setHex(gray?0xdddddd:h?0x16e9d8:theme.accent);liquid.emissive.copy(liquid.color);iris.color.copy(liquid.color);bubbleMat.color.copy(liquid.color);bubbleMat.emissive.copy(liquid.color);
 const time=Math.max(0,t)%4.4;
 const ease=(a:number,b:number)=>T.MathUtils.smoothstep(time,a,b);
 bubbles.forEach((bubble,i)=>{const p=((time+i*.117)% .72)/.72;const angle=i*2.399;const radius=.08+(i%3)*.065;bubble.visible=time<1.05&&p<.92;bubble.position.set(Math.cos(angle)*radius,.60+p*.26,Math.sin(angle)*radius);bubble.scale.setScalar(Math.max(.01,Math.sin(p*Math.PI)*1.25));});
 const rise=ease(.85,1.07),sink=ease(3.75,4.12);
 eye.visible=time>=.85&&time<4.12;
 eye.position.set(0,.37+.86*rise-.86*sink+.045*Math.sin(Math.PI*ease(1.07,1.30)),0);
 eye.rotation.y=-.82*ease(1.35,1.58)+1.64*ease(1.90,2.18)-.82*ease(2.55,2.82);
 eye.rotation.x=.12*ease(1.35,1.58)-.24*ease(1.90,2.18)+.12*ease(2.55,2.82);};
 animate(0);return {root,animate};
}

function makeGingerbreadMan(parent:T.Group){
 const root=new T.Group();parent.add(root);
 const actor=new T.Group();root.add(actor);
 const cookie=new T.MeshStandardMaterial({color:0xc98635,roughness:.85,flatShading:true});
 const icing=new T.MeshStandardMaterial({color:0xfff3d9,roughness:.65});
 const red=new T.MeshStandardMaterial({color:0xe9432c,roughness:.65,flatShading:true});
 const green=new T.MeshStandardMaterial({color:0x329b32,roughness:.65,flatShading:true});
 const candy=new T.MeshStandardMaterial({color:0xc43dce,roughness:.5});
 function slab(g:T.Group,points:number[][],depth:number,mat:T.Material,x=0,y=0,z=0){
  const shape=new T.Shape();points.forEach(([px,py],i)=>i?shape.lineTo(px,py):shape.moveTo(px,py));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1});geo.translate(0,0,-depth/2);
  return part(g,geo,mat,x,y,z);
 }
 function line(g:T.Group,points:number[][],radius=.018){
  for(let i=1;i<points.length;i++){const a=new T.Vector3(...points[i-1] as [number,number,number]),b=new T.Vector3(...points[i] as [number,number,number]);const d=b.clone().sub(a);const m=part(g,new T.CylinderGeometry(radius,radius,d.length(),6),icing,...a.clone().add(b).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 }
 slab(actor,[[-.22,.28],[-.26,.55],[-.28,.73],[-.23,.86],[-.15,.91],[.15,.91],[.23,.86],[.28,.73],[.26,.55],[.22,.28],[.20,.12],[.15,.06],[.055,.06],[.025,.12],[0,.29],[-.025,.12],[-.055,.06],[-.15,.06],[-.20,.12]],.18,cookie);
 const headPoints=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12)*.325,Math.sin(i*Math.PI/12)*.325]);slab(actor,headPoints,.18,cookie,0,1.14,0);
 const ring=part(actor,new T.TorusGeometry(.292,.018,8,24),icing,0,1.14,.119);
 ring.rotation.z=Math.PI/16;
 for(const x of [-.105,.105])part(actor,new T.SphereGeometry(.055,12,8),icing,x,1.19,.125).scale.set(.65,1.35,.35);
 part(actor,new T.SphereGeometry(.085,10,6),red,0,1.045,.112).scale.set(1.65,.55,.24);
 line(actor,[[-.17,.77,.115],[-.17,.53,.115],[-.12,.43,.115],[0,.39,.115],[.12,.43,.115],[.17,.53,.115],[.17,.77,.115]]);
 for(const y of [.52,.63,.74])part(actor,new T.SphereGeometry(.043,8,6),candy,0,y,.125).scale.z=.45;
 for(const side of [-1,1]){
  slab(actor,[[0,0],[side*.21,.09],[side*.21,-.09]],.045,green,0,.91,.14);
  line(actor,[[side*.04,.12,.12],[side*.14,.12,.12]]);
 }
 part(actor,new T.SphereGeometry(.065,10,6),green,0,.91,.17).scale.set(.8,1,.65);
 const scarfShade=new T.MeshStandardMaterial({color:0x206a28,roughness:.8});
 slab(actor,[[0,0],[.085,-.025],[.13,-.19],[.04,-.16]],.025,scarfShade,.045,.89,.13);
 const crumb=new T.MeshStandardMaterial({color:0xa96a2d,roughness:1});
 for(let i=0;i<18;i++){const angle=i*2.39996,rad=.24*Math.sqrt((i+.5)/18);const x=Math.cos(angle)*rad,y=1.14+Math.sin(angle)*rad;if(Math.abs(x)<.17&&y>1.0&&y<1.28)continue;part(actor,new T.SphereGeometry(.009+(i%3)*.002,6,4),crumb,x,y,.116).scale.z=.3;}

 const arms:T.Group[]=[];
 for(const side of [-1,1]){
  const arm=new T.Group();actor.add(arm);arm.position.set(side*.24,.80,0);arms.push(arm);
  slab(arm,[[-.09,.025],[.09,.025],[.115,-.08],[.105,-.24],[.13,-.30],[.10,-.37],[.045,-.405],[-.045,-.405],[-.10,-.37],[-.115,-.29],[-.10,-.12]],.16,cookie);
  line(arm,[[-.10,-.27,.105],[.10,-.27,.105]]);
 }
 const hat=new T.Group();actor.add(hat);hat.position.set(-.05,1.39,0);hat.rotation.z=.24;
 slab(hat,[[-.30,0],[.29,0],[.14,.17],[-.02,.31],[-.18,.27],[-.28,.13]],.19,red);
 slab(hat,[[-.29,-.035],[.29,-.035],[.31,0],[.28,.045],[-.28,.045],[-.31,0]],.23,icing);
 const hatShade=new T.MeshStandardMaterial({color:0xb92b24,roughness:.8});
 slab(hat,[[-.25,.065],[-.12,.25],[-.04,.28],[-.12,.12]],.012,hatShade,0,0,.12);
 part(hat,new T.SphereGeometry(.075,10,6),icing,-.15,.29,0);
 const animate=(time:number)=>{
  const t=((time%4)+4)%4,theme=themes[activeTheme],gray=activeTheme===11;
  cookie.color.setHex(gray?0x888888:0xc98635);icing.color.setHex(gray?0xffffff:0xfff3d9);red.color.setHex(gray?0x555555:0xe9432c);green.color.setHex(gray?0x999999:0x329b32);candy.color.setHex(gray?0xdddddd:(activeTheme===3||activeTheme>=12)?0xc43dce:theme.accent);
  scarfShade.color.setHex(gray?0x666666:0x206a28);crumb.color.setHex(gray?0x666666:0xa96a2d);hatShade.color.setHex(gray?0x444444:0xb92b24);
  const rise=T.MathUtils.smoothstep(t,.12,.48),wave=T.MathUtils.smoothstep(t,.55,.85)*(1-T.MathUtils.smoothstep(t,2.1,2.5));
  actor.scale.set(1+.055*Math.sin(Math.PI*rise),Math.max(.025,rise),1+.055*Math.sin(Math.PI*rise));actor.position.y=.12*Math.sin(Math.PI*T.MathUtils.smoothstep(t,.48,.85));
  arms.forEach((arm,i)=>{const side=i===0?-1:1;arm.rotation.z=side*(.20+wave*(1.55+.24*Math.sin(t*12+i)));});
  actor.rotation.z=wave*.07*Math.sin(t*7);
 };
 animate(0);return {root,animate};
}

function loadModel(index: number) {
  silentPreviewDepth++;
  try {
  for (const child of [...previewRoot.children]) {
    child.traverse(obj => { if (obj instanceof T.Mesh && obj.geometry !== box && obj.geometry !== ball.geometry) obj.geometry.dispose(); if(obj instanceof T.LineSegments&&obj.userData.spaceEdge)obj.geometry.dispose(); });
    previewRoot.remove(child);
  }
  previewSoundModel=index;previewSoundTime=-1;
  previewAnimation = () => {};
  if(index===38){const ginger=makeGingerbreadMan(previewRoot);previewAnimation=ginger.animate;}
  else if (index < 3) {const {tree}=[createMiniTree,createMediumTree,createLargeTree][index]();previewRoot.add(tree);previewAnimation=t=>animateTreeRise(tree,t%3.2);}
  else if (index === 3) addClassicCube(previewRoot);
  else if (index === 4) {
    makeHammer(0, 0, previewRoot);
    const hammer = hammers.pop()!;
    previewAnimation = time => { const old=hammer.pivot.rotation.z;const angle=hammerSwing(time);hammer.pivot.rotation.z=angle;if((old>.18&&angle<=.18)||(old<Math.PI-.18&&angle>=Math.PI-.18))playSound('boom'); };
  } else if (index === 5) {
    makeRotatingLaser(0, 0, previewRoot);
    const laser = lasers.pop()!;
    previewAnimation = time => { laser.beam.rotation.z = laserSwing(time); };
  } else if (index === 6) {
    const gem = part(previewRoot, new T.OctahedronGeometry(0.23), gemMaterial, 0, 0.55, 0);
    previewAnimation = time => { gem.rotation.y = time * 3.5; gem.position.y = 0.55 + Math.sin(time * 8.4) * 0.12; };
  } else if (index === 7) {
    const pad=makeJumpPad(previewRoot);
    previewAnimation=time=>pad.animate(time%3.2-.65);
  } else if (index === 8) part(previewRoot, ball.geometry, ball.material, 0, BALL_RADIUS, 0);
  else if (index === 9) {
    part(previewRoot, box, trim, 0, -0.12, 0);
    part(previewRoot, new T.BoxGeometry(0.94, 0.035, 0.94), mats[0], 0, 0.006, 0);
  } else if (index === 11) {
    const cannon = makeThemeCannon(previewRoot);
    let wasFiring=false;previewAnimation = time => {const firing=cannon.animate(time);if(firing&&!wasFiring)playSound('explosion');wasFiring=firing;};
  } else if(index===12) { const star=makeStar(previewRoot); previewAnimation=star.animate; }
  else if(index===13) { const palm=makePalm(previewRoot); previewAnimation=t=>palm.animate(t%3.2); }
  else if(index===14) { const tower=makeLaserTower(previewRoot); let wasFiring=false;previewAnimation=t=>{const firing=tower.animate(t);if(firing&&!wasFiring)playSound('explosion');wasFiring=firing;}; }
  else if(index===15) { const cactus=makeCactus(previewRoot); previewAnimation=t=>cactus.animate(t%3.2); }
  else if(index===16) { const scorpion=makeScorpion(previewRoot); previewAnimation=t=>scorpion.animate(t%3.2); }
  else if(index===17||index===18) { const camel=makeCamel(previewRoot,index===17?-1:1); previewAnimation=t=>camel.animate(t%3.2); }
  else if(index===19){const ufo=makeUfo(previewRoot);previewAnimation=ufo.animate;}
  else if(index===20){const crystal=makeSideUfo(previewRoot);previewAnimation=crystal.animate;}
  else if(index===37){const cauldron=makeWitchCauldron(previewRoot);previewAnimation=cauldron.animate;}
  else if(index===36){const tower=makePumpkinLaserTower(previewRoot);previewAnimation=t=>{tower.animate(t);};}
  else if(index===35){const grave=makeGravestone(previewRoot);previewAnimation=grave.animate;}
  else if(index===34){const tree=makeSpookyTree(previewRoot);previewAnimation=tree.animate;}
  else if(index===33){const knight=makeSkullSword(previewRoot);previewAnimation=knight.animate;}
  else if(index===32){const skeleton=makeDancingSkeleton(previewRoot);previewAnimation=t=>skeleton.animate(t%6.3);}
  else if(index===31){const ghost=makeGhost(previewRoot);previewAnimation=ghost.animate;}
  else if(index===30){const pumpkin=makePumpkin(previewRoot);previewAnimation=pumpkin.animate;}
  else if(index===29){const gate=makeIronGate(previewRoot);previewAnimation=t=>gate.animate(t%4.5);}
  else if(index===28){const roller=makeRoller(previewRoot);previewAnimation=roller.animate;}
  else if(index===27){const satellite=makeSatelliteDish(previewRoot);previewAnimation=satellite.animate;}
  else if(index===26){const tower=makeSpaceTower(previewRoot);previewAnimation=tower.animate;}
  else if(index===25){const tower=makeMiniCommunicationTower(previewRoot);previewAnimation=tower.animate;}
  else if(index===23||index===24){const gate=makeOverheadGate(previewRoot,index===23?'static':'close');previewAnimation=gate.animate;}
  else if(index===22){const gate=makeOverheadGate(previewRoot);previewAnimation=gate.animate;}
  else if(index===21){const tower=makeCommunicationTower(previewRoot);previewAnimation=tower.animate;}
  else part(previewRoot, new T.ConeGeometry(2, 4, 4), rockMat, 0, 2, 0);
  styleSpacePreview();
  const bounds = new T.Box3().setFromObject(previewRoot);
  for (let i = 0; i <= 40; i++) {
    previewAnimation(i * 0.25);
    bounds.union(new T.Box3().setFromObject(previewRoot));
  }
  previewAnimation(0);
  bounds.getCenter(previewCenter);
  previewTime = 0;
  previewLast = 0;
  modelSize = Math.max(0.5, bounds.getSize(new T.Vector3()).length());
  previewRoot.position.set(0,0,0);
  zoom = 1;panOffset.set(0,0,0);
  document.querySelector('#model-title')!.textContent = modelNames[index];
  document.querySelectorAll('#model-list button').forEach((button, i) => button.classList.toggle('active', i === index));
  } finally {silentPreviewDepth--;}
}
function renderPreview(now: number) {
  const w = previewCanvas.clientWidth, h = previewCanvas.clientHeight;
  if (!w || !h) return;
  previewRenderer.setSize(w, h, false);
  previewCamera.aspect = w / h;
  previewCamera.updateProjectionMatrix();
  if (previewPlaying && previewLast) previewTime += Math.min(0.05, (now - previewLast) / 1000);
  previewLast = now;
  previewAnimation(previewTime);
  if(previewPlaying){previewCue(previewSoundModel,previewSoundTime,previewTime);previewSoundTime=previewTime;}
  const center = previewCenter.clone().add(panOffset);
  const radius = modelSize * 1.8 * zoom / Math.min(1, w/h);
  previewCamera.position.set(center.x + Math.sin(orbit)*radius*Math.cos(elevation), center.y + Math.sin(elevation)*radius, center.z + Math.cos(orbit)*radius*Math.cos(elevation));
  previewCamera.lookAt(center);
  previewRenderer.render(previewScene, previewCamera);
}
function switchPage(page: MenuPage) {
  if(currentPage==='models'&&page!=='models'){stopPreviewSounds();previewPlaying=false;}
  currentPage = page;
  if (page !== 'home') menu.classList.remove('run-summary');
  menu.dataset.current = page;
  previewLast = 0;
  document.querySelectorAll<HTMLElement>('[data-page]').forEach(el => { el.hidden = el.dataset.page !== page; });
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach(el => el.classList.toggle('active', el.dataset.tab === page));
  if (page === 'levels') renderLevels();
  if (page === 'models') {
    applyTheme(libraryTheme);
    showLibrary();
  } else applyTheme(selected===4?10:selected===3?8:selected===2?6:selected===1?5:0);
}
function renderLevels() {
  const list = document.querySelector('#level-list')!;
  list.replaceChildren();
  levels.forEach((level, index) => {
    const card = document.createElement('button');
    card.className = 'level-entry' + (index === selected ? ' active' : '');
    let saved = 0;
    try { saved = Number(localStorage.getItem('rollscape-best-' + index)) || 0; } catch {}
    const color = '#' + level.colors[0].toString(16).padStart(6,'0');
    const sky = '#' + level.sky.toString(16).padStart(6,'0');
    card.innerHTML = '<div class="level-art forest-art" style="--sky:'+sky+';--tile:'+color+'"><i></i><b></b></div><div class="level-info"><strong>'+level.name+'</strong><span class="rating">'+ '★'.repeat(level.stars) + '☆'.repeat(3-level.stars)+'</span><span class="percent">'+saved+'%</span><small>'+String(index+1).padStart(2,'0')+' / '+String(levels.length).padStart(2,'0')+'</small></div>';
    card.onclick = () => { void enterLevel(index); };
    list.append(card);
  });
}
const library=document.querySelector<HTMLElement>('#model-list')!;
const viewer=document.querySelector<HTMLElement>('#model-viewer')!;
const themePanel=document.querySelector<HTMLElement>('#theme-panel')!;
const controls=document.querySelector<HTMLElement>('#viewer-controls')!;
const back=document.querySelector<HTMLButtonElement>('#model-back')!;
const thumbCanvas=document.createElement('canvas');
const thumbRenderer=new T.WebGLRenderer({canvas:thumbCanvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
thumbRenderer.setSize(300,190,false);
const thumbCamera=new T.PerspectiveCamera(42,300/190,.01,1000);
const thumbPose=[.8,.8,.8,0,.4,.4,.4,0,0,0,0,0,1.3,1,1.2,1.4,1.6,1.8,1.8,1.65,1.45,1.25,1.8,0,0,1.2,0,1.2,.65];
let galleryGeneration=0;
let modelCategory='General';
const modelGroups:Record<string,number[]>={General:[3,4,5,6,7,8,9,11,12,22,23,24,28],Forest:[0,1,2,10],Desert:[13,14,15,16,17,18],Seaworld:[],Space:[19,20,21,25,26,27],Halloween:[29,30,31,32,33,34,35,36,37],Christmas:[38]};
const thumbnailCache=new Map<string,string>();
const categoryBar=document.createElement('div');categoryBar.className='model-categories';library.before(categoryBar);
const galleryStatus=document.createElement('div');galleryStatus.className='gallery-status';library.before(galleryStatus);
const search=document.querySelector<HTMLInputElement>('#model-search')!;
for(const category of Object.keys(modelGroups)){
 const button=document.createElement('button');button.textContent=category;button.dataset.category=category;
 button.onclick=()=>{modelCategory=category;search.value='';showLibrary();};categoryBar.append(button);
}
function showLibrary(){
 stopPreviewSounds();viewerOpen=false;previewPlaying=false;viewer.hidden=true;controls.hidden=true;back.hidden=true;library.hidden=false;search.hidden=false;categoryBar.hidden=false;galleryStatus.hidden=false;
 document.querySelector('#model-title')!.textContent='Model Library';
 const generation=++galleryGeneration;
 const q=search.value.trim().toLowerCase();
 const indices=(q?modelNames.map((_,i)=>i):modelGroups[modelCategory]??[]).filter(i=>modelNames[i].toLowerCase().includes(q));
 categoryBar.querySelectorAll('button').forEach(button=>button.classList.toggle('active',button.dataset.category===modelCategory&&!q));
 galleryStatus.textContent=(q?'Search results':modelCategory)+' · '+indices.length+' models';
 library.replaceChildren();
 if(!indices.length){const empty=document.createElement('p');empty.className='gallery-empty';empty.textContent=q?'No matching models.':'New models coming soon.';library.append(empty);return;}
 const pending:{index:number;img:HTMLImageElement;key:string}[]=[];
 for(const index of indices){
 const name=modelNames[index],key=libraryTheme+':'+index;
 const button=document.createElement('button');button.className='model-card';
 const img=document.createElement('img');img.alt=name;img.decoding='async';
 const cached=thumbnailCache.get(key);if(cached)img.src=cached;else pending.push({index,img,key});
 const label=document.createElement('strong');label.textContent=name;button.append(img,label);
 button.onclick=()=>{galleryGeneration++;viewerOpen=true;library.hidden=true;search.hidden=true;categoryBar.hidden=true;galleryStatus.hidden=true;viewer.hidden=false;controls.hidden=false;back.hidden=false;themePanel.hidden=true;loadModel(index);previewPlaying=true;previewLast=0;document.querySelector('#toggle-animation')!.textContent='Pause animation';document.querySelector('#model-title')!.textContent=name;};
 library.append(button);
 }
 function batch(){
 if(generation!==galleryGeneration||viewerOpen||currentPage!=='models'||!pending.length)return;
 const {index,img,key}=pending.shift()!;
 silentPreviewDepth++;
 try{
 loadModel(index);previewAnimation(index===38?1.2:index===37?2:index===36?.45:index===34?.8:index===32?1.2:thumbPose[index]??0);
 const bounds=new T.Box3().setFromObject(previewRoot),center=bounds.getCenter(new T.Vector3());
 const radius=Math.max(.6,bounds.getSize(new T.Vector3()).length())*1.35;
 thumbCamera.position.copy(center).add(new T.Vector3(.65,.48,1).normalize().multiplyScalar(radius));thumbCamera.lookAt(center);
 thumbRenderer.render(previewScene,thumbCamera);const url=thumbCanvas.toDataURL('image/webp',.85);thumbnailCache.set(key,url);img.src=url;
 }finally{silentPreviewDepth--;}
 if(pending.length)requestAnimationFrame(batch);
 }
 if(pending.length)requestAnimationFrame(batch);
}
search.oninput=showLibrary;
back.onclick=showLibrary;
const themeImages:Record<number,string>={0:'forest-background.svg',4:'desert-background.svg',6:'Tsunami.webp',7:'Purpur_Waters_BG.webp',8:'AlienPlanet.webp',9:'Alien_Territory_BG.webp',10:'Skeleton_Night.webp',11:'Hurricane_Night.webp',12:'Evening_Christmas2.webp',13:'Christmas2.webp'};
themeLevels.forEach((theme,index)=>{
  const button=document.createElement('button');button.className='theme-card';
  const swatch=document.createElement('span');swatch.style.background=themeImages[index]?'url("'+new URL(themeImages[index],document.baseURI).href+'") center/cover':'linear-gradient(#'+theme.sky.toString(16).padStart(6,'0')+',#'+theme.colors[0].toString(16).padStart(6,'0')+')';
  const name=document.createElement('strong');name.textContent=theme.name;button.append(swatch,name);
  button.onclick=()=>{libraryTheme=index;applyTheme(index);themePanel.hidden=true;document.querySelector('#theme-open')!.textContent=theme.name;if(!viewerOpen)showLibrary();else {styleSpacePreview();silentPreviewDepth++;try{previewAnimation(previewTime);}finally{silentPreviewDepth--;}}};
  button.dataset.theme=String(index);themePanel.append(button);
});
document.querySelector<HTMLButtonElement>('#theme-open')!.onclick=()=>{themePanel.hidden=!themePanel.hidden;themePanel.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.classList.toggle('active',Number(b.dataset.theme)===libraryTheme));};
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => button.onclick = () => switchPage(button.dataset.tab as MenuPage));
let dragButton=-1;
previewCanvas.oncontextmenu=e=>e.preventDefault();
previewCanvas.onpointerdown=e=>{if(e.button!==0&&e.button!==2)return;dragButton=e.button;previewCanvas.setPointerCapture(e.pointerId);};
previewCanvas.onpointerup=previewCanvas.onpointercancel=()=>{dragButton=-1;};
previewCanvas.onpointermove=e=>{
  if(!previewCanvas.hasPointerCapture(e.pointerId))return;
  if(dragButton===0){orbit-=e.movementX*.009;elevation=T.MathUtils.clamp(elevation+e.movementY*.009,-1.55,1.55);}
  if(dragButton===2){const right=new T.Vector3(1,0,0).applyQuaternion(previewCamera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(previewCamera.quaternion);const scale=modelSize*zoom/Math.max(1,previewCanvas.clientHeight)*2;panOffset.addScaledVector(right,-e.movementX*scale).addScaledVector(up,e.movementY*scale);}
};
previewCanvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.0015),.008,150);};
document.querySelector<HTMLButtonElement>('#reset-view')!.onclick=()=>{orbit=.65;elevation=.35;zoom=1;panOffset.set(0,0,0);};
switchPage('home');

document.querySelector<HTMLButtonElement>('#browse-levels')!.onclick = () => switchPage('levels');
const animationButton = document.querySelector<HTMLButtonElement>('#toggle-animation')!;
animationButton.onclick = () => {
  previewPlaying = !previewPlaying;
  if(!previewPlaying)stopPreviewSounds();
  animationButton.textContent = previewPlaying ? 'Pause animation' : 'Play animation';
};
document.querySelector<HTMLButtonElement>('#restart-animation')!.onclick = () => { stopPreviewSounds();previewTime=0;previewSoundTime=-1;silentPreviewDepth++;try{previewAnimation(0);}finally{silentPreviewDepth--;} };
const grid = new T.GridHelper(12, 24, 0x52768b, 0x344c60);
grid.position.y = -0.25;
previewScene.add(grid);
