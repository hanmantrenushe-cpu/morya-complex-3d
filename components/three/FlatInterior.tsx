'use client';

import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { INTERIOR_Z, live } from '@/lib/sceneState';
import { flatRooms } from '@/content/project';
import { Kit, KitMeshes, type V3 } from '@/lib/kit';
import { fabric, granite, painting, plaster, rug, tiles, tvScreen, wood } from '@/lib/textures';
import { LabelAnchor } from './FadeHtml';
import { pbr } from '@/lib/pbr';
import { Models, type Placement } from './Models';

// Real furniture models (Poly Haven CC0) placed in flat coordinates
const FURNITURE: Placement[] = [
  // living
  { id: 'sofa_03', p: [-3.95, 0, 1.7], ry: Math.PI / 2 },
  { id: 'throw_pillows_01', p: [-3.95, 0.42, 1.7], ry: Math.PI / 2, s: 0.9 },
  { id: 'ArmChair_01', p: [-2.3, 0, 3.4], ry: Math.PI },
  { id: 'modern_coffee_table_01', p: [-2.6, 0, 1.7] },
  { id: 'potted_plant_04', p: [-2.55, 0.39, 1.45] },
  { id: 'side_table_01', p: [-4.05, 0, -0.1] },
  { id: 'potted_plant_02', p: [-1.0, 0, 3.5] },
  { id: 'hanging_picture_frame_02', p: [-4.43, 1.75, 1.7], ry: Math.PI / 2, s: 1.3 },
  { id: 'ceramic_vase_01', p: [0.2, 0.425, 2.2] },
  { id: 'brass_diya_lantern', p: [0.2, 0.425, 3.6] },
  // dining
  { id: 'dining_chair_02', p: [1.4, 0, -0.05] },
  { id: 'dining_chair_02', p: [2.1, 0, -0.05] },
  { id: 'dining_chair_02', p: [1.4, 0, 1.15], ry: Math.PI },
  { id: 'dining_chair_02', p: [2.1, 0, 1.15], ry: Math.PI },
  { id: 'modern_ceiling_lamp_01', p: [1.75, 1.3, 0.55] },
  // master bedroom
  { id: 'ClassicNightstand_01', p: [-3.65, 0, -3.55] },
  { id: 'ClassicNightstand_01', p: [-0.95, 0, -3.55] },
  { id: 'potted_plant_02', p: [-0.55, 0, -0.95], s: 0.9 },
  // bedroom 2
  { id: 'hanging_picture_frame_01', p: [3.1, 1.5, -3.92] },
  { id: 'Shelf_01', p: [4.2, 0, -3.6], ry: -Math.PI / 2, s: 0.8 },
  // kitchen
  { id: 'potted_plant_04', p: [4.15, 0.89, 3.3] },
  // balcony
  { id: 'outdoor_table_chair_set_01', p: [-3.0, 0, 4.7], ry: Math.PI / 2 },
  { id: 'potted_plant_02', p: [-4.1, 0, 5.0] },
  { id: 'potted_plant_02', p: [-0.3, 0, 5.0], s: 0.9 },
];

// Dummy 2 BHK plan, ~9 m × 8 m. x → right, z → towards the balcony (front).
const WALL_H = 2.5; // cut-away "dollhouse" height so rooms read from above
const T = 0.15;

// wall segments [x1, z1, x2, z2]; gaps between segments are doors / openings
const walls: [number, number, number, number][] = [
  [-4.5, -4, 4.5, -4],
  [-4.5, -4, -4.5, 4],
  [4.5, -4, 4.5, 4],
  [-4.5, 4, -3.6, 4],
  [-0.6, 4, 4.5, 4],
  [-4.5, -0.5, -2.6, -0.5],
  [-1.7, -0.5, 1.8, -0.5],
  [2.7, -0.5, 4.5, -0.5],
  [0, -4, 0, -2.0],
  [0, -1.3, 0, -0.5],
  [1.5, -4, 1.5, -0.5],
  [0.5, 2.0, 0.5, 4],
  [0.5, 1.6, 1.2, 1.6],
  [2.2, 1.6, 4.5, 1.6],
  [3, -0.5, 3, 0.4],
  [3, 1.1, 3, 1.6],
];

