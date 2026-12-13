'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { pbr } from '@/lib/pbr';

// Procedural Sahyadri-style mountain range around the site: a ring of eroded terrain with
// flat-topped, stepped basalt ridges (typical of the Deccan around Karad), coloured by
// height and slope, and softened by distance haze (scene fog).

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, oct: number) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    s += amp * noise(x * f, y * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return s / (1 - Math.pow(0.5, oct));
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const R0 = 210;
const R1 = 700;

function height(x: number, z: number) {
  const r = Math.hypot(x, z);
  const env = smooth(R0, R0 + 110, r) * (0.75 + 0.25 * smooth(R0 + 150, R1, r));
  const big = fbm(x / 260 + 7, z / 260 - 3, 4);
  const ridge = 1 - Math.abs(2 * fbm(x / 120 + 2, z / 120 + 9, 5) - 1);
  const detail = fbm(x / 28, z / 28, 4);
  let h = env * (25 + 120 * big * big + 55 * ridge * big + 10 * detail);
  // Deccan step terraces: flatten into plateaus with cliff bands
  const step = 22;
  const t = h / step;
  const terr = (Math.floor(t) + smooth(0.7, 1, t - Math.floor(t))) * step;
  h = h * 0.45 + terr * 0.55;
  return h - 4;
}

const C = {
  valley: new THREE.Color('#6e8a3e'),
  forest: new THREE.Color('#34502a'),
  forest2: new THREE.Color('#4a6431'),
  grass: new THREE.Color('#9a9a5c'),
  rock: new THREE.Color('#6a5b4c'),
  rockDark: new THREE.Color('#4a4038'),
};

export function Mountains({ quality }: { quality: 'high' | 'low' }) {
  const { geo, mat } = useMemo(() => {
    const seg = quality === 'high' ? 360 : 200;
    const rings = quality === 'high' ? 110 : 60;
    const pos: number[] = [];
    const uv: number[] = [];
    for (let j = 0; j <= rings; j++) {
      // denser rings near the front edge, where detail is seen
      const t = j / rings;
      const r = R0 + (R1 - R0) * t * t;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        pos.push(x, height(x, z), z);
        uv.push(x / 25, z / 25);
      }
    }
    const idx: number[] = [];
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i;
        const b = a + seg + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1); // counter-clockwise from above → normals point up
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // colour by height + slope
    const n = g.attributes.normal as THREE.BufferAttribute;
    const p = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let v = 0; v < p.count; v++) {
      const y = p.getY(v);
      const slope = 1 - n.getY(v);
      const x = p.getX(v);
      const z = p.getZ(v);
      const mix = fbm(x / 40, z / 40, 3);
      c.copy(C.valley).lerp(mix > 0.5 ? C.forest : C.forest2, smooth(5, 30, y));
      c.lerp(C.grass, smooth(60, 120, y) * 0.6 * (1 - slope * 2));
      c.lerp(mix > 0.55 ? C.rockDark : C.rock, smooth(0.28, 0.5, slope)); // basalt cliffs
      col[v * 3] = c.r;
      col[v * 3 + 1] = c.g;
      col[v * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // close-up surface detail from the photo grass normal map
    const m = pbr('leafy_grass', { normalScale: 1.5 });
    m.map = null;
    m.vertexColors = true;
    m.color.set('#ffffff');
    m.roughness = 1;
    return { geo: g, mat: m };
  }, [quality]);

  return <mesh geometry={geo} material={mat} receiveShadow={false} />;
}
