'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bark, flowerCluster, frond, leafCluster, palmTrunk, rng } from '@/lib/textures';

export type TreeKind =
  | 'broadleaf' // rain tree / gulmohar style umbrella canopy
  | 'palm' // coconut palm
  | 'ashoka' // tall columnar
  | 'shrub'
  | 'cycad' // sago palm, low fronds from the ground
  | 'bougainvillea'
  | 'marigold'
  | 'hibiscus'
  | 'purple';
export type TreeSpot = { x: number; z: number; s: number; rot: number; kind: TreeKind; tint?: number };

const FLOWER_COLORS: Partial<Record<TreeKind, string>> = {
  bougainvillea: '#d1237f',
  marigold: '#f4a521',
  hibiscus: '#e0342b',
  purple: '#9b59c9',
};

// ---------- geometry helpers ----------
function clean(g: THREE.BufferGeometry) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
  return g;
}

function placed(g: THREE.BufferGeometry, p: [number, number, number], rot: [number, number, number] = [0, 0, 0]) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(1, 1, 1)
  );
  return clean(g.applyMatrix4(m));
}

/** Leaf canopy made of many crossed alpha cards; normals point outward so it shades like a volume. */
function cardCluster(
  center: THREE.Vector3,
  radii: THREE.Vector3,
  count: number,
  size: number,
  seed: number
): THREE.BufferGeometry {
  const r = rng(seed);
  const cards: THREE.BufferGeometry[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const g = new THREE.PlaneGeometry(size * (0.75 + r() * 0.5), size * (0.75 + r() * 0.5));
    g.rotateX(r() * Math.PI);
    g.rotateY(r() * Math.PI);
    g.rotateZ(r() * Math.PI);
    // random point inside the ellipsoid, biased to the outer shell
    const u = Math.cbrt(0.35 + r() * 0.65);
    const th = r() * Math.PI * 2;
    const ph = Math.acos(2 * r() - 1);
    const pos = new THREE.Vector3(
      Math.sin(ph) * Math.cos(th) * radii.x * u,
      Math.cos(ph) * radii.y * u,
      Math.sin(ph) * Math.sin(th) * radii.z * u
    ).add(center);
    g.translate(pos.x, pos.y, pos.z);
    const p = g.attributes.position as THREE.BufferAttribute;
    const n = g.attributes.normal as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k).sub(center);
      v.set(v.x / radii.x, v.y / radii.y + 0.25, v.z / radii.z).normalize();
      n.setXYZ(k, v.x, v.y, v.z);
    }
    cards.push(clean(g));
  }
  return mergeGeometries(cards)!;
}

function broadleaf(seed: number) {
  const r = rng(seed);
  const h = 4.2 + r() * 1.2;
  const wood: THREE.BufferGeometry[] = [placed(new THREE.CylinderGeometry(0.17, 0.3, h, 8), [0, h / 2, 0])];
  const leaves: THREE.BufferGeometry[] = [];
  const nb = 5;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + r() * 0.6;
    const tilt = 0.7 + r() * 0.35;
    const len = 2.6 + r() * 0.8;
    const bx = Math.sin(tilt) * len * 0.5;
    wood.push(
      placed(new THREE.CylinderGeometry(0.06, 0.13, len, 6), [Math.cos(a) * bx, h - 0.3 + Math.cos(tilt) * len * 0.5, Math.sin(a) * bx], [
        Math.sin(a) * tilt,
        0,
        -Math.cos(a) * tilt,
      ])
    );
    // a leaf cluster at the end of each branch
    const tip = new THREE.Vector3(Math.cos(a) * bx * 2, h - 0.3 + Math.cos(tilt) * len + 0.4, Math.sin(a) * bx * 2);
    leaves.push(cardCluster(tip, new THREE.Vector3(1.9, 1.1, 1.9), 16, 1.5, seed * 13 + i));
  }
  leaves.push(cardCluster(new THREE.Vector3(0, h + 1.8, 0), new THREE.Vector3(2.4, 1.2, 2.4), 20, 1.6, seed * 17));
  return { wood: mergeGeometries(wood)!, leaves: mergeGeometries(leaves)! };
}

function ashoka(seed: number) {
  const wood = [placed(new THREE.CylinderGeometry(0.08, 0.14, 7, 6), [0, 3.5, 0])];
  const leaves: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const y = 1.6 + i * 1.05;
    const rad = 0.95 * (1 - i / 8) + 0.25;
    leaves.push(cardCluster(new THREE.Vector3(0, y, 0), new THREE.Vector3(rad, 0.8, rad), 9, 1.0, seed * 7 + i));
  }
  return { wood: mergeGeometries(wood)!, leaves: mergeGeometries(leaves)! };
}

function shrub(seed: number, size = 1) {
  return {
    wood: placed(new THREE.CylinderGeometry(0.03, 0.05, 0.3, 5), [0, 0.15, 0]),
    leaves: cardCluster(new THREE.Vector3(0, 0.45 * size, 0), new THREE.Vector3(0.65 * size, 0.42 * size, 0.65 * size), 12, 0.8 * size, seed),
  };
}

function frondGeo(len: number, r: () => number, droop: number) {
  const g = new THREE.PlaneGeometry(len, 0.9, 10, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k) + len / 2;
    p.setXYZ(k, x, p.getY(k), -droop * x * x * (0.8 + r() * 0.4));
  }
  g.rotateX(-Math.PI / 2 + (r() - 0.5) * 0.6);
  return g;
}

