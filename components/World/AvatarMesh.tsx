/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { AvatarStyleId, PlayerId, getAvatarById } from '../../types';

// Shared Base Geometries (Zero per-frame allocation)
const TORSO_GEO = new THREE.CylinderGeometry(0.25, 0.16, 0.6, 6);
const HEAVY_TORSO_GEO = new THREE.BoxGeometry(0.56, 0.62, 0.36);
const STEALTH_TORSO_GEO = new THREE.ConeGeometry(0.28, 0.68, 4);
const ROBE_SKIRT_GEO = new THREE.CylinderGeometry(0.18, 0.42, 0.62, 8);

const JETPACK_GEO = new THREE.BoxGeometry(0.32, 0.42, 0.16);
const GLOW_STRIP_GEO = new THREE.PlaneGeometry(0.06, 0.24);
const HEAD_GEO = new THREE.BoxGeometry(0.26, 0.3, 0.3);
const HELM_VISOR_GEO = new THREE.BoxGeometry(0.28, 0.1, 0.18);
const ARM_GEO = new THREE.BoxGeometry(0.12, 0.58, 0.12);
const JOINT_SPHERE_GEO = new THREE.SphereGeometry(0.075, 10, 10);
const HIPS_GEO = new THREE.CylinderGeometry(0.16, 0.16, 0.2, 8);
const LEG_GEO = new THREE.BoxGeometry(0.15, 0.68, 0.15);

// Style-Specific Silhouette Geometries
const PAULDRON_GEO = new THREE.BoxGeometry(0.22, 0.16, 0.26);
const HORN_GEO = new THREE.ConeGeometry(0.05, 0.24, 5);
const KATANA_GEO = new THREE.BoxGeometry(0.04, 0.95, 0.08);
const WING_FIN_GEO = new THREE.BoxGeometry(0.55, 0.16, 0.06);
const DRAGON_WING_GEO = new THREE.ConeGeometry(0.28, 0.85, 4);
const CANNON_GEO = new THREE.CylinderGeometry(0.07, 0.09, 0.44, 8);
const CORE_RING_GEO = new THREE.TorusGeometry(0.11, 0.03, 10, 20);
const ORB_GEO = new THREE.OctahedronGeometry(0.11, 0);
const CROWN_GEO = new THREE.ConeGeometry(0.16, 0.24, 6);
const TAIL_FIN_GEO = new THREE.ConeGeometry(0.1, 0.5, 4);

// Player Ring Marker Geometry
const PLAYER_RING_GEO = new THREE.RingGeometry(0.54, 0.64, 32);

export interface AvatarLimbRefs {
  leftArmRef: React.RefObject<THREE.Group | null>;
  rightArmRef: React.RefObject<THREE.Group | null>;
  leftLegRef: React.RefObject<THREE.Group | null>;
  rightLegRef: React.RefObject<THREE.Group | null>;
  headRef: React.RefObject<THREE.Group | null>;
  auraRef?: React.RefObject<THREE.Group | null>;
}

interface AvatarModelProps {
  avatarId: AvatarStyleId;
  isImmortalityActive?: boolean;
  playerId?: PlayerId;
  showPlayerRing?: boolean;
  limbRefs?: AvatarLimbRefs;
}

