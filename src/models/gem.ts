import * as T from 'three';
import { part, gemMaterial } from '../main';
export function makeGem(parent:T.Group){const gem=part(parent,new T.OctahedronGeometry(.23),gemMaterial,0,.55,0);return {gem,animate:(time:number)=>{gem.rotation.y=time*3.5;gem.position.y=.55+Math.sin(time*8.4)*.12;}};}
