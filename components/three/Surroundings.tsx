'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { INTERIOR_Z, live } from '@/lib/sceneState';
import { Kit, KitMeshes } from '@/lib/kit';
import { facade, plaster, roofTiles, rng, tiles, dirt } from '@/lib/textures';
import { pbr } from '@/lib/pbr';
import { Trees, type TreeSpot, type TreeKind } from './Trees';
import { Models, type Placement } from './Models';
import { Mountains } from './Mountains';
import { LabelAnchor } from './FadeHtml';

type Rect = { x0: number; x1: number; z0: number; z1: number };

// Roads (asphalt rectangles)
const ROADS: Rect[] = [
  { x0: -400, x1: 400, z0: 23, z1: 33 }, // main road in front of the plot
  { x0: 30, x1: 38, z0: -400, z1: 400 }, // side road (east)
  { x0: -64, x1: -56, z0: -400, z1: 400 }, // road (west)
  { x0: -400, x1: 400, z0: -50, z1: -42 }, // back road
];
const RIVER: Rect = { x0: -400, x1: 400, z0: -128, z1: -100 };
const PLOT: Rect = { x0: -20, x1: 20, z0: -16, z1: 21 };
const PAD: Rect = { x0: -14, x1: 14, z0: INTERIOR_Z - 12, z1: INTERIOR_Z + 14 };

const hit = (a: Rect, b: Rect, m = 0) => a.x0 - m < b.x1 && a.x1 + m > b.x0 && a.z0 - m < b.z1 && a.z1 + m > b.z0;
const blocked = (r: Rect, m = 1.5) => ROADS.some((x) => hit(r, x, m)) || hit(r, RIVER, 2) || hit(r, PLOT, 4) || hit(r, PAD, 2);

// ---------- materials ----------
let _m: ReturnType<typeof createMats> | null = null;
function createMats() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    asphalt: pbr('asphalt_02', { color: '#d8d8d8' }),
    pavers: pbr('interlocking_concrete_pavers', { repeat: [2, 2] }),
    kerb: std({ map: tiles('#bdb8ae', '#8d8880', 4, 1, 0.05), roughness: 0.9 }),
    marking: std({ color: '#f1ead2', roughness: 0.7 }),
    wall: pbr('plastered_wall_02', { color: '#f1e4cf' }),
    wallTop: std({ map: plaster('#cfc4b2'), roughness: 0.9 }),
    roof: std({ map: roofTiles(), roughness: 0.85 }),
    roofFlat: std({ map: plaster('#bfb6a8'), roughness: 0.95 }),
    gate: std({ color: '#2b2b2d', roughness: 0.4, metalness: 0.7 }),
    gold: std({ color: '#c9a24a', roughness: 0.35, metalness: 0.8 }),
    tank: std({ color: '#1f1f1f', roughness: 0.6 }),
    pole: std({ color: '#55585c', roughness: 0.5, metalness: 0.6 }),
    lamp: std({ color: '#fff2d6', emissive: '#ffd59a', emissiveIntensity: 3 }),
    glass: std({ color: '#1b2633', roughness: 0.05, metalness: 0.8, envMapIntensity: 2 }),
    tyre: std({ color: '#151515', roughness: 0.9 }),
    rim: std({ color: '#b9bcc0', roughness: 0.3, metalness: 0.9 }),
    taillight: std({ color: '#8a0d0d', emissive: '#ff2a1a', emissiveIntensity: 0.6 }),
    lawn: pbr('leafy_grass', { repeat: [1.6, 1.6], color: '#e8ffd0' }),
    walkway: pbr('stone_tiles_02', { repeat: [1, 1] }),
    edging: std({ color: '#9b958a', roughness: 0.9 }),
    lampPost: std({ color: '#1f2224', roughness: 0.4, metalness: 0.7 }),
    benchWood: std({ map: tiles('#8a5a36', '#6b4429', 1, 1, 0.08), roughness: 0.7 }),
    pondRim: std({ map: tiles('#b8b2a6', '#8f897e', 3, 3, 0.1), roughness: 0.9 }),
    lily: std({ color: '#4c8a3a', roughness: 0.6 }),
    stoneSlab: std({ map: tiles('#bdb6aa', '#bdb6aa', 1, 1, 0.08), roughness: 0.9 }),
    headlight: std({ color: '#ffffff', emissive: '#fff1cc', emissiveIntensity: 1.5 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#3d6e86', roughness: 0.08, metalness: 0.1, envMapIntensity: 1.4 }),
    hill: std({ color: '#7d8a5a', roughness: 1, flatShading: true }),
    soil: std({ map: dirt(), roughness: 1 }),
    flowers: ['#e8436d', '#f6c343', '#f28c28', '#ffffff'].map((c) => std({ color: c, roughness: 0.7 })),
    carPaint: ['#e6e6e6', '#b3261e', '#1f3f6b', '#2d2d2d', '#c0c4c8', '#7a1f3d'].map((c) =>
      std({ color: c, roughness: 0.25, metalness: 0.6, envMapIntensity: 1.4 })
    ),
    facades: new Map<string, THREE.MeshStandardMaterial>(),
  };
}
const mats = () => (_m ??= createMats());

