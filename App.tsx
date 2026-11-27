/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Environment } from './components/World/Environment';
import { Player } from './components/World/Player';
import { LevelManager } from './components/World/LevelManager';
import { Effects } from './components/World/Effects';
import { HUD } from './components/UI/HUD';
import { useStore } from './store';

const _targetPos = new THREE.Vector3();

// Dynamic Camera Controller
const CameraController = () => {
  const { camera, size } = useThree();
  const laneCount = useStore((s) => s.laneCount);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const isMobile = aspect < 1.2;

    const heightFactor = isMobile ? 2.0 : 0.55;
    const distFactor = isMobile ? 4.5 : 1.1;

    const extraLanes = Math.max(0, laneCount - 3);
    const targetY = 5.5 + extraLanes * heightFactor;
    const targetZ = 8.0 + extraLanes * distFactor;

    _targetPos.set(0, targetY, targetZ);
    camera.position.lerp(_targetPos, Math.min(1, delta * 2.5));
    camera.lookAt(0, 0, -30);
  });

  return null;
};

function Scene() {
  const playerCount = useStore((s) => s.playerCount);

  return (
    <>
      <Environment />
      <group>
        <group userData={{ isPlayer: true }} name="PlayerGroup">
          <Player playerId="p1" />
          {playerCount === 2 && <Player playerId="p2" />}
        </group>
        <LevelManager />
      </group>
      <Effects />
    </>
  );
}

function App() {
  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      <HUD />
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: false, stencil: false, depth: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 5.5, 8], fov: 60 }}
      >
        <CameraController />
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;