function palm(seed: number) {
  const r = rng(seed);
  const lean = 0.6 + r() * 0.8;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.2, 3, 0),
    new THREE.Vector3(lean * 0.6, 6, 0),
    new THREE.Vector3(lean, 8.5, 0),
  ]);
  const trunk = clean(new THREE.TubeGeometry(curve, 16, 0.18, 8, false));
  const top = curve.getPoint(1);
  const nuts: THREE.BufferGeometry[] = [trunk];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    nuts.push(placed(new THREE.SphereGeometry(0.16, 8, 6), [top.x + Math.cos(a) * 0.25, top.y - 0.2, Math.sin(a) * 0.25]));
  }
  const fronds: THREE.BufferGeometry[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const g = frondGeo(3.2 + r() * 0.8, r, 0.12);
    g.rotateZ(0.35 + r() * 0.3);
    g.rotateY((i / n) * Math.PI * 2 + r() * 0.3);
    g.translate(top.x, top.y, top.z);
    g.computeVertexNormals();
    fronds.push(clean(g));
  }
  return { wood: mergeGeometries(nuts)!, leaves: mergeGeometries(fronds)! };
}

function cycad(seed: number) {
  const r = rng(seed);
  const fronds: THREE.BufferGeometry[] = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const g = frondGeo(1.3 + r() * 0.4, r, 0.25);
    g.rotateZ(0.7 + r() * 0.3);
    g.rotateY((i / n) * Math.PI * 2 + r() * 0.3);
    g.translate(0, 0.35, 0);
    g.computeVertexNormals();
    fronds.push(clean(g));
  }
  return { wood: placed(new THREE.CylinderGeometry(0.16, 0.2, 0.4, 8), [0, 0.2, 0]), leaves: mergeGeometries(fronds)! };
}

// ---------- shared materials ----------
let _mats: ReturnType<typeof createMats> | null = null;
function createMats() {
  const card = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, color: '#ffffff' });
  const flowers: Record<string, THREE.MeshStandardMaterial> = {};
  Object.entries(FLOWER_COLORS).forEach(([k, c]) => (flowers[k] = card(flowerCluster(c!))));
  return {
    bark: new THREE.MeshStandardMaterial({ map: bark([1, 2]), roughness: 0.95 }),
    palmTrunk: new THREE.MeshStandardMaterial({ map: palmTrunk(), roughness: 0.9 }),
    leaf: card(leafCluster(0)),
    leafNarrow: card(leafCluster(1)),
    frond: new THREE.MeshStandardMaterial({ map: frond(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, color: '#e6f5d2' }),
    flowers,
  };
}
const mats = () => (_mats ??= createMats());

// multipliers over the leaf texture: subtle variation between trees
const tints = ['#ffffff', '#e9f4d6', '#d9e9bd', '#f5ffe6', '#cfe2b0', '#fff6dc'];

function Instanced({ geo, mat, spots, tint }: { geo: THREE.BufferGeometry; mat: THREE.Material; spots: TreeSpot[]; tint: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    spots.forEach((s, i) => {
      o.position.set(s.x, 0, s.z);
      o.rotation.set(0, s.rot, 0);
      o.scale.setScalar(s.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (tint) m.setColorAt(i, c.set(tints[Math.floor((s.tint ?? 0) * tints.length) % tints.length]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [spots, tint]);
  if (!spots.length) return null;
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} castShadow receiveShadow frustumCulled={false} />;
}

type Variant = { wood: THREE.BufferGeometry; leaves: THREE.BufferGeometry };

/** Renders many trees and plants with a handful of draw calls (a few shape variants per kind). */
export function Trees({ spots }: { spots: TreeSpot[] }) {
  const variants = useMemo<Record<TreeKind, Variant[]>>(
    () => ({
      broadleaf: [broadleaf(1), broadleaf(2), broadleaf(3)],
      palm: [palm(4), palm(5), palm(6)],
      ashoka: [ashoka(7), ashoka(8)],
      shrub: [shrub(9), shrub(10, 1.2)],
      cycad: [cycad(11), cycad(12)],
      bougainvillea: [shrub(13, 1.1), shrub(14, 0.9)],
      marigold: [shrub(15, 0.6)],
      hibiscus: [shrub(16, 1.0)],
      purple: [shrub(17, 0.8)],
    }),
    []
  );
  const M = mats();
  const groups = useMemo(() => {
    const out: { key: string; kind: TreeKind; v: number; spots: TreeSpot[] }[] = [];
    (Object.keys(variants) as TreeKind[]).forEach((kind) => {
      const ofKind = spots.filter((s) => s.kind === kind);
      variants[kind].forEach((_, v) => {
        out.push({ key: `${kind}-${v}`, kind, v, spots: ofKind.filter((_, i) => i % variants[kind].length === v) });
      });
    });
    return out;
  }, [spots, variants]);

  return (
    <>
      {groups.map((g) => {
        const geo = variants[g.kind][g.v];
        const fronds = g.kind === 'palm' || g.kind === 'cycad';
        const leafMat = fronds
          ? M.frond
          : M.flowers[g.kind] ?? (g.kind === 'ashoka' ? M.leafNarrow : M.leaf);
        return (
          <group key={g.key}>
            <Instanced geo={geo.wood} mat={g.kind === 'palm' ? M.palmTrunk : M.bark} spots={g.spots} tint={false} />
            <Instanced geo={geo.leaves} mat={leafMat} spots={g.spots} tint={!fronds} />
          </group>
        );
      })}
    </>
  );
}
