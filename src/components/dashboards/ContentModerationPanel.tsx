import React, { useState } from 'react';
import { ShieldCheck, Clock, Eye, EyeOff, Play, CheckCircle2 } from 'lucide-react';
import { useDrama } from '../../context/DramaContext';
import { useAuth } from '../../context/AuthContext';

export const ContentModerationPanel: React.FC = () => {
  const { dramas, moderateDramaVisibility, playCinemaDrama, playVerticalReel } = useDrama();
  const { isAdmin } = useAuth();
  const [filter, setFilter] = useState<'pending' | 'public' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  if (!isAdmin) return null;

  const uploaded = dramas.filter(d => d.isUserUploaded);
  const pendingDramas = uploaded.filter(d => d.isPublic === false);
  const publicDramas = uploaded.filter(d => d.isPublic !== false);

  const displayed =
    filter === 'pending'
      ? pendingDramas
      : filter === 'public'
      ? publicDramas
      : uploaded;

  const handleToggle = async (dramaId: string, nextPublic: boolean, title: string) => {
    setBusyId(dramaId);
    setNotice('');
    try {
      await moderateDramaVisibility(dramaId, nextPublic);
      setNotice(
        nextPublic
          ? `"${title}" disetujui & sekarang tayang publik di katalog Dramaku.`
          : `"${title}" disembunyikan dari katalog publik dan masuk antrean moderasi.`
      );
    } catch {
      setNotice('Gagal memperbarui status tayang drama. Periksa koneksi & hak akses admin.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Moderasi Konten Kontributor
          </h3>
          {pendingDramas.length > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
              {pendingDramas.length} Menunggu
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 text-[11px] font-bold">
          {(
            [
              { id: 'pending', label: `Menunggu (${pendingDramas.length})` },
              { id: 'public', label: `Tayang (${publicDramas.length})` },
              { id: 'all', label: `Semua (${uploaded.length})` }
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                filter === tab.id
                  ? 'bg-amber-500 text-neutral-950'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-[10px] font-bold text-emerald-300 hover:text-white shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4">
        {displayed.length === 0 ? (
          <div className="text-center py-8 text-xs text-neutral-500">
            {filter === 'pending'
              ? 'Tidak ada upload kontributor yang menunggu persetujuan.'
              : 'Belum ada drama upload kontributor pada filter ini.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {displayed.map(drama => {
              const isPending = drama.isPublic === false;
              const isBusy = busyId === drama.id;

              return (
                <div
                  key={drama.id}
                  className={`p-3.5 rounded-xl border flex items-center gap-3.5 ${
                    isPending
                      ? 'bg-amber-950/20 border-amber-500/35'
                      : 'bg-neutral-950/70 border-neutral-800'
                  }`}
                >
                  <img
                    src={drama.posterUrl}
                    alt={drama.title}
                    className="w-16 h-20 rounded-lg object-cover bg-neutral-900 shrink-0 border border-neutral-800"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isPending ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" /> Menunggu Persetujuan
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Tayang Publik
                        </span>
                      )}
                      <span className="text-[10px] text-neutral-400">
                        {drama.episodes.length} Ep
                      </span>
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                      {drama.title}
                    </h4>
                    <p className="text-[11px] text-neutral-400 truncate">
                      {drama.genres.join(' • ')} • {drama.country}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          drama.category === 'short_vertical'
                            ? playVerticalReel(drama, 0)
                            : playCinemaDrama(drama)
                        }
                        className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px] font-bold flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Pratinjau</span>
                      </button>

                      {isPending ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggle(drama.id, true, drama.title)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[10px] font-bold flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>{isBusy ? 'Menyimpan...' : 'Setujui & Tayangkan'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggle(drama.id, false, drama.title)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 disabled:opacity-50 text-rose-300 text-[10px] font-bold flex items-center gap-1"
                        >
                          <EyeOff className="w-3 h-3" />
                          <span>{isBusy ? 'Menyimpan...' : 'Sembunyikan'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
