import {musicUrl} from './levelMusic';
import {CUSTOM_TEST_KEY,isCustomKey,fetchCustomBuild,validateDocument,themeAt as customThemeAt,stats as customStats,LevelDocument,CustomBuild,TestPayload} from './customLevels';
import {currentReleases,refreshReleases,releaseNow,releaseCover,coverFallback,formatCountdown,stageAt,PublicRelease,canPlayRelease} from './releases';
import {mountSuggestions,mountWeeklyRating,verifyAdmin,mountRankings,recordPerfectRun,perfectCount,openChangelog,trackGameOpen,trackLevelStart,trackLevelEnd,request,releaseRequest,consumeTestScene,activeTestScene,mountHomeAnnouncements,mountPlayerProfiles} from './suggestions';
import {makeFirework,FIREWORK_DURATION} from './effects/firework';
import { makeCrusher } from './models/crusher';
import { makeLightBeam } from './models/lightBeam';
import { makeMiniSpotlight } from './models/miniSpotlight';
import { makeChessPiece } from './models/chessPiece';
import { makeChristmasPopupSanta } from './models/christmasPopupSanta';
import { makeChristmasPopupGate } from './models/christmasPopupGate';
import { makeSnowman } from './models/snowman';
import { makeSantaClaus } from './models/santaClaus';
import { makeChristmasTree } from './models/christmasTree';
import { makeBalloonGift } from './models/balloonGift';
import { makeChristmasPresent } from './models/christmasPresent';
import { makeChristmasBellArchway } from './models/christmasBellArchway';
import { makeSlasher } from './models/slasher';
import { makeSweeper } from './models/sweeper';
import { makeGem } from './models/gem';
import { makeBallPreview } from './models/ball';
import { makeTrackTile } from './models/trackTile';
import { makeMountain } from './models/mountain';
import { makeOverheadGate } from './models/overheadGate';
import { makeStaticGate } from './models/staticGate';
import { makeTrollGate } from './models/trollGate';
import { addClassicCube } from './models/classicCube';
import { makePalm } from './models/palm';
import { makeLaserTower } from './models/laserTower';
import { makeCactus } from './models/cactus';
import { makeScorpion } from './models/scorpion';
import { makeCamel } from './models/camel';
import { makeHammer } from './models/hammer';
import { makeRotatingLaser } from './models/rotatingLaser';
import { makeThemeCannon } from './models/themeCannon';
import { makeStar } from './models/star';
import { makeUfo } from './models/ufo';
import { makeSideUfo } from './models/sideUfo';
import { makeCommunicationTower } from './models/communicationTower';
import { makeMiniCommunicationTower } from './models/miniCommunicationTower';
import { makeSpaceTower } from './models/spaceTower';
import { makeSatelliteDish } from './models/satelliteDish';
import { makeRoller } from './models/roller';
import { makeJumpPad } from './models/jumpPad';
import { makeIronGate } from './models/ironGate';
import { makePumpkin } from './models/pumpkin';
import { makeGhost } from './models/ghost';
import { makeDancingSkeleton } from './models/dancingSkeleton';
import { makeSkullSword } from './models/skullSword';
import { makeSpookyTree } from './models/spookyTree';
import { makeGravestone } from './models/gravestone';
import { makePumpkinLaserTower } from './models/pumpkinLaserTower';
import { makeWitchCauldron } from './models/witchCauldron';
import { makeGingerbreadMan } from './models/gingerbreadMan';
import * as T from 'three';
import './style.css';
import { setTreeTheme } from './models/trees';
import { createMiniTree } from './models/miniTree';
import { createMediumTree } from './models/mediumTree';
import { createLargeTree } from './models/largeTree';
const canvas=document.querySelector<HTMLCanvasElement>('#game')!;
const menu=document.querySelector<HTMLDivElement>('#menu')!;
const message=document.querySelector<HTMLParagraphElement>('#message')!;
const play=document.querySelector<HTMLButtonElement>('#play')!;
const progress=document.querySelector<HTMLSpanElement>('#progress')!;
const record=document.querySelector<HTMLParagraphElement>('#record')!;
const scene=new T.Scene();
 scene.background=new T.Color(0x9bd6e5);
 scene.fog=new T.Fog(0x9bd6e5,25,90);
const camera = new T.PerspectiveCamera(50, 1, 0.1, 150);
let cameraTrack=0;
const BALL_RADIUS = 0.34;
const renderer=new T.WebGLRenderer( {
  canvas,antialias:true,alpha:true
});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
let adaptiveQuality=true;
let renderScale=Math.min(devicePixelRatio,2),frameSamples=0,frameTotal=0,slowWindows=0,fastWindows=0;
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
const weeklyLevelIndex = 0; // Temporary course until the first weekly level is built.
let selected = weeklyLevelIndex;
const themeLevels = [
  { name: 'Forest', length: 699, speed: 6.25, sky: 0x09bde5, colors: [0x559d65, 0x72b87b, 0x386f49], stars: 1 },
  { name: 'Sunset Valley', length: 240, speed: 7, sky: 0xf6b78a, colors: [0xd9a35d, 0xe8b776, 0xd9a35d], stars: 2 },
  { name: 'Neon Circuit', length: 260, speed: 8, sky: 0x15151e, colors: [0x17192b, 0x202136, 0x17192b], stars: 3 },
  { name: 'Untextured', length: 240, speed: 6, sky: 0x09bde5, colors: [0x408ee1,0x519ce9,0x408ee1], stars: 2 }
];
const forestOriginalLength=themeLevels[0].length;
const levels = [{ ...themeLevels[0], length:Math.round(forestOriginalLength*.85) }, {name:'Desert',length:780,speed:6.5,sky:0xe9faff,colors:[0xd0c8a4,0xe6dfc5,0xb6ab89],stars:2},{name:'Seaworld',length:420,speed:6.5,sky:0x29bce9,colors:[0x287bb6,0x53c7e9,0x164c87],stars:2}];
themeLevels.push({ ...levels[1], name:'Desert',sky:0xd98639,colors:[0xc49b36,0xe1b94c,0xa77b25] },{...levels[1],name:'Desert Intro'});
levels.push({name:'Space',length:480,speed:7,sky:0x071d29,colors:[0x102536,0x18394a,0x0a1928],stars:3});
themeLevels.push({...levels[2],name:'Seaworld Blue'},{...levels[2],name:'Seaworld Purple',sky:0xe9a087,colors:[0x985cae,0xd18acb,0x633e8c]});
themeLevels.push({...levels[3],name:'Alien Planet'},{...levels[3],name:'Alien Territory',sky:0x132b40,colors:[0x13273c,0x1b3951,0x101e32]});
levels.push({name:'Halloween',length:480,speed:7,sky:0x536ee2,colors:[0x423b79,0x665ba3,0x29233f],stars:3});
themeLevels.push({...levels[4],name:'Skeleton Night'},{...levels[4],name:'Hurricane Night',sky:0x999999,colors:[0x555555,0x999999,0x292929]});
themeLevels.push({...levels[4],name:'Evening Christmas',sky:0x350d43,colors:[0xe6bf67,0xffe6a1,0x9b6246]},{...levels[4],name:'Christmas Night',sky:0x171b53,colors:[0x9ba9e8,0xe7edff,0x5b62a4]});
themeLevels.push({...levels[4],name:'Chess White',sky:0xf5e4c4,colors:[0xe8d7b3,0xfff4db,0xb98a50]},{...levels[4],name:'Chess Black',sky:0x07191e,colors:[0x18373d,0x34646a,0x98702e]});
const customDocs=new Map<number,{key:string;definition:LevelDocument}>();
let createTest:TestPayload|null=null;
const createTestToken=new URLSearchParams(location.search).get('createTest');
function levelIdentity(index:number){return customDocs.get(index)?.key||levels[index].name;}
function levelStorage(index:number){return customDocs.get(index)?.key||String(index);}
function initialLevelTheme(index:number){return customDocs.get(index)?.definition.theme??(index===4?10:index===3?8:index===2?6:index===1?5:0);}
function registerCustomLevel(build:CustomBuild){const existing=[...customDocs.entries()].find(([,v])=>v.key===build.level_key);const d=validateDocument(build.definition,true);const index=existing?.[0]??levels.length;const level={...themeLevels[d.theme],name:build.name,length:d.length,speed:d.speed,stars:d.stars};if(existing)levels[index]=level;else levels.push(level);customDocs.set(index,{key:build.level_key,definition:d});return index;}
// Capture existing player data before startup creates any new session or settings.
let tutorialGuideEligible=false;
try{
 const existing=Object.keys(localStorage).some(k=>k.startsWith('rollscape-best-')||k.startsWith('rollscape-diamonds-')||k.startsWith('rollscape-update-seen-')||['rollscape-community-session','rollscape-profile','rollscape-sensitivity','rollscape-music','rollscape-adaptive','rollscape-has-visited'].includes(k));
 tutorialGuideEligible=!existing&&!localStorage.getItem('rollscape-tutorial-guide-v1');
 if(existing)localStorage.setItem('rollscape-tutorial-guide-v1','1');
 if(!createTestToken&&!new URLSearchParams(location.search).has('createThumbnails'))localStorage.setItem('rollscape-has-visited','1');
}catch{}
const tutorialIndex=levels.length;
const tutorialCells:LevelDocument['cells']={};
const tutorialLength=224;
for(let row=0;row<=tutorialLength;row++)for(let lane=-2;lane<=2;lane++){
 if((row>=91&&row<=94)||(row>=111&&row<=114))continue;
 if(row>=58&&row<=70&&Math.abs(lane)>1)continue;
 tutorialCells[row+':'+lane]={tile:row===90||row===110?'jump':'solid'};
}
for(const [row,lanes] of [[22,[0]],[32,[-1,0]],[44,[0,1]],[76,[-1,1]],[128,[-2,-1,0]],[140,[0,1,2]],[152,[-1,0]],[188,[0,1]],[200,[-2,-1]],[212,[1,2]]] as [number,number[]][])for(const lane of lanes)tutorialCells[row+':'+lane].object='cube';
tutorialCells['166:0'].object='hammer';
tutorialCells['178:0'].object='roller';
levels.push({...themeLevels[3],name:'Tutorial',length:tutorialLength,speed:4,stars:1});
customDocs.set(tutorialIndex,{key:'Tutorial',definition:{version:1,length:tutorialLength,speed:4,stars:1,theme:3,checkpoints:false,cells:tutorialCells,events:[]}});
const tutorialLessons=[
 {row:0,title:'Welkom bij RollScape!',body:'De bal rolt automatisch vooruit. Jij bepaalt waar hij heen gaat. Gebruik A en D, de linker- en rechterpijl of beweeg je muis. Probeer rustig naar links en rechts te sturen.'},
 {row:12,title:'01 · Blokken ontwijken',body:'Voor je staat een blok in het midden. Stuur naar een vrije tegel voordat je het blok bereikt. Kijk vooruit en stuur niet verder dan de rand.'},
 {row:35,title:'02 · Kies een route',body:'Sommige obstakels blokkeren meerdere banen. Zoek de vrije ruimte en beweeg alvast die kant op. Je hoeft niet precies midden op een tegel te rollen.'},
 {row:49,title:'03 · Een smallere baan',body:'De buitenste tegels verdwijnen zo. Ga naar een van de drie middelste banen. Als je naast de baan rolt, val je naar beneden.'},
 {row:81,title:'04 · Automatisch springen',body:'De gekleurde springtegels zijn jump pads. Rijd eroverheen om automatisch over het gat te springen. Houd je bal tijdens de sprong boven de baan. Je hoeft geen springknop in te drukken.'},
 {row:101,title:'05 · Nog een sprong',body:'Goed bezig! Er komt nog een gat. Blijf op een springtegel en stuur rustig tot je weer op de grond bent.'},
 {row:119,title:'06 · Kijk verder vooruit',body:'De volgende blokken laten afwisselend links en rechts ruimte over. Kies je route vroeg en maak vloeiende bewegingen.'},
 {row:156,title:'07 · Bewegende obstakels',body:'Een hamer beweegt over de baan. Kijk naar de beweging en kies een vrije kant. Blijf niet onder het bewegende deel rollen.'},
 {row:170,title:'08 · Rollende obstakels',body:'Een obstakel beweegt van links naar rechts. Let op waar het heen gaat en stuur naar vrije ruimte. Met Escape kun je het spel pauzeren.'},
 {row:184,title:'09 · De laatste uitdaging',body:'Combineer alles wat je hebt geleerd. Kijk vooruit, ontwijk de blokken en blijf op de baan. In echte levels kun je ook diamanten verzamelen voor een Perfect Run.'}
];
let tutorialLesson=0;
function tutorialHint(){
 if(selected!==tutorialIndex||state!=='playing'||tutorialLesson>=tutorialLessons.length||distance<tutorialLessons[tutorialLesson].row)return false;
 const lesson=tutorialLessons[tutorialLesson++];state='paused';keys.clear();drag=false;target=x;document.body.classList.remove('playing');
 const overlay=document.createElement('div');overlay.id='tutorial-lesson';overlay.innerHTML='<section role="dialog" aria-modal="true"><small></small><h2></h2><p></p><button>Verder spelen →</button></section>';
 overlay.querySelector('small')!.textContent='TUTORIAL · '+tutorialLesson+'/'+tutorialLessons.length;overlay.querySelector('h2')!.textContent=lesson.title;overlay.querySelector('p')!.textContent=lesson.body;
 const next=overlay.querySelector('button')!;next.onclick=()=>{overlay.remove();keys.clear();target=x;state='playing';document.body.classList.add('playing');};document.body.append(overlay);next.focus();return true;
}
const forestBackgroundUrl = new URL('./forest-background.svg', document.baseURI).href;
const course = new T.Group();
const chunks = new Map<number, T.Group>();
const themeCannons: { row: number; theme: number; animate: (time: number) => boolean; fired: boolean; beam: T.Group }[] = [];
scene.add(course);
const tiles=new Set<string>();
type SpecialTile = { root: T.Group; lane: number; row: number; dx: number; dz: number; kind: 'move'|'auto'|'fall'|'instant'; age: number; touched: boolean; link?: number };
const specialTiles: SpecialTile[] = [];
const fallingSurfaces: { material:T.MeshStandardMaterial; instant:boolean }[]=[];
const fragments: T.Mesh[] = [];
let deathTime = 0, deathCamera = 0, deathFall = false;
const soundFiles={laserWoosh:['07_Slasher Woosh.ogg',.30],checkpoint:["Checkpoint.mp3",.20],morse:['Morse Code.ogg',.35],portal:['07_Portal2.ogg',.35],jump:['02_Jump.ogg',.35],crash:['03_Crash.ogg',.40],pickup:['04_Pickup.ogg',.30],fragile:['05_Fragile.ogg',.30],boom:['06_Boom_2.ogg',.30],explosion:['09_Explosion.ogg',.25],movement1:['10_Movement1.ogg',.25],sharp:['10_Sharp.ogg',.25],movement2:['11_Movement2.ogg',.30]} as const;
type SoundName=keyof typeof soundFiles;
const soundPool=new Map<SoundName,HTMLAudioElement[]>();
const soundLast=new Map<SoundName,number>();
let silentPreviewDepth=0;
const modelSpeedKey='rollscape.modelSpeeds.v1';
let modelSpeeds:Record<string,number>={};
try{modelSpeeds=JSON.parse(localStorage.getItem(modelSpeedKey)||'{}')||{};}catch{}
const modelSpeed=(index:number)=>{const v=modelSpeeds[String(index)];return typeof v==='number'&&Number.isFinite(v)?T.MathUtils.clamp(v,.25,3):1;};
let previewSpeed=1, soundRate=1;
function atModelSpeed<TValue>(index:number,fn:()=>TValue):TValue{const old=soundRate;soundRate=modelSpeed(index);try{return fn();}finally{soundRate=old;}}
function timedModel(index:number,fn:(t:number)=>void){return (t:number)=>atModelSpeed(index,()=>fn(t*modelSpeed(index)));}
let wooshLoop:HTMLAudioElement|undefined;
function stopWoosh(){if(wooshLoop){wooshLoop.pause();wooshLoop.currentTime=0;}}
function syncWoosh(index:number,time:number){
 const moving=index===39||index===40;
 if(wooshLoop&&moving)wooshLoop.volume=.30*(1-.18*T.MathUtils.smoothstep(time%.78,.73,.75)*(1-T.MathUtils.smoothstep(time%.78,.75,.78)));
 if(!moving){stopWoosh();return;}
 if(!wooshLoop){wooshLoop=new Audio(new URL('./sounds/07_Slasher Woosh.ogg',document.baseURI).href);wooshLoop.loop=true;wooshLoop.volume=.30;}
 wooshLoop.playbackRate=previewSpeed;
 if(wooshLoop.paused)void wooshLoop.play().catch(()=>{});
}
function stopPreviewSounds(){stopWoosh();for(const pool of soundPool.values())for(const audio of pool){audio.pause();audio.currentTime=0;}}
let deathAmbient=0;
function playSound(name:SoundName){
  if(silentPreviewDepth>0||(!(state==='dying'||state==='ended'&&finishTime===0)&&!menu.hidden&&!((currentPage==='models'||currentPage==='effects')&&viewerOpen&&previewPlaying)))return;
  const now=performance.now();
  if(now-(soundLast.get(name)??-Infinity)<85)return;
  soundLast.set(name,now);
  const [file,volume]=soundFiles[name];
  let pool=soundPool.get(name);
  if(!pool){pool=[];soundPool.set(name,pool);}
  let audio=pool.find(a=>a.paused||a.ended);
  if(!audio){if(pool.length>=4)return;audio=new Audio(new URL('sounds/'+file,document.baseURI).href);pool.push(audio);}
  audio.volume=volume;audio.playbackRate=viewerOpen&&!menu.hidden?previewSpeed:soundRate;audio.currentTime=0;void audio.play().catch(()=>{});
}
const heardCubes=new Set<T.Object3D>();
function activateTile(tile: SpecialTile) {
  if (tile.age >= 0) return;
  tile.age = 0;
  tile.root.userData.activationDistance=distance;
  if(tile.kind==='instant')playSound('fragile');
  if(tile.kind==='move'&&!tile.root.userData.passiveMover)playSound('movement2');
  tiles.delete(tile.lane+':'+tile.row);
  if(tile.kind==='instant') {
    for(const neighbor of specialTiles) {
      if(neighbor.kind==='instant' && neighbor.age<0 && Math.abs(neighbor.lane-tile.lane)+Math.abs(neighbor.row-tile.row)===1) activateTile(neighbor);
    }
  }
  if (tile.kind === 'move' || tile.kind === 'auto') {
    if(tile.link!==undefined)for(const neighbor of specialTiles)if(neighbor!==tile&&neighbor.link===tile.link&&neighbor.age<0)activateTile(neighbor);
    if(selected===4&&tile.kind==='move'){for(const neighbor of specialTiles){if(neighbor.kind==='move'&&neighbor.age<0&&neighbor.row===tile.row&&Math.abs(neighbor.lane-tile.lane)===1)activateTile(neighbor);}}
    const nextLane = tile.lane + tile.dx, nextRow = tile.row + tile.dz;
    const next = specialTiles.find(t => t.kind === 'auto' && t.age < 0 && t.lane === nextLane && t.row === nextRow);
    if (next) activateTile(next);
    // Destination becomes solid only when the platform arrives.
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
  const mark = part(root,new T.ShapeGeometry(arrow),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),0,.03,0);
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
const laserHazards:{root:T.Group;beam:T.Group;kind:'tower'|'pumpkin'|'cannon'}[]=[];
const laserPoint=new T.Vector3(),laserA=new T.Vector3(),laserB=new T.Vector3(),laserDelta=new T.Vector3();
function hitsLaserBeam(beam:T.Object3D,a:T.Vector3,b:T.Vector3,radius:number){
 for(let node:T.Object3D|null=beam;node;node=node.parent)if(!node.visible)return false;
 beam.updateWorldMatrix(true,false);
 laserA.copy(a).applyMatrix4(beam.matrixWorld);laserB.copy(b).applyMatrix4(beam.matrixWorld);
 laserDelta.subVectors(laserB,laserA);
 laserPoint.set(x,y,-distance).sub(laserA);
 const t=T.MathUtils.clamp(laserPoint.dot(laserDelta)/Math.max(.000001,laserDelta.lengthSq()),0,1);
 return laserPoint.addScaledVector(laserDelta,-t).lengthSq()<(BALL_RADIUS+radius)**2;
}
const cannonStart=new T.Vector3(0,0,.15),cannonEnd=new T.Vector3(0,0,5.35);
const towerStart=new T.Vector3(0,.24,.28),towerEnd=new T.Vector3(0,.24,4.08);
const pumpkinStart=new T.Vector3(),pumpkinEnd=new T.Vector3(0,0,6);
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

const ballMaterial = new T.MeshStandardMaterial({color:0xe51624,roughness:.72,metalness:0});
const ballSurface=new T.MeshBasicMaterial({color:0xe51624});
ballSurface.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBallNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBallNormal=normalize(normalMatrix*normal);');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBallNormal;').replace('#include <color_fragment>',`#include <color_fragment>
 vec3 n=normalize(vBallNormal);
 float light=dot(n,normalize(vec3(-.32,.48,.82)));
 float soft=smoothstep(-.85,1.0,light);
 float highlight=pow(max(0.0,dot(n,normalize(vec3(-.27,.42,.86)))),5.0);
 diffuseColor.rgb=diffuseColor.rgb*(.43+.64*soft)+vec3(.20,.15,.11)*highlight;
 `);
};
ballSurface.customProgramCacheKey=()=> 'rollscape-soft-ball-v1';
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

const palms:{row:number;animate:(t:number)=>void}[]=[];