function facadeMat(floors: number, bays: number, wall: string, style: 'apartment' | 'bungalow' | 'shop', seed: number) {
  const M = mats();
  const key = `${floors}-${bays}-${wall}-${style}-${seed}`;
  let m = M.facades.get(key);
  if (!m) {
    const t = facade({ floors, bays, wall, style, seed });
    m = new THREE.MeshStandardMaterial({
      map: t.map,
      emissiveMap: t.emissive,
      emissive: '#ffffff',
      emissiveIntensity: 0.12,
      roughness: 0.85,
    });
    M.facades.set(key, m);
  }
  return m;
}

// 4 facade planes around a box (UV 0..1 on each side so the window grid fits)
function facadeBox(k: Kit, mat: THREE.Material, cx: number, cz: number, w: number, d: number, h: number, rotY: number) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const at = (lx: number, lz: number): [number, number] => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  const sides: [number, number, number, number][] = [
    [0, d / 2, 0, w],
    [0, -d / 2, Math.PI, w],
    [w / 2, 0, Math.PI / 2, d],
    [-w / 2, 0, -Math.PI / 2, d],
  ];
  sides.forEach(([lx, lz, ry, len]) => {
    const [x, z] = at(lx, lz);
    k.add(mat, new THREE.PlaneGeometry(len, h), [x, h / 2, z], [0, rotY + ry, 0]);
  });
}

function car(k: Kit, x: number, z: number, rot: number, paint: number) {
  const M = mats();
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const p = (lx: number, y: number, lz: number): [number, number, number] => [x + lx * c + lz * s, y, z - lx * s + lz * c];
  const body = M.carPaint[paint % M.carPaint.length];
  const g = carGeos();
  k.add(body, g.body, p(0, 0, 0), [0, rot, 0]);
  k.add(M.glass, g.glass, p(0, 0, 0), [0, rot, 0]);
  for (const [lx, lz] of [
    [1.3, 0.8],
    [1.3, -0.8],
    [-1.35, 0.8],
    [-1.35, -0.8],
  ]) {
    k.add(M.tyre, g.tyre, p(lx, 0.33, lz), [Math.PI / 2, rot, 0]);
    k.add(M.rim, g.rim, p(lx, 0.33, lz + Math.sign(lz) * 0.11), [Math.PI / 2, rot, 0]);
  }
  k.box(M.headlight, p(2.12, 0.68, 0.58), [0.05, 0.12, 0.32], 1, [0, rot, 0]);
  k.box(M.headlight, p(2.12, 0.68, -0.58), [0.05, 0.12, 0.32], 1, [0, rot, 0]);
  k.box(M.taillight, p(-2.16, 0.8, 0.6), [0.05, 0.12, 0.28], 1, [0, rot, 0]);
  k.box(M.taillight, p(-2.16, 0.8, -0.6), [0.05, 0.12, 0.28], 1, [0, rot, 0]);
  k.box(M.tyre, p(0, 0.3, 0), [3.6, 0.12, 1.6], 1, [0, rot, 0]); // dark underbody
}

