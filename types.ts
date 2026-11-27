/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export type PlayerId = 'p1' | 'p2';
export type PlayerCount = 1 | 2;
export type GameMode = 'runner' | 'racing';

export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  SHOP = 'SHOP',
  AVATAR_SHOP = 'AVATAR_SHOP',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum ObjectType {
  OBSTACLE = 'OBSTACLE',
  GEM = 'GEM',
  LETTER = 'LETTER',
  SHOP_PORTAL = 'SHOP_PORTAL',
  ALIEN = 'ALIEN',
  MISSILE = 'MISSILE',
  RAMP = 'RAMP'
}

export interface GameObject {
  id: string;
  type: ObjectType;
  position: [number, number, number]; // x, y, z
  active: boolean;
  value?: string; // For letters
  color?: string;
  targetIndex?: number; // Index in the current level target word
  points?: number; // Score value for gems
  hasFired?: boolean; // For Aliens
}

export const LANE_WIDTH = 2.2;
export const JUMP_HEIGHT = 2.5;
export const JUMP_DURATION = 0.6; // seconds
export const RUN_SPEED_BASE = 22.5;
export const SPAWN_DISTANCE = 120;
export const REMOVE_DISTANCE = 20; // Behind player

export const SAVE_STORAGE_KEY = 'neon_gemini_runner_save_v1';

// Vibrant Neon Palette for multi-length words (up to 12+ letters)
export const LETTER_PALETTE = [
  '#2979ff', // Electric Blue
  '#ff1744', // Neon Red
  '#ffea00', // Cyber Yellow
  '#00e676', // Matrix Green
  '#d500f9', // Synth Purple
  '#00e5ff', // Cyan
  '#ff9100', // Solar Orange
  '#ff4081', // Hot Pink
  '#64ffda', // Mint Teal
  '#ffd740', // Amber Gold
  '#7c4dff', // Deep Violet
  '#1de9b6', // Turquoise
];

export interface LevelConfig {
  level: number;
  word: string;
  subtitle: string;
  speedMultiplier: number;
  lanes1P: number;
  lanes2P: number;
  letterInterval: number;
  obstacleChance: number;
  alienChance: number;
  multiSpikeChance: number;
  tripleSpikeChance: number;
}

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: 1,
    word: 'COSMOS',
    subtitle: 'Órbita Inicial',
    speedMultiplier: 1.0,
    lanes1P: 3,
    lanes2P: 5,
    letterInterval: 130,
    obstacleChance: 0.70,
    alienChance: 0.0,
    multiSpikeChance: 0.28,
    tripleSpikeChance: 0.0,
  },
  {
    level: 2,
    word: 'GALAXIA',
    subtitle: 'Sector Espiral',
    speedMultiplier: 1.18,
    lanes1P: 5,
    lanes2P: 5,
    letterInterval: 155,
    obstacleChance: 0.75,
    alienChance: 0.16,
    multiSpikeChance: 0.38,
    tripleSpikeChance: 0.12,
  },
  {
    level: 3,
    word: 'NEBULOSA',
    subtitle: 'Nube Ionizada',
    speedMultiplier: 1.36,
    lanes1P: 5,
    lanes2P: 7,
    letterInterval: 180,
    obstacleChance: 0.79,
    alienChance: 0.24,
    multiSpikeChance: 0.48,
    tripleSpikeChance: 0.20,
  },
  {
    level: 4,
    word: 'ASTEROIDE',
    subtitle: 'Cinturón Crítico',
    speedMultiplier: 1.54,
    lanes1P: 7,
    lanes2P: 7,
    letterInterval: 205,
    obstacleChance: 0.82,
    alienChance: 0.30,
    multiSpikeChance: 0.55,
    tripleSpikeChance: 0.28,
  },
  {
    level: 5,
    word: 'SUPERNOVA',
    subtitle: 'Horizonte Estelar',
    speedMultiplier: 1.72,
    lanes1P: 7,
    lanes2P: 9,
    letterInterval: 230,
    obstacleChance: 0.85,
    alienChance: 0.36,
    multiSpikeChance: 0.62,
    tripleSpikeChance: 0.35,
  },
  {
    level: 6,
    word: 'SINGULARIDAD',
    subtitle: 'Núcleo Cuántico',
    speedMultiplier: 1.90,
    lanes1P: 9,
    lanes2P: 9,
    letterInterval: 255,
    obstacleChance: 0.88,
    alienChance: 0.42,
    multiSpikeChance: 0.68,
    tripleSpikeChance: 0.42,
  },
];

