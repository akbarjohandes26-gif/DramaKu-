import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Flame,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Star,
  Sparkles
} from 'lucide-react';
import { Drama } from '../types/drama';
import { useDrama } from '../context/DramaContext';

interface HeroBannerProps {
  featuredDramas: Drama[];
  onOpenDetails: (drama: Drama) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  featuredDramas,
  onOpenDetails
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { playCinemaDrama, playVerticalReel, toggleWatchlist, isWatchlisted } = useDrama();

  // Auto rotate every 8 seconds if not interacted
  useEffect(() => {
    if (featuredDramas.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % featuredDramas.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [featuredDramas.length]);

  if (!featuredDramas || featuredDramas.length === 0) return null;

  const drama = featuredDramas[currentIndex] || featuredDramas[0];
  const isSaved = isWatchlisted(drama.id);

  const handlePrev = () => {
    setCurrentIndex(prev => (prev === 0 ? featuredDramas.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex(prev => (prev + 1) % featuredDramas.length);
  };

  return (
    <div className="relative w-full h-[480px] sm:h-[540px] lg:h-[600px] overflow-hidden bg-neutral-950 select-none">
      <AnimatePresence mode="wait">
        <motion.div
          key={drama.id}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.7 }}
          className="absolute inset-0"
        >
          {/* Backdrop Image */}
          <img
            src={drama.backdropUrl}
            alt={drama.title}
            className="w-full h-full object-cover object-center"
          />

          {/* Cinematic Gradient Overlays: Bottom fade to dark, Left fade for typography readability */}
          <div className="absolute inset-0 bg-linear-to-t from-neutral-950 via-neutral-950/60 to-transparent" />
          <div className="absolute inset-0 bg-linear-to-r from-neutral-950 via-neutral-950/80 to-transparent w-full md:w-3/4" />
          <div className="absolute inset-0 bg-radial from-transparent via-neutral-950/30 to-neutral-950/80" />
        </motion.div>
      </AnimatePresence>

      {/* Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-12 sm:pb-16">
        <div className="max-w-2xl space-y-4">
          {/* Badges Row */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {drama.isTop10 && (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-linear-to-r from-rose-600 to-amber-500 text-white font-black tracking-wide shadow-md">
                <Flame className="w-3.5 h-3.5 fill-white" />
                TOP #{drama.isTop10} HARI INI
              </span>
            )}
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
              <Sparkles className="w-3 h-3" /> {drama.matchScore}% Cocok
            </span>
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
              <Star className="w-3 h-3 fill-amber-400" /> {drama.rating}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-neutral-800/80 text-neutral-300 font-medium">
              {drama.releaseYear}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-neutral-800/80 text-neutral-300 font-medium">
              {drama.totalEpisodes} Episode ({drama.status})
            </span>
          </div>

          {/* Title & Tagline */}
          <div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-none drop-shadow-md">
              {drama.title}
            </h1>
            {drama.originalTitle && (
              <p className="text-xs sm:text-sm font-semibold text-rose-400/90 tracking-wider uppercase mt-1">
                {drama.originalTitle}
              </p>
            )}
          </div>

          {/* Hook & Synopsis */}
          <p className="text-xs sm:text-sm text-neutral-300 line-clamp-3 leading-relaxed font-normal max-w-xl drop-shadow-sm">
            {drama.synopsis}
          </p>

          {/* Genre Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {drama.genres.map(g => (
              <span
                key={g}
                className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-neutral-900/80 text-neutral-300 border border-neutral-800 backdrop-blur-xs"
              >
                {g}
              </span>
            ))}
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => playCinemaDrama(drama)}
              className="px-5 py-3 rounded-2xl bg-linear-to-r from-rose-600 via-rose-500 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-bold text-sm shadow-xl shadow-rose-600/30 flex items-center gap-2 hover:scale-105 active:scale-95 transition-all"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Nonton Episode 1</span>
            </button>

            <button
              onClick={() => playVerticalReel(drama, 0)}
              className="px-4 py-3 rounded-2xl bg-neutral-900/90 hover:bg-neutral-800 text-neutral-200 hover:text-white border border-neutral-700/80 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all backdrop-blur-md"
              title="Tonton dalam mode layar vertikal seperti ReelShort / TikTok"
            >
              <Flame className="w-4 h-4 text-rose-500 fill-rose-500" />
              <span>Mode Reel FYP (9:16)</span>
            </button>

            <button
              onClick={() => toggleWatchlist(drama.id)}
              className={`p-3 rounded-2xl border transition-all ${
                isSaved
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-neutral-900/80 text-neutral-300 hover:text-white border-neutral-800 hover:bg-neutral-800'
              }`}
              title="Simpan ke Daftar Tontonan"
            >
              {isSaved ? <Check className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
            </button>

            <button
              onClick={() => onOpenDetails(drama)}
              className="p-3 rounded-2xl bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-all"
              title="Lihat Daftar Episode Lengkap"
            >
              <Info className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Carousel Navigation Arrows */}
      <div className="absolute right-4 bottom-8 z-20 hidden sm:flex items-center gap-2">
        <button
          onClick={handlePrev}
          className="p-2.5 rounded-full bg-neutral-900/80 hover:bg-neutral-800 text-white border border-neutral-700/60 backdrop-blur-md transition-all"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={handleNext}
          className="p-2.5 rounded-full bg-neutral-900/80 hover:bg-neutral-800 text-white border border-neutral-700/60 backdrop-blur-md transition-all"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Dots Indicator */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-4 z-20 flex items-center gap-1.5">
        {featuredDramas.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`h-1.5 rounded-full transition-all ${
              idx === currentIndex
                ? 'w-6 bg-rose-500'
                : 'w-1.5 bg-neutral-600 hover:bg-neutral-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