let _m: ReturnType<typeof createMats> | null = null;
function createMats() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    wall: std({ map: plaster('#f6f1e8'), roughness: 0.9 }), // painted walls stay smooth cream
    wallTop: std({ color: '#e9e2d6', roughness: 0.9 }),
    skirting: std({ color: '#5a4636', roughness: 0.6 }),
    woodFloor: pbr('laminate_floor_02', { repeat: [0.8, 0.8], roughness: 0.8, envMapIntensity: 0.8 }),
    tileFloor: pbr('marble_01', { repeat: [0.6, 0.6], roughness: 0.6, envMapIntensity: 1 }),
    bathFloor: pbr('floor_tiles_06', { repeat: [0.9, 0.9] }),
    bathWall: std({ map: tiles('#e9eef0', '#bfc8cc', 3, 6, 0.03, [1, 1], true), roughness: 0.2, envMapIntensity: 0.9 }),
    bathAccent: std({ map: tiles('#2f5d62', '#244a4e', 8, 16, 0.08), roughness: 0.25 }),
    balconyFloor: std({ map: tiles('#b4684a', '#8a4e36', 4, 4, 0.1), roughness: 0.7 }),
    backsplash: std({ map: tiles('#f1ece2', '#cfc7b8', 6, 12, 0.03), roughness: 0.2 }),
    tvWall: std({ map: wood('#6e4a30', [0.5, 1]), roughness: 0.5 }),
    headboard: std({ map: fabric('#8a7d6c', [3, 3]), roughness: 0.95 }),
    laminate: std({ map: wood('#7b5a40', [0.6, 0.6]), roughness: 0.5 }),
    laminateLight: std({ map: wood('#d2b48c', [0.6, 0.6]), roughness: 0.5 }),
    whiteGloss: std({ color: '#f5f5f2', roughness: 0.25 }),
    kitchenBase: std({ color: '#355c4d', roughness: 0.4 }),
    kitchenUpper: std({ color: '#efe9dc', roughness: 0.35 }),
    granite: std({ map: granite(), roughness: 0.15, envMapIntensity: 1 }),
    steel: std({ color: '#c9ccd0', roughness: 0.2, metalness: 0.95, envMapIntensity: 1.2 }),
    blackGlass: std({ color: '#0d0d0f', roughness: 0.05, metalness: 0.5 }),
    handle: std({ color: '#b8a17a', roughness: 0.3, metalness: 0.9 }),
    sofa: std({ map: fabric('#6c7a86', [2, 2]), roughness: 0.95 }),
    sofaCushion: std({ map: fabric('#c96b3c', [1, 1]), roughness: 0.95 }),
    cushionCream: std({ map: fabric('#e8dcc6', [1, 1]), roughness: 0.95 }),
    duvet: std({ map: fabric('#d9cbb5', [3, 3]), roughness: 0.95 }),
    duvet2: std({ map: fabric('#7f9cb0', [3, 3]), roughness: 0.95 }),
    throw: std({ map: fabric('#9c3d2e', [2, 2]), roughness: 0.95 }),
    sheet: std({ color: '#f7f5f0', roughness: 0.9 }),
    curtain: std({ map: fabric('#cdbfa6', [2, 4]), roughness: 0.95, side: THREE.DoubleSide }),
    rug: std({ map: rug('#a65f44', '#e8d9bf'), roughness: 1 }),
    rug2: std({ map: rug('#36505f', '#d9cbb0'), roughness: 1 }),
    tv: std({ map: tvScreen(), emissive: '#ffffff', emissiveMap: tvScreen(), emissiveIntensity: 0.7, roughness: 0.1 }),
    art: std({ map: painting(1), roughness: 0.6 }),
    art2: std({ map: painting(2), roughness: 0.6 }),
    frameBlack: std({ color: '#222', roughness: 0.4 }),
    plant: std({ color: '#3f7d3a', roughness: 0.8 }),
    pot: std({ color: '#d9cfc0', roughness: 0.6 }),
    potTerra: std({ color: '#a0522d', roughness: 0.8 }),
    lampShade: std({ color: '#fff4dd', emissive: '#ffd9a0', emissiveIntensity: 1.6, roughness: 0.8 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: '#cfe3ec',
      transparent: true,
      opacity: 0.28,
      roughness: 0.03,
      metalness: 0,
      depthWrite: false,
      envMapIntensity: 1.5,
    }),
    windowGlass: std({ color: '#9ec4dc', emissive: '#bcd8ea', emissiveIntensity: 0.5, roughness: 0.05 }),
    frame: std({ color: '#3a3b3d', roughness: 0.35, metalness: 0.7 }),
    mirror: std({ color: '#e8eef2', roughness: 0.02, metalness: 1, envMapIntensity: 2 }),
    acWhite: std({ color: '#f2f2f0', roughness: 0.4 }),
    book: ['#8c2f39', '#2f5d62', '#d9a441', '#3a3a5a', '#6b8e23'].map((c) => std({ color: c, roughness: 0.7 })),
    slab: std({ map: plaster('#d9d3c7'), roughness: 0.95 }),
  };
}
const mats = () => (_m ??= createMats());

