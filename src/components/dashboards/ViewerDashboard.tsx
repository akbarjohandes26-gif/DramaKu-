import React, { useState } from 'react';
import {
  Gift,
  Wallet,
  Sparkles,
  Tv,
  Calendar,
  Star,
  Share2,
  Coins,
  CreditCard,
  History,
  CheckCircle2,
  ArrowUpRight,
  Play,
  Clock,
  XCircle
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useDrama } from '../../context/DramaContext';
import { WithdrawModal } from '../WithdrawModal';

interface ViewerDashboardProps {
  onOpenPlayStoreTopup: () => void;
  onStartWatching: () => void;
}

export const ViewerDashboard: React.FC<ViewerDashboardProps> = ({
  onOpenPlayStoreTopup,
  onStartWatching
}) => {
  const {
    viewerBalanceRp,
    missions,
    claimMissionReward,
    withdrawals
  } = useFinance();
  const { coins, history, dramas } = useDrama();

  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);

  const viewerWithdrawals = withdrawals.filter(w => w.role === 'viewer');

  const getMissionIcon = (iconName: string) => {
    switch (iconName) {
      case 'Tv':
        return <Tv className="w-4 h-4 text-rose-400" />;
      case 'Calendar':
        return <Calendar className="w-4 h-4 text-emerald-400" />;
      case 'Star':
        return <Star className="w-4 h-4 text-amber-400" />;
      case 'Share2':
        return <Share2 className="w-4 h-4 text-sky-400" />;
      default:
        return <Gift className="w-4 h-4 text-rose-400" />;
    }
  };

  return (
    <div className="py-6 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shadow-lg shadow-emerald-500/10">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Dashboard Penonton
              </h1>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                Watch-to-Earn
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Pantau saldo hadiah nonton, selesaikan misi harian, dan cairkan langsung ke e-wallet atau bank.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onStartWatching}
            className="px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-bold text-white flex items-center gap-1.5 transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
            <span>Nonton Drama</span>
          </button>

          <button
            onClick={onOpenPlayStoreTopup}
            className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Top-up Koin Play Store</span>
          </button>
        </div>
      </div>

      {/* Main Balance & Coin Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Cash Balance Card */}
        <div className="lg:col-span-2 p-6 sm:p-7 rounded-3xl bg-linear-to-br from-emerald-950/80 via-neutral-900 to-neutral-900 border border-emerald-500/40 relative overflow-hidden flex flex-col justify-between gap-6">
          <div className="absolute -top-12 -right-12 w-56 h-56 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 relative z-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <Wallet className="w-4 h-4" /> Saldo Hadiah Tunai Penonton
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white mt-2 tracking-tight">
                Rp {viewerBalanceRp.toLocaleString('id-ID')}
              </h2>
              <p className="text-xs text-neutral-400 mt-1.5 max-w-md">
                Minimal penarikan Rp 10.000. Bebas biaya admin ke DANA, GoPay, OVO, ShopeePay, LinkAja, atau rekening bank.
              </p>
            </div>

            <button
              onClick={() => setIsWithdrawOpen(true)}
              className="px-5 py-3 rounded-2xl bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-600/30 flex items-center gap-2 shrink-0 transition-transform hover:scale-103"
            >
              <Wallet className="w-4 h-4" />
              <span>Tarik ke E-Wallet / Bank</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-emerald-500/20 text-xs relative z-10">
            <div>
              <span className="text-neutral-400 block text-[11px]">Misi Selesai</span>
              <span className="font-bold text-white text-sm">
                {missions.filter(m => m.completed).length} / {missions.length}
              </span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px]">Drama Ditonton</span>
              <span className="font-bold text-white text-sm">{history.length} Judul</span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px]">Total Dicairkan</span>
              <span className="font-bold text-emerald-400 text-sm">
                Rp{' '}
                {viewerWithdrawals
                  .reduce((sum, w) => sum + w.amountRp, 0)
                  .toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        {/* Coin Wallet Summary Card */}
        <div className="p-6 rounded-3xl bg-neutral-900/70 border border-amber-500/30 flex flex-col justify-between gap-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Coins className="w-4 h-4 fill-amber-400" /> Dompet Koin Episode VIP
            </span>
            <h3 className="text-4xl font-black text-amber-300 mt-2">
              {coins.toLocaleString('id-ID')}{' '}
              <span className="text-base font-bold text-neutral-400">Koin</span>
            </h3>
            <p className="text-xs text-neutral-400 mt-1.5 leading-relaxed">
              Gunakan koin untuk membuka episode VIP terbaru dan mengirim dukungan kepada penulis favorit.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={onOpenPlayStoreTopup}
              className="w-full py-2.5 px-4 rounded-xl bg-linear-to-r from-amber-500 to-rose-600 hover:opacity-90 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <CreditCard className="w-4 h-4" />
              <span>Isi Ulang via Google Play</span>
            </button>
            <div className="text-[11px] text-neutral-500 text-center">
              Terhubung dengan Google Play Billing
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Content: Missions & Viewer Payout History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Watch Missions */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Misi Harian Penonton (Bonus Koin VIP)</span>
            </h3>
            <span className="text-xs text-neutral-400">Reset setiap 00:00 WIB</span>
          </div>

          <div className="space-y-3">
            {missions.map(m => (
              <div
                key={m.id}
                className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 hover:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                    {getMissionIcon(m.iconName)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-white">{m.title}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        {m.rewardRp > 0
                          ? `+Rp ${m.rewardRp.toLocaleString('id-ID')} & +${m.rewardCoins} Koin`
                          : `+${m.rewardCoins} Koin VIP`}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400 mt-1">{m.description}</p>
                    <div className="flex items-center gap-2.5 mt-2.5">
                      <div className="w-36 bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, (m.currentCount / m.targetCount) * 100)}%`
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-neutral-400 font-mono">
                        {m.currentCount}/{m.targetCount}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  disabled={!m.completed || m.claimed}
                  onClick={() => claimMissionReward(m.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                    m.claimed
                      ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                      : m.completed
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30'
                      : 'bg-neutral-800/80 text-neutral-400 cursor-not-allowed'
                  }`}
                >
                  {m.claimed
                    ? '✓ Sudah Diklaim'
                    : m.completed
                    ? 'Klaim Hadiah'
                    : 'Belum Selesai'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Viewer Withdrawal History */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-400" />
              <span>Riwayat Pencairan Penonton</span>
            </h3>
            <button
              onClick={() => setIsWithdrawOpen(true)}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-0.5"
            >
              <span>Tarik</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-3">
            {viewerWithdrawals.length === 0 ? (
              <div className="text-center py-8 text-xs text-neutral-500">
                Belum ada riwayat pencairan hadiah penonton.
              </div>
            ) : (
              viewerWithdrawals.map(tx => {
                const isPending = tx.status === 'Diproses';
                const isRejected = tx.status === 'Ditolak';
                return (
                  <div
                    key={tx.id}
                    className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800/80 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-white">{tx.provider}</span>
                        <span className="text-[10px] text-neutral-400 font-mono truncate">
                          • {tx.accountNumber}
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-mono block truncate mt-0.5">
                        {tx.receiptNumber}
                      </span>
                      {isRejected && tx.notes && (
                        <span className="text-[10px] text-rose-400 block truncate mt-0.5">
                          {tx.notes}
                        </span>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`font-bold block ${
                          isRejected ? 'text-rose-400 line-through' : isPending ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        Rp {tx.amountRp.toLocaleString('id-ID')}
                      </span>
                      <span
                        className={`text-[10px] flex items-center justify-end gap-0.5 ${
                          isRejected ? 'text-rose-400' : isPending ? 'text-amber-400' : 'text-emerald-500'
                        }`}
                      >
                        {isPending ? (
                          <Clock className="w-3 h-3" />
                        ) : isRejected ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}{' '}
                        {tx.status}
                      </span>
                    </div>
                  </div>
                );
              })
            )}

            {/* Quick Watch Recommendation */}
            {dramas[0] && (
              <div className="pt-3 border-t border-neutral-800 text-[11px] text-neutral-400">
                Tip: Tonton episode baru dari <strong className="text-neutral-200">{dramas[0].title}</strong> untuk mempercepat progres misi harianmu!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Viewer Withdraw Modal */}
      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        role="viewer"
      />
    </div>
  );
};
