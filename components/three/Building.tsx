'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { FLOOR_H, floorBaseY, live } from '@/lib/sceneState';
import { units, type Unit } from '@/content/project';
import { Kit, KitMeshes } from '@/lib/kit';
import { plaster, tiles, wood, grass, signText, rng } from '@/lib/textures';
import { pbr } from '@/lib/pbr';
import { LabelAnchor } from './FadeHtml';

// Plan: 4 units in a row along X with a stair/lift core in the middle.
const W = 26; // width (x)
const D = 12; // depth (z)
const T = 0.23; // wall thickness
const UNIT_X: [number, number][] = [
  [-13, -7.5],
  [-7.5, -2],
  [2, 7.5],
  [7.5, 13],
];

// ---------- materials (created once, client-side) ----------
let _m: ReturnType<typeof createMats> | null = null;
function createMats() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    wall: pbr('plastered_wall_02', { color: '#f3efe8', normalScale: 0.5 }),
    charcoal: std({ color: '#2f3235', roughness: 0.55, metalness: 0.2 }),
    bronze: std({ color: '#3a332c', roughness: 0.3, metalness: 0.85 }),
    glassBlue: std({ color: '#2a3c4a', roughness: 0.03, metalness: 0.9, envMapIntensity: 2.4 }),
    planter: std({ color: '#d9d4cc', roughness: 0.8 }),
    wallWhite: pbr('white_plaster_02', { color: '#fbf8f2', normalScale: 0.5 }),
    wallGrey: std({ map: plaster('#b9b4ab'), roughness: 0.9 }),
    stone: std({ map: tiles('#8f8a82', '#6f6a63', 2, 4, 0.12), roughness: 0.85 }),
    cladding: std({ map: wood('#8a5634'), roughness: 0.6 }),
    terracotta: std({ map: tiles('#b4592e', '#7c3b1d', 1, 6, 0.1), roughness: 0.8 }),
    balconyFloor: std({ map: tiles('#c9b7a0', '#9c8b75', 2, 2, 0.06), roughness: 0.7 }),
    frame: std({ color: '#3a3b3d', roughness: 0.35, metalness: 0.7 }),
    frameLight: std({ color: '#c9c9c7', roughness: 0.35, metalness: 0.6 }),
    steel: std({ color: '#d0d3d6', roughness: 0.25, metalness: 0.9 }),
    glassLit: std({
      color: '#2c2118',
      emissive: '#ffb767',
      emissiveIntensity: 0.22,
      roughness: 0.06,
      metalness: 0.3,
      envMapIntensity: 1.6,
    }),
    glassWarm: std({
      color: '#25303b',
      emissive: '#ff9f4a',
      emissiveIntensity: 0.05,
      roughness: 0.05,
      metalness: 0.6,
      envMapIntensity: 1.8,
    }),
    glassDark: std({ color: '#1a2430', roughness: 0.04, metalness: 0.9, envMapIntensity: 2 }),
    shopGlass: std({
      color: '#1e2a33',
      emissive: '#ffe3b8',
      emissiveIntensity: 0.25,
      roughness: 0.05,
      metalness: 0.4,
      envMapIntensity: 1.6,
    }),
    railGlass: new THREE.MeshPhysicalMaterial({
      color: '#a7c3d3',
      transparent: true,
      opacity: 0.32,
      roughness: 0.05,
      metalness: 0.1,
      envMapIntensity: 1.5,
      depthWrite: false,
    }),
    slab: pbr('concrete_floor_02', { color: '#e6e0d6' }),
    floorInside: std({ map: tiles('#d8c8b0', '#b8a891', 4, 4, 0.04), roughness: 0.6 }),
    grass: std({ map: grass([2, 2]), roughness: 1 }),
    leaf: std({ color: '#4f7a34', roughness: 0.85 }),
    pot: std({ color: '#8a4a2a', roughness: 0.8 }),
    solar: std({ color: '#1b2a4a', roughness: 0.2, metalness: 0.7, envMapIntensity: 2 }),
    tank: std({ color: '#1f1f1f', roughness: 0.6 }),
    deck: std({ map: wood('#9c6b43'), roughness: 0.7 }),
    core: std({ map: plaster('#8a8278'), roughness: 0.9 }),
    status: {
      available: std({ color: '#2fbf71', emissive: '#2fbf71', emissiveIntensity: 0.6, transparent: true, opacity: 0 }),
      booked: std({ color: '#e5484d', emissive: '#e5484d', emissiveIntensity: 0.5, transparent: true, opacity: 0 }),
      hold: std({ color: '#f5a524', emissive: '#f5a524', emissiveIntensity: 0.55, transparent: true, opacity: 0 }),
    },
    selected: new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.25, depthWrite: false }),
  };
}
const mats = () => (_m ??= createMats());