function buildStatic() {
  const M = mats();
  const k = new Kit();
  // --- floors
  const floor = (x0: number, z0: number, x1: number, z1: number, m: THREE.Material, ts = 1) =>
    k.box(m, [(x0 + x1) / 2, 0.01, (z0 + z1) / 2], [x1 - x0, 0.02, z1 - z0], ts);
  k.box(M.slab, [0, -0.16, 0.6], [9.6, 0.3, 10], 2);
  floor(-4.5, -0.5, 0.5, 4, M.woodFloor, 2); // living
  floor(0.5, -0.5, 3, 1.6, M.woodFloor, 2); // dining / passage
  floor(0.5, 1.6, 4.5, 4, M.tileFloor, 2.4); // kitchen
  floor(-4.5, -4, 0, -0.5, M.woodFloor, 2); // master
  floor(0, -4, 1.5, -0.5, M.bathFloor, 1.2); // bathroom
  floor(1.5, -4, 4.5, -0.5, M.woodFloor, 2); // bed 2
  floor(3, -0.5, 4.5, 1.6, M.bathFloor, 1.2); // common toilet
  floor(-4.5, 4, 0.5, 5.4, M.balconyFloor, 1.2); // balcony

  // --- walls with skirting and top cap
  walls.forEach(([x1, z1, x2, z2]) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const horiz = Math.abs(z2 - z1) < 1e-6;
    const c: V3 = [(x1 + x2) / 2, WALL_H / 2, (z1 + z2) / 2];
    const s: V3 = horiz ? [len + T, WALL_H, T] : [T, WALL_H, len + T];
    k.box(M.wall, c, s, 2);
    k.box(M.wallTop, [c[0], WALL_H + 0.005, c[2]], [s[0], 0.01, s[2]]);
    const sk: V3 = horiz ? [len + T + 0.02, 0.1, T + 0.02] : [T + 0.02, 0.1, len + T + 0.02];
    k.box(M.skirting, [c[0], 0.06, c[2]], sk);
  });
  // balcony low glass railing
  k.box(M.glass, [-2, 0.5, 5.4], [5, 1, 0.02]);
  k.box(M.glass, [-4.5, 0.5, 4.7], [0.02, 1, 1.4]);
  k.box(M.frame, [-2, 1.0, 5.4], [5, 0.05, 0.06]);
  k.box(M.frame, [-4.5, 1.0, 4.7], [0.06, 0.05, 1.4]);
  k.box(M.wall, [0.5, 0.5, 4.7], [0.15, 1, 1.4]);

  // --- windows on outer walls (glass + frame), curtains
  const win = (x: number, z: number, w: number, axis: 'x' | 'z', y = 1.45, h = 1.3) => {
    const s: V3 = axis === 'z' ? [w, h, 0.04] : [0.04, h, w];
    k.box(M.windowGlass, [x, y, z], s);
    const fs: V3 = axis === 'z' ? [w + 0.1, 0.06, 0.1] : [0.1, 0.06, w + 0.1];
    k.box(M.frame, [x, y + h / 2, z], fs);
    k.box(M.frame, [x, y - h / 2, z], fs);
  };
  win(-2.3, -4, 1.6, 'z'); // master
  win(3.0, -4, 1.4, 'z'); // bed 2
  win(4.5, 2.8, 1.2, 'x'); // kitchen
  win(0.75, -4, 0.5, 'z', 2.0, 0.4); // bath ventilator
  // sliding balcony door (partly open)
  k.box(M.glass, [-2.9, 1.1, 4.0], [1.5, 2.1, 0.03]);
  k.box(M.glass, [-1.9, 1.1, 4.06], [1.5, 2.1, 0.03]);
  k.box(M.frame, [-2.1, 2.17, 4.03], [3.0, 0.06, 0.12]);
  k.box(M.frame, [-2.1, 0.05, 4.03], [3.0, 0.04, 0.12]);
  // curtains (folded)
  for (let i = 0; i < 6; i++) k.box(M.curtain, [-3.5 + (i % 2) * 0.06, 1.2, -3.85 + i * 0.05], [0.05, 2.3, 0.05]);
  for (let i = 0; i < 5; i++) k.box(M.curtain, [-1.2 + (i % 2) * 0.06, 1.2, -3.85 + i * 0.05], [0.05, 2.3, 0.05]);
  k.box(M.curtain, [-3.55, 1.2, 3.85], [0.12, 2.3, 0.18]);

  // --- doors (wooden leaves, open)
  const door = (x: number, z: number, rotY: number) => {
    k.box(M.laminate, [x, 1.05, z], [0.85, 2.1, 0.04], 1, [0, rotY, 0]);
    k.box(M.handle, [x + 0.3 * Math.cos(rotY), 1.0, z - 0.3 * Math.sin(rotY)], [0.12, 0.03, 0.08], 1, [0, rotY, 0]);
  };
  door(-2.55, -0.95, Math.PI / 2); // master (open into the room)
  door(2.65, -0.95, Math.PI / 2); // bed 2
  door(0.45, -1.33, 0); // bathroom

  // ================= LIVING =================
  // sofa, armchair, coffee table: real models (see FURNITURE)
  // rug
  k.box(M.rug, [-2.6, 0.025, 1.9], [2.4, 0.01, 2.0], 2.4);
  // TV wall (wood panel) + TV + console
  k.box(M.tvWall, [0.4, 1.25, 2.9], [0.06, 2.4, 1.9], 1);
  k.box(M.blackGlass, [0.34, 1.35, 2.9], [0.04, 0.72, 1.25]);
  k.box(M.tv, [0.32, 1.35, 2.9], [0.005, 0.66, 1.18]);
  k.box(M.laminateLight, [0.2, 0.25, 2.9], [0.4, 0.35, 1.9], 1);
  for (let i = -1; i <= 1; i++) k.box(M.handle, [0.0, 0.3, 2.9 + i * 0.6], [0.01, 0.02, 0.18]);
  // floor lamp
  k.add(M.frame, new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), [-4.2, 0.75, 3.6]);
  k.add(M.lampShade, new THREE.CylinderGeometry(0.15, 0.22, 0.28, 16), [-4.2, 1.55, 3.6]);

  // ================= DINING =================
  k.box(M.laminate, [1.75, 0.74, 0.55], [1.3, 0.05, 0.8], 1);
  for (const [dx, dz] of [
    [-0.58, -0.33],
    [0.58, -0.33],
    [-0.58, 0.33],
    [0.58, 0.33],
  ])
    k.box(M.laminate, [1.75 + dx, 0.37, 0.55 + dz], [0.05, 0.72, 0.05]);
  // chairs + pendant lamp: real models

  // ================= KITCHEN =================
  // base cabinets (L), countertop granite, backsplash
  k.box(M.kitchenBase, [2.55, 0.42, 3.68], [3.8, 0.84, 0.6], 1);
  k.box(M.kitchenBase, [4.17, 0.42, 2.6], [0.6, 0.84, 1.6], 1);
  k.box(M.granite, [2.55, 0.87, 3.66], [3.9, 0.04, 0.66], 1);
  k.box(M.granite, [4.15, 0.87, 2.55], [0.66, 0.04, 1.7], 1);
  k.box(M.backsplash, [2.55, 1.3, 3.96], [3.9, 0.85, 0.02], 0.8);
  k.box(M.backsplash, [4.46, 1.3, 2.6], [0.02, 0.85, 1.7], 0.8);
  for (let i = 0; i < 6; i++) {
    const x = 0.95 + i * 0.62;
    k.box(M.frameBlack, [x, 0.42, 3.375], [0.01, 0.8, 0.005]);
    k.box(M.handle, [x + 0.26, 0.7, 3.37], [0.02, 0.18, 0.02]);
  }
  // sink
  k.box(M.steel, [3.2, 0.86, 3.62], [0.75, 0.02, 0.45]);
  k.box(M.blackGlass, [3.2, 0.87, 3.62], [0.6, 0.01, 0.34]);
  k.add(M.steel, new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), [3.2, 1.05, 3.85]);
  k.box(M.steel, [3.2, 1.21, 3.75], [0.03, 0.03, 0.22]);
  // hob with burners
  k.box(M.blackGlass, [1.6, 0.895, 3.66], [0.75, 0.015, 0.5]);
  for (const [dx, dz] of [
    [-0.2, -0.1],
    [0.2, -0.1],
    [-0.2, 0.12],
    [0.2, 0.12],
  ])
    k.add(M.steel, new THREE.TorusGeometry(0.07, 0.012, 6, 16), [1.6 + dx, 0.91, 3.66 + dz], [Math.PI / 2, 0, 0]);
  // chimney
  k.box(M.steel, [1.6, 1.85, 3.72], [0.8, 0.12, 0.5]);
  k.box(M.steel, [1.6, 2.15, 3.86], [0.3, 0.6, 0.22]);
  // upper cabinets
  k.box(M.kitchenUpper, [0.85 + 0.35, 1.95, 3.8], [0.7, 0.7, 0.35], 1);
  k.box(M.kitchenUpper, [2.65, 1.95, 3.8], [1.0, 0.7, 0.35], 1);
  k.box(M.kitchenUpper, [3.75, 1.95, 3.8], [1.0, 0.7, 0.35], 1);
  for (const x of [1.2, 2.65, 3.75]) k.box(M.handle, [x, 1.65, 3.62], [0.25, 0.02, 0.02]);
  // fridge
  k.box(M.steel, [0.85, 0.9, 2.3], [0.6, 1.8, 0.65], 1);
  k.box(M.frameBlack, [1.16, 1.2, 2.3], [0.01, 0.005, 0.6]);
  k.box(M.handle, [1.17, 1.4, 2.05], [0.02, 0.4, 0.02]);
  // microwave + kettle
  k.box(M.blackGlass, [4.15, 1.05, 2.05], [0.4, 0.3, 0.5]);
  k.add(M.steel, new THREE.CylinderGeometry(0.08, 0.1, 0.22, 12), [4.1, 1.0, 3.0]);

  // ================= MASTER BEDROOM =================
  // king bed
  k.box(M.laminate, [-2.3, 0.18, -2.75], [1.95, 0.3, 2.15], 1);
  k.box(M.sheet, [-2.3, 0.42, -2.75], [1.85, 0.2, 2.05], 1);
  k.box(M.duvet, [-2.3, 0.53, -2.45], [1.95, 0.06, 1.45], 1);
  k.box(M.throw, [-2.3, 0.565, -1.95], [1.97, 0.02, 0.45], 1);
  k.box(M.headboard, [-2.3, 0.85, -3.86], [2.3, 1.3, 0.12], 1);
  k.box(M.headboard, [-2.3, 1.25, -3.93], [3.4, 2.1, 0.03], 1);
  // side tables + lamps
  for (const x of [-3.65, -0.95]) {
    // bedside tables are real models; lamps sit on top
    k.add(M.pot, new THREE.CylinderGeometry(0.05, 0.08, 0.25, 10), [x, 0.825, -3.55]);
    k.add(M.lampShade, new THREE.CylinderGeometry(0.12, 0.17, 0.2, 14), [x, 1.03, -3.55]);
  }
  // wardrobe (sliding, with mirror panel)
  k.box(M.laminate, [-4.18, 1.1, -1.6], [0.6, 2.2, 1.9], 1);
  k.box(M.mirror, [-3.875, 1.1, -1.15], [0.01, 2.0, 0.85]);
  k.box(M.handle, [-3.87, 1.1, -1.75], [0.02, 0.6, 0.02]);
  // AC + rug + art
  k.box(M.acWhite, [-2.3, 2.25, -3.82], [0.95, 0.3, 0.22], 1);
  k.box(M.rug2, [-2.3, 0.025, -1.2], [1.8, 0.01, 1.0], 1.8);
  // pillows (rounded below), bench
  k.box(M.laminate, [-2.3, 0.25, -1.3], [1.4, 0.06, 0.4], 1);
  k.box(M.cushionCream, [-2.3, 0.3, -1.3], [1.35, 0.06, 0.38], 1);

  // ================= BEDROOM 2 =================
  k.box(M.laminateLight, [3.1, 0.18, -2.85], [1.55, 0.3, 2.05], 1);
  k.box(M.sheet, [3.1, 0.42, -2.85], [1.48, 0.2, 1.95], 1);
  k.box(M.duvet2, [3.1, 0.53, -2.55], [1.56, 0.06, 1.35], 1);
  k.box(M.laminateLight, [3.1, 0.7, -3.9], [1.7, 0.9, 0.08], 1);
  // study desk + chair + laptop + shelf
  k.box(M.laminateLight, [2.0, 0.74, -1.3], [0.55, 0.04, 1.1], 1);
  k.box(M.laminateLight, [1.75, 0.37, -1.3], [0.04, 0.72, 1.05], 1);
  k.box(M.laminateLight, [2.25, 0.37, -0.8], [0.5, 0.72, 0.04], 1);
  k.box(M.blackGlass, [2.0, 0.77, -1.35], [0.3, 0.015, 0.38]);
  k.box(M.blackGlass, [1.88, 0.9, -1.35], [0.02, 0.24, 0.38], 1, [0, 0, -0.25]);
  k.box(M.sofaCushion, [2.55, 0.46, -1.3], [0.42, 0.06, 0.42]);
  k.box(M.frame, [2.75, 0.75, -1.3], [0.04, 0.55, 0.42]);
  k.add(M.frame, new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6), [2.55, 0.22, -1.3]);
  k.box(M.laminate, [1.62, 1.55, -1.3], [0.25, 0.03, 1.0]);
  for (let i = 0; i < 9; i++) k.box(M.book[i % 5], [1.62, 1.68, -1.7 + i * 0.09], [0.2, 0.24, 0.06]);
  // wardrobe niche
  k.box(M.laminateLight, [4.18, 1.1, -1.3], [0.55, 2.2, 1.3], 1);
  k.box(M.handle, [3.895, 1.1, -1.3], [0.02, 0.5, 0.02]);

  // ================= MASTER BATHROOM =================
  // wall tiles up to 2.1 m (inner faces)
  k.box(M.bathWall, [0.08, 1.05, -2.25], [0.02, 2.1, 3.5], 0.6);
  k.box(M.bathWall, [1.42, 1.05, -2.25], [0.02, 2.1, 3.5], 0.6);
  k.box(M.bathAccent, [0.75, 1.05, -3.92], [1.3, 2.1, 0.02], 0.6);
  // shower zone with glass partition
  k.box(M.glass, [0.55, 1.0, -3.0], [0.9, 2.0, 0.02]);
  k.box(M.frame, [0.55, 2.0, -3.0], [0.9, 0.03, 0.04]);
  k.add(M.steel, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 20), [0.75, 2.05, -3.55]);
  k.box(M.steel, [0.75, 2.1, -3.8], [0.03, 0.03, 0.25]);
  k.box(M.steel, [1.35, 1.1, -3.55], [0.03, 0.15, 0.06]);
  // wall-hung WC
  k.box(M.whiteGloss, [1.2, 0.42, -2.2], [0.38, 0.32, 0.55], 1);
  k.box(M.whiteGloss, [1.2, 0.6, -2.2], [0.4, 0.04, 0.57], 1);
  k.box(M.whiteGloss, [1.36, 0.8, -2.2], [0.08, 0.6, 0.5], 1);
  // vanity + basin + mirror + tap
  k.box(M.laminate, [0.28, 0.7, -1.75], [0.45, 0.35, 0.8], 1);
  k.box(M.whiteGloss, [0.3, 0.92, -1.75], [0.42, 0.1, 0.6], 1);
  k.box(M.mirror, [0.1, 1.5, -1.75], [0.02, 0.8, 0.6]);
  k.box(M.steel, [0.13, 1.05, -1.75], [0.12, 0.03, 0.03]);
  k.box(M.whiteGloss, [0.75, 0.035, -1.2], [0.5, 0.02, 0.35]); // bath mat
  // towel
  k.box(M.duvet2, [1.38, 1.4, -1.5], [0.04, 0.6, 0.4]);

  // ================= COMMON TOILET =================
  k.box(M.bathWall, [3.08, 1.05, 0.55], [0.02, 2.1, 2.1], 0.6);
  k.box(M.bathWall, [4.42, 1.05, 0.55], [0.02, 2.1, 2.1], 0.6);
  k.box(M.whiteGloss, [4.15, 0.4, 0.0], [0.5, 0.35, 0.4], 1);
  k.box(M.whiteGloss, [4.15, 0.62, -0.2], [0.45, 0.4, 0.12], 1);
  k.box(M.whiteGloss, [4.2, 0.85, 1.25], [0.4, 0.12, 0.4], 1);
  k.box(M.mirror, [4.41, 1.4, 1.25], [0.01, 0.6, 0.45]);

  // ================= BALCONY =================
  // table set + plants: real models

  return k.build();
}

