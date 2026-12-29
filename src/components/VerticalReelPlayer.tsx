import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronUp,
  ChevronDown,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  X,
  Play,
  Pause,
  Crown,
  Volume2,
  VolumeX,
  Send,
  ListVideo,
  Gift,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useDrama } from '../context/DramaContext';
import { useFinance } from '../context/FinanceContext';
import { getEmbedVideoInfo } from '../utils/videoStorage';
import { DanmakuOverlay } from './DanmakuOverlay';
import { InteractiveChoiceModal } from './InteractiveChoiceModal';
import { CoinUnlockModal } from './CoinUnlockModal';
import { TipCreatorModal } from './TipCreatorModal';
import { Episode } from '../types/drama';

export const VerticalReelPlayer: React.FC = () => {
  const {
    verticalReelDrama,
    verticalEpisodeIndex,
    playVerticalReel,
    closeAllPlayers,
    isDanmakuEnabled,
    toggleDanmaku,
    postDanmaku,
    userDanmakuList,
    unlockedEpisodes,
    unlockEpisode,
    toggleWatchlist,
    isWatchlisted,
    toggleLike,
    isLiked
  } = useDrama();

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(90);
  const [showEpisodesSheet, setShowEpisodesSheet] = useState(false);
  const [showCommentSheet, setShowCommentSheet] = useState(false);
  const [danmakuText, setDanmakuText] = useState('');
  const [likeCount, setLikeCount] = useState(14820);
  const [unlockTarget, setUnlockTarget] = useState<Episode | null>(null);
  const [showShareToast, setShowShareToast] = useState(false);
  const [activeChoiceModal, setActiveChoiceModal] = useState(false);
  const [choiceShown, setChoiceShown] = useState<string | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [videoErrorMsg, setVideoErrorMsg] = useState('');
  const [autoplayMutedNotice, setAutoplayMutedNotice] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const { recordEpisodeWatch } = useFinance();

  const videoRef = useRef<HTMLVideoElement>(null);

  const drama = verticalReelDrama;
  const currentEp = drama?.episodes[verticalEpisodeIndex];

  // Reset error & fallback states whenever reel episode or resolved videoUrl changes
  useEffect(() => {
    setFallbackMode(false);
    setVideoErrorMsg('');
    setAutoplayMutedNotice(false);
    setCurrentTime(0);
    setIsPlaying(true);
  }, [currentEp?.id, currentEp?.videoUrl]);

  // Go to next/prev episode
  const handlePrevEp = () => {
    if (!drama) return;
    if (verticalEpisodeIndex > 0) {
      playVerticalReel(drama, verticalEpisodeIndex - 1);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const handleNextEp = () => {
    if (!drama) return;
    if (verticalEpisodeIndex + 1 < drama.episodes.length) {
      const nextEp = drama.episodes[verticalEpisodeIndex + 1];
      if (nextEp.isVip && !unlockedEpisodes.includes(nextEp.id)) {
        setUnlockTarget(nextEp);
        return;
      }
      playVerticalReel(drama, verticalEpisodeIndex + 1);
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  // Keyboard navigation up / down
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        handlePrevEp();
      } else if (e.key === 'ArrowDown') {
        handleNextEp();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'Escape') {
        closeAllPlayers();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const togglePlay = () => {
    if (videoRef.current && !fallbackMode) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current && !fallbackMode) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted(!isMuted);
    if (isMuted) setAutoplayMutedNotice(false);
  };

  const handleVideoLoaded = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setVideoErrorMsg('');
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
      setDuration(vid.duration);
    }
    vid.muted = isMuted;
    vid
      .play()
      .then(() => {
        setIsPlaying(true);
        setAutoplayMutedNotice(false);
      })
      .catch(() => {
        vid.muted = true;
        setIsMuted(true);
        vid
          .play()
          .then(() => {
            setIsPlaying(true);
            setAutoplayMutedNotice(true);
          })
          .catch(() => {
            setIsPlaying(false);
          });
      });
  };

  const handleVideoError = () => {
    setFallbackMode(true);
    setVideoErrorMsg(
      currentEp?.isUserUploaded
        ? 'Format video tidak didukung browser atau tautan diblokir. Gunakan MP4 (H.264), WebM, atau tautan YouTube.'
        : 'Video gagal dimuat.'
    );
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const cur = videoRef.current.currentTime;
      setCurrentTime(cur);
      if (videoRef.current.duration && !isNaN(videoRef.current.duration)) {
        setDuration(videoRef.current.duration);
      }

      if (
        currentEp?.choices &&
        cur > (videoRef.current.duration || 90) * 0.45 &&
        choiceShown !== currentEp.id
      ) {
        setChoiceShown(currentEp.id);
        setActiveChoiceModal(true);
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // Fallback simulator if video tag fails
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (fallbackMode && isPlaying) {
      timer = setInterval(() => {
        setCurrentTime(prev => {
          const next = prev + 1;
          if (next >= duration) {
            handleNextEp();
            return 0;
          }
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [fallbackMode, isPlaying, duration]);

  const handleHeartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!drama) return;
    const willLike = !isLiked(drama.id);
    toggleLike(drama.id);
    setLikeCount(prev => (willLike ? prev + 1 : prev - 1));
    if (willLike) {
      confetti({
        particleCount: 30,
        spread: 45,
        origin: { x: 0.9, y: 0.6 },
        colors: ['#ff1744', '#f50057', '#ff4081']
      });
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(window.location.href);
    setShowShareToast(true);
    setTimeout(() => setShowShareToast(false), 2500);
  };

  const handleDanmakuSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!danmakuText.trim() || !currentEp) return;
    postDanmaku(currentEp.id, danmakuText.trim(), '#ffd666');
    setDanmakuText('');
  };

  if (!drama || !currentEp) return null;

  const activeDanmakuList = [
    ...(currentEp.danmaku || []),
    ...(userDanmakuList[currentEp.id] || [])
  ];
  const embedInfo = getEmbedVideoInfo(currentEp.videoUrl || '');
  const isMissingLocalUpload = Boolean(currentEp.isUserUploaded && !currentEp.videoUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex items-center justify-center select-none overflow-hidden">
      {/* Blurred atmospheric backdrop image of current drama */}
      {drama.backdropUrl && (
        <img
          src={drama.backdropUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-20 blur-3xl pointer-events-none scale-125"
        />
      )}

      {/* Close button top right */}
      <button
        onClick={closeAllPlayers}
        className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-white transition-all border border-neutral-700/60"
        title="Tutup Reel"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Main 9:16 Vertical Reel Frame */}
      <div className="relative w-full max-w-[420px] h-[92vh] max-h-[860px] bg-neutral-950 rounded-3xl overflow-hidden shadow-2xl border border-neutral-800 flex flex-col justify-between">
        {/* Danmaku Layer */}
        <DanmakuOverlay
          comments={activeDanmakuList}
          currentTime={currentTime}
          isEnabled={isDanmakuEnabled}
        />

        {/* Top Header overlay */}
        <div className="absolute top-0 left-0 right-0 z-30 p-4 bg-linear-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-600 font-bold text-[11px] tracking-wide uppercase">
              FYP Reel
            </span>
            <span className="text-xs text-neutral-300 font-medium">
              Ep {currentEp.episodeNumber} / {drama.episodes.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-1.5 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-black/60"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={toggleDanmaku}
              className={`px-2 py-1 rounded-full text-[10px] font-bold border ${
                isDanmakuEnabled
                  ? 'bg-rose-500/80 border-rose-400 text-white'
                  : 'bg-black/40 border-neutral-600 text-neutral-400'
              }`}
            >
              Peluru
            </button>
          </div>
        </div>

        {/* Video Screen / Tap to Play/Pause */}
        <div
          onClick={embedInfo ? undefined : togglePlay}
          className="relative flex-1 bg-black flex items-center justify-center overflow-hidden cursor-pointer"
        >
          {embedInfo ? (
            <iframe
              key={`${currentEp.id}:${embedInfo.embedUrl}`}
              src={embedInfo.embedUrl}
              title={currentEp.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0 z-10"
            />
          ) : !fallbackMode && currentEp.videoUrl ? (
            <>
              <video
                key={`${currentEp.id}:${currentEp.videoUrl}:${retryNonce}`}
                ref={videoRef}
                src={currentEp.videoUrl}
                poster={currentEp.thumbnail || undefined}
                onLoadedMetadata={handleVideoLoaded}
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleNextEp}
                onError={handleVideoError}
                preload="auto"
                playsInline
                className="w-full h-full object-cover"
              />
              {autoplayMutedNotice && isMuted && (
                <button
                  type="button"
                  onClick={toggleMute}
                  className="absolute top-14 left-4 z-30 px-2.5 py-1 rounded-full bg-black/75 border border-amber-500/50 text-amber-300 text-[11px] font-bold flex items-center gap-1"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Aktifkan Suara</span>
                </button>
              )}
            </>
          ) : (
            <div className="w-full h-full relative flex items-center justify-center">
              {currentEp.thumbnail && (
                <img
                  src={currentEp.thumbnail}
                  alt={currentEp.title}
                  className="w-full h-full object-cover opacity-55"
                />
              )}
              <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/30 to-black/90" />
              {(isMissingLocalUpload || videoErrorMsg) && (
                <div className="relative z-20 mx-6 p-3.5 rounded-2xl bg-black/80 border border-amber-500/40 text-amber-200 text-xs text-center space-y-2 backdrop-blur-md">
                  <AlertCircle className="w-6 h-6 text-amber-400 mx-auto" />
                  <p className="font-bold text-white">
                    {isMissingLocalUpload ? 'Video Lokal Belum di Cloud' : 'Video Gagal Diputar'}
                  </p>
                  <p className="text-[11px] text-amber-100/90 leading-relaxed">
                    {isMissingLocalUpload
                      ? 'File video disimpan di perangkat pengupload. Upload ulang dengan Firebase Storage aktif atau pakai tautan MP4/YouTube.'
                      : videoErrorMsg}
                  </p>
                  {currentEp.videoUrl && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setFallbackMode(false);
                        setVideoErrorMsg('');
                        setRetryNonce(n => n + 1);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-200 text-[11px] font-bold"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Coba Lagi</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Pause overlay icon */}
          {!embedInfo && !isPlaying && !activeChoiceModal && (
            <div className="absolute z-20 p-5 rounded-full bg-black/60 backdrop-blur-sm text-white">
              <Play className="w-10 h-10 fill-white translate-x-0.5" />
            </div>
          )}

          {/* Interactive Choice Modal */}
          {activeChoiceModal && currentEp.choices && (
            <InteractiveChoiceModal
              choice={currentEp.choices}
              onSelectOption={() => {
                setActiveChoiceModal(false);
                setIsPlaying(true);
                if (videoRef.current) videoRef.current.play();
              }}
              onDismiss={() => {
                setActiveChoiceModal(false);
                setIsPlaying(true);
                if (videoRef.current) videoRef.current.play();
              }}
            />
          )}
        </div>

        {/* Right Action Rail (TikTok / ReelShort style) */}
        <div className="absolute right-3 bottom-24 z-30 flex flex-col items-center gap-4 text-white">
          {/* Like */}
          <button
            onClick={handleHeartClick}
            className="flex flex-col items-center group transition-transform active:scale-75"
          >
            <div
              className={`p-2.5 rounded-full backdrop-blur-md transition-all ${
                isLiked(drama.id)
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/40'
                  : 'bg-black/50 text-neutral-200 hover:text-white'
              }`}
            >
              <Heart className={`w-6 h-6 ${isLiked(drama.id) ? 'fill-white' : ''}`} />
            </div>
            <span className="text-[11px] font-bold mt-1 text-shadow">
              {likeCount.toLocaleString()}
            </span>
          </button>

          {/* Comments */}
          <button
            onClick={e => {
              e.stopPropagation();
              setShowCommentSheet(true);
            }}
            className="flex flex-col items-center group"
          >
            <div className="p-2.5 rounded-full bg-black/50 backdrop-blur-md text-neutral-200 hover:text-white">
              <MessageCircle className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold mt-1 text-shadow">
              {activeDanmakuList.length + 85}
            </span>
          </button>

          {/* Watchlist */}
          <button
            onClick={e => {
              e.stopPropagation();
              toggleWatchlist(drama.id);
            }}
            className="flex flex-col items-center group"
          >
            <div
              className={`p-2.5 rounded-full backdrop-blur-md transition-all ${
                isWatchlisted(drama.id)
                  ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/30'
                  : 'bg-black/50 text-neutral-200 hover:text-white'
              }`}
            >
              <Bookmark className={`w-6 h-6 ${isWatchlisted(drama.id) ? 'fill-current' : ''}`} />
            </div>
            <span className="text-[11px] font-bold mt-1 text-shadow">Koleksi</span>
          </button>

          {/* Episode List sheet */}
          <button
            onClick={e => {
              e.stopPropagation();
              setShowEpisodesSheet(true);
            }}
            className="flex flex-col items-center group"
          >
            <div className="p-2.5 rounded-full bg-black/50 backdrop-blur-md text-neutral-200 hover:text-white">
              <ListVideo className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold mt-1 text-shadow">Episode</span>
          </button>

          {/* Tip / Sawer Penulis */}
          <button
            onClick={e => {
              e.stopPropagation();
              setIsTipModalOpen(true);
            }}
            className="flex flex-col items-center group"
            title="Sawer Penulis Naskah"
          >
            <div className="p-2.5 rounded-full bg-linear-to-tr from-amber-600 to-rose-600 text-white shadow-md shadow-rose-600/40">
              <Gift className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold mt-1 text-amber-300 text-shadow">Sawer</span>
          </button>

          {/* Share */}
          <button onClick={handleShare} className="flex flex-col items-center group">
            <div className="p-2.5 rounded-full bg-black/50 backdrop-blur-md text-neutral-200 hover:text-white">
              <Share2 className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-bold mt-1 text-shadow">Bagi</span>
          </button>
        </div>

        {/* Bottom Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 z-20 p-4 bg-linear-to-t from-black via-black/85 to-transparent text-white pt-10">
          <div className="pr-16 mb-2">
            <h3 className="font-bold text-base sm:text-lg drop-shadow-md flex items-center gap-1.5">
              <span>{drama.title}</span>
            </h3>
            <p className="text-xs font-semibold text-rose-300 mt-0.5">
              Episode {currentEp.episodeNumber}: {currentEp.title}
            </p>
            <p className="text-[11px] text-neutral-300 line-clamp-2 mt-1 leading-snug">
              {currentEp.synopsis}
            </p>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-neutral-800/80 h-1 rounded-full overflow-hidden mb-2">
            <div
              className="bg-linear-to-r from-rose-500 to-amber-400 h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, (currentTime / (duration || 90)) * 100)}%` }}
            />
          </div>

          {/* Bottom quick navigation */}
          <div className="flex items-center justify-between text-xs">
            <button
              disabled={verticalEpisodeIndex === 0}
              onClick={handlePrevEp}
              className="flex items-center gap-1 text-neutral-400 hover:text-white disabled:opacity-30"
            >
              <ChevronUp className="w-4 h-4" /> Ep Lalu
            </button>

            <button
              onClick={() => setShowEpisodesSheet(true)}
              className="px-3 py-1 rounded-full bg-neutral-800/90 text-[11px] text-neutral-200 font-medium"
            >
              Semua Episode ({drama.episodes.length})
            </button>

            <button
              disabled={verticalEpisodeIndex >= drama.episodes.length - 1}
              onClick={handleNextEp}
              className="flex items-center gap-1 text-rose-400 hover:text-rose-300 font-bold disabled:opacity-30"
            >
              Ep Selanjutnya <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Episode Bottom Sheet */}
        <AnimatePresence>
          {showEpisodesSheet && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="absolute inset-x-0 bottom-0 top-1/4 z-40 bg-neutral-900/95 backdrop-blur-xl rounded-t-3xl border-t border-neutral-700 p-4 flex flex-col text-white shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <h4 className="font-bold text-sm flex items-center gap-2">
                  <ListVideo className="w-4 h-4 text-rose-500" />
                  Daftar Episode ({drama.episodes.length})
                </h4>
                <button
                  onClick={() => setShowEpisodesSheet(false)}
                  className="p-1.5 rounded-full hover:bg-neutral-800 text-neutral-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2">
                {drama.episodes.map((ep, idx) => {
                  const isCurrent = idx === verticalEpisodeIndex;
                  const isLocked = ep.isVip && !unlockedEpisodes.includes(ep.id);

                  return (
                    <div
                      key={ep.id}
                      onClick={() => {
                        if (isLocked) {
                          setUnlockTarget(ep);
                        } else {
                          playVerticalReel(drama, idx);
                          setShowEpisodesSheet(false);
                        }
                      }}
                      className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        isCurrent
                          ? 'bg-rose-950/50 border-rose-500/70 text-rose-300'
                          : 'bg-neutral-800/40 border-neutral-700/50 hover:bg-neutral-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-neutral-800 text-xs font-bold flex items-center justify-center shrink-0">
                          {ep.episodeNumber}
                        </span>
                        <div className="truncate">
                          <p className="text-xs font-semibold text-neutral-100 truncate">
                            {ep.title}
                          </p>
                          <span className="text-[10px] text-neutral-400">{ep.duration}</span>
                        </div>
                      </div>

                      {isLocked ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1 font-bold shrink-0">
                          <Crown className="w-3 h-3 fill-amber-400" /> {ep.costCoins} Koin
                        </span>
                      ) : isCurrent ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500 text-white font-bold shrink-0">
                          Memutar
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Comments Bottom Sheet */}
        <AnimatePresence>
          {showCommentSheet && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="absolute inset-x-0 bottom-0 top-1/3 z-40 bg-neutral-900/95 backdrop-blur-xl rounded-t-3xl border-t border-neutral-700 p-4 flex flex-col text-white shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <h4 className="font-bold text-sm flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-rose-500" />
                  Komentar Langsung ({activeDanmakuList.length})
                </h4>
                <button
                  onClick={() => setShowCommentSheet(false)}
                  className="p-1.5 rounded-full hover:bg-neutral-800 text-neutral-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                {activeDanmakuList.map((c, i) => (
                  <div key={i} className="text-xs bg-neutral-800/40 p-2 rounded-xl border border-neutral-700/40">
                    <span className="font-bold text-rose-400 mr-1.5">
                      {c.senderName || 'Penonton'}:
                    </span>
                    <span className="text-neutral-200">{c.text}</span>
                  </div>
                ))}
              </div>

              <form onSubmit={handleDanmakuSend} className="pt-2 border-t border-neutral-800 flex gap-2">
                <input
                  type="text"
                  value={danmakuText}
                  onChange={e => setDanmakuText(e.target.value)}
                  placeholder="Kirim reaksi untuk adegan ini..."
                  className="flex-1 bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!danmakuText.trim()}
                  className="px-3 py-2 bg-rose-600 rounded-xl text-xs font-semibold text-white disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Share Toast */}
      {showShareToast && (
        <div className="absolute bottom-6 z-50 bg-emerald-600 text-white text-xs px-4 py-2 rounded-full font-bold shadow-xl animate-fade-in">
          Tautan drama berhasil disalin ke clipboard!
        </div>
      )}

      {/* Coin Unlock Modal */}
      {unlockTarget && (
        <CoinUnlockModal
          isOpen={true}
          onClose={() => setUnlockTarget(null)}
          requiredForEpisode={{
            episodeTitle: `Episode ${unlockTarget.episodeNumber}: ${unlockTarget.title}`,
            cost: unlockTarget.costCoins,
            onUnlock: () => {
              unlockEpisode(unlockTarget.id, unlockTarget.costCoins);
              const idx = drama.episodes.findIndex(e => e.id === unlockTarget.id);
              if (idx !== -1) playVerticalReel(drama, idx);
              setUnlockTarget(null);
            }
          }}
        />
      )}

      {/* Tip Creator Modal */}
      {isTipModalOpen && (
        <TipCreatorModal
          drama={drama}
          isOpen={isTipModalOpen}
          onClose={() => setIsTipModalOpen(false)}
        />
      )}
    </div>
  );
};