export const AvatarModel: React.FC<AvatarModelProps> = ({
  avatarId,
  isImmortalityActive = false,
  playerId = 'p1',
  showPlayerRing = false,
  limbRefs,
}) => {
  const def = getAvatarById(avatarId);

  const { primaryMat, secondaryMat, accentMat, glowMat, ringMat } = useMemo(() => {
    const primaryColor = isImmortalityActive ? '#ffd700' : def.primaryColor;
    const accentColor = isImmortalityActive ? '#fff7ae' : def.accentColor;
    const glowColor = isImmortalityActive ? '#ffffff' : def.glowColor;
    const ringColor = playerId === 'p1' ? '#00e5ff' : '#ff2a85';

    return {
      primaryMat: new THREE.MeshStandardMaterial({
        color: primaryColor,
        roughness: def.roughness,
        metalness: def.metalness,
      }),
      secondaryMat: new THREE.MeshStandardMaterial({
        color: def.secondaryColor,
        roughness: Math.min(0.95, def.roughness + 0.35),
        metalness: Math.max(0.1, def.metalness - 0.35),
      }),
      accentMat: new THREE.MeshStandardMaterial({
        color: accentColor,
        roughness: Math.max(0.12, def.roughness - 0.1),
        metalness: Math.min(0.95, def.metalness + 0.1),
      }),
      glowMat: new THREE.MeshBasicMaterial({ color: glowColor }),
      ringMat: new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      }),
    };
  }, [def, isImmortalityActive, playerId]);

  const torsoGeo =
    avatarId === 'solar_titan'
      ? HEAVY_TORSO_GEO
      : avatarId === 'volt_phantom'
      ? STEALTH_TORSO_GEO
      : TORSO_GEO;

  return (
    <group>
      {/* Torso */}
      <mesh
        castShadow
        position={[0, 0.2, 0]}
        rotation={avatarId === 'volt_phantom' ? [Math.PI, 0, 0] : [0, 0, 0]}
        geometry={torsoGeo}
        material={primaryMat}
      />

      {/* Style-Specific Torso / Back Silhouette */}
      {avatarId === 'cyber_runner' && (
        <group>
          <mesh position={[0, 0.2, -0.2]} geometry={JETPACK_GEO} material={secondaryMat} />
          <mesh position={[-0.08, 0.1, -0.29]} geometry={GLOW_STRIP_GEO} material={glowMat} />
          <mesh position={[0.08, 0.1, -0.29]} geometry={GLOW_STRIP_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'crimson_samurai' && (
        <group>
          {/* Layered Pauldrons */}
          <mesh position={[0.36, 0.44, 0]} rotation={[0, 0, -0.25]} geometry={PAULDRON_GEO} material={accentMat} />
          <mesh position={[-0.36, 0.44, 0]} rotation={[0, 0, 0.25]} geometry={PAULDRON_GEO} material={accentMat} />
          {/* Dorsal Katana Scabbard + Plasma Edge */}
          <mesh position={[0.08, 0.35, -0.22]} rotation={[0, 0, -0.45]} geometry={KATANA_GEO} material={secondaryMat} />
          <mesh position={[0.1, 0.35, -0.26]} rotation={[0, 0, -0.45]} scale={[0.5, 0.92, 0.5]} geometry={KATANA_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'volt_phantom' && (
        <group>
          {/* Twin Angled Stealth Fins */}
          <mesh position={[0.34, 0.36, -0.18]} rotation={[0.2, -0.3, 0.45]} geometry={WING_FIN_GEO} material={accentMat} />
          <mesh position={[-0.34, 0.36, -0.18]} rotation={[0.2, 0.3, -0.45]} geometry={WING_FIN_GEO} material={accentMat} />
          <mesh position={[0, 0.22, -0.2]} geometry={GLOW_STRIP_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'solar_titan' && (
        <group>
          {/* Chest Reactor Core */}
          <mesh position={[0, 0.24, 0.19]} geometry={CORE_RING_GEO} material={glowMat} />
          {/* Twin Shoulder Cannons */}
          <mesh position={[0.36, 0.52, -0.05]} rotation={[Math.PI / 2, 0, 0]} geometry={CANNON_GEO} material={secondaryMat} />
          <mesh position={[-0.36, 0.52, -0.05]} rotation={[Math.PI / 2, 0, 0]} geometry={CANNON_GEO} material={secondaryMat} />
          <mesh position={[0.36, 0.52, 0.18]} geometry={JOINT_SPHERE_GEO} material={glowMat} />
          <mesh position={[-0.36, 0.52, 0.18]} geometry={JOINT_SPHERE_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'void_mage' && (
        <group ref={limbRefs?.auraRef}>
          {/* Arcane Cloak Skirt */}
          <mesh position={[0, -0.2, 0]} geometry={ROBE_SKIRT_GEO} material={secondaryMat} />
          {/* Orbiting Void Crystals */}
          <mesh position={[0.45, 0.48, -0.1]} geometry={ORB_GEO} material={glowMat} />
          <mesh position={[-0.45, 0.48, -0.1]} geometry={ORB_GEO} material={glowMat} />
          <mesh position={[0, 0.45, -0.35]} geometry={ORB_GEO} material={accentMat} />
        </group>
      )}

      {avatarId === 'quantum_dragon' && (
        <group>
          {/* Swept Delta Dragon Wings */}
          <mesh position={[0.45, 0.35, -0.22]} rotation={[-0.4, 0, -1.05]} geometry={DRAGON_WING_GEO} material={accentMat} />
          <mesh position={[-0.45, 0.35, -0.22]} rotation={[-0.4, 0, 1.05]} geometry={DRAGON_WING_GEO} material={accentMat} />
          <mesh position={[0, 0.05, -0.26]} rotation={[-1.1, 0, 0]} geometry={TAIL_FIN_GEO} material={glowMat} />
        </group>
      )}

      {/* Head & Style Crest */}
      <group ref={limbRefs?.headRef} position={[0, 0.62, 0]}>
        <mesh castShadow geometry={HEAD_GEO} material={primaryMat} />
        {/* Glowing Visor */}
        <mesh position={[0, 0.02, 0.1]} geometry={HELM_VISOR_GEO} material={glowMat} />

        {avatarId === 'crimson_samurai' && (
          <group>
            <mesh position={[0.14, 0.22, 0.05]} rotation={[0.2, 0, -0.45]} geometry={HORN_GEO} material={accentMat} />
            <mesh position={[-0.14, 0.22, 0.05]} rotation={[0.2, 0, 0.45]} geometry={HORN_GEO} material={accentMat} />
          </group>
        )}

        {avatarId === 'void_mage' && (
          <mesh position={[0, 0.25, 0]} geometry={CROWN_GEO} material={accentMat} />
        )}

        {avatarId === 'quantum_dragon' && (
          <group>
            <mesh position={[0, 0.22, -0.04]} rotation={[-0.45, 0, 0]} geometry={CROWN_GEO} material={glowMat} />
            <mesh position={[0.13, 0.18, -0.05]} rotation={[-0.5, 0, -0.35]} geometry={HORN_GEO} material={accentMat} />
            <mesh position={[-0.13, 0.18, -0.05]} rotation={[-0.5, 0, 0.35]} geometry={HORN_GEO} material={accentMat} />
          </group>
        )}
      </group>

      {/* Arms */}
      <group position={[0.33, 0.4, 0]}>
        <group ref={limbRefs?.rightArmRef}>
          <mesh position={[0, -0.25, 0]} castShadow geometry={ARM_GEO} material={primaryMat} />
          <mesh position={[0, -0.54, 0]} geometry={JOINT_SPHERE_GEO} material={glowMat} />
        </group>
      </group>
      <group position={[-0.33, 0.4, 0]}>
        <group ref={limbRefs?.leftArmRef}>
          <mesh position={[0, -0.25, 0]} castShadow geometry={ARM_GEO} material={primaryMat} />
          <mesh position={[0, -0.54, 0]} geometry={JOINT_SPHERE_GEO} material={glowMat} />
        </group>
      </group>

      {/* Hips */}
      <mesh position={[0, -0.15, 0]} geometry={HIPS_GEO} material={secondaryMat} />

      {/* Legs */}
      <group position={[0.12, -0.25, 0]}>
        <group ref={limbRefs?.rightLegRef}>
          <mesh position={[0, -0.34, 0]} castShadow geometry={LEG_GEO} material={primaryMat} />
        </group>
      </group>
      <group position={[-0.12, -0.25, 0]}>
        <group ref={limbRefs?.leftLegRef}>
          <mesh position={[0, -0.34, 0]} castShadow geometry={LEG_GEO} material={primaryMat} />
        </group>
      </group>

      {/* Optional Ground Identification Ring (P1 Cyan / P2 Magenta) */}
      {showPlayerRing && (
        <mesh position={[0, -1.06, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={PLAYER_RING_GEO} material={ringMat} />
      )}
    </group>
  );
};

// Turntable 3D Preview inside the Avatar Shop
const PreviewTurntable: React.FC<{ avatarId: AvatarStyleId }> = ({ avatarId }) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y += delta * 0.65;
      rootRef.current.position.y = Math.sin(t * 2) * 0.05;
    }
    if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 2.5) * 0.15;
    if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * 2.5) * 0.15;
  });

  const def = getAvatarById(avatarId);

  return (
    <group>
      <group ref={rootRef} position={[0, 0.1, 0]}>
        <AvatarModel
          avatarId={avatarId}
          limbRefs={{ leftArmRef, rightArmRef, leftLegRef, rightLegRef, headRef }}
        />
      </group>
      {/* Glowing Pedestal */}
      <mesh position={[0, -1.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.95, 32]} />
        <meshBasicMaterial color={def.glowColor} side={THREE.DoubleSide} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, -1.12, 0]}>
        <cylinderGeometry args={[0.95, 1.05, 0.12, 32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
};

export const AvatarPreviewCanvas: React.FC<{ avatarId: AvatarStyleId }> = ({ avatarId }) => {
  return (
    <div className="w-full h-64 md:h-72 rounded-xl overflow-hidden bg-[#060214] border border-white/10">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.4, 3.1], fov: 42 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#060214']} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 4]} intensity={1.8} color="#ffffff" />
        <directionalLight position={[-3, 2, -3]} intensity={1.2} color="#38bdf8" />
        <pointLight position={[0, -1, 2]} intensity={1.1} color="#f43f5e" />
        <PreviewTurntable avatarId={avatarId} />
        <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={Math.PI / 3} maxPolarAngle={Math.PI / 1.8} />
      </Canvas>
    </div>
  );
};