// Hatchback/sedan silhouette, extruded and bevelled (much more car-like than boxes)
let _car: { body: THREE.BufferGeometry; glass: THREE.BufferGeometry; tyre: THREE.BufferGeometry; rim: THREE.BufferGeometry } | null = null;
function carGeos() {
  if (_car) return _car;
  const profile = (pts: [number, number][], depth: number, bevel: number) => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 6,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  };
  const body = profile(
    [
      [-2.1, 0.3],
      [-2.15, 0.78],
      [-1.95, 0.98],
      [-1.25, 1.02],
      [-1.05, 1.38],
      [0.35, 1.44],
      [1.05, 1.02],
      [1.95, 0.9],
      [2.12, 0.62],
      [2.05, 0.3],
    ],
    1.6,
    0.08
  );
  const glass = profile(
    [
      [-1.18, 1.03],
      [-1.0, 1.34],
      [0.32, 1.4],
      [0.98, 1.03],
    ],
    1.72,
    0.02
  );
  _car = {
    body,
    glass,
    tyre: new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18),
    rim: new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12),
  };
  return _car;
}

// Landscaped garden patch in the style of the reference photo:
// lawn, curving stone walkway, flowering beds, lamp posts, a bench and (optionally) a lily pond.
function gardenPatch(
  k: Kit,
  tree: (x: number, z: number, kind: TreeKind, s?: number) => void,
  r: () => number,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  pond: boolean,
  place: (p: Placement) => void
) {
  const M = mats();
  const w = x1 - x0;
  const d = z1 - z0;
  k.box(M.lawn, [(x0 + x1) / 2, -0.04, (z0 + z1) / 2], [w, 0.1, d], 4);
  // curving walkway along x
  const mid = (z0 + z1) / 2;
  const amp = Math.min(1.6, d * 0.18);
  const pathZ = (x: number) => mid + Math.sin(((x - x0) / w) * Math.PI * 1.4) * amp;
  const step = 0.6;
  for (let x = x0 + 0.3; x < x1 - 0.3; x += step) {
    const zA = pathZ(x);
    const zB = pathZ(x + step);
    const ang = Math.atan2(zB - zA, step);
    k.box(M.walkway, [x + step / 2, 0.02, (zA + zB) / 2], [step + 0.05, 0.06, 1.7], 1.6, [0, -ang, 0]);
    // low edging + flower beds on both sides
    for (const side of [-1, 1]) {
      const ez = (zA + zB) / 2 + side * 0.95;
      k.box(M.edging, [x + step / 2, 0.06, ez], [step + 0.05, 0.12, 0.08], 1, [0, -ang, 0]);
      if (r() > 0.35) {
        const kinds: TreeKind[] = ['bougainvillea', 'purple', 'marigold', 'hibiscus', 'bougainvillea'];
        tree(x + step / 2, ez + side * (0.45 + r() * 0.3), kinds[Math.floor(r() * kinds.length)], 0.8 + r() * 0.4);
      }
    }
  }
  // lamp posts + rain trees along the walk
  for (let x = x0 + 2; x < x1 - 1; x += 5) {
    const z = pathZ(x) - 1.6;
    place({ id: 'street_lamp_01', p: [x, 0, z], ry: Math.PI / 2, s: 0.85 });
    tree(x + 2.2, pathZ(x + 2.2) + (r() > 0.5 ? 2.4 : -2.4), 'broadleaf', 0.75 + r() * 0.2);
  }
  // bench facing the lawn
  const bx = x0 + w * 0.55;
  const bz = pathZ(bx) + 1.4;
  place({ id: 'painted_wooden_bench', p: [bx, 0, bz + 0.2], ry: Math.PI, s: 1.2 });
  place({ id: 'painted_wooden_bench', p: [bx - 3, 0, bz + 0.2], ry: Math.PI, s: 1.2 });
  // lily pond with stepping stones
  if (pond) {
    const px = x1 - Math.min(4, w * 0.25);
    const pz = z1 - Math.min(2.6, d * 0.3);
    k.add(M.pondRim, new THREE.CylinderGeometry(2.4, 2.4, 0.25, 32), [px, 0.02, pz], [0, 0, 0], [1, 1, 0.65]);
    k.add(M.water, new THREE.CylinderGeometry(2.2, 2.2, 0.05, 32), [px, 0.14, pz], [0, 0, 0], [1, 1, 0.62]);
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      const rr = r() * 1.5;
      k.add(M.lily, new THREE.CylinderGeometry(0.18, 0.18, 0.02, 10), [px + Math.cos(a) * rr, 0.18, pz + Math.sin(a) * rr * 0.6]);
    }
    for (let i = 0; i < 4; i++) k.box(M.stoneSlab, [px - 2.8 + i * 0.7, 0.04, pz + 1.6 - i * 0.25], [0.55, 0.08, 0.4], 1, [0, 0.3, 0]);
    tree(px - 2.7, pz - 1.2, 'cycad', 1);
    tree(px + 2.6, pz - 1.0, 'cycad', 0.9);
    tree(px + 2.0, pz + 1.4, 'shrub', 0.9);
  }
}

