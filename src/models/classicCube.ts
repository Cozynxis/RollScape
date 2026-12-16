import * as T from 'three';
import { pink, dark, part, cubeTop, beveledBlock } from '../main';

export function addClassicCube(group: T.Group) {
    group.userData.classicCube=true;
    const body=new T.Group();group.add(body);
    part(body, beveledBlock(0.86, 0.08, 0.10), pink, 0, 0, 0);
    part(body, beveledBlock(0.80, 0.54, 0.10), dark, 0, 0.08, 0);
    part(body, beveledBlock(0.86, 0.08, 0.10), cubeTop, 0, 0.62, 0);
    part(body, beveledBlock(0.60, 0.025, 0.07), pink, 0, 0.70, 0);
    part(body, beveledBlock(0.48, 0.025, 0.06), cubeTop, 0, 0.725, 0);
    const animate=(time:number)=>{const p=1-Math.pow(1-T.MathUtils.clamp(time/.4,0,1),3);body.scale.y=Math.max(.001,p);};
    animate(0);group.userData.cubeRise=animate;return animate;
}
