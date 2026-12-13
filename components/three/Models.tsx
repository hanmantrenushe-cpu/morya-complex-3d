'use client';

import { Clone, useGLTF } from '@react-three/drei';
import { Suspense } from 'react';

// Real 3D models (CC0, Poly Haven), compressed (meshopt geometry + WebP textures) in /public/models/<id>.glb
export type ModelId =
  | 'sofa_03'
  | 'ArmChair_01'
  | 'modern_coffee_table_01'
  | 'dining_chair_02'
  | 'side_table_01'
  | 'potted_plant_02'
  | 'potted_plant_04'
  | 'ClassicNightstand_01'
  | 'modern_ceiling_lamp_01'
  | 'throw_pillows_01'
  | 'hanging_picture_frame_01'
  | 'hanging_picture_frame_02'
  | 'Shelf_01'
  | 'ceramic_vase_01'
  | 'brass_diya_lantern'
  | 'street_lamp_01'
  | 'painted_wooden_bench'
  | 'outdoor_table_chair_set_01';

export type Placement = { id: ModelId; p: [number, number, number]; ry?: number; s?: number };

const url = (id: ModelId) => `/models/${id}.glb`;

function Model({ id, p, ry = 0, s = 1, shadows }: Placement & { shadows: boolean }) {
  // no Draco; Meshopt decoder is bundled locally (no CDN)
  const { scene } = useGLTF(url(id), false, true);
  return <Clone object={scene} position={p} rotation={[0, ry, 0]} scale={s} castShadow={shadows} receiveShadow={shadows} />;
}

/** Places models; each loads on its own so the rest of the scene never waits for them. */
export function Models({ items, shadows = true }: { items: Placement[]; shadows?: boolean }) {
  return (
    <>
      {items.map((m, i) => (
        <Suspense key={`${m.id}-${i}`} fallback={null}>
          <Model {...m} shadows={shadows} />
        </Suspense>
      ))}
    </>
  );
}
