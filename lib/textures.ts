// Procedural textures drawn on <canvas> at runtime.
// No image downloads needed; everything is generated in the browser and cached.
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

export function rng(seed: number) {
  let s = Math.floor(seed * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;

function make(key: string, w: number, h: number, draw: Draw, opts: { srgb?: boolean; repeat?: [number, number] } = {}) {
  const k = key + (opts.repeat ? `@${opts.repeat.join('x')}` : '');
  const hit = cache.get(k);
  if (hit) return hit;
  let base = cache.get(key);
  if (!base) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    let seed = 7;
    for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 100000;
    draw(ctx, w, h, rng(seed));
    base = new THREE.CanvasTexture(c);
    base.wrapS = base.wrapT = THREE.RepeatWrapping;
    base.anisotropy = 8;
    if (opts.srgb !== false) base.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, base);
  }
  if (!opts.repeat) return base;
  const tex = base.clone();
  tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  tex.needsUpdate = true;
  cache.set(k, tex);
  return tex;
}

const shade = (hex: string, amt: number) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amt);
  return `#${c.getHexString()}`;
};

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, alpha = 0.08, size = 2) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha * r()})` : `rgba(0,0,0,${alpha * r()})`;
    const s = size * (0.5 + r());
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}

// ---------- surfaces ----------
export const plaster = (color: string, repeat?: [number, number]) =>
  make(
    `plaster-${color}`,
    256,
    256,
    (ctx, w, h, r) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        const g = ctx.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 40 + r() * 60);
        g.addColorStop(0, `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},0.035)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      speckle(ctx, w, h, r, 9000, 0.09, 1.2);
    },
    { repeat }
  );