function streetLight(k: Kit, x: number, z: number, dir: number) {
  const M = mats();
  k.add(M.pole, new THREE.CylinderGeometry(0.07, 0.11, 7, 8), [x, 3.5, z]);
  k.box(M.pole, [x, 6.9, z + dir * 0.8], [0.08, 0.08, 1.7]);
  k.box(M.lamp, [x, 6.8, z + dir * 1.55], [0.35, 0.1, 0.6]);
}

export function Surroundings({ quality }: { quality: 'high' | 'low' }) {
  const radius = quality === 'high' ? 140 : 95;

  const { parts, treeSpots, props } = useMemo(() => {
    const M = mats();
    const k = new Kit();
    const trees: TreeSpot[] = [];
    const props: Placement[] = [];
    const place = (p: Placement) => props.push(p);
    const r = rng(42);
    const tree = (x: number, z: number, kind: TreeKind, s = 1) =>
      trees.push({ x, z, s: s * (0.8 + r() * 0.4), rot: r() * Math.PI * 2, kind, tint: r() });

    // ---- roads, markings, footpaths, street lights
    ROADS.forEach((rd, i) => {
      const w = rd.x1 - rd.x0;
      const d = rd.z1 - rd.z0;
      const alongX = w > d;
      const len = alongX ? Math.min(w, radius * 2 + 80) : Math.min(d, radius * 2 + 80);
      const cx = alongX ? 0 : (rd.x0 + rd.x1) / 2;
      const cz = alongX ? (rd.z0 + rd.z1) / 2 : 0;
      k.box(M.asphalt, [cx, -0.1, cz], alongX ? [len, 0.1, d] : [w, 0.1, len], 4);
      const width = alongX ? d : w;
      // centre dashes
      for (let t = -len / 2; t < len / 2; t += 6) {
        k.box(M.marking, alongX ? [t, -0.04, cz] : [cx, -0.04, t], alongX ? [3, 0.02, 0.15] : [0.15, 0.02, 3]);
      }
      // footpaths + kerbs on both sides
      for (const side of [-1, 1]) {
        const off = width / 2 + 1.25;
        const fp: [number, number, number] = alongX ? [cx, 0.02, cz + side * off] : [cx + side * off, 0.02, cz];
        k.box(M.pavers, fp, alongX ? [len, 0.18, 2.5] : [2.5, 0.18, len], 2.5);
        const kb: [number, number, number] = alongX
          ? [cx, 0.06, cz + side * (width / 2 + 0.1)]
          : [cx + side * (width / 2 + 0.1), 0.06, cz];
        k.box(M.kerb, kb, alongX ? [len, 0.26, 0.2] : [0.2, 0.26, len], 2);
      }
      // street lights + avenue trees along the main road
      if (i === 0) {
        for (let x = -radius; x <= radius; x += 18) {
          streetLight(k, x, rd.z0 - 0.4, 1);
          if (Math.abs(x) > 8) tree(x + 9, rd.z1 + 1.4, 'broadleaf', 0.9);
          if (Math.abs(x + 9) > 24) tree(x + 9, rd.z0 - 1.4, 'broadleaf', 0.85);
        }
      }
      if (i === 1) for (let z = -radius; z <= radius; z += 20) streetLight(k, rd.x0 - 0.4, z, 0);
    });

    // ---- river + far bank
    k.box(M.water, [0, -0.12, (RIVER.z0 + RIVER.z1) / 2], [radius * 2 + 200, 0.05, RIVER.z1 - RIVER.z0], 8);
    k.box(M.soil, [0, -0.13, RIVER.z1 + 2], [radius * 2 + 200, 0.04, 5], 3);
    k.box(M.soil, [0, -0.13, RIVER.z0 - 2], [radius * 2 + 200, 0.04, 5], 3);
    for (let x = -radius; x < radius; x += 9) tree(x + r() * 5, RIVER.z1 + 5 + r() * 5, r() > 0.5 ? 'palm' : 'broadleaf');

    // ---- distant Sahyadri hills: see <Mountains />

    // ---- our plot: compound wall, gate, driveway, parking, garden
    const wallH = 1.8;
    const cw = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const alongX = Math.abs(z1 - z0) < 0.01;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      k.box(M.wall, [cx, wallH / 2 - 0.1, cz], alongX ? [len, wallH, 0.23] : [0.23, wallH, len], 2);
      k.box(M.wallTop, [cx, wallH - 0.05, cz], alongX ? [len + 0.1, 0.1, 0.35] : [0.35, 0.1, len + 0.1], 2);
      for (let t = 0; t <= len; t += 3) {
        const px = alongX ? x0 + Math.sign(x1 - x0) * t : cx;
        const pz = alongX ? cz : z0 + Math.sign(z1 - z0) * t;
        k.box(M.wallTop, [px, wallH / 2, pz], [0.4, wallH + 0.2, 0.4], 2);
      }
    };
    cw(PLOT.x0, PLOT.z0, PLOT.x1, PLOT.z0);
    cw(PLOT.x0, PLOT.z0, PLOT.x0, PLOT.z1);
    cw(PLOT.x1, PLOT.z0, PLOT.x1, PLOT.z1);
    cw(PLOT.x0, PLOT.z1, -4, PLOT.z1);
    cw(4, PLOT.z1, PLOT.x1, PLOT.z1);
    // gate pillars + sliding gate + lamps
    for (const x of [-4.3, 4.3]) {
      k.box(M.wallTop, [x, 1.2, PLOT.z1], [0.7, 2.4, 0.7], 1);
      k.box(M.lamp, [x, 2.55, PLOT.z1], [0.35, 0.3, 0.35]);
    }
    for (let x = -3.8; x <= 3.8; x += 0.25) k.box(M.gate, [x - 3.5, 0.9, PLOT.z1 - 0.3], [0.05, 1.6, 0.05]);
    k.box(M.gate, [-3.5, 1.7, PLOT.z1 - 0.3], [7.8, 0.08, 0.08]);
    k.box(M.gate, [-3.5, 0.15, PLOT.z1 - 0.3], [7.8, 0.08, 0.08]);
    k.box(M.gold, [-3.5, 0.95, PLOT.z1 - 0.32], [1.2, 0.4, 0.04]);
    // paving: driveway, building apron, parking
    k.box(M.pavers, [0, -0.06, 13.5], [8, 0.1, 15], 2.5);
    k.box(M.pavers, [0, -0.06, 0], [30, 0.08, 15.5], 2.5);
    k.box(M.pavers, [16.5, -0.06, 2.5], [6, 0.09, 36], 2.5);
    k.box(M.pavers, [0, -0.06, 26], [8, 0.1, 6], 2.5); // driveway across footpath
    for (let z = -12; z <= 18; z += 3) k.box(M.marking, [16.5, 0.0, z], [5, 0.02, 0.1]);
    // landscaped gardens (front left, front right, and a park behind the building)
    gardenPatch(k, tree, r, -19.6, -4.6, 8.2, 20.6, true, place);
    gardenPatch(k, tree, r, 4.6, 13.2, 8.2, 20.6, false, place);
    gardenPatch(k, tree, r, -19.6, 13.2, -15.6, -7.4, true, place);
    place({ id: 'outdoor_table_chair_set_01', p: [-2, 0, -14.2], ry: Math.PI / 2 });
    k.box(M.lawn, [-16.8, -0.04, 0.4], [5.6, 0.1, 15.6], 4);
    // cars in parking + on road
    const cars: [number, number, number][] = [
      [16.5, -10.5, Math.PI / 2],
      [16.5, -4.5, Math.PI / 2],
      [16.5, 4.5, Math.PI / 2],
      [16.5, 13.5, Math.PI / 2],
      [-30, 25.8, 0],
      [45, 30.2, Math.PI],
      [34.5, -20, -Math.PI / 2],
    ];
    cars.forEach(([x, z, rot], i) => car(k, x, z, rot, i));

    // garden trees in the plot
    for (let x = -18.5; x <= -6; x += 4) tree(x, 20.2, 'palm', 0.95);
    for (let x = 6.5; x <= 12; x += 4) tree(x, 20.2, 'palm', 0.95);
    for (let z = -6; z <= 7; z += 2.6) tree(-18.9, z, 'ashoka', 0.9);
    for (let z = -14; z <= 0; z += 3.5) tree(19.2, z, 'ashoka', 0.8);
    // foundation planting hugging the building, like the reference
    for (let x = -12.5; x <= 12.5; x += 1.1) if (Math.abs(x) > 3) tree(x, 7.4, x % 2 > 0 ? 'shrub' : 'bougainvillea', 0.75);
    for (let z = -5; z <= 5; z += 1.2) {
      tree(-14, z, 'shrub', 0.8);
      tree(14, z, 'hibiscus', 0.7);
    }
    for (let z = 8.6; z <= 20; z += 1.3) {
      tree(-4.4, z, r() > 0.5 ? 'marigold' : 'shrub', 0.7);
      tree(4.4, z, r() > 0.5 ? 'purple' : 'shrub', 0.7);
    }

    // ---- neighbourhood: apartments, bungalows, open land
    const wallColors = ['#e8dcc8', '#d9c7a7', '#cfd6d9', '#e6c9b0', '#f0ece4', '#e3d3bb'];
    const bungColors = ['#f2e3c6', '#e9d1b7', '#d7e2d4', '#f0d9d0', '#e4e0d4', '#f3efe6', '#f1d7a8'];
    const cell = 22;
    for (let gx = -radius; gx <= radius; gx += cell) {
      for (let gz = -radius; gz <= radius; gz += cell) {
        const cx = gx + (r() - 0.5) * 3;
        const cz = gz + (r() - 0.5) * 3;
        const rect = { x0: cx - cell / 2, x1: cx + cell / 2, z0: cz - cell / 2, z1: cz + cell / 2 };
        if (blocked(rect)) continue;
        if (Math.hypot(cx, cz) > radius + 10) continue;
        const near = Math.hypot(cx, cz) < 70;
        const t = r();
        const rotY = Math.round(r() * 3) * (Math.PI / 2) * 0 + (r() - 0.5) * 0.1;
        if (t < (near ? 0.38 : 0.28)) {
          // apartment block
          const floors = 4 + Math.floor(r() * 4);
          const w = 14;
          const d = 12;
          const h = floors * 3.2;
          const color = wallColors[Math.floor(r() * wallColors.length)];
          const fm = facadeMat(floors, 4, color, 'apartment', Math.floor(r() * 3));
          facadeBox(k, fm, cx, cz, w, d, h, rotY);
          k.box(M.roofFlat, [cx, h, cz], [w, 0.3, d], 2, [0, rotY, 0]);
          k.box(M.wallTop, [cx, h + 0.55, cz], [w + 0.2, 0.8, d + 0.2], 2, [0, rotY, 0]);
          k.box(M.roofFlat, [cx, h + 0.7, cz], [w - 0.4, 0.8, d - 0.4], 2, [0, rotY, 0]);
          k.add(M.tank, new THREE.CylinderGeometry(0.7, 0.7, 1.4, 16), [cx + 2, h + 1.8, cz - 2]);
          k.add(M.tank, new THREE.CylinderGeometry(0.7, 0.7, 1.4, 16), [cx + 3.6, h + 1.8, cz - 2]);
          tree(cx - w / 2 - 2, cz + d / 2 + 2, r() > 0.5 ? 'palm' : 'broadleaf');
          tree(cx + w / 2 + 2, cz + d / 2 + 2, 'ashoka');
        } else if (t < 0.85) {
          // bungalow with compound wall, sloped tiled roof or flat roof
          const floors = r() > 0.45 ? 2 : 1;
          const w = 9 + r() * 3;
          const d = 8 + r() * 2;
          const h = floors * 3.1;
          const color = bungColors[Math.floor(r() * bungColors.length)];
          const fm = facadeMat(floors, 3, color, 'bungalow', Math.floor(r() * 3));
          const hx = cx + (r() - 0.5) * 2;
          const hz = cz - 2;
          facadeBox(k, fm, hx, hz, w, d, h, rotY);
          k.box(M.wallTop, [hx, 0.15, hz], [w + 0.4, 0.3, d + 0.4], 2, [0, rotY, 0]); // plinth
          if (r() > 0.35) {
            k.add(M.roof, new THREE.ConeGeometry(1, 1, 4, 1), [hx, h + 1.2, hz], [0, Math.PI / 4 + rotY, 0], [
              (w + 1.2) / Math.SQRT2,
              2.4,
              (d + 1.2) / Math.SQRT2,
            ]);
          } else {
            k.box(M.roofFlat, [hx, h + 0.1, hz], [w + 0.6, 0.25, d + 0.6], 2, [0, rotY, 0]);
            k.box(M.wallTop, [hx, h + 0.6, hz + d / 2], [w, 0.8, 0.15], 2, [0, rotY, 0]);
            k.add(M.tank, new THREE.CylinderGeometry(0.6, 0.6, 1.2, 14), [hx + 1, h + 1, hz]);
          }
          // porch
          k.box(M.wallTop, [hx, 2.9, hz + d / 2 + 1], [3.2, 0.18, 2], 1);
          k.box(M.wallTop, [hx - 1.4, 1.45, hz + d / 2 + 1.8], [0.2, 2.9, 0.2], 1);
          k.box(M.wallTop, [hx + 1.4, 1.45, hz + d / 2 + 1.8], [0.2, 2.9, 0.2], 1);
          // yard wall + gate
          const yw = cell - 3;
          const y0 = cz - yw / 2;
          const y1 = cz + yw / 2;
          k.box(M.wall, [cx, 0.55, y1], [yw - 3.5, 1.2, 0.2], 2);
          k.box(M.wall, [cx, 0.55, y0], [yw, 1.2, 0.2], 2);
          k.box(M.wall, [cx - yw / 2, 0.55, cz], [0.2, 1.2, yw], 2);
          k.box(M.wall, [cx + yw / 2, 0.55, cz], [0.2, 1.2, yw], 2);
          k.box(M.gate, [cx + yw / 2 - 1.75, 0.6, y1], [3.2, 1.1, 0.06]);
          k.box(M.pavers, [cx + yw / 2 - 1.75, -0.05, (hz + y1) / 2 + 1], [3, 0.08, y1 - hz - 2], 2.5);
          if (r() > 0.5) car(k, cx + yw / 2 - 1.75, y1 - 3.2, Math.PI / 2, Math.floor(r() * 6));
          tree(cx - yw / 2 + 2, y1 - 2, r() > 0.4 ? 'palm' : 'broadleaf');
          tree(cx - yw / 2 + 2, y0 + 2.5, 'broadleaf');
          if (r() > 0.5) tree(cx + yw / 2 - 2, y0 + 2.5, 'ashoka');
          for (let x = cx - yw / 2 + 4; x < cx + yw / 2 - 4; x += 1.4) tree(x, y1 - 0.9, 'shrub', 0.7);
        } else {
          // open land with trees
          for (let i = 0; i < 6; i++)
            tree(cx + (r() - 0.5) * cell * 0.8, cz + (r() - 0.5) * cell * 0.8, r() > 0.25 ? 'broadleaf' : 'palm', 1 + r() * 0.3);
        }
      }
    }
    return { parts: k.build(), treeSpots: trees, props };
  }, [radius]);

  const grassMat = useMemo(
    () => pbr('leafy_grass', { repeat: [260, 260], color: '#dfe8cc' }),
    []
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow material={grassMat}>
        <planeGeometry args={[900, 900]} />
      </mesh>
      <KitMeshes parts={parts} />
      <Trees spots={treeSpots} />
      <Models items={props} />
      <Mountains quality={quality} />
      <LandmarkPins />
    </group>
  );
}

