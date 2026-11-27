/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { LANE_WIDTH } from '../../types';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const StarField: React.FC = () => {
  const speed = useStore((state) => state.speed);
  const gameMode = useStore((state) => state.gameMode);
  const p1Turbo = useStore((state) => state.players.p1.isTurboActive);
  const p2Turbo = useStore((state) => state.players.p2.isTurboActive);

  const count = 3000;
  const meshRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      let x = (Math.random() - 0.5) * 400;
      const y = (Math.random() - 0.5) * 200 + 50;
      const z = -550 + Math.random() * 650;

      if (Math.abs(x) < 15 && y > -5 && y < 20) {
        if (x < 0) x -= 15;
        else x += 15;
      }

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    return pos;
  }, []);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    const posArr = meshRef.current.geometry.attributes.position.array as Float32Array;
    const turboMult = gameMode === 'racing' && (p1Turbo || p2Turbo) ? 1.65 : 1.0;
    const activeSpeed = (speed > 0 ? speed : 3) * turboMult;

    for (let i = 0; i < count; i++) {
      let z = posArr[i * 3 + 2];
      z += activeSpeed * delta * 2.0;

      if (z > 100) {
        z = -550 - Math.random() * 50;
        let x = (Math.random() - 0.5) * 400;
        const y = (Math.random() - 0.5) * 200 + 50;

        if (Math.abs(x) < 15 && y > -5 && y < 20) {
          if (x < 0) x -= 15;
          else x += 15;
        }

        posArr[i * 3] = x;
        posArr[i * 3 + 1] = y;
      }
      posArr[i * 3 + 2] = z;
    }
    meshRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.5} color="#ffffff" transparent opacity={0.8} sizeAttenuation />
    </points>
  );
};

// Circuit Kerbs (Bordillos) & Speed Streaks for Racing Mode
const KERB_COUNT = 80; // 40 per side
const STREAK_COUNT = 60;

