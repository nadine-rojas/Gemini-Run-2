/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { LANE_WIDTH, GameStatus, PlayerId } from '../../types';
import { audio } from '../System/Audio';
import { AvatarModel } from './AvatarMesh';

// Physics Constants
const GRAVITY = 50;
const JUMP_FORCE = 16;

const SHADOW_GEO = new THREE.CircleGeometry(0.5, 32);

interface PlayerProps {
  playerId: PlayerId;
}

export const Player: React.FC<PlayerProps> = ({ playerId }) => {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  // Limb Refs for Animation
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Group>(null);

  const status = useStore((s) => s.status);
  const laneCount = useStore((s) => s.laneCount);
  const playerCount = useStore((s) => s.playerCount);
  const playerState = useStore((s) => s.players[playerId]);
  const equippedAvatar = useStore((s) =>
    playerId === 'p1' ? s.equippedAvatarP1 : s.equippedAvatarP2
  );
  const takeDamage = useStore((s) => s.takeDamage);
  const activateImmortality = useStore((s) => s.activateImmortality);

  const initialLane = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) : 0;
  const [lane, setLane] = React.useState(initialLane);
  const targetX = useRef(initialLane * LANE_WIDTH);

  // Physics State
  const isJumping = useRef(false);
  const velocityY = useRef(0);
  const jumpsPerformed = useRef(0);
  const spinRotation = useRef(0);

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  const isInvincible = useRef(false);
  const lastDamageTime = useRef(0);
  const prevStatusRef = useRef(status);

  const shadowMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#000000', opacity: 0.35, transparent: true }),
    []
  );

  // Reset State on New Run (MENU/GAME_OVER/VICTORY -> PLAYING)
  useEffect(() => {
    const prev = prevStatusRef.current;
    const isFreshRun =
      status === GameStatus.PLAYING &&
      (prev === GameStatus.MENU ||
        prev === GameStatus.GAME_OVER ||
        prev === GameStatus.VICTORY ||
        prev === GameStatus.AVATAR_SHOP);

    if (isFreshRun) {
      const startLane = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) : 0;
      setLane(startLane);
      targetX.current = startLane * LANE_WIDTH;
      isJumping.current = false;
      jumpsPerformed.current = 0;
      velocityY.current = 0;
      spinRotation.current = 0;
      isInvincible.current = false;
      if (groupRef.current) {
        groupRef.current.position.set(startLane * LANE_WIDTH, 0, 0);
      }
      if (bodyRef.current) bodyRef.current.rotation.x = 0;
    } else if (status === GameStatus.MENU) {
      const startLane = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) : 0;
      setLane(startLane);
      if (groupRef.current) {
        groupRef.current.position.set(startLane * LANE_WIDTH, 0, 0);
      }
    }

    prevStatusRef.current = status;
  }, [status, playerCount, playerId]);

  // Safety: Clamp lane if laneCount changes
  useEffect(() => {
    const maxLane = Math.floor(laneCount / 2);
    if (Math.abs(lane) > maxLane) {
      setLane((l) => Math.max(Math.min(l, maxLane), -maxLane));
    }
  }, [laneCount, lane]);

  // Jump Trigger
  const triggerJump = () => {
    if (playerState.isEliminated) return;
    const maxJumps = playerState.hasDoubleJump ? 2 : 1;

    if (!isJumping.current) {
      audio.playJump(false);
      isJumping.current = true;
      jumpsPerformed.current = 1;
      velocityY.current = JUMP_FORCE;
    } else if (jumpsPerformed.current < maxJumps) {
      audio.playJump(true);
      jumpsPerformed.current += 1;
      velocityY.current = JUMP_FORCE;
      spinRotation.current = 0;
    }
  };

  // Keyboard Controls (Separated cleanly for 1P and 2P)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== GameStatus.PLAYING || playerState.isEliminated) return;
      const maxLane = Math.floor(laneCount / 2);
      const key = e.key;
      const lower = key.toLowerCase();

      if (playerCount === 1) {
        if (playerId !== 'p1') return;
        if (key === 'ArrowLeft' || lower === 'a') {
          setLane((l) => Math.max(l - 1, -maxLane));
        } else if (key === 'ArrowRight' || lower === 'd') {
          setLane((l) => Math.min(l + 1, maxLane));
        } else if (key === 'ArrowUp' || lower === 'w') {
          e.preventDefault();
          triggerJump();
        } else if (key === ' ' || key === 'Enter') {
          e.preventDefault();
          activateImmortality('p1');
        }
      } else {
        // 2-Player Local Mode: Separate Keys!
        if (playerId === 'p1') {
          if (lower === 'a') setLane((l) => Math.max(l - 1, -maxLane));
          else if (lower === 'd') setLane((l) => Math.min(l + 1, maxLane));
          else if (lower === 'w') triggerJump();
          else if (lower === 's' || lower === 'e') activateImmortality('p1');
        } else if (playerId === 'p2') {
          if (key === 'ArrowLeft') {
            e.preventDefault();
            setLane((l) => Math.max(l - 1, -maxLane));
          } else if (key === 'ArrowRight') {
            e.preventDefault();
            setLane((l) => Math.min(l + 1, maxLane));
          } else if (key === 'ArrowUp') {
            e.preventDefault();
            triggerJump();
          } else if (key === 'ArrowDown' || key === 'Enter') {
            e.preventDefault();
            activateImmortality('p2');
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, laneCount, playerCount, playerId, playerState.hasDoubleJump, playerState.isEliminated, activateImmortality]);

  // Touch Controls (1P only)
  useEffect(() => {
    if (playerCount !== 1 || playerId !== 'p1') return;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (status !== GameStatus.PLAYING || playerState.isEliminated) return;
      const deltaX = e.changedTouches[0].clientX - touchStartX.current;
      const deltaY = e.changedTouches[0].clientY - touchStartY.current;
      const maxLane = Math.floor(laneCount / 2);

      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 30) {
        if (deltaX > 0) setLane((l) => Math.min(l + 1, maxLane));
        else setLane((l) => Math.max(l - 1, -maxLane));
      } else if (Math.abs(deltaY) > Math.abs(deltaX) && deltaY < -30) {
        triggerJump();
      } else if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
        activateImmortality('p1');
      }
    };

    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [status, laneCount, playerCount, playerId, playerState.hasDoubleJump, playerState.isEliminated, activateImmortality]);

  // Animation Loop
  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (playerState.isEliminated) {
      groupRef.current.visible = false;
      return;
    }

    if (status === GameStatus.MENU || status === GameStatus.AVATAR_SHOP) {
      // Idle showcase animation on menu
      groupRef.current.visible = true;
      const targetIdleX = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) * LANE_WIDTH : 0;
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetIdleX, delta * 8);
      if (bodyRef.current) {
        bodyRef.current.position.y = 1.1 + Math.sin(state.clock.elapsedTime * 2.5 + (playerId === 'p2' ? 1 : 0)) * 0.04;
      }
      return;
    }

    if (status !== GameStatus.PLAYING && status !== GameStatus.SHOP) return;

    // 1. Horizontal Position
    targetX.current = lane * LANE_WIDTH;
    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX.current,
      delta * 15
    );

    // 2. Physics (Jump)
    if (isJumping.current) {
      groupRef.current.position.y += velocityY.current * delta;
      velocityY.current -= GRAVITY * delta;

      if (groupRef.current.position.y <= 0) {
        groupRef.current.position.y = 0;
        isJumping.current = false;
        jumpsPerformed.current = 0;
        velocityY.current = 0;
        if (bodyRef.current) bodyRef.current.rotation.x = 0;
      }

      if (jumpsPerformed.current === 2 && bodyRef.current) {
        spinRotation.current -= delta * 15;
        if (spinRotation.current < -Math.PI * 2) spinRotation.current = -Math.PI * 2;
        bodyRef.current.rotation.x = spinRotation.current;
      }
    }

    // Banking Rotation
    const xDiff = targetX.current - groupRef.current.position.x;
    groupRef.current.rotation.z = -xDiff * 0.2;
    groupRef.current.rotation.x = isJumping.current ? 0.1 : 0.05;

    // 3. Skeletal Animation
    const time = state.clock.elapsedTime * 25 + (playerId === 'p2' ? 1.5 : 0);

    if (!isJumping.current) {
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(time) * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.x = Math.sin(time + Math.PI) * 0.7;
      if (leftLegRef.current) leftLegRef.current.rotation.x = Math.sin(time + Math.PI) * 1.0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = Math.sin(time) * 1.0;

      if (bodyRef.current) bodyRef.current.position.y = 1.1 + Math.abs(Math.sin(time)) * 0.1;
    } else {
      const jumpPoseSpeed = delta * 10;
      if (leftArmRef.current)
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -2.5, jumpPoseSpeed);
      if (rightArmRef.current)
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -2.5, jumpPoseSpeed);
      if (leftLegRef.current)
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0.5, jumpPoseSpeed);
      if (rightLegRef.current)
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -0.5, jumpPoseSpeed);

      if (bodyRef.current && jumpsPerformed.current !== 2) bodyRef.current.position.y = 1.1;
    }

    if (auraRef.current) {
      auraRef.current.rotation.y += delta * 2.2;
    }

    // 4. Dynamic Shadow
    if (shadowRef.current) {
      const height = groupRef.current.position.y;
      const scale = Math.max(0.2, 1 - (height / 2.5) * 0.5);
      const runStretch = isJumping.current ? 1 : 1 + Math.abs(Math.sin(time)) * 0.3;

      shadowRef.current.scale.set(scale, scale, scale * runStretch);
      const material = shadowRef.current.material as THREE.MeshBasicMaterial;
      if (material && !Array.isArray(material)) {
        material.opacity = Math.max(0.1, 0.35 - (height / 2.5) * 0.2);
      }
    }

    // 5. Invincibility / Immortality Flicker
    const showFlicker = isInvincible.current || playerState.isImmortalityActive;
    if (showFlicker) {
      if (isInvincible.current) {
        if (Date.now() - lastDamageTime.current > 1500) {
          isInvincible.current = false;
          groupRef.current.visible = true;
        } else {
          groupRef.current.visible = Math.floor(Date.now() / 50) % 2 === 0;
        }
      }
      if (playerState.isImmortalityActive) {
        groupRef.current.visible = true;
      }
    } else {
      groupRef.current.visible = true;
    }
  });

  // Damage Handler per Player
  useEffect(() => {
    const eventName = `player-hit-${playerId}`;
    const checkHit = () => {
      if (isInvincible.current || playerState.isImmortalityActive || playerState.isEliminated) return;
      audio.playDamage();
      takeDamage(playerId);
      isInvincible.current = true;
      lastDamageTime.current = Date.now();
    };
    window.addEventListener(eventName, checkHit);
    return () => window.removeEventListener(eventName, checkHit);
  }, [takeDamage, playerId, playerState.isImmortalityActive, playerState.isEliminated]);

  return (
    <group ref={groupRef} name={`Player_${playerId}`} position={[initialLane * LANE_WIDTH, 0, 0]}>
      <group ref={bodyRef} position={[0, 1.1, 0]}>
        <AvatarModel
          avatarId={equippedAvatar}
          isImmortalityActive={playerState.isImmortalityActive}
          playerId={playerId}
          showPlayerRing={playerCount === 2}
          limbRefs={{ leftArmRef, rightArmRef, leftLegRef, rightLegRef, headRef, auraRef }}
        />
      </group>

      <mesh
        ref={shadowRef}
        position={[0, 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={SHADOW_GEO}
        material={shadowMaterial}
      />
    </group>
  );
};