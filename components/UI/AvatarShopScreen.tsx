/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { ArrowLeft, Check, Coins, Lock, Sparkles, UserCheck } from 'lucide-react';
import { useStore } from '../../store';
import { AVATAR_CATALOG, AvatarStyleId, PlayerId, getAvatarById } from '../../types';
import { AvatarPreviewCanvas } from '../World/AvatarMesh';
import { audio } from '../System/Audio';

export const AvatarShopScreen: React.FC = () => {
  const coins = useStore((s) => s.coins);
  const unlockedAvatars = useStore((s) => s.unlockedAvatars);
  const equippedAvatarP1 = useStore((s) => s.equippedAvatarP1);
  const equippedAvatarP2 = useStore((s) => s.equippedAvatarP2);
  const unlockAvatar = useStore((s) => s.unlockAvatar);
  const equipAvatar = useStore((s) => s.equipAvatar);
  const closeAvatarShop = useStore((s) => s.closeAvatarShop);

  const [targetPlayer, setTargetPlayer] = useState<PlayerId>('p1');
  const [selectedId, setSelectedId] = useState<AvatarStyleId>(equippedAvatarP1);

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
    <div className="absolute inset-0 bg-[#050112]/95 z-[110] text-white pointer-events-auto overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-6 md:py-10 min-h-full flex flex-col justify-center">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-4">
            <button
              onClick={closeAvatarShop}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver
            </button>
            <div>
              <h1 className="text-2xl md:text-3xl font-black font-cyber tracking-wide text-white">
                Tienda de Avatares
              </h1>
              <p className="text-xs md:text-sm text-slate-400">
                Desbloquea estilos 3D únicos y equípalos para P1 o P2
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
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
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-400/30">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-amber-200/80 uppercase tracking-wider">Monedas</span>
              <span className="text-lg font-black font-mono tabular-nums text-amber-300">
                {coins.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Main Grid: Avatar List + 3D Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
          {/* Left: Catalog Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {AVATAR_CATALOG.map((avatar) => {
              const unlocked = unlockedAvatars.includes(avatar.id);
              const eqP1 = equippedAvatarP1 === avatar.id;
              const eqP2 = equippedAvatarP2 === avatar.id;
              const isSelected = selectedId === avatar.id;

              return (
                <button
                  key={avatar.id}
                  onClick={() => setSelectedId(avatar.id)}
                  className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-white/10 border-cyan-400 shadow-[0_0_24px_rgba(0,229,255,0.18)]'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400 font-medium">{avatar.styleTag}</div>
                      <div className="text-base font-bold text-white mt-0.5">{avatar.name}</div>
                    </div>

                    {/* Color Swatch Preview */}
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

          {/* Right: Interactive 3D Preview & Action */}
          <div className="lg:col-span-5 bg-white/[0.03] border border-white/10 rounded-2xl p-5 flex flex-col gap-4">
            <AvatarPreviewCanvas avatarId={selectedId} />

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Arrastra para rotar el modelo 3D</span>
              <span>{selectedAvatar.styleTag}</span>
            </div>

            <div>
              <h2 className="text-xl font-black font-cyber text-white">{selectedAvatar.name}</h2>
              <p className="text-sm text-slate-300 mt-1 leading-relaxed">{selectedAvatar.description}</p>
            </div>

            <div className="pt-2">
              {isUnlocked ? (
                <button
                  onClick={handleUnlockOrEquip}
                  disabled={isEquippedForTarget}
                  className={`w-full py-3 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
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
                  className={`w-full py-3 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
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
