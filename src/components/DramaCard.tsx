import React from 'react';
import { motion } from 'motion/react';
import { Play, Flame, Star, Bookmark, Check, Eye } from 'lucide-react';
import { Drama } from '../types/drama';
import { useDrama } from '../context/DramaContext';

interface DramaCardProps {
  drama: Drama;
  onOpenDetails?: (drama: Drama) => void;
  priorityRank?: number;
}

export const DramaCard: React.FC<DramaCardProps> = ({
  drama,
  onOpenDetails,
  priorityRank
}) => {
  const { playCinemaDrama, playVerticalReel, toggleWatchlist, isWatchlisted } = useDrama();
  const isSaved = isWatchlisted(drama.id);

  const getCategoryLabel = () => {
    switch (drama.category) {
      case 'short_vertical':
        return 'Short Reel';
      case 'kdrama':
        return 'K-Drama';
      case 'cdrama':
        return 'C-Drama';
      case 'indonesia':
        return 'Sinetron Indo';
      default:
        return 'Drama';
    }
  };

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col bg-neutral-900/60 rounded-2xl overflow-hidden border border-neutral-800/80 hover:border-rose-500/50 shadow-lg hover:shadow-2xl hover:shadow-rose-950/20 transition-all select-none"
    >
      {/* Poster Image Container */}
      <div
        onClick={() => playCinemaDrama(drama)}
        className="relative aspect-3/4 sm:aspect-2/3 w-full overflow-hidden bg-neutral-950 cursor-pointer"
      >
        <img
          src={drama.posterUrl}
          alt={drama.title}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-500"
        />

        {/* Gradient dark vignette */}
        <div className="absolute inset-0 bg-linear-to-t from-neutral-950 via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
          {priorityRank !== undefined ? (
            <span className="w-7 h-7 rounded-lg bg-linear-to-br from-amber-400 to-rose-600 text-white font-black text-xs flex items-center justify-center shadow-md">
              {priorityRank}
            </span>
          ) : drama.isTop10 ? (
            <span className="px-2 py-0.5 rounded-md bg-linear-to-r from-rose-600 to-amber-500 text-white font-black text-[10px] tracking-wider uppercase shadow-md flex items-center gap-1">
              <Flame className="w-3 h-3 fill-white" /> Top {drama.isTop10}
            </span>
          ) : drama.isUserUploaded ? (
            <span className="px-2 py-0.5 rounded-md bg-purple-600/90 backdrop-blur-md text-white font-bold text-[10px] border border-purple-400/50 shadow-md">
              Upload Kamu
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-neutral-900/85 backdrop-blur-md text-neutral-300 font-semibold text-[10px] border border-neutral-700">
              {getCategoryLabel()}
            </span>
          )}

          <span className="px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-amber-400 font-bold text-[10px] flex items-center gap-0.5">
            <Star className="w-3 h-3 fill-amber-400" />
            {drama.rating}
          </span>
        </div>

        {/* Hover Action Overlay */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-3 text-center">
          <button
            onClick={e => {
              e.stopPropagation();
              playCinemaDrama(drama);
            }}
            className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-xl shadow-rose-600/40 hover:scale-110 active:scale-95 transition-all"
            title="Nonton Sekarang"
          >
            <Play className="w-5 h-5 fill-white translate-x-0.5" />
          </button>

          <div className="flex items-center gap-1.5 mt-2">
            <button
              onClick={e => {
                e.stopPropagation();
                playVerticalReel(drama, 0);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-rose-400 text-[11px] font-bold flex items-center gap-1 border border-neutral-700"
              title="Mode FYP Vertikal"
            >
              <Flame className="w-3.5 h-3.5 fill-rose-500" />
              <span>FYP Reel</span>
            </button>

            <button
              onClick={e => {
                e.stopPropagation();
                toggleWatchlist(drama.id);
              }}
              className={`p-1.5 rounded-xl border text-[11px] font-medium transition-all ${
                isSaved
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-neutral-800 text-neutral-300 hover:text-white border-neutral-700'
              }`}
              title="Koleksi"
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Bottom thumbnail tag */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-neutral-300 font-medium">
          <span className="px-1.5 py-0.5 rounded bg-neutral-900/80 backdrop-blur-xs text-[10px] text-neutral-300">
            {drama.totalEpisodes} Ep • {drama.status}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-neutral-400">
            <Eye className="w-3 h-3" /> {drama.views}
          </span>
        </div>
      </div>

      {/* Drama Metadata Card Body */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <h3
            onClick={() => onOpenDetails?.(drama) || playCinemaDrama(drama)}
            className="font-bold text-sm text-neutral-100 hover:text-rose-400 line-clamp-1 transition-colors cursor-pointer"
          >
            {drama.title}
          </h3>
          <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
            {drama.genres.join(' • ')}
          </p>
        </div>

        <p className="text-[11px] text-neutral-400 line-clamp-2 mt-1.5 leading-relaxed">
          {drama.synopsis}
        </p>
      </div>
    </motion.div>
  );
};
