import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Coins, Sparkles, Crown, Check, X, Gift, Zap } from 'lucide-react';
import { useDrama } from '../context/DramaContext';

interface CoinUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  requiredForEpisode?: {
    episodeTitle: string;
    cost: number;
    onUnlock: () => void;
  };
}

export const CoinUnlockModal: React.FC<CoinUnlockModalProps> = ({
  isOpen,
  onClose,
  requiredForEpisode
}) => {
  const { coins, addCoins } = useDrama();
  const [claimedDaily, setClaimedDaily] = useState(false);

  if (!isOpen) return null;

  const handleClaimDaily = () => {
    if (claimedDaily) return;
    addCoins(50);
    setClaimedDaily(true);
  };

  const handleClaimReward = (amt: number) => {
    addCoins(amt);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="max-w-md w-full bg-neutral-900 border border-neutral-700 rounded-3xl p-6 sm:p-7 text-white shadow-2xl relative overflow-hidden"
        >
          {/* Header Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-neutral-800/80 text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Glowing Aura */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />

          {/* Title and Balance */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-amber-500/10">
              <Coins className="w-8 h-8 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-white">Dompet Koin Dramaku</h3>
            <p className="text-xs text-neutral-400 mt-1">
              Gunakan koin untuk membuka episode VIP eksklusif & dukung kreator!
            </p>

            <div className="mt-4 inline-flex items-center gap-2 bg-neutral-800/80 border border-amber-500/40 px-5 py-2.5 rounded-2xl shadow-inner">
              <span className="text-xs text-neutral-400 font-medium">Saldo Kamu:</span>
              <span className="text-2xl font-black text-amber-400 flex items-center gap-1.5">
                <Coins className="w-5 h-5 fill-amber-400" />
                {coins}
              </span>
            </div>
          </div>

          {/* Context for Episode Unlock if prompted from player */}
          {requiredForEpisode && (
            <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-4 mb-5">
              <div className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" /> Buka Episode VIP
              </div>
              <p className="text-sm font-bold text-neutral-100">
                {requiredForEpisode.episodeTitle}
              </p>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-rose-500/20">
                <span className="text-xs text-neutral-300">Biaya Buka:</span>
                <span className="text-sm font-bold text-amber-400 flex items-center gap-1">
                  <Coins className="w-4 h-4 fill-amber-400" /> {requiredForEpisode.cost} Koin
                </span>
              </div>

              {coins >= requiredForEpisode.cost ? (
                <button
                  onClick={() => {
                    requiredForEpisode.onUnlock();
                    onClose();
                  }}
                  className="w-full mt-3 py-2.5 rounded-xl bg-linear-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4" /> Buka Sekarang ({requiredForEpisode.cost} Koin)
                </button>
              ) : (
                <p className="text-xs text-rose-400 mt-2 text-center font-medium">
                  Koin kurang {requiredForEpisode.cost - coins} koin lagi. Klaim koin gratis di bawah!
                </p>
              )}
            </div>
          )}

          {/* Claim Options */}
          <div className="space-y-3">
            {/* Daily Free */}
            <div className="bg-neutral-800/70 border border-neutral-700/80 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Bonus Harian</h4>
                  <p className="text-xs text-neutral-400">+50 Koin Gratis Setiap Hari</p>
                </div>
              </div>
              <button
                disabled={claimedDaily}
                onClick={handleClaimDaily}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  claimedDaily
                    ? 'bg-neutral-700 text-neutral-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30'
                }`}
              >
                {claimedDaily ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Sudah Diklaim
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Klaim +50
                  </>
                )}
              </button>
            </div>

            {/* Watch Ad simulation */}
            <div className="bg-neutral-800/70 border border-neutral-700/80 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Tonton Trailer Sponsor</h4>
                  <p className="text-xs text-neutral-400">+25 Koin Instan</p>
                </div>
              </div>
              <button
                onClick={() => handleClaimReward(25)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-600/30 transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Ambil +25
              </button>
            </div>

            {/* VIP Pass Pack */}
            <div className="bg-linear-to-r from-rose-950/60 to-purple-950/60 border border-rose-500/40 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                  <Crown className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Paket Sultan VIP</h4>
                  <p className="text-xs text-neutral-400">+200 Koin + Bebas Iklan</p>
                </div>
              </div>
              <button
                onClick={() => handleClaimReward(200)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-linear-to-r from-rose-600 to-purple-600 hover:opacity-90 text-white shadow-md shadow-rose-600/30 transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Ambil +200
              </button>
            </div>
          </div>

          <div className="mt-5 text-center">
            <button
              onClick={onClose}
              className="text-xs text-neutral-400 hover:text-white transition-colors"
            >
              Tutup & Kembali Menonton
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
