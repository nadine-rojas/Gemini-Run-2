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

// Dynamic Camera Controller (Chase FOV kick on Turbo)
const CameraController = () => {
  const { camera, size } = useThree();
  const laneCount = useStore((s) => s.laneCount);
  const gameMode = useStore((s) => s.gameMode);
  const p1Turbo = useStore((s) => s.players.p1.isTurboActive);
  const p2Turbo = useStore((s) => s.players.p2.isTurboActive);

  useFrame((_, delta) => {
    const aspect = size.width / size.height;
    const isMobile = aspect < 1.2;

    const heightFactor = isMobile ? 2.0 : 0.55;
    const distFactor = isMobile ? 4.5 : 1.1;

    const extraLanes = Math.max(0, laneCount - 3);
    const racingHeightOffset = gameMode === 'racing' ? -0.45 : 0;
    const targetY = 5.5 + racingHeightOffset + extraLanes * heightFactor;
    const targetZ = 8.0 + extraLanes * distFactor;

    _targetPos.set(0, targetY, targetZ);
    camera.position.lerp(_targetPos, Math.min(1, delta * 2.5));
    camera.lookAt(0, 0, -30);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = gameMode === 'racing' && (p1Turbo || p2Turbo) ? 72 : 60;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, delta * 6));
        camera.updateProjectionMatrix();
      }
    }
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