const CircuitDecorations: React.FC = () => {
  const laneCount = useStore((s) => s.laneCount);
  const speed = useStore((s) => s.speed);
  const p1Turbo = useStore((s) => s.players.p1.isTurboActive);
  const p2Turbo = useStore((s) => s.players.p2.isTurboActive);

  const kerbMeshRef = useRef<THREE.InstancedMesh>(null);
  const dashMeshRef = useRef<THREE.InstancedMesh>(null);
  const streakMeshRef = useRef<THREE.InstancedMesh>(null);
  const offsetRef = useRef(0);

  const streaks = useMemo(() => {
    return new Array(STREAK_COUNT).fill(0).map((_, i) => ({
      x: (i % 2 === 0 ? -1 : 1) * (laneCount * LANE_WIDTH * 0.55 + 1.8 + Math.random() * 14),
      y: 0.6 + Math.random() * 8,
      z: -160 + Math.random() * 180,
      len: 3 + Math.random() * 6,
    }));
  }, [laneCount]);

  useFrame((_, delta) => {
    const isTurbo = p1Turbo || p2Turbo;
    const activeSpeed = (speed > 0 ? speed : 6) * (isTurbo ? 1.55 : 1.0);
    offsetRef.current += activeSpeed * delta;

    const halfWidth = (laneCount * LANE_WIDTH) / 2;
    const kerbSpacing = 4.5;
    const scrollMod = offsetRef.current % (kerbSpacing * 2);

    // 1. Update alternating red/cyan circuit kerbs on left & right shoulders
    if (kerbMeshRef.current) {
      let idx = 0;
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < KERB_COUNT / 2; i++) {
          const z = -150 + i * kerbSpacing + scrollMod;
          _dummy.position.set(side * (halfWidth + 0.35), 0.08, z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(0.6, 0.16, kerbSpacing * 0.85);
          _dummy.updateMatrix();
          kerbMeshRef.current.setMatrixAt(idx, _dummy.matrix);

          const isAlt = i % 2 === 0;
          _color.set(isAlt ? '#ff1744' : '#00e5ff');
          kerbMeshRef.current.setColorAt(idx, _color);
          idx++;
        }
      }
      kerbMeshRef.current.instanceMatrix.needsUpdate = true;
      if (kerbMeshRef.current.instanceColor) kerbMeshRef.current.instanceColor.needsUpdate = true;
    }

    // 2. Update dashed racing lane markings
    if (dashMeshRef.current) {
      let dIdx = 0;
      const dashSpacing = 6.0;
      const dashMod = offsetRef.current % dashSpacing;
      const totalLanes = Math.min(laneCount - 1, 8);
      for (let l = 1; l <= totalLanes; l++) {
        const lineX = -halfWidth + l * LANE_WIDTH;
        for (let seg = 0; seg < 28; seg++) {
          if (dIdx >= 224) break;
          const z = -150 + seg * dashSpacing + dashMod;
          _dummy.position.set(lineX, 0.03, z);
          _dummy.rotation.set(-Math.PI / 2, 0, 0);
          _dummy.scale.set(0.1, 2.5, 1);
          _dummy.updateMatrix();
          dashMeshRef.current.setMatrixAt(dIdx, _dummy.matrix);
          dIdx++;
        }
      }
      for (let r = dIdx; r < 224; r++) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        dashMeshRef.current.setMatrixAt(r, _dummy.matrix);
      }
      dashMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Speed Tunnel Streaks
    if (streakMeshRef.current) {
      for (let i = 0; i < STREAK_COUNT; i++) {
        const s = streaks[i];
        s.z += activeSpeed * delta * (isTurbo ? 2.4 : 1.35);
        if (s.z > 20) {
          s.z = -160 - Math.random() * 20;
        }
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(isTurbo ? 0.09 : 0.045, isTurbo ? 0.09 : 0.045, s.len * (isTurbo ? 2.1 : 1.0));
        _dummy.updateMatrix();
        streakMeshRef.current.setMatrixAt(i, _dummy.matrix);

        _color.set(isTurbo ? '#00ffff' : i % 2 === 0 ? '#38bdf8' : '#f43f5e');
        streakMeshRef.current.setColorAt(i, _color);
      }
      streakMeshRef.current.instanceMatrix.needsUpdate = true;
      if (streakMeshRef.current.instanceColor) streakMeshRef.current.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={kerbMeshRef} args={[undefined, undefined, KERB_COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh ref={dashMeshRef} args={[undefined, undefined, 224]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#e2e8f0" transparent opacity={0.45} />
      </instancedMesh>

      <instancedMesh ref={streakMeshRef} args={[undefined, undefined, STREAK_COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={0.75} />
      </instancedMesh>
    </group>
  );
};

const LaneGuides: React.FC = () => {
  const laneCount = useStore((s) => s.laneCount);
  const gameMode = useStore((s) => s.gameMode);

  const separators = useMemo(() => {
    const lines: number[] = [];
    const startX = -(laneCount * LANE_WIDTH) / 2;

    for (let i = 0; i <= laneCount; i++) {
      lines.push(startX + i * LANE_WIDTH);
    }
    return lines;
  }, [laneCount]);

  return (
    <group position={[0, 0.02, 0]}>
      {/* Track Asphalt / Floor */}
      <mesh position={[0, -0.02, -20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[laneCount * LANE_WIDTH, 200]} />
        <meshBasicMaterial
          color={gameMode === 'racing' ? '#0c0d1a' : '#1a0b2e'}
          transparent
          opacity={0.94}
        />
      </mesh>

      {/* Outer Track Edge Lines */}
      {separators.map((x, i) => {
        const isEdge = i === 0 || i === separators.length - 1;
        if (gameMode === 'racing' && !isEdge) return null;

        return (
          <mesh key={`sep-${i}`} position={[x, 0, -20]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[isEdge && gameMode === 'racing' ? 0.12 : 0.05, 200]} />
            <meshBasicMaterial
              color={gameMode === 'racing' ? '#38bdf8' : '#00ffff'}
              transparent
              opacity={isEdge && gameMode === 'racing' ? 0.75 : 0.4}
            />
          </mesh>
        );
      })}

      {gameMode === 'racing' && <CircuitDecorations />}
    </group>
  );
};

const RetroSun: React.FC = () => {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const sunGroupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    if (sunGroupRef.current) {
      sunGroupRef.current.position.y = 30 + Math.sin(state.clock.elapsedTime * 0.2) * 1.0;
      sunGroupRef.current.rotation.y = state.clock.elapsedTime * 0.05;
    }
  });

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorTop: { value: new THREE.Color('#ffe600') },
      uColorBottom: { value: new THREE.Color('#ff0077') },
    }),
    []
  );

  return (
    <group ref={sunGroupRef} position={[0, 30, -180]}>
      <mesh>
        <sphereGeometry args={[35, 32, 32]} />
        <shaderMaterial
          ref={matRef}
          uniforms={uniforms}
          transparent
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec2 vUv;
            uniform float uTime;
            uniform vec3 uColorTop;
            uniform vec3 uColorBottom;

            void main() {
              vec3 color = mix(uColorBottom, uColorTop, vUv.y);
              float stripeFreq = 40.0;
              float stripeSpeed = 1.0;
              float stripes = sin((vUv.y * stripeFreq) - (uTime * stripeSpeed));
              float stripeMask = smoothstep(0.2, 0.3, stripes);
              float scanlineFade = smoothstep(0.7, 0.3, vUv.y);
              vec3 finalColor = mix(color, color * 0.1, (1.0 - stripeMask) * scanlineFade);
              gl_FragColor = vec4(finalColor, 1.0);
            }
          `}
        />
      </mesh>
    </group>
  );
};

const MovingGrid: React.FC = () => {
  const speed = useStore((state) => state.speed);
  const gameMode = useStore((state) => state.gameMode);
  const p1Turbo = useStore((state) => state.players.p1.isTurboActive);
  const p2Turbo = useStore((state) => state.players.p2.isTurboActive);

  const meshRef = useRef<THREE.Mesh>(null);
  const offsetRef = useRef(0);

  useFrame((_, delta) => {
    if (meshRef.current) {
      const turboMult = gameMode === 'racing' && (p1Turbo || p2Turbo) ? 1.55 : 1.0;
      const activeSpeed = (speed > 0 ? speed : 5) * turboMult;
      offsetRef.current += activeSpeed * delta;

      const cellSize = 10;
      const zPos = -100 + (offsetRef.current % cellSize);
      meshRef.current.position.z = zPos;
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, -100]}>
      <planeGeometry args={[300, 400, 30, 40]} />
      <meshBasicMaterial
        color={gameMode === 'racing' ? '#2563eb' : '#8800ff'}
        wireframe
        transparent
        opacity={gameMode === 'racing' ? 0.18 : 0.15}
      />
    </mesh>
  );
};

export const Environment: React.FC = () => {
  return (
    <>
      <color attach="background" args={['#050011']} />
      <fog attach="fog" args={['#050011', 40, 160]} />

      <ambientLight intensity={0.25} color="#400080" />
      <directionalLight position={[0, 20, -10]} intensity={1.5} color="#00ffff" />
      <pointLight position={[0, 25, -150]} intensity={2} color="#ff00aa" distance={200} decay={2} />

      <StarField />
      <MovingGrid />
      <LaneGuides />

      <RetroSun />
    </>
  );
};
