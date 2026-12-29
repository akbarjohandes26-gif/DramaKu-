import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Play,
  Flame,
  Star,
  Bookmark,
  Check,
  Crown,
  Eye,
  Calendar,
  Upload,
  Trash2,
  Cloud,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Share2
} from 'lucide-react';
import { Drama, Episode } from '../types/drama';
import { useDrama } from '../context/DramaContext';
import { useFinance } from '../context/FinanceContext';

interface DramaDetailModalProps {
  drama: Drama | null;
  onClose: () => void;
  onUploadEpisode?: (dramaId: string) => void;
}

export const DramaDetailModal: React.FC<DramaDetailModalProps> = ({
  drama,
  onClose,
  onUploadEpisode
}) => {
  const {
    playCinemaDrama,
    playVerticalReel,
    toggleWatchlist,
    isWatchlisted,
    unlockedEpisodes,
    deleteUploadedEpisode,
    syncLocalEpisodeToCloud
  } = useDrama();

  const { recordMissionEvent } = useFinance();
  const [syncingEpId, setSyncingEpId] = useState<string | null>(null);
  const [epSyncNotice, setEpSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [sharedNotice, setSharedNotice] = useState(false);

  if (!drama) return null;

  const handleShareDrama = async () => {
    const shareText = `Nonton "${drama.title}" di Dramaku: ${window.location.origin}/?drama=${encodeURIComponent(drama.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: drama.title,
          text: drama.synopsis.slice(0, 120),
          url: `${window.location.origin}/?drama=${encodeURIComponent(drama.id)}`
        });
      } else {
        await navigator.clipboard?.writeText(shareText);
      }
    } catch {
      // User canceled share dialog or clipboard restricted
    }
    recordMissionEvent('m4');
    setSharedNotice(true);
    setTimeout(() => setSharedNotice(false), 2500);
  };

  const handleSyncEp = async (epId: string) => {
    setSyncingEpId(epId);
    setEpSyncNotice(null);
    const res = await syncLocalEpisodeToCloud(drama.id, epId);
    setEpSyncNotice({ ok: res.ok, text: res.message });
    setSyncingEpId(null);
  };

  const isSaved = isWatchlisted(drama.id);

  const handlePlayEp = (ep: Episode, idx: number) => {
    onClose();
    if (drama.category === 'short_vertical') {
      playVerticalReel(drama, idx);
    } else {
      playCinemaDrama(drama, ep);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="max-w-4xl w-full bg-neutral-900 border border-neutral-700 rounded-3xl overflow-hidden shadow-2xl text-white relative my-8"
        >
          {/* Header Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/60 hover:bg-neutral-800 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Hero Banner inside modal */}
          <div className="relative h-64 sm:h-80 w-full overflow-hidden">
            <img
              src={drama.backdropUrl}
              alt={drama.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-neutral-900 via-neutral-900/40 to-transparent" />
            <div className="absolute inset-0 bg-linear-to-r from-neutral-900/90 via-transparent to-transparent" />

            <div className="absolute bottom-6 left-6 right-6 flex flex-col justify-end">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-bold text-xs">
                  {drama.status}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold text-xs flex items-center gap-1 border border-amber-500/30">
                  <Star className="w-3.5 h-3.5 fill-amber-400" /> {drama.rating}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-neutral-800/80 text-neutral-300 text-xs">
                  {drama.country}
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black text-white drop-shadow-md">
                {drama.title}
              </h2>
              {drama.originalTitle && (
                <p className="text-xs sm:text-sm text-neutral-300 italic">
                  {drama.originalTitle}
                </p>
              )}
            </div>
          </div>

          {/* Main Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Quick action buttons & meta */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-800">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    onClose();
                    playCinemaDrama(drama);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-rose-600/30"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Putar Dari Awal</span>
                </button>

                <button
                  onClick={() => {
                    onClose();
                    playVerticalReel(drama, 0);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-rose-400 font-bold text-xs sm:text-sm flex items-center gap-1.5 border border-neutral-700"
                >
                  <Flame className="w-4 h-4 fill-rose-500" />
                  <span>Mode Reel FYP</span>
                </button>

                <button
                  onClick={() => toggleWatchlist(drama.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    isSaved
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-neutral-800 text-neutral-300 hover:text-white border-neutral-700'
                  }`}
                >
                  {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  <span>{isSaved ? 'Tersimpan' : '+ Koleksi'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareDrama()}
                  className="p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 bg-neutral-800 hover:bg-neutral-700 text-sky-300 border-sky-500/30 transition-all"
                >
                  {sharedNotice ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                  <span>{sharedNotice ? 'Dibagikan!' : 'Bagikan'}</span>
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs text-neutral-400">
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {drama.views} Penonton
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {drama.releaseYear}
                </span>
              </div>
            </div>

            {/* Synopsis */}
            <div>
              <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Sinopsis Cerita
              </h4>
              <p className="text-sm text-neutral-200 leading-relaxed bg-neutral-800/40 p-4 rounded-2xl border border-neutral-700/50">
                {drama.synopsis}
              </p>
            </div>

            {/* Genres */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-neutral-400 font-medium">Genre:</span>
              {drama.genres.map(g => (
                <span
                  key={g}
                  className="px-2.5 py-1 rounded-lg bg-neutral-800 text-rose-300 text-xs font-medium border border-neutral-700"
                >
                  {g}
                </span>
              ))}
            </div>

            {/* Episodes Grid */}
            <div>
              <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-wider mb-3 flex flex-wrap items-center justify-between gap-2">
                <span>Daftar Episode Lengkap ({drama.episodes.length} Episode)</span>
                <div className="flex items-center gap-3">
                  {onUploadEpisode && (
                    <button
                      onClick={() => onUploadEpisode(drama.id)}
                      className="px-2.5 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/35 border border-purple-500/40 text-purple-300 text-[11px] font-bold normal-case flex items-center gap-1 transition-all"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload Episode</span>
                    </button>
                  )}
                  <span className="text-[11px] text-rose-400 font-normal normal-case hidden sm:inline">
                    Klik episode mana saja untuk mulai nonton
                  </span>
                </div>
              </h4>

              {epSyncNotice && (
                <div
                  className={`mb-3 p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                    epSyncNotice.ok
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                      : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                  }`}
                >
                  {epSyncNotice.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <span>{epSyncNotice.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {drama.episodes.map((ep, idx) => {
                  const isLocked = ep.isVip && !unlockedEpisodes.includes(ep.id);
                  return (
                    <div
                      key={ep.id}
                      onClick={() => handlePlayEp(ep, idx)}
                      className="p-3 rounded-2xl bg-neutral-800/40 hover:bg-neutral-800 border border-neutral-700/60 hover:border-rose-500/50 cursor-pointer transition-all flex items-center gap-3 group"
                    >
                      <div className="w-20 h-14 rounded-xl overflow-hidden relative shrink-0 bg-neutral-900">
                        <img
                          src={ep.thumbnail}
                          alt={ep.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                        />
                        <span className="absolute bottom-1 right-1 text-[9px] bg-black/80 px-1 rounded text-white font-mono">
                          {ep.duration}
                        </span>
                        {isLocked ? (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-amber-400">
                            <Crown className="w-5 h-5 fill-amber-400" />
                          </div>
                        ) : (
                          <div className="absolute inset-0 bg-black/30 group-hover:bg-rose-600/30 flex items-center justify-center transition-colors">
                            <Play className="w-5 h-5 text-white fill-white opacity-80 group-hover:opacity-100" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-rose-400">
                              Ep {ep.episodeNumber}
                            </span>
                            {ep.isVip && (
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                                  isLocked
                                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                    : 'bg-emerald-500/20 text-emerald-400'
                                }`}
                              >
                                {isLocked ? `${ep.costCoins} Koin` : 'VIP'}
                              </span>
                            )}
                            {ep.isUserUploaded && (
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-bold border ${
                                  ep.isLocalOnly && !ep.videoUrl
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                    : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                }`}
                                title={
                                  ep.isLocalOnly && !ep.videoUrl
                                    ? 'Video hanya tersimpan di perangkat pengupload'
                                    : 'Episode hasil upload'
                                }
                              >
                                {ep.isLocalOnly && !ep.videoUrl ? 'Lokal Saja' : 'Upload'}
                              </span>
                            )}
                          </div>
                          {ep.isUserUploaded && (
                            <div className="flex items-center gap-1 shrink-0">
                              {ep.localVideoId && (
                                <button
                                  type="button"
                                  disabled={syncingEpId === ep.id}
                                  onClick={e => {
                                    e.stopPropagation();
                                    void handleSyncEp(ep.id);
                                  }}
                                  className="px-1.5 py-1 rounded-md bg-sky-600/20 hover:bg-sky-600/35 text-sky-300 border border-sky-500/40 text-[10px] font-bold flex items-center gap-1 disabled:opacity-50"
                                  title="Unggah episode lokal ke Firebase Storage"
                                >
                                  {syncingEpId === ep.id ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Cloud className="w-3 h-3" />
                                  )}
                                  <span>Cloud</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  deleteUploadedEpisode(drama.id, ep.id);
                                }}
                                className="p-1 rounded-md text-neutral-500 hover:text-rose-400 hover:bg-rose-950/60 transition-colors"
                                title="Hapus episode upload"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        <h5 className="text-xs font-semibold text-white truncate mt-0.5 group-hover:text-rose-300 transition-colors">
                          {ep.title}
                        </h5>
                        <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                          {ep.synopsis}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cast row */}
            {drama.cast && drama.cast.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-3">
                  Pemeran Utama
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {drama.cast.map((actor, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 bg-neutral-800/30 p-2 rounded-xl border border-neutral-700/40"
                    >
                      <img
                        src={actor.avatar}
                        alt={actor.name}
                        className="w-9 h-9 rounded-full object-cover border border-rose-500/30 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{actor.name}</p>
                        <p className="text-[10px] text-rose-300 truncate">{actor.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
