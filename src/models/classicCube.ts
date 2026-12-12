import * as T from 'three';
import { pink, dark, part, cubeTop, beveledBlock } from '../main';

export function addClassicCube(group: T.Group) {
    group.userData.classicCube=true;
    part(group, beveledBlock(0.86, 0.08, 0.10), pink, 0, 0, 0);
    part(group, beveledBlock(0.80, 0.54, 0.10), dark, 0, 0.08, 0);
    part(group, beveledBlock(0.86, 0.08, 0.10), cubeTop, 0, 0.62, 0);
    part(group, beveledBlock(0.60, 0.025, 0.07), pink, 0, 0.70, 0);
    part(group, beveledBlock(0.48, 0.025, 0.06), cubeTop, 0, 0.725, 0);
}