export const tiles = (
  base: string,
  grout: string,
  cols: number,
  rows: number,
  variation = 0.04,
  repeat?: [number, number],
  marbleVeins = false
) =>
  make(
    `tiles-${base}-${grout}-${cols}-${rows}-${variation}-${marbleVeins}`,
    512,
    512,
    (ctx, w, h, r) => {
      ctx.fillStyle = grout;
      ctx.fillRect(0, 0, w, h);
      const tw = w / cols;
      const th = h / rows;
      const g = 2;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          ctx.fillStyle = shade(base, (r() - 0.5) * variation);
          ctx.fillRect(x * tw + g, y * th + g, tw - g * 2, th - g * 2);
          if (marbleVeins) {
            ctx.strokeStyle = 'rgba(120,110,100,0.18)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            let px = x * tw + r() * tw;
            let py = y * th;
            ctx.moveTo(px, py);
            for (let k = 0; k < 8; k++) {
              px += (r() - 0.5) * tw * 0.3;
              py += th / 8;
              ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          const sh = ctx.createLinearGradient(x * tw, y * th, x * tw + tw, y * th + th);
          sh.addColorStop(0, 'rgba(255,255,255,0.08)');
          sh.addColorStop(1, 'rgba(0,0,0,0.04)');
          ctx.fillStyle = sh;
          ctx.fillRect(x * tw + g, y * th + g, tw - g * 2, th - g * 2);
        }
    },
    { repeat }
  );

export const wood = (base: string, repeat?: [number, number]) =>
  make(
    `wood-${base}`,
    512,
    512,
    (ctx, w, h, r) => {
      const planks = 6;
      const ph = h / planks;
      for (let p = 0; p < planks; p++) {
        ctx.fillStyle = shade(base, (r() - 0.5) * 0.08);
        ctx.fillRect(0, p * ph, w, ph);
        for (let i = 0; i < 26; i++) {
          ctx.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.12})`;
          ctx.lineWidth = 0.5 + r() * 1.5;
          ctx.beginPath();
          const y0 = p * ph + r() * ph;
          ctx.moveTo(0, y0);
          for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y0 + Math.sin(x * 0.01 + i) * 3 * r());
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(40,20,5,0.45)';
        ctx.fillRect(0, p * ph, w, 1.5);
        const off = r() * w;
        ctx.fillRect(off, p * ph, 1.5, ph);
      }
    },
    { repeat }
  );

export const grass = (repeat?: [number, number]) =>
  make(
    'grass',
    512,
    512,
    (ctx, w, h, r) => {
      ctx.fillStyle = '#5f7f3a';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) {
        const g = ctx.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 60 + r() * 90);
        g.addColorStop(0, r() > 0.5 ? 'rgba(140,150,60,0.25)' : 'rgba(40,70,25,0.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      const greens = ['#4e7030', '#6a8f3f', '#7d9b48', '#3f5f28', '#8aa553'];
      for (let i = 0; i < 26000; i++) {
        ctx.strokeStyle = greens[Math.floor(r() * greens.length)];
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1;
        const x = r() * w;
        const y = r() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    { repeat }
  );

export const dirt = (repeat?: [number, number]) =>
  make(
    'dirt',
    256,
    256,
    (ctx, w, h, r) => {
      ctx.fillStyle = '#8f7c5f';
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, r, 12000, 0.2, 1.5);
    },
    { repeat }
  );

export const asphalt = (repeat?: [number, number]) =>
  make(
    'asphalt',
    256,
    256,
    (ctx, w, h, r) => {
      ctx.fillStyle = '#3c3e42';
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, r, 14000, 0.25, 1.2);
    },
    { repeat }
  );

export const pavers = (repeat?: [number, number]) =>
  make(
    'pavers',
    512,
    512,
    (ctx, w, h, r) => {
      ctx.fillStyle = '#6b665e';
      ctx.fillRect(0, 0, w, h);
      const bw = 64;
      const bh = 32;
      for (let y = 0; y < h / bh; y++)
        for (let x = -1; x < w / bw + 1; x++) {
          const ox = (y % 2) * (bw / 2);
          const tone = r();
          ctx.fillStyle = tone > 0.8 ? '#9c5b45' : shade('#b8b0a2', (r() - 0.5) * 0.12);
          ctx.fillRect(x * bw + ox + 2, y * bh + 2, bw - 4, bh - 4);
        }
      speckle(ctx, w, h, r, 6000, 0.12, 1.2);
    },
    { repeat }
  );

export const roofTiles = (repeat?: [number, number]) =>
  make(
    'roof',
    256,
    256,
    (ctx, w, h, r) => {
      ctx.fillStyle = '#7a3420';
      ctx.fillRect(0, 0, w, h);
      const rows = 12;
      const cols = 10;
      const rh = h / rows;
      const cw = w / cols;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols + 1; x++) {
          const ox = (y % 2) * (cw / 2);
          const g = ctx.createLinearGradient(0, y * rh, 0, y * rh + rh);
          const c = shade('#b5532f', (r() - 0.5) * 0.1);
          g.addColorStop(0, shade(c, 0.08));
          g.addColorStop(1, shade(c, -0.15));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(x * cw + ox, y * rh + rh * 0.6, cw * 0.48, rh * 0.7, 0, 0, Math.PI);
          ctx.fill();
        }
    },
    { repeat }
  );

export const fabric = (color: string, repeat?: [number, number]) =>
  make(
    `fabric-${color}`,
    128,
    128,
    (ctx, w, h, r) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        ctx.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`;
        ctx.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 2) {
        ctx.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`;
        ctx.fillRect(x, 0, 1, h);
      }
    },
    { repeat }
  );

export const granite = () =>
  make('granite', 256, 256, (ctx, w, h, r) => {
    ctx.fillStyle = '#1d1d1f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      const c = r();
      ctx.fillStyle = c > 0.85 ? '#8a7d70' : c > 0.6 ? '#3b3734' : '#0c0c0d';
      ctx.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
    }
  });

export const rug = (a: string, b: string) =>
  make(`rug-${a}-${b}`, 256, 256, (ctx, w, h, r) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = b;
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, w - 68, h - 68);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 14 + i * 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    speckle(ctx, w, h, r, 4000, 0.12, 1);
  });

export const painting = (seed: number) =>
  make(`art-${seed}`, 128, 160, (ctx, w, h, r) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f2c27b');
    g.addColorStop(1, '#c4552d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = ['#2f4858', '#86bbd8', '#f6ae2d', '#33658a', '#ffffff'][i % 5];
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(r() * w, r() * h, 10 + r() * 35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });

export const tvScreen = () =>
  make('tv', 256, 144, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ff9e5e');
    g.addColorStop(0.55, '#ffd29a');
    g.addColorStop(0.56, '#2d5d7b');
    g.addColorStop(1, '#173447');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(w * 0.7, h * 0.5, 16, 0, Math.PI * 2);
    ctx.fill();
  });

export const signText = (text: string, bg: string, fg: string, w = 512, h = 96) =>
  make(`sign-${text}-${bg}-${fg}-${w}`, w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    ctx.font = `600 ${Math.floor(h * 0.48)}px Poppins, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });

export const bark = (repeat?: [number, number]) =>
  make(
    'bark',
    128,
    256,
    (ctx, w, h, r) => {
      ctx.fillStyle = '#5a4532';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.strokeStyle = `rgba(${r() > 0.5 ? '30,20,10' : '140,120,95'},${0.2 + r() * 0.3})`;
        ctx.lineWidth = 1 + r() * 2;
        const x = r() * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        for (let y = 0; y <= h; y += 16) ctx.lineTo(x + (r() - 0.5) * 6, y);
        ctx.stroke();
      }
    },
    { repeat }
  );

