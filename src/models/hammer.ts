import * as T from 'three';
import { course, hammers, dark, part, cubeTop, hammerHead, laserBase, laserHousing, laserRing } from '../main';

export function makeHammer(lane: number, row: number, parent: T.Group = course) {
  const pivot = new T.Group();
  pivot.position.set(lane, 0.35, -row);
  parent.add(pivot);

  // Grounded mounting foot, independent of the rotating arm.
  part(parent, new T.BoxGeometry(0.78, 0.075, 0.78), laserBase, lane, 0.0375, -row);
  part(parent, new T.BoxGeometry(0.58, 0.16, 0.48), laserHousing, lane, 0.10, -row);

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
