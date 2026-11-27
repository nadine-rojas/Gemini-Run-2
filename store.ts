/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { create } from 'zustand';
import {
  AVATAR_CATALOG,
  AvatarStyleId,
  GameStatus,
  MAX_LEVEL,
  PlayerCount,
  PlayerId,
  PlayerState,
  RUN_SPEED_BASE,
  SAVE_STORAGE_KEY,
  getLevelConfig,
} from './types';

interface SavedProgress {
  coins: number;
  unlockedAvatars: AvatarStyleId[];
  equippedAvatarP1: AvatarStyleId;
  equippedAvatarP2: AvatarStyleId;
  highestLevel: number;
  highScore: number;
  totalRuns: number;
}

const DEFAULT_SAVE: SavedProgress = {
  coins: 0,
  unlockedAvatars: ['cyber_runner'],
  equippedAvatarP1: 'cyber_runner',
  equippedAvatarP2: 'cyber_runner',
  highestLevel: 1,
  highScore: 0,
  totalRuns: 0,
};

function loadSavedProgress(): SavedProgress {
  if (typeof window === 'undefined') return DEFAULT_SAVE;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const validIds = new Set(AVATAR_CATALOG.map((a) => a.id));
    const unlocked = Array.isArray(parsed.unlockedAvatars)
      ? parsed.unlockedAvatars.filter((id): id is AvatarStyleId => validIds.has(id))
      : [];
    if (!unlocked.includes('cyber_runner')) unlocked.unshift('cyber_runner');

    const equippedP1 =
      parsed.equippedAvatarP1 && unlocked.includes(parsed.equippedAvatarP1)
        ? parsed.equippedAvatarP1
        : 'cyber_runner';
    const equippedP2 =
      parsed.equippedAvatarP2 && unlocked.includes(parsed.equippedAvatarP2)
        ? parsed.equippedAvatarP2
        : 'cyber_runner';

    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.floor(parsed.coins) : 0,
      unlockedAvatars: unlocked,
      equippedAvatarP1: equippedP1,
      equippedAvatarP2: equippedP2,
      highestLevel:
        typeof parsed.highestLevel === 'number' && parsed.highestLevel >= 1
          ? Math.min(parsed.highestLevel, MAX_LEVEL)
          : 1,
      highScore: typeof parsed.highScore === 'number' && parsed.highScore >= 0 ? Math.floor(parsed.highScore) : 0,
      totalRuns: typeof parsed.totalRuns === 'number' && parsed.totalRuns >= 0 ? Math.floor(parsed.totalRuns) : 0,
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

function writeSavedProgress(data: SavedProgress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function createInitialPlayerState(id: PlayerId): PlayerState {
  return {
    id,
    score: 0,
    coinsEarned: 0,
    lives: 3,
    maxLives: 3,
    gemsCollected: 0,
    lettersCollected: 0,
    hasDoubleJump: false,
    hasImmortality: false,
    isImmortalityActive: false,
    isEliminated: false,
  };
}

const immortalityTimers: Record<PlayerId, ReturnType<typeof setTimeout> | null> = {
  p1: null,
  p2: null,
};

function clearImmortalityTimers() {
  (['p1', 'p2'] as PlayerId[]).forEach((pid) => {
    if (immortalityTimers[pid]) {
      clearTimeout(immortalityTimers[pid]!);
      immortalityTimers[pid] = null;
    }
  });
}

interface GameState {
  status: GameStatus;
  previousMenuStatus: GameStatus;
  playerCount: PlayerCount;
  players: Record<PlayerId, PlayerState>;
  speed: number;
  collectedLetters: number[];
  level: number;
  laneCount: number;
  distance: number;

  // Persistent Progression & Avatar Shop (localStorage)
  coins: number;
  unlockedAvatars: AvatarStyleId[];
  equippedAvatarP1: AvatarStyleId;
  equippedAvatarP2: AvatarStyleId;
  highestLevel: number;
  highScore: number;
  totalRuns: number;

  // Actions
  setPlayerCount: (count: PlayerCount) => void;
  startGame: () => void;
  restartGame: () => void;
  returnToMenu: () => void;
  takeDamage: (playerId: PlayerId) => void;
  collectGem: (playerId: PlayerId, value: number) => void;
  collectLetter: (playerId: PlayerId, index: number) => void;
  setStatus: (status: GameStatus) => void;
  setDistance: (dist: number) => void;

  // In-Run Shop & Abilities
  buyItem: (
    playerId: PlayerId,
    type: 'DOUBLE_JUMP' | 'MAX_LIFE' | 'HEAL' | 'IMMORTAL' | 'REVIVE',
    cost: number
  ) => boolean;
  advanceLevel: () => void;
  openShop: () => void;
  closeShop: () => void;
  activateImmortality: (playerId: PlayerId) => void;

  // Avatar Shop Actions
  openAvatarShop: () => void;
  closeAvatarShop: () => void;
  unlockAvatar: (avatarId: AvatarStyleId, equipFor?: PlayerId) => boolean;
  equipAvatar: (playerId: PlayerId, avatarId: AvatarStyleId) => void;
}

const initialSave = loadSavedProgress();

function syncSaveFromState(state: GameState) {
  writeSavedProgress({
    coins: state.coins,
    unlockedAvatars: state.unlockedAvatars,
    equippedAvatarP1: state.equippedAvatarP1,
    equippedAvatarP2: state.equippedAvatarP2,
    highestLevel: state.highestLevel,
    highScore: state.highScore,
    totalRuns: state.totalRuns,
  });
}

export const useStore = create<GameState>((set, get) => ({
  status: GameStatus.MENU,
  previousMenuStatus: GameStatus.MENU,
  playerCount: 1,
  players: {
    p1: createInitialPlayerState('p1'),
    p2: createInitialPlayerState('p2'),
  },
  speed: 0,
  collectedLetters: [],
  level: 1,
  laneCount: 3,
  distance: 0,

  coins: initialSave.coins,
  unlockedAvatars: initialSave.unlockedAvatars,
  equippedAvatarP1: initialSave.equippedAvatarP1,
  equippedAvatarP2: initialSave.equippedAvatarP2,
  highestLevel: initialSave.highestLevel,
  highScore: initialSave.highScore,
  totalRuns: initialSave.totalRuns,

  setPlayerCount: (count) => set({ playerCount: count }),

  startGame: () => {
    clearImmortalityTimers();
    const { playerCount, totalRuns } = get();
    const levelCfg = getLevelConfig(1);
    const nextTotalRuns = totalRuns + 1;

    set({
      status: GameStatus.PLAYING,
      players: {
        p1: createInitialPlayerState('p1'),
        p2: createInitialPlayerState('p2'),
      },
      speed: RUN_SPEED_BASE * levelCfg.speedMultiplier,
      collectedLetters: [],
      level: 1,
      laneCount: playerCount === 2 ? levelCfg.lanes2P : levelCfg.lanes1P,
      distance: 0,
      totalRuns: nextTotalRuns,
    });
    syncSaveFromState(get());
  },

  restartGame: () => {
    get().startGame();
  },

  returnToMenu: () => {
    clearImmortalityTimers();
    set({
      status: GameStatus.MENU,
      speed: 0,
    });
  },

  takeDamage: (playerId) => {
    const { players, playerCount, level, highScore, highestLevel } = get();
    const target = players[playerId];
    if (!target || target.isEliminated || target.isImmortalityActive) return;

    const nextLives = Math.max(0, target.lives - 1);
    const isNowEliminated = nextLives === 0;

    const updatedPlayers: Record<PlayerId, PlayerState> = {
      ...players,
      [playerId]: {
        ...target,
        lives: nextLives,
        isEliminated: isNowEliminated,
      },
    };

    const p1Dead = updatedPlayers.p1.isEliminated;
    const p2Dead = playerCount === 1 ? true : updatedPlayers.p2.isEliminated;
    const allDead = p1Dead && p2Dead;

    if (allDead) {
      const bestRunScore =
        playerCount === 2
          ? Math.max(updatedPlayers.p1.score, updatedPlayers.p2.score)
          : updatedPlayers.p1.score;

      set({
        players: updatedPlayers,
        status: GameStatus.GAME_OVER,
        speed: 0,
        highScore: Math.max(highScore, bestRunScore),
        highestLevel: Math.max(highestLevel, level),
      });
      syncSaveFromState(get());
    } else {
      set({ players: updatedPlayers });
    }
  },

  collectGem: (playerId, value) => {
    const { players, coins, highScore, playerCount } = get();
    const target = players[playerId];
    if (!target || target.isEliminated) return;

    const coinReward = Math.max(5, Math.round(value / 5)); // 50pt gem -> 10 coins, 100pt -> 20 coins
    const nextScore = target.score + value;

    const updatedPlayers: Record<PlayerId, PlayerState> = {
      ...players,
      [playerId]: {
        ...target,
        score: nextScore,
        coinsEarned: target.coinsEarned + coinReward,
        gemsCollected: target.gemsCollected + 1,
      },
    };

    const bestRunScore =
      playerCount === 2
        ? Math.max(updatedPlayers.p1.score, updatedPlayers.p2.score)
        : updatedPlayers.p1.score;

    set({
      players: updatedPlayers,
      coins: coins + coinReward,
      highScore: Math.max(highScore, bestRunScore),
    });
    syncSaveFromState(get());
  },

  setDistance: (dist) => set({ distance: dist }),

  collectLetter: (playerId, index) => {
    const { collectedLetters, level, speed, players, coins, highScore, highestLevel, playerCount } = get();
    const levelCfg = getLevelConfig(level);
    const targetPlayer = players[playerId];
    if (!targetPlayer || targetPlayer.isEliminated) return;

    if (!collectedLetters.includes(index)) {
      const newLetters = [...collectedLetters, index];
      const letterPoints = 200;
      const letterCoins = 25;

      // Smooth speed ramp per letter
      const speedIncrease = RUN_SPEED_BASE * 0.04;
      const nextSpeed = speed + speedIncrease;

      const updatedPlayers: Record<PlayerId, PlayerState> = {
        ...players,
        [playerId]: {
          ...targetPlayer,
          score: targetPlayer.score + letterPoints,
          coinsEarned: targetPlayer.coinsEarned + letterCoins,
          lettersCollected: targetPlayer.lettersCollected + 1,
        },
      };

      const bestRunScore =
        playerCount === 2
          ? Math.max(updatedPlayers.p1.score, updatedPlayers.p2.score)
          : updatedPlayers.p1.score;

      set({
        collectedLetters: newLetters,
        speed: nextSpeed,
        players: updatedPlayers,
        coins: coins + letterCoins,
        highScore: Math.max(highScore, bestRunScore),
      });
      syncSaveFromState(get());

      // Check if full word collected for current level
      if (newLetters.length >= levelCfg.word.length) {
        if (level < MAX_LEVEL) {
          get().advanceLevel();
        } else {
          // Final Victory! Award completion bonus
          const stateAfter = get();
          const finalPlayers = { ...stateAfter.players };
          let victoryCoins = 0;

          (['p1', 'p2'] as PlayerId[]).forEach((pid) => {
            if (pid === 'p2' && stateAfter.playerCount === 1) return;
            if (!finalPlayers[pid].isEliminated) {
              finalPlayers[pid] = {
                ...finalPlayers[pid],
                score: finalPlayers[pid].score + 5000,
                coinsEarned: finalPlayers[pid].coinsEarned + 500,
              };
              victoryCoins += 500;
            }
          });

          const topScore =
            stateAfter.playerCount === 2
              ? Math.max(finalPlayers.p1.score, finalPlayers.p2.score)
              : finalPlayers.p1.score;

          set({
            status: GameStatus.VICTORY,
            speed: 0,
            players: finalPlayers,
            coins: stateAfter.coins + victoryCoins,
            highScore: Math.max(stateAfter.highScore, topScore),
            highestLevel: MAX_LEVEL,
          });
          syncSaveFromState(get());
        }
      }
    }
  },

  advanceLevel: () => {
    const { level, speed, playerCount, players, coins, highestLevel, highScore } = get();
    const nextLevel = Math.min(level + 1, MAX_LEVEL);
    const nextCfg = getLevelConfig(nextLevel);

    const nextLaneCount = playerCount === 2 ? nextCfg.lanes2P : nextCfg.lanes1P;
    const minLevelSpeed = RUN_SPEED_BASE * nextCfg.speedMultiplier;
    const newSpeed = Math.max(speed + RUN_SPEED_BASE * 0.12, minLevelSpeed);

    let bonusCoinsTotal = 0;
    const updatedPlayers = { ...players };

    (['p1', 'p2'] as PlayerId[]).forEach((pid) => {
      if (pid === 'p2' && playerCount === 1) return;
      const p = updatedPlayers[pid];
      if (!p.isEliminated) {
        updatedPlayers[pid] = {
          ...p,
          score: p.score + 500,
          coinsEarned: p.coinsEarned + 100,
        };
        bonusCoinsTotal += 100;
      } else {
        // In 2P mode, revive fallen partner with 1 heart on level advance so both continue
        updatedPlayers[pid] = {
          ...p,
          lives: 1,
          isEliminated: false,
        };
      }
    });

    const bestRunScore =
      playerCount === 2
        ? Math.max(updatedPlayers.p1.score, updatedPlayers.p2.score)
        : updatedPlayers.p1.score;

    set({
      level: nextLevel,
      laneCount: nextLaneCount,
      status: GameStatus.PLAYING,
      speed: newSpeed,
      collectedLetters: [],
      players: updatedPlayers,
      coins: coins + bonusCoinsTotal,
      highestLevel: Math.max(highestLevel, nextLevel),
      highScore: Math.max(highScore, bestRunScore),
    });
    syncSaveFromState(get());
  },

  openShop: () => set({ status: GameStatus.SHOP }),

  closeShop: () => set({ status: GameStatus.PLAYING }),

  buyItem: (playerId, type, cost) => {
    const { players } = get();
    const target = players[playerId];
    if (!target || target.score < cost) return false;

    let updated = { ...target, score: target.score - cost };

    switch (type) {
      case 'DOUBLE_JUMP':
        if (updated.hasDoubleJump) return false;
        updated.hasDoubleJump = true;
        break;
      case 'MAX_LIFE':
        updated.maxLives = updated.maxLives + 1;
        updated.lives = updated.lives + 1;
        updated.isEliminated = false;
        break;
      case 'HEAL':
        if (updated.lives >= updated.maxLives) return false;
        updated.lives = Math.min(updated.lives + 1, updated.maxLives);
        updated.isEliminated = false;
        break;
      case 'IMMORTAL':
        if (updated.hasImmortality) return false;
        updated.hasImmortality = true;
        break;
      case 'REVIVE':
        if (!updated.isEliminated) return false;
        updated.isEliminated = false;
        updated.lives = 2;
        break;
    }

    set({
      players: {
        ...players,
        [playerId]: updated,
      },
    });
    return true;
  },

  activateImmortality: (playerId) => {
    const { players } = get();
    const target = players[playerId];
    if (!target || target.isEliminated || !target.hasImmortality || target.isImmortalityActive) return;

    set({
      players: {
        ...players,
        [playerId]: { ...target, isImmortalityActive: true },
      },
    });

    if (immortalityTimers[playerId]) {
      clearTimeout(immortalityTimers[playerId]!);
    }

    immortalityTimers[playerId] = setTimeout(() => {
      const current = get().players[playerId];
      if (!current) return;
      set({
        players: {
          ...get().players,
          [playerId]: { ...current, isImmortalityActive: false },
        },
      });
      immortalityTimers[playerId] = null;
    }, 5000);
  },

  openAvatarShop: () => {
    const currentStatus = get().status;
    set({
      previousMenuStatus:
        currentStatus === GameStatus.GAME_OVER || currentStatus === GameStatus.VICTORY
          ? currentStatus
          : GameStatus.MENU,
      status: GameStatus.AVATAR_SHOP,
    });
  },

  closeAvatarShop: () => {
    set({ status: get().previousMenuStatus });
  },

  unlockAvatar: (avatarId, equipFor = 'p1') => {
    const avatar = AVATAR_CATALOG.find((a) => a.id === avatarId);
    if (!avatar) return false;

    const { coins, unlockedAvatars, equippedAvatarP1, equippedAvatarP2 } = get();
    if (unlockedAvatars.includes(avatarId)) {
      get().equipAvatar(equipFor, avatarId);
      return true;
    }

    if (coins < avatar.cost) return false;

    const nextUnlocked = [...unlockedAvatars, avatarId];
    set({
      coins: coins - avatar.cost,
      unlockedAvatars: nextUnlocked,
      equippedAvatarP1: equipFor === 'p1' ? avatarId : equippedAvatarP1,
      equippedAvatarP2: equipFor === 'p2' ? avatarId : equippedAvatarP2,
    });
    syncSaveFromState(get());
    return true;
  },

  equipAvatar: (playerId, avatarId) => {
    const { unlockedAvatars } = get();
    if (!unlockedAvatars.includes(avatarId)) return;

    if (playerId === 'p1') {
      set({ equippedAvatarP1: avatarId });
    } else {
      set({ equippedAvatarP2: avatarId });
    }
    syncSaveFromState(get());
  },

  setStatus: (status) => set({ status }),
}));
