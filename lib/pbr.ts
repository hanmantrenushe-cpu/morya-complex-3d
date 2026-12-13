import * as THREE from 'three';

// Photo-scanned CC0 materials from Poly Haven (polyhaven.com), stored in /public/textures/<id>/.
// Each set has diff.jpg (colour), nor.jpg (OpenGL normal) and arm.jpg (R = AO, G = roughness, B = metal).

const loader = typeof window !== 'undefined' ? new THREE.TextureLoader() : null;
const cache = new Map<string, THREE.Texture>();

function load(url: string, srgb: boolean, repeat: [number, number]) {
  const key = `${url}@${repeat.join('x')}`;
  let t = cache.get(key);
  if (t) return t;
  t = loader ? loader.load(url) : new THREE.Texture();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

export type PbrId =
  | 'plastered_wall_02'
  | 'white_plaster_02'
  | 'concrete_floor_02'
  | 'leafy_grass'
  | 'asphalt_02'
  | 'interlocking_concrete_pavers'
  | 'stone_tiles_02'
  | 'laminate_floor_02'
  | 'marble_01'
  | 'floor_tiles_06';

/** A MeshStandardMaterial using a photo-scanned texture set. `repeat` multiplies the geometry's UVs. */
export function pbr(
  id: PbrId,
  opts: { repeat?: [number, number]; color?: THREE.ColorRepresentation; normalScale?: number; roughness?: number; envMapIntensity?: number } = {}
) {
  const r = opts.repeat ?? [1, 1];
  const base = `/textures/${id}/`;
  const arm = load(base + 'arm.jpg', false, r);
  const n = opts.normalScale ?? 1;
  return new THREE.MeshStandardMaterial({
    map: load(base + 'diff.jpg', true, r),
    normalMap: load(base + 'nor.jpg', false, r),
    normalScale: new THREE.Vector2(n, n),
    roughnessMap: arm,
    aoMap: arm,
    aoMapIntensity: 0.8,
    roughness: opts.roughness ?? 1,
    metalness: 0,
    color: opts.color ?? '#ffffff',
    envMapIntensity: opts.envMapIntensity ?? 1,
  });
}
