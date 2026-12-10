import * as T from 'three';
import miniData from './miniData';
import mediumData from './mediumData';

interface ModelFace {
  vertices: string[];
  uv: Record<string, number[]>;
}
interface ModelElement {
  name: string;
  origin: number[];
  rotation: number[];
  vertices: Record<string, number[]>;
  faces: ModelFace[];
}
interface TreeModel {
  resolution: { width: number; height: number };
  texture: string;
  elements: ModelElement[];
}

let requestedColors = ['#754C35','#287E70','#328E7E','#59B5A2'];
const texture = new T.TextureLoader().load(miniData.texture, () => setTreeTheme(requestedColors));
texture.colorSpace = T.SRGBColorSpace;
texture.magFilter = T.NearestFilter;
texture.minFilter = T.NearestFilter;
texture.generateMipmaps = false;
export function setTreeTheme(colors: string[]) {
  requestedColors = [...colors];
  const image = texture.image as HTMLImageElement | undefined;
  if (!image || !image.complete) return;
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const original = [[117,76,53],[40,126,112],[50,142,126],[89,181,162]];
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (!pixels.data[i+3]) continue;
    const index = original.findIndex(c => c.every((v,j) => Math.abs(v-pixels.data[i+j]) < 4));
    if (index < 0) continue;
    const value = parseInt(colors[index].replace('#',''),16);
    pixels.data[i] = value >> 16;
    pixels.data[i+1] = (value >> 8) & 255;
    pixels.data[i+2] = value & 255;
  }
  ctx.putImageData(pixels,0,0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = map.minFilter = T.NearestFilter;
  map.generateMipmaps = false;
  if (material.map && material.map !== texture) material.map.dispose();
  material.map = map;
  material.needsUpdate = true;
}

const material = new T.MeshStandardMaterial({
  map: texture,
  roughness: 0.85,
  alphaTest: 0.5
});

const medium = mediumData as unknown as TreeModel;
const mini = miniData as unknown as TreeModel;
const detail = mini.elements[2];
mini.elements = [...mini.elements.slice(0, 3), ...[
  { origin: [0, 6.5, -2.35], rotation: [-90, 0, 0] },
  { origin: [2.35, 6.5, 0], rotation: [0, 0, -90] },
  { origin: [-2.35, 6.5, 0], rotation: [0, 0, 90] },
  { origin: [0, 6.5, 2.35], rotation: [90, 0, 0] }
].map((transform, index) => ({ ...detail, ...transform, name: 'side_' + index }))];
const large: TreeModel = {
  ...medium,
  elements: [
    medium.elements[0],
    ...[1.28, 1.08, 0.88, 0.68, 0.48].flatMap((scale, index) =>
      medium.elements.slice(1, 3).map((element, part) => ({
        ...element,
        name: (part ? 'Rim ' : 'Crown ') + (index + 1),
        origin: [0, element.origin[1] + index * 2.5, 0],
        vertices: Object.fromEntries(Object.entries(element.vertices).map(([key, v]) =>
          [key, [v[0] * scale, v[1], v[2] * scale]]
        ))
      }))
    )
  ]
};

function createTree(model: TreeModel, scale: number, pivot: number) {
  const tree = new T.Group();
  const crown = new T.Group();
  crown.position.y = pivot;
  tree.add(crown);
  model.elements.forEach((element, index) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const center = new T.Vector3();
    Object.values(element.vertices).forEach(v => center.add(new T.Vector3(v[0], v[1], v[2])));
    center.divideScalar(Object.keys(element.vertices).length);
    for (const face of element.faces) {
      const keys = [...face.vertices];
      const points = keys.map(key => new T.Vector3(...element.vertices[key] as [number, number, number]));
      const normal = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
      if (normal.dot(points[0].clone().sub(center)) < 0) keys.reverse();
      for (let i = 1; i < keys.length - 1; i++) {
        for (const key of [keys[0], keys[i], keys[i + 1]]) {
          positions.push(...element.vertices[key]);
          const uv = face.uv[key];
          uvs.push(uv[0] / model.resolution.width, 1 - uv[1] / model.resolution.height);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = element.name;
    mesh.position.set(element.origin[0], element.origin[1] - (index ? pivot : 0), element.origin[2]);
    mesh.rotation.set(...element.rotation.map(T.MathUtils.degToRad) as [number, number, number], 'ZYX');
    mesh.castShadow = mesh.receiveShadow = true;
    (index ? crown : tree).add(mesh);
  });
  tree.scale.setScalar(scale);
  return { tree, crown };
}

export function createMiniTree() {
  return createTree(mini, 0.12, 4);
}

export function createMediumTree() {
  return createTree(medium, 0.13, 2.71);
}

export function createLargeTree() {
  return createTree(large, 0.12, 2.71);
}
