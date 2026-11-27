/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { AvatarStyleId, GameMode, PlayerId, getAvatarById } from '../../types';

// --- Runner Geometries (Zero per-frame allocation) ---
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

// --- Futuristic Car Geometries ---
const CAR_CHASSIS_BASE_GEO = new THREE.BoxGeometry(1.12, 0.26, 2.35);
const CAR_CHASSIS_WEDGE_GEO = new THREE.CylinderGeometry(0.35, 0.72, 2.4, 4);
const CAR_CHASSIS_MUSCLE_GEO = new THREE.BoxGeometry(1.26, 0.36, 2.4);
const CAR_CHASSIS_POD_GEO = new THREE.CylinderGeometry(0.42, 0.52, 2.2, 8);

const CAR_CANOPY_GEO = new THREE.BoxGeometry(0.68, 0.28, 1.05);
const CAR_CANOPY_SLEEK_GEO = new THREE.SphereGeometry(0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const CAR_WHEEL_TIRE_GEO = new THREE.CylinderGeometry(0.27, 0.27, 0.2, 18);
const CAR_WHEEL_RIM_GEO = new THREE.TorusGeometry(0.17, 0.035, 8, 18);
const CAR_SPOILER_BLADE_GEO = new THREE.BoxGeometry(1.28, 0.06, 0.28);
const CAR_SPOILER_STRUT_GEO = new THREE.BoxGeometry(0.08, 0.24, 0.22);
const CAR_SPLITTER_GEO = new THREE.BoxGeometry(1.22, 0.07, 0.34);
const CAR_HEADLIGHT_GEO = new THREE.BoxGeometry(0.24, 0.07, 0.08);
const CAR_EXHAUST_GEO = new THREE.CylinderGeometry(0.08, 0.11, 0.24, 10);
const CAR_TURBO_FLAME_GEO = new THREE.ConeGeometry(0.12, 1.0, 10);
const CAR_SIDE_POD_GEO = new THREE.BoxGeometry(0.26, 0.2, 1.6);
const CAR_SHARK_FIN_GEO = new THREE.BoxGeometry(0.06, 0.38, 0.85);
const CAR_NACELLE_GEO = new THREE.CylinderGeometry(0.16, 0.22, 1.65, 8);

// Ground Identification Ring Geometry
const PLAYER_RING_GEO = new THREE.RingGeometry(0.56, 0.67, 32);
const CAR_RING_GEO = new THREE.RingGeometry(0.95, 1.1, 36);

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

function useAvatarMaterials(
  avatarId: AvatarStyleId,
  isImmortalityActive: boolean,
  isTurboActive: boolean,
  playerId: PlayerId
) {
  const def = getAvatarById(avatarId);

  return useMemo(() => {
    const primaryColor = isImmortalityActive ? '#ffd700' : def.primaryColor;
    const accentColor = isImmortalityActive ? '#fff7ae' : def.accentColor;
    const glowColor = isImmortalityActive ? '#ffffff' : isTurboActive ? '#00ffff' : def.glowColor;
    const ringColor = playerId === 'p1' ? '#00e5ff' : '#ff2a85';

    return {
      def,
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
      canopyMat: new THREE.MeshStandardMaterial({
        color: '#060919',
        roughness: 0.08,
        metalness: 0.9,
        emissive: glowColor,
        emissiveIntensity: 0.25,
      }),
      tireMat: new THREE.MeshStandardMaterial({
        color: '#0f111a',
        roughness: 0.85,
        metalness: 0.15,
      }),
      glowMat: new THREE.MeshBasicMaterial({ color: glowColor }),
      turboFlameMat: new THREE.MeshBasicMaterial({
        color: isTurboActive ? '#38bdf8' : glowColor,
        transparent: true,
        opacity: isTurboActive ? 0.95 : 0.65,
      }),
      ringMat: new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
    };
  }, [def, isImmortalityActive, isTurboActive, playerId]);
}

export const AvatarModel: React.FC<AvatarModelProps> = ({
  avatarId,
  isImmortalityActive = false,
  playerId = 'p1',
  showPlayerRing = false,
  limbRefs,
}) => {
  const { primaryMat, secondaryMat, accentMat, glowMat, ringMat } = useAvatarMaterials(
    avatarId,
    isImmortalityActive,
    false,
    playerId
  );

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

      {avatarId === 'cyber_runner' && (
        <group>
          <mesh position={[0, 0.2, -0.2]} geometry={JETPACK_GEO} material={secondaryMat} />
          <mesh position={[-0.08, 0.1, -0.29]} geometry={GLOW_STRIP_GEO} material={glowMat} />
          <mesh position={[0.08, 0.1, -0.29]} geometry={GLOW_STRIP_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'crimson_samurai' && (
        <group>
          <mesh position={[0.36, 0.44, 0]} rotation={[0, 0, -0.25]} geometry={PAULDRON_GEO} material={accentMat} />
          <mesh position={[-0.36, 0.44, 0]} rotation={[0, 0, 0.25]} geometry={PAULDRON_GEO} material={accentMat} />
          <mesh position={[0.08, 0.35, -0.22]} rotation={[0, 0, -0.45]} geometry={KATANA_GEO} material={secondaryMat} />
          <mesh
            position={[0.1, 0.35, -0.26]}
            rotation={[0, 0, -0.45]}
            scale={[0.5, 0.92, 0.5]}
            geometry={KATANA_GEO}
            material={glowMat}
          />
        </group>
      )}

      {avatarId === 'volt_phantom' && (
        <group>
          <mesh position={[0.34, 0.36, -0.18]} rotation={[0.2, -0.3, 0.45]} geometry={WING_FIN_GEO} material={accentMat} />
          <mesh position={[-0.34, 0.36, -0.18]} rotation={[0.2, 0.3, -0.45]} geometry={WING_FIN_GEO} material={accentMat} />
          <mesh position={[0, 0.22, -0.2]} geometry={GLOW_STRIP_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'solar_titan' && (
        <group>
          <mesh position={[0, 0.24, 0.19]} geometry={CORE_RING_GEO} material={glowMat} />
          <mesh position={[0.36, 0.52, -0.05]} rotation={[Math.PI / 2, 0, 0]} geometry={CANNON_GEO} material={secondaryMat} />
          <mesh position={[-0.36, 0.52, -0.05]} rotation={[Math.PI / 2, 0, 0]} geometry={CANNON_GEO} material={secondaryMat} />
          <mesh position={[0.36, 0.52, 0.18]} geometry={JOINT_SPHERE_GEO} material={glowMat} />
          <mesh position={[-0.36, 0.52, 0.18]} geometry={JOINT_SPHERE_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'void_mage' && (
        <group ref={limbRefs?.auraRef}>
          <mesh position={[0, -0.2, 0]} geometry={ROBE_SKIRT_GEO} material={secondaryMat} />
          <mesh position={[0.45, 0.48, -0.1]} geometry={ORB_GEO} material={glowMat} />
          <mesh position={[-0.45, 0.48, -0.1]} geometry={ORB_GEO} material={glowMat} />
          <mesh position={[0, 0.45, -0.35]} geometry={ORB_GEO} material={accentMat} />
        </group>
      )}

      {avatarId === 'quantum_dragon' && (
        <group>
          <mesh position={[0.45, 0.35, -0.22]} rotation={[-0.4, 0, -1.05]} geometry={DRAGON_WING_GEO} material={accentMat} />
          <mesh position={[-0.45, 0.35, -0.22]} rotation={[-0.4, 0, 1.05]} geometry={DRAGON_WING_GEO} material={accentMat} />
          <mesh position={[0, 0.05, -0.26]} rotation={[-1.1, 0, 0]} geometry={TAIL_FIN_GEO} material={glowMat} />
        </group>
      )}

      {/* Head & Crest */}
      <group ref={limbRefs?.headRef} position={[0, 0.62, 0]}>
        <mesh castShadow geometry={HEAD_GEO} material={primaryMat} />
        <mesh position={[0, 0.02, 0.1]} geometry={HELM_VISOR_GEO} material={glowMat} />

        {avatarId === 'crimson_samurai' && (
          <group>
            <mesh position={[0.14, 0.22, 0.05]} rotation={[0.2, 0, -0.45]} geometry={HORN_GEO} material={accentMat} />
            <mesh position={[-0.14, 0.22, 0.05]} rotation={[0.2, 0, 0.45]} geometry={HORN_GEO} material={accentMat} />
          </group>
        )}

        {avatarId === 'void_mage' && <mesh position={[0, 0.25, 0]} geometry={CROWN_GEO} material={accentMat} />}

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

      {showPlayerRing && (
        <mesh position={[0, -1.06, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={PLAYER_RING_GEO} material={ringMat} />
      )}
    </group>
  );
};

// --- Futuristic Racing Car Model (Unique Chassis per Avatar) ---
interface CarModelProps {
  avatarId: AvatarStyleId;
  isTurboActive?: boolean;
  isImmortalityActive?: boolean;
  playerId?: PlayerId;
  showPlayerRing?: boolean;
}

export const CarModel: React.FC<CarModelProps> = ({
  avatarId,
  isTurboActive = false,
  isImmortalityActive = false,
  playerId = 'p1',
  showPlayerRing = false,
}) => {
  const flameLeftRef = useRef<THREE.Mesh>(null);
  const flameRightRef = useRef<THREE.Mesh>(null);
  const wheelsGroupRef = useRef<THREE.Group>(null);
  const voidOrbsRef = useRef<THREE.Group>(null);

  const { primaryMat, secondaryMat, accentMat, canopyMat, tireMat, glowMat, turboFlameMat, ringMat } =
    useAvatarMaterials(avatarId, isImmortalityActive, isTurboActive, playerId);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const pulse = isTurboActive ? 1.55 + Math.sin(t * 45) * 0.35 : 0.65 + Math.sin(t * 24) * 0.12;
    const widthScale = isTurboActive ? 1.35 : 0.85;

    if (flameLeftRef.current) {
      flameLeftRef.current.scale.set(widthScale, pulse, widthScale);
    }
    if (flameRightRef.current) {
      flameRightRef.current.scale.set(widthScale, pulse, widthScale);
    }
    if (wheelsGroupRef.current) {
      wheelsGroupRef.current.children.forEach((wheel) => {
        wheel.rotation.x -= delta * (isTurboActive ? 28 : 14);
      });
    }
    if (voidOrbsRef.current) {
      voidOrbsRef.current.rotation.y += delta * 2.5;
    }
  });

  const isHoverCar = avatarId === 'void_mage';

  const wheelPositions: [number, number, number][] = [
    [-0.64, 0.27, -0.78],
    [0.64, 0.27, -0.78],
    [-0.68, 0.28, 0.78],
    [0.68, 0.28, 0.78],
  ];

  return (
    <group>
      {/* Main Chassis Silhouette (Distinct per Avatar) */}
      {avatarId === 'cyber_runner' && (
        <group position={[0, 0.34, 0]}>
          <mesh castShadow geometry={CAR_CHASSIS_BASE_GEO} material={primaryMat} />
          <mesh position={[0, 0.18, 0.1]} geometry={CAR_CANOPY_GEO} material={canopyMat} />
          <mesh position={[0, -0.06, -1.2]} geometry={CAR_SPLITTER_GEO} material={secondaryMat} />
          <mesh position={[0, 0.34, 1.02]} geometry={CAR_SPOILER_BLADE_GEO} material={accentMat} />
          <mesh position={[-0.45, 0.2, 1.02]} geometry={CAR_SPOILER_STRUT_GEO} material={secondaryMat} />
          <mesh position={[0.45, 0.2, 1.02]} geometry={CAR_SPOILER_STRUT_GEO} material={secondaryMat} />
        </group>
      )}

      {avatarId === 'crimson_samurai' && (
        <group position={[0, 0.34, 0]}>
          <mesh castShadow geometry={CAR_CHASSIS_BASE_GEO} material={primaryMat} />
          <mesh position={[0, 0.16, 0.05]} geometry={CAR_CANOPY_SLEEK_GEO} material={canopyMat} />
          {/* Side Armor Skirts */}
          <mesh position={[-0.6, -0.02, 0]} geometry={CAR_SIDE_POD_GEO} material={secondaryMat} />
          <mesh position={[0.6, -0.02, 0]} geometry={CAR_SIDE_POD_GEO} material={secondaryMat} />
          {/* Dorsal Katana Fin + Twin Horned Wing */}
          <mesh position={[0, 0.32, 0.55]} geometry={CAR_SHARK_FIN_GEO} material={glowMat} />
          <mesh position={[0, 0.42, 1.04]} geometry={CAR_SPOILER_BLADE_GEO} material={accentMat} />
          <mesh position={[0, -0.06, -1.24]} geometry={CAR_SPLITTER_GEO} material={accentMat} />
        </group>
      )}

      {avatarId === 'volt_phantom' && (
        <group position={[0, 0.34, 0]}>
          {/* Pointed Stealth Wedge */}
          <mesh
            castShadow
            rotation={[Math.PI / 2, Math.PI / 4, 0]}
            scale={[1.05, 1.0, 0.45]}
            geometry={CAR_CHASSIS_WEDGE_GEO}
            material={primaryMat}
          />
          <mesh position={[0, 0.18, 0.12]} geometry={CAR_CANOPY_SLEEK_GEO} material={canopyMat} />
          {/* Swept Bat-Fins */}
          <mesh position={[0.62, 0.24, 0.65]} rotation={[0.1, -0.25, 0.45]} geometry={WING_FIN_GEO} material={accentMat} />
          <mesh position={[-0.62, 0.24, 0.65]} rotation={[0.1, 0.25, -0.45]} geometry={WING_FIN_GEO} material={accentMat} />
          <mesh position={[0, 0.02, -1.2]} geometry={CAR_SPLITTER_GEO} material={glowMat} />
        </group>
      )}

      {avatarId === 'solar_titan' && (
        <group position={[0, 0.38, 0]}>
          {/* Heavy Armored Muscle Chassis */}
          <mesh castShadow geometry={CAR_CHASSIS_MUSCLE_GEO} material={primaryMat} />
          <mesh position={[0, 0.24, 0.1]} geometry={CAR_CANOPY_GEO} material={canopyMat} />
          {/* Twin Front Supercharger Cannons */}
          <mesh position={[0.38, 0.22, -0.68]} rotation={[Math.PI / 2, 0, 0]} geometry={CANNON_GEO} material={secondaryMat} />
          <mesh position={[-0.38, 0.22, -0.68]} rotation={[Math.PI / 2, 0, 0]} geometry={CANNON_GEO} material={secondaryMat} />
          <mesh position={[0, 0.14, -1.22]} geometry={CAR_SPLITTER_GEO} material={accentMat} />
          <mesh position={[0, 0.38, 1.05]} geometry={CAR_SPOILER_BLADE_GEO} material={secondaryMat} />
        </group>
      )}

      {avatarId === 'void_mage' && (
        <group position={[0, 0.48, 0]}>
          {/* Antigravity Pod Hull */}
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]} geometry={CAR_CHASSIS_POD_GEO} material={primaryMat} />
          <mesh position={[0, 0.2, 0.05]} geometry={CAR_CANOPY_SLEEK_GEO} material={canopyMat} />
          {/* Twin Mag-Lev Side Nacelles */}
          <mesh position={[-0.72, 0.0, 0.1]} rotation={[Math.PI / 2, 0, 0]} geometry={CAR_NACELLE_GEO} material={secondaryMat} />
          <mesh position={[0.72, 0.0, 0.1]} rotation={[Math.PI / 2, 0, 0]} geometry={CAR_NACELLE_GEO} material={secondaryMat} />
          {/* Orbiting Void Crystals */}
          <group ref={voidOrbsRef} position={[0, 0.35, 0.2]}>
            <mesh position={[0.85, 0, 0]} geometry={ORB_GEO} material={glowMat} />
            <mesh position={[-0.85, 0, 0]} geometry={ORB_GEO} material={glowMat} />
          </group>
        </group>
      )}

      {avatarId === 'quantum_dragon' && (
        <group position={[0, 0.36, 0]}>
          <mesh castShadow geometry={CAR_CHASSIS_BASE_GEO} material={primaryMat} />
          <mesh position={[0, 0.18, 0.05]} geometry={CAR_CANOPY_SLEEK_GEO} material={canopyMat} />
          {/* Aerodynamic Dragon Blades */}
          <mesh position={[0.72, 0.26, 0.4]} rotation={[-0.25, 0, -1.0]} geometry={DRAGON_WING_GEO} material={accentMat} />
          <mesh position={[-0.72, 0.26, 0.4]} rotation={[-0.25, 0, 1.0]} geometry={DRAGON_WING_GEO} material={accentMat} />
          <mesh position={[0, 0.34, 0.65]} geometry={CAR_SHARK_FIN_GEO} material={glowMat} />
          <mesh position={[0, -0.05, -1.24]} geometry={CAR_SPLITTER_GEO} material={glowMat} />
        </group>
      )}

      {/* Neon Headlights (Front = -Z) */}
      <mesh position={[-0.4, 0.32, -1.19]} geometry={CAR_HEADLIGHT_GEO} material={glowMat} />
      <mesh position={[0.4, 0.32, -1.19]} geometry={CAR_HEADLIGHT_GEO} material={glowMat} />

      {/* Wheels (Hidden on hover mag-lev Void Mage) */}
      {!isHoverCar && (
        <group ref={wheelsGroupRef}>
          {wheelPositions.map((pos, idx) => (
            <group key={idx} position={pos}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow geometry={CAR_WHEEL_TIRE_GEO} material={tireMat} />
              <mesh
                position={[pos[0] < 0 ? -0.11 : 0.11, 0, 0]}
                rotation={[0, Math.PI / 2, 0]}
                geometry={CAR_WHEEL_RIM_GEO}
                material={glowMat}
              />
            </group>
          ))}
        </group>
      )}

      {/* Rear Exhausts & Plasma Turbo Trails (Rear = +Z) */}
      <group position={[0, isHoverCar ? 0.44 : 0.32, 1.22]}>
        <mesh position={[-0.3, 0, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={CAR_EXHAUST_GEO} material={secondaryMat} />
        <mesh position={[0.3, 0, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={CAR_EXHAUST_GEO} material={secondaryMat} />

        {/* Twin Turbo Flames extending backward (+Z) */}
        <mesh
          ref={flameLeftRef}
          position={[-0.3, 0, 0.48]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={CAR_TURBO_FLAME_GEO}
          material={turboFlameMat}
        />
        <mesh
          ref={flameRightRef}
          position={[0.3, 0, 0.48]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={CAR_TURBO_FLAME_GEO}
          material={turboFlameMat}
        />
      </group>

      {/* Player Identification Ground Ring */}
      {showPlayerRing && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={CAR_RING_GEO} material={ringMat} />
      )}
    </group>
  );
};

// --- Turntable 3D Preview (Supports Runner/Car and 1P/2P) ---
const PreviewTurntable: React.FC<{
  avatarIdP1: AvatarStyleId;
  avatarIdP2?: AvatarStyleId;
  showBothPlayers?: boolean;
  mode: GameMode;
}> = ({ avatarIdP1, avatarIdP2 = 'cyber_runner', showBothPlayers = false, mode }) => {
  const rootRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y += delta * 0.55;
    }
    if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 2.5) * 0.15;
    if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * 2.5) * 0.15;
  });

  const defP1 = getAvatarById(avatarIdP1);
  const runnerY = 0.05;
  const carY = -0.78;
  const offset = showBothPlayers ? (mode === 'racing' ? 0.92 : 0.72) : 0;

  return (
    <group>
      <group ref={rootRef} position={[0, mode === 'racing' ? 0.05 : 0.05, 0]}>
        <group position={[-offset, mode === 'racing' ? carY : runnerY, 0]} rotation={[0, Math.PI, 0]}>
          {mode === 'racing' ? (
            <CarModel avatarId={avatarIdP1} isTurboActive playerId="p1" showPlayerRing={showBothPlayers} />
          ) : (
            <AvatarModel
              avatarId={avatarIdP1}
              playerId="p1"
              showPlayerRing={showBothPlayers}
              limbRefs={{ leftArmRef, rightArmRef, leftLegRef, rightLegRef, headRef }}
            />
          )}
        </group>

        {showBothPlayers && (
          <group position={[offset, mode === 'racing' ? carY : runnerY, 0]} rotation={[0, Math.PI, 0]}>
            {mode === 'racing' ? (
              <CarModel avatarId={avatarIdP2} isTurboActive playerId="p2" showPlayerRing />
            ) : (
              <AvatarModel avatarId={avatarIdP2} playerId="p2" showPlayerRing />
            )}
          </group>
        )}
      </group>

      {/* Pedestal */}
      <mesh position={[0, -1.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[showBothPlayers ? 1.25 : 0.85, showBothPlayers ? 1.55 : 1.15, 36]} />
        <meshBasicMaterial color={defP1.glowColor} side={THREE.DoubleSide} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, -1.12, 0]}>
        <cylinderGeometry args={[showBothPlayers ? 1.55 : 1.15, showBothPlayers ? 1.65 : 1.25, 0.12, 36]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
};

interface AvatarPreviewCanvasProps {
  avatarId: AvatarStyleId;
  avatarIdP2?: AvatarStyleId;
  showBothPlayers?: boolean;
  mode?: GameMode;
  className?: string;
}

export const AvatarPreviewCanvas: React.FC<AvatarPreviewCanvasProps> = ({
  avatarId,
  avatarIdP2,
  showBothPlayers = false,
  mode = 'runner',
  className = 'w-full h-64 md:h-72',
}) => {
  const camZ = showBothPlayers ? (mode === 'racing' ? 4.3 : 3.8) : mode === 'racing' ? 3.5 : 3.0;
  const camY = mode === 'racing' ? 0.95 : 0.45;

  return (
    <div className={`${className} rounded-xl overflow-hidden bg-[#060214] border border-white/10`}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, camY, camZ], fov: 42 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#060214']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 5, 4]} intensity={1.8} color="#ffffff" />
        <directionalLight position={[-3, 2, -3]} intensity={1.2} color="#38bdf8" />
        <pointLight position={[0, -1, 2]} intensity={1.1} color="#f43f5e" />
        <PreviewTurntable
          avatarIdP1={avatarId}
          avatarIdP2={avatarIdP2}
          showBothPlayers={showBothPlayers}
          mode={mode}
        />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.85}
        />
      </Canvas>
    </div>
  );
};
