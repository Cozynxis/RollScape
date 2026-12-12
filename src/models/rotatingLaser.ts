import * as T from 'three';
import { course, lasers, lasersMaterial, part, beveledBlock, laserHalo, laserBase, laserHousing, laserRing, laserCore } from '../main';

export function makeRotatingLaser(lane: number, row: number, parent: T.Group = course) {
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
  for(const side of [-1,1]){
    const trim=part(pivot,new T.TorusGeometry(.30,.018,8,32),laserHousing,0,0,side*.319);
    trim.castShadow=false;
    const lens=part(pivot,new T.SphereGeometry(.135,24,12),laserRing,0,0,side*.348);
    lens.scale.z=.22;
  }
  part(pivot,new T.TorusGeometry(.16,.022,8,24),laserBase,0,.59,0).rotation.x=Math.PI/2;
  const beam = new T.Group();
  pivot.add(beam);
  beam.position.y = 0.60;
  for (const [radius, material] of [[0.038, laserCore], [0.068, lasersMaterial], [0.105, laserHalo]] as [number, T.Material][]) {
    const light = part(beam, new T.CylinderGeometry(radius * .78, radius, 3.8, 24), material, 0, 1.9, 0);
    light.castShadow = false;
    light.receiveShadow = false;
  }
  lasers.push({ beam: pivot, row, lane });
}
