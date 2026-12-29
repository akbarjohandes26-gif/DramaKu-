import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  X,
  MessageSquare,
  Crown,
  Heart,
  Bookmark,
  Sparkles,
  Send,
  Star,
  Film,
  Gift,
  AlertCircle,
  RefreshCw,
  Share2,
  Check
} from 'lucide-react';
import { useDrama } from '../context/DramaContext';
import { useFinance } from '../context/FinanceContext';
import { getEmbedVideoInfo } from '../utils/videoStorage';
import { DanmakuOverlay } from './DanmakuOverlay';
import { InteractiveChoiceModal } from './InteractiveChoiceModal';
import { CoinUnlockModal } from './CoinUnlockModal';
import { TipCreatorModal } from './TipCreatorModal';
import { Episode } from '../types/drama';

export const VideoPlayerModal: React.FC = () => {
  const {
    currentDrama,
    currentEpisode,
    setCurrentEpisode,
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
    isLiked,
    addReviewToDrama,
    resumeTarget,
    clearResumeTarget,
    updateWatchProgress
  } = useDrama();

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastSavedProgressRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(120);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [subtitleLang, setSubtitleLang] = useState<'id' | 'en' | 'ko' | 'off'>('id');
  const [videoQuality, setVideoQuality] = useState('1080p');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [activeTab, setActiveTab] = useState<'episodes' | 'cast' | 'reviews'>('episodes');

  // Danmaku input
  const [danmakuInput, setDanmakuInput] = useState('');
  const [selectedColor, setSelectedColor] = useState('#ffd666');

  // Interactive Story Branching
  const [activeChoiceModal, setActiveChoiceModal] = useState(false);
  const [choiceShownForEp, setChoiceShownForEp] = useState<string | null>(null);

  // Coin Unlock Modal
  const [unlockTarget, setUnlockTarget] = useState<Episode | null>(null);

  // Creator Tip Modal & Watch-to-earn
  const { recordEpisodeWatch, recordMissionEvent } = useFinance();
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [hasRecordedWatch, setHasRecordedWatch] = useState(false);
  const [sharedNotice, setSharedNotice] = useState(false);

  // Review form
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');

  // Fallback simulation timer if video tag stalls or fails
  const [fallbackMode, setFallbackMode] = useState(false);
  const [videoErrorMsg, setVideoErrorMsg] = useState<string>('');
  const [autoplayMutedNotice, setAutoplayMutedNotice] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  // Reset player error/fallback state whenever episode or video URL changes
  useEffect(() => {
    setFallbackMode(false);
    setVideoErrorMsg('');
    setAutoplayMutedNotice(false);
    setCurrentTime(0);
    setHasRecordedWatch(false);
    setIsPlaying(true);
    lastSavedProgressRef.current = 0;
  }, [currentEpisode?.id, currentEpisode?.videoUrl]);

  const flushWatchProgress = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || !currentDrama || !currentEpisode) return;
    if (Number.isFinite(vid.currentTime) && Number.isFinite(vid.duration) && vid.duration > 0) {
      updateWatchProgress(currentDrama.id, currentEpisode.id, vid.currentTime, vid.duration);
    }
  }, [currentDrama, currentEpisode, updateWatchProgress]);

  const handleClosePlayer = useCallback(() => {
    flushWatchProgress();
    closeAllPlayers();
  }, [flushWatchProgress, closeAllPlayers]);

  // Hide controls after inactivity
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
      }
    }, 3500);
  };

  // Switch episode
  const handleSelectEpisode = useCallback((ep: Episode) => {
    if (ep.isVip && !unlockedEpisodes.includes(ep.id)) {
      setUnlockTarget(ep);
      return;
    }
    setCurrentEpisode(ep);
    setCurrentTime(0);
    setIsPlaying(true);
    setChoiceShownForEp(null);
    setActiveChoiceModal(false);
  }, [unlockedEpisodes, setCurrentEpisode]);

  // Next episode
  const handleNextEpisode = useCallback(() => {
    if (!currentDrama || !currentEpisode) return;
    const currentIdx = currentDrama.episodes.findIndex(e => e.id === currentEpisode.id);
    if (currentIdx !== -1 && currentIdx + 1 < currentDrama.episodes.length) {
      handleSelectEpisode(currentDrama.episodes[currentIdx + 1]);
    }
  }, [currentDrama, currentEpisode, handleSelectEpisode]);

  // Video event handlers
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const cur = videoRef.current.currentTime;
      setCurrentTime(cur);
      if (videoRef.current.duration && !isNaN(videoRef.current.duration)) {
        const dur = videoRef.current.duration;
        setDuration(dur);
        if (currentDrama && currentEpisode && Math.abs(cur - lastSavedProgressRef.current) >= 5) {
          lastSavedProgressRef.current = cur;
          updateWatchProgress(currentDrama.id, currentEpisode.id, cur, dur);
        }
      }

      // Record watch-to-earn mission progress after watching 5 seconds
      if (cur > 5 && !hasRecordedWatch) {
        setHasRecordedWatch(true);
        recordEpisodeWatch();
      }

      // Check if episode has interactive choice and triggers at ~50%
      if (
        currentEpisode?.choices &&
        cur > (videoRef.current.duration || 100) * 0.45 &&
        choiceShownForEp !== currentEpisode.id
      ) {
        setChoiceShownForEp(currentEpisode.id);
        setActiveChoiceModal(true);
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const handleVideoLoaded = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setVideoErrorMsg('');
    const resolvedDur =
      Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : currentEpisode?.durationSec || 120;
    setDuration(resolvedDur);
    if (
      resumeTarget &&
      currentDrama &&
      currentEpisode &&
      resumeTarget.dramaId === currentDrama.id &&
      resumeTarget.episodeId === currentEpisode.id &&
      resumeTarget.progressSec > 2
    ) {
      const seekTo = Math.min(resumeTarget.progressSec, Math.max(0, resolvedDur - 2));
      vid.currentTime = seekTo;
      setCurrentTime(seekTo);
      lastSavedProgressRef.current = seekTo;
      clearResumeTarget();
    }
    vid.playbackRate = playbackSpeed;
    vid.muted = isMuted;
    vid.volume = isMuted ? 0 : volume;
    vid
      .play()
      .then(() => {
        setIsPlaying(true);
        setAutoplayMutedNotice(false);
      })
      .catch(() => {
        // Retry muted autoplay if browser blocked autoplay with sound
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
      currentEpisode?.isUserUploaded
        ? 'Video tidak dapat diputar oleh browser (format file tidak didukung seperti .mkv/HEVC, tautan diblokir CORS, atau file sudah dihapus). Gunakan MP4 (H.264), WebM, atau tautan YouTube.'
        : 'Stream video gagal dimuat. Menampilkan mode pratinjau interaktif.'
    );
  };

  // Fallback ticker when video is simulating
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (fallbackMode && isPlaying) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          const next = prev + 1 * playbackSpeed;
          if (next >= duration) {
            handleNextEpisode();
            return 0;
          }
          if (
            currentEpisode?.choices &&
            next > duration * 0.45 &&
            choiceShownForEp !== currentEpisode?.id
          ) {
            setChoiceShownForEp(currentEpisode.id);
            setActiveChoiceModal(true);
            setIsPlaying(false);
          }
          return next;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [fallbackMode, isPlaying, duration, playbackSpeed, currentEpisode, choiceShownForEp, handleNextEpisode]);

  // Play/pause
  const togglePlay = () => {
    if (videoRef.current && !fallbackMode) {
      if (isPlaying) {
        videoRef.current.pause();
        flushWatchProgress();
        setIsPlaying(false);
      } else {
        videoRef.current
          .play()
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {
            setIsPlaying(false);
          });
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const skipTime = (delta: number) => {
    if (videoRef.current && !fallbackMode) {
      const next = Math.max(0, Math.min(duration, videoRef.current.currentTime + delta));
      videoRef.current.currentTime = next;
      setCurrentTime(next);
    } else {
      setCurrentTime(prev => Math.max(0, Math.min(duration, prev + delta)));
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (videoRef.current && !fallbackMode) {
      videoRef.current.currentTime = val;
    }
  };

  const toggleMute = () => {
    if (videoRef.current && !fallbackMode) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted(!isMuted);
    if (isMuted) setAutoplayMutedNotice(false);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current && !fallbackMode) {
      videoRef.current.volume = val;
    }
  };

  const handleSpeedChange = () => {
    const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
    const curIdx = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(curIdx + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    if (videoRef.current && !fallbackMode) {
      videoRef.current.playbackRate = nextSpeed;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Danmaku submit
  const handleSendDanmaku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!danmakuInput.trim() || !currentEpisode) return;
    postDanmaku(currentEpisode.id, danmakuInput.trim(), selectedColor);
    setDanmakuInput('');
  };

  const handleQuickReaction = (text: string) => {
    if (!currentEpisode) return;
    postDanmaku(currentEpisode.id, text, selectedColor);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDrama || !newReviewText.trim()) return;
    addReviewToDrama(currentDrama.id, newReviewRating, newReviewText.trim());
    recordMissionEvent('m3');
    setNewReviewText('');
  };

  const handleShareCurrentDrama = async () => {
    if (!currentDrama) return;
    const shareUrl = `${window.location.origin}/?drama=${encodeURIComponent(currentDrama.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: currentDrama.title,
          text: currentDrama.synopsis.slice(0, 120),
          url: shareUrl
        });
      } else {
        await navigator.clipboard?.writeText(`Nonton "${currentDrama.title}" di Dramaku: ${shareUrl}`);
      }
    } catch {
      // User dismissed share or clipboard restricted
    }
    recordMissionEvent('m4');
    setSharedNotice(true);
    setTimeout(() => setSharedNotice(false), 2500);
  };

  if (!currentDrama || !currentEpisode) return null;

  // Combine built-in danmaku and user posted danmaku
  const activeDanmakuList = [
    ...(currentEpisode.danmaku || []),
    ...(userDanmakuList[currentEpisode.id] || [])
  ];
  const embedInfo = getEmbedVideoInfo(currentEpisode.videoUrl || '');
  const isMissingLocalUpload = Boolean(currentEpisode.isUserUploaded && !currentEpisode.videoUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col backdrop-blur-xl select-none">
      {/* Top Header */}
      <div className="h-14 bg-neutral-950/80 border-b border-neutral-800/80 px-4 flex items-center justify-between z-30">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-rose-600/20 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" />
          </div>
          <div className="truncate">
            <h2 className="text-white font-bold text-sm sm:text-base truncate flex items-center gap-2">
              <span>{currentDrama.title}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-normal">
                Ep {currentEpisode.episodeNumber}: {currentEpisode.title}
              </span>
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => toggleWatchlist(currentDrama.id)}
            className={`p-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all ${
              isWatchlisted(currentDrama.id)
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                : 'bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300'
            }`}
            title="Simpan ke Daftar Tontonan"
          >
            <Bookmark className={`w-4 h-4 ${isWatchlisted(currentDrama.id) ? 'fill-rose-400' : ''}`} />
            <span className="hidden sm:inline">
              {isWatchlisted(currentDrama.id) ? 'Tersimpan' : 'Koleksi'}
            </span>
          </button>

          <button
            onClick={() => toggleLike(currentDrama.id)}
            className={`p-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all ${
              isLiked(currentDrama.id)
                ? 'bg-rose-500 text-white'
                : 'bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300'
            }`}
            title="Sukai Drama"
          >
            <Heart className={`w-4 h-4 ${isLiked(currentDrama.id) ? 'fill-white' : ''}`} />
            <span className="hidden sm:inline">{isLiked(currentDrama.id) ? 'Disukai' : 'Suka'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareCurrentDrama()}
            className="p-2 rounded-xl text-xs font-medium flex items-center gap-1.5 bg-neutral-800/80 hover:bg-neutral-700 text-sky-300 transition-all"
            title="Bagikan Drama"
          >
            {sharedNotice ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{sharedNotice ? 'Dibagikan' : 'Bagikan'}</span>
          </button>

          <button
            onClick={() => setIsTipModalOpen(true)}
            className="p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-linear-to-r from-amber-600 to-rose-600 hover:opacity-90 text-white transition-all shadow-sm"
            title="Kirim Tip / Saweran untuk Penulis & Kreator Drama"
          >
            <Gift className="w-4 h-4" />
            <span className="hidden sm:inline">Sawer Penulis</span>
          </button>

          <button
            onClick={handleClosePlayer}
            className="p-2 rounded-xl bg-neutral-800/80 hover:bg-rose-600/80 text-neutral-300 hover:text-white transition-all ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content: Video Screen + Sidebar */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Video Player Container */}
        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          className="flex-1 bg-black relative flex items-center justify-center overflow-hidden group min-h-[300px]"
        >
          {/* Danmaku Layer */}
          <DanmakuOverlay
            comments={activeDanmakuList}
            currentTime={currentTime}
            isEnabled={isDanmakuEnabled}
          />

          {/* Video, Embed Iframe, or Fallback Cinematic Scene */}
          {embedInfo ? (
            <iframe
              key={`${currentEpisode.id}:${embedInfo.embedUrl}`}
              src={embedInfo.embedUrl}
              title={currentEpisode.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="w-full h-full border-0 z-10"
            />
          ) : !fallbackMode && currentEpisode.videoUrl ? (
            <>
              <video
                key={`${currentEpisode.id}:${currentEpisode.videoUrl}:${retryNonce}`}
                ref={videoRef}
                src={currentEpisode.videoUrl}
                poster={currentEpisode.thumbnail || undefined}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleVideoLoaded}
                onEnded={handleNextEpisode}
                onError={handleVideoError}
                preload="auto"
                playsInline
                className="w-full h-full object-contain cursor-pointer"
                onClick={togglePlay}
              />
              {autoplayMutedNotice && isMuted && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    toggleMute();
                  }}
                  className="absolute top-4 left-4 z-30 px-3 py-1.5 rounded-full bg-black/75 hover:bg-black border border-amber-500/50 text-amber-300 text-xs font-bold flex items-center gap-1.5 shadow-lg"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Ketuk untuk Aktifkan Suara</span>
                </button>
              )}
            </>
          ) : (
            <div
              onClick={togglePlay}
              className="w-full h-full relative cursor-pointer flex items-center justify-center overflow-hidden bg-radial from-neutral-900 via-neutral-950 to-black"
            >
              {currentEpisode.thumbnail && (
                <img
                  src={currentEpisode.thumbnail}
                  alt={currentEpisode.title}
                  className="absolute inset-0 w-full h-full object-cover opacity-40 blur-xs scale-105 transition-all duration-1000"
                />
              )}
              <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-black/60" />

              <div className="relative z-10 text-center max-w-lg px-6">
                <span className="inline-block px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold mb-3 tracking-wide">
                  {isMissingLocalUpload
                    ? 'Video Tersimpan di Perangkat Pengupload'
                    : videoErrorMsg
                    ? 'Kendala Pemutaran Video'
                    : `Pemutar Cinema Interaktif • Ep ${currentEpisode.episodeNumber}`}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white drop-shadow-md mb-2">
                  {currentEpisode.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 line-clamp-2 mb-4">
                  {currentEpisode.synopsis}
                </p>

                {(isMissingLocalUpload || videoErrorMsg) && (
                  <div className="mb-4 p-3 rounded-xl bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs flex flex-col items-center gap-2">
                    <div className="flex items-start gap-2 text-left">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        {isMissingLocalUpload
                          ? 'File video episode ini belum tersedia di perangkat/cloud ini. Upload ulang setelah Firebase Storage aktif, atau tempel tautan MP4/YouTube.'
                          : videoErrorMsg}
                      </span>
                    </div>
                    {currentEpisode.videoUrl && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setFallbackMode(false);
                          setVideoErrorMsg('');
                          setRetryNonce(n => n + 1);
                        }}
                        className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/40 text-amber-200 font-bold text-[11px] flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Coba Muat Ulang Video</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Animated Pulsing Soundwave Visualizer */}
                <div className="flex items-center justify-center gap-1.5 h-8">
                  {[40, 70, 95, 60, 80, 45, 90, 65, 30, 85, 50, 75].map((height, i) => (
                    <span
                      key={i}
                      style={{
                        height: isPlaying ? `${height}%` : '20%',
                        transition: 'height 0.25s ease'
                      }}
                      className="w-1 rounded-full bg-linear-to-t from-rose-500 to-amber-400"
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Subtitles Overlay (hidden for embeds so native player UI stays clean) */}
          {!embedInfo && subtitleLang !== 'off' && (
            <div className="absolute bottom-20 left-0 right-0 text-center pointer-events-none z-20 px-4">
              <span className="inline-block bg-black/75 backdrop-blur-md px-4 py-1.5 rounded-lg text-white font-medium text-sm sm:text-base border border-neutral-700/50 shadow-lg">
                {subtitleLang === 'id' && (
                  <span>[Subtitle ID] {currentEpisode.title}: &quot;{currentEpisode.synopsis.slice(0, 70)}...&quot;</span>
                )}
                {subtitleLang === 'en' && (
                  <span>[Sub EN] &quot;I will never forgive what your family did to me!&quot;</span>
                )}
                {subtitleLang === 'ko' && (
                  <span>[한국어] &quot;당신이 나에게 한 짓을 절대 용서하지 않을 거야.&quot;</span>
                )}
              </span>
            </div>
          )}

          {/* Interactive Choice Modal when trigger hit */}
          {activeChoiceModal && currentEpisode.choices && (
            <InteractiveChoiceModal
              choice={currentEpisode.choices}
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

          {/* Big Center Play/Pause button on pause */}
          {!embedInfo && !isPlaying && !activeChoiceModal && (
            <button
              onClick={togglePlay}
              className="absolute z-30 p-5 rounded-full bg-rose-600/90 hover:bg-rose-500 text-white shadow-2xl backdrop-blur-sm transition-transform hover:scale-110"
            >
              <Play className="w-10 h-10 fill-white translate-x-0.5" />
            </button>
          )}

          {/* On-screen Video Controls Bar (hidden for embed iframes) */}
          {!embedInfo && (
          <div
            className={`absolute bottom-0 left-0 right-0 bg-linear-to-t from-black via-black/80 to-transparent p-4 transition-opacity duration-300 z-30 ${
              showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Scrubber timeline */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-mono text-neutral-300 w-12 text-right">
                {formatTime(currentTime)}
              </span>
              <div className="relative flex-1 group">
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-rose-500 focus:outline-none"
                />
              </div>
              <span className="text-xs font-mono text-neutral-400 w-12">
                {formatTime(duration)}
              </span>
            </div>

            {/* Bottom Controls Row */}
            <div className="flex items-center justify-between text-white flex-wrap gap-2">
              {/* Left: Playback & Volume */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  onClick={togglePlay}
                  className="p-2 rounded-lg hover:bg-white/10 text-white transition-colors"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
                </button>

                <button
                  onClick={() => skipTime(-10)}
                  className="p-2 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                  title="Mundur 10 detik"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  onClick={() => skipTime(10)}
                  className="p-2 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                  title="Maju 10 detik"
                >
                  <RotateCw className="w-4 h-4" />
                </button>

                {/* Volume */}
                <div className="flex items-center gap-1.5 ml-1">
                  <button
                    onClick={toggleMute}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-rose-500 hidden sm:inline-block"
                  />
                </div>
              </div>

              {/* Right: Barrage, Speed, Subtitle, Fullscreen */}
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs">
                {/* Danmaku Toggle */}
                <button
                  onClick={toggleDanmaku}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                    isDanmakuEnabled
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-neutral-800 text-neutral-400 hover:text-white'
                  }`}
                  title="Nyalakan/Matikan Komentar Layar"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Peluru Chat</span>
                </button>

                {/* Playback Speed */}
                <button
                  onClick={handleSpeedChange}
                  className="px-2 py-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 font-mono text-neutral-200 transition-colors"
                >
                  {playbackSpeed}x
                </button>

                {/* Subtitles */}
                <select
                  value={subtitleLang}
                  onChange={e => setSubtitleLang(e.target.value as 'id' | 'en' | 'ko' | 'off')}
                  className="bg-neutral-800 text-neutral-200 rounded-lg px-2 py-1.5 text-xs border border-neutral-700 focus:outline-none"
                >
                  <option value="id">Sub: Indo</option>
                  <option value="en">Sub: English</option>
                  <option value="ko">Sub: 한국어</option>
                  <option value="off">Sub: Tutup</option>
                </select>

                {/* Quality */}
                <select
                  value={videoQuality}
                  onChange={e => setVideoQuality(e.target.value)}
                  className="bg-neutral-800 text-neutral-200 rounded-lg px-2 py-1.5 text-xs border border-neutral-700 focus:outline-none hidden sm:block"
                >
                  <option value="1080p">1080p HD</option>
                  <option value="720p">720p</option>
                  <option value="480p">480p Hemat</option>
                </select>

                {/* Fullscreen */}
                <button
                  onClick={toggleFullscreen}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-300 hover:text-white transition-colors"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Danmaku Post Quick Bar */}
            <div className="mt-3 pt-2.5 border-t border-neutral-800/80 flex items-center gap-2">
              <div className="flex items-center gap-1 overflow-x-auto py-0.5 scrollbar-none hidden md:flex">
                <span className="text-[11px] text-neutral-400 mr-1 font-medium">Reaksi:</span>
                {[
                  { text: '🔥 Gregetan parah!', label: '🔥 Greget' },
                  { text: '😭 Baper banget scene ini', label: '😭 Baper' },
                  { text: '👑 Savage banget ratuku!!', label: '👑 Savage' },
                  { text: '😱 Plot twist gak nyangka!', label: '😱 Kaget' },
                  { text: '🤣 Puas bgt liatnya wkwk', label: '🤣 Ngakak' }
                ].map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickReaction(item.text)}
                    className="px-2 py-1 rounded-full bg-neutral-800/90 hover:bg-neutral-700 text-neutral-300 hover:text-white text-[11px] whitespace-nowrap transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendDanmaku} className="flex-1 flex items-center gap-2 ml-auto max-w-md">
                <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-700 rounded-xl px-2.5 py-1.5 flex-1">
                  {/* Color picker */}
                  <div className="flex items-center gap-1 pr-2 border-r border-neutral-700">
                    {['#ffffff', '#ffd666', '#ff4d4f', '#69c0ff', '#b37feb'].map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-3.5 h-3.5 rounded-full transition-transform ${
                          selectedColor === c ? 'scale-125 ring-1 ring-white' : 'opacity-70'
                        }`}
                      />
                    ))}
                  </div>

                  <input
                    type="text"
                    value={danmakuInput}
                    onChange={e => setDanmakuInput(e.target.value)}
                    placeholder="Kirim komentar melayang di layar..."
                    className="bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none flex-1 ml-2"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!danmakuInput.trim()}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </form>
            </div>
          </div>
          )}
        </div>

        {/* Right Sidebar: Episodes, Cast & Reviews */}
        <div className="w-full lg:w-96 bg-neutral-900/95 border-t lg:border-t-0 lg:border-l border-neutral-800 flex flex-col h-64 sm:h-80 lg:h-auto overflow-hidden">
          {/* Tabs */}
          <div className="flex items-center border-b border-neutral-800 bg-neutral-950/60 p-1 text-xs">
            <button
              onClick={() => setActiveTab('episodes')}
              className={`flex-1 py-2.5 rounded-lg font-semibold transition-all ${
                activeTab === 'episodes'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Episode ({currentDrama.episodes.length})
            </button>
            <button
              onClick={() => setActiveTab('cast')}
              className={`flex-1 py-2.5 rounded-lg font-semibold transition-all ${
                activeTab === 'cast'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Pemeran & Info
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex-1 py-2.5 rounded-lg font-semibold transition-all ${
                activeTab === 'reviews'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Ulasan ({currentDrama.reviews.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {activeTab === 'episodes' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-neutral-400 mb-2">
                  <span>Daftar Putar Seri</span>
                  <span className="text-rose-400 font-medium">
                    {currentDrama.status === 'Tamat' ? '✓ Lengkap' : 'Update Tiap Hari'}
                  </span>
                </div>

                {currentDrama.episodes.map(ep => {
                  const isCurrent = ep.id === currentEpisode.id;
                  const isLocked = ep.isVip && !unlockedEpisodes.includes(ep.id);

                  return (
                    <motion.div
                      key={ep.id}
                      whileHover={{ x: 3 }}
                      onClick={() => handleSelectEpisode(ep)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 relative ${
                        isCurrent
                          ? 'bg-rose-950/40 border-rose-500/70 shadow-md shadow-rose-950/30'
                          : 'bg-neutral-800/50 hover:bg-neutral-800 border-neutral-700/50'
                      }`}
                    >
                      {/* Thumbnail with overlay status */}
                      <div className="w-20 h-14 rounded-lg overflow-hidden relative shrink-0 bg-neutral-900">
                        {ep.thumbnail && (
                          <img
                            src={ep.thumbnail}
                            alt={ep.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <span className="absolute bottom-1 right-1 text-[10px] bg-black/80 px-1 rounded text-neutral-200 font-mono">
                          {ep.duration}
                        </span>
                        {isCurrent && (
                          <div className="absolute inset-0 bg-rose-600/40 flex items-center justify-center">
                            <Play className="w-5 h-5 text-white fill-white" />
                          </div>
                        )}
                        {isLocked && (
                          <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-amber-400">
                            <Crown className="w-5 h-5 fill-amber-400" />
                          </div>
                        )}
                      </div>

                      {/* Episode details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-bold ${
                              isCurrent ? 'text-rose-400' : 'text-neutral-200'
                            }`}
                          >
                            Ep {ep.episodeNumber}
                          </span>
                          {ep.isVip && (
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                isLocked
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                  : 'bg-emerald-500/20 text-emerald-400'
                              }`}
                            >
                              {isLocked ? `${ep.costCoins} Koin` : 'VIP Terbuka'}
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-medium text-neutral-200 truncate mt-0.5">
                          {ep.title}
                        </h4>
                        <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                          {ep.synopsis}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {activeTab === 'cast' && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2">
                    Sinopsis Drama
                  </h4>
                  <p className="text-xs text-neutral-300 leading-relaxed bg-neutral-800/40 p-3 rounded-xl border border-neutral-700/50">
                    {currentDrama.synopsis}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2">
                    Pemeran Utama
                  </h4>
                  <div className="space-y-2.5">
                    {currentDrama.cast.map((actor, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 bg-neutral-800/30 p-2.5 rounded-xl border border-neutral-700/40"
                      >
                        <img
                          src={actor.avatar}
                          alt={actor.name}
                          className="w-10 h-10 rounded-full object-cover border border-rose-500/30"
                        />
                        <div>
                          <h5 className="text-xs font-bold text-white">{actor.name}</h5>
                          <p className="text-[11px] text-rose-300">{actor.role}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-neutral-800/30 p-3 rounded-xl border border-neutral-700/40 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Total Penonton:</span>
                    <span className="text-white font-semibold">{currentDrama.views} Views</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Tahun Rilis:</span>
                    <span className="text-white font-semibold">{currentDrama.releaseYear}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Asal Negara:</span>
                    <span className="text-white font-semibold">{currentDrama.country}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-4">
                {/* Submit review */}
                <form
                  onSubmit={handleReviewSubmit}
                  className="bg-neutral-800/50 border border-neutral-700/60 p-3 rounded-xl space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Beri Nilai Drama:</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReviewRating(star)}
                          className="p-0.5 text-amber-400 hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= newReviewRating ? 'fill-amber-400' : 'text-neutral-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={newReviewText}
                    onChange={e => setNewReviewText(e.target.value)}
                    placeholder="Tulis ulasan dan pendapatmu tentang drama ini..."
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                  />
                  <button
                    type="submit"
                    disabled={!newReviewText.trim()}
                    className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-semibold transition-all"
                  >
                    Kirim Ulasan Penonton
                  </button>
                </form>

                {/* Review list */}
                <div className="space-y-2.5">
                  {currentDrama.reviews.map(rev => (
                    <div
                      key={rev.id}
                      className="bg-neutral-800/30 border border-neutral-700/40 p-3 rounded-xl text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img
                            src={rev.userAvatar}
                            alt={rev.userName}
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="font-semibold text-neutral-200">{rev.userName}</span>
                        </div>
                        <div className="flex items-center gap-0.5 text-amber-400">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span className="font-bold text-[11px]">{rev.rating}</span>
                        </div>
                      </div>
                      <p className="text-neutral-300 text-[11px] leading-relaxed">
                        {rev.comment}
                      </p>
                      <div className="flex items-center justify-between text-[10px] text-neutral-500 pt-1">
                        <span>{rev.date}</span>
                        <span>{rev.likes} menyukai ulasan ini</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Coin Unlock Modal if user tries to open VIP episode */}
      {unlockTarget && (
        <CoinUnlockModal
          isOpen={true}
          onClose={() => setUnlockTarget(null)}
          requiredForEpisode={{
            episodeTitle: `Episode ${unlockTarget.episodeNumber}: ${unlockTarget.title}`,
            cost: unlockTarget.costCoins,
            onUnlock: () => {
              unlockEpisode(unlockTarget.id, unlockTarget.costCoins);
              setCurrentEpisode(unlockTarget);
              setUnlockTarget(null);
            }
          }}
        />
      )}

      {/* Tip Creator Modal */}
      {isTipModalOpen && currentDrama && (
        <TipCreatorModal
          drama={currentDrama}
          isOpen={isTipModalOpen}
          onClose={() => setIsTipModalOpen(false)}
        />
      )}
    </div>
  );
};