export const palmTrunk = () =>
  make('palmtrunk', 64, 256, (ctx, w, h, r) => {
    ctx.fillStyle = '#8a7558';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) {
      ctx.fillStyle = `rgba(50,35,20,${0.35 + r() * 0.2})`;
      ctx.fillRect(0, y, w, 3);
    }
    speckle(ctx, w, h, r, 1500, 0.15, 1.2);
  });

// A cluster of leaves with alpha, used on many crossed cards to make leafy canopies
export const leafCluster = (variant = 0) =>
  make(`leafcluster-${variant}`, 256, 256, (ctx, w, h, r) => {
    ctx.clearRect(0, 0, w, h);
    const n = 170;
    for (let i = 0; i < n; i++) {
      // denser in the middle, fading out at the edges
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * w * 0.46;
      const x = w / 2 + Math.cos(a) * d;
      const y = h / 2 + Math.sin(a) * d;
      const len = 9 + r() * (variant === 1 ? 6 : 10);
      const wid = len * (variant === 1 ? 0.3 : 0.45);
      const light = 0.3 + r() * 0.55;
      const g = Math.floor(90 + light * 110);
      ctx.fillStyle = `rgb(${Math.floor(g * 0.55)},${g},${Math.floor(g * 0.35)})`;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r() * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,50,15,0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.restore();
    }
  });

// Flowering shrub card (bougainvillea / marigold / hibiscus colours over leaves)
export const flowerCluster = (color: string) =>
  make(`flowercluster-${color}`, 256, 256, (ctx, w, h, r) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * w * 0.45;
      ctx.fillStyle = `rgb(${50 + r() * 30},${100 + r() * 60},${35 + r() * 20})`;
      ctx.beginPath();
      ctx.ellipse(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 10, 5, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 140; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * w * 0.42;
      ctx.fillStyle = shade(color, (r() - 0.5) * 0.15);
      ctx.beginPath();
      ctx.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 3 + r() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

// Palm frond / leaf card with alpha
export const frond = () =>
  make('frond', 256, 64, (ctx, w, h, r) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#4a6b25';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    for (let x = 6; x < w - 4; x += 5) {
      const len = (h / 2 - 2) * Math.sin((x / w) * Math.PI) * (0.85 + r() * 0.15);
      ctx.strokeStyle = shade('#3f7a2a', (r() - 0.5) * 0.12);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, h / 2);
      ctx.lineTo(x + 8, h / 2 - len);
      ctx.moveTo(x, h / 2);
      ctx.lineTo(x + 8, h / 2 + len);
      ctx.stroke();
    }
  });