// Glass pane in an aluminium frame, mounted on a wall face.
// side: +1 = front (+z), -1 = back (-z); for side walls use axis 'x'.
function windowUnit(
  k: Kit,
  M: ReturnType<typeof mats>,
  opts: { cx: number; cy: number; w: number; h: number; face: number; axis: 'z' | 'x'; glass: THREE.Material; chajja?: boolean; sill?: boolean; mullions?: number }
) {
  const { cx, cy, w, h, face, axis, glass } = opts;
  const out = face * 0.02;
  const fr = 0.06;
  const place = (along: number, y: number, outward: number, s: [number, number, number], m: THREE.Material) => {
    if (axis === 'z') k.box(m, [cx + along, y, face * (D / 2) + outward], s);
    else k.box(m, [face * (W / 2) + outward, y, cx + along], [s[2], s[1], s[0]]);
  };
  place(0, cy, out, [w, h, 0.03], glass);
  place(0, cy + h / 2, out + face * 0.03, [w + fr * 2, fr, 0.08], M.frame);
  place(0, cy - h / 2, out + face * 0.03, [w + fr * 2, fr, 0.08], M.frame);
  place(-w / 2, cy, out + face * 0.03, [fr, h, 0.08], M.frame);
  place(w / 2, cy, out + face * 0.03, [fr, h, 0.08], M.frame);
  const n = opts.mullions ?? 1;
  for (let i = 1; i <= n; i++) place(-w / 2 + (w * i) / (n + 1), cy, out + face * 0.03, [0.04, h, 0.07], M.frame);
  if (opts.sill !== false) place(0, cy - h / 2 - 0.05, face * 0.06, [w + 0.3, 0.06, 0.16], M.wallWhite);
  if (opts.chajja) {
    // modern box-frame surround instead of a traditional sunshade
    const d = 0.38;
    place(0, cy + h / 2 + 0.1, face * (d / 2), [w + 0.4, 0.2, d], M.charcoal);
    place(0, cy - h / 2 - 0.1, face * (d / 2), [w + 0.4, 0.2, d], M.charcoal);
    place(-w / 2 - 0.1, cy, face * (d / 2), [0.2, h + 0.4, d], M.charcoal);
    place(w / 2 + 0.1, cy, face * (d / 2), [0.2, h + 0.4, d], M.charcoal);
  }
}