const hotspotPos: Record<string, [number, number, number]> = {
  living: [-2.6, 1.2, 1.7],
  kitchen: [2.6, 1.4, 2.8],
  master: [-2.3, 1.2, -2.2],
  bed2: [3.1, 1.2, -2.2],
  bath: [0.75, 1.4, -2.4],
  balcony: [-2.0, 1.2, 4.75],
};

export function FlatInterior() {
  const g = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const parts = useMemo(() => buildStatic(), []);
  const M = mats();

  useFrame(() => {
    if (!g.current || !inner.current) return;
    const v = live.interior;
    g.current.visible = v > 0.01;
    // walls & furniture "grow" out of the floor as you arrive
    inner.current.scale.y = Math.max(0.001, Math.min(1, (v - 0.3) / 0.6));
    g.current.position.y = -0.5 + v * 0.5;
  });

  const hotspotOpacity = () => Math.max(0, (live.interior - 0.8) * 5);

  return (
    <group ref={g} position={[0, 0, INTERIOR_Z]} visible={false}>
      <group ref={inner}>
        <KitMeshes parts={parts} />
        <Models items={FURNITURE} />
        {/* soft rounded items */}
        {[-2.85, -1.75].map((x) => (
          <RoundedBox key={x} args={[0.75, 0.16, 0.45]} radius={0.07} smoothness={3} position={[x, 0.62, -3.45]} material={M.sheet} castShadow />
        ))}
        <RoundedBox args={[0.7, 0.15, 0.42]} radius={0.07} smoothness={3} position={[3.1, 0.62, -3.5]} material={M.sheet} castShadow />
      </group>
      {/* warm interior lights */}
      <pointLight position={[-2.3, 2.3, 1.8]} intensity={5} distance={6} decay={1.6} color="#ffd8a6" />
      <pointLight position={[2.4, 2.3, 2.2]} intensity={4} distance={5} decay={1.6} color="#fff0d8" />
      <pointLight position={[-1.0, 2.3, -2.2]} intensity={4.5} distance={6.5} decay={1.6} color="#ffd8a6" />
      {flatRooms.map((r) => (
        <LabelAnchor key={r.key} id={`room-${r.key}`} position={hotspotPos[r.key]} opacity={hotspotOpacity} />
      ))}
    </group>
  );
}