function makeObstacle(lane: number, row: number) {
  const group = new T.Group();
  group.position.set(lane, 0, -row);
  course.add(group);
  if(selected===1&&row>=72&&row%36!==9){const plant=row%18===0?makeCactus(group):row%3===0?makeScorpion(group):makePalm(group);palms.push({row,animate:timedModel(row%18===0?15:row%3===0?16:13,plant.animate)});}
  else if (selected===1 || row % 36 === 9) {
    addClassicCube(group);
  } else {
    const { tree } = row % 27 === 0 ? createLargeTree() : row % 18 === 0 ? createMediumTree() : createMiniTree();
    group.add(tree);
    animateTreeRise(tree,0);
    palms.push({row,animate:timedModel(row%27===0?2:row%18===0?1:0,t=>animateTreeRise(tree,t))});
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
  return Math.sin(time * Math.PI * 2 / 2.4 + phase) * .58;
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



// Stylized theme-transition prop, independent of the rotating obstacle.



themes.push({...themes[3],tree:['#33263d','#40316a','#62508e','#9680c4'],ball:0xff982e,base:0x55417e,housing:0x29213d,rock:0x4c3a72,body:0x34284c,top:0x8173bc,accent:0xbba4ff,wood:0x49364f,green:0x66518e,gem:0xff9a27,jump:0xc2aaff},{...themes[3],tree:['#333333','#555555','#888888','#bbbbbb'],ball:0xff982e,base:0x777777,housing:0x292929,rock:0x555555,body:0x333333,top:0xaaaaaa,accent:0xeeeeee,wood:0x444444,green:0x777777,gem:0xff9a27,jump:0xdddddd});
themes.push({...themes[3],ball:0xffb7e5,base:0xa96b42,housing:0x9e593b,body:0xc99150,top:0xffe6a1,accent:0xffd77b,gem:0xffa4e8,jump:0xffe08a},{...themes[3],ball:0xffa43c,base:0x5965ad,housing:0x414c91,body:0x8594cf,top:0xe7edff,accent:0x9fe5ff,gem:0xffd76b,jump:0xc1e8ff});
themes.push({...themes[3],ball:0xd9a34b,base:0xc39a65,housing:0xb38a52,body:0xd7bd94,top:0xfff3d9,accent:0xe9ad48,gem:0xffd77b,jump:0xffe6a1},{...themes[3],ball:0x58e6dc,base:0x23474d,housing:0x13292e,body:0x18383e,top:0x467c82,accent:0xe5b34d,gem:0x8ffaff,jump:0x72e9ff});
// Complete vegetation palettes for themes that previously inherited Untextured.
const vegetationPalettes:Record<number,string[]> = {
 6:['#18447e','#155b92','#258ec4','#70d9f3'],
 7:['#61356f','#743c8a','#ad66bc','#e5a1d9'],
 12:['#865036','#885b32','#c99150','#ffe6a1'],
 13:['#414c91','#5965ad','#8594cf','#e7edff'],
 14:['#9c7951','#bba17b','#dfc8a0','#fff4de'],
 15:['#17191e','#252831','#444b58','#777f8d']
};
for(const [key,colors] of Object.entries(vegetationPalettes)){
 const theme=themes[Number(key)];
 theme.tree=colors;
 theme.wood=parseInt(colors[0].slice(1),16);
 theme.green=parseInt(colors[2].slice(1),16);
}
const themeBackgroundCache=new Map<number,string>();
function themeBackground(index:number):string{
  const cached=themeBackgroundCache.get(index);if(cached!==undefined)return cached;
  const value=index>=14?'url("'+new URL(index===14?'./chesswhite.jpeg':'./chessblack.jpeg',document.baseURI).href+'") center / cover no-repeat':index>=12?'url("'+new URL(index===12?'./Evening_Christmas2.webp':'./Christmas2.webp',document.baseURI).href+'") center / cover no-repeat':index>=10?'url("'+new URL(index===10?'./Skeleton_Night.webp':'./Hurricane_Night.webp',document.baseURI).href+'") center / cover no-repeat, linear-gradient(#111111,'+(index===10?'#536ee2':'#999999')+')':(index>=8&&index<=9)?'url("'+new URL(index===8?'./AlienPlanet.webp':'./Alien_Territory_BG.webp',document.baseURI).href+'") center / cover no-repeat, linear-gradient(#071522,#00a8ad)':index===6||index===7?'url("'+new URL(index===6?'./Tsunami.webp':'./Purpur_Waters_BG.webp',document.baseURI).href+'") center / cover no-repeat':index === 0 ? `url("${forestBackgroundUrl}") center / cover no-repeat` : index===1?`url("${new URL('./20190703_213014_0000.webp',document.baseURI).href}") center / cover no-repeat, linear-gradient(#e87550,#fff0b8)`:index===2?`url("${new URL('./Dark_Universe_And_Nighttime_Tech.webp',document.baseURI).href}") center / cover no-repeat, linear-gradient(#101014,#20202b)`:index===5?'linear-gradient(#a0e8f7, #ffffff 65%)':index===4?'url("'+new URL('./desert-background.svg',document.baseURI).href+'") center / cover no-repeat':'none';
  themeBackgroundCache.set(index,value);return value;
}
const themeTint=new T.Color();
const themeWhite=new T.Color(0xffffff);
let debugThemeOverride:number|null=null;
const chessThemeUpdates:((index:number)=>void)[]=[];
function themedChess(parent:T.Group,make:(parent:T.Group,index:number)=>{root:T.Group;animate:(t:number)=>unknown}){
 const initial=activeTheme;
 const model=make(parent,initial);
 const variants=new Map<number,number[]>();
 const materials=(root:T.Group)=>{const out:T.MeshStandardMaterial[]=[];root.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshStandardMaterial&&!out.includes(o.material))out.push(o.material);});return out;};
 const live=materials(model.root);
 variants.set(initial,live.map(m=>m.color.getHex()));
 const update=(index:number)=>{
  let colors=variants.get(index);
  if(!colors){const temp=new T.Group();const variant=make(temp,index);const mats=materials(variant.root);colors=mats.map(m=>m.color.getHex());variants.set(index,colors);variant.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});for(const m of mats)m.dispose();}
  live.forEach((m,i)=>{if(colors![i]!==undefined)m.color.setHex(colors![i]);});
 };
 chessThemeUpdates.push(update);
 return model;
}
function applyTheme(index: number) {
  if(debugThemeOverride!==null&&(state==='playing'||state==='paused'||state==='ready'))index=debugThemeOverride;
  canvas.style.transition='none';
  activeTheme = index;
  for(const update of chessThemeUpdates)update(index);
  const theme = themes[index];
  const level = themeLevels[index];
  setTreeTheme(theme.tree);
  ballMaterial.color.setHex(theme.ball);ballSurface.color.setHex(theme.ball);
  dark.color.setHex(theme.body);
  cubeTop.color.setHex(theme.top);
  pink.color.setHex(theme.accent);
  pink.emissive.setHex(theme.accent);
  gemMaterial.color.setHex(theme.gem);
  pulseMaterial.color.setHex(theme.jump);
  pulseMaterial.emissive.setHex(theme.jump);
  scene.background = [0,1,2,4,5,6,7,8,9,10,11,14,15].includes(index) ? null : new T.Color(level.sky);
  renderer.setClearColor(level.sky, [0,1,2,4,5,6,7,8,9,10,11,14,15].includes(index) ? 0 : 1);
  const background=themeBackground(index);
  if(canvas.style.background!==background)canvas.style.background=background;
  document.documentElement.dataset.gameTheme = ['forest', 'sunset', 'neon', 'untextured','desert','desert-intro','seaworld-blue','seaworld-purple','alien-planet','alien-territory','skeleton-night','hurricane-night','evening-christmas','christmas-night','chess-white','chess-black'][index];
  if(scene.fog instanceof T.Fog){scene.fog.color.setHex(level.sky);scene.fog.near=selected===0?18:25;scene.fog.far=selected===0?32:90;}else scene.fog=new T.Fog(level.sky,selected===0?18:25,selected===0?32:90);
  mats.forEach((mat,i) => mat.color.setHex(level.colors[i]));
  for(const entry of fallingSurfaces) entry.material.color.setHex(level.colors[0]).lerp(themeTint.setHex(index===11?(entry.instant?0xaaaaaa:0x333333):(entry.instant?0x447caa:0x302438)),entry.instant?.35:.72);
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
  laserCore.color.setHex(theme.accent).lerp(themeWhite, 0.75);
}
const weeklyBackgrounds=[0,1,2].flatMap(index=>Array.from(themeBackground(index).matchAll(/url\("([^"]+)"\)/g),match=>{const image=new Image();image.src=match[1];return image;}));
const weeklyBackgroundReady=Promise.allSettled(weeklyBackgrounds.map(image=>image.decode()));
const forestTrack=new URL('music/03. Forest.mp3',document.baseURI).href;
const forestMusic=new Audio(forestTrack);
function hasCustomMusic(){return !!musicUrl(customDocs.get(selected)?.definition.music,document.baseURI);}
function playCustomMusic(seek=false){if(!hasCustomMusic())return;if(seek){const time=distance/levels[selected].speed;try{forestMusic.currentTime=time;}catch{forestMusic.addEventListener('loadedmetadata',()=>{if(hasCustomMusic()&&state==='playing')forestMusic.currentTime=Math.min(time,forestMusic.duration||time);},{once:true});}}void forestMusic.play().catch(()=>{forestAudioFailed=true;});}
forestMusic.preload='auto';forestMusic.volume=.65;
// At 6.25 tiles/second, every 0.48 s musical beat is exactly three tiles.
const forestBeatSeconds = .48;
const forestTilesPerBeat = 3;
const forestChanges=[{progress:.15,theme:1},{progress:.43,theme:2},{progress:.57,theme:0},{progress:.71,theme:2}].map(c=>({...c,time:c.progress*forestOriginalLength/levels[0].speed}));
const forestThemeAt=(row:number)=>forestChanges.reduce((v,c)=>row>=c.progress*forestOriginalLength?c.theme:v,0);
let forestAudioFailed = false;
let lastForestPhrase = -1;
let forestAccent = 0;
const forestJumps=[48,108,174,234,300,366,426,492,558,624].filter(row=>row<levels[0].length-24&&!forestChanges.some(c=>Math.abs(row-c.time*levels[0].speed)<16));
function forestRoute(row:number){
 const centers=[0,-1,-2,-1,0,1,2,1,0,1,0,-1,-2,-1,0,1,2,1,0,-1,0,1,0,-1,0,1,0,-1,0];
 const n=Math.floor(Math.max(0,row-12)/24),p=Math.max(0,row-12)%24;
 const center=centers[n%centers.length],next=centers[(n+1)%centers.length];
 const lanes=[-2,-1,0,1,2];
 if(row<12||row>length-18||forestChanges.some(c=>Math.abs(row-c.time*levels[0].speed)<13))return lanes;
 if(row>=Math.floor(length*.85))return lanes.filter(l=>Math.abs(l)<=1);
 if(forestJumps.some(j=>row>=j-7&&row<=j+9))return row===forestJumps.find(j=>j===row)?[0]:lanes.filter(l=>Math.abs(l)<=1);
 if(p>=18)return lanes.filter(l=>Math.abs(l-center)<=1||Math.abs(l-next)<=1);
 if(p<5)return lanes.filter(l=>Math.abs(l-center)<=1||Math.abs(l-centers[(n+centers.length-1)%centers.length])<=1);
 // Each 8-beat phrase (24 tiles) has its own character: broad, narrow,
 // then a brief single-file section. Widen transitions before steering.
 const phraseShape=n%8;
 const width=phraseShape===0||phraseShape===5?2:phraseShape===3?0:1;
 const narrowBeat=width===0 && p>=7 && p<=14;
 const activeWidth=narrowBeat?0:Math.max(1,width);
 return lanes.filter(l=>Math.abs(l-center)<=activeWidth);
}
function makeLevelPortal(parent:T.Object3D,kind:'start'|'finish',themeIndex:number){
 const theme=themes[themeIndex]??themes[0],root=new T.Group();parent.add(root);
 const shell=new T.MeshStandardMaterial({color:theme.top,roughness:.48,metalness:.18});
 const edge=new T.MeshStandardMaterial({color:theme.base,roughness:.42});
 const darkRim=new T.MeshStandardMaterial({color:theme.housing,roughness:.7});
 const energy=new T.Group();root.add(energy);
 const upright=kind==='finish',radius=upright?1.12:.66;
 const assembly=new T.Group();root.add(assembly);
 assembly.position.set(0,upright?1.15:.20,upright?-3:0);
 if(!upright)assembly.rotation.x=-Math.PI/2;
 assembly.add(energy);
 const ring=(r:number,t:number,z:number,mat:T.Material)=>part(assembly,new T.TorusGeometry(r,t,12,64),mat,0,0,z);
 ring(radius,.16,0,edge);ring(radius+.06,.095,.10,shell);ring(radius-.12,.045,.15,shell);ring(radius-.20,.045,.12,darkRim);ring(radius+.08,.065,-.14,darkRim);
 for(let i=0;i<12;i++){const angle=i*Math.PI/6;const detail=part(assembly,new T.BoxGeometry(.12,.07,.07),shell,Math.cos(angle)*radius,Math.sin(angle)*radius,.20);detail.rotation.z=angle;}
 const coreRadius=radius-.23;
 const disk=part(energy,new T.CircleGeometry(coreRadius,64),new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(theme.accent)},time:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv; uniform vec3 tint; uniform float time; void main(){vec2 p=vUv-.5;float r=length(p)*2.0;float a=atan(p.y,p.x);float spiral=.5+.5*sin(a*5.0-r*15.0-time*2.0);float core=exp(-r*r*14.0);vec3 c=mix(tint,vec3(1.0),core*.95+spiral*.12);gl_FragColor=vec4(c,1.0);}',side:T.DoubleSide}),0,0,.03);
 const arcs=new T.Group();energy.add(arcs);
 for(let i=0;i<3;i++){const arc=part(arcs,new T.TorusGeometry(coreRadius*(.55+i*.17),.012,8,48,Math.PI*.85),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35}),0,0,.05);arc.rotation.z=i*2.1;}
 const hologram=new T.Group();root.add(hologram);
 const holoMat=new T.MeshBasicMaterial({color:theme.accent,transparent:true,opacity:.65,depthWrite:false});
 if(upright){
 for(const side of [-1,1]){
 const support=part(root,new T.BoxGeometry(.52,1.75,.65),shell,side*1.25,.84,-3);support.rotation.z=side*.37;
 part(root,new T.BoxGeometry(.85,.18,1.55),edge,side*1.48,.09,-2.55);
 part(root,new T.BoxGeometry(.65,.09,1.25),shell,side*1.48,.22,-2.55);
 }
 for(let i=0;i<10;i++)for(let j=0;j<2;j++){const cell=part(hologram,new T.BoxGeometry(.47,.23,.10),holoMat,-2.25+i*.5,.16+j*.25,0);cell.userData.holoPhase=(i+j)%2;}
 }else{
 part(root,new T.CylinderGeometry(.79,.86,.16,64),darkRim,0,.08,0);
 }
 root.userData.portalAnimate=(t:number,dissolve=0)=>{
 arcs.rotation.z=t*1.4;
 (disk.material as T.ShaderMaterial).uniforms.time.value=t;
 const p=T.MathUtils.clamp(dissolve,0,1);
 hologram.visible=p<1;holoMat.opacity=.65*(1-p);
 for(const cell of hologram.children){cell.position.y=.16+Math.floor(hologram.children.indexOf(cell)%2)*.25+p*(1.4+Math.abs(cell.position.x)*.35);cell.scale.setScalar(1-p*.65);cell.visible=(Math.floor(t*4)+cell.userData.holoPhase)%2===0||p>0;}
 };
 return root;
}
// Hand-authored levels use the same meshes, animation callbacks and collisions as regular levels.
function groupCourseChunks(){
 for(const child of [...course.children]){
  const index=Math.floor(-child.position.z/8);let chunk=chunks.get(index);
  if(!chunk){chunk=new T.Group();chunks.set(index,chunk);course.add(chunk);}chunk.add(child);
 }
}
function buildCustomCourse(d:LevelDocument){
 const solid=(lane:number,row:number)=>{tiles.add(lane+':'+row);mesh(box,trim,lane,-.12,-row);mesh(new T.BoxGeometry(.94,.035,.94),mats[0],lane,.006,-row);};
 for(let row=-8;row<0;row++)for(let lane=-2;lane<=2;lane++)solid(lane,row);
 for(let row=d.length+1;row<=d.length+5;row++)for(let lane=-2;lane<=2;lane++)solid(lane,row);
 const makers:Record<string,(parent:T.Group)=>{root:T.Group;animate:(t:number)=>unknown}>={
  ufo:makeUfo,sideUfo:makeSideUfo,sideUfoRight:p=>makeSideUfo(p,true),communicationTower:makeCommunicationTower,miniCommunicationTower:makeMiniCommunicationTower,spaceTower:makeSpaceTower,satelliteDish:makeSatelliteDish,
  palm:makePalm,cactus:makeCactus,scorpion:makeScorpion,camel:p=>makeCamel(p,1),pumpkin:makePumpkin,ghost:makeGhost,dancingSkeleton:makeDancingSkeleton,skullSword:makeSkullSword,spookyTree:makeSpookyTree,gravestone:makeGravestone,witchCauldron:makeWitchCauldron,ironGate:makeIronGate,
  laserTower:makeLaserTower,themeCannon:makeThemeCannon,crusher:p=>makeCrusher(p,'drop'),roller:makeRoller,star:makeStar,sweeper:makeSweeper,overheadGate:makeOverheadGate,staticGate:makeStaticGate,trollGate:makeTrollGate,miniSpotlight:makeMiniSpotlight,lightBeam:makeLightBeam,pumpkinLaserTower:makePumpkinLaserTower,
  snowman:makeSnowman,santaClaus:makeSantaClaus,christmasTree:makeChristmasTree,balloonGift:makeBalloonGift,christmasPresent:makeChristmasPresent,christmasBellArchway:makeChristmasBellArchway,christmasPopupGate:makeChristmasPopupGate,christmasPopupSanta:makeChristmasPopupSanta,gingerbreadMan:makeGingerbreadMan,chessRoyalArch:p=>themedChess(p,(parent,index)=>makeChessArch(parent,chessArchitecturePalette(index))),chessRoyalGuard:p=>themedChess(p,(parent,index)=>makeChessGuard(parent,false,chessArchitecturePalette(index))),chessPawnGuard:p=>themedChess(p,(parent,index)=>makeChessGuard(parent,true,chessArchitecturePalette(index))),chessPillar:p=>themedChess(p,(parent,index)=>makeChessPillar(parent,chessArchitecturePalette(index))),chessPawn:p=>themedChess(p,(parent,index)=>makeChessPiece(parent,0,index===15,chessPalette(index))),chessRook:p=>themedChess(p,(parent,index)=>makeChessPiece(parent,1,index===15,chessPalette(index))),chessKnight:p=>themedChess(p,(parent,index)=>makeChessPiece(parent,2,index===15,chessPalette(index))),chessBishop:p=>themedChess(p,(parent,index)=>makeChessPiece(parent,3,index===15,chessPalette(index))),chessQueen:p=>themedChess(p,(parent,index)=>makeChessPiece(parent,4,index===15,chessPalette(index))),chessKing:p=>themedChess(p,(parent,index)=>makeChessPiece(parent,5,index===15,chessPalette(index)))
 };
 for(const [key,c] of Object.entries(d.cells)){
  const [row,lane]=key.split(':').map(Number);
  if(c.tile==='solid'||c.tile==='jump'){
   solid(lane,row);if(c.tile==='jump'){jumps.add(lane+':'+row);const pad=makeJumpPad(course);pad.root.position.set(lane,0,-row);jumpPads.push({...pad,hit:-Infinity});}
  }else if(c.tile){const dx=c.direction==='left'?-1:c.direction==='right'?1:0;makeSpecialTile(lane,row,c.tile,dx,dx===0?1:0);}
  if(!c.object)continue;
  if(c.object==='gem'){gems.push(mesh(new T.OctahedronGeometry(.23),gemMaterial,lane,.55,-row));continue;}
  if(c.object==='hammer'){makeHammer(lane,row);continue;}
  if(c.object==='rotatingLaser'){makeRotatingLaser(lane,row);continue;}
  const group=new T.Group();group.position.set(c.object==='roller'?0:lane,0,-row);group.rotation.y=c.object==='roller'?0:(c.rotation||0)*Math.PI/2;course.add(group);
  if(c.object==='cube')addClassicCube(group);
  else if(c.object==='miniTree'||c.object==='mediumTree'||c.object==='largeTree'){const tree=(c.object==='miniTree'?createMiniTree():c.object==='mediumTree'?createMediumTree():createLargeTree()).tree;group.add(tree);}
  else if(c.object==='mountain')makeMountain(group);
  else {const maker=makers[c.object];if(maker){const model=maker(group);const index=({palm:13,cactus:15,scorpion:16,camel:18,themeCannon:11,laserTower:14,crusher:52} as Record<string,number>)[c.object];let previous=-1,wasFiring=false;palms.push({row,animate:t=>{if(Math.abs(row-distance)>=110)return;const time=t*(index===undefined?1:modelSpeed(index));const firing=index===undefined?model.animate(time):atModelSpeed(index,()=>model.animate(time));if(index!==undefined){if(state==='playing'&&Math.abs(row-distance)<18&&time>previous&&time-previous<.5)atModelSpeed(index,()=>{previewCue(index,previous,time);if((index===11||index===14)&&firing&&!wasFiring)playSound('explosion');});previous=time;wasFiring=!!firing;}}});}}
  if(!c.decor){group.userData.customObject=true;obstacles.push({mesh:group,lane,row,moving:false});}
 }
 makeLevelPortal(course,'start',d.theme).position.z=0;
 makeLevelPortal(course,'finish',customThemeAt(d,d.length)).position.z=-d.length;
 groupCourseChunks();
}
function customObstacleHit(root:T.Object3D){let hit=false;root.updateWorldMatrix(true,true);const ballPoint=new T.Vector3(x,y,-distance),bounds=new T.Box3();root.traverseVisible(o=>{if(hit||!(o instanceof T.Mesh))return;const m=o.material;if(!Array.isArray(m)&&m.transparent&&m.opacity<.2)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox){bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);if(bounds.distanceToPoint(ballPoint)<BALL_RADIUS*.8)hit=true;}});return hit;}
function buildCourse() {
  chessThemeUpdates.length=0;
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
  laserHazards.length=0;
  const level = levels[selected];
  applyTheme(initialLevelTheme(selected));
  length = level.length;
  const custom=customDocs.get(selected);if(custom){buildCustomCourse(custom.definition);return;}
  const occupied = new Set<string>();
  const moverPlan=new Map<string,{kind:'move'|'auto';dx:number;dz:number;link?:number;tree?:boolean}>();
  const moverGaps=new Set<string>();
  const moverClearRows=new Set<number>();
  const moverClearCells=new Set<string>();
  if(selected===0){
    let sectionIndex=0;
    for(let r=22;r<length-28;r+=12){
      if(forestJumps.some(j=>Math.abs(j-r)<9)||forestChanges.some(c=>Math.abs(r-c.time*levels[0].speed)<13))continue;
      const common=forestRoute(r).filter(l=>[r-3,r-2,r-1,r+1,r+2,r+3,r+4,r+5].every(n=>forestRoute(n).includes(l)));
      if(common.length<2)continue;
      if([...moverClearRows].some(n=>Math.abs(n-r)<4))continue;
      for(let n=r-4;n<=r+7;n++)moverClearRows.add(n);
      const variant=sectionIndex++%4;
      const lane=common[0];
      const add=(l:number,n:number,kind:'move'|'auto',dx:number,dz:number,link?:number,tree?:boolean)=>{
        moverPlan.set(l+':'+n,{kind,dx,dz,link,tree});
        moverGaps.add((l+dx)+':'+(n+dz));
        for(let z=n-3;z<=n+dz+4;z++)for(let x=Math.min(l,l+dx);x<=Math.max(l,l+dx);x++)moverClearCells.add(x+':'+z);
      };
      if(variant===0)add(lane,r,'move',0,1);
      if(variant===1){add(lane,r,'move',0,1,r);add(common[1],r,'move',0,1,r);if(common.length>=3)add(common[2],r,'move',0,1,r);}
      if(variant===2){add(lane,r,'move',0,1);add(lane,r+1,'auto',0,1);add(lane,r+2,'auto',0,1);}
      if(variant===3){
        const edge=common[common.length-1],dest=edge+1;
        if(dest<=2&&forestRoute(r+2).includes(dest)&&edge!==lane&&dest!==lane){
          add(lane,r,'move',0,1,r);add(edge,r+2,'auto',1,0,r,true);
        }else if(common.length>=3&&common[2]===common[1]+1){
          add(lane,r,'move',0,1,r);add(common[2],r+2,'auto',-1,0,r,true);
        }else add(lane,r,'move',0,1);
      }
    }
  }
  const free = (lane: number, row: number) => !(selected===0&&Math.abs(row-length*.73)<5&&lane===forestRoute(row)[Math.floor(forestRoute(row).length/2)]) && tiles.has(lane + ':' + row) && !occupied.has(lane + ':' + row) && !moverClearCells.has(lane+':'+row);
  const reserve = (lane: number, row: number) => occupied.add(lane + ':' + row);
  for(let row=-8;row<=length+5;row++) {
  for(let lane=-2;lane<=2;lane++) {
    const jumpStarts=selected===4?[32,40,48,88,96,144,168,176,208,272,280,288,336,344,392,400,440,448]:selected===3?[40,104,168,232,296,360,424]:selected===2?[32,88,144,200,256,312,376]:selected===1?[24,112,208,304,400,496,592,688,744]:forestJumps;
    if(jumpStarts.some(start=>row>start&&row<=start+4)) continue;
    const jumpApproach=jumpStarts.some(start=>row>=start-2&&row<=start+6);
    const section = Math.floor(Math.max(0,row-12)/(selected===1?24:16))%4;
    const center = jumpApproach?0:section===1?-1:section===3?1:0;
    const width = (selected===4&&[120,121,122,123,124,125,312,313,314,315,316,317].includes(row))||row<12||row>length-8||(selected===1?row%24<8:row%16<4)?2:1;
    if(selected===0&&!forestRoute(row).includes(lane))continue;
    if(selected!==0&&Math.abs(lane-center)>width && !(selected===1&&Math.abs(row-72)<=1) && !(selected===4&&[120,236,240,376,380].includes(row))) continue;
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
    if(selected===1&&(selected===1?[150,270,366,462,558,654]:[30,90,150]).includes(row)&&lane===0) {
      makeSpecialTile(lane,row,'move',0,1); reserve(lane,row); continue;
    }
    if(selected===1&&(selected===1?[151,271,367,463,559,655]:[31,91,151]).includes(row)&&lane===0) continue;
    if(selected===1&&(selected===1?[96,180,252,348,444,540,636,732]:[48,112,176]).includes(row)) {
      makeSpecialTile(lane,row,'fall'); reserve(lane,row); continue;
    }
    if(selected===1&&(selected===1?[165,237,333,429,525,621,717]:[65,129,193]).some(start=>row>=start&&row<=start+2)&&lane!==0&&lane!==center) {
      makeSpecialTile(lane,row,'instant'); reserve(lane,row); continue;
    }
    if(selected===0&&!moverClearRows.has(row)&&!moverPlan.has(lane+':'+row)&&!moverGaps.has(lane+':'+row)&&!jumpApproach&&row%48===30&&forestRoute(row).length>=3&&lane===forestRoute(row)[0]){makeSpecialTile(lane,row,'fall');reserve(lane,row);continue;}
    const plannedMover=moverPlan.get(lane+':'+row);
    if(plannedMover){
      makeSpecialTile(lane,row,plannedMover.kind,plannedMover.dx,plannedMover.dz);
      const tile=specialTiles[specialTiles.length-1];tile.link=plannedMover.link;
      if(plannedMover.kind==='move'&&plannedMover.link!==undefined&&!plannedMover.tree&&specialTiles.some(t=>t!==tile&&t.link===tile.link&&t.kind==='move')){tile.root.userData.passiveMover=true;tile.root.children[tile.root.children.length-1].visible=false;}
      if(plannedMover.tree){
        tile.root.userData.moverCargo=true;
        const tree=(row%3===0?createLargeTree():row%3===1?createMediumTree():createMiniTree()).tree;tree.scale.multiplyScalar(.75);tree.position.set(0,.03,0);tile.root.add(tree);
      }
      reserve(lane,row);reserve(lane+plannedMover.dx,row+plannedMover.dz);continue;
    }
    if(moverGaps.has(lane+':'+row))continue;
    tiles.add(lane+':'+row);
    mesh(box, trim, lane, -0.12, -row);
    mesh(new T.BoxGeometry(0.94, 0.035, 0.94), mats[0], lane, 0.006, -row);
    // Musical obstacles: every third beat, plus alternating off-beat
    // counter-rhythms only on wide stretches. Never block a jump approach.
    const forestLanes=selected===0?forestRoute(row):[];
    const primaryForestObstacle=row%9===0 && forestLanes.length>=3;
    const forestCounterBeat=row%12===6 && forestLanes.length>=4;
    const forestObstacleLane=primaryForestObstacle
      ?forestLanes[Math.floor(row/9)%2?0:forestLanes.length-1]
      :forestCounterBeat?forestLanes[Math.floor(row/12)%2?forestLanes.length-1:0]:null;
    if(selected===0&&row>15&&row<length-24&&!jumpApproach&&!moverClearCells.has(lane+':'+row)&&!(Math.abs(row-length*.73)<5&&lane===forestRoute(row)[Math.floor(forestRoute(row).length/2)])&&forestObstacleLane===lane&&!forestChanges.some(c=>Math.abs(row-c.time*levels[0].speed)<13)) {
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
    const roller=makeRoller(course);roller.root.position.z=-row;roller.root.userData.roller=timedModel(28,roller.animate);
    obstacles.push({mesh:roller.root,lane:0,row,moving:false});
    for(let l=-2;l<=2;l++)reserve(l,row);
  }
  for(let row=20;row<length-12;row+=24){
    const lane=[-1,1,0].find(l=>footprint.every(([dx,dz])=>free(l+dx,row+dz))&&[-2,-1,0,1,2].some(side=>Math.abs(side-l)>1&&[-2,-1,0,1,2].every(dz=>free(side,row+dz))));
    if(lane===undefined)continue;
    const tower=makeCommunicationTower(course);tower.root.position.set(lane,0,-row);
    palms.push({row,animate:timedModel(21,t=>tower.animate(Math.min(t,3.2)))});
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
      palms.push({row,animate:timedModel(13+kind+(kind===0?0:1),plant.animate)});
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
  palms.push({row,animate:timedModel(direction<0?17:18,camel.animate)});
  for(const l of [lane,lane+1]){
    const hit=new T.Group();hit.position.set(l,0,-row);course.add(hit);
    obstacles.push({mesh:hit,lane:l,row,moving:false});
  }
}
if(selected===0)for(let row=21;row<length-12;row+=24){const lanes=forestRoute(row);if(lanes.length<3||forestJumps.some(j=>Math.abs(j-row)<10))continue;const lane=lanes[Math.floor(row/24)%2?0:lanes.length-1];if(!free(lane,row))continue;if(Math.floor(row/24)%2)makeHammer(lane,row);else makeRotatingLaser(lane,row);reserve(lane,row);}
if(selected===1) for (let row = 20; row < length - 8; row += 32) {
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
    palms.push({row,animate:timedModel([30,31,32,33,34,35,37][Math.floor(row/7)%makers.length],model.animate)});
    reserve(lane,row);
    obstacles.push({mesh:model.root,lane,row,moving:false});
  }
}
  if(selected===4){
    for(const row of [120,240,380]){
      const gate=makeIronGate(course);gate.root.position.set(0,.024,-row);
      gate.root.scale.x=2/1.65;
      palms.push({row,animate:timedModel(29,t=>gate.animate(Math.max(0,t-.35)))});
    }
    for(const row of [240,380]){
      for(const side of [-1,1]){
        const tower=makePumpkinLaserTower(course);tower.root.position.set(side*2,.024,-row+4);
        tower.root.rotation.y=0;
        laserHazards.push({root:tower.root,beam:tower.beam,kind:'pumpkin'});
        palms.push({row,animate:timedModel(36,t=>{tower.animate(Math.min(Math.max(0,t+.2),3.3));})});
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

  if(selected===1) for (const [row, theme, side] of (selected===1?[[72,4,-1],[72,4,1]]:[[72,1,-1],[144,2,-1],[204,0,-1]])) {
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
    if(selected===1)laserHazards.push({root:cannon.root,beam:cannon.beam,kind:'tower'});
    themeCannons.push({ row, theme, animate: cannon.animate, fired: false, beam: cannon.beam });
  }
  // Reserve the entire footprint, including clearance around animated models.
  const weeklyFootprint=(lane:number,row:number,radius:number,depth:number)=>{
    const cells:{lane:number;row:number}[]=[];
    for(let dz=-depth;dz<=depth;dz++)for(let dx=-radius;dx<=radius;dx++)cells.push({lane:lane+dx,row:row+dz});
    return cells.every(c=>free(c.lane,c.row))&&
      [...new Set(cells.map(c=>c.row))].every(r=>forestRoute(r).some(l=>free(l,r)&&Math.abs(l-lane)>radius))
      ?cells:null;
  };
  const reserveFootprint=(cells:{lane:number;row:number}[])=>cells.forEach(c=>reserve(c.lane,c.row));
  // Fixed, grounded theme cannons: their firing frame matches the musical cue.
  if(selected===0)for(const [cueIndex,change] of forestChanges.entries()){
    const cue=change.time*levels[0].speed;
    const candidates=Array.from({length:5},(_,i)=>Math.round(cue)+3+i);
    const placement=candidates.flatMap(row=>forestRoute(row).filter(l=>l!==0).map(lane=>({row,lane}))).find(({row,lane})=>weeklyFootprint(lane,row,0,1)&&Array.from({length:7},(_,i)=>row-i).every(r=>free(lane,r)));
    if(!placement)continue;
    const {row,lane}=placement;
    const model=cueIndex===1?makeLaserTower(course):cueIndex===2?makeCrusher(course,'drop'):makeThemeCannon(course);
    model.root.position.set(lane,0,-row);
    model.root.rotation.y=0;
    if('beam' in model)laserHazards.push({root:model.root,beam:model.beam as T.Group,kind:cueIndex===1?'tower':'cannon'});
    reserveFootprint(weeklyFootprint(lane,row,0,1)!);
    for(let r=row-6;r<=row;r++)reserve(lane,r);
    if(cueIndex===2)model.root.userData.crusherHazard=true;
    model.root.userData.weeklyCue=cue;
    model.root.userData.weeklyAnimate=model.animate;
    model.root.userData.weeklyActivation=cueIndex===1?.9:cueIndex===2?1.42:1.82;
    model.root.userData.weeklyDuration=cueIndex===1?3.19:cueIndex===2?4.79:4.49;
    model.root.userData.weeklySound=cueIndex===2?'boom':'explosion';
  }
  // Theme-specific scenery sits on supported outer track tiles.
  if(selected===0) for(let row=18;row<length-24;row+=3){
    
    if(forestJumps.some(j=>Math.abs(j-row)<10))continue;
    const lanes=forestRoute(row);
    if(lanes.length<3)continue;
    const lane= Math.floor(row/6)%2?lanes[0]:lanes[lanes.length-1];
    if(!free(lane,row)||!free(lane,row-1)||!free(lane,row+1))continue;
    if(lanes.filter(l=>l!==lane&&free(l,row)).length<2)continue;
    const theme=forestThemeAt(row);
    if(row%21===0){
      const center=lanes.find(l=>weeklyFootprint(l,row,1,1));
      if(center===undefined)continue;
      const footprint=weeklyFootprint(center,row,1,1)!;
      const gate=row%42===0?makeStaticGate(course):makeOverheadGate(course,'open');
      gate.root.position.set(center,0,-row);reserveFootprint(footprint);
      gate.root.userData.weeklyGate=gate.animate;
      gate.root.userData.gateRow=row;
      gate.root.userData.gateCenter=center;
    }else if(theme===2){
      if(row%12===0){const footprint=weeklyFootprint(lane,row,0,1);if(!footprint)continue;makeRotatingLaser(lane,row);reserveFootprint(footprint);}
      else {
        const group=new T.Group();group.position.set(lane,0,-row);course.add(group);
        addClassicCube(group);reserve(lane,row);
        obstacles.push({mesh:group,lane,row,moving:false});
      }
    }else{
      const footprint=weeklyFootprint(lane,row,0,1);if(!footprint)continue;
      const tree=(row%27===0?createLargeTree():row%18===0?createMediumTree():createMiniTree()).tree;
      const base=tree.scale.x*.75;
      tree.position.set(lane,.024,-row);
      tree.scale.setScalar(0);course.add(tree);reserveFootprint(footprint);
      obstacles.push({mesh:tree,lane,row,moving:false});
      palms.push({row,animate:(time:number)=>{
        const reveal=T.MathUtils.smoothstep(time,0,.68);
        tree.scale.setScalar(base*reveal);
        tree.rotation.z=Math.sin(time*1.6+row*.14)*.017*reveal;
      }});
    }
  }
  // Fill unused forest edges without blocking mover approaches or the central route.
  if(selected===0)for(let row=16;row<length-24;row+=2){
    if(forestThemeAt(row)===2||forestJumps.some(j=>Math.abs(j-row)<8))continue;
    const lanes=forestRoute(row);
    if(lanes.length<3)continue;
    const edges=row%4===0?[lanes[0],lanes[lanes.length-1]]:[lanes[lanes.length-1],lanes[0]];
    const lane=edges.find(l=>free(l,row)&&free(l,row-1)&&free(l,row+1)&&lanes.filter(other=>other!==l&&free(other,row)).length>=2);
    if(lane===undefined)continue;
    const tree=(row%10===0?createLargeTree():row%6===0?createMediumTree():createMiniTree()).tree;
    const base=tree.scale.x*.75;
    tree.position.set(lane,.024,-row);tree.scale.setScalar(0);course.add(tree);
    reserve(lane,row);reserve(lane,row-1);reserve(lane,row+1);
    obstacles.push({mesh:tree,lane,row,moving:false});
    palms.push({row,animate:(time:number)=>{
      const reveal=T.MathUtils.smoothstep(time,0,.68);
      tree.scale.setScalar(base*reveal);
      tree.rotation.z=Math.sin(time*1.6+row*.14)*.017*reveal;
    }});
  }
  // Decorative finish approach: keep the central three lanes unobstructed.
  if(selected===0){
    const accent=new T.MeshBasicMaterial({color:0x55dfea});
    const body=new T.MeshStandardMaterial({color:0x20283e,roughness:.65});
    for(let row=length-22;row<length-3;row+=3){
      for(const lane of [-2,2]){
        if(!free(lane,row))continue;
        const root=new T.Group();root.position.set(lane,0,-row);course.add(root);
        part(root,new T.BoxGeometry(.52,.12,.52),body,0,.06,0);
        part(root,new T.BoxGeometry(.40,.38,.40),body,0,.29,0);
        part(root,new T.BoxGeometry(.46,.065,.46),accent,0,.51,0);
        part(root,new T.BoxGeometry(.24,.18,.24),accent,0,.63,0);
        reserve(lane,row);
        obstacles.push({mesh:root,lane,row,moving:false});
      }
      for(const lane of [-1,1])if(free(lane,row)){
        const strip=new T.Group();strip.position.set(lane,0,-row);course.add(strip);
        part(strip,new T.BoxGeometry(.62,.012,.07),accent,0,.032,0);
      }
    }
  }
  const startPortal=makeLevelPortal(course,'start',selected===0?0:activeTheme);
  startPortal.position.z=0;
  const finish=makeLevelPortal(course,'finish',selected===0?forestThemeAt(length):activeTheme);
  finish.position.z=-length;
  // Low-poly mountain scenery alongside the forest track.
  if(selected<2) for (let i = 0; i < Math.ceil(length / 4) + 4; i++) {
    if(selected===0&&forestThemeAt(i*4)===2)continue;
    const side = i % 2 ? 1 : -1;
    const height = 4 + (i * 13 % 9);
    const mountain=mesh(new T.ConeGeometry(2 + i % 4, height, 4), rockMat, side * (8 + i % 5), -5, -i * 4);
    if(selected===0)mountain.userData.weeklyTheme=forestThemeAt(i*4);
  }
  groupCourseChunks();
}
  // Group static and animated objects by their original track position.
buildCourse();
const ball=mesh(new T.SphereGeometry(BALL_RADIUS, 96, 64),ballSurface, 0, BALL_RADIUS, 0);
const shieldRing=new T.Group();
const shieldCore=new T.Mesh(new T.TorusGeometry(BALL_RADIUS*1.13,BALL_RADIUS*.035,12,96),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
const shieldHalo=new T.Mesh(new T.TorusGeometry(BALL_RADIUS*1.13,BALL_RADIUS*.085,12,96),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));
shieldRing.add(shieldCore,shieldHalo);shieldRing.visible=false;scene.add(shieldRing);

scene.add(ball);
let state:'menu'|'ready'|'playing'|'paused'|'dying'|'celebrating'|'ended'='menu',x=0,target=0,distance=0,y=BALL_RADIUS,vy=0,last=0,drag=false,px=0,prevRow=-1;
let jumpStart:number|null=null;
let portalLaunch=false;
const keys=new Set<string>();
let sensitivity=1;try{sensitivity=T.MathUtils.clamp(Number(localStorage.getItem('rollscape-sensitivity')||1)||1,.4,2.5);}catch{}
window.addEventListener('blur',()=>keys.clear());
let best=0;
try {
  best=Number(localStorage.getItem('rollscape-best-' + levelStorage(selected))||0)||0;
}catch {
}
function showRecord() {
  record.textContent='Best: '+best+'%';
}
showRecord();
// Release planner uses absolute server-backed dates rather than a weekly reset.
const weeklyClock=document.createElement('div');
weeklyClock.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:.06em;color:#d9eaff;margin:8px 0;font-variant-numeric:tabular-nums';
document.querySelector('#level-number')?.insertAdjacentElement('afterend',weeklyClock);
let lastReleasePoll=0, releaseFeedReady=false, releaseFeedError=false, renderedReleaseSignature='';
function updateWeeklyClock(){
  const now=releaseNow();
  const next=currentReleases().find(r=>!r.early_access&&(r.stage==='countdown'||r.stage==='revealed'));
  weeklyClock.textContent=next?'NEW LEVEL IN  ·  '+formatCountdown(next.release_at,now):'';
  document.querySelectorAll<HTMLElement>('[data-release-clock]').forEach(el=>{
    const at=el.dataset.releaseClock;if(at)el.textContent=Date.parse(at)<=now?'SOON':formatCountdown(at,now);
  });
  const forestTimer=document.querySelector<HTMLElement>('#forest-release-timer');
  if(forestTimer){forestTimer.hidden=!next;forestTimer.style.display=next?'flex':'none';const clock=forestTimer.querySelector('span:last-child');if(clock&&next)clock.textContent=formatCountdown(next.release_at,now);}
}
function releaseSignature(){return JSON.stringify(currentReleases())+'|'+releaseFeedReady+'|'+releaseFeedError;}
async function pollReleases(force=false){
  if(!force&&Date.now()-lastReleasePoll<5000)return;
  lastReleasePoll=Date.now();
  try{await refreshReleases(releaseRequest,true);releaseFeedReady=true;releaseFeedError=false;}catch{releaseFeedError=true;}
  if(earlyAccessRun&&!transitioning&&state!=='menu'&&(releaseFeedError||!currentReleases().some(r=>canPlayRelease(r)&&r.card?.level_key===levelIdentity(selected))))exitLockedLevel();
  if(currentPage==='levels'&&state==='menu'&&!menu.hidden&&!transitioning&&releaseSignature()!==renderedReleaseSignature)renderLevels();
  updateWeeklyClock();
}
function selectLevel(index: number) {
  selected = (index + levels.length) % levels.length;
  buildCourse();
  distance = x = target = 0;
  y = BALL_RADIUS;
  state = 'menu';
  message.textContent = levels[selected].name;
  document.querySelector('#stars')!.textContent = '★'.repeat(levels[selected].stars) + '☆'.repeat(3 - levels[selected].stars);
  document.querySelector('#level-number')!.textContent = 'LEVEL';
  try { best = Number(localStorage.getItem('rollscape-best-' + levelStorage(selected)) || 0) || 0; } catch { best = 0; }
  showRecord();
  play.textContent = 'Play';
  progress.textContent = '0%'; 
}
document.querySelector<HTMLButtonElement>('#prev')!.hidden = true;
document.querySelector<HTMLButtonElement>('#next')!.hidden = true;
let transitioning = false;
let earlyAccessRun=false;
function exitLockedLevel(){
  analyticsRun=null;earlyAccessRun=false;forestMusic.pause();forestMusic.currentTime=0;
  keys.clear();drag=false;clearEffects();clearDiamondPopups();setSideDebug(false);
  document.querySelector('#game-over-screen')?.remove();document.querySelector('#complete-screen')?.remove();
  pauseScreen.hidden=true;ready.hidden=true;ball.visible=true;ball.scale.setScalar(1);
  state='menu';document.body.classList.remove('playing','ready');menu.classList.remove('run-summary','run-ended');menu.hidden=false;switchPage('levels');
  const message=document.createElement('p');message.className='release-feed-status';message.textContent='Early access has ended. The normal release schedule applies.';document.querySelector('[data-page="levels"]')?.prepend(message);
}
const fade = document.querySelector<HTMLElement>('#level-fade')!;
const ready = document.querySelector<HTMLElement>('#ready-overlay')!;
async function enterLevel(index: number, entryCard?:HTMLElement) {
  if(transitioning)return;
  transitioning=true;
  if(!createTest&&index!==tutorialIndex&&index!==weeklyLevelIndex){
    try{
      await refreshReleases(releaseRequest,true);
      const release=currentReleases().find(r=>canPlayRelease(r)&&r.card?.level_key===levelIdentity(index));
      if(!release){transitioning=false;exitLockedLevel();return;}
      earlyAccessRun=!!release.early_access&&release.stage!=='released';
    }catch{transitioning=false;exitLockedLevel();return;}
  }else earlyAccessRun=false;
  syncMenuAudio();
  stopLevelMusicPreview();
  fade.style.pointerEvents='auto';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{
    fade.getAnimations().forEach(animation=>animation.cancel());
    fade.style.opacity='0';
    if(entryCard&&!reduced){
      const cover=entryCard.querySelector<HTMLElement>('.level-art');
      if(cover){
        const rect=cover.getBoundingClientRect();
        const clone=cover.cloneNode(true) as HTMLElement;
        clone.style.cssText='position:fixed;z-index:9999;pointer-events:none;overflow:hidden;margin:0;max-width:none;max-height:none;left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px;transform-origin:center;border-radius:8px;box-shadow:0 0 40px #0008;';
        const img=clone.querySelector('img');if(img)img.style.cssText='width:100%;height:100%;object-fit:cover;display:block';
        document.body.append(clone);
        const scale=Math.max(innerWidth/Math.max(1,rect.width),innerHeight/Math.max(1,rect.height))*1.12;
        try{
          await clone.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(innerWidth/2-rect.left-rect.width/2)+'px,'+(innerHeight/2-rect.top-rect.height/2)+'px) scale('+scale+')',opacity:1,borderRadius:'0px'}],{duration:420,easing:'cubic-bezier(.45,.05,.22,1)',fill:'forwards'}).finished;
          fade.style.opacity='1';
          await clone.animate([{opacity:1},{opacity:0}],{duration:110,fill:'forwards'}).finished;
        }finally{clone.remove();}
      }
    }
    if(!reduced&&!entryCard)await fade.animate([{opacity:0},{opacity:1}],{duration:75,fill:'forwards'}).finished;
    fade.style.opacity='1';
    fade.getAnimations().forEach(animation=>animation.cancel());
    if(index===0)await weeklyBackgroundReady;
    selectLevel(index);
    start();
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    if(!reduced)await fade.animate([{opacity:1},{opacity:0}],{duration:100,fill:'forwards'}).finished;
  }finally{
    fade.style.opacity='0';
    fade.getAnimations().forEach(animation=>animation.cancel());
    fade.style.pointerEvents='none';
    transitioning=false;
    syncMenuAudio();
  }
}
let analyticsRun:{id:string;startedAt:number}|null=null;
function beginRun() {
  if (state !== 'ready' || transitioning) return;
  const analyticsRunId=crypto.randomUUID();
  analyticsRun={id:analyticsRunId,startedAt:performance.now()};
  if(!debugRun&&selected!==tutorialIndex)void trackLevelStart(levelIdentity(selected),analyticsRunId);
  state = 'playing';
  portalLaunch=distance===0;
  keys.clear();drag=false;target=x=distance>0?x:(createTest?.lane??0);
  if(selected===0){
    forestAudioFailed=false;
    void forestMusic.play().catch(()=>{forestAudioFailed=true;});
  }
  if(selected!==0){forestAudioFailed=false;playCustomMusic(true);}
  ready.hidden = true;
  document.body.classList.remove('ready');
  document.body.classList.add('playing');
}
ready.onclick = beginRun;
// Debug shortcuts are available only to verified RollScape admins.
let DEBUG_TOOLS_ENABLED = false;
const adminVerification=verifyAdmin().then(isAdmin => {
  DEBUG_TOOLS_ENABLED = isAdmin;return isAdmin;
}).catch(() => {
  DEBUG_TOOLS_ENABLED = false;return false;
});
let debugPromptOpen=false;
document.addEventListener('keydown',e=>{
  if(!DEBUG_TOOLS_ENABLED||e.code!=='F8'||e.repeat||transitioning)return;
  e.preventDefault();
  debugPromptOpen=true;
  const raw=prompt('Debug spawn: percentage (0–99)',String(Math.floor(distance/length*100)));
  debugPromptOpen=false;
  if(raw===null||!raw.trim()||!Number.isFinite(Number(raw)))return;
  const pct=T.MathUtils.clamp(Number(raw),0,99);
  document.querySelector('#complete-screen')?.remove();
  start();debugRun=true;
  const wanted=Math.round(length*pct/100);
  let found=false;
  for(let offset=0;offset<20&&!found;offset++){
    const row=Math.min(length-1,wanted+offset);
    for(const lane of [0,-1,1,-2,2]){
      if(![0,1,2].every(d=>tiles.has(lane+':'+(row+d))))continue;
      if(obstacles.some(o=>Math.abs(o.row-row)<3&&Math.abs(o.lane-lane)<1))continue;
      distance=row;x=target=lane;found=true;break;
    }
  }
  if(!found){distance=0;x=target=0;}
  jumpStart=null;y=BALL_RADIUS;vy=0;for(const pad of jumpPads)pad.hit=-Infinity;
  if(selected===0){
    applyTheme(forestThemeAt(distance));
    forestMusic.currentTime=distance/levels[0].speed;
    lastForestPhrase=Math.floor(distance/levels[0].speed/forestBeatSeconds/8);
  }
  if(customDocs.has(selected))applyTheme(normalRunTheme());
  for(const cannon of themeCannons)cannon.fired=cannon.row<distance;
  for(const hammer of hammers)hammer.pivot.rotation.z=hammerSwing(distance/levels[selected].speed*modelSpeed(4),hammer.row);
  for(const laser of lasers)laser.beam.rotation.z=laserSwing(distance/levels[selected].speed*modelSpeed(5),laser.row);
  for(const o of obstacles){if(o.mesh.userData.roller)o.mesh.userData.roller(Math.max(0,(distance-o.row+4)/levels[selected].speed));if(o.moving){o.mesh.position.x=o.lane+Math.sin(distance*.7+o.row)*.65;o.mesh.rotation.y=Math.sin(distance*.7+o.row)*.12;}}

  progress.textContent=Math.floor(distance/length*100)+'%';
  
  beginRun();
});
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
let debugRun=false;
const diamondPopups:{el:HTMLDivElement;position:T.Vector3;age:number}[]=[];
const diamondScreen=new T.Vector3();
function clearDiamondPopups(){for(const p of diamondPopups)p.el.remove();diamondPopups.length=0;}
function showDiamondPickup(position:T.Vector3,count:number){
 const el=document.createElement('div');el.className='diamond-pickup';el.textContent=count+'/'+gems.length;document.body.append(el);
 diamondPopups.push({el,position:position.clone(),age:0});
}
function updateDiamondPopups(dt:number){
 for(let i=diamondPopups.length-1;i>=0;i--){
 const p=diamondPopups[i];if(state!=='paused')p.age+=dt;
 if(p.age>=.85||state==='menu'||state==='ended'){p.el.remove();diamondPopups.splice(i,1);continue;}
 diamondScreen.copy(p.position);diamondScreen.y+=.55+p.age*.65;diamondScreen.project(camera);
 const rect=canvas.getBoundingClientRect();
 p.el.style.left=(rect.left+(diamondScreen.x+1)*rect.width/2)+'px';p.el.style.top=(rect.top+(1-diamondScreen.y)*rect.height/2)+'px';
 p.el.style.opacity=String(diamondScreen.z>1||diamondScreen.z< -1?0:Math.min(1,(.85-p.age)/.25));
 p.el.hidden=state==='paused';
 }
}
let sideDebug=false;
let sideYaw=Math.PI/2,sidePitch=.34,sideZoom=24,sideDrag=false;
const sidePan=new T.Vector3(),sideFocus=new T.Vector3(),sideRight=new T.Vector3(),sideForward=new T.Vector3();
function resetSideView(){sideYaw=Math.PI/2;sidePitch=.34;sideZoom=24;sidePan.set(0,0,6);sideDrag=false;}

const sideDebugLabel=document.createElement('div');
sideDebugLabel.style.cssText='position:fixed;bottom:18px;left:18px;z-index:35;padding:8px 12px;background:#102536dd;color:white;font:700 12px system-ui;pointer-events:none';
sideDebugLabel.textContent='F9 · AUTO PILOT | WASD Move · Drag Look · Scroll Zoom · Q/E Height · R Reset';sideDebugLabel.hidden=true;document.body.append(sideDebugLabel);
function setSideDebug(enabled:boolean){if(enabled)resetSideView();sideDrag=false;sideDebug=enabled;sideDebugLabel.hidden=!enabled;keys.clear();drag=false;}
function autoPilotTarget(){
 const row=Math.round(distance);
 let choice=Math.round(x),bestScore=-Infinity;
 for(const lane of [-2,-1,0,1,2]){
  let score=-Math.abs(lane-x)*2.5;
  for(let n=0;n<=5;n++){
   const r=row+n,weight=6-n;
   const solid=tiles.has(lane+':'+r)||specialTiles.some(t=>t.lane===lane&&t.row===r&&t.age<0);
   if(solid)score+=weight;else if(jumpStart===null)score-=weight*2;
   if(obstacles.some(o=>Math.abs(o.row-r)<.7&&Math.abs(o.mesh.position.x-lane)<.75)||hammers.some(h=>h.row===r&&Math.abs(h.lane-lane)<1)||lasers.some(l=>l.row===r&&l.lane===lane))score-=weight*4;
   if(jumpPads.some(p=>Math.abs(p.root.position.z+r)<.5&&Math.abs(p.root.position.x-lane)<.5))score+=weight*5;
  }
  if(score>bestScore){bestScore=score;choice=lane;}
 }
 return choice;
}
const debugThemeMenu=document.createElement('div');
debugThemeMenu.id='debug-theme-menu';debugThemeMenu.hidden=true;
debugThemeMenu.style.cssText='position:fixed;inset:0;z-index:150;background:#07141d66;display:none;place-items:center;cursor:default';
const debugThemePanel=document.createElement('section');
debugThemePanel.style.cssText='width:min(440px,90vw);max-height:85vh;overflow:auto;background:#172e40;color:white;padding:22px;border-radius:12px;box-shadow:0 12px 40px #0006;cursor:default';
debugThemeMenu.append(debugThemePanel);document.body.append(debugThemeMenu);
let themeResume=false;
function normalRunTheme(){const custom=customDocs.get(selected);if(custom)return customThemeAt(custom.definition,distance);return selected===0?forestThemeAt(distance):selected===2?(distance>=210?7:6):selected===3?(distance>=240?9:8):selected===4?(distance>=237?11:10):activeTheme;}
function closeDebugTheme(){
 debugThemeMenu.hidden=true;debugThemeMenu.style.display='none';
 if(themeResume&&state==='paused')pause();
 themeResume=false;
}
function openDebugTheme(){
 if(state!=='playing'&&state!=='paused'&&state!=='ready')return;
 themeResume=state==='playing';
 if(themeResume)pause();
 if(themeResume)pauseScreen.hidden=true;
 keys.clear();drag=false;sideDrag=false;document.exitPointerLock?.();
 debugThemeMenu.hidden=false;debugThemeMenu.style.display='grid';
 debugThemePanel.innerHTML='<h2 style="margin:0 0 6px">Theme Debug</h2><p style="font-size:12px;opacity:.75;margin:0 0 16px">Choose a theme or restore the original level timeline.</p>';
 const add=(name:string,index:number|null)=>{
  const b=document.createElement('button');b.textContent=name;
  b.style.cssText='display:block;width:100%;margin:5px 0;padding:10px;border:0;border-radius:6px;text-align:left;cursor:pointer;color:white;background:'+(debugThemeOverride===index?'#497c53':'#304858');
  b.onclick=()=>{debugThemeOverride=index;applyTheme(index??normalRunTheme());debugThemePanel.querySelectorAll('button').forEach(el=>el.style.background='#304858');b.style.background='#497c53';closeDebugTheme();};
  debugThemePanel.append(b);
 };
 add('Normal (level theme)',null);themeLevels.forEach((theme,index)=>add(theme.name,index));
 const close=document.createElement('button');close.textContent='Close · F10';close.style.cssText='margin-top:12px;padding:10px;width:100%;cursor:pointer';close.onclick=closeDebugTheme;debugThemePanel.append(close);
}

type CheckpointSnapshot={distance:number;x:number;theme:number;music:number;tiles:string[];gems:boolean[];special:{age:number;touched:boolean;activation:number|undefined}[];pads:number[];cannons:boolean[];heard:T.Object3D[];rotation:T.Euler;phrase:number};
let checkpoint:CheckpointSnapshot|null=null;
let checkpointNext=20;
const checkpointMarks:T.Group[]=[];
function makeCheckpointGate(lanes:number[],row:number,pct:number,parent:T.Object3D=course){
 const root=new T.Group();root.position.set(0,0,-row);root.userData.checkpointPct=pct;root.userData.lanes=lanes;root.userData.fade=-1;
 const width=5;
 const gold=new T.MeshBasicMaterial({color:0xffcf65,transparent:true,opacity:.68,depthWrite:false});
 const glass=new T.MeshBasicMaterial({color:0xffcb55,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide});
 const add=(g:T.BufferGeometry,m:T.MeshBasicMaterial,x:number,y:number,z=0)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.userData.baseOpacity=m.opacity;root.add(mesh);return mesh;};
 add(new T.PlaneGeometry(width,2.25),glass,0,1.15);
 for(let i=0;i<5;i++){add(new T.BoxGeometry(.92,.025,.22),gold,i-2,.035);}
 const scan=new T.MeshBasicMaterial({color:0xffe6a1,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending});
 for(let i=0;i<4;i++){const beam=add(new T.PlaneGeometry(5,.045),scan,0,.3+i*.5,.02);beam.userData.scanIndex=i;}
 for(const side of [-1,1]){add(new T.BoxGeometry(.055,2.2,.055),gold,side*2.47,1.12);add(new T.BoxGeometry(.38,.055,.055),gold,side*2.28,2.22);}
 for(const side of [-1,1]){for(let i=0;i<3;i++)add(new T.BoxGeometry(.42,.035,.025),gold,side*2.15,.22+i*.18);}
 add(new T.BoxGeometry(width,.025,.025),gold,0,2.25);
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d')!;ctx.font='bold 110px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#ffb52e';ctx.shadowBlur=18;ctx.fillStyle='#ffe5a0';ctx.fillText('CHECKPOINT',512,128,970);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const label=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide});
 add(new T.PlaneGeometry(3.8,.72),label,0,2.05,.025);
 root.userData.animate=(time:number)=>{root.traverse(o=>{if(o.userData.scanIndex!==undefined)o.position.y=.12+((time*.8+o.userData.scanIndex*.53)%2.05);});};
 parent.add(root);if(parent===course)checkpointMarks.push(root);return root;
}
function updateCheckpointGates(dt:number){
 if(state==='paused')return;
 for(const gate of checkpointMarks){if(gate.userData.fade<0){gate.userData.animate(performance.now()/1000);continue;}if(!gate.visible)continue;gate.userData.fade+=dt;const p=T.MathUtils.clamp(gate.userData.fade/.5,0,1);gate.visible=p<1;gate.scale.y=1+.12*p;gate.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial)o.material.opacity=o.userData.baseOpacity*(1-p)*(1-p);});}
}
function prepareCheckpoints(){
 for(const mark of checkpointMarks){mark.removeFromParent();const materials=new Set<T.MeshBasicMaterial>();mark.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();if(o.material instanceof T.MeshBasicMaterial)materials.add(o.material);}});for(const m of materials){m.map?.dispose();m.dispose();}}
 checkpointMarks.length=0;checkpoint=null;checkpointNext=20;
 if(customDocs.get(selected)?.definition.checkpoints===false)return;
 for(const pct of [20,40,60,80]){
  const wanted=Math.round(length*pct/100);
  for(let row=wanted;row<wanted+20&&row<length-5;row++){
   const lanes=[-2,-1,0,1,2].filter(l=>[0,1,2,3].every(n=>tiles.has(l+':'+(row+n)))&&!specialTiles.some(t=>Math.abs(t.row-row)<4&&Math.abs(t.lane-l)<1)&&!obstacles.some(o=>Math.abs(o.row-row)<4&&Math.abs(o.lane-l)<1.5)&&!hammers.some(h=>Math.abs(h.row-row)<5)&&!laserHazards.some(h=>Math.abs(h.root.position.z+row)<8)&&!jumpPads.some(p=>Math.abs(p.root.position.z+row)<5));
   if(!lanes.length)continue;
   makeCheckpointGate(lanes,row,pct);
   break;
  }
 }
}
const checkpointAudio=new Audio(new URL('sounds/Checkpoint.mp3',document.baseURI).href);
checkpointAudio.preload='auto';checkpointAudio.volume=.20;
function playCheckpointSound(){checkpointAudio.pause();checkpointAudio.currentTime=0;void checkpointAudio.play().catch(e=>console.warn('Checkpoint audio:',e));}
function captureCheckpoint(){
 if(checkpointNext>80)return;
 const mark=checkpointMarks.find(m=>m.userData.checkpointPct>=checkpointNext&&m.userData.fade<0&&distance>=-m.position.z);
 if(!mark)return;
 checkpointNext=mark.userData.checkpointPct+20;
 for(const gate of checkpointMarks)if(gate.userData.checkpointPct<checkpointNext&&gate.userData.fade<0)gate.userData.fade=0;
 playCheckpointSound();
 const safeLane=(mark.userData.lanes as number[]).reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b);
 checkpoint={distance:-mark.position.z,x:safeLane,theme:activeTheme,music:Math.max(0,forestMusic.currentTime-(distance+mark.position.z)/levels[selected].speed),tiles:[...tiles],gems:gems.map(g=>g.visible),special:specialTiles.map(t=>({age:t.age,touched:t.touched,activation:t.root.userData.activationDistance})),pads:jumpPads.map(p=>p.hit),cannons:themeCannons.map(c=>c.fired),heard:[...heardCubes],rotation:ball.rotation.clone(),phrase:lastForestPhrase};
 const el=document.createElement('div');el.className='diamond-pickup checkpoint-popup';el.textContent='CHECKPOINT!';document.body.append(el);diamondPopups.push({el,position:new T.Vector3(x,y,-distance),age:0});
}
let shieldStock=0;try{shieldStock=Math.max(0,Math.floor(Number(localStorage.getItem('rollscape-shields'))||0));}catch{}
let shieldActive=false,shieldUntil=0,shieldUsed=false;
const shieldIcon='<svg viewBox="0 0 32 36" width="30" height="34" aria-hidden="true"><path fill="#b9efff" d="M16 1 2 6v12c0 8 6 13 14 17V1Z"/><path fill="#79b9df" d="m16 1 14 5v12c0 8-6 13-14 17V1Z"/></svg>';
const shieldButton=document.createElement('button');shieldButton.type='button';shieldButton.className='shield-control';document.body.append(shieldButton);const shieldInventory=document.createElement('div');shieldInventory.className='shield-control shield-inventory';shieldInventory.setAttribute('role','status');shieldInventory.style.cssText='display:none;bottom:110px;left:clamp(12px,3vw,40px);pointer-events:none;cursor:default';document.body.append(shieldInventory);
const reviveHint=document.createElement('div');reviveHint.className='revive-ready-hint';reviveHint.innerHTML='<strong>CHECKPOINT</strong><span>Click to continue</span><small>or press Space</small>';reviveHint.hidden=true;document.body.append(reviveHint);reviveHint.onclick=()=>beginRun();
const shieldStyles=document.createElement('style');shieldStyles.textContent='.shield-control{position:fixed;left:clamp(12px,3vw,40px);bottom:24%;z-index:10001;display:none;flex-direction:column;align-items:center;gap:4px;width:78px;padding:10px 6px;border:1px solid #a7e4ff99;border-radius:13px;background:linear-gradient(145deg,#345c7d,#142b43);color:#fff;font:700 15px system-ui;box-shadow:0 5px 20px #0005;cursor:pointer;pointer-events:auto}.shield-control:hover:not(:disabled){border-color:#e1faff;transform:translateY(-2px)}.shield-control:disabled{cursor:default;opacity:.72}.shield-control[data-active=true]{opacity:1;border-color:#aef4ff;box-shadow:0 0 18px #65d9ff77}.shield-control small{font-size:11px;letter-spacing:.3px}.shield-control .shield-count{font-size:19px;line-height:1}.revive-ready-hint{position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:10000;display:flex;flex-direction:column;align-items:center;gap:5px;padding:14px 28px;border:1px solid #f4ce7880;border-radius:14px;background:#102735ed;color:white;cursor:pointer;box-shadow:0 8px 30px #0005}.revive-ready-hint[hidden]{display:none!important}.revive-ready-hint strong{color:#ffdc91;font-size:12px;letter-spacing:2px}.revive-ready-hint span{font-size:20px;font-weight:800}.revive-ready-hint small{opacity:.7}';shieldStyles.textContent+='.shield-control{width:76px;padding:4px;gap:2px;border:2px solid #e6faff;border-radius:12px;background:#8ed2ff;color:#18364e;box-shadow:0 2px 6px #0005,inset 0 0 4px #fff;box-sizing:border-box}.shield-control .shield-face{position:relative;display:grid;place-items:center;width:100%;height:62px;border-radius:7px;background:linear-gradient(160deg,#626caa,#9181b7);box-shadow:inset 0 1px 5px #0002}.shield-control .shield-face svg{width:43px;height:48px}.shield-control .shield-count{position:absolute;inset:0;display:grid;place-items:center;font-size:23px;font-weight:900;color:#263b45;letter-spacing:-1px}.shield-control small{font-size:14px;letter-spacing:0;font-weight:800;line-height:20px}.shield-control:disabled{opacity:1}.shield-control[data-active=true] .shield-face{background:#a4d5bc}.shield-control[data-active=true]{border-color:white;box-shadow:0 0 12px #aef4ff88}';shieldStyles.textContent+='.shield-control.shield-inventory{width:58px;padding:3px;gap:1px;border-width:1px;border-radius:9px;box-shadow:0 2px 8px #0003}.shield-inventory .shield-face{height:43px;border-radius:5px}.shield-inventory .shield-face svg{width:31px;height:35px}.shield-inventory .shield-count{font-size:17px;letter-spacing:-.4px}.shield-inventory small{font-size:11px;line-height:15px;font-weight:700}';document.head.append(shieldStyles);
function saveShields(){try{localStorage.setItem('rollscape-shields',String(shieldStock));}catch{}}
function drawShield(){shieldButton.innerHTML='<span class="shield-face">'+shieldIcon+'<span class="shield-count">'+(DEBUG_TOOLS_ENABLED?'∞':shieldStock)+'</span></span><small>Shields</small>';shieldInventory.innerHTML=shieldButton.innerHTML;shieldInventory.setAttribute('aria-label',DEBUG_TOOLS_ENABLED?'Unlimited shields':shieldStock+' shields available');shieldButton.dataset.active=String(shieldActive);shieldButton.disabled=shieldActive||(!DEBUG_TOOLS_ENABLED&&shieldStock===0);shieldButton.setAttribute('aria-label',shieldActive?'Shield active':DEBUG_TOOLS_ENABLED?'Unlimited shields':shieldStock+' shields available');}
shieldButton.addEventListener('pointerdown',e=>e.stopPropagation());
const shieldActivateAudio=new Audio(new URL('sounds/shieldactivate.mp3',document.baseURI).href);
const shieldBreakAudio=new Audio(new URL('sounds/shieldbreak.mp3',document.baseURI).href);
let shieldAudioContext:AudioContext|undefined;
function prepareShieldAudio(){try{if(!shieldAudioContext){shieldAudioContext=new AudioContext();const source=shieldAudioContext.createMediaElementSource(shieldBreakAudio);const gain=shieldAudioContext.createGain();gain.gain.value=2;const limiter=shieldAudioContext.createDynamicsCompressor();source.connect(gain).connect(limiter).connect(shieldAudioContext.destination);}void shieldAudioContext.resume().catch(()=>{});}catch{}}
function playShieldAudio(audio:HTMLAudioElement){audio.pause();audio.currentTime=0;void audio.play().catch(()=>{});}
shieldButton.onclick=e=>{e.stopPropagation();if(state!=='ready'||shieldActive||(!DEBUG_TOOLS_ENABLED&&(shieldStock<=0||debugRun))||selected===tutorialIndex)return;prepareShieldAudio();if(!DEBUG_TOOLS_ENABLED)shieldStock--;shieldActive=true;shieldUsed=true;saveShields();drawShield();playShieldAudio(shieldActivateAudio);};
drawShield();
void adminVerification.then(()=>drawShield());
let usedCheckpoint=false;
function resumeCheckpoint(){
 const c=checkpoint;if(!c||state!=='ended')return;usedCheckpoint=true;
 document.querySelector('#game-over-screen')?.remove();clearEffects();clearDiamondPopups();keys.clear();drag=false;
 for(const f of fragments){scene.remove(f);f.geometry.dispose();}fragments.length=0;
 for(const pool of soundPool.values())for(const audio of pool){audio.pause();audio.currentTime=0;}
 for(const gate of checkpointMarks)if(gate.userData.checkpointPct<checkpointNext){gate.visible=false;gate.userData.fade=.5;}
 distance=c.distance;x=target=c.x;y=BALL_RADIUS;vy=0;jumpStart=null;prevRow=Math.round(distance);cameraTrack=distance;deathCamera=distance;deathAmbient=0;shake=finishTime=0;portalLaunch=false;
 tiles.clear();for(const key of c.tiles)tiles.add(key);
 gems.forEach((g,i)=>g.visible=c.gems[i]);
 specialTiles.forEach((t,i)=>{const a=c.special[i];t.age=a.age;t.touched=a.touched;t.root.userData.activationDistance=a.activation;t.root.position.set(t.lane,0,-t.row);t.root.rotation.set(0,0,0);t.root.visible=true;if(a.age>=0){if(t.kind==='move'||t.kind==='auto'){const p=T.MathUtils.clamp(a.age/.13,0,1);t.root.position.set(t.lane+t.dx*p,0,-t.row-t.dz*p);}else{t.root.position.y=-.12*a.age-5.2*a.age*a.age;t.root.rotation.x=a.age*.48;t.root.visible=a.age<=1.5;}}});
 jumpPads.forEach((p,i)=>p.hit=c.pads[i]);themeCannons.forEach((v,i)=>{v.fired=c.cannons[i];v.animate(0);});heardCubes.clear();for(const o of c.heard)heardCubes.add(o);soundLast.clear();
 for(const chunk of chunks.values())for(const child of chunk.children)child.userData.weeklySoundPlayed=child.userData.weeklyCue<=distance;
 applyTheme(c.theme);lastForestPhrase=c.phrase;ball.visible=true;ball.scale.setScalar(1);ball.rotation.copy(c.rotation);ball.position.set(x,y,-distance);
 progress.textContent=Math.floor(distance/length*100)+'%';state='ready';ready.hidden=false;menu.hidden=true;pauseScreen.hidden=true;document.body.classList.add('ready');document.body.classList.remove('playing');
 forestMusic.pause();forestMusic.currentTime=c.music;shieldActive=false;shieldUntil=0;drawShield();
}

