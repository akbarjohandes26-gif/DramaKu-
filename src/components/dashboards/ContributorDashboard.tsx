import React, { useState } from 'react';
import {
  Crown,
  Wallet,
  Clapperboard,
  Eye,
  Unlock,
  Heart,
  PlusCircle,
  History,
  CheckCircle2,
  ArrowUpRight,
  BookOpen,
  Sparkles,
  Upload,
  Play,
  Trash2,
  Plus,
  Film,
  Cloud,
  RefreshCw,
  Loader2,
  AlertCircle,
  HardDrive,
  Clock,
  XCircle
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useDrama } from '../../context/DramaContext';
import { WithdrawModal } from '../WithdrawModal';

interface ContributorDashboardProps {
  onOpenScriptStudio: () => void;
  onOpenUploadModal: (dramaId?: string) => void;
  onOpenDriveModal: () => void;
}

export const ContributorDashboard: React.FC<ContributorDashboardProps> = ({
  onOpenScriptStudio,
  onOpenUploadModal,
  onOpenDriveModal
}) => {
  const {
    dramas,
    playCinemaDrama,
    playVerticalReel,
    deleteUploadedDrama,
    isCloudSyncing,
    lastCloudSyncAt,
    syncCloudCatalog,
    syncLocalEpisodeToCloud
  } = useDrama();
  const uploadedDramas = dramas.filter(d => d.isUserUploaded);
  const {
    creatorBalanceRp,
    creatorRoyalties,
    withdrawals,
    registerContributorWork
  } = useFinance();

  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [newScriptTitle, setNewScriptTitle] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [syncingDramaId, setSyncingDramaId] = useState<string | null>(null);

  const handleSyncCatalog = async () => {
    setSyncNotice(null);
    const res = await syncCloudCatalog();
    setSyncNotice({ ok: res.ok, text: res.message });
  };

  const handleSyncDramaVideos = async (dramaId: string) => {
    const target = dramas.find(d => d.id === dramaId);
    if (!target) return;
    const localEps = target.episodes.filter(ep => Boolean(ep.localVideoId));
    if (localEps.length === 0) return;

    setSyncingDramaId(dramaId);
    setSyncNotice(null);
    let okCount = 0;
    let lastError = '';
    for (const ep of localEps) {
      const res = await syncLocalEpisodeToCloud(dramaId, ep.id);
      if (res.ok) {
        okCount += 1;
      } else {
        lastError = res.message;
        break;
      }
    }
    setSyncingDramaId(null);

    if (okCount === localEps.length) {
      setSyncNotice({
        ok: true,
        text: `${okCount} episode dari "${target.title}" berhasil disinkronkan ke Firebase Storage & Firestore!`
      });
    } else {
      setSyncNotice({
        ok: false,
        text: lastError || 'Sebagian video gagal disinkronkan ke Firebase Cloud.'
      });
    }
  };

  const creatorWithdrawals = withdrawals.filter(w => w.role === 'creator');
  const totalViews = creatorRoyalties.reduce((sum, item) => sum + item.totalViews, 0);
  const totalUnlocked = creatorRoyalties.reduce((sum, item) => sum + item.episodesUnlocked, 0);
  const totalTips = creatorRoyalties.reduce((sum, item) => sum + item.tipsEarnedRp, 0);

  const handleRegisterScript = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScriptTitle.trim()) return;
    registerContributorWork(newScriptTitle);
    setSubmittedNotice(
      `Naskah "${newScriptTitle.trim()}" terdaftar di katalog royalti cloud. Pendapatan akan bertambah otomatis dari episode VIP dan saweran penonton.`
    );
    setNewScriptTitle('');
    setTimeout(() => setSubmittedNotice(''), 4000);
  };

  return (
    <div className="py-6 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/10">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Dashboard Kontributor & Penulis
              </h1>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
                Bagi Hasil 70%
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Kelola naskah drama, pantau royalti episode VIP, saweran penonton, dan tarik penghasilan penulis.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => onOpenUploadModal()}
            className="px-4 py-2.5 rounded-xl bg-linear-to-r from-purple-600 to-rose-600 hover:from-purple-500 hover:to-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-purple-600/25 transition-all"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Video</span>
          </button>

          <button
            onClick={onOpenDriveModal}
            className="px-4 py-2.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-2 transition-all"
          >
            <HardDrive className="w-4 h-4 text-sky-400" />
            <span>Google Drive</span>
          </button>

          <button
            onClick={onOpenScriptStudio}
            className="px-4 py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-2 transition-all"
          >
            <Clapperboard className="w-4 h-4 text-purple-400" />
            <span>Buka Studio Penulis Naskah</span>
          </button>
        </div>
      </div>

      {/* Balance & Quick KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Creator Royalty Balance Card */}
        <div className="lg:col-span-2 p-6 sm:p-7 rounded-3xl bg-linear-to-br from-purple-950/80 via-neutral-900 to-neutral-900 border border-purple-500/40 relative overflow-hidden flex flex-col justify-between gap-6">
          <div className="absolute -top-12 -right-12 w-56 h-56 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 relative z-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                <Wallet className="w-4 h-4" /> Saldo Royalti & Tip Penulis Siap Tarik
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-white mt-2 tracking-tight">
                Rp {creatorBalanceRp.toLocaleString('id-ID')}
              </h2>
              <p className="text-xs text-neutral-400 mt-1.5 max-w-md">
                70% dari setiap pembelian koin & unlock episode VIP langsung dialokasikan ke penulis dan kontributor karya.
              </p>
            </div>

            <button
              onClick={() => setIsWithdrawOpen(true)}
              className="px-5 py-3 rounded-2xl bg-linear-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-purple-600/30 flex items-center gap-2 shrink-0 transition-transform hover:scale-103"
            >
              <Wallet className="w-4 h-4" />
              <span>Tarik Royalti ke Bank / E-Wallet</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-purple-500/20 text-xs relative z-10">
            <div>
              <span className="text-neutral-400 block text-[11px] flex items-center gap-1">
                <Eye className="w-3 h-3" /> Total Penayangan
              </span>
              <span className="font-bold text-white text-sm mt-0.5 block">
                {totalViews.toLocaleString('id-ID')}
              </span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px] flex items-center gap-1">
                <Unlock className="w-3 h-3" /> Episode VIP Terbuka
              </span>
              <span className="font-bold text-white text-sm mt-0.5 block">
                {totalUnlocked.toLocaleString('id-ID')}
              </span>
            </div>
            <div>
              <span className="text-neutral-400 block text-[11px] flex items-center gap-1">
                <Heart className="w-3 h-3 text-rose-400" /> Total Saweran Penonton
              </span>
              <span className="font-bold text-rose-300 text-sm mt-0.5 block">
                Rp {totalTips.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        {/* Publish New Script Quick Card */}
        <div className="p-6 rounded-3xl bg-neutral-900/70 border border-neutral-800 flex flex-col justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Ajukan Naskah Kontributor
            </span>
            <h3 className="text-base font-bold text-white mt-2">
              Daftarkan Judul Drama Baru
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              Daftarkan judul naskah atau proyek drama baru untuk mulai mencatat performa tayangan, episode VIP terbuka, dan saweran penonton.
            </p>
          </div>

          <form onSubmit={handleRegisterScript} className="space-y-3">
            <input
              type="text"
              value={newScriptTitle}
              onChange={e => setNewScriptTitle(e.target.value)}
              placeholder="Contoh: Rahasia CEO Penjual Kopi..."
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newScriptTitle.trim()}
              className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Daftarkan Judul Karya</span>
            </button>

            {submittedNotice && (
              <p className="text-[11px] text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 p-2 rounded-lg">
                {submittedNotice}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Uploaded Videos Management Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Film className="w-4 h-4 text-rose-400" />
              <span>Video & Drama Upload Kamu ({uploadedDramas.length})</span>
            </h3>
            {lastCloudSyncAt && (
              <p className="text-[10px] text-neutral-500 mt-0.5">
                Terakhir sinkron cloud: {new Date(lastCloudSyncAt).toLocaleTimeString('id-ID')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncCatalog}
              disabled={isCloudSyncing}
              className="px-3 py-1.5 rounded-xl bg-sky-950/70 hover:bg-sky-900/80 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing && !syncingDramaId ? 'animate-spin' : ''}`} />
              <span>Sinkron Cloud</span>
            </button>
            <button
              onClick={() => onOpenUploadModal()}
              className="text-xs text-purple-400 hover:text-purple-300 font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload Baru</span>
            </button>
          </div>
        </div>

        {syncNotice && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              syncNotice.ok
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
            }`}
          >
            {syncNotice.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed">{syncNotice.text}</span>
          </div>
        )}

        {uploadedDramas.length === 0 ? (
          <div className="p-6 rounded-2xl bg-neutral-900/50 border border-dashed border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Belum ada video yang diupload</h4>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Upload video MP4/WebM langsung dari perangkat atau lewat tautan URL/YouTube untuk langsung tayang di Dramaku.
                </p>
              </div>
            </div>
            <button
              onClick={() => onOpenUploadModal()}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Video Pertama</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {uploadedDramas.map(drama => {
              const localEpCount = drama.episodes.filter(ep => Boolean(ep.localVideoId)).length;
              const missingCloudCount = drama.episodes.filter(
                ep => ep.isLocalOnly && !ep.videoUrl
              ).length;
              const isThisSyncing = syncingDramaId === drama.id;

              return (
                <div
                  key={drama.id}
                  className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 hover:border-purple-500/40 flex items-center gap-4 transition-all"
                >
                  <img
                    src={drama.posterUrl}
                    alt={drama.title}
                    className="w-20 h-24 rounded-xl object-cover bg-neutral-950 shrink-0 border border-neutral-800"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {drama.isPublic === false ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35">
                            Menunggu Moderasi
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Tayang Publik
                          </span>
                        )}
                        {localEpCount > 0 || missingCloudCount > 0 ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                            Lokal ({localEpCount || missingCloudCount} Ep)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 flex items-center gap-1">
                            <Cloud className="w-2.5 h-2.5" /> Cloud Aktif
                          </span>
                        )}
                        <span className="text-[10px] text-neutral-400">
                          {drama.episodes.length} Ep • {drama.status}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white truncate">{drama.title}</h4>
                      <p className="text-[11px] text-neutral-400 line-clamp-1">{drama.genres.join(' • ')}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          drama.category === 'short_vertical'
                            ? playVerticalReel(drama, 0)
                            : playCinemaDrama(drama)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-white" />
                        <span>Putar</span>
                      </button>
                      {localEpCount > 0 && (
                        <button
                          type="button"
                          disabled={isCloudSyncing}
                          onClick={() => handleSyncDramaVideos(drama.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600/25 hover:bg-sky-600/40 text-sky-300 border border-sky-500/40 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                          title="Unggah file video lokal ke Firebase Storage & Firestore"
                        >
                          {isThisSyncing ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Cloud className="w-3 h-3" />
                          )}
                          <span>{isThisSyncing ? 'Mengunggah...' : 'Ke Cloud'}</span>
                        </button>
                      )}
                      <button
                        onClick={() => onOpenUploadModal(drama.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-purple-300 border border-purple-500/30 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Episode</span>
                      </button>
                      <button
                        onClick={() => deleteUploadedDrama(drama.id)}
                        className="px-2 py-1.5 rounded-lg bg-neutral-950 hover:bg-rose-950/60 text-neutral-400 hover:text-rose-300 border border-neutral-800 text-[11px] font-semibold flex items-center gap-1"
                        title="Hapus drama yang diupload"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Royalty Breakdown & Contributor Payout History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Karya & Royalty List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-400" />
              <span>Kinerja & Royalti Per Karya ({creatorRoyalties.length} Judul)</span>
            </h3>
          </div>

          <div className="space-y-3">
            {creatorRoyalties.length === 0 ? (
              <div className="text-center py-10 rounded-2xl bg-neutral-900/50 border border-dashed border-neutral-800 text-xs text-neutral-500 px-4">
                Belum ada catatan royalti karya. Daftarkan judul drama atau upload video untuk mulai mencatat royalti dan saweran penonton secara real-time.
              </div>
            ) : (
              creatorRoyalties.map(cr => (
                <div
                  key={cr.dramaId}
                  className="p-4 sm:p-5 rounded-2xl bg-neutral-900/70 border border-neutral-800 hover:border-purple-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                >
                  <div className="space-y-1.5">
                    <h4 className="text-sm sm:text-base font-bold text-white">
                      {cr.dramaTitle}
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                      <span className="flex items-center gap-1">
                        <Unlock className="w-3.5 h-3.5 text-purple-400" />
                        {cr.episodesUnlocked.toLocaleString('id-ID')} Episode VIP Terbuka
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-sky-400" />
                        {cr.totalViews.toLocaleString('id-ID')} Views
                      </span>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <span className="text-lg font-black text-purple-300 block">
                      Rp {(cr.royaltyEarnedRp + cr.tipsEarnedRp).toLocaleString('id-ID')}
                    </span>
                    <span className="text-[11px] text-neutral-400 block">
                      Royalti: Rp {cr.royaltyEarnedRp.toLocaleString('id-ID')} • Tip: Rp{' '}
                      {cr.tipsEarnedRp.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Contributor Withdrawal History */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <History className="w-4 h-4 text-purple-400" />
              <span>Riwayat Pencairan Penulis</span>
            </h3>
            <button
              onClick={() => setIsWithdrawOpen(true)}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-0.5"
            >
              <span>Tarik</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-3">
            {creatorWithdrawals.length === 0 ? (
              <div className="text-center py-8 text-xs text-neutral-500">
                Belum ada riwayat penarikan royalti kontributor.
              </div>
            ) : (
              creatorWithdrawals.map(tx => {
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
                          isRejected ? 'text-rose-400 line-through' : isPending ? 'text-amber-300' : 'text-purple-300'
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
          </div>
        </div>
      </div>

      {/* Dedicated Contributor Withdraw Modal */}
      <WithdrawModal
        isOpen={isWithdrawOpen}
        onClose={() => setIsWithdrawOpen(false)}
        role="creator"
      />
    </div>
  );
};
