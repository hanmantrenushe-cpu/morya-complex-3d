// Scroll-driven scene state.
// Each "scene section" on the page has a keyframe. As the user scrolls between
// two sections we blend their keyframes; the 3D scene damps toward the result.

export const FLOOR_H = 3.4; // floor-to-floor height (m)
export const EXPLODE_GAP = 2.8; // extra gap per floor when exploded
export const ISOLATE_LIFT = 60; // how far floors above the selected one fly away
export const INTERIOR_Z = 48; // where the sample flat sits in the world

export type Keyframe = {
  pos: [number, number, number];
  tgt: [number, number, number];
  yaw: number;
  sway: number;
  explode: number;
  isolate: number;
  highlight: number;
  pins: number;
  labels: number;
  interior: number;
};

export const KEYS = [
  'pos',
  'tgt',
  'yaw',
  'sway',
  'explode',
  'isolate',
  'highlight',
  'pins',
  'labels',
  'interior',
] as const;

export function floorBaseY(floor: number, explode: number, isolate: number, selectedFloor: number) {
  return (
    floor * FLOOR_H +
    explode * floor * EXPLODE_GAP +
    (floor > selectedFloor ? isolate * ISOLATE_LIFT * (1 + (floor - selectedFloor) * 0.15) : 0)
  );
}

// Camera views for the room-by-room interior tour (local flat coordinates; z += INTERIOR_Z).
export const ROOM_VIEWS: Record<string, { pos: [number, number, number]; tgt: [number, number, number] }> = {
  living: { pos: [2.0, 6.4, -2.8], tgt: [-2.2, 0.4, 2.0] },
  kitchen: { pos: [0.6, 6.2, -2.0], tgt: [2.6, 0.5, 2.8] },
  master: { pos: [-0.4, 6.6, 2.6], tgt: [-2.3, 0.4, -2.3] },
  bed2: { pos: [2.0, 6.6, 2.8], tgt: [3.0, 0.4, -2.3] },
  bath: { pos: [2.8, 5.8, 1.0], tgt: [0.75, 0.3, -2.3] },
  balcony: { pos: [-0.2, 5.4, 1.2], tgt: [-2.0, 0.4, 4.8] },
};

export function getKeyframes(selectedFloor: number, mobile: boolean, room: string | null = null): Keyframe[] {
  const sx = 0; // desktop framing is shifted right with camera.setViewOffset (see Scene.tsx)
  const selY = floorBaseY(selectedFloor, 1, 0, selectedFloor);
  return [
    // 0 hero
    {
      // low, street-level "hero shot" looking up at the building; the rig adds a slow orbit
      pos: mobile ? [58, 6, 100] : [36, 3.2, 50],
      tgt: [mobile ? 3 : -2, mobile ? -2 : 12.5, 0],
      yaw: 0,
      sway: 0,
      explode: 0,
      isolate: 0,
      highlight: 0,
      pins: 0,
      labels: 0,
      interior: 0,
    },
    // 1 location
    {
      pos: mobile ? [0, 170, 110] : [6, 115, 88],
      tgt: mobile ? [0, 0, 10] : [-4, 0, 2],
      yaw: 0,
      sway: 0,
      explode: 0,
      isolate: 0,
      highlight: 0,
      pins: 1,
      labels: 0,
      interior: 0,
    },
    // 2 explode
    {
      pos: mobile ? [46, 30, 60] : [56, 34, 64],
      tgt: [sx, mobile ? 10 : 16, 0],
      yaw: -0.55,
      sway: 0,
      explode: 1,
      isolate: 0,
      highlight: 0,
      pins: 0,
      labels: 1,
      interior: 0,
    },
    // 3 choose flat
    {
      pos: mobile ? [0, selY + 80, 44] : [0, selY + 38, 28],
      tgt: mobile ? [0, selY - 14, 4] : [0, selY, 1],
      yaw: 0,
      sway: 0,
      explode: 1,
      isolate: 1,
      highlight: 1,
      pins: 0,
      labels: 0,
      interior: 0,
    },
    // 4 interior (overview, or a single room when one is chosen)
    {
      pos: room
        ? [ROOM_VIEWS[room].pos[0], ROOM_VIEWS[room].pos[1] + (mobile ? 2.5 : 0), ROOM_VIEWS[room].pos[2] + INTERIOR_Z]
        : mobile
          ? [4, 20, INTERIOR_Z + 15]
          : [6, 17, INTERIOR_Z + 14],
      tgt: room
        ? [ROOM_VIEWS[room].tgt[0], ROOM_VIEWS[room].tgt[1], ROOM_VIEWS[room].tgt[2] + INTERIOR_Z]
        : [0, mobile ? -2 : 0, INTERIOR_Z + (mobile ? 2 : 0)],
      yaw: 0,
      sway: 0,
      explode: 0,
      isolate: 0,
      highlight: 0,
      pins: 0,
      labels: 0,
      interior: 1,
    },
  ];
}

// Live, damped values read by the 3D scene every frame.
export const live: Keyframe = { ...getKeyframes(1, false)[0] };
// Target values (from scroll), written by the scroll handler.
export const target: Keyframe = { ...getKeyframes(1, false)[0] };

// Continuous section index from scroll: 0 = hero ... 4 = interior.
export const scroll = { index: 0 };
const smooth = (t: number) => t * t * (3 - 2 * t);

export function blendKeyframes(frames: Keyframe[], index: number, out: Keyframe) {
  const max = frames.length - 1;
  const i = Math.max(0, Math.min(max, Math.floor(index)));
  const j = Math.min(max, i + 1);
  // hold on each keyframe for a while, transition in the middle of the scroll
  const raw = index - i;
  const f = smooth(Math.max(0, Math.min(1, (raw - 0.2) / 0.6)));
  const a = frames[i];
  const b = frames[j];
  for (const k of KEYS) {
    if (k === 'pos' || k === 'tgt') {
      for (let n = 0; n < 3; n++) out[k][n] = a[k][n] + (b[k][n] - a[k][n]) * f;
    } else {
      out[k] = a[k] + (b[k] - a[k]) * f;
    }
  }
}