const pinPositions: [number, number][] = [
  [-40, 12],
  [44, -22],
  [-48, -30],
  [-14, -60],
  [56, 12],
  [16, 56],
];

function LandmarkPins() {
  const group = useRef<THREE.Group>(null);
  useFrame((s) => {
    const g = group.current;
    if (!g) return;
    g.visible = live.pins > 0.02;
    g.children.forEach((c, i) => {
      const k = Math.max(0, Math.min(1, live.pins * 1.6 - i * 0.08));
      c.scale.setScalar(Math.max(0.001, k));
      if (i < pinPositions.length) c.position.y = Math.sin(s.clock.elapsedTime * 2 + i) * 0.4;
    });
  });
  const pinOpacity = () => Math.max(0, live.pins * 2 - 1);
  return (
    <>
      <group ref={group}>
        {pinPositions.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 5, 0]}>
              <cylinderGeometry args={[0.15, 0.15, 10, 8]} />
              <meshStandardMaterial color="#ff8c1a" emissive="#ff8c1a" emissiveIntensity={1} />
            </mesh>
            <mesh position={[0, 10.5, 0]}>
              <sphereGeometry args={[1.2, 16, 16]} />
              <meshStandardMaterial color="#ff8c1a" emissive="#ff8c1a" emissiveIntensity={1.5} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 2.5]}>
          <ringGeometry args={[25, 26.5, 64]} />
          <meshBasicMaterial color="#ffb02e" transparent opacity={0.85} />
        </mesh>
      </group>
      {pinPositions.map(([x, z], i) => (
        <LabelAnchor key={i} id={`pin-${i}`} position={[x, 14, z]} opacity={pinOpacity} />
      ))}
      <LabelAnchor id="pin-home" position={[0, 28, 2]} opacity={pinOpacity} />
    </>
  );
}
