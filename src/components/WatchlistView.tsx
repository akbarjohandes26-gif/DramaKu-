import React, { useState } from 'react';
import { Bookmark, History, Play, Trash2, ArrowRight, Film } from 'lucide-react';
import { Drama } from '../types/drama';
import { useDrama } from '../context/DramaContext';
import { DramaCard } from './DramaCard';

interface WatchlistViewProps {
  onOpenDetails: (drama: Drama) => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({ onOpenDetails }) => {
  const {
    watchlist,
    history,
    dramas,
    playCinemaDrama,
    toggleWatchlist
  } = useDrama();

  const [activeSubTab, setActiveSubTab] = useState<'watchlist' | 'history'>('watchlist');

  // Filter dramas in watchlist
  const watchlistedDramas = dramas.filter(d => watchlist.includes(d.id));

  // Resolve history items with drama data
  const historyItems = history
    .map(item => {
      const drama = dramas.find(d => d.id === item.dramaId);
      const episode = drama?.episodes.find(e => e.id === item.episodeId);
      return { item, drama, episode };
    })
    .filter((entry): entry is { item: typeof entry.item; drama: Drama; episode: typeof entry.episode } => entry.drama !== undefined);

  return (
    <div className="py-6 space-y-6">
      {/* Sub Tabs */}
      <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('watchlist')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeSubTab === 'watchlist'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Koleksi Favorit ({watchlistedDramas.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
              activeSubTab === 'history'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Riwayat Nonton ({historyItems.length})</span>
          </button>
        </div>
      </div>

      {/* Watchlist Tab Content */}
      {activeSubTab === 'watchlist' && (
        <div>
          {watchlistedDramas.length === 0 ? (
            <div className="text-center py-16 bg-neutral-900/40 rounded-3xl border border-neutral-800/80 p-8">
              <div className="w-16 h-16 rounded-2xl bg-neutral-800 text-neutral-500 flex items-center justify-center mx-auto mb-4">
                <Bookmark className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">
                Koleksi Kamu Masih Kosong
              </h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto mb-4">
                Jelajahi berbagai drama pilihan dan klik ikon bookmark untuk menyimpannya di sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {watchlistedDramas.map(drama => (
                <DramaCard
                  key={drama.id}
                  drama={drama}
                  onOpenDetails={onOpenDetails}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* History Tab Content */}
      {activeSubTab === 'history' && (
        <div>
          {historyItems.length === 0 ? (
            <div className="text-center py-16 bg-neutral-900/40 rounded-3xl border border-neutral-800/80 p-8">
              <div className="w-16 h-16 rounded-2xl bg-neutral-800 text-neutral-500 flex items-center justify-center mx-auto mb-4">
                <History className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">
                Belum Ada Riwayat Nonton
              </h3>
              <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                Setiap kali kamu menonton drama, episode terakhir akan tercatat otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {historyItems.map(({ item, drama, episode }) => (
                <div
                  key={`${item.dramaId}-${item.episodeId}`}
                  className="p-3 sm:p-4 rounded-2xl bg-neutral-900/60 border border-neutral-800/80 hover:border-neutral-700 flex items-center justify-between gap-4 transition-all"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <img
                      src={episode?.thumbnail || drama.posterUrl}
                      alt={drama.title}
                      className="w-16 h-12 sm:w-20 sm:h-14 rounded-xl object-cover shrink-0 bg-neutral-950"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold uppercase">
                        {drama.category === 'short_vertical' ? 'Short Reel' : 'Seri'}
                      </span>
                      <h4 className="font-bold text-xs sm:text-sm text-white truncate mt-0.5">
                        {drama.title}
                      </h4>
                      <p className="text-xs text-neutral-400 truncate">
                        Terakhir Nonton: Ep {episode?.episodeNumber || 1} - {episode?.title || 'Episode 1'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => playCinemaDrama(drama, episode)}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Lanjut Nonton</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
