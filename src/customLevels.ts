import type {ApiRequest} from './releases';
export const CUSTOM_PREFIX='custom:';
export const CUSTOM_TEST_KEY='rollscape-create-test';
export const LANES=[-2,-1,0,1,2] as const;
export const THEMES=[
 ['Forest','#65c56a'],['Sunset Valley','#d99b52'],['Neon Circuit','#bb4cff'],['Untextured','#4c9fe4'],['Desert','#c4a24e'],['Desert Intro','#9cbfca'],['Seaworld Blue','#2d8dce'],['Seaworld Purple','#b480ca'],['Alien Planet','#32b0ad'],['Alien Territory','#4b92bc'],['Skeleton Night','#9b83e9'],['Hurricane Night','#9b9b9b'],['Evening Christmas','#e7b66a'],['Christmas Night','#8c9feb'],['Chess White','#e5c28a'],['Chess Black','#34777c']
] as const;
export const TILES={solid:['Track','■'],jump:['Jump pad','▲'],move:['Moving tile','➜'],auto:['Auto mover','⇢'],fall:['Falling tile','▧'],instant:['Fragile tile','▨']} as const;
export type Tile=keyof typeof TILES;
export const MODELS=[
 ['cube','Classic cube','General','■'],['gem','Diamond','General','◆'],['hammer','Hammer','General','⚒'],['rotatingLaser','Rotating laser','General','✦'],['laserTower','Laser tower','General','⌁'],['themeCannon','Theme cannon','General','◉'],['crusher','Crusher','General','▣'],['roller','Roller','General','◉'],['star','Star','General','★'],['sweeper','Sweeper','General','↔'],['overheadGate','Overhead gate','General','Π'],['staticGate','Static gate','General','∩'],['trollGate','Troll gate','General','▥'],['miniSpotlight','Mini spotlight','General','◒'],['lightBeam','Light beam','General','│'],
 ['miniTree','Mini tree','Forest','♣'],['mediumTree','Medium tree','Forest','♠'],['largeTree','Large tree','Forest','▲'],['mountain','Mountain','Forest','△'],
 ['palm','Palm','Desert','♧'],['cactus','Cactus','Desert','Ψ'],['scorpion','Scorpion','Desert','♏'],['camel','Camel','Desert','♞'],
 ['ufo','UFO','Space','◉'],['sideUfo','Side UFO Left','Space','◇'],['sideUfoRight','Side UFO Right','Space','◇'],['communicationTower','Communication tower','Space','♜'],['miniCommunicationTower','Mini comms tower','Space','♟'],['spaceTower','Space tower','Space','♜'],['satelliteDish','Satellite dish','Space','◕'],
 ['ironGate','Iron gate','Halloween','▥'],['pumpkin','Pumpkin','Halloween','●'],['ghost','Ghost','Halloween','♙'],['dancingSkeleton','Dancing skeleton','Halloween','☠'],['skullSword','Skull sword','Halloween','†'],['spookyTree','Spooky tree','Halloween','♠'],['gravestone','Gravestone','Halloween','▣'],['pumpkinLaserTower','Pumpkin laser','Halloween','◎'],['witchCauldron','Witch cauldron','Halloween','◡'],
 ['snowman','Snowman','Christmas','♟'],['santaClaus','Santa','Christmas','♙'],['christmasTree','Christmas tree','Christmas','▲'],['balloonGift','Balloon gift','Christmas','♢'],['christmasPresent','Present','Christmas','▣'],['christmasBellArchway','Bell archway','Christmas','∩'],['christmasPopupGate','Popup gate','Christmas','Π'],['christmasPopupSanta','Popup Santa','Christmas','♙'],['gingerbreadMan','Gingerbread','Christmas','♙'],['chessPawn','Chess Pawn','Chess','♟'],['chessRook','Chess Rook','Chess','♜'],['chessKnight','Chess Knight','Chess','♞'],['chessBishop','Chess Bishop','Chess','♝'],['chessQueen','Chess Queen','Chess','♛'],['chessKing','Chess King','Chess','♚'],['chessPillar','Chess Pillar','Chess','▥'],['chessRoyalGuard','Chess Royal Guard','Chess','♚'],['chessPawnGuard','Chess Pawn Guard','Chess','♟'],['chessRoyalArch','Chess Royal Arch','Chess','∩']
] as const;
export type Model=typeof MODELS[number][0];
export type Cell={tile?:Tile;direction?:'forward'|'left'|'right';object?:Model;rotation?:number;decor?:boolean};
export type LevelDocument={version:1;music?:string;length:number;speed:number;stars:number;theme:number;checkpoints:boolean;cells:Record<string,Cell>;events:{row:number;theme:number}[]};
export type CustomLevel={id:string;name:string;definition:LevelDocument;updated_at:string;custom_level_builds?:{updated_at:string}|null};
export type CustomBuild={level_id:string;level_key:string;name:string;definition:LevelDocument;updated_at:string};
export type TestPayload={name:string;definition:LevelDocument;row:number;lane:number};
export const cellKey=(row:number,lane:number)=>row+':'+lane;
export function isCustomKey(key:unknown):key is string{return typeof key==='string'&&/^custom:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(key);}
export function createDocument(length=600):LevelDocument{
 const cells:Record<string,Cell>={};
 return {version:1,length,speed:6.25,stars:2,theme:0,checkpoints:true,cells,events:[]};
}
export function themeAt(d:LevelDocument,row:number){let theme=d.theme,best=-1;for(const e of d.events)if(e.row<=row&&e.row>=best){best=e.row;theme=e.theme;}return theme;}
export function validateDocument(raw:unknown,playable=false):LevelDocument{
 const d=raw as LevelDocument;const int=(n:unknown,min:number,max:number)=>Number.isInteger(n)&&Number(n)>=min&&Number(n)<=max;
 if(!d||d.version!==1||!int(d.length,20,1500)||!Number.isFinite(d.speed)||d.speed<3||d.speed>12||!int(d.stars,1,3)||!int(d.theme,0,THEMES.length-1)||typeof d.checkpoints!=='boolean'||!d.cells||typeof d.cells!=='object'||Array.isArray(d.cells)||!Array.isArray(d.events)||d.events.length>1500)throw Error('Invalid level settings.');
 if(d.music!==undefined&&(typeof d.music!=='string'||d.music.length>255||/[\\/]/.test(d.music)))throw Error('Invalid music filename.');
 for(const [key,c] of Object.entries(d.cells)){
  const [r,l]=key.split(':').map(Number);
  if(!int(r,0,d.length)||!int(l,-2,2)||key!==cellKey(r,l)||!c||typeof c!=='object'||Array.isArray(c)||(!c.tile&&!c.object)||c.tile&&!Object.hasOwn(TILES,c.tile)||c.object&&!MODELS.some(m=>m[0]===c.object)||(c.direction!==undefined&&!['forward','left','right'].includes(c.direction))||(c.rotation!==undefined&&!int(c.rotation,0,3))||(c.decor!==undefined&&typeof c.decor!=='boolean'))throw Error('Invalid cell '+key);
 }
 const rows=new Set<number>();for(const e of d.events){if(!e||!int(e.row,1,d.length-1)||!int(e.theme,0,THEMES.length-1)||rows.has(e.row))throw Error('Invalid theme event.');rows.add(e.row);}
 if(playable){for(const row of [0,1,2,d.length-2,d.length-1,d.length]){const c=d.cells[cellKey(row,0)];if(c?.tile!=='solid'||c.object&&c.object!=='gem')throw Error('Keep the centre lane clear and solid at the first and last three rows.');}}
 return d;
}
export function stats(d:LevelDocument){const cells=Object.values(d.cells);return {tiles:cells.filter(c=>c.tile).length,objects:cells.filter(c=>c.object).length,gems:cells.filter(c=>c.object==='gem').length,events:d.events.length};}
export async function fetchCustomBuild(request:ApiRequest,key:string):Promise<CustomBuild>{if(!isCustomKey(key))throw Error('Invalid custom level key.');const rows=await request('/rest/v1/custom_level_builds?select=*&level_key=eq.'+encodeURIComponent(key),'GET',undefined,false);if(!rows?.length)throw Error('This level is not available yet.');const row=rows[0] as CustomBuild;validateDocument(row.definition,true);return row;}