function buildFloor(floor: number) {
  const M = mats();
  const k = new Kit();
  const r = rng(floor * 17 + 3);
  const glassPick = () => {
    const v = r();
    return v < 0.4 ? M.glassLit : v < 0.75 ? M.glassWarm : M.glassDark;
  };
  const h = FLOOR_H;
  const wallH = h - 0.32;
  const yWall = 0.16 + wallH / 2;
  const ground = floor === 0;

  // slab with projecting white edge band
  k.box(M.slab, [0, 0, 0], [W, 0.32, D], 2);
  k.box(M.wallWhite, [0, 0, D / 2 + 0.08], [W + 0.3, 0.34, 0.16], 2);
  k.box(M.wallWhite, [0, 0, -D / 2 - 0.08], [W + 0.3, 0.34, 0.16], 2);
  k.box(M.wallWhite, [W / 2 + 0.08, 0, 0], [0.16, 0.34, D + 0.3], 2);
  k.box(M.wallWhite, [-W / 2 - 0.08, 0, 0], [0.16, 0.34, D + 0.3], 2);
  k.box(M.floorInside, [0, 0.17, 0], [W - 0.5, 0.02, D - 0.5], 2);

  // outer + partition walls
  const wallMat = ground ? M.stone : M.wall;
  k.box(wallMat, [-W / 2 + T / 2, yWall, 0], [T, wallH, D], 2);
  k.box(wallMat, [W / 2 - T / 2, yWall, 0], [T, wallH, D], 2);
  k.box(M.wall, [0, yWall, -D / 2 + T / 2], [W, wallH, T], 2);
  k.box(M.wall, [-2, yWall, 0], [T, wallH, D], 2);
  k.box(M.wall, [2, yWall, 0], [T, wallH, D], 2);
  k.box(M.wall, [-7.5, yWall, 0], [0.18, wallH, D], 2);
  k.box(M.wall, [7.5, yWall, 0], [0.18, wallH, D], 2);
  // internal room partitions (so the plan reads from above)
  UNIT_X.forEach(([x0, x1]) => {
    const cx = (x0 + x1) / 2;
    k.box(M.wall, [cx, yWall, -1], [x1 - x0 - 0.3, wallH, 0.12], 2);
    k.box(M.wall, [cx + 0.6, yWall, -3.5], [0.12, wallH, 5], 2);
  });
  // core: stairs (stepped) + lift shaft
  for (let s = 0; s < 10; s++) k.box(M.core, [-0.9, 0.25 + s * 0.17, -4.6 + s * 0.28], [1.6, 0.17, 0.28]);
  k.box(M.wallGrey, [1.0, yWall, -3.5], [1.6, wallH, 1.8], 2);

  if (ground) {
    UNIT_X.forEach(([x0, x1], i) => {
      const cx = (x0 + x1) / 2;
      const w = x1 - x0 - 0.5;
      // shopfront
      k.box(M.shopGlass, [cx, 1.45, D / 2 - 0.1], [w, 2.6, 0.04]);
      for (let m = 0; m <= 4; m++) k.box(M.frame, [cx - w / 2 + (w * m) / 4, 1.45, D / 2 - 0.05], [0.07, 2.6, 0.1]);
      k.box(M.frame, [cx, 2.3, D / 2 - 0.05], [w, 0.07, 0.1]);
      k.box(M.frame, [cx, 0.17, D / 2 - 0.05], [w, 0.08, 0.12]);
      // wall above shopfront
      k.box(M.charcoal, [cx, 3.0, D / 2 - T / 2], [w + 0.5, 0.5, T], 2);
      // slim cantilevered canopy with timber soffit
      k.box(M.wallWhite, [cx, 2.9, D / 2 + 0.8], [w + 0.4, 0.14, 1.6]);
      k.box(M.cladding, [cx, 2.82, D / 2 + 0.8], [w + 0.3, 0.02, 1.5], 1);
      // back windows
      windowUnit(k, M, { cx, cy: 1.7, w: 2.2, h: 1.3, face: -1, axis: 'z', glass: glassPick(), chajja: true });
      if (i === 0 || i === 3)
        windowUnit(k, M, { cx: 1, cy: 1.7, w: 1.8, h: 1.3, face: i === 0 ? -1 : 1, axis: 'x', glass: glassPick(), chajja: true });
    });
    // entrance lobby
    k.box(M.glassLit, [0, 1.3, D / 2 - 0.1], [3.6, 2.3, 0.04]);
    k.box(M.frame, [0, 1.3, D / 2 - 0.05], [0.06, 2.3, 0.1]);
    k.box(M.frame, [0, 2.45, D / 2 - 0.05], [3.7, 0.08, 0.1]);
    k.box(M.charcoal, [0, 2.95, D / 2 - T / 2], [4, 0.6, T], 2);
    k.box(M.wallWhite, [0, 3.0, D / 2 + 1.1], [5.2, 0.22, 2.2]);
    k.box(M.steel, [-2.4, 1.5, D / 2 + 2.05], [0.1, 3, 0.1]);
    k.box(M.steel, [2.4, 1.5, D / 2 + 2.05], [0.1, 3, 0.1]);
    // steps
    k.box(M.stone, [0, -0.05, D / 2 + 0.6], [4.4, 0.2, 1.2], 1);
    k.box(M.stone, [0, -0.15, D / 2 + 1.5], [4.8, 0.2, 0.8], 1);
  } else {
    UNIT_X.forEach(([x0, x1], i) => {
      const cx = (x0 + x1) / 2;
      const mirror = i >= 2 ? -1 : 1; // mirror flats on the right
      const living = cx - mirror * 0.95; // living-room side of the facade
      const bed = cx + mirror * 1.85; // bedroom side
      const zf = D / 2 - 0.1;
      // living: floor-to-ceiling glass curtain wall with slim bronze mullions
      const gw = 3.4;
      k.box(floor % 2 ? M.glassBlue : glassPick(), [living, yWall, zf], [gw, wallH, 0.04]);
      for (let m = 0; m <= 3; m++) k.box(M.bronze, [living - gw / 2 + (gw * m) / 3, yWall, zf + 0.03], [0.05, wallH, 0.08]);
      k.box(M.bronze, [living, 0.2, zf + 0.03], [gw, 0.08, 0.08]);
      k.box(M.bronze, [living, wallH + 0.12, zf + 0.03], [gw, 0.08, 0.08]);
      // bedroom: charcoal panel with a tall slot window and a timber slat screen
      const bw0 = x1 - x0 - gw;
      k.box(M.charcoal, [bed, yWall, D / 2 - T / 2], [bw0, wallH, T], 2);
      windowUnit(k, M, { cx: bed, cy: 1.5, w: 1.0, h: 2.3, face: 1, axis: 'z', glass: glassPick(), sill: false, mullions: 0 });
      for (let s = -4; s <= 4; s++) k.box(M.cladding, [bed + s * 0.14, yWall, D / 2 + 0.28], [0.06, wallH, 0.12], 1);
      // staggered cantilevered balcony (shifts on alternate floors for a modern rhythm)
      const bx = living + (floor % 2 ? 0 : mirror * 0.5);
      const bw = 3.6;
      const bd = floor % 2 ? 1.8 : 1.4;
      k.box(M.slab, [bx, 0, D / 2 + bd / 2], [bw, 0.22, bd], 2);
      k.box(M.balconyFloor, [bx, 0.12, D / 2 + bd / 2], [bw - 0.1, 0.02, bd - 0.06], 0.6);
      k.box(M.wallWhite, [bx, -0.04, D / 2 + bd], [bw + 0.1, 0.42, 0.12], 2); // thick white slab edge
      k.box(M.wallWhite, [bx - mirror * (bw / 2 + 0.05), -0.04, D / 2 + bd / 2], [0.12, 0.42, bd + 0.1], 2);
      k.box(M.wallWhite, [bx + mirror * (bw / 2 + 0.05), -0.04, D / 2 + bd / 2], [0.12, 0.42, bd + 0.1], 2);
      // frameless glass balustrade
      k.box(M.railGlass, [bx, 0.66, D / 2 + bd - 0.04], [bw - 0.1, 1.05, 0.02]);
      k.box(M.railGlass, [bx + mirror * (bw / 2 - 0.03), 0.66, D / 2 + bd / 2], [0.02, 1.05, bd - 0.1]);
      k.box(M.bronze, [bx, 0.18, D / 2 + bd - 0.04], [bw - 0.1, 0.06, 0.06]);
      // built-in planter with cascading greenery (like the reference photo)
      const px = bx - mirror * (bw / 2 - 0.35);
      k.box(M.planter, [px, 0.4, D / 2 + bd / 2], [0.5, 0.55, bd - 0.1], 1);
      for (let p = 0; p < 4; p++)
        k.add(M.leaf, new THREE.SphereGeometry(0.24 + r() * 0.08, 8, 6), [px + (r() - 0.5) * 0.25, 0.75 + r() * 0.15, D / 2 + 0.25 + p * ((bd - 0.4) / 3)], [0, 0, 0], [1, 1.3, 1]);
      if (r() > 0.4) k.add(M.leaf, new THREE.SphereGeometry(0.3, 8, 6), [px, 0.3, D / 2 + bd + 0.05], [0, 0, 0], [0.8, 1.6, 0.5]); // spill-over
      // back windows (two bedrooms + bathroom ventilator)
      windowUnit(k, M, { cx: cx - 1.4, cy: 1.6, w: 1.5, h: 1.35, face: -1, axis: 'z', glass: glassPick(), chajja: true });
      windowUnit(k, M, { cx: cx + 1.6, cy: 1.6, w: 1.5, h: 1.35, face: -1, axis: 'z', glass: glassPick(), chajja: true });
      windowUnit(k, M, { cx: cx + 0.15, cy: 2.2, w: 0.6, h: 0.45, face: -1, axis: 'z', glass: M.glassDark, sill: false });
      if (i === 0 || i === 3) {
        const face = i === 0 ? -1 : 1;
        windowUnit(k, M, { cx: 1.5, cy: 1.6, w: 1.6, h: 1.35, face, axis: 'x', glass: glassPick(), chajja: true });
        windowUnit(k, M, { cx: -3.2, cy: 1.6, w: 1.2, h: 1.35, face, axis: 'x', glass: glassPick(), chajja: true });
      }
    });
    // core front: vertical timber cladding with a full-height glass slot
    k.box(M.charcoal, [0, yWall, D / 2 - T / 2], [4, wallH, T], 1.5);
    for (let s = -12; s <= 12; s++) if (Math.abs(s) > 3) k.box(M.cladding, [s * 0.16, yWall, D / 2 + 0.05], [0.08, wallH, 0.1], 1);
    k.box(M.glassBlue, [0, yWall, D / 2 + 0.02], [0.9, wallH, 0.04]);
  }

  // deep white frame fins: unit boundaries + building ends (strong modern grid)
  if (!ground) {
    for (const x of [-7.5, 7.5]) k.box(M.wallWhite, [x, h / 2, D / 2 + 1.0], [0.3, h, 2.0], 2);
    for (const x of [-W / 2 + 0.15, W / 2 - 0.15]) k.box(M.wallWhite, [x, h / 2, D / 2 + 1.0], [0.3, h, 2.0], 2);
    for (const x of [-2.1, 2.1]) k.box(M.charcoal, [x, h / 2, D / 2 + 0.4], [0.25, h, 0.8], 1.5);
  } else {
    // ground: charcoal columns
    for (const x of [-13, -7.5, -2.1, 2.1, 7.5, 13]) k.box(M.charcoal, [x === -13 ? x + 0.2 : x === 13 ? x - 0.2 : x, h / 2, D / 2 + 0.1], [0.4, h, 0.4], 1.5);
  }

  return k.build();
}

