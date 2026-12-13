// Geometry "kit": collects many small parts per material and merges them into a
// few meshes, so detailed models still render with very few draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Box whose UVs are in metres (÷ texScale) so textures don't stretch on long walls. */
export function boxGeo(sx: number, sy: number, sz: number, texScale = 1) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // faces: +x, -x, +y, -y, +z, -z (4 verts each)
  const dims: [number, number][] = [
    [sz, sy],
    [sz, sy],
    [sx, sz],
    [sx, sz],
    [sx, sy],
    [sx, sy],
  ];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, (uv.getX(idx) * dims[f][0]) / texScale, (uv.getY(idx) * dims[f][1]) / texScale);
    }
  }
  return g;
}

export type V3 = [number, number, number];

export class Kit {
  parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(mat: THREE.Material, geo: THREE.BufferGeometry, p: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale?: V3) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(...(scale ?? [1, 1, 1]))
    );
    const g = geo.clone();
    g.applyMatrix4(m);
    // make every part indexed with position/normal/uv so they can merge
    if (!g.index) {
      const n = g.attributes.position.count;
      const idx = Array.from({ length: n }, (_, i) => i);
      g.setIndex(idx);
    }
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    }
    const list = this.parts.get(mat) ?? [];
    list.push(g);
    this.parts.set(mat, list);
    return this;
  }

  box(mat: THREE.Material, p: V3, s: V3, texScale = 1, rot: V3 = [0, 0, 0]) {
    return this.add(mat, boxGeo(s[0], s[1], s[2], texScale), p, rot);
  }

  build() {
    const out: { material: THREE.Material; geometry: THREE.BufferGeometry }[] = [];
    this.parts.forEach((geos, material) => {
      const merged = mergeGeometries(geos, false);
      if (merged) {
        merged.computeBoundingSphere();
        out.push({ material, geometry: merged });
      }
      geos.forEach((g) => g.dispose());
    });
    return out;
  }
}

export function KitMeshes({
  parts,
  cast = true,
  receive = true,
}: {
  parts: { material: THREE.Material; geometry: THREE.BufferGeometry }[];
  cast?: boolean;
  receive?: boolean;
}) {
  return (
    <>
      {parts.map((p, i) => (
        <mesh
          key={i}
          geometry={p.geometry}
          material={p.material}
          castShadow={cast && !(p.material as THREE.MeshStandardMaterial).transparent}
          receiveShadow={receive}
        />
      ))}
    </>
  );
}
