/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { ArrowLeft, Car, Check, Coins, Footprints, Lock, Sparkles, UserCheck } from 'lucide-react';
import { useStore } from '../../store';
import { AVATAR_CATALOG, AvatarStyleId, GameMode, PlayerId, getAvatarById } from '../../types';
import { AvatarPreviewCanvas } from '../World/AvatarMesh';
import { audio } from '../System/Audio';

export const AvatarShopScreen: React.FC = () => {
  const coins = useStore((s) => s.coins);
  const gameMode = useStore((s) => s.gameMode);
  const unlockedAvatars = useStore((s) => s.unlockedAvatars);
  const equippedAvatarP1 = useStore((s) => s.equippedAvatarP1);
  const equippedAvatarP2 = useStore((s) => s.equippedAvatarP2);
  const unlockAvatar = useStore((s) => s.unlockAvatar);
  const equipAvatar = useStore((s) => s.equipAvatar);
  const closeAvatarShop = useStore((s) => s.closeAvatarShop);

  const [targetPlayer, setTargetPlayer] = useState<PlayerId>('p1');
  const [selectedId, setSelectedId] = useState<AvatarStyleId>(equippedAvatarP1);
  const [previewMode, setPreviewMode] = useState<GameMode>(gameMode);

  const selectedAvatar = getAvatarById(selectedId);
  const isUnlocked = unlockedAvatars.includes(selectedId);
  const currentEquippedForTarget = targetPlayer === 'p1' ? equippedAvatarP1 : equippedAvatarP2;
  const isEquippedForTarget = currentEquippedForTarget === selectedId;
  const canAfford = coins >= selectedAvatar.cost;

  const handleUnlockOrEquip = () => {
    audio.init();
    if (isUnlocked) {
      equipAvatar(targetPlayer, selectedId);
      audio.playGemCollect();
    } else if (canAfford) {
      const ok = unlockAvatar(selectedId, targetPlayer);
      if (ok) audio.playLetterCollect();
    }
  };

  return (
    <div className="absolute inset-0 bg-[#050112]/96 z-[110] text-white pointer-events-auto h-screen overflow-hidden flex flex-col">
      <div className="max-w-6xl w-full mx-auto px-4 py-4 md:py-6 flex flex-col h-full min-h-0">
        {/* Top Header (Always Fixed) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={closeAvatarShop}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver
            </button>
            <div>
              <h1 className="text-xl md:text-2xl font-black font-cyber tracking-wide text-white">
                Tienda de Avatares
              </h1>
              <p className="text-xs text-slate-400 hidden sm:block">
                Cada avatar incluye estilo de Corredor 3D y chasis exclusivo para Carreras
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Slot Target Switcher */}
            <div className="flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-lg">
              <button
                onClick={() => setTargetPlayer('p1')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  targetPlayer === 'p1'
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Equipar P1
              </button>
              <button
                onClick={() => setTargetPlayer('p2')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  targetPlayer === 'p2'
                    ? 'bg-pink-500 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Equipar P2
              </button>
            </div>

            {/* Coins Balance */}
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500/10 border border-amber-400/30">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-amber-200/80 uppercase tracking-wider hidden sm:inline">Monedas</span>
              <span className="text-base md:text-lg font-black font-mono tabular-nums text-amber-300">
                {coins.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Column Viewport-Locked Workspace (Preview Always Visible) */}
        <div className="flex-1 min-h-0 flex flex-col-reverse lg:grid lg:grid-cols-12 gap-5 pt-4">
          {/* Catalog List (Independently Scrollable) */}
          <div className="lg:col-span-7 flex-1 min-h-0 overflow-y-auto pr-1 pb-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AVATAR_CATALOG.map((avatar) => {
                const unlocked = unlockedAvatars.includes(avatar.id);
                const eqP1 = equippedAvatarP1 === avatar.id;
                const eqP2 = equippedAvatarP2 === avatar.id;
                const isSelected = selectedId === avatar.id;

                return (
                  <button
                    key={avatar.id}
                    onClick={() => setSelectedId(avatar.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-white/10 border-cyan-400 shadow-[0_0_24px_rgba(0,229,255,0.18)]'
                        : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] text-slate-400 font-medium">{avatar.styleTag}</div>
                        <div className="text-base font-bold text-white mt-0.5">{avatar.name}</div>
                        <div className="text-xs text-cyan-300/80 font-mono mt-0.5">
                          Auto: {avatar.carName}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 pt-1">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30"
                          style={{ backgroundColor: avatar.primaryColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30"
                          style={{ backgroundColor: avatar.glowColor }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                      {unlocked ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          Desbloqueado
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono tabular-nums font-bold ${
                            coins >= avatar.cost ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          {avatar.cost.toLocaleString()} monedas
                        </span>
                      )}

                      <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
                        {eqP1 && <span className="text-cyan-300">P1</span>}
                        {eqP1 && eqP2 && <span className="text-slate-600">·</span>}
                        {eqP2 && <span className="text-pink-400">P2</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right/Top Fixed 3D Preview Panel (Always Visible Without Scrolling) */}
          <div className="lg:col-span-5 shrink-0 bg-white/[0.03] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-3">
            {/* Runner / Car Toggle */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Vista previa 3D · Arrastra para rotar</span>
              <div className="flex items-center gap-1 p-0.5 bg-white/5 border border-white/10 rounded-lg">
                <button
                  onClick={() => setPreviewMode('runner')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    previewMode === 'runner'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" />
                  Corredor
                </button>
                <button
                  onClick={() => setPreviewMode('racing')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    previewMode === 'racing'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Car className="w-3.5 h-3.5" />
                  Auto
                </button>
              </div>
            </div>

            <AvatarPreviewCanvas
              avatarId={selectedId}
              mode={previewMode}
              className="w-full h-44 sm:h-52 lg:h-64"
            />

            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg md:text-xl font-black font-cyber text-white">
                  {previewMode === 'racing' ? selectedAvatar.carName : selectedAvatar.name}
                </h2>
                <span className="text-xs font-mono text-cyan-300">{selectedAvatar.styleTag}</span>
              </div>
              <p className="text-xs md:text-sm text-slate-300 mt-1 leading-snug">
                {selectedAvatar.description}
              </p>
            </div>

            <div>
              {isUnlocked ? (
                <button
                  onClick={handleUnlockOrEquip}
                  disabled={isEquippedForTarget}
                  className={`w-full py-2.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                    isEquippedForTarget
                      ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                      : targetPlayer === 'p1'
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      : 'bg-pink-500 hover:bg-pink-400 text-white'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  {isEquippedForTarget
                    ? `Equipado en ${targetPlayer.toUpperCase()}`
                    : `Equipar para ${targetPlayer.toUpperCase()}`}
                </button>
              ) : (
                <button
                  onClick={handleUnlockOrEquip}
                  disabled={!canAfford}
                  className={`w-full py-2.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                    canAfford
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.25)]'
                      : 'bg-white/10 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {canAfford
                    ? `Desbloquear por ${selectedAvatar.cost.toLocaleString()} monedas`
                    : `Necesitas ${(selectedAvatar.cost - coins).toLocaleString()} monedas más`}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