export const MAX_LEVEL = LEVEL_CONFIGS.length;

export function getLevelConfig(level: number): LevelConfig {
  const clamped = Math.max(1, Math.min(level, LEVEL_CONFIGS.length));
  return LEVEL_CONFIGS[clamped - 1];
}

export type AvatarStyleId =
  | 'cyber_runner'
  | 'crimson_samurai'
  | 'volt_phantom'
  | 'solar_titan'
  | 'void_mage'
  | 'quantum_dragon';

export interface AvatarDefinition {
  id: AvatarStyleId;
  name: string;
  carName: string;
  styleTag: string;
  description: string;
  cost: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
  metalness: number;
  roughness: number;
}

export const AVATAR_CATALOG: AvatarDefinition[] = [
  {
    id: 'cyber_runner',
    name: 'Centinela Cian',
    carName: 'Interceptor Cian',
    styleTag: 'Unidad Táctica',
    description: 'Armadura ligera con propulsores gemelos y bólido monoplaza aerodinámico.',
    cost: 0,
    primaryColor: '#00aaff',
    secondaryColor: '#101828',
    accentColor: '#38bdf8',
    glowColor: '#00ffff',
    metalness: 0.8,
    roughness: 0.28,
  },
  {
    id: 'crimson_samurai',
    name: 'Ronin Carmesí',
    carName: 'Katana GT',
    styleTag: 'Filo Cibernético',
    description: 'Hombreras laminadas y cupé de derrape con alerón doble y filo dorsal.',
    cost: 150,
    primaryColor: '#dc2626',
    secondaryColor: '#18181b',
    accentColor: '#f59e0b',
    glowColor: '#ff2a55',
    metalness: 0.88,
    roughness: 0.22,
  },
  {
    id: 'volt_phantom',
    name: 'Espectro Voltio',
    carName: 'Espectro Mach-V',
    styleTag: 'Sigilo Supersónico',
    description: 'Chasis angular de carbono con aletas delta y cuña furtiva de alto voltaje.',
    cost: 300,
    primaryColor: '#1e293b',
    secondaryColor: '#090d16',
    accentColor: '#a3e635',
    glowColor: '#84cc16',
    metalness: 0.65,
    roughness: 0.45,
  },
  {
    id: 'solar_titan',
    name: 'Titán Solar',
    carName: 'Coloso V12',
    styleTag: 'Blindaje Pesado',
    description: 'Reactor pectoral de fusión y muscle-car blindado con turbinas cuádruples.',
    cost: 500,
    primaryColor: '#f59e0b',
    secondaryColor: '#292524',
    accentColor: '#fb7185',
    glowColor: '#fde047',
    metalness: 0.92,
    roughness: 0.18,
  },
  {
    id: 'void_mage',
    name: 'Oráculo del Vacío',
    carName: 'Éter Mag-Lev',
    styleTag: 'Arcano Gravitacional',
    description: 'Manto geométrico levitante y deslizador antigravedad con cristales orbitales.',
    cost: 800,
    primaryColor: '#7c3aed',
    secondaryColor: '#0f0720',
    accentColor: '#e879f9',
    glowColor: '#c084fc',
    metalness: 0.55,
    roughness: 0.35,
  },
  {
    id: 'quantum_dragon',
    name: 'Fénix Cuántico',
    carName: 'Dragón Apex',
    styleTag: 'Élite Legendaria',
    description: 'Alas delta aerodinámicas e hiperprototipo prismático de propulsión cuántica.',
    cost: 1200,
    primaryColor: '#f8fafc',
    secondaryColor: '#312e81',
    accentColor: '#f43f5e',
    glowColor: '#00f5d4',
    metalness: 0.9,
    roughness: 0.15,
  },
];

export function getAvatarById(id: AvatarStyleId): AvatarDefinition {
  return AVATAR_CATALOG.find((a) => a.id === id) || AVATAR_CATALOG[0];
}

export interface PlayerState {
  id: PlayerId;
  score: number;
  coinsEarned: number;
  lives: number;
  maxLives: number;
  gemsCollected: number;
  lettersCollected: number;
  hasDoubleJump: boolean;
  hasImmortality: boolean;
  isImmortalityActive: boolean;
  turboCharge: number; // 0 - 100 for Racing Mode
  isTurboActive: boolean;
  isEliminated: boolean;
}

export interface ShopItem {
  id: 'DOUBLE_JUMP' | 'MAX_LIFE' | 'HEAL' | 'IMMORTAL' | 'REVIVE';
  name: string;
  description: string;
  cost: number;
  icon: any;
  oneTime?: boolean;
}
