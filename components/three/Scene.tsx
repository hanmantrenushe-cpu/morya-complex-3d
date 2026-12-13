'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, Sky } from '@react-three/drei';
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { Suspense, memo, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { KEYS, blendKeyframes, getKeyframes, live, scroll, target } from '@/lib/sceneState';
import { units, type RoomKey } from '@/content/project';
import { Building } from './Building';
import { FlatInterior } from './FlatInterior';
import { Surroundings } from './Surroundings';
import { LabelProjector } from './FadeHtml';

function CameraRig({
  selectedFloor,
  mobile,
  reduced,
  room,
}: {
  selectedFloor: number;
  mobile: boolean;
  reduced: boolean;
  room: RoomKey | null;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const frames = useMemo(() => getKeyframes(selectedFloor, mobile, room), [selectedFloor, mobile, room]);
  const lookAt = useMemo(() => new THREE.Vector3(), []);

  // Desktop: the text panel sits on the left, so shift the rendered image right
  // (keeps the subject centred in the free area at any screen width).
  useEffect(() => {
    if (mobile) camera.clearViewOffset();
    else {
      const shift = Math.min(size.width * 0.21, 340);
      camera.setViewOffset(size.width, size.height, -shift, 0, size.width, size.height);
    }
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, mobile]);

  useFrame((state, dt) => {
    blendKeyframes(frames, scroll.index, target);
    const a = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 3.2);
    for (const k of KEYS) {
      if (k === 'pos' || k === 'tgt') {
        for (let n = 0; n < 3; n++) live[k][n] += (target[k][n] - live[k][n]) * a;
      } else {
        live[k] += (target[k] - live[k]) * a;
      }
    }
    camera.position.set(live.pos[0], live.pos[1], live.pos[2]);
    lookAt.set(live.tgt[0], live.tgt[1], live.tgt[2]);
    // Cinematic hero: slow crane-orbit around the building and a gentle push-in, fading out on scroll
    const w = reduced ? 0 : Math.max(0, 1 - scroll.index * 1.4);
    if (w > 0) {
      const t = state.clock.elapsedTime;
      const ang = w * Math.sin(t * 0.06) * 0.32;
      const push = 1 - w * 0.06 * (1 + Math.sin(t * 0.045));
      const dx = camera.position.x - lookAt.x;
      const dz = camera.position.z - lookAt.z;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      camera.position.x = lookAt.x + (dx * c - dz * s) * push;
      camera.position.z = lookAt.z + (dx * s + dz * c) * push;
      camera.position.y += w * Math.sin(t * 0.08) * 0.8;
    }
    camera.lookAt(lookAt);
  });
  return null;
}

/** With post-processing the ToneMapping effect does the work; otherwise the renderer does. */
function ToneMapSync({ post }: { post: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
  }, [gl, post]);
  return null;
}

type Props = {
  selectedId: string;
  onSelect: (id: string) => void;
  mobile: boolean;
  reduced: boolean;
  room: RoomKey | null;
  active: boolean;
};

function SceneContent({ selectedId, onSelect, mobile, reduced, room, hq }: Props & { hq: boolean }) {
  const selectedFloor = units.find((u) => u.id === selectedId)?.floor ?? 1;
  return (
    <>
      {/* Bright late-morning daylight, like the reference photo */}
      <color attach="background" args={['#a8c8e6']} />
      <fog attach="fog" args={['#c9d8e4', 200, 950]} />
      {/* Real photographed sky (Poly Haven "Kloofendal 48d Partly Cloudy", CC0) for lighting + backdrop.
          Until it loads, a generated sky and light dome stand in. */}
      <Suspense
        fallback={
          <>
            <Sky distance={4500} sunPosition={[-60, 70, 50]} turbidity={2.5} rayleigh={0.55} mieCoefficient={0.004} mieDirectionalG={0.8} />
            <Environment resolution={128} frames={1}>
              <color attach="background" args={['#b7cfe6']} />
              <Lightformer form="rect" intensity={1.4} color="#d9e8ff" position={[0, 40, 0]} rotation-x={Math.PI / 2} scale={[100, 100, 1]} />
              <Lightformer form="circle" intensity={6} color="#fff6e5" position={[-30, 35, 25]} rotation-y={2.2} scale={[10, 10, 1]} />
              <Lightformer form="rect" intensity={0.5} color="#6f8a4a" position={[0, -10, 0]} rotation-x={-Math.PI / 2} scale={[100, 100, 1]} />
            </Environment>
          </>
        }
      >
        <Environment files="/hdri/sky.hdr" background environmentIntensity={0.9} backgroundIntensity={1} />
      </Suspense>
      <hemisphereLight args={['#d8e8ff', '#6b7b4a', 0.35]} />
      <directionalLight
        position={[-45, 55, 38]}
        intensity={2.8}
        color="#fff3e0"
        castShadow={!mobile}
        shadow-mapSize={hq ? [4096, 4096] : [2048, 2048]}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-camera-far={220}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
      />
      <CameraRig selectedFloor={selectedFloor} mobile={mobile} reduced={reduced} room={room} />
      <Building selectedId={selectedId} onSelect={onSelect} />
      <FlatInterior />
      <Surroundings quality={mobile ? 'low' : 'high'} />
      <LabelProjector />
      {hq && (
        <EffectComposer multisampling={0}>
          <N8AO halfRes aoRadius={1.6} intensity={2.2} distanceFalloff={0.6} color="#2a1e14" />
          <Bloom mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.2} intensity={0.55} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          {/* film-style grade: a touch more contrast and colour */}
          <BrightnessContrast brightness={0.01} contrast={0.1} />
          <HueSaturation saturation={0.12} />
          <Vignette offset={0.22} darkness={0.55} />
          <SMAA />
        </EffectComposer>
      )}
    </>
  );
}

export const Scene = memo(function Scene(props: Props) {
  // Effects on for desktop; dropped automatically if the device can't keep up.
  const [hq, setHq] = useState(!props.mobile);
  const [dpr, setDpr] = useState(props.mobile ? 1.25 : 1.5);
  return (
    <Canvas
      shadows={props.mobile ? false : 'soft'}
      dpr={dpr}
      frameloop={props.active ? 'always' : 'never'}
      camera={{ fov: 40, near: 0.3, far: 1500, position: [40, 10, 60] }}
      gl={{ antialias: !hq, powerPreference: 'high-performance', stencil: false }}
    >
      <ToneMapSync post={hq && !props.mobile} />
      <PerformanceMonitor
        onDecline={() => {
          setDpr(1);
          setHq(false);
        }}
        onIncline={() => setDpr(props.mobile ? 1.5 : 1.75)}
      />
      <SceneContent {...props} hq={hq && !props.mobile} />
    </Canvas>
  );
});
