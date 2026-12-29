import React from 'react';
import { History, Play, X } from 'lucide-react';
import { useDrama } from '../context/DramaContext';
import { useAuth } from '../context/AuthContext';

const formatRemainingTime = (progressSec: number, durationSec: number): string => {
  const remaining = Math.max(0, Math.round(durationSec - progressSec));
  if (remaining <= 0) return 'Selesai';
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `Sisa ${hrs}j ${mins % 60}m`;
  }
  if (mins > 0) return `Sisa ${mins} mnt`;
  return `Sisa ${secs} dtk`;
};

export const ContinueWatchingRow: React.FC = () => {
  const { dramas, history, playCinemaDrama, removeFromHistory } = useDrama();
  const { user, isAdmin } = useAuth();

  const items = history
    .map(entry => {
      const drama = dramas.find(d => d.id === entry.dramaId);
      if (!drama) return null;
      if (drama.isPublic === false && !isAdmin && drama.ownerId !== user?.uid) return null;
      const episode =
        drama.episodes.find(e => e.id === entry.episodeId) || drama.episodes[0];
      if (!episode) return null;
      const durationSec = entry.durationSec && entry.durationSec > 0 ? entry.durationSec : episode.durationSec || 120;
      const progressSec = entry.progressSec && entry.progressSec > 0 ? Math.min(entry.progressSec, durationSec) : 0;
      const percent = Math.min(100, Math.max(4, Math.round((progressSec / durationSec) * 100)));
      return { entry, drama, episode, progressSec, durationSec, percent };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null)
    .slice(0, 10);

  if (items.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
          <History className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">
            Lanjutkan Menonton
          </h2>
          <p className="text-xs text-neutral-400">
            Lanjut otomatis dari menit terakhir yang kamu tonton.
          </p>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
        {items.map(({ drama, episode, progressSec, durationSec, percent }) => (
          <div
            key={drama.id}
            onClick={() => playCinemaDrama(drama, episode, progressSec)}
            className="w-64 sm:w-72 shrink-0 snap-start group rounded-2xl bg-neutral-900/75 border border-neutral-800 hover:border-amber-500/50 overflow-hidden cursor-pointer transition-all shadow-md"
          >
            <div className="relative aspect-video bg-neutral-950 overflow-hidden">
              <img
                src={episode.thumbnail || drama.backdropUrl || drama.posterUrl}
                alt={drama.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent" />

              <button
                type="button"
                aria-label={`Hapus ${drama.title} dari riwayat`}
                onClick={e => {
                  e.stopPropagation();
                  removeFromHistory(drama.id);
                }}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-rose-600 text-neutral-300 hover:text-white opacity-80 group-hover:opacity-100 transition-all z-10"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-11 h-11 rounded-full bg-rose-600/90 group-hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                  <Play className="w-5 h-5 fill-white translate-x-0.5" />
                </div>
              </div>

              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-bold text-neutral-200">
                <span className="px-2 py-0.5 rounded bg-black/75 border border-white/10">
                  Ep {episode.episodeNumber}
                </span>
                <span className="text-amber-300 drop-shadow">
                  {formatRemainingTime(progressSec, durationSec)}
                </span>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-1 bg-neutral-800/90">
                <div
                  className="h-full bg-linear-to-r from-rose-500 to-amber-400"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>

            <div className="p-3 space-y-0.5">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                {drama.title}
              </h3>
              <p className="text-[11px] text-neutral-400 truncate">
                {episode.title}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
