/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect } from 'react';
import {
  Heart,
  Zap,
  Trophy,
  MapPin,
  Diamond,
  Rocket,
  ArrowUpCircle,
  Shield,
  Activity,
  PlusCircle,
  Play,
  Users,
  User,
  Coins,
  Sparkles,
  Home,
  Car,
  Footprints,
  Flame,
} from 'lucide-react';
import { useStore } from '../../store';
import {
  GameStatus,
  LETTER_PALETTE,
  MAX_LEVEL,
  PlayerId,
  PlayerState,
  RUN_SPEED_BASE,
  ShopItem,
  getAvatarById,
  getLevelConfig,
} from '../../types';
import { audio } from '../System/Audio';
import { AvatarShopScreen } from './AvatarShopScreen';
import { AvatarPreviewCanvas } from '../World/AvatarMesh';

const ShopScreen: React.FC = () => {
  const playerCount = useStore((s) => s.playerCount);
  const gameMode = useStore((s) => s.gameMode);
  const players = useStore((s) => s.players);
  const buyItem = useStore((s) => s.buyItem);
  const closeShop = useStore((s) => s.closeShop);
  const level = useStore((s) => s.level);

  const [activeBuyer, setActiveBuyer] = useState<PlayerId>('p1');
  const [items, setItems] = useState<ShopItem[]>([]);

  const buyerState = players[activeBuyer];

  useEffect(() => {
    const baseItems: ShopItem[] = [
      {
        id: 'DOUBLE_JUMP',
        name: gameMode === 'racing' ? 'DOBLE IMPULSO' : 'DOBLE SALTO',
        description:
          gameMode === 'racing'
            ? 'Propulsor hidráulico para realizar un segundo salto en el aire.'
            : 'Salta una segunda vez en el aire para superar obstáculos altos.',
        cost: 800,
        icon: ArrowUpCircle,
        oneTime: true,
      },
      {
        id: 'MAX_LIFE',
        name: 'VIDA MÁXIMA +1',
        description: 'Añade permanentemente un corazón extra y te cura +1 vida.',
        cost: 1200,
        icon: Activity,
      },
      {
        id: 'HEAL',
        name: 'KIT DE REPARACIÓN',
        description: 'Restaura 1 punto de vida al instante.',
        cost: 700,
        icon: PlusCircle,
      },
      {
        id: 'IMMORTAL',
        name: gameMode === 'racing' ? 'BLINDAJE TURBO' : 'INMORTALIDAD',
        description:
          gameMode === 'racing'
            ? 'Extiende la duración del Turbo a 5s con escudo completo.'
            : 'Desbloquea escudo de invencibilidad de 5s.',
        cost: 2200,
        icon: Shield,
        oneTime: true,
      },
    ];

    const pool = baseItems.filter((item) => {
      if (item.id === 'DOUBLE_JUMP' && buyerState.hasDoubleJump) return false;
      if (item.id === 'IMMORTAL' && buyerState.hasImmortality) return false;
      return true;
    });
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    setItems(shuffled.slice(0, 3));
  }, [activeBuyer, buyerState.hasDoubleJump, buyerState.hasImmortality, gameMode]);

  const levelCfg = getLevelConfig(level);

  return (
    <div className="absolute inset-0 bg-[#050112]/95 z-[100] text-white pointer-events-auto overflow-y-auto">
      <div className="flex flex-col items-center justify-center min-h-full py-8 px-4 max-w-4xl mx-auto">
        <div className="text-xs font-mono text-cyan-300 tracking-widest mb-1">
          NIVEL {level} / {MAX_LEVEL} · {levelCfg.word}
        </div>
        <h2 className="text-3xl md:text-4xl font-black text-cyan-400 mb-4 font-cyber tracking-wider text-center">
          CYBER SHOP
        </h2>

        {playerCount === 2 && (
          <div className="flex items-center gap-2 p-1 bg-white/5 border border-white/15 rounded-xl mb-5">
            <button
              onClick={() => setActiveBuyer('p1')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                activeBuyer === 'p1' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              P1 · {players.p1.score.toLocaleString()} pts
            </button>
            <button
              onClick={() => setActiveBuyer('p2')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                activeBuyer === 'p2' ? 'bg-pink-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              P2 · {players.p2.score.toLocaleString()} pts
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 text-amber-300 mb-6">
          <span className="text-sm md:text-base text-slate-300">
            CRÉDITOS DE {activeBuyer.toUpperCase()}:
          </span>
          <span className="text-2xl font-black font-mono tabular-nums">
            {buyerState.score.toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 w-full mb-8">
          {items.map((item) => {
            const Icon = item.icon;
            const isHealFull = item.id === 'HEAL' && buyerState.lives >= buyerState.maxLives;
            const canAfford = buyerState.score >= item.cost && !isHealFull;

            return (
              <div
                key={item.id}
                className="bg-white/[0.04] border border-white/15 p-5 rounded-xl flex flex-col items-center text-center hover:border-cyan-400/60 transition-colors"
              >
                <div className="bg-white/10 p-3.5 rounded-full mb-3">
                  <Icon className="w-7 h-7 text-cyan-400" />
                </div>
                <h3 className="text-lg font-bold mb-2">{item.name}</h3>
                <p className="text-slate-400 text-xs md:text-sm mb-5 min-h-[40px] flex items-center justify-center">
                  {item.description}
                </p>
                <button
                  onClick={() => {
                    audio.init();
                    if (buyItem(activeBuyer, item.id, item.cost)) {
                      audio.playGemCollect();
                    }
                  }}
                  disabled={!canAfford}
                  className={`px-5 py-2.5 rounded-lg font-bold w-full text-sm transition-all whitespace-nowrap ${
                    canAfford
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      : 'bg-white/10 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isHealFull ? 'VIDA COMPLETA' : `${item.cost.toLocaleString()} PTS`}
                </button>
              </div>
            );
          })}
        </div>

        <button
          onClick={closeShop}
          className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-lg rounded-xl hover:brightness-110 transition-all whitespace-nowrap"
        >
          CONTINUAR CARRERA <Play className="w-5 h-5 fill-white" />
        </button>
      </div>
    </div>
  );
};

interface PlayerScoreboardProps {
  player: PlayerState;
  label: string;
  accent: 'cyan' | 'pink';
  align: 'left' | 'right';
  isRacing: boolean;
}

const PlayerScoreboard: React.FC<PlayerScoreboardProps> = ({
  player,
  label,
  accent,
  align,
  isRacing,
}) => {
  const isRight = align === 'right';
  const accentText = accent === 'cyan' ? 'text-cyan-400' : 'text-pink-400';
  const borderCol = accent === 'cyan' ? 'border-cyan-500/35' : 'border-pink-500/35';
  const turboReady = player.turboCharge >= 30;

  return (
    <div
      className={`bg-[#070217]/88 border ${borderCol} rounded-xl px-3.5 py-2.5 flex flex-col gap-1.5 min-w-[152px] md:min-w-[198px] ${
        isRight ? 'items-end text-right' : 'items-start text-left'
      }`}
    >
      <div
        className={`flex items-center gap-2 w-full ${
          isRight ? 'flex-row-reverse' : 'flex-row'
        } justify-between`}
      >
        <span className={`text-xs font-black font-cyber tracking-wider ${accentText}`}>{label}</span>
        {player.isEliminated ? (
          <span className="text-[11px] font-bold text-red-400 tracking-wide">ELIMINADO</span>
        ) : (
          <div className="flex items-center gap-1">
            {player.hasDoubleJump && <ArrowUpCircle className="w-3.5 h-3.5 text-cyan-300" />}
            {player.hasImmortality && (
              <Shield
                className={`w-3.5 h-3.5 ${
                  player.isImmortalityActive ? 'text-amber-300 fill-amber-300' : 'text-amber-400'
                }`}
              />
            )}
          </div>
        )}
      </div>

      <div className={`text-2xl md:text-3xl font-black font-cyber tabular-nums leading-none ${accentText}`}>
        {player.score.toLocaleString()}
      </div>

      <div className={`flex items-center gap-3 ${isRight ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="flex items-center gap-1">
          {[...Array(player.maxLives)].map((_, i) => (
            <Heart
              key={i}
              className={`w-4 h-4 md:w-5 md:h-5 ${
                i < player.lives ? 'text-pink-500 fill-pink-500' : 'text-slate-700 fill-slate-800'
              }`}
            />
          ))}
        </div>
        <span className="text-xs font-mono tabular-nums text-amber-300 flex items-center gap-1">
          <Coins className="w-3 h-3" />+{player.coinsEarned}
        </span>
      </div>

      {/* Racing Mode Turbo Gauge */}
      {isRacing && !player.isEliminated && (
        <div className="w-full pt-1">
          <div
            className={`flex items-center justify-between text-[10px] font-mono mb-0.5 ${
              isRight ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <span
              className={`flex items-center gap-1 font-bold ${
                player.isTurboActive
                  ? 'text-cyan-300'
                  : turboReady
                  ? 'text-amber-300'
                  : 'text-slate-400'
              }`}
            >
              <Flame className="w-3 h-3" />
              {player.isTurboActive ? 'TURBO ACTIVO' : turboReady ? 'TURBO LISTO' : 'TURBO'}
            </span>
            <span className="tabular-nums text-slate-300">{player.turboCharge}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              style={{ width: `${player.isTurboActive ? 100 : player.turboCharge}%` }}
              className={`h-full transition-all duration-150 ${
                player.isTurboActive
                  ? 'bg-cyan-400'
                  : turboReady
                  ? 'bg-amber-400'
                  : 'bg-slate-400'
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export const HUD: React.FC = () => {
  const status = useStore((s) => s.status);
  const gameMode = useStore((s) => s.gameMode);
  const setGameMode = useStore((s) => s.setGameMode);
  const playerCount = useStore((s) => s.playerCount);
  const setPlayerCount = useStore((s) => s.setPlayerCount);
  const players = useStore((s) => s.players);
  const collectedLetters = useStore((s) => s.collectedLetters);
  const level = useStore((s) => s.level);
  const distance = useStore((s) => s.distance);
  const speed = useStore((s) => s.speed);
  const coins = useStore((s) => s.coins);
  const highestLevel = useStore((s) => s.highestLevel);
  const highScore = useStore((s) => s.highScore);
  const equippedAvatarP1 = useStore((s) => s.equippedAvatarP1);
  const equippedAvatarP2 = useStore((s) => s.equippedAvatarP2);

  const startGame = useStore((s) => s.startGame);
  const restartGame = useStore((s) => s.restartGame);
  const returnToMenu = useStore((s) => s.returnToMenu);
  const openAvatarShop = useStore((s) => s.openAvatarShop);

  const levelCfg = getLevelConfig(level);
  const wordChars = levelCfg.word.split('');

  if (status === GameStatus.AVATAR_SHOP) {
    return <AvatarShopScreen />;
  }

  if (status === GameStatus.SHOP) {
    return <ShopScreen />;
  }

  // --- INITIAL MENU (With Integrated 3D Preview + Mode & Player Selectors) ---
  if (status === GameStatus.MENU) {
    const p1Avatar = getAvatarById(equippedAvatarP1);
    const p2Avatar = getAvatarById(equippedAvatarP2);

    return (
      <div className="absolute inset-0 flex items-center justify-center z-[100] bg-[#04000f]/75 p-3 md:p-6 pointer-events-auto overflow-y-auto">
        <div className="w-full max-w-5xl rounded-2xl overflow-hidden bg-[#0a041f]/95 border border-white/15 shadow-[0_0_50px_rgba(0,229,255,0.18)]">
          {/* Top Brand Bar */}
          <div className="px-5 md:px-7 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-indigo-950/70 via-[#0a041f] to-purple-950/60">
            <div>
              <div className="text-[11px] font-mono text-cyan-300 tracking-widest">
                6 NIVELES PROGRESIVOS · PISTA EN VIVO
              </div>
              <h1 className="text-2xl md:text-3xl font-black font-cyber text-white tracking-wide">
                GEMINI RUNNER 2
              </h1>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span>
                Mejor nivel: <strong className="text-white tabular-nums">{highestLevel}/{MAX_LEVEL}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>
                Récord: <strong className="text-cyan-300 tabular-nums">{highScore.toLocaleString()} pts</strong>
              </span>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-400/30">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-black font-mono tabular-nums text-amber-300">
                  {coins.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Two-Column Menu Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 md:p-6 items-stretch">
            {/* Left Column: Mode + Players + Controls + CTAs */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              {/* Game Mode Selector: Runner vs Carreras */}
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">MODO DE JUEGO</div>
                <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                  <button
                    onClick={() => setGameMode('runner')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                      gameMode === 'runner'
                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Footprints className="w-4 h-4" />
                    Modo Runner
                  </button>
                  <button
                    onClick={() => setGameMode('racing')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                      gameMode === 'racing'
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Car className="w-4 h-4" />
                    Modo Carreras (Autos)
                  </button>
                </div>
              </div>

              {/* Player Count Selector: 1P vs 2P */}
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2">JUGADORES</div>
                <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                  <button
                    onClick={() => setPlayerCount(1)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                      playerCount === 1
                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    1 Jugador
                  </button>
                  <button
                    onClick={() => setPlayerCount(2)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                      playerCount === 2
                        ? 'bg-pink-500 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    2 Jugadores
                  </button>
                </div>
              </div>

              {/* Controls Legend */}
              <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3.5 text-xs text-slate-300 space-y-2">
                {playerCount === 1 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-cyan-300">
                      Controles P1 ({gameMode === 'racing' ? p1Avatar.carName : p1Avatar.name})
                    </span>
                    <span className="font-mono text-slate-200">
                      {gameMode === 'racing'
                        ? '←/→ o A/D derrapar · ↑/W saltar · Espacio turbo'
                        : '←/→ o A/D mover · ↑/W saltar · Espacio escudo'}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-cyan-300">
                        P1 ({gameMode === 'racing' ? p1Avatar.carName : p1Avatar.name})
                      </span>
                      <span className="font-mono text-slate-200">
                        {gameMode === 'racing'
                          ? 'A/D derrapar · W saltar · S/E turbo'
                          : 'A/D mover · W saltar · S/E escudo'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                      <span className="font-bold text-pink-400">
                        P2 ({gameMode === 'racing' ? p2Avatar.carName : p2Avatar.name})
                      </span>
                      <span className="font-mono text-slate-200">
                        {gameMode === 'racing'
                          ? '←/→ derrapar · ↑ saltar · ↓/Enter turbo'
                          : '←/→ mover · ↑ saltar · ↓/Enter escudo'}
                      </span>
                    </div>
                  </>
                )}
                {gameMode === 'racing' && (
                  <div className="pt-1.5 border-t border-white/10 text-[11px] text-amber-300/90">
                    Circuito Turbo: usa rampas para saltar obstáculos, derrapa en cada carril y activa Turbo al 30%+.
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  onClick={() => {
                    audio.init();
                    startGame();
                  }}
                  className="flex-1 py-3.5 px-6 bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-black text-base rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_0_24px_rgba(6,182,212,0.3)]"
                >
                  <Play className="w-5 h-5 fill-white" />
                  {gameMode === 'racing' ? 'INICIAR CARRERA DE AUTOS' : 'INICIAR CARRERA'}
                </button>

                <button
                  onClick={() => {
                    audio.init();
                    openAvatarShop();
                  }}
                  className="py-3.5 px-5 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  TIENDA DE AVATARES
                </button>
              </div>
            </div>

            {/* Right Column: Always-Visible 3D Preview of P1 (& P2) */}
            <div className="lg:col-span-5 bg-white/[0.03] border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white">
                  Vista previa 3D · {gameMode === 'racing' ? 'Vehículos' : 'Avatares'}
                </span>
                <button
                  onClick={() => {
                    audio.init();
                    openAvatarShop();
                  }}
                  className="text-cyan-300 hover:text-cyan-200 font-semibold transition-colors whitespace-nowrap"
                >
                  Cambiar estilos →
                </button>
              </div>

              <AvatarPreviewCanvas
                avatarId={equippedAvatarP1}
                avatarIdP2={equippedAvatarP2}
                showBothPlayers={playerCount === 2}
                mode={gameMode}
                className="w-full h-52 md:h-60 lg:h-64"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 pt-1">
                <span>
                  <strong className="text-cyan-300">P1:</strong>{' '}
                  {gameMode === 'racing' ? p1Avatar.carName : p1Avatar.name}
                </span>
                {playerCount === 2 && (
                  <span>
                    <strong className="text-pink-400">P2:</strong>{' '}
                    {gameMode === 'racing' ? p2Avatar.carName : p2Avatar.name}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- GAME OVER / VICTORY ---
  if (status === GameStatus.GAME_OVER || status === GameStatus.VICTORY) {
    const isVictory = status === GameStatus.VICTORY;
    const winnerText =
      playerCount === 2
        ? players.p1.score > players.p2.score
          ? 'GANADOR: JUGADOR 1'
          : players.p2.score > players.p1.score
          ? 'GANADOR: JUGADOR 2'
          : 'EMPATE PERFECTO'
        : null;

    return (
      <div className="absolute inset-0 bg-[#050112]/95 z-[100] text-white pointer-events-auto overflow-y-auto">
        <div className="flex flex-col items-center justify-center min-h-full py-8 px-4 max-w-2xl mx-auto">
          {isVictory && <Rocket className="w-16 h-16 text-amber-300 mb-3" />}
          <h1
            className={`text-4xl md:text-6xl font-black font-cyber text-center mb-2 ${
              isVictory
                ? 'text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-pink-500'
                : 'text-white drop-shadow-[0_0_12px_rgba(255,0,60,0.7)]'
            }`}
          >
            {isVictory ? 'MISIÓN COMPLETADA' : 'GAME OVER'}
          </h1>

          <p className="text-cyan-300 text-sm font-mono mb-6 text-center">
            {isVictory
              ? `Has superado los ${MAX_LEVEL} niveles hasta SINGULARIDAD`
              : `Nivel ${level} de ${MAX_LEVEL} · Palabra: ${levelCfg.word} · ${
                  gameMode === 'racing' ? 'Modo Carreras' : 'Modo Runner'
                }`}
          </p>

          {winnerText && (
            <div className="mb-5 px-5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 font-cyber font-black text-lg tracking-wider">
              {winnerText}
            </div>
          )}

          {playerCount === 1 ? (
            <div className="grid grid-cols-2 gap-3 w-full max-w-md mb-6">
              <div className="col-span-2 bg-white/[0.04] p-4 rounded-xl border border-white/15 flex items-center justify-between">
                <span className="text-sm text-slate-300">PUNTUACIÓN FINAL</span>
                <span className="text-2xl md:text-3xl font-black font-cyber tabular-nums text-amber-300">
                  {players.p1.score.toLocaleString()}
                </span>
              </div>
              <div className="bg-white/[0.04] p-3.5 rounded-xl border border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-400" /> NIVEL
                </span>
                <span className="font-mono font-bold tabular-nums">
                  {level}/{MAX_LEVEL}
                </span>
              </div>
              <div className="bg-white/[0.04] p-3.5 rounded-xl border border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Diamond className="w-4 h-4 text-cyan-400" /> GEMAS
                </span>
                <span className="font-mono font-bold tabular-nums">{players.p1.gemsCollected}</span>
              </div>
              <div className="bg-white/[0.04] p-3.5 rounded-xl border border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-300" /> MONEDAS
                </span>
                <span className="font-mono font-bold tabular-nums text-amber-300">
                  +{players.p1.coinsEarned}
                </span>
              </div>
              <div className="bg-white/[0.04] p-3.5 rounded-xl border border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-purple-400" /> DISTANCIA
                </span>
                <span className="font-mono font-bold tabular-nums">{Math.floor(distance)} LY</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-6">
              {(['p1', 'p2'] as PlayerId[]).map((pid) => {
                const p = players[pid];
                const isP1 = pid === 'p1';
                const av = getAvatarById(isP1 ? equippedAvatarP1 : equippedAvatarP2);
                return (
                  <div
                    key={pid}
                    className={`p-4 rounded-xl border bg-white/[0.04] ${
                      isP1 ? 'border-cyan-500/40' : 'border-pink-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`font-cyber font-black text-sm ${
                          isP1 ? 'text-cyan-400' : 'text-pink-400'
                        }`}
                      >
                        JUGADOR {isP1 ? '1 (P1)' : '2 (P2)'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        {gameMode === 'racing' ? av.carName : av.name}
                      </span>
                    </div>
                    <div className="text-3xl font-black font-cyber tabular-nums text-white mb-3">
                      {p.score.toLocaleString()}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-white/10">
                      <span>Gemas: {p.gemsCollected}</span>
                      <span>Letras: {p.lettersCollected}</span>
                      <span className="text-amber-300 font-mono">+{p.coinsEarned} monedas</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="text-xs font-mono text-amber-300/90 mb-6 flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            Banco guardado en tu perfil: <strong className="tabular-nums">{coins.toLocaleString()}</strong> monedas
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                audio.init();
                restartGame();
              }}
              className="px-7 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-xl hover:brightness-110 transition-all whitespace-nowrap"
            >
              VOLVER A CORRER
            </button>
            <button
              onClick={openAvatarShop}
              className="px-6 py-3 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              TIENDA DE AVATARES
            </button>
            <button
              onClick={returnToMenu}
              className="px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              MENÚ
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- IN-GAME HUD (1P & 2P, Runner & Racing) ---
  const anyImmortalP1 = players.p1.isImmortalityActive;
  const anyImmortalP2 = playerCount === 2 && players.p2.isImmortalityActive;
  const anyTurbo =
    gameMode === 'racing' &&
    (players.p1.isTurboActive || (playerCount === 2 && players.p2.isTurboActive));
  const displayedSpeed = speed * (anyTurbo ? 1.42 : 1.0);
  const compactTiles = wordChars.length >= 9;

  return (
    <div
      className={`absolute inset-0 pointer-events-none flex flex-col justify-between p-3 md:p-6 z-50 transition-shadow duration-300 ${
        anyTurbo ? 'shadow-[inset_0_0_80px_rgba(0,229,255,0.28)]' : ''
      }`}
    >
      {/* Top Bar: Independent P1 & P2 Scoreboards + Center Level */}
      <div className="flex justify-between items-start gap-2 w-full">
        <PlayerScoreboard
          player={players.p1}
          label="P1"
          accent="cyan"
          align="left"
          isRacing={gameMode === 'racing'}
        />

        {/* Center Level & Target Word */}
        <div className="flex flex-col items-center gap-2 mx-auto">
          <div className="bg-[#070217]/88 border border-purple-500/40 px-3.5 py-1 rounded-lg text-xs md:text-sm font-mono font-bold text-purple-200 whitespace-nowrap">
            NIVEL {level} / {MAX_LEVEL} · {levelCfg.subtitle}
          </div>

          <div className="flex flex-wrap justify-center gap-1 md:gap-1.5 max-w-[340px] md:max-w-2xl">
            {wordChars.map((char, idx) => {
              const isCollected = collectedLetters.includes(idx);
              const color = LETTER_PALETTE[idx % LETTER_PALETTE.length];

              return (
                <div
                  key={`${level}-${idx}`}
                  style={{
                    borderColor: isCollected ? color : 'rgba(71, 85, 105, 0.9)',
                    color: isCollected ? '#050112' : 'rgba(148, 163, 184, 0.75)',
                    boxShadow: isCollected ? `0 0 14px ${color}` : 'none',
                    backgroundColor: isCollected ? color : 'rgba(7, 2, 23, 0.88)',
                  }}
                  className={`${
                    compactTiles
                      ? 'w-6 h-8 md:w-8 md:h-10 text-xs md:text-base'
                      : 'w-7 h-9 md:w-9 md:h-11 text-sm md:text-lg'
                  } flex items-center justify-center border-2 font-black font-cyber rounded-md transition-all duration-300`}
                >
                  {char}
                </div>
              );
            })}
          </div>

          {(anyImmortalP1 || anyImmortalP2) && (
            <div className="text-amber-300 font-bold text-xs md:text-sm flex items-center gap-1.5 bg-black/75 px-3 py-1 rounded-md border border-amber-400/40">
              <Shield className="w-4 h-4 fill-amber-300" />
              INMORTAL: {anyImmortalP1 && anyImmortalP2 ? 'P1 Y P2' : anyImmortalP1 ? 'P1' : 'P2'}
            </div>
          )}
        </div>

        {playerCount === 2 ? (
          <PlayerScoreboard
            player={players.p2}
            label="P2"
            accent="pink"
            align="right"
            isRacing={gameMode === 'racing'}
          />
        ) : (
          <div className="bg-[#070217]/88 border border-white/15 rounded-xl px-3.5 py-2.5 flex flex-col items-end gap-1 min-w-[120px]">
            <span className="text-[11px] font-mono text-slate-400">BANCO TOTAL</span>
            <span className="text-base md:text-lg font-black font-mono tabular-nums text-amber-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-400" />
              {coins.toLocaleString()}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Status Bar */}
      <div className="w-full flex items-end justify-between gap-4">
        {playerCount === 2 ? (
          <div className="hidden md:flex items-center gap-3 text-[11px] font-mono text-slate-300 bg-[#070217]/85 border border-white/10 px-3 py-1.5 rounded-lg">
            <span className="text-cyan-300 font-bold">
              P1: A/D · W · {gameMode === 'racing' ? 'S/E Turbo' : 'S/E'}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-pink-400 font-bold">
              P2: ←/→ · ↑ · {gameMode === 'racing' ? '↓/Enter Turbo' : '↓/Enter'}
            </span>
          </div>
        ) : gameMode === 'racing' ? (
          <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-amber-200/90 bg-[#070217]/85 border border-amber-400/25 px-3 py-1.5 rounded-lg">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Espacio / Enter para activar Turbo · Usa rampas para saltar</span>
          </div>
        ) : (
          <div />
        )}

        <div
          className={`flex items-center gap-2 bg-[#070217]/85 border px-3 py-1.5 rounded-lg ${
            anyTurbo ? 'text-amber-300 border-amber-400/50' : 'text-cyan-400 border-cyan-500/25'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span className="font-mono text-xs md:text-sm tabular-nums">
            VELOCIDAD {Math.round((displayedSpeed / RUN_SPEED_BASE) * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};
