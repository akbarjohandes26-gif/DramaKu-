import React, { useState } from 'react';
import {
  BarChart3,
  Wallet,
  TrendingUp,
  CreditCard,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Users,
  Building2,
  Filter,
  PieChart,
  RefreshCw,
  Clock,
  XCircle,
  Check
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useDrama } from '../../context/DramaContext';
import { useAuth } from '../../context/AuthContext';
import { WithdrawModal } from '../WithdrawModal';
import { AppUpdateManager } from './AppUpdateManager';
import { PaymentGatewayManager } from './PaymentGatewayManager';
import { ContentModerationPanel } from './ContentModerationPanel';
import { OperatingCashPanel } from './OperatingCashPanel';
import { UserRole, WithdrawalTransaction } from '../../types/finance';

interface OwnerDashboardProps {
  onOpenPlayStoreConfig: () => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  onOpenPlayStoreConfig
}) => {
  const { ownerBalanceRp, ownerStats, withdrawals, updateWithdrawalStatus } = useFinance();
  const { dramas } = useDrama();
  const { isAdmin } = useAuth();

  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | 'pending' | UserRole>('all');
  const [activeAppVersion, setActiveAppVersion] = useState<string>('2.4.0');
  const [processingTxId, setProcessingTxId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string>('');

  const scrollToUpdateSection = () => {
    const el = document.getElementById('app-update-manager');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pendingCount = withdrawals.filter(w => w.status === 'Diproses').length;

  const filteredWithdrawals =
    roleFilter === 'all'
      ? withdrawals
      : roleFilter === 'pending'
      ? withdrawals.filter(w => w.status === 'Diproses')
      : withdrawals.filter(w => w.role === roleFilter);

  const handleDecision = async (
    tx: WithdrawalTransaction,
    newStatus: 'Berhasil Ditransfer' | 'Ditolak'
  ) => {
    if (!isAdmin || processingTxId) return;
    setProcessingTxId(tx.id);
    setActionNotice('');
    try {
      await updateWithdrawalStatus(tx.id, newStatus);
      setActionNotice(
        newStatus === 'Berhasil Ditransfer'
          ? `Pencairan Rp ${tx.amountRp.toLocaleString('id-ID')} untuk ${tx.accountName} telah disetujui.`
          : `Pencairan Rp ${tx.amountRp.toLocaleString('id-ID')} untuk ${tx.accountName} ditolak & saldo dikembalikan.`
      );
    } catch {
      setActionNotice('Gagal memperbarui status pencairan. Periksa koneksi & hak akses admin.');
    } finally {
      setProcessingTxId(null);
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'owner':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">
            Pemilik
          </span>
        );
      case 'creator':
        return (
          <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
            Kontributor
          </span>
        );
      default:
        return (
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
            Penonton
          </span>
        );
    }
  };

  return (
    <div className="py-6 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-lg shadow-amber-500/10">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Dashboard Pemilik Platform
              </h1>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-wider">
                Owner Console
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Pantau total omset GMV, laba bersih platform, sumber iklan & Play Store IAP, serta audit pencairan dana.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={scrollToUpdateSection}
            className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2 transition-all"
          >
            <RefreshCw className="w-4 h-4 text-amber-400" />
            <span>Update Aplikasi (v{activeAppVersion})</span>
          </button>

          <button
            onClick={onOpenPlayStoreConfig}
            className="px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-2 transition-all"
          >
            <Smartphone className="w-4 h-4 text-sky-400" />
            <span>Status Google Play Store & TWA</span>
          </button>
        </div>
      </div>

      {/* Owner Net Balance + Executive KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Owner Net Profit Withdrawable Card */}
        <div className="lg:col-span-2 p-6 sm:p-7 rounded-3xl bg-linear-to-br from-amber-950/70 via-neutral-900 to-neutral-900 border border-amber-500/40 relative overflow-hidden flex flex-col justify-between gap-6">
          <div className="absolute -top-12 -right-12 w-56 h-56 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 relative z-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Building2 className="w-4 h-4" /> Laba Bersih Pemilik Siap Tarik (Net Revenue)
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white mt-2 tracking-tight">
                Rp {ownerBalanceRp.toLocaleString('id-ID')}
              </h2>
              <p className="text-xs text-neutral-400 mt-1.5 max-w-md">
                Porsi bersih pemilik 30% dari transaksi Google Play Store IAP serta pendapatan iklan & sponsor setelah bagi hasil kontributor.
              </p>
            </div>

            <button
              onClick={() => setIsWithdrawOpen(true)}
              className="px-5 py-3 rounded-2xl bg-linear-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-neutral-950 font-black text-xs sm:text-sm shadow-lg shadow-amber-500/25 flex items-center gap-2 shrink-0 transition-transform hover:scale-103"
            >
              <Wallet className="w-4 h-4" />
              <span>Cairkan Laba ke Bank / E-Wallet</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-amber-500/20 text-xs relative z-10">
            <div>
              <span className="text-neutral-400 block text-[11px]">Total Omset GMV</span>
              <span className="font-bold text-white text-sm mt-0.5 block">
                Rp {ownerStats.totalGmvRp.toLocaleString('id-ID')}
              </span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px]">Dana Disalurkan</span>
              <span className="font-bold text-emerald-400 text-sm mt-0.5 block">
                Rp {ownerStats.creatorPayoutsRp.toLocaleString('id-ID')}
              </span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px]">Katalog Aktif</span>
              <span className="font-bold text-white text-sm mt-0.5 block">
                {dramas.length} Judul Drama
              </span>
            </div>
          </div>
        </div>

        {/* Revenue Split Card */}
        <div className="p-6 rounded-3xl bg-neutral-900/70 border border-neutral-800 flex flex-col justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-amber-400" /> Skema Bagi Hasil Ekosistem
            </span>
            <p className="text-xs text-neutral-400 mt-1">
              Pembagian otomatis dari setiap transaksi Google Play Billing & iklan.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-1.5">
              <div className="flex justify-between font-bold">
                <span className="text-purple-300">Kontributor & Penulis</span>
                <span className="text-white">70%</span>
              </div>
              <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full w-[70%]" />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-1.5">
              <div className="flex justify-between font-bold">
                <span className="text-amber-300">Pemilik Platform (Net)</span>
                <span className="text-white">30%</span>
              </div>
              <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full w-[30%]" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-400 pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Terintegrasi dengan Google Play Console Billing</span>
          </div>
        </div>
      </div>

      {/* Real Operating Cash & SeaBank Capital Ledger */}
      <OperatingCashPanel />

      {/* Revenue Streams & Payout Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Sources */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span>Sumber Pendapatan Aplikasi</span>
          </h3>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" /> Google Play IAP Koin
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                  Aktif
                </span>
              </div>
              <p className="text-2xl font-black text-white">
                Rp {ownerStats.iapRevenueRp.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-neutral-400">
                Pembelian koin & VIP Pass penonton via DANA, GoPay, Pulsa, dan Saldo Play Store.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> Google AdMob & Sponsor
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                  Aktif
                </span>
              </div>
              <p className="text-2xl font-black text-white">
                Rp {ownerStats.adRevenueRp.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-neutral-400">
                Pendapatan iklan video reward & banner sponsor untuk mendanai reward penonton.
              </p>
            </div>
          </div>
        </div>

        {/* All-Role Payout Audit Log */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Filter className="w-4 h-4 text-amber-400" />
              <span>Audit Log Pencairan Dana</span>
              {pendingCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 normal-case">
                  {pendingCount} Menunggu
                </span>
              )}
            </h3>

            <div className="flex flex-wrap items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 text-[11px] font-bold">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'pending', label: `Diproses (${pendingCount})` },
                  { id: 'owner', label: 'Pemilik' },
                  { id: 'creator', label: 'Kontributor' },
                  { id: 'viewer', label: 'Penonton' }
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setRoleFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    roleFilter === tab.id
                      ? 'bg-amber-500 text-neutral-950'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {actionNotice && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between gap-2">
              <span>{actionNotice}</span>
              <button
                onClick={() => setActionNotice('')}
                className="text-[10px] font-bold text-amber-300 hover:text-white shrink-0"
              >
                Tutup
              </button>
            </div>
          )}

          <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-2.5 max-h-96 overflow-y-auto">
            {filteredWithdrawals.length === 0 ? (
              <div className="text-center py-10 text-xs text-neutral-500">
                Tidak ada transaksi pencairan untuk filter ini.
              </div>
            ) : (
              filteredWithdrawals.map(tx => {
                const isPending = tx.status === 'Diproses';
                const isRejected = tx.status === 'Ditolak';
                const isBusy = processingTxId === tx.id;

                return (
                  <div
                    key={tx.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                      isPending
                        ? 'bg-amber-950/20 border-amber-500/30'
                        : 'bg-neutral-950/70 border-neutral-800/80'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {getRoleBadge(tx.role)}
                        <span className="font-bold text-white">{tx.accountName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 font-semibold">
                          {tx.provider} ({tx.accountNumber})
                        </span>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-mono block">
                        {tx.receiptNumber}
                      </span>
                      {tx.notes && (
                        <span className="text-[11px] text-neutral-400 block truncate">
                          {tx.notes}
                        </span>
                      )}
                    </div>

                    <div className="sm:text-right shrink-0 flex flex-col sm:items-end gap-1.5">
                      <span
                        className={`font-black text-sm block ${
                          isPending
                            ? 'text-amber-300'
                            : isRejected
                            ? 'text-rose-400 line-through'
                            : 'text-emerald-400'
                        }`}
                      >
                        Rp {tx.amountRp.toLocaleString('id-ID')}
                      </span>

                      <span
                        className={`text-[10px] flex items-center sm:justify-end gap-1 font-semibold ${
                          isPending
                            ? 'text-amber-400'
                            : isRejected
                            ? 'text-rose-400'
                            : 'text-emerald-500'
                        }`}
                      >
                        {isPending ? (
                          <Clock className="w-3 h-3" />
                        ) : isRejected ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {tx.status}
                      </span>

                      {isPending && isAdmin && (
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDecision(tx, 'Berhasil Ditransfer')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <Check className="w-3 h-3" />
                            <span>{isBusy ? 'Proses...' : 'Setujui'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDecision(tx, 'Ditolak')}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/40 disabled:opacity-50 text-rose-300 text-[10px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Content Moderation Queue for Contributor Uploads */}
      <ContentModerationPanel />

      {/* Real Payment Gateway, SeaBank Settlement & Incoming Order Verification */}
      <PaymentGatewayManager />

      {/* Periodic App Update Management Section */}
      <AppUpdateManager onVersionChange={setActiveAppVersion} />

      {/* Dedicated Owner Withdraw Modal */}
      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        role="owner"
      />
    </div>
  );
};