function start() {
  tutorialLesson=0;document.querySelector('#tutorial-lesson')?.remove();
  usedCheckpoint=false;shieldActive=false;shieldUntil=0;shieldUsed=false;drawShield();
  debugThemeOverride=null;themeResume=false;debugThemeMenu.hidden=true;debugThemeMenu.style.display='none';
  setSideDebug(false);
  document.querySelector('#game-over-screen')?.remove();
  document.querySelector('#complete-screen')?.remove();
  const pauseOverlay=document.querySelector<HTMLElement>('#pause-screen');if(pauseOverlay)pauseOverlay.hidden=true;
  keys.clear();drag=false;deathAmbient=0;
  for(const pool of soundPool.values())for(const audio of pool){audio.pause();audio.currentTime=0;}
  for(const chunk of chunks.values())for(const child of chunk.children)child.userData.weeklySoundPlayed=false;
  clearDiamondPopups();
  debugRun=!!createTest||earlyAccessRun;
  portalLaunch=false;
  forestMusic.pause();forestMusic.currentTime=0;
  const track=musicUrl(customDocs.get(selected)?.definition.music,document.baseURI)||forestTrack;if(forestMusic.src!==track)forestMusic.src=track;
  forestAudioFailed=false;lastForestPhrase=-1;forestAccent=0;
  switchPage('home');
  applyTheme(initialLevelTheme(selected));
  distance=createTest?.row??0;x=target=createTest?.lane??0;
  if(createTest)applyTheme(normalRunTheme());
  shake=finishTime=0;clearEffects();ball.scale.setScalar(1);
  y=BALL_RADIUS;
  vy=0;
  prevRow=-1;
  jumpStart=null;
  for(const pad of jumpPads)pad.hit=-Infinity;
  heardCubes.clear();soundLast.clear();for(const o of obstacles)o.mesh.userData.cubeRise?.(0);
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
  progress.textContent = Math.floor(distance/length*100)+'%'; 
  prepareCheckpoints();
  if(createTest&&distance>0){for(const mark of checkpointMarks)if(-mark.position.z<distance){mark.visible=false;mark.userData.fade=.5;checkpointNext=Math.max(checkpointNext,mark.userData.checkpointPct+20);}}
  for (const chunk of chunks.values()) chunk.visible = true;
  for (const cannon of themeCannons) { cannon.fired = false; cannon.animate(0); }
  for (const hammer of hammers) hammer.pivot.rotation.z = hammerSwing(0, hammer.row);
  for (const laser of lasers) laser.beam.rotation.z = laserSwing(0, laser.row);
}
function end(win:boolean,fall=false) {
  if(!win&&state==='playing'&&!fall&&!sideDebug){if(performance.now()<shieldUntil)return;if(shieldActive){shieldActive=false;shieldUntil=performance.now()+1800;drawShield();playShieldAudio(shieldBreakAudio);return;}}
  if(!win&&sideDebug&&state==='playing')return;
  if(win)setSideDebug(false);
  if(!win||selected!==0)forestMusic.pause();
  if(win&&state==='playing'){state='celebrating';finishTime=0;distance=length;deathCamera=distance;burst(new T.Vector3(x,y,-distance),96,true);return;}
  if(!win && state==='playing') {
    state='dying'; deathAmbient=0; deathTime=0; deathCamera=distance; deathFall=y< BALL_RADIUS-.08;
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
  if(win) deathCamera=length;
  state='ended';
  document.body.classList.remove('playing');
  const runPercent=Math.min(100,Math.floor(distance/length*100));
  if(analyticsRun){const run=analyticsRun;analyticsRun=null;if(!debugRun&&selected!==tutorialIndex)void trackLevelEnd(levelIdentity(selected),run.id,Math.round(performance.now()-run.startedAt),win?'completed':'failed',runPercent);}
  const newRecord=!debugRun&&runPercent>best;
  if(!debugRun)best=Math.max(best,runPercent);
  try {
    if(!debugRun)localStorage.setItem('rollscape-best-' + levelStorage(selected),String(best));
  }catch {
  }
  showRecord();
  if(win){
    menu.hidden=true;pauseScreen.hidden=true;keys.clear();drag=false;
    document.querySelector('#complete-screen')?.remove();
    const panel=document.createElement('div');panel.id='complete-screen';
    const count=gems.filter(g=>!g.visible).length;
    const perfect=count===gems.length;
    if(perfect&&!debugRun&&!usedCheckpoint&&!shieldUsed&&gems.length>0)void recordPerfectRun(levelIdentity(selected));
    panel.innerHTML='<section class="game-over-panel complete-panel" role="dialog" aria-modal="true" aria-labelledby="complete-title"><div class="game-over-level"></div><div class="complete-medal" aria-hidden="true">✓</div><h2 id="complete-title">LEVEL COMPLETE</h2><div class="game-over-percent">100%</div><div class="game-over-record">'+(earlyAccessRun?'EARLY ACCESS RUN':debugRun?'DEBUG RUN':newRecord?'NEW BEST!':'LEVEL CLEARED')+'</div><div class="game-over-stats"><span class="game-over-diamond">◆</span> '+count+' / '+gems.length+'<small class="complete-diamond-label">'+(perfect?'ALL DIAMONDS COLLECTED':'DIAMONDS COLLECTED')+'</small></div><button data-replay>Play Again</button><button data-menu>Level Menu</button></section>';
    if(selected===tutorialIndex){panel.querySelector('.game-over-stats')?.remove();if(win){panel.querySelector('h2')!.textContent='TUTORIAL VOLTOOID!';panel.querySelector('.game-over-record')!.textContent='Je bent klaar voor Forest!';try{localStorage.setItem('rollscape-tutorial-guide-v1','1');}catch{}}}
    if((!debugRun||(DEBUG_TOOLS_ENABLED&&!earlyAccessRun&&!createTest))&&selected!==tutorialIndex&&Math.random()<.6){shieldStock++;saveShields();drawShield();const reward=document.createElement('div');reward.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px;color:#b9efff;font-weight:800;padding:8px';reward.innerHTML=shieldIcon+' +1 Shield';panel.querySelector('[data-replay]')?.before(reward);}
    panel.querySelector('.game-over-level')!.textContent=levels[selected].name;
    document.body.append(panel);
    panel.querySelector<HTMLButtonElement>('[data-menu]')!.onclick=()=>{if(createTest){exitCreateTest();return;}forestMusic.pause();forestMusic.currentTime=0;panel.remove();clearEffects();clearDiamondPopups();ball.visible=true;ball.scale.setScalar(1);state='menu';menu.classList.remove('run-summary','run-ended');menu.hidden=false;switchPage('levels');};
    panel.querySelector<HTMLButtonElement>('[data-replay]')!.onclick=()=>{forestMusic.pause();forestMusic.currentTime=0;panel.remove();void enterLevel(selected);};
    panel.querySelector<HTMLButtonElement>('[data-menu]')!.focus();
    return;
  }
  menu.hidden=true;pauseScreen.hidden=true;keys.clear();drag=false;
  document.querySelector('#game-over-screen')?.remove();
  const panel=document.createElement('div');panel.id='game-over-screen';
  panel.innerHTML='<section class="game-over-panel" role="dialog" aria-modal="true" aria-labelledby="game-over-title"><div class="game-over-level"></div><h2 id="game-over-title">GAME OVER</h2><div class="game-over-percent">'+runPercent+'%</div><div class="game-over-record">'+(newRecord?'NEW BEST!':'BEST: '+best+'%')+'</div><div class="game-over-stats"><span class="game-over-diamond">◆</span> '+gems.filter(g=>!g.visible).length+' / '+gems.length+'</div><button data-retry>Try Again</button><button data-exit>Exit Level</button></section>';
  panel.querySelector('.game-over-level')!.textContent=levels[selected].name;
  document.body.append(panel);
  const retry=()=>{if(transitioning||!panel.isConnected)return;panel.remove();keys.clear();drag=false;void enterLevel(selected);};
  const exit=()=>{if(createTest){exitCreateTest();return;}if(transitioning||!panel.isConnected)return;panel.remove();keys.clear();drag=false;clearEffects();clearDiamondPopups();ball.visible=true;ball.scale.setScalar(1);state='menu';menu.classList.remove('run-summary','run-ended');menu.hidden=false;switchPage('levels');};
  panel.querySelector<HTMLButtonElement>('[data-retry]')!.onclick=retry;
  panel.querySelector<HTMLButtonElement>('[data-exit]')!.onclick=exit;
  if(checkpoint){
    const summary=panel.querySelector<HTMLElement>('.game-over-panel')!;
    summary.hidden=true;summary.style.display='none';
    const prompt=document.createElement('section');prompt.className='game-over-panel checkpoint-offer';prompt.setAttribute('role','dialog');prompt.setAttribute('aria-modal','true');prompt.setAttribute('aria-labelledby','checkpoint-offer-title');
    const pct=Math.floor(checkpoint.distance/length*100);
    prompt.innerHTML='<div class="game-over-level">CHECKPOINT REACHED</div><div class="checkpoint-emblem" aria-hidden="true">⚑</div><h2 id="checkpoint-offer-title">Continue your run?</h2><div class="game-over-percent">'+pct+'%</div><p>Return to your last checkpoint and keep playing.</p><button class="checkpoint-continue" data-continue>Continue from checkpoint</button><button data-cancel>Cancel</button>';
    prompt.style.cssText='max-width:min(440px,92vw);box-sizing:border-box';
    const emblem=prompt.querySelector<HTMLElement>('.checkpoint-emblem')!;emblem.style.cssText='font-size:64px;color:#ffdc91;line-height:1.2;text-shadow:0 0 24px #ffdc9155';
    panel.append(prompt);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!reduced){prompt.animate([{opacity:0,transform:'translateY(22px) scale(.94)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:280,easing:'ease-out'});emblem.animate([{transform:'scale(.7)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:450,easing:'ease-out'});}
    let choosing=false;
    const cancel=()=>{if(choosing)return;prompt.remove();summary.hidden=false;summary.style.removeProperty('display');if(!reduced)summary.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:200});panel.querySelector<HTMLButtonElement>('[data-retry]')!.focus();};
    prompt.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick=cancel;
    prompt.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cancel();}});
    prompt.querySelector<HTMLButtonElement>('[data-continue]')!.onclick=()=>{if(choosing)return;choosing=true;prompt.querySelectorAll('button').forEach(b=>b.disabled=true);if(reduced){resumeCheckpoint();return;}const animation=prompt.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translateY(-18px) scale(1.04)'}],{duration:240,easing:'ease-in',fill:'forwards'});animation.finished.then(()=>{if(panel.isConnected&&state==='ended')resumeCheckpoint();}).catch(()=>{});};
    prompt.querySelector<HTMLButtonElement>('[data-continue]')!.focus();
  }else panel.querySelector<HTMLButtonElement>('[data-retry]')!.focus();


}
const pauseScreen=document.createElement('div');
pauseScreen.id='pause-screen';pauseScreen.hidden=true;
pauseScreen.innerHTML='<section class="pause-panel" role="dialog" aria-modal="true" aria-labelledby="pause-title"><div class="pause-level"></div><h2 id="pause-title">PAUSED</h2><div class="pause-stats"><span>Progress <strong data-pause-progress></strong></span><span>Diamonds <strong data-pause-gems></strong></span></div><button data-resume>Resume <small>ESC</small></button><button data-restart>Restart Level</button><button data-exit>Exit Level</button></section>';
document.body.append(pauseScreen);
pauseScreen.querySelector<HTMLButtonElement>('[data-resume]')!.onclick=()=>pause();
pauseScreen.querySelector<HTMLButtonElement>('[data-restart]')!.onclick=()=>{pauseScreen.hidden=true;void enterLevel(selected);};
pauseScreen.querySelector<HTMLButtonElement>('[data-exit]')!.onclick=()=>{
 if(createTest){exitCreateTest();return;}pauseScreen.hidden=true;forestMusic.pause();forestMusic.currentTime=0;keys.clear();drag=false;clearDiamondPopups();clearEffects();
 setSideDebug(false);state='menu';ready.hidden=true;document.body.classList.remove('playing','ready');menu.classList.remove('run-summary','run-ended');menu.hidden=false;switchPage('levels');
};
function pause() {
  if(document.querySelector('#tutorial-lesson'))return;
  if(!debugThemeMenu.hidden||transitioning||debugPromptOpen||document.querySelector('#game-over-screen'))return;
  if(state==='playing') {
    forestMusic.pause();state='paused';keys.clear();drag=false;
    document.body.classList.remove('playing');
    pauseScreen.querySelector('.pause-level')!.textContent=levels[selected].name;
    pauseScreen.querySelector('[data-pause-progress]')!.textContent=Math.min(100,Math.floor(distance/length*100))+'%';
    pauseScreen.querySelector('[data-pause-gems]')!.textContent=gems.filter(g=>!g.visible).length+'/'+gems.length;
    pauseScreen.hidden=false;
    pauseScreen.querySelector<HTMLButtonElement>('[data-resume]')!.focus();
  }else if(state==='paused') {
    if(document.hidden||!document.hasFocus())return;
    pauseScreen.hidden=true;keys.clear();state='playing';
    if(selected===0){
      applyTheme(forestChanges.reduce((theme,c)=>c.time<=forestMusic.currentTime?c.theme:theme,0));
      forestAudioFailed=false;
      void forestMusic.play().catch(()=>{forestAudioFailed=true;});
    }
    if(selected!==0)playCustomMusic(true);
    menu.hidden=true;document.body.classList.add('playing');
  }
}
play.onclick=()=> {
  if(state==='paused')pause();
  else void enterLevel(selected);
};
document.querySelector<HTMLButtonElement>('#pause')!.onclick=pause;
addEventListener('keydown',e=> {
  if(debugPromptOpen||transitioning||document.querySelector('#tutorial-lesson'))return;
  if(!DEBUG_TOOLS_ENABLED&&['F8','F9','F10'].includes(e.code))return;
  if(e.code==='F10'){e.preventDefault();if(!e.repeat){if(debugThemeMenu.hidden)openDebugTheme();else closeDebugTheme();}return;}
  if(!debugThemeMenu.hidden){if(e.key==='Escape'){e.preventDefault();closeDebugTheme();}return;}
  if(e.code==='F9'){
    e.preventDefault();if(e.repeat)return;
    if(sideDebug){setSideDebug(false);target=x;if(state==='playing')pause();return;}
    if(state==='playing'||state==='ready'||state==='paused'){
      debugRun=true;setSideDebug(true);
      if(state==='ready')beginRun();else if(state==='paused')pause();
    }
    return;
  }
  if(e.key==='Escape'){
    e.preventDefault();if(e.repeat)return;
    if(state==='ended'){document.querySelector<HTMLButtonElement>('#game-over-screen [data-exit], #complete-screen [data-menu]')?.click();return;}
    if(state==='dying'||state==='celebrating')return;
    if(state==='ready'){ready.hidden=true;document.body.classList.remove('ready');state='menu';menu.hidden=false;switchPage('levels');}
    else if(state==='playing'||state==='paused')pause();
    return;
  }
  if(sideDebug&&e.code==='KeyR'){e.preventDefault();resetSideView();return;}
  if(state==='playing')keys.add(e.key.toLowerCase());
  if(e.code==='Space'&&!e.repeat&&state==='ready')beginRun();
  if((state==='playing'||state==='ready')&&['ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
function saveRunProgress(){
 if(debugRun||length<=0||!['playing','paused','dying','celebrating'].includes(state))return;
 try{const key='rollscape-best-'+levelStorage(selected);const value=Math.max(best,Number(localStorage.getItem(key))||0,Math.min(100,Math.floor(distance/length*100)));localStorage.setItem(key,String(value));}catch{}
}
function suspendRun(){
 keys.clear();drag=false;sideDrag=false;target=x;
 saveRunProgress();
 if(state==='playing'&&!debugPromptOpen&&!transitioning)pause();
 syncMenuAudio();
}
addEventListener('blur',suspendRun);
addEventListener('focus',syncMenuAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendRun();else syncMenuAudio();});
addEventListener('pagehide',suspendRun);
canvas.addEventListener('wheel',e=>{if(sideDebug){e.preventDefault();sideZoom=T.MathUtils.clamp(sideZoom*Math.exp(e.deltaY*.0015),3,65);}},{passive:false});
canvas.addEventListener('contextmenu',e=>{if(sideDebug)e.preventDefault();});
document.addEventListener('contextmenu',e=>e.preventDefault(),{capture:true});
canvas.onpointerdown=e=> {
  if(e.button===2&&!sideDebug)return;
  if(sideDebug){if(e.button===0||e.button===2){sideDrag=true;canvas.setPointerCapture(e.pointerId);e.preventDefault();}return;}
  drag=true;
  px=e.clientX;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=> {
  if(sideDebug){if(sideDrag){sideYaw-=e.movementX*.006;sidePitch=T.MathUtils.clamp(sidePitch+e.movementY*.006,-1.35,1.35);}return;}
  if (!sideDebug && state === 'playing' && (e.pointerType === 'mouse' || drag)) {
    const movement = e.pointerType === 'mouse' ? e.movementX : e.clientX - px;
    target = T.MathUtils.clamp(target + movement * sensitivity * 5 / Math.min(innerWidth, 600), -4, 4);
    px=e.clientX;
  }
};
canvas.onpointerup=canvas.onpointercancel=()=> {
  sideDrag=false;
  drag=false;
};
function resize() {
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(50 / 2)) * Math.max(1, 1.45 / camera.aspect)));
  camera.updateProjectionMatrix();
}
addEventListener('resize',resize);
resize();
function frame(now:number) {
  if(new URLSearchParams(location.search).has('createThumbnails'))return;
  requestAnimationFrame(frame);
  if(document.hidden){last=now;return;}
  const dt=Math.min(.04,(now-last)/1000||0);
  updateCheckpointGates(dt);
  const rawFrame=now-last;
  last=now;
  if(adaptiveQuality&&state==='playing'&&rawFrame>0&&rawFrame<250){
    frameTotal+=rawFrame;frameSamples++;
    if(frameSamples>=120){
      const average=frameTotal/frameSamples;frameSamples=0;frameTotal=0;
      slowWindows=average>22?slowWindows+1:0;fastWindows=average<17.5?fastWindows+1:0;
      const ceiling=Math.min(devicePixelRatio,2),floor=Math.min(ceiling,.75);
      const next=slowWindows>=2?Math.max(floor,renderScale-.15):fastWindows>=4?Math.min(ceiling,renderScale+.1):renderScale;
      if(next!==renderScale){renderScale=next;renderer.setPixelRatio(renderScale);slowWindows=0;fastWindows=0;}
    }
  }else{frameSamples=0;frameTotal=0;slowWindows=0;fastWindows=0;}
  if(state==='playing'&&!tutorialHint()) {
    const waitingForMusic=selected===0&&!forestAudioFailed&&!forestMusic.ended&&distance===0&&forestMusic.currentTime<.015;
    if(waitingForMusic){target=x=0;keys.clear();drag=false;}
    const dx=(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')))*7.5*dt;
    target=waitingForMusic?0:sideDebug?autoPilotTarget():T.MathUtils.clamp(target+dx,-4,4);
    const oldX=x;
    x=T.MathUtils.lerp(x,target,1-Math.exp(-65*dt));
    if(Math.abs(x-target)<.001)x=target;
    const previousDistance=distance;
    // The soundtrack is the master clock: never repeatedly seek the MP3 to
    // correct an independent game timer (which previously caused audio skips).
    if(selected===0){
      if(forestMusic.ended)distance=Math.min(length,distance+levels[selected].speed*dt);
      else if(!forestMusic.paused&&forestMusic.readyState>=3&&forestMusic.currentTime>0){
        const speed=levels[selected].speed;
        const audioDistance=forestMusic.currentTime*speed;
        const predicted=distance+speed*dt;
        const error=audioDistance-predicted;
        distance=Math.min(length,Math.abs(error)>speed*.25?Math.max(distance,audioDistance):Math.max(distance,predicted+T.MathUtils.clamp(error*dt*5,-speed*dt*.5,speed*dt*.5)));
      }
      else if(forestAudioFailed)distance=Math.min(length,distance+levels[selected].speed*dt);
      const time=distance/levels[selected].speed;
      const theme=forestChanges.reduce((v,c)=>time>=c.time?c.theme:v,0);
      if(debugThemeOverride===null&&activeTheme!==theme){
        applyTheme(theme);
        forestAccent=1;
        shake=Math.max(shake,.19);
        if(previousDistance>0){burst(new T.Vector3(x,.55,-distance-2.5),12);}
      }
      const beat=Math.floor(time/forestBeatSeconds+1e-4);
      const phrase=Math.floor(beat/8);
      if(phrase>lastForestPhrase){
        lastForestPhrase=phrase;
        if(phrase>0){forestAccent=Math.max(forestAccent,.65);if(phrase%4===0)shake=Math.max(shake,.075);}
      }
    }else if(hasCustomMusic()&&!forestAudioFailed&&!forestMusic.ended){
      if(!forestMusic.seeking&&!forestMusic.paused&&forestMusic.readyState>=2)distance=Math.min(length,Math.max(distance,forestMusic.currentTime*levels[selected].speed));
    }else distance+=levels[selected].speed*dt;
    const custom=customDocs.get(selected);if(custom&&debugThemeOverride===null){const next=customThemeAt(custom.definition,distance);if(activeTheme!==next)applyTheme(next);}
    captureCheckpoint();
    const simDt=(selected===0||hasCustomMusic())&&!forestAudioFailed&&!forestMusic.ended
      ?Math.min(.04,Math.max(0,(distance-previousDistance)/levels[selected].speed)):dt;
    if(selected===2&&activeTheme===6&&distance>=210)applyTheme(7);
    if(selected===3&&activeTheme===8&&distance>=240)applyTheme(9);
    if(selected===4&&activeTheme===10&&distance>=237)applyTheme(11);
    for (const cannon of themeCannons) {
      const elapsed = (distance - cannon.row) / levels[selected].speed + (selected===1?1.55:2.65);
      if (elapsed < 0 || elapsed*modelSpeed(selected===1?14:11) >= (selected===1?3.2:4.5)) { cannon.animate(0); continue; }
      const firing = atModelSpeed(selected===1?14:11,()=>cannon.animate(elapsed*modelSpeed(selected===1?14:11)));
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

    let row=Math.round(distance),lane=Math.round(x);
    let riding=false;
    for(const tile of specialTiles) {
      const on = Math.abs(x-tile.lane)<.5 && Math.abs(distance-tile.row)<.5 && y<=BALL_RADIUS+.05;
      if(tile.age<0) {
        if(on&&tile.kind==='instant')activateTile(tile);
        if(on&&tile.kind==='move'&&!tile.root.userData.passiveMover){tile.touched=true;activateTile(tile);}
        if(tile.kind==='fall') {
          if(Math.min(oldX,x)<=tile.lane+.5 && Math.max(oldX,x)>=tile.lane-.5 && distance>=tile.row-.5 && distance-levels[selected].speed*dt<=tile.row+.5) tile.touched=true;
          if(tile.touched && (distance>=tile.row+.5 || Math.abs(x-tile.lane)>.55) && tiles.has(lane+':'+row) && (lane!==tile.lane||row!==tile.row)) activateTile(tile);
        }
      }
      if(tile.age>=0) {
        tile.age=Math.max(0,(distance-(tile.root.userData.activationDistance??distance))/levels[selected].speed);
        const p=T.MathUtils.smoothstep(tile.age,0,.13);
        if(tile.kind==='move'||tile.kind==='auto') {
          const oldTileX=tile.root.position.x;
          tile.root.position.set(tile.lane+tile.dx*p,0,-tile.row-tile.dz*p);
          if((tile.touched||(!tile.root.userData.moverCargo&&Math.abs(x-oldTileX)<.5&&Math.abs(distance+tile.root.position.z)<.65))&&tile.age<=.13+simDt&&y<=BALL_RADIUS+.05){
            x+=tile.root.position.x-oldTileX;target+=tile.root.position.x-oldTileX;
            riding=true;
          }
          if(tile.age>=.13)tiles.add((tile.lane+tile.dx)+':'+(tile.row+tile.dz));
        } else {
          tile.root.position.y=-.12*tile.age-5.2*tile.age*tile.age;
          tile.root.rotation.x=tile.age*.48;
          if(tile.age>1.5) tile.root.visible=false;
        }
      }
    }
    row=Math.round(distance);lane=Math.round(x);
    const ground=riding || tiles.has(lane+':'+row) || specialTiles.some(t=>t.kind==='fall'&&t.touched&&t.age<0&&Math.abs(t.lane-x)<.5&&distance>=t.row-.5&&distance<=t.row+.5+BALL_RADIUS) || specialTiles.some(t=>t.age>=0&&t.age<.13&&(t.kind==='move'||t.kind==='auto')&&Math.abs(t.root.position.x-x)<.55&&Math.abs(t.root.position.z+distance)<.55);
    // Distance-based jump: immediate launch, short apex and exact landing after the four missing rows.
    const pad=jumpPads.find(p=>Math.abs(p.root.position.x-x)<.48&&previousDistance<=-p.root.position.z+.45&&distance>=-p.root.position.z-.48);
    if(pad&&ground&&y<=BALL_RADIUS+.02&&vy<=0&&jumpStart===null&&pad.hit===-Infinity){
      jumpStart=distance;
      pad.hit=distance/levels[selected].speed;
      playSound('jump');
    }
    prevRow=row;
    if(jumpStart!==null){
      const p=T.MathUtils.clamp((distance-jumpStart)/5.48,0,1);
      // Continuous ballistic arc: immediate upward velocity, no sharp corner at the apex.
      const height=0.82*4*p*(1-p);
      y=BALL_RADIUS+Math.max(0,height);
      vy=(0.82*4/5.48)*(1-2*p)*levels[selected].speed;
      if(p>=1){jumpStart=null;vy=ground?0:-3;}
      else if(p>.8&&ground&&height<.12){jumpStart=null;y=BALL_RADIUS;vy=0;}
    }else{
      if(y>BALL_RADIUS||vy!==0||!ground){vy-=38*simDt;y+=vy*simDt;}
      if(ground&&y<=BALL_RADIUS&&y>-.15&&vy<=0){y=BALL_RADIUS;vy=0;}
    }
    ball.rotation.x -= (distance-previousDistance) / BALL_RADIUS;
    ball.rotation.z -= (x - oldX) / BALL_RADIUS;
    for (const gem of gems) {
      if (Math.abs(gem.position.z + distance) > 100 || gem.position.z + distance > 14) continue;
      gem.rotation.y = distance / levels[selected].speed * 3.5;
      gem.rotation.z = Math.sin(distance * 0.9 + gem.position.z) * 0.18;
      gem.position.y = 0.55 + Math.sin(distance * 1.4 + gem.position.z) * 0.12;
      if (gem.visible && Math.abs(gem.position.z + distance) < 0.65 && Math.abs(gem.position.x - x) < 0.62 && Math.abs(gem.position.y-y)<0.65){gem.visible=false;try{if(!debugRun){const key='rollscape-diamonds-'+levelStorage(selected);localStorage.setItem(key,String(Math.max(Number(localStorage.getItem(key))||0,gems.filter(g=>!g.visible).length)));}}catch{}showDiamondPickup(gem.position,gems.filter(g=>!g.visible).length);playSound('pickup');burst(gem.position,16);}
    }
    for (const laser of lasers) {
      if (laser.row < distance - 14 || laser.row > distance + (selected===0?32:100)) continue;
      const angle = laserSwing(distance / levels[selected].speed*modelSpeed(5), laser.row);
      const oldAngle=laser.beam.rotation.z;
      laser.beam.rotation.z = angle;
      if(customDocs.has(selected)&&Math.abs(laser.row-distance)<14&&((oldAngle<=0&&angle>0)||(oldAngle>=0&&angle<0)))atModelSpeed(5,()=>playSound('laserWoosh'));
      // Solid mechanical base.
      const dx = Math.max(Math.abs(x - laser.lane) - 0.47, 0);
      const dz = Math.max(Math.abs(distance - laser.row) - 0.47, 0);
      const dy = Math.max(0.02 - y, y - 0.78, 0);
      if (dx * dx + dy * dy + dz * dz < BALL_RADIUS * BALL_RADIUS) {
        end(false);
        break;
      }
    }
    for(const hazard of laserHazards){
      if(state!=='playing')break;
      if(Math.abs(hazard.root.position.z+distance)>13)continue;
      const p=hazard.root.position;
      const body=hazard.kind==='pumpkin'?sphereBox(p.x,.85,p.z,.42,.85,.42):sphereBox(p.x,.65,p.z,.46,.65,.46);
      if(body||hitsLaserBeam(hazard.beam,hazard.kind==='pumpkin'?pumpkinStart:hazard.kind==='cannon'?cannonStart:towerStart,hazard.kind==='pumpkin'?pumpkinEnd:hazard.kind==='cannon'?cannonEnd:towerEnd,hazard.kind==='cannon'?.21:.10)){end(false);break;}
    }
    for (const hammer of hammers) {
      if (state !== 'playing') break;
      if (hammer.row < distance - 14 || hammer.row > distance + 100) continue;
      const angle = hammerSwing(distance / levels[selected].speed*modelSpeed(4), hammer.row);
      const previousAngle=hammerSwing(previousDistance / levels[selected].speed*modelSpeed(4), hammer.row);
      hammer.pivot.rotation.z = angle;
      if(Math.abs(hammer.row-distance)<12&&((previousAngle>.18&&angle<=.18)||(previousAngle<Math.PI-.18&&angle>=Math.PI-.18))){atModelSpeed(4,()=>playSound('boom'));shake=Math.max(shake,.23);}
      const headX = hammer.lane + Math.cos(angle) * 1.18;
      const headY = 0.35 + Math.sin(angle) * 1.18;
      const armX=x-hammer.lane,armY=y-.35;
      const along=armX*Math.cos(angle)+armY*Math.sin(angle);
      const across=-armX*Math.sin(angle)+armY*Math.cos(angle);
      const armDx=Math.max(.055-along,along-1.085,0),armDy=Math.max(Math.abs(across)-.105,0),armDz=Math.max(Math.abs(distance-hammer.row)-.115,0);
      const bearingRadial=Math.max(0,Math.hypot(armX,armY)-.36),bearingDepth=Math.max(0,Math.abs(distance-hammer.row)-.375);
      if (sphereBox(headX,headY,-hammer.row,.40,.40,.40)||armDx*armDx+armDy*armDy+armDz*armDz<BALL_RADIUS*BALL_RADIUS||bearingRadial*bearingRadial+bearingDepth*bearingDepth<BALL_RADIUS*BALL_RADIUS) { end(false); break; }
    }
    if(selected===0)for(const chunk of chunks.values())for(const gate of chunk.children){
      if(state==='playing'&&gate.userData.crusherHazard&&Math.abs(gate.position.z+distance)<1.5){
        const piston=gate.children.find(c=>c.userData.crusherPiston);
        if(sphereBox(gate.position.x,gate.position.y+.05,gate.position.z,.45,.05,.45)||(piston&&sphereBox(gate.position.x,gate.position.y+piston.position.y+.33,gate.position.z,.40,.33,.40)))end(false);
      }
      if(gate.userData.weeklyGate&&Math.abs(gate.userData.gateRow-distance)<1){
        const center=gate.userData.gateCenter;
        if([-1,1].some(side=>sphereBox(center+side,.55,-gate.userData.gateRow,.20,.55,.22)))end(false);
      }
    }
    for(const o of obstacles) {
      if (o.row < distance - 14 || o.row > distance + 100) continue;
      if(o.mesh.userData.classicCube)o.mesh.userData.cubeRise?.(Math.max(0,(distance-o.row+10)/levels[selected].speed));
      if(o.mesh.userData.classicCube&&!heardCubes.has(o.mesh)&&o.row-distance<=10&&o.row>=distance){heardCubes.add(o.mesh);playSound('movement1');}
      if(o.mesh.userData.roller){o.mesh.userData.roller(Math.max(0,(distance-o.row+4)/levels[selected].speed));}
      if (o.moving) {
        o.mesh.position.x = o.lane + Math.sin(distance * 0.7 + o.row) * 0.65;
        o.mesh.rotation.y = Math.sin(distance * 0.7 + o.row) * 0.12;
      }
      if(state === 'playing' && (o.mesh.userData.customObject?(Math.abs(o.row-distance)<9&&customObstacleHit(o.mesh)):sphereBox(o.mesh.position.x,o.mesh.userData.roller?.43:.48,-o.row,o.mesh.userData.roller?.43:selected===0?.27:.40,o.mesh.userData.roller?.43:.48,o.mesh.userData.roller?.22:selected===0?.29:.40))) {
        end(false);
        break;
      }
    }
    if(sideDebug&&y<BALL_RADIUS-.12){y=BALL_RADIUS;vy=0;jumpStart=null;}
    if(state==='playing') {
      if(y< BALL_RADIUS-.22)end(false,true);
      else if(distance>=length)end(true);
      
    }
    const percent=Math.min(100,Math.floor(distance/length*100))+'%';
    if(progress.textContent!==percent){progress.textContent=percent;}
  }
  if(state==='celebrating'){
    finishTime+=dt;
    const p=Math.min(1,finishTime/1.65);
    distance=length+3*p;
    x=T.MathUtils.lerp(x,0,Math.min(1,dt*7));
    y=T.MathUtils.lerp(BALL_RADIUS,1.15,p);
    ball.scale.setScalar(Math.max(.001,1-T.MathUtils.smoothstep(p,.65,1)));
    ball.rotation.y+=dt*7;
    ball.rotation.x-=dt*3;
    if(finishTime-dt<.65&&finishTime>=.65)burst(new T.Vector3(x,y,-distance),48,true);
    if(finishTime>=2.1){ball.visible=false;end(true);}
  }
  if(state!=='paused')for(let i=effects.length-1;i>=0;i--){const p=effects[i];p.age+=dt;p.velocity.y-=dt*4;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*5;p.mesh.scale.setScalar(Math.max(.01,1-p.age/p.life));if(p.age>=p.life){scene.remove(p.mesh);effects.splice(i,1);}}
  if(state==='dying') {
    deathTime+=dt;
    deathCamera+=levels[selected].speed*dt*Math.max(0,1-deathTime/.48);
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
  const deadBackground=state==='dying'||state==='ended'&&finishTime===0;
  if(deadBackground)deathAmbient+=dt;
  const visualDistance=distance+(deadBackground?deathAmbient*levels[selected].speed:0);
  const animationTime=state==='menu'?now/1000:visualDistance/levels[selected].speed;
  if(deadBackground){
    for(const laser of lasers)if(Math.abs(laser.row-distance)<48)laser.beam.rotation.z=laserSwing(animationTime*modelSpeed(5),laser.row);
    for(const hammer of hammers)if(Math.abs(hammer.row-distance)<48){
      const angle=hammerSwing(animationTime*modelSpeed(4),hammer.row),prev=hammerSwing((animationTime-dt)*modelSpeed(4),hammer.row);
      hammer.pivot.rotation.z=angle;
      if(Math.abs(hammer.row-distance)<18&&((prev>.18&&angle<=.18)||(prev<Math.PI-.18&&angle>=Math.PI-.18))){atModelSpeed(4,()=>playSound('boom'));shake=Math.max(shake,.23);}
    }
    for(const cannon of themeCannons){
      const initial=(distance-cannon.row)/levels[selected].speed+(selected===1?1.55:2.65);
      const speed=modelSpeed(selected===1?14:11),duration=selected===1?3.2:4.5;
      if(initial*speed>=duration||Math.abs(cannon.row-distance)>18)continue;
      if(initial+deathAmbient<0)continue;
      const firing=cannon.animate(Math.min(duration-.001,(initial+deathAmbient)*speed));
      if(firing&&!cannon.fired){cannon.fired=true;playSound('explosion');}
    }
    for(const o of obstacles)if(Math.abs(o.row-distance)<48){
      if(o.mesh.userData.roller)o.mesh.userData.roller(Math.max(0,(visualDistance-o.row+4)/levels[selected].speed));
      if(o.moving){o.mesh.position.x=o.lane+Math.sin(visualDistance*.7+o.row)*.65;o.mesh.rotation.y=Math.sin(visualDistance*.7+o.row)*.12;}
    }
    for(const gem of gems)if(gem.visible&&Math.abs(gem.position.z+distance)<48){gem.rotation.y=animationTime*3.5;gem.position.y=.55+Math.sin(visualDistance*1.4+gem.position.z)*.12;}
    for(const tile of specialTiles)if(tile.age>=0&&Math.abs(tile.row-distance)<48){
      const age=Math.max(0,(visualDistance-(tile.root.userData.activationDistance??distance))/levels[selected].speed);
      const p=T.MathUtils.smoothstep(age,0,.13);
      if(tile.kind==='move'||tile.kind==='auto')tile.root.position.set(tile.lane+tile.dx*p,0,-tile.row-tile.dz*p);
      else{tile.root.position.y=-.12*age-5.2*age*age;tile.root.rotation.x=age*.48;if(age>1.5)tile.root.visible=false;}
    }
  }
  for(const palm of palms)if(!deadBackground||Math.abs(palm.row-distance)<48)palm.animate(Math.max(0,(visualDistance-palm.row+12)/levels[selected].speed));
  for (const pad of jumpPads) {
    if (pad.root.position.z + distance > 14 || pad.root.position.z + distance < -100) continue;
    atModelSpeed(7,()=>pad.animate((animationTime-pad.hit)*modelSpeed(7)));
  }
  if(state!=='paused')forestAccent*=Math.exp(-dt*7);
  pulseMaterial.emissiveIntensity = 0.35 + Math.sin(animationTime * 5) * 0.2 + (selected===0?forestAccent*.16:0);
  pink.emissiveIntensity = activeTheme === 2 ? 0.65 : 0.12;
  trim.emissiveIntensity = (activeTheme === 2 ? 0.85 + Math.sin(animationTime * 3) * 0.15 : 0) + (selected===0?forestAccent*.14:0);
  for (const [index, chunk] of chunks) {
    chunk.visible=(index+1)*8>=distance-14&&index*8<=distance+(selected===0?48:100);
    if(!chunk.visible)continue;
    if(selected===0)for(const child of chunk.children)if(child.userData.weeklyTheme!==undefined)child.visible=child.userData.weeklyTheme===activeTheme;
    if(selected===0)for(const child of chunk.children){
      if(child.userData.weeklyGate){
        const t=T.MathUtils.clamp((distance-child.userData.gateRow+10)/levels[0].speed,0,2.9);
        child.userData.weeklyGate(t);
      }
      if(child.userData.weeklyAnimate){
        const t=child.userData.weeklyActivation+(visualDistance-child.userData.weeklyCue)/levels[0].speed;
        if(deadBackground&&child.userData.weeklySound==='boom'&&Math.abs(child.userData.weeklyCue-distance)<30){const duration=child.userData.weeklyDuration;const cycle=Math.max(0,t)%duration;child.userData.weeklyAnimate(cycle);if(t>=0&&cycle>=1.42&&cycle-dt<1.42)playSound('boom');continue;}
        child.userData.weeklyAnimate(Math.max(0,Math.min(child.userData.weeklyDuration,t)));
        if(visualDistance<child.userData.weeklyCue)child.userData.weeklySoundPlayed=false;
        else if(!child.userData.weeklySoundPlayed){
          child.userData.weeklySoundPlayed=true;
          if((state==='playing'||deadBackground)&&visualDistance-child.userData.weeklyCue<1&&Math.abs(distance-child.userData.weeklyCue)<18)playSound(child.userData.weeklySound as SoundName);
        }
      }
    }
    for(const child of chunk.children)if(child.userData.portalAnimate)child.userData.portalAnimate(state==='ready'?now/1000:animationTime,state==='celebrating'||state==='ended'&&finishTime>0?Math.min(1,finishTime/.8):0);
  }
  if(portalLaunch&&distance>=2.2)portalLaunch=false;
  const launchProgress=T.MathUtils.clamp(distance/2.2,0,1);
  const portalHeight=portalLaunch?.65*4*launchProgress*(1-launchProgress):0;
  shieldInventory.style.display=state==='menu'&&!menu.hidden&&currentPage==='levels'&&!transitioning?'flex':'none';
  shieldButton.style.display=state==='ready'&&(!debugRun||DEBUG_TOOLS_ENABLED)&&selected!==tutorialIndex?'flex':'none';
  reviveHint.hidden=!(state==='ready'&&usedCheckpoint);
  if(performance.now()<shieldUntil&&state==='playing'){const palette=[0xff6262,0xffd060,0x68e890,0x65baff,0xc58aff];ballSurface.color.setHex(palette[Math.floor(now/300)%palette.length]);}else ballSurface.color.copy(ballMaterial.color);
  ball.position.set(x,state==='ready'&&distance===0?.23:y+portalHeight,-distance);
  shieldRing.visible=shieldActive&&ball.visible&&(state==='ready'||state==='playing'||state==='paused');shieldRing.position.copy(ball.position);shieldRing.rotation.set(Math.PI/2+Math.sin(now*.0018)*.65,now*.0015,Math.PI/5);
  if(state==='ready'||state==='playing')ball.scale.setScalar(state==='ready'&&distance===0?.65:portalLaunch?.65+.35*launchProgress:1);
  const cameraDistance=state==='dying'||state==='ended'?deathCamera:distance;
  if(state==='menu'||state==='ready'||Math.abs(cameraDistance-cameraTrack)>2)cameraTrack=cameraDistance;
  else if(state!=='paused')cameraTrack=T.MathUtils.lerp(cameraTrack,cameraDistance,1-Math.exp(-45*dt));
  if(state!=='paused')shake*=Math.exp(-dt*10);
  const amplitude=state==='paused'?0:Math.min(shake,.075);
  const sx=Math.sin(now*.071)*amplitude,sy=Math.cos(now*.083)*amplitude*.45;
  const finishZoom=state==='celebrating'||(state==='ended'&&finishTime>=2.1)?T.MathUtils.smoothstep(finishTime,0,1.4)*.85:0;
  camera.position.set(sx,4.25+sy-finishZoom*.45,-cameraTrack+4.65-finishZoom);
  camera.lookAt(0,.15,-cameraTrack-5.2+finishZoom);
  if(sideDebug){
    sideForward.set(-Math.sin(sideYaw),0,-Math.cos(sideYaw));sideRight.set(Math.cos(sideYaw),0,-Math.sin(sideYaw));
    const speed=12*dt*(keys.has('shift')?2:1);
    sidePan.addScaledVector(sideForward,speed*(Number(keys.has('w'))-Number(keys.has('s'))));
    sidePan.addScaledVector(sideRight,speed*(Number(keys.has('d'))-Number(keys.has('a'))));
    sidePan.y+=speed*(Number(keys.has('e'))-Number(keys.has('q')));
    sideFocus.set(x,y,-distance).add(sidePan);
    camera.position.set(Math.sin(sideYaw)*Math.cos(sidePitch)*sideZoom,Math.sin(sidePitch)*sideZoom,Math.cos(sideYaw)*Math.cos(sidePitch)*sideZoom).add(sideFocus);
    camera.lookAt(sideFocus);
  }
  sun.position.set(-8,14,-distance+6);
  sun.target.position.set(0,0,-distance-5);
  if (!menu.hidden && (currentPage === 'models'||currentPage==='effects')) { if(viewerOpen)renderPreview(now); }
  else {renderer.render(scene,camera);updateDiamondPopups(dt);}
}
requestAnimationFrame(frame);

type MenuPage = 'home' | 'levels' | 'models' | 'effects' | 'settings' | 'suggestions' | 'leaderboards';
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
const targetPan=new T.Vector3();
let targetOrbit=orbit,targetElevation=elevation,targetZoom=zoom;
let cameraLast=0, pointerX=0,pointerY=0;
previewCanvas.style.touchAction='none';
const modelNames = ['Mini Tree', 'Medium Tree', 'Large Tree', 'Classic Cube', 'Classic Hammer', 'Spotlight', 'Gem', 'Jump Pad', 'Ball', 'Track Tile', 'Mountain', 'Laser Cannon', 'Star', 'Palm Tree', 'Laser Tower', 'Cactus', 'Scorpion', 'Camel Left', 'Camel Right', 'UFO', 'UFO Side Beam Left', 'Space Communication Tower', 'Overhead Gate', 'Static Gate', 'Troll Gate', 'Mini Communication Tower', 'Space Tower', 'Satellite Dish', 'Roller', 'Halloween Iron Gate', 'Pumpkin', 'Ghost', 'Dancing Skeleton', 'Skull & Sword', 'Spooky Tree', 'Gravestone', 'Pumpkin Laser Tower', 'Witch Cauldron','Gingerbread Man','Sweeper','Slasher','Christmas Bell Archway','Christmas Present','Balloon Gift','Christmas Tree','Santa Claus','Snowman','Christmas Pop-Up Gate','Christmas Pop-Up Santa','Mini Spotlight','Light Beam','Crusher','Crusher - Drop','Firework','Start Portal','Finish Portal','Checkpoint','UFO Side Beam Right','Chess Pawn','Chess Rook','Chess Knight','Chess Bishop','Chess Queen','Chess King','Chess Pillar','Chess Royal Guard','Chess Pawn Guard','Chess Royal Arch'];
let previewSoundModel=-1, previewSoundTime=-1;
function previewCue(index:number,from:number,to:number){
  const cues:Record<number,[SoundName,number,number][]>={3:[['movement1',.1,100000]],6:[['pickup',.65,3.2]],7:[['jump',.65,3.2]],13:[['movement1',.15,3.2]],15:[['movement1',.12,3.2],['sharp',.60,3.2]],16:[['jump',.36,3.2],['sharp',1.43,3.2]],17:[['movement1',.25,3.2]],18:[['movement1',.25,3.2]],51:[['boom',2.37,4.8]],52:[['boom',1.42,4.8]]};
  for(const [sound,at,period] of cues[index]??[])if(Math.floor((to-at)/period)>Math.floor((from-at)/period))playSound(sound);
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


















function loadModel(index: number) {
  silentPreviewDepth++;
  try {
  for (const child of [...previewRoot.children]) {
    child.traverse(obj => { if (obj instanceof T.Mesh && obj.geometry !== box && obj.geometry !== ball.geometry) obj.geometry.dispose(); if(obj instanceof T.LineSegments&&obj.userData.spaceEdge)obj.geometry.dispose(); });
    child.userData.disposeEffect?.();previewRoot.remove(child);
  }
  previewSoundModel=index;previewSoundTime=-1;previewSpeed=modelSpeed(index);
  previewAnimation = () => {};
  if(index===67){previewAnimation=makeChessArch(previewRoot,chessArchitecturePalette(libraryTheme)).animate;}
  else if(index===65||index===66){previewAnimation=makeChessGuard(previewRoot,index===66,chessArchitecturePalette(libraryTheme)).animate;}
  else if(index===64){previewAnimation=makeChessPillar(previewRoot,chessArchitecturePalette(libraryTheme)).animate;}
  else if(index>=58&&index<=63){const piece=makeChessPiece(previewRoot,index-58,libraryTheme===15,chessPalette(libraryTheme));previewAnimation=piece.animate;}
  else if(index===56){const gate=makeCheckpointGate([-2,-1,0,1,2],0,0,previewRoot);previewAnimation=gate.userData.animate;}
  else if(index===54||index===55){const portal=makeLevelPortal(previewRoot,index===54?'start':'finish',libraryTheme);if(index===55)portal.position.z=2;previewAnimation=portal.userData.portalAnimate;}
  else if(index===53){const effect=makeFirework(previewRoot);previewAnimation=effect.animate;}
  else if(index===52){const crusher=makeCrusher(previewRoot,'drop');previewAnimation=crusher.animate;}
  else if(index===51){const crusher=makeCrusher(previewRoot);previewAnimation=crusher.animate;}
  else if(index===50){const light=makeLightBeam(previewRoot);previewAnimation=light.animate;}
  else if(index===49){const spotlight=makeMiniSpotlight(previewRoot);previewAnimation=spotlight.animate;}
  else if(index===48){const santa=makeChristmasPopupSanta(previewRoot);previewAnimation=santa.animate;}
  else if(index===47){const popup=makeChristmasPopupGate(previewRoot);previewAnimation=popup.animate;}
  else if(index===46){const snowman=makeSnowman(previewRoot);previewAnimation=snowman.animate;}
  else if(index===45){const santa=makeSantaClaus(previewRoot);previewAnimation=santa.animate;}
  else if(index===44){const tree=makeChristmasTree(previewRoot);previewAnimation=tree.animate;}
  else if(index===43){const gift=makeBalloonGift(previewRoot);previewAnimation=gift.animate;}
  else if(index===42){const present=makeChristmasPresent(previewRoot);previewAnimation=present.animate;}
  else if(index===41){const arch=makeChristmasBellArchway(previewRoot);previewAnimation=arch.animate;}
  else if(index===40){const slasher=makeSlasher(previewRoot);previewAnimation=slasher.animate;}
  else if(index===39){const sweeper=makeSweeper(previewRoot);previewAnimation=sweeper.animate;}
  else if(index===38){const ginger=makeGingerbreadMan(previewRoot);previewAnimation=ginger.animate;}
  else if (index < 3) {const {tree}=[createMiniTree,createMediumTree,createLargeTree][index]();previewRoot.add(tree);previewAnimation=t=>animateTreeRise(tree,t%3.2);}
  else if (index === 3) {const rise=addClassicCube(previewRoot);previewAnimation=t=>rise(t%3.2);}
  else if (index === 4) {
    makeHammer(0, 0, previewRoot);
    const hammer = hammers.pop()!;
    previewAnimation = time => { const old=hammer.pivot.rotation.z;const angle=hammerSwing(time);hammer.pivot.rotation.z=angle;if((old>.18&&angle<=.18)||(old<Math.PI-.18&&angle>=Math.PI-.18))playSound('boom'); };
  } else if (index === 5) {
    makeRotatingLaser(0, 0, previewRoot);
    const laser = lasers.pop()!;
    previewAnimation = time => { const old=laser.beam.rotation.z;const angle=laserSwing(time);laser.beam.rotation.z=angle;if((old<=0&&angle>0)||(old>=0&&angle<0))playSound('laserWoosh'); };
  } else if (index === 6) {
    previewAnimation=makeGem(previewRoot).animate;
  } else if (index === 7) {
    const pad=makeJumpPad(previewRoot);
    previewAnimation=time=>pad.animate(time%3.2-.65);
  } else if (index === 8) makeBallPreview(previewRoot);
  else if (index === 9) {
    makeTrackTile(previewRoot);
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
  else if(index===20||index===57){const crystal=makeSideUfo(previewRoot,index===57);previewAnimation=crystal.animate;}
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
  else if(index===23||index===24){const gate=(index===23?makeStaticGate:makeTrollGate)(previewRoot);previewAnimation=gate.animate;}
  else if(index===22){const gate=makeOverheadGate(previewRoot);previewAnimation=gate.animate;}
  else if(index===21){const tower=makeCommunicationTower(previewRoot);previewAnimation=tower.animate;}
  else makeMountain(previewRoot);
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
  zoom = targetZoom = 1;panOffset.set(0,0,0);targetPan.set(0,0,0);
  document.querySelector('#model-title')!.textContent = modelNames[index];
  document.querySelectorAll('#model-list button').forEach((button, i) => button.classList.toggle('active', i === index));
  } finally {silentPreviewDepth--;}
}
function renderPreview(now: number) {
  const w = previewCanvas.clientWidth, h = previewCanvas.clientHeight;
  if (!w || !h) return;
  const pixelRatio=previewRenderer.getPixelRatio();
  if(previewCanvas.width!==Math.floor(w*pixelRatio)||previewCanvas.height!==Math.floor(h*pixelRatio))previewRenderer.setSize(w,h,false);
  if(previewCamera.aspect!==w/h){previewCamera.aspect=w/h;previewCamera.updateProjectionMatrix();}
  const cameraDt=cameraLast?Math.min(.05,(now-cameraLast)/1000):1/60;cameraLast=now;
  const blend=1-Math.exp(-cameraDt*32);
  orbit=T.MathUtils.lerp(orbit,targetOrbit,blend);elevation=T.MathUtils.lerp(elevation,targetElevation,blend);
  zoom=Math.exp(T.MathUtils.lerp(Math.log(zoom),Math.log(targetZoom),blend));panOffset.lerp(targetPan,blend);
  if (previewPlaying && previewLast) previewTime += Math.min(0.05, (now - previewLast) / 1000)*previewSpeed;
  previewLast = now;
  previewAnimation(previewTime);
  if(previewSoundModel===53&&previewTime>=FIREWORK_DURATION&&previewPlaying){previewPlaying=false;document.querySelector('#toggle-animation')!.textContent='Play animation';}
  if(previewPlaying){syncWoosh(previewSoundModel,previewTime);previewCue(previewSoundModel,previewSoundTime,previewTime);previewSoundTime=previewTime;}
  const center = previewCenter.clone().add(panOffset);
  const radius = modelSize * 1.8 * zoom / Math.min(1, w/h);
  previewCamera.position.set(center.x + Math.sin(orbit)*radius*Math.cos(elevation), center.y + Math.sin(elevation)*radius, center.z + Math.cos(orbit)*radius*Math.cos(elevation));
  previewCamera.lookAt(center);
  previewRenderer.render(previewScene, previewCamera);
}
function switchPage(page: MenuPage) {
  if((page==='models'||page==='effects')&&!adminToolsAllowed)return;
  const changed=currentPage!==page;
  stopLevelMusicPreview();
  if((currentPage==='models'||currentPage==='effects')&&page!==currentPage){stopPreviewSounds();previewPlaying=false;}
  currentPage = page;
  if (page !== 'home') menu.classList.remove('run-summary');
  menu.dataset.current = page;
  previewLast = 0;
  document.querySelectorAll<HTMLElement>('[data-page]').forEach(el => { el.hidden = el.dataset.page !== (page==='effects'?'models':page); });
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach(el => el.classList.toggle('active', el.dataset.tab === page));
  if(changed&&!menu.hidden&&!transitioning&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const visiblePage=document.querySelector<HTMLElement>('[data-page="'+(page==='effects'?'models':page)+'"]');
    if(visiblePage){visiblePage.getAnimations().forEach(a=>a.cancel());visiblePage.animate([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:120,easing:'ease-out'});}
  }
  if (page === 'levels') {renderLevels();void pollReleases();}
  if(page==='suggestions')void loadSuggestions();
  if(page==='leaderboards')void loadRankings();
  if (page === 'models'||page==='effects') {
    applyTheme(libraryTheme);
    showLibrary();
  } else applyTheme(initialLevelTheme(selected));
}
let levelMusicPreview:HTMLAudioElement|null=null;
let levelMusicButton:HTMLButtonElement|null=null;
const menuMusic=new Audio(new URL('sounds/MusicLoop.mp3',document.baseURI).href);
menuMusic.loop=true;menuMusic.preload='auto';
const uiClick=new Audio(new URL('sounds/ClickSound.mp3',document.baseURI).href);
const uiHover=new Audio(new URL('sounds/HoverSound.mp3',document.baseURI).href);
uiClick.volume=.35;uiHover.volume=.18;uiClick.preload=uiHover.preload='auto';
let menuAudioUnlocked=false;
let menuAudioWanted=false;
function syncMenuAudio(){
 const wanted=menuAudioUnlocked&&!document.hidden&&document.hasFocus()&&state==='menu'&&!menu.hidden&&!levelMusicPreview&&!transitioning&&currentPage!=='models'&&currentPage!=='effects';
 menuMusic.volume=forestMusic.volume*.45;
 if(wanted===menuAudioWanted)return;
 menuAudioWanted=wanted;
 if(wanted)void menuMusic.play().catch(()=>{menuAudioWanted=false;menuAudioUnlocked=false;});
 else menuMusic.pause();
}
function uiSound(audio:HTMLAudioElement){audio.currentTime=0;void audio.play().catch(()=>{});}
const uiSelector='button:not(:disabled),a[href],select,input[type=checkbox],[role=button]';
document.addEventListener('pointerover',e=>{
 if(menu.hidden||state!=='menu'||!(e.target instanceof Element))return;
 const control=e.target.closest(uiSelector);
 if(control&&!(e.relatedTarget instanceof Node&&control.contains(e.relatedTarget))&&menuAudioUnlocked)uiSound(uiHover);
});
document.addEventListener('click',e=>{
 menuAudioUnlocked=true;
 if(e.target instanceof Element&&e.target.closest(uiSelector)&&!menu.hidden&&state==='menu')uiSound(uiClick);
 syncMenuAudio();
},true);
document.addEventListener('keydown',()=>{menuAudioUnlocked=true;syncMenuAudio();});
new MutationObserver(syncMenuAudio).observe(menu,{attributes:true,attributeFilter:['hidden']});

function stopLevelMusicPreview(){
  if(levelMusicPreview){levelMusicPreview.pause();levelMusicPreview.currentTime=0;levelMusicPreview=null;}
  if(levelMusicButton){levelMusicButton.classList.remove('is-playing');levelMusicButton.setAttribute('aria-pressed','false');levelMusicButton.setAttribute('aria-label','Play level music');levelMusicButton=null;}
  syncMenuAudio();
}
let levelCarouselIndex=0;
let activeReleaseSlide='tutorial';
function renderLevels() {
  stopLevelMusicPreview();
  renderedReleaseSignature=releaseSignature();
  const list = document.querySelector<HTMLElement>('#level-list')!;
  list.replaceChildren();
  const entries:{id:string;index:number;release?:PublicRelease}[]=[{id:'tutorial',index:tutorialIndex},{id:'forest',index:weeklyLevelIndex},...currentReleases().filter(r=>!releaseFeedError||!r.early_access||Date.parse(r.teaser_at)<=releaseNow()).map(r=>releaseFeedError&&r.early_access?{...r,early_access:false,card:Date.parse(r.reveal_at)<=releaseNow()?r.card:null}:r).map(r=>({id:r.id,index:levels.findIndex((_,i)=>levelIdentity(i)===r.card?.level_key),release:r}))];
  const viewport=document.createElement('div');viewport.className='level-carousel';
  const track=document.createElement('div');track.className='level-carousel-track';track.style.width=(entries.length*100)+'%';viewport.append(track);
  const counter=document.createElement('div');counter.className='level-carousel-counter';
  const prev=document.createElement('button');prev.className='level-carousel-arrow previous';prev.textContent='‹';prev.setAttribute('aria-label','Previous level');
  const forward=document.createElement('button');forward.className='level-carousel-arrow forward';forward.textContent='›';forward.setAttribute('aria-label','Next level');
  list.append(viewport,prev,forward,counter);
  const ratingPanels:HTMLElement[]=[];
  const setIndex=(index:number,animate=true)=>{
    levelCarouselIndex=Math.max(0,Math.min(entries.length-1,index));activeReleaseSlide=entries[levelCarouselIndex].id;
    track.style.transitionDuration=animate?'360ms':'0ms';
    track.style.transform='translateX(-'+levelCarouselIndex*100/entries.length+'%)';
    counter.textContent=String(levelCarouselIndex+1).padStart(2,'0')+' / '+String(entries.length).padStart(2,'0');
    prev.disabled=levelCarouselIndex===0;forward.disabled=levelCarouselIndex===entries.length-1;
    prev.hidden=forward.hidden=entries.length===1;
    menu.classList.toggle('upcoming-level-background',!!entries[levelCarouselIndex].release);menu.classList.toggle('tutorial-level-background',entries[levelCarouselIndex].id==='tutorial');
    ratingPanels.forEach(panel=>panel.hidden=panel.dataset.slide!==activeReleaseSlide);
    menu.classList.toggle('space-level-background',!!entries[levelCarouselIndex].release?.card&&entries[levelCarouselIndex].release?.card?.title.toLowerCase()==='space');
    stopLevelMusicPreview();
  };
  prev.onclick=()=>setIndex(levelCarouselIndex-1);forward.onclick=()=>setIndex(levelCarouselIndex+1);
  let wheelAt=0;viewport.onwheel=e=>{if(Math.abs(e.deltaX)+Math.abs(e.deltaY)<8)return;e.preventDefault();if(performance.now()-wheelAt<450)return;wheelAt=performance.now();setIndex(levelCarouselIndex+Math.sign(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY));};
  let touchX=0;viewport.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;},{passive:true});viewport.addEventListener('touchend',e=>{const delta=touchX-e.changedTouches[0].clientX;if(Math.abs(delta)>45)setIndex(levelCarouselIndex+Math.sign(delta));});
  const timer=(label:string,at:string)=>{
    const box=document.createElement('div');box.className='upcoming-reveal';
    const caption=document.createElement('span');caption.className='upcoming-reveal-label';caption.textContent=label;
    const countdown=document.createElement('strong');countdown.className='upcoming-reveal-timer';countdown.dataset.releaseClock=at;countdown.textContent=formatCountdown(at,releaseNow());
    box.append(caption,countdown);return box;
  };
  for(const entry of entries){
    const {index,release}=entry;
    const slide=document.createElement('div');slide.className='level-carousel-slide';slide.style.width=100/entries.length+'%';track.append(slide);
    const wrapper=document.createElement('div');wrapper.className='weekly-card-wrap';slide.append(wrapper);
    const key=entry.id==='tutorial'?'Tutorial':release?.card?.level_key||'Forest';const customKey=isCustomKey(key);
    const playable=!release||(canPlayRelease(release)&&(index>0||customKey));
    const revealed=!!release?.card&&(release.stage==='revealed'||release.stage==='released'||release.early_access);
    const card=document.createElement(playable?'button':'div');card.className='level-entry'+(playable&&index===selected?' active':'')+(!playable?' upcoming-card':'');wrapper.append(card);
    const name=document.createElement('strong');name.className='weekly-name';name.textContent=release?(revealed?release.card!.title:'COMING SOON'):levels[index].name;
    const art=document.createElement('div');art.className='level-art has-cover';card.append(name,art);
    if(!release||revealed){
      const image=new Image();image.alt=name.textContent+' level cover';image.decoding='async';image.src=entry.id==='tutorial'?new URL('Levelcovers/Tutorial-v2.svg',document.baseURI).href:coverFallback(customKey?(release?.card?.title||'Space'):(release?.card?.level_key||levels[index].name));art.append(image);
      if(release)void releaseCover(releaseRequest,release).then(cover=>{if(cover)image.src=cover;});
    }else{art.classList.add('upcoming-art');const mark=document.createElement('span');mark.textContent='?';art.append(mark);}
    if(!playable){
      const caption=document.createElement('div');caption.className='upcoming-caption';caption.textContent=revealed?'COMING SOON':'NEW LEVEL';card.append(caption);
      if(revealed&&release!.card?.description){const desc=document.createElement('p');desc.className='release-description';desc.textContent=release!.card.description;card.append(desc);}
      if(release!.stage==='countdown')card.append(timer('LEVEL CARD REVEALED IN',release!.reveal_at));
      else if(release!.stage==='revealed')card.append(timer('LEVEL RELEASES IN',release!.release_at));
      else if(release!.stage==='released'){const locked=document.createElement('strong');locked.textContent='GAMEPLAY COMING SOON';locked.className='upcoming-caption';card.append(locked);}
      continue;
    }
    if(entry.id==='tutorial'){const caption=document.createElement('div');caption.className='weekly-score';caption.textContent='Leer de basis';card.append(caption);card.onclick=()=>{try{localStorage.setItem('rollscape-tutorial-guide-v1','1');}catch{}void enterLevel(index,card);};continue;}
    if(release?.early_access){
      const badge=document.createElement('strong');badge.className='weekly-score';badge.style.color='#ffe49a';badge.textContent='EARLY ACCESS';card.append(badge);
      const hint=document.createElement('small');hint.className='release-description';hint.textContent='Preview · progress is not ranked';card.append(hint);
      card.onclick=async()=>{if(card.dataset.loading)return;card.dataset.loading='true';try{if(customKey){const build=await fetchCustomBuild(releaseRequest,key);await enterLevel(registerCustomLevel(build),card);}else await enterLevel(index,card);}catch{void pollReleases(true);}finally{delete card.dataset.loading;}};
      continue;
    }
    let saved=0,diamonds=0;const storageKey=customKey?key:String(index);try{saved=Number(localStorage.getItem('rollscape-best-'+storageKey))||0;diamonds=Number(localStorage.getItem('rollscape-diamonds-'+storageKey))||0;}catch{}
    const score=document.createElement('div');score.className='weekly-score';score.textContent=saved+'%';
    const gems=document.createElement('div');gems.className='weekly-diamonds';gems.innerHTML='<svg viewBox="0 0 32 28" aria-hidden="true"><path fill="currentColor" d="M7 1h18l7 9-16 18L0 10z"/><path fill="none" stroke="#17465e" stroke-width="1.5" d="M0 10h32M7 1l4 9 5 18 5-18 4-9M11 10l5-9 5 9"/></svg><span>'+diamonds+'<small>'+(customKey?(customDocs.has(index)?'/'+customStats(customDocs.get(index)!.definition).gems:''):'/20')+'</small></span>';card.append(score,gems);
    if(customKey)void fetchCustomBuild(releaseRequest,key).then(build=>{const small=gems.querySelector('small');if(small)small.textContent='/'+customStats(build.definition).gems;}).catch(()=>{});
    card.onclick=async()=>{if(!customKey){void enterLevel(index,card);return;}if(card.dataset.loading)return;card.dataset.loading='true';try{const build=await fetchCustomBuild(releaseRequest,key);const i=registerCustomLevel(build);await enterLevel(i,card);}catch(e){alert(e instanceof Error?e.message:String(e));}finally{delete card.dataset.loading;}};
    if(!release){
      const forestTimer=document.createElement('div');forestTimer.id='forest-release-timer';forestTimer.style.cssText='display:none;align-items:center;justify-content:center;gap:8px;margin:10px auto 0;color:#bceee8;font-size:12px;font-weight:700;letter-spacing:.08em';
      const label=document.createElement('span');label.textContent='NEW LEVEL IN';const clock=document.createElement('span');clock.style.cssText='color:#ffe49a;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap';forestTimer.append(label,clock);card.append(forestTimer);
    }
    const cd=document.createElement('button');cd.type='button';cd.className='level-music-button';cd.setAttribute('aria-label','Play level music');cd.setAttribute('aria-pressed','false');cd.title='Preview level music';
    cd.innerHTML='<span class="music-disc" aria-hidden="true"><svg viewBox="0 0 48 48" width="100%" height="100%"><circle cx="24" cy="24" r="22" fill="#c1ccce"/><circle cx="24" cy="24" r="9" fill="#19333c"/><circle cx="24" cy="24" r="3" fill="#c1ccce"/><g fill="none" stroke="#60767c" stroke-width="1.5" stroke-linecap="round"><path d="M31 7a19 19 0 0 1 10 10M29 11a15 15 0 0 1 8 8M28 15a10 10 0 0 1 5 5M17 41A19 19 0 0 1 7 31M19 37a15 15 0 0 1-8-8M20 33a10 10 0 0 1-5-5"/></g></svg></span><span class="music-note note-one" aria-hidden="true">♪</span><span class="music-note note-two" aria-hidden="true">♫</span>';
    cd.onclick=async()=>{
      if(levelMusicButton===cd){stopLevelMusicPreview();return;}
      stopLevelMusicPreview();
      let track=forestTrack;
      if(customKey){try{const build=await fetchCustomBuild(releaseRequest,key);const url=musicUrl(build.definition.music,document.baseURI);if(!url||activeReleaseSlide!==entry.id||!cd.isConnected)return;track=url;}catch{return;}}
      else if(release)return;
      const audio=new Audio(track);audio.volume=forestMusic.volume;
      levelMusicPreview=audio;syncMenuAudio();levelMusicButton=cd;cd.classList.add('is-playing');cd.setAttribute('aria-pressed','true');cd.setAttribute('aria-label','Stop level music');
      audio.onended=()=>{if(levelMusicPreview===audio)stopLevelMusicPreview();};
      void audio.play().catch(()=>{if(levelMusicPreview===audio)stopLevelMusicPreview();});
    };

      if(!release||customKey)wrapper.append(cd);
    const rating=mountWeeklyRating(key);rating.classList.add('level-rating-corner');rating.dataset.slide=entry.id;ratingPanels.push(rating);list.append(rating);
    const star=document.createElement('div');star.style.cssText='color:#ffd66b;font-weight:800;text-align:center;margin:8px';star.textContent='★ — Perfect Runs';slide.append(star);void perfectCount(key).then(n=>{star.textContent='★ '+n+' Perfect Runs';}).catch(()=>{star.textContent='★ Perfect Runs unavailable';});
  }
  const status=document.createElement('small');status.className='release-feed-status';
  if(!releaseFeedReady)status.textContent=releaseFeedError?'Release schedule unavailable. Retrying…':'Loading releases…';
  else if(releaseFeedError)status.textContent='Release schedule offline. Retrying…';
  if(status.textContent)list.append(status);
  const preserved=entries.findIndex(e=>e.id===activeReleaseSlide);
  setIndex(preserved<0?0:preserved,false);updateWeeklyClock();
  try{if(activeTestScene==='tutorial'||(tutorialGuideEligible&&!localStorage.getItem('rollscape-tutorial-guide-v1'))){const guide=document.createElement('div');guide.className='tutorial-menu-guide';guide.innerHTML='<strong>↑ Probeer eerst de tutorial!</strong><p>Leer de besturing en obstakels kennen voordat je andere levels speelt.</p><button>Decline</button>';guide.querySelector('button')!.onclick=()=>{if(activeTestScene==='tutorial'){guide.remove();return;}localStorage.setItem('rollscape-tutorial-guide-v1','1');guide.remove();};list.append(guide);}}catch{}
}
window.setInterval(()=>{
  updateWeeklyClock();
  if(document.hidden)return;
  const boundary=currentReleases().some(r=>stageAt(r,releaseNow())!==r.stage);
  if(Date.now()-lastReleasePoll>=(boundary||earlyAccessRun||currentReleases().some(r=>r.early_access)?5000:15000))void pollReleases();
},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void pollReleases(true);});
const library=document.querySelector<HTMLElement>('#model-list')!;
const viewer=document.querySelector<HTMLElement>('#model-viewer')!;
const themePanel=document.querySelector<HTMLElement>('#theme-panel')!;
const controls=document.querySelector<HTMLElement>('#viewer-controls')!;
const speedPanel=document.createElement('div');speedPanel.className='model-speed-panel';
speedPanel.innerHTML='<label for="model-speed">Animation speed <output id="model-speed-value">1.00×</output></label><input id="model-speed" type="range" min="0.25" max="3" step="0.05" value="1"><button type="button" id="save-model-speed">Save Speed</button><button type="button" id="reset-model-speed">Reset Speed</button><span id="model-speed-status" role="status"></span>';
controls.append(speedPanel);
const speedInput=speedPanel.querySelector<HTMLInputElement>('input')!;
const speedValue=speedPanel.querySelector<HTMLOutputElement>('output')!;
const speedStatus=speedPanel.querySelector<HTMLElement>('#model-speed-status')!;
function updateSpeedUI(){speedInput.value=String(previewSpeed);speedValue.value=previewSpeed.toFixed(2)+'×';speedStatus.textContent='';}
speedInput.oninput=()=>{previewSpeed=Number(speedInput.value);speedValue.value=previewSpeed.toFixed(2)+'×';speedStatus.textContent='Unsaved';for(const pool of soundPool.values())for(const audio of pool)if(!audio.paused)audio.playbackRate=previewSpeed;if(wooshLoop)wooshLoop.playbackRate=previewSpeed;};
function saveSpeed(){if(previewSoundModel<0)return;modelSpeeds[String(previewSoundModel)]=previewSpeed;try{localStorage.setItem(modelSpeedKey,JSON.stringify(modelSpeeds));speedStatus.textContent='Saved';}catch{speedStatus.textContent='Saved for this session';}}
speedPanel.querySelector<HTMLButtonElement>('#save-model-speed')!.onclick=saveSpeed;
speedPanel.querySelector<HTMLButtonElement>('#reset-model-speed')!.onclick=()=>{previewSpeed=1;updateSpeedUI();saveSpeed();for(const pool of soundPool.values())for(const audio of pool)if(!audio.paused)audio.playbackRate=1;if(wooshLoop)wooshLoop.playbackRate=1;};
const back=document.querySelector<HTMLButtonElement>('#model-back')!;
const thumbCanvas=document.createElement('canvas');
const thumbRenderer=new T.WebGLRenderer({canvas:thumbCanvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
thumbRenderer.setSize(300,190,false);
const thumbCamera=new T.PerspectiveCamera(42,300/190,.01,1000);
const thumbPose=[.8,.8,.8,.8,.4,.4,.4,0,0,0,0,0,1.3,1,1.2,1.4,1.6,1.8,1.8,1.65,1.45,1.25,1.8,0,0,1.2,0,1.2,.65];
let galleryGeneration=0;
let modelCategory='General';
const modelGroups:Record<string,number[]>={'Level Build':[54,55,56],General:[3,4,5,6,7,8,9,11,12,22,23,24,28,39,40,49,50,51,52],Forest:[0,1,2,10],Desert:[13,14,15,16,17,18],Seaworld:[],Space:[19,20,57,21,25,26,27],Halloween:[29,30,31,32,33,34,35,36,37],Christmas:[38,41,42,43,44,45,46,47,48],Chess:[58,59,60,61,62,63,64,65,66,67]};
const thumbnailCache=new Map<string,string>();
const categoryBar=document.createElement('div');categoryBar.className='model-categories';library.before(categoryBar);
const galleryStatus=document.createElement('div');galleryStatus.className='gallery-status';library.before(galleryStatus);
const search=document.querySelector<HTMLInputElement>('#model-search')!;
for(const category of Object.keys(modelGroups)){
 const button=document.createElement('button');button.textContent=category;button.dataset.category=category;
 button.onclick=()=>{modelCategory=category;search.value='';showLibrary();};categoryBar.append(button);
}
function showLibrary(){
 stopPreviewSounds();viewerOpen=false;previewPlaying=false;viewer.hidden=true;controls.hidden=true;back.hidden=true;library.hidden=false;search.hidden=false;categoryBar.hidden=currentPage==='effects';galleryStatus.hidden=false;
 document.querySelector('#model-title')!.textContent=currentPage==='effects'?'Effects Library':'Model Library';
 const generation=++galleryGeneration;
 const q=search.value.trim().toLowerCase();
 const indices=(currentPage==='effects'?[53]:q?modelNames.map((_,i)=>i).filter(i=>i!==53):modelGroups[modelCategory]??[]).filter(i=>modelNames[i].toLowerCase().includes(q));
 categoryBar.querySelectorAll('button').forEach(button=>button.classList.toggle('active',button.dataset.category===modelCategory&&!q));
 galleryStatus.textContent=currentPage==='effects'?indices.length+' effect'+(indices.length===1?'':'s'):(q?'Search results':modelCategory)+' · '+indices.length+' models';
 library.replaceChildren();
 if(!indices.length){const empty=document.createElement('p');empty.className='gallery-empty';empty.textContent=q?'No matching models.':'New models coming soon.';library.append(empty);return;}
 const pending:{index:number;img:HTMLImageElement;key:string}[]=[];
 for(const index of indices){
 const name=modelNames[index],key=libraryTheme+':'+index;
 const button=document.createElement('button');button.className='model-card';
 const img=document.createElement('img');img.alt=name;img.decoding='async';
 const cached=thumbnailCache.get(key);if(cached)img.src=cached;else pending.push({index,img,key});
 const label=document.createElement('strong');label.textContent=name;button.append(img,label);
 button.onclick=()=>{galleryGeneration++;viewerOpen=true;library.hidden=true;search.hidden=true;categoryBar.hidden=true;galleryStatus.hidden=true;viewer.hidden=false;controls.hidden=false;back.hidden=false;themePanel.hidden=true;loadModel(index);updateSpeedUI();previewPlaying=true;previewLast=0;document.querySelector('#toggle-animation')!.textContent='Pause animation';document.querySelector('#model-title')!.textContent=name;};
 library.append(button);
 }
 function batch(){
 if(generation!==galleryGeneration||viewerOpen||(currentPage!=='models'&&currentPage!=='effects')||!pending.length)return;
 const {index,img,key}=pending.shift()!;
 silentPreviewDepth++;
 try{
 loadModel(index);previewAnimation(index===53?1.55:index===48?1:index===47?1:index===43?2:index===38?1.2:index===37?2:index===36?.45:index===34?.8:index===32?1.2:(index===57||index===20?1.45:thumbPose[index]??0));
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
const themeImages:Record<number,string>={0:'forest-background.svg',4:'desert-background.svg',6:'Tsunami.webp',7:'Purpur_Waters_BG.webp',8:'AlienPlanet.webp',9:'Alien_Territory_BG.webp',10:'Skeleton_Night.webp',11:'Hurricane_Night.webp',12:'Evening_Christmas2.webp',13:'Christmas2.webp',14:'chesswhite.jpeg',15:'chessblack.jpeg'};
themeLevels.forEach((theme,index)=>{
  const button=document.createElement('button');button.className='theme-card';
  const swatch=document.createElement('span');swatch.style.background=themeImages[index]?'url("'+new URL(themeImages[index],document.baseURI).href+'") center/cover':'linear-gradient(#'+theme.sky.toString(16).padStart(6,'0')+',#'+theme.colors[0].toString(16).padStart(6,'0')+')';
  const name=document.createElement('strong');name.textContent=theme.name;button.append(swatch,name);
  button.onclick=()=>{libraryTheme=index;applyTheme(index);themePanel.hidden=true;document.querySelector('#theme-open')!.textContent=theme.name;if(!viewerOpen)showLibrary();else {if(previewSoundModel===54||previewSoundModel===55||(previewSoundModel>=58&&previewSoundModel<=67))loadModel(previewSoundModel);styleSpacePreview();silentPreviewDepth++;try{previewAnimation(previewTime);}finally{silentPreviewDepth--;}}};
  button.dataset.theme=String(index);themePanel.append(button);
});
const themeButton=document.querySelector<HTMLButtonElement>('#theme-open')!;
themeButton.setAttribute('aria-haspopup','true');
function positionThemeMenu(){const rect=themeButton.getBoundingClientRect();const width=Math.min(300,window.innerWidth-24);themePanel.style.width=width+'px';themePanel.style.left=Math.max(12,Math.min(rect.right-width,window.innerWidth-width-12))+'px';themePanel.style.top=(rect.bottom+7)+'px';themePanel.style.maxHeight=Math.max(80,Math.min(340,window.innerHeight-rect.bottom-19))+'px';}
themeButton.onclick=()=>{themePanel.hidden=!themePanel.hidden;if(!themePanel.hidden)positionThemeMenu();themePanel.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.classList.toggle('active',Number(b.dataset.theme)===libraryTheme));};
document.addEventListener('pointerdown',e=>{if(!themePanel.hidden&&!themePanel.contains(e.target as Node)&&!themeButton.contains(e.target as Node))themePanel.hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!themePanel.hidden){themePanel.hidden=true;themeButton.focus();}});
window.addEventListener('resize',()=>{if(!themePanel.hidden)positionThemeMenu();});
const modelsTab=document.querySelector<HTMLButtonElement>('[data-tab="models"]');
const effectsTab=document.querySelector<HTMLButtonElement>('[data-tab="effects"]');
const settingsTab=document.createElement('button');settingsTab.dataset.tab='settings';settingsTab.innerHTML='<span aria-hidden="true">⚙</span><span>Settings</span>';
if(modelsTab)modelsTab.before(settingsTab);
let adminToolsAllowed=false;
modelsTab?.remove();effectsTab?.remove();
const settingsPage=document.createElement('section');settingsPage.dataset.page='settings';settingsPage.hidden=true;settingsPage.className='settings-screen';
settingsPage.innerHTML=`<div class="settings-heading"><div><h2>Settings</h2><p>Make RollScape your own.</p></div><span class="settings-saved">✓ Automatically saved</span></div><div class="settings-grid"><div class="settings-group"><h3><span aria-hidden="true">⌘</span> Controls</h3><p>Fine-tune how your ball responds.</p><label for="control-sensitivity">Mouse sensitivity <output id="control-value"></output></label><input id="control-sensitivity" type="range" min="0.4" max="2.5" step="0.05"><div class="settings-range-labels"><span>Precise</span><span>Fast</span></div><div class="key-guide"><span><kbd>A</kbd> <kbd>D</kbd> Move</span><span><kbd>←</kbd> <kbd>→</kbd> Move</span></div></div><div class="settings-group"><h3><span aria-hidden="true">♫</span> Audio</h3><p>Adjust your soundtrack volume.</p><label for="music-volume">Music volume <output id="music-value"></output></label><input id="music-volume" type="range" min="0" max="100" step="1"><div class="settings-range-labels"><span>Muted</span><span>Full volume</span></div></div><div class="settings-group settings-graphics"><h3><span aria-hidden="true">◇</span> Graphics</h3><label for="adaptive-quality"><span>Automatic resolution<small>Adjusts rendering quality when performance drops.</small></span><input id="adaptive-quality" type="checkbox" role="switch"></label></div></div><div class="settings-footer"><div><strong>Restore settings</strong><p>Return all preferences to their original values.</p></div><button id="control-reset">Restore defaults</button></div><div class="somtoday-note"><div class="somtoday-note-title">Somtoday Mod CE</div><p>Dit spel is onderdeel van Somtoday Mod CE.</p><p>Heb je een idee of suggestie? Plaats deze dan hier in de game via het tabblad <strong>Suggesties</strong>, en niet op het ideeënbord van Somtoday Mod CE.</p></div>`;
const settingsStyle=document.createElement('style');settingsStyle.textContent=`
.settings-screen:not([hidden]){display:block!important;width:min(960px,94vw)!important;box-sizing:border-box;padding:18px 20px 30px!important;scrollbar-width:thin;scrollbar-color:#587b86 transparent}
.settings-screen .settings-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:22px;text-align:left}
.settings-screen .settings-heading h2{font-size:32px;margin:0 0 4px;letter-spacing:-.8px}
.settings-screen p{font-size:13px;line-height:1.5;color:#a8c0ce;margin:4px 0 16px}
.settings-saved{font-size:12px;color:#b9dfad}
.settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.settings-screen .settings-group{margin:0!important;padding:20px!important;border-radius:14px!important;background:#193747!important;border:1px solid #ffffff15!important;min-width:0;text-align:left}
.settings-screen .settings-group h3{display:flex;align-items:center;gap:10px;font-size:17px!important;text-transform:none!important;letter-spacing:0!important;color:#e5f1f7;margin:0 0 8px}
.settings-screen .settings-group h3 span{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#a9df811a;color:#b9ed91}
.settings-screen .settings-group label{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px}
.settings-screen output{background:#a9df811a;color:#b9ed91;padding:4px 9px;border-radius:6px;font-size:13px}
.settings-screen input[type=range]{appearance:none;width:100%;height:6px;border:0;border-radius:8px;background:#355463;margin:18px 0 8px;accent-color:#b9ed91}
.settings-screen input[type=range]::-webkit-slider-thumb{appearance:none;width:17px;height:17px;border-radius:50%;background:#b9ed91;border:2px solid #d5f6b9;cursor:pointer}
.settings-screen input[type=range]::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:#b9ed91;border:2px solid #d5f6b9;cursor:pointer}
.settings-range-labels{display:flex;justify-content:space-between;color:#91acba;font-size:11px}
.settings-screen .key-guide{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px;font-size:12px}
.settings-graphics{grid-column:1/-1}
.settings-graphics label small{display:block;font-weight:400;color:#a8c0ce;font-size:12px;margin-top:4px}
.settings-screen #adaptive-quality{appearance:none;flex:none;width:44px;height:25px;border:0;border-radius:20px;background:#46606e;position:relative;cursor:pointer;margin:0}
.settings-screen #adaptive-quality:checked{background:#a9df81}
.settings-screen #adaptive-quality:before{content:'';position:absolute;left:3px;top:3px;width:19px;height:19px;border-radius:50%;background:white;transition:transform .18s}
.settings-screen #adaptive-quality:checked:before{transform:translateX(19px);background:#193747}
.settings-screen :is(input,button):focus-visible{outline:2px solid #b9ed91;outline-offset:4px}
.settings-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:16px 0;padding:16px 0;border-bottom:1px solid #ffffff15;text-align:left}
.settings-footer p{margin:4px 0 0}
.settings-screen #control-reset{width:auto!important;margin:0!important;padding:10px 14px!important;border-radius:8px;background:#ffffff09;color:#dcebf2;border:1px solid #ffffff24;font-size:13px}
.settings-screen .somtoday-note{padding:14px!important;border-radius:10px!important;text-align:left}
.settings-screen .somtoday-note p{margin:4px 0;font-size:12px}
@media(max-width:700px){.settings-grid{grid-template-columns:minmax(0,1fr)}.settings-screen .settings-group{padding:15px!important}.settings-footer{flex-wrap:wrap}}
`;document.head.append(settingsStyle);
menu.append(settingsPage);
const suggestionsTab=document.createElement('button');suggestionsTab.dataset.tab='suggestions';suggestionsTab.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7l-1 1H9z"/></svg><span>Suggestions</span>';settingsTab.after(suggestionsTab);
const suggestionsPage=document.createElement('section');suggestionsPage.dataset.page='suggestions';suggestionsPage.className='community-page';suggestionsPage.hidden=true;menu.append(suggestionsPage);
const loadSuggestions=mountSuggestions(suggestionsPage);suggestionsTab.onclick=()=>switchPage('suggestions');
const rankTab=document.createElement('button');rankTab.dataset.tab='leaderboards';rankTab.innerHTML='<span aria-hidden="true">★</span><span>Leaderboards</span>';document.querySelector('[data-tab="levels"]')?.after(rankTab);rankTab.onclick=()=>switchPage('leaderboards');
const rankPage=document.createElement('section');rankPage.dataset.page='leaderboards';rankPage.className='community-page';rankPage.hidden=true;menu.append(rankPage);const loadRankings=mountRankings(rankPage);
const controlSlider=settingsPage.querySelector<HTMLInputElement>('#control-sensitivity')!;
const controlValue=settingsPage.querySelector('#control-value')!;
function syncControl(){controlSlider.value=String(sensitivity);controlValue.textContent=sensitivity.toFixed(2)+'×';try{localStorage.setItem('rollscape-sensitivity',String(sensitivity));}catch{}}
controlSlider.oninput=()=>{sensitivity=Number(controlSlider.value);syncControl();};
const musicSlider=settingsPage.querySelector<HTMLInputElement>('#music-volume')!;
const musicValue=settingsPage.querySelector<HTMLOutputElement>('#music-value')!;
const qualityToggle=settingsPage.querySelector<HTMLInputElement>('#adaptive-quality')!;
try{const saved=localStorage.getItem('rollscape-music');if(saved!==null)forestMusic.volume=T.MathUtils.clamp(Number(saved)||0,0,1);adaptiveQuality=localStorage.getItem('rollscape-adaptive')!=='false';}catch{}
function syncOptions(){musicSlider.value=String(Math.round(forestMusic.volume*100));musicValue.textContent=musicSlider.value+'%';qualityToggle.checked=adaptiveQuality;try{localStorage.setItem('rollscape-music',String(forestMusic.volume));localStorage.setItem('rollscape-adaptive',String(adaptiveQuality));}catch{}}
musicSlider.oninput=()=>{forestMusic.volume=Number(musicSlider.value)/100;syncMenuAudio();syncOptions();};
qualityToggle.onchange=()=>{adaptiveQuality=qualityToggle.checked;if(!adaptiveQuality){renderScale=Math.min(devicePixelRatio,2);renderer.setPixelRatio(renderScale);}syncOptions();};
settingsPage.querySelector<HTMLButtonElement>('#control-reset')!.onclick=()=>{sensitivity=1;forestMusic.volume=.65;syncMenuAudio();adaptiveQuality=true;syncControl();syncOptions();};syncControl();syncOptions();
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(button => button.onclick = () => {if(!transitioning&&state==='menu'&&currentPage!==button.dataset.tab)switchPage(button.dataset.tab as MenuPage);});
let dragButton=-1;
previewCanvas.oncontextmenu=e=>e.preventDefault();
previewCanvas.onpointerdown=e=>{if(e.button!==0&&e.button!==2)return;dragButton=e.shiftKey?2:e.button;pointerX=e.clientX;pointerY=e.clientY;previewCanvas.setPointerCapture(e.pointerId);};
previewCanvas.onpointerup=previewCanvas.onpointercancel=()=>{dragButton=-1;};
previewCanvas.onpointermove=e=>{
  if(!previewCanvas.hasPointerCapture(e.pointerId))return;
  const dx=e.clientX-pointerX,dy=e.clientY-pointerY;pointerX=e.clientX;pointerY=e.clientY;
  if(dragButton===0){targetOrbit-=dx*.014;targetElevation=T.MathUtils.clamp(targetElevation+dy*.014,-1.55,1.55);}
  if(dragButton===2){const right=new T.Vector3(1,0,0).applyQuaternion(previewCamera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(previewCamera.quaternion);const scale=modelSize*zoom/Math.max(1,previewCanvas.clientHeight)*2;targetPan.addScaledVector(right,-dx*scale*1.35).addScaledVector(up,dy*scale*1.35);}
};
previewCanvas.addEventListener('wheel',e=>{e.preventDefault();const unit=e.deltaMode===1?16:e.deltaMode===2?previewCanvas.clientHeight:1;const dy=T.MathUtils.clamp(e.deltaY*unit,-180,180);if(e.shiftKey){const right=new T.Vector3(1,0,0).applyQuaternion(previewCamera.quaternion);const up=new T.Vector3(0,1,0).applyQuaternion(previewCamera.quaternion);const scale=modelSize*targetZoom/Math.max(1,previewCanvas.clientHeight)*2;targetPan.addScaledVector(right,-e.deltaX*unit*scale).addScaledVector(up,dy*scale);}else{targetZoom=T.MathUtils.clamp(targetZoom*Math.exp(dy*(e.ctrlKey?.009:.004)),.008,150);}}, {passive:false});
document.querySelector<HTMLButtonElement>('#reset-view')!.onclick=()=>{targetOrbit=.65;targetElevation=.35;targetZoom=1;targetPan.set(0,0,0);};
switchPage('home');
menu.hidden=false;
void pollReleases(true);
if(!createTestToken&&!new URLSearchParams(location.search).has('createThumbnails'))void trackGameOpen();
const changelogButton=document.createElement('button');changelogButton.id='open-changelog';changelogButton.textContent='Bekijk wijzigingen';changelogButton.onclick=()=>void openChangelog().catch(console.warn);settingsPage.querySelector('.somtoday-note')?.append(changelogButton);
const splash=document.querySelector<HTMLElement>('#startup-splash');
if(splash){const delay=Math.max(0,2720-performance.now());window.setTimeout(()=>{splash.classList.add('startup-done');window.setTimeout(()=>{splash.remove();if(!createTestToken&&!new URLSearchParams(location.search).has('createThumbnails'))void (async()=>{const scene=await consumeTestScene();if(scene==='tutorial'){activeReleaseSlide='tutorial';switchPage('levels');}else if(scene==='banned')switchPage('leaderboards');else if(scene==='changelog')await openChangelog(false,true);else await openChangelog(true);})().catch(console.warn);},280);},delay);}
function exitCreateTest(){window.close();setTimeout(()=>location.assign(new URL('admin/?tab=create',document.baseURI).href),150);}
if(createTestToken)void (async()=>{
 try{
  if(!await adminVerification)throw Error('Admin access required.');
  if(!/^[a-f0-9-]{36}$/.test(createTestToken))throw Error('Invalid test session.');
  const key=CUSTOM_TEST_KEY+':'+createTestToken,raw=localStorage.getItem(key);localStorage.removeItem(key);
  if(!raw)throw Error('Test session expired. Open Test from Create again.');
  const p=JSON.parse(raw) as TestPayload&{created:number};validateDocument(p.definition,true);
  if(!Number.isFinite(p.created)||Date.now()-p.created>120000||typeof p.name!=='string'||!Number.isInteger(p.row)||p.row<0||p.row>=p.definition.length||!Number.isInteger(p.lane)||Math.abs(p.lane)>2)throw Error('Invalid test data.');
  createTest=p;const index=registerCustomLevel({level_id:'test',level_key:'create-test',name:p.name,definition:p.definition,updated_at:''});
  const badge=document.createElement('button');badge.textContent='CREATE TEST · Exit';badge.style.cssText='position:fixed;z-index:300;top:15px;left:50%;transform:translateX(-50%);background:#173d49;color:#caedaf;border:1px solid #85b998;padding:8px 14px;border-radius:6px;cursor:pointer';badge.onclick=exitCreateTest;document.body.append(badge);
  document.querySelector('#startup-splash')?.remove();await enterLevel(index);
 }catch(e){alert(e instanceof Error?e.message:String(e));exitCreateTest();}
})();
const requestedTool=new URLSearchParams(location.search).get('adminTool');
if(requestedTool==='models'||requestedTool==='effects')void verifyAdmin().then(ok=>{if(!ok){location.replace(new URL('admin/',document.baseURI).href);return;}adminToolsAllowed=true;const nav=menu.querySelector<HTMLElement>('.menu-nav');if(nav)nav.style.setProperty('display','none','important');const back=document.createElement('a');back.textContent='← Back to admin panel';back.href=new URL('admin/',document.baseURI).href;back.style.cssText='position:fixed;top:14px;left:14px;z-index:1000;display:inline-flex;align-items:center;padding:10px 15px;border:1px solid #ffffff30;border-radius:9px;background:#102735;color:#dcebf2;font-size:14px;font-weight:600;text-decoration:none;box-shadow:0 4px 16px #0003';menu.append(back);switchPage(requestedTool);});

document.querySelector<HTMLButtonElement>('#browse-levels')!.onclick = () => switchPage('levels');
const animationButton = document.querySelector<HTMLButtonElement>('#toggle-animation')!;
animationButton.onclick = () => {
  if(previewSoundModel===53&&previewTime>=FIREWORK_DURATION){previewTime=0;previewSoundTime=-1;}
  previewPlaying = !previewPlaying;
  if(!previewPlaying)stopPreviewSounds();
  animationButton.textContent = previewPlaying ? 'Pause animation' : 'Play animation';
};
document.querySelector<HTMLButtonElement>('#restart-animation')!.onclick = () => { stopPreviewSounds();previewTime=0;previewSoundTime=-1;silentPreviewDepth++;try{previewAnimation(0);}finally{silentPreviewDepth--;} };
const grid = new T.GridHelper(12, 24, 0x52768b, 0x344c60);
grid.position.y = -0.25;
previewScene.add(grid);

export { pink, dark, part, cubeTop, beveledBlock, themes, activeTheme, mats, box, lasersMaterial, trim, laserHalo, laserBase, laserHousing, laserRing, laserCore, course, hammers, hammerHead, lasers, effects, playSound, pulseMaterial, halloweenFaceTexture };

export { gemMaterial, ball, BALL_RADIUS, rockMat };

if(new URLSearchParams(location.search).has('createThumbnails')&&window.parent!==window)void (async()=>{if(!await verifyAdmin())return;const indices:Record<string,number>={miniTree:0,mediumTree:1,largeTree:2,cube:3,hammer:4,rotatingLaser:5,gem:6,mountain:10,themeCannon:11,star:12,palm:13,laserTower:14,cactus:15,scorpion:16,camel:18,ufo:19,sideUfo:20,sideUfoRight:20,communicationTower:21,overheadGate:22,staticGate:23,trollGate:24,miniCommunicationTower:25,spaceTower:26,satelliteDish:27,roller:28,ironGate:29,pumpkin:30,ghost:31,dancingSkeleton:32,skullSword:33,spookyTree:34,gravestone:35,pumpkinLaserTower:36,witchCauldron:37,gingerbreadMan:38,sweeper:39,christmasBellArchway:41,christmasPresent:42,balloonGift:43,christmasTree:44,santaClaus:45,snowman:46,christmasPopupGate:47,christmasPopupSanta:48,miniSpotlight:49,lightBeam:50,crusher:52,chessPawn:58,chessRook:59,chessKnight:60,chessBishop:61,chessQueen:62,chessKing:63,chessPillar:64,chessRoyalGuard:65,chessPawnGuard:66,chessRoyalArch:67};const requestedTheme=Number(new URLSearchParams(location.search).get('modelTheme')||0);libraryTheme=Number.isInteger(requestedTheme)&&requestedTheme>=0&&requestedTheme<themes.length?requestedTheme:0;applyTheme(libraryTheme);grid.visible=false;for(const [key,index] of Object.entries(indices)){silentPreviewDepth++;try{loadModel(index);previewAnimation(index===57||index===20?1.45:thumbPose[index]??0);const bounds=new T.Box3().setFromObject(previewRoot),center=bounds.getCenter(new T.Vector3());thumbCamera.position.copy(center).add(new T.Vector3(.65,.48,1).normalize().multiplyScalar(Math.max(.6,bounds.getSize(new T.Vector3()).length())*1.35));thumbCamera.lookAt(center);thumbRenderer.render(previewScene,thumbCamera);window.parent.postMessage({type:'rollscape-thumbnail',key,theme:libraryTheme,url:thumbCanvas.toDataURL('image/webp',.85)},location.origin);const span=Math.max(.15,Math.abs(bounds.min.x),Math.abs(bounds.max.x),Math.abs(bounds.min.z),Math.abs(bounds.max.z))*2+.12;const overhead=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.01,1000);overhead.position.set(0,bounds.max.y+20,0);overhead.up.set(0,0,-1);overhead.lookAt(0,0,0);thumbRenderer.setSize(300,300,false);const previousBackground=previewScene.background;previewScene.background=null;thumbRenderer.setClearAlpha(0);thumbRenderer.render(previewScene,overhead);if(key==='sideUfoRight'){const mirror=document.createElement('canvas');mirror.width=thumbCanvas.width;mirror.height=thumbCanvas.height;const ctx=mirror.getContext('2d')!;ctx.translate(mirror.width,0);ctx.scale(-1,1);ctx.drawImage(thumbCanvas,0,0);window.parent.postMessage({type:'rollscape-thumbnail',key,theme:libraryTheme,view:'top',span,url:mirror.toDataURL('image/webp',.9)},location.origin);}else window.parent.postMessage({type:'rollscape-thumbnail',key,theme:libraryTheme,view:'top',span,url:thumbCanvas.toDataURL('image/webp',.9)},location.origin);previewScene.background=previousBackground;thumbRenderer.setSize(300,190,false);}catch(e){console.warn('Thumbnail',key,e);}finally{silentPreviewDepth--;}await new Promise(r=>setTimeout(r,10));}})();

if(!createTestToken&&!new URLSearchParams(location.search).has('createThumbnails'))mountHomeAnnouncements();

if(!createTestToken&&!new URLSearchParams(location.search).has('createThumbnails'))mountPlayerProfiles();

function chessPalette(index:number){return index===14||index===15?undefined:themes[index]??themes[0];}

function makeChessPillar(parent:T.Object3D,palette?:{body:number;top:number;accent:number;base:number}){
 const root=new T.Group();parent.add(root);
 const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.65,flatShading:true});
 const white=mat(palette?.top??0xe5edf1),blue=mat(palette?.base??0x174c78),cyan=mat(palette?.body??0x16b9dc),gold=mat(palette?.accent??0xe7b544);
 const mesh=(g:T.BufferGeometry,y:number,m:T.Material,x=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;};
 const block=(w:number,h:number,y:number,m:T.Material)=>mesh(new T.BoxGeometry(w,h,w),y,m);
 const ring=(a:number,b:number,h:number,y:number,m:T.Material)=>mesh(new T.CylinderGeometry(a,b,h,8),y,m);
 ring(.34,.40,.09,.045,blue);ring(.29,.34,.12,.15,blue);ring(.25,.32,.09,.27,gold);
 ring(.17,.21,1.35,.99,white);for(let i=0;i<8;i++){const a=i*Math.PI/4;const rib=mesh(new T.BoxGeometry(.035,1.22,.035),.99,white,Math.cos(a)*.18,Math.sin(a)*.18);rib.rotation.y=-a;}ring(.225,.225,.045,.36,cyan);ring(.21,.21,.045,1.62,cyan);ring(.26,.20,.08,1.70,gold);
 ring(.43,.26,.23,1.855,cyan);block(.94,.075,2.01,gold);block(.94,.19,2.14,cyan);for(const x of [-.35,.35])for(const z of [-.35,.35])mesh(new T.BoxGeometry(.09,.10,.09),2.32,gold,x,z);block(.94,.055,2.26,gold);
 for(const z of [-.477,.477])for(const x of [-.28,0,.28])mesh(new T.SphereGeometry(.037,8,6),2.13,gold,x,z);
 block(.65,.018,2.296,blue);block(.49,.019,2.308,gold);
 return {root,animate:(_t:number)=>{}};
}

function makeChessGuard(parent:T.Object3D,pawn:boolean,palette?:{body:number;top:number;accent:number;base:number}){
 const root=new T.Group();parent.add(root);
 const mat=(color:number,metalness=.15)=>new T.MeshStandardMaterial({color,roughness:.36,metalness});
 const blue=mat(palette?.base??0x174d89),cyan=mat(palette?.body??0x16b8db),white=mat(palette?.top??0xe2f3f5),gold=mat(palette?.accent??0xf5c63b,.55);
 const glow=new T.MeshStandardMaterial({color:0xffe46b,emissive:0xffc329,emissiveIntensity:.65,roughness:.35});
 const mesh=(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
 const oval=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{const o=mesh(p,new T.SphereGeometry(1,16,12),m,x,y,z);o.scale.set(w,h,d);return o;};
 const ring=(p:T.Object3D,a:number,b:number,h:number,y:number,m:T.Material)=>mesh(p,new T.CylinderGeometry(a,b,h,12),m,0,y,0);
 ring(root,.37,.44,.12,.06,blue);ring(root,.32,.37,.055,.145,gold);ring(root,.26,.32,.17,.255,cyan);
 const torso=new T.Group();torso.position.y=.79;root.add(torso);
 oval(root,white,0,.52,0,.20,.31,.16);ring(root,.25,.20,.09,.75,gold);
 oval(torso,blue,0,.19,0,.25,.29,.17);oval(torso,cyan,0,.23,.035,.25,.25,.17);
 oval(torso,white,0,.23,.16,.17,.19,.075);
 const emblem=mesh(torso,new T.OctahedronGeometry(.085),gold,0,.27,.24);emblem.scale.z=.45;
 for(const x of [-.11,.11]){oval(torso,gold,x,.37,.19,.035,.035,.022);oval(torso,blue,x,.12,.19,.035,.045,.02);}
 ring(root,.27,.27,.035,.34,gold);
 const cape=new T.Group();cape.position.set(0,.39,-.14);torso.add(cape);
 const cloth=new T.Shape();cloth.moveTo(-.18,0);cloth.lineTo(.18,0);cloth.quadraticCurveTo(.25,-.35,.32,-.70);cloth.quadraticCurveTo(0,-.61,-.32,-.70);cloth.closePath();
 mesh(cape,new T.ShapeGeometry(cloth,12),new T.MeshStandardMaterial({color:palette?.base??0x174d89,side:T.DoubleSide,roughness:.9}));
 const head=new T.Group();head.position.y=.62;torso.add(head);
 oval(head,white,0,0,0,.16,.19,.15);oval(head,cyan,0,.06,-.025,.18,.17,.16);
 oval(head,blue,0,.035,.12,.145,.065,.045);
 oval(head,gold,0,-.065,.13,.10,.045,.04);
 ring(head,.19,.17,.065,.16,gold);
 if(pawn){oval(head,cyan,0,.19,0,.17,.13,.16);oval(head,gold,0,.30,0,.065,.065,.065);}else{for(let i=0;i<8;i++){const a=i*Math.PI/4;mesh(head,new T.ConeGeometry(.065,.22,4),gold,Math.cos(a)*.17,.27,Math.sin(a)*.17);}mesh(head,new T.OctahedronGeometry(.10),cyan,0,.38,0);oval(head,gold,0,.49,0,.045,.045,.045);}
 const arms=[-1,1].map(side=>{const shoulder=new T.Group();shoulder.position.set(side*.28,.34,0);torso.add(shoulder);
 oval(shoulder,gold,0,0,0,.155,.13,.17);oval(shoulder,cyan,0,.025,0,.145,.11,.16);
 oval(shoulder,white,0,-.15,0,.085,.16,.09);
 const elbow=new T.Group();elbow.position.y=-.27;shoulder.add(elbow);oval(elbow,blue,0,0,0,.08,.08,.08);oval(elbow,white,0,-.12,0,.085,.13,.085);oval(elbow,gold,0,-.23,0,.09,.08,.09);return {shoulder,elbow};});
 const sword=new T.Group();sword.position.set(0,-.24,.07);arms[1].elbow.add(sword);
 ring(sword,.04,.04,.15,.02,blue);oval(sword,gold,0,-.06,0,.14,.035,.05);
 const blade=new T.Shape();const len=pawn?.34:.53;blade.moveTo(-.055,-.09);blade.lineTo(.055,-.09);blade.lineTo(.045,-len);blade.lineTo(0,-len-.12);blade.lineTo(-.045,-len);blade.closePath();
 mesh(sword,new T.ExtrudeGeometry(blade,{depth:.025,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:2}),glow);
 oval(arms[0].elbow,blue,0,-.12,.10,.14,.20,.055);oval(arms[0].elbow,gold,0,-.12,.15,.075,.10,.018);
 if(pawn){root.scale.set(.76,.67,.76);cape.visible=false;emblem.scale.set(.65,.65,.3);}else{root.scale.set(1.05,1.15,1.05);cape.scale.set(1.22,1.12,1);emblem.scale.set(1.2,1.2,.45);for(const side of [-1,1]){oval(torso,gold,side*.30,.40,0,.17,.065,.17);}}
 return {root,animate:(t:number)=>{
 const p=((t%3.4)+3.4)%3.4;
 const ease=(x:number)=>{const v=T.MathUtils.clamp(x,0,1);return v*v*(3-2*v);};
 const pose=ease((p-.25)/.45)-ease((p-1.45)/.65);
 arms[1].shoulder.rotation.x=-.25-1.15*pose;
 arms[1].shoulder.rotation.z=.12;
 arms[1].elbow.rotation.x=-.15;
 arms[0].shoulder.rotation.z=-.18;
 arms[0].elbow.rotation.x=-.25;
 torso.rotation.y=0;torso.rotation.z=0;torso.position.y=.79;
 head.rotation.set(0,0,0);cape.rotation.set(-.17,0,0);
 }};
}

function chessArchitecturePalette(index:number){
 return index===14?{body:0xd9c8a6,top:0xfff4de,base:0x9c7951,accent:0xd7a24e}:index===15?{body:0x252831,top:0x666d79,base:0x11151c,accent:0xc9a45b}:themes[index]??themes[0];
}
function makeChessArch(parent:T.Object3D,palette:{body:number;top:number;accent:number;base:number}){
 const root=new T.Group();parent.add(root);
 const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.55,flatShading:true});
 const body=mat(palette.body),top=mat(palette.top),gold=mat(palette.accent),base=mat(palette.base);
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;};
 for(const x of [-2,2]){
 const p=new T.Group();p.position.x=x;root.add(p);const pillar=makeChessPillar(p,palette);pillar.root.scale.y=1.36;
 const g=new T.Group();g.position.set(x,0,.39);root.add(g);const guard=makeChessGuard(g,true,palette);guard.root.scale.setScalar(.85);guard.animate(0);
 box(.84,.12,.87,x,.06,0,base);
 }
 const outline=[[-2.46,2.83],[-1.35,2.83],[-.83,3.18],[0,3.43],[.83,3.18],[1.35,2.83],[2.46,2.83],[2.46,3.25],[1.49,3.25],[.88,3.66],[0,3.88],[-.88,3.66],[-1.49,3.25],[-2.46,3.25]];
 const shape=new T.Shape();outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:.53,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:1,steps:1});geo.translate(0,0,-.265);root.add(new T.Mesh(geo,top));
 for(const z of [-.30,.30])for(let i=7;i<outline.length-1;i++){const [x,y]=outline[i],[a,b]=outline[i+1];const strip=box(Math.hypot(a-x,b-y),.065,.055,(x+a)/2,(y+b)/2,z,gold);strip.rotation.z=Math.atan2(b-y,a-x);}
 box(2.30,.23,.63,0,3.90,0,body);box(2.40,.07,.69,0,4.04,0,gold);
 for(const x of [-1.03,-.52,0,.52,1.03]){box(.22,.23,.55,x,4.16,0,body);box(.24,.065,.58,x,4.30,0,gold);}
 for(const x of [-.85,-.51,-.17,.17,.51,.85])box(.065,.10,.035,x,3.91,.34,top);
 const med=new T.Mesh(new T.CylinderGeometry(.24,.24,.10,8),gold);med.rotation.x=Math.PI/2;med.position.set(0,3.52,.34);root.add(med);
 const crest=new T.Mesh(new T.OctahedronGeometry(.25),body);crest.scale.y=1.35;crest.position.set(0,4.35,0);root.add(crest);
 return {root,animate:(_t:number)=>{}};
}
