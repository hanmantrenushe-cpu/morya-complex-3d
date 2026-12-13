'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { anchors, labelEls } from '@/lib/labels';

/** Invisible point in 3D that a DOM label (see components/LabelLayer.tsx) follows. */
export function LabelAnchor({
  id,
  position,
  opacity,
}: {
  id: string;
  position: [number, number, number];
  opacity: () => number;
}) {
  const ref = useRef<THREE.Object3D>(null);
  const op = useRef(opacity);
  op.current = opacity;
  useEffect(() => {
    if (!ref.current) return;
    anchors.set(id, { obj: ref.current, opacity: () => op.current() });
    return () => {
      anchors.delete(id);
    };
  }, [id]);
  return <object3D ref={ref} position={position} />;
}

/** Projects every anchor to the screen and positions its DOM label. */
export function LabelProjector() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    anchors.forEach((a, id) => {
      const el = labelEls.get(id);
      if (!el) return;
      a.obj.getWorldPosition(v);
      v.project(camera);
      const o = a.opacity();
      const behind = v.z > 1;
      if (o < 0.02 || behind) {
        if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
        return;
      }
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.visibility = 'visible';
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.pointerEvents = o > 0.6 && el.dataset.click ? 'auto' : 'none';
    });
  });
  return null;
}