function buildRoof() {
  const M = mats();
  const k = new Kit();
  k.box(M.slab, [0, 0, 0], [W, 0.32, D], 2);
  k.box(M.wallWhite, [0, 0, D / 2 + 0.08], [W + 0.3, 0.34, 0.16], 2);
  k.box(M.wallWhite, [0, 0, -D / 2 - 0.08], [W + 0.3, 0.34, 0.16], 2);
  // parapet + coping
  k.box(M.wall, [0, 0.65, D / 2 - 0.1], [W, 1, 0.2], 2);
  k.box(M.wall, [0, 0.65, -D / 2 + 0.1], [W, 1, 0.2], 2);
  k.box(M.wall, [-W / 2 + 0.1, 0.65, 0], [0.2, 1, D], 2);
  k.box(M.wall, [W / 2 - 0.1, 0.65, 0], [0.2, 1, D], 2);
  k.box(M.wallWhite, [0, 1.18, D / 2 - 0.1], [W + 0.1, 0.06, 0.3]);
  k.box(M.wallWhite, [0, 1.18, -D / 2 + 0.1], [W + 0.1, 0.06, 0.3]);
  // lift machine room + feature frame
  k.box(M.wall, [0, 1.6, -2], [4.2, 3, 5.4], 2);
  k.box(M.cladding, [0, 3.2, -2], [4.6, 0.25, 5.8], 1);
  k.box(M.stone, [0, 1.6, 0.72], [4.2, 3, 0.06], 1.5);
  // water tanks (black PVC, typical in Maharashtra)
  k.add(M.tank, new THREE.CylinderGeometry(0.75, 0.75, 1.5, 20), [-0.9, 4.1, -3]);
  k.add(M.tank, new THREE.CylinderGeometry(0.75, 0.75, 1.5, 20), [0.9, 4.1, -3]);
  // terrace garden: lawn, planters, pergola, yoga deck
  k.box(M.grass, [-8, 0.22, 0.5], [8, 0.1, 6], 1);
  k.box(M.wallWhite, [-8, 0.3, 3.6], [8.2, 0.4, 0.2]);
  for (let i = 0; i < 6; i++) {
    k.add(M.pot, new THREE.CylinderGeometry(0.3, 0.22, 0.5, 12), [-11.5 + i * 1.4, 0.4, -4.8]);
    k.add(M.leaf, new THREE.SphereGeometry(0.45, 10, 8), [-11.5 + i * 1.4, 0.95, -4.8], [0, 0, 0], [1, 1.3, 1]);
  }
  k.box(M.deck, [8, 0.22, 0.5], [7, 0.1, 6], 1);
  // floating roof canopy over the deck: thin white slab on slender steel columns, timber soffit
  k.box(M.wallWhite, [7.6, 3.1, 1.2], [10.6, 0.3, 8.4], 2);
  k.box(M.cladding, [7.6, 2.94, 1.2], [10.4, 0.02, 8.2], 1);
  for (const [x, z] of [
    [3.5, -2.4],
    [3.5, 4.6],
    [12.4, -2.4],
    [12.4, 4.6],
  ])
    k.box(M.steel, [x, 1.5, z], [0.1, 2.9, 0.1]);
  // glass balustrade on the front parapet line
  k.box(M.railGlass, [0, 1.65, D / 2 - 0.1], [W - 0.4, 0.9, 0.02]);
  // solar panels on frames
  for (let i = 0; i < 4; i++) {
    k.box(M.solar, [-11 + i * 2.1, 0.9, -4.3], [1.9, 0.05, 1.2], 1, [-0.35, 0, 0]);
    k.box(M.frameLight, [-11 + i * 2.1, 0.55, -3.9], [0.05, 0.6, 0.05]);
  }
  return k.build();
}