// ---------- facades for neighbouring buildings ----------
export function facade(opts: {
  floors: number;
  bays: number;
  wall: string;
  style: 'apartment' | 'bungalow' | 'shop';
  seed: number;
}) {
  const key = `facade-${opts.floors}-${opts.bays}-${opts.wall}-${opts.style}-${opts.seed}`;
  const hit = cache.get(key + '-map');
  if (hit) return { map: hit, emissive: cache.get(key + '-em')! };
  const fw = 64; // px per bay
  const fh = 64; // px per floor
  const w = Math.max(64, opts.bays * fw);
  const h = Math.max(64, opts.floors * fh);
  const c = document.createElement('canvas');
  const e = document.createElement('canvas');
  c.width = e.width = w;
  c.height = e.height = h;
  const ctx = c.getContext('2d')!;
  const ex = e.getContext('2d')!;
  const r = rng(opts.seed);
  ctx.fillStyle = opts.wall;
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, r, w * h * 0.08, 0.08, 1);
  ex.fillStyle = '#000';
  ex.fillRect(0, 0, w, h);
  for (let f = 0; f < opts.floors; f++) {
    const y = h - (f + 1) * fh;
    // slab band
    ctx.fillStyle = shade(opts.wall, -0.12);
    ctx.fillRect(0, y + fh - 4, w, 4);
    for (let b = 0; b < opts.bays; b++) {
      const x = b * fw;
      const shop = opts.style === 'shop' && f === 0;
      const ww = shop ? fw - 8 : fw * 0.5;
      const wh = shop ? fh * 0.7 : fh * 0.45;
      const wx = x + (fw - ww) / 2;
      const wy = shop ? y + fh * 0.22 : y + fh * 0.28;
      // frame
      ctx.fillStyle = '#d9d6cf';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      const lit = r() < 0.08;
      const glass = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      if (lit) {
        glass.addColorStop(0, '#f3dcb5');
        glass.addColorStop(1, '#b99a72');
      } else {
        // daytime glass reflects the sky
        glass.addColorStop(0, '#b9d0e3');
        glass.addColorStop(0.5, '#7f97ab');
        glass.addColorStop(1, '#4a5b6a');
      }
      ctx.fillStyle = glass;
      ctx.fillRect(wx, wy, ww, wh);
      // mullion
      ctx.fillStyle = '#9a9690';
      ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      // sunshade (chajja) shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(wx - 6, wy - 9, ww + 12, 5);
      ctx.fillStyle = shade(opts.wall, 0.05);
      ctx.fillRect(wx - 6, wy - 11, ww + 12, 3);
      if (lit) {
        ex.fillStyle = '#ffb060';
        ex.fillRect(wx, wy, ww, wh);
      }
      // balcony railing on apartments
      if (opts.style === 'apartment' && f > 0 && b % 2 === 0) {
        // balcony slab shadow, railing and potted plants (like the reference photo)
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x + 2, y + fh - 8, fw - 4, 4);
        ctx.fillStyle = 'rgba(40,40,40,0.75)';
        ctx.fillRect(x + 4, y + fh * 0.72, fw - 8, 2);
        for (let k = x + 6; k < x + fw - 4; k += 5) ctx.fillRect(k, y + fh * 0.72, 1, fh * 0.22);
        if (r() > 0.4)
          for (let p = 0; p < 4; p++) {
            ctx.fillStyle = ['#4f7a34', '#6b9440', '#3f6b2a'][p % 3];
            ctx.beginPath();
            ctx.arc(x + 8 + r() * (fw - 16), y + fh * 0.72, 3 + r() * 3, 0, Math.PI * 2);
            ctx.fill();
          }
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const emissive = new THREE.CanvasTexture(e);
  emissive.colorSpace = THREE.SRGBColorSpace;
  cache.set(key + '-map', map);
  cache.set(key + '-em', emissive);
  return { map, emissive };
}
