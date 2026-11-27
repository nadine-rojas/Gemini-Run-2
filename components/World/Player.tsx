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
import { AvatarModel, CarModel } from './AvatarMesh';

// Physics Constants
const GRAVITY = 50;
const JUMP_FORCE = 16;
const RAMP_JUMP_FORCE = 19.5;

const SHADOW_GEO = new THREE.CircleGeometry(0.55, 32);
const CAR_SHADOW_GEO = new THREE.PlaneGeometry(1.5, 2.6);

interface PlayerProps {
  playerId: PlayerId;
}

export const Player: React.FC<PlayerProps> = ({ playerId }) => {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  // Limb Refs for Runner Animation
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Group>(null);

  const status = useStore((s) => s.status);
  const gameMode = useStore((s) => s.gameMode);
  const laneCount = useStore((s) => s.laneCount);
  const playerCount = useStore((s) => s.playerCount);
  const playerState = useStore((s) => s.players[playerId]);
  const equippedAvatar = useStore((s) =>
    playerId === 'p1' ? s.equippedAvatarP1 : s.equippedAvatarP2
  );
  const takeDamage = useStore((s) => s.takeDamage);
  const activateImmortality = useStore((s) => s.activateImmortality);
  const activateTurbo = useStore((s) => s.activateTurbo);

  const initialLane = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) : 0;
  const [lane, setLane] = React.useState(initialLane);
  const targetX = useRef(initialLane * LANE_WIDTH);

  // Physics State
  const isJumping = useRef(false);
  const velocityY = useRef(0);
  const jumpsPerformed = useRef(0);
  const spinRotation = useRef(0);
  const isRampJump = useRef(false);
  const lastSparkTime = useRef(0);

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  const isInvincible = useRef(false);
  const lastDamageTime = useRef(0);
  const prevStatusRef = useRef(status);

  const shadowMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#000000', opacity: 0.35, transparent: true }),
    []
  );

  // Reset State on New Run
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
      isRampJump.current = false;
      jumpsPerformed.current = 0;
      velocityY.current = 0;
      spinRotation.current = 0;
      isInvincible.current = false;
      if (groupRef.current) {
        groupRef.current.position.set(startLane * LANE_WIDTH, 0, 0);
        groupRef.current.rotation.set(0, 0, 0);
      }
      if (bodyRef.current) bodyRef.current.rotation.set(0, 0, 0);
    } else if (status === GameStatus.MENU) {
      const startLane = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) : 0;
      setLane(startLane);
      if (groupRef.current) {
        groupRef.current.position.set(startLane * LANE_WIDTH, 0, 0);
        groupRef.current.rotation.set(0, 0, 0);
      }
      if (bodyRef.current) bodyRef.current.rotation.set(0, 0, 0);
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
      isRampJump.current = false;
      jumpsPerformed.current = 1;
      velocityY.current = JUMP_FORCE;
    } else if (jumpsPerformed.current < maxJumps) {
      audio.playJump(true);
      jumpsPerformed.current += 1;
      velocityY.current = JUMP_FORCE;
      spinRotation.current = 0;
    }
  };

  // Action Trigger (Turbo in Racing Mode / Immortality)
  const triggerSpecialAction = () => {
    if (playerState.isEliminated) return;
    if (gameMode === 'racing') {
      const turboActivated = activateTurbo(playerId);
      if (turboActivated) {
        audio.playTurbo();
      }
      if (playerState.hasImmortality) {
        activateImmortality(playerId);
      }
    } else {
      activateImmortality(playerId);
    }
  };

  // Keyboard Controls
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
          triggerSpecialAction();
        }
      } else {
        if (playerId === 'p1') {
          if (lower === 'a') setLane((l) => Math.max(l - 1, -maxLane));
          else if (lower === 'd') setLane((l) => Math.min(l + 1, maxLane));
          else if (lower === 'w') triggerJump();
          else if (lower === 's' || lower === 'e') triggerSpecialAction();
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
            triggerSpecialAction();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    status,
    gameMode,
    laneCount,
    playerCount,
    playerId,
    playerState.hasDoubleJump,
    playerState.hasImmortality,
    playerState.turboCharge,
    playerState.isEliminated,
    activateImmortality,
    activateTurbo,
  ]);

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
        triggerSpecialAction();
      }
    };

    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [
    status,
    gameMode,
    laneCount,
    playerCount,
    playerId,
    playerState.hasDoubleJump,
    playerState.hasImmortality,
    playerState.turboCharge,
    playerState.isEliminated,
    activateImmortality,
    activateTurbo,
  ]);

  // Ramp Jump Handler (Racing Mode)
  useEffect(() => {
    const eventName = `player-ramp-${playerId}`;
    const handleRampLaunch = () => {
      if (playerState.isEliminated) return;
      audio.playRampBoost();
      isJumping.current = true;
      isRampJump.current = true;
      jumpsPerformed.current = 1;
      velocityY.current = RAMP_JUMP_FORCE;
    };
    window.addEventListener(eventName, handleRampLaunch);
    return () => window.removeEventListener(eventName, handleRampLaunch);
  }, [playerId, playerState.isEliminated]);

  // Animation Loop
  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (playerState.isEliminated) {
      groupRef.current.visible = false;
      return;
    }

    if (status === GameStatus.MENU || status === GameStatus.AVATAR_SHOP) {
      groupRef.current.visible = true;
      const targetIdleX = playerCount === 2 ? (playerId === 'p1' ? -1 : 1) * LANE_WIDTH : 0;
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetIdleX, delta * 8);
      groupRef.current.rotation.set(0, 0, 0);
      if (bodyRef.current) {
        if (gameMode === 'racing') {
          bodyRef.current.position.y = Math.sin(state.clock.elapsedTime * 3 + (playerId === 'p2' ? 1 : 0)) * 0.02;
          bodyRef.current.rotation.set(0, 0, 0);
        } else {
          bodyRef.current.position.y =
            1.1 + Math.sin(state.clock.elapsedTime * 2.5 + (playerId === 'p2' ? 1 : 0)) * 0.04;
          bodyRef.current.rotation.set(0, 0, 0);
        }
      }
      return;
    }

    if (status !== GameStatus.PLAYING && status !== GameStatus.SHOP) return;

    // 1. Horizontal Position
    targetX.current = lane * LANE_WIDTH;
    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX.current,
      delta * (gameMode === 'racing' ? 13 : 15)
    );

    // 2. Vertical Physics (Jump / Ramp Launch)
    if (isJumping.current) {
      groupRef.current.position.y += velocityY.current * delta;
      velocityY.current -= GRAVITY * delta;

      if (groupRef.current.position.y <= 0) {
        groupRef.current.position.y = 0;
        isJumping.current = false;
        isRampJump.current = false;
        jumpsPerformed.current = 0;
        velocityY.current = 0;
        if (bodyRef.current) bodyRef.current.rotation.x = 0;
      }

      if (jumpsPerformed.current === 2 && bodyRef.current && gameMode === 'runner') {
        spinRotation.current -= delta * 15;
        if (spinRotation.current < -Math.PI * 2) spinRotation.current = -Math.PI * 2;
        bodyRef.current.rotation.x = spinRotation.current;
      }
    }

    // 3. Banking / Drift & Skeletal Animation
    const xDiff = targetX.current - groupRef.current.position.x;

    if (gameMode === 'racing') {
      // Racing Car Drift Yaw & Roll
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, -xDiff * 0.16, delta * 12);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, -xDiff * 0.24, delta * 12);

      // Pitch nose up during ramp jump, level smoothly
      const targetPitch = isJumping.current ? THREE.MathUtils.clamp(velocityY.current * 0.022, -0.22, 0.36) : 0;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetPitch, delta * 10);

      if (bodyRef.current) {
        bodyRef.current.position.y = isJumping.current
          ? 0
          : Math.sin(state.clock.elapsedTime * 28) * 0.015;
        bodyRef.current.rotation.x =
          jumpsPerformed.current === 2 ? (spinRotation.current -= delta * 14) : 0;
      }

      // Emit Drift / Turbo Sparks
      const now = state.clock.elapsedTime;
      if (status === GameStatus.PLAYING && !isJumping.current && now - lastSparkTime.current > 0.09) {
        if (Math.abs(xDiff) > 0.45) {
          lastSparkTime.current = now;
          window.dispatchEvent(
            new CustomEvent('particle-burst', {
              detail: {
                position: [groupRef.current.position.x, 0.15, 0.9],
                color: '#fbbf24',
              },
            })
          );
        } else if (playerState.isTurboActive) {
          lastSparkTime.current = now;
          window.dispatchEvent(
            new CustomEvent('particle-burst', {
              detail: {
                position: [groupRef.current.position.x, 0.35, 1.5],
                color: '#00ffff',
              },
            })
          );
        }
      }
    } else {
      // Runner Banking & Limbs
      groupRef.current.rotation.y = 0;
      groupRef.current.rotation.z = -xDiff * 0.2;
      groupRef.current.rotation.x = isJumping.current ? 0.1 : 0.05;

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
    }

    // 4. Dynamic Shadow
    if (shadowRef.current) {
      const height = groupRef.current.position.y;
      const scale = Math.max(0.25, 1 - (height / 3.2) * 0.5);
      shadowRef.current.scale.set(scale, scale, scale);
      const material = shadowRef.current.material as THREE.MeshBasicMaterial;
      if (material && !Array.isArray(material)) {
        material.opacity = Math.max(0.1, 0.35 - (height / 3.2) * 0.2);
      }
    }

    // 5. Invincibility / Turbo Flicker
    const showFlicker = isInvincible.current || playerState.isImmortalityActive || playerState.isTurboActive;
    if (showFlicker) {
      if (isInvincible.current) {
        if (Date.now() - lastDamageTime.current > 1500) {
          isInvincible.current = false;
          groupRef.current.visible = true;
        } else {
          groupRef.current.visible = Math.floor(Date.now() / 50) % 2 === 0;
        }
      }
      if (playerState.isImmortalityActive || playerState.isTurboActive) {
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
      if (
        isInvincible.current ||
        playerState.isImmortalityActive ||
        playerState.isTurboActive ||
        playerState.isEliminated
      ) {
        return;
      }
      audio.playDamage();
      takeDamage(playerId);
      isInvincible.current = true;
      lastDamageTime.current = Date.now();
    };
    window.addEventListener(eventName, checkHit);
    return () => window.removeEventListener(eventName, checkHit);
  }, [takeDamage, playerId, playerState.isImmortalityActive, playerState.isTurboActive, playerState.isEliminated]);

  return (
    <group ref={groupRef} name={`Player_${playerId}`} position={[initialLane * LANE_WIDTH, 0, 0]}>
      <group ref={bodyRef} position={[0, gameMode === 'racing' ? 0 : 1.1, 0]}>
        {gameMode === 'racing' ? (
          <CarModel
            avatarId={equippedAvatar}
            isTurboActive={playerState.isTurboActive}
            isImmortalityActive={playerState.isImmortalityActive}
            playerId={playerId}
            showPlayerRing={playerCount === 2}
          />
        ) : (
          <AvatarModel
            avatarId={equippedAvatar}
            isImmortalityActive={playerState.isImmortalityActive}
            playerId={playerId}
            showPlayerRing={playerCount === 2}
            limbRefs={{ leftArmRef, rightArmRef, leftLegRef, rightLegRef, headRef, auraRef }}
          />
        )}
      </group>

      <mesh
        ref={shadowRef}
        position={[0, 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={gameMode === 'racing' ? CAR_SHADOW_GEO : SHADOW_GEO}
        material={shadowMaterial}
      />
    </group>
  );
};