// ---------- coloured unit overlays used in "Choose your flat" ----------
function UnitOverlay({ unit, selected, onSelect }: { unit: Unit; selected: boolean; onSelect: (id: string) => void }) {
  const M = mats();
  const [x0, x1] = UNIT_X[unit.index];
  const cx = (x0 + x1) / 2;
  const w = x1 - x0 - 0.5;
  const [hover, setHover] = useState(false);
  const glow = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (glow.current) (glow.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(s.clock.elapsedTime * 4) * 0.1;
  });
  return (
    <group position={[cx, 0.4, 0]}>
      <mesh
        material={M.status[unit.status]}
        onClick={(e) => {
          if (live.highlight < 0.5) return;
          e.stopPropagation();
          onSelect(unit.id);
        }}
        onPointerOver={(e) => {
          if (live.highlight < 0.5) return;
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = '';
        }}
      >
        <boxGeometry args={[w, 0.2 + (hover ? 0.4 : 0), D - 1]} />
      </mesh>
      {selected && (
        <mesh ref={glow} position={[0, 1.4, 0]} material={M.selected.clone()}>
          <boxGeometry args={[w + 0.3, 2.8, D - 0.4]} />
        </mesh>
      )}
    </group>
  );
}

export function Building({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  const root = useRef<THREE.Group>(null);
  const floors = useRef<(THREE.Group | null)[]>([]);
  const overlays = useRef<(THREE.Group | null)[]>([]);
  const selectedFloor = units.find((u) => u.id === selectedId)?.floor ?? 1;

  const floorParts = useMemo(() => [0, 1, 2, 3, 4, 5].map((f) => buildFloor(f)), []);
  const roofParts = useMemo(() => buildRoof(), []);
  const signs = useMemo(
    () => ({
      main: new THREE.MeshStandardMaterial({
        map: signText('MORYA COMPLEX', '#1c140f', '#f5b041', 1024, 128),
        emissive: '#ffffff',
        emissiveMap: signText('MORYA COMPLEX', '#1c140f', '#f5b041', 1024, 128),
        emissiveIntensity: 1.2,
      }),
      office: [1, 2, 3, 4].map(
        (n) =>
          new THREE.MeshStandardMaterial({
            map: signText(`OFFICE G-0${n}`, '#f4efe6', '#3a2a1e'),
            emissive: '#ffffff',
            emissiveMap: signText(`OFFICE G-0${n}`, '#f4efe6', '#3a2a1e'),
            emissiveIntensity: 0.5,
          })
      ),
    }),
    []
  );

  const byFloor = useMemo(() => {
    const map: Unit[][] = [[], [], [], [], [], []];
    units.forEach((u) => map[u.floor].push(u));
    return map;
  }, []);

  useFrame((state) => {
    if (root.current) root.current.rotation.y = live.yaw + live.sway * Math.sin(state.clock.elapsedTime * 0.25) * 0.22;
    for (let f = 0; f <= 6; f++) {
      const g = floors.current[f];
      if (g) g.position.y = floorBaseY(f, live.explode, live.isolate, selectedFloor);
    }
    const M = mats();
    const o = live.highlight * 0.6;
    M.status.available.opacity = o;
    M.status.booked.opacity = o;
    M.status.hold.opacity = o;
    overlays.current.forEach((g, f) => {
      if (g) g.visible = live.highlight > 0.02 && f === selectedFloor;
    });
  });

  const labelOpacity = () => Math.max(0, live.labels * 1.4 - 0.4);

  return (
    <group ref={root}>
      {[0, 1, 2, 3, 4, 5].map((f) => (
        <group key={f} ref={(g) => void (floors.current[f] = g)}>
          <KitMeshes parts={floorParts[f]} />
          {f === 0 && (
            <>
              <mesh position={[0, 3.12, D / 2 + 2.22]} material={signs.main}>
                <planeGeometry args={[4.8, 0.6]} />
              </mesh>
              {UNIT_X.map(([x0, x1], i) => (
                <mesh key={i} position={[(x0 + x1) / 2, 3.05, D / 2 + 0.01]} material={signs.office[i]}>
                  <planeGeometry args={[3.2, 0.42]} />
                </mesh>
              ))}
            </>
          )}
          <group ref={(g) => void (overlays.current[f] = g)} visible={false}>
            {byFloor[f].map((u) => (
              <UnitOverlay key={u.id} unit={u} selected={u.id === selectedId} onSelect={onSelect} />
            ))}
          </group>
          <LabelAnchor id={`floor-${f}`} position={[W / 2 + 1.5, 1.6, D / 2]} opacity={labelOpacity} />
        </group>
      ))}
      <group ref={(g) => void (floors.current[6] = g)}>
        <KitMeshes parts={roofParts} />
        <LabelAnchor id="floor-6" position={[W / 2 + 1.5, 1.2, D / 2]} opacity={labelOpacity} />
      </group>
    </group>
  );
}

export const BUILDING = { W, D };
