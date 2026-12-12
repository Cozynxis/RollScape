import * as T from 'three';
import { lasersMaterial, part, cubeTop, beveledBlock, laserHalo, laserBase, laserHousing, laserRing, laserCore, effects } from '../main';

export function makeThemeCannon(parent: T.Group) {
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
