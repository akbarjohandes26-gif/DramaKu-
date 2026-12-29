import React from 'react';
import { motion } from 'motion/react';
import { Flame, Play, Star, Eye } from 'lucide-react';
import { Drama } from '../types/drama';
import { useDrama } from '../context/DramaContext';
import { useAuth } from '../context/AuthContext';

interface Top10ViewProps {
  onOpenDetails: (drama: Drama) => void;
}

export const Top10View: React.FC<Top10ViewProps> = ({ onOpenDetails }) => {
  const { dramas, playCinemaDrama, playVerticalReel } = useDrama();
  const { user, isAdmin } = useAuth();

  // Sort only publicly visible dramas by rating and views
  const topDramas = dramas
    .filter(d => d.isPublic !== false || isAdmin || (user && d.ownerId === user.uid))
    .sort((a, b) => b.rating - a.rating || parseFloat(b.views) - parseFloat(a.views))
    .slice(0, 10);

  return (
    <div className="py-6 space-y-6">
      {/* Top 10 Header */}
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-linear-to-tr from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-xl shadow-rose-600/30">
          <Flame className="w-7 h-7 fill-white" />
        </div>
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
            <span>Peringkat Top 10 Terpopuler</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
              Hari Ini
            </span>
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Drama dengan jumlah penonton terbanyak dan ulasan tertinggi minggu ini.
          </p>
        </div>
      </div>

      {/* Top 10 List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {topDramas.map((drama, idx) => {
          const rank = idx + 1;
          const isTop3 = rank <= 3;

          return (
            <motion.div
              key={drama.id}
              whileHover={{ y: -3 }}
              className="flex items-center gap-4 p-4 rounded-2xl bg-neutral-900/60 border border-neutral-800/80 hover:border-rose-500/50 shadow-lg transition-all group"
            >
              {/* Giant Stylized Rank Number */}
              <div
                className={`w-12 sm:w-16 font-black text-4xl sm:text-6xl text-center select-none shrink-0 ${
                  rank === 1
                    ? 'text-amber-400 drop-shadow-[0_2px_12px_rgba(251,191,36,0.5)]'
                    : rank === 2
                    ? 'text-neutral-300 drop-shadow-[0_2px_10px_rgba(212,212,216,0.4)]'
                    : rank === 3
                    ? 'text-amber-600 drop-shadow-[0_2px_10px_rgba(217,119,6,0.3)]'
                    : 'text-neutral-700'
                }`}
              >
                {rank}
              </div>

              {/* Poster Thumbnail */}
              <div
                onClick={() => playCinemaDrama(drama)}
                className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl overflow-hidden relative shrink-0 bg-neutral-950 cursor-pointer shadow-md"
              >
                <img
                  src={drama.posterUrl}
                  alt={drama.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-rose-600/30 flex items-center justify-center transition-colors">
                  <Play className="w-6 h-6 text-white fill-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>

              {/* Details & Actions */}
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                    {drama.releaseYear}
                  </span>
                  <span className="text-[10px] font-bold text-amber-400 flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-amber-400" /> {drama.rating}
                  </span>
                  <span className="text-[10px] text-neutral-400 flex items-center gap-0.5">
                    <Eye className="w-3 h-3" /> {drama.views}
                  </span>
                </div>

                <h3
                  onClick={() => onOpenDetails(drama)}
                  className="font-bold text-sm sm:text-base text-white hover:text-rose-400 truncate cursor-pointer transition-colors"
                >
                  {drama.title}
                </h3>

                <p className="text-xs text-rose-300/80 font-medium truncate">
                  {drama.genres.join(' • ')}
                </p>

                <p className="text-xs text-neutral-400 line-clamp-2 leading-snug">
                  {drama.synopsis}
                </p>

                {/* Quick play buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => playCinemaDrama(drama)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 shadow-sm transition-all"
                  >
                    <Play className="w-3 h-3 fill-white" />
                    <span>Nonton Ep 1</span>
                  </button>

                  <button
                    onClick={() => playVerticalReel(drama, 0)}
                    className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-rose-400 text-xs font-semibold flex items-center gap-1 transition-all"
                  >
                    <Flame className="w-3 h-3 fill-rose-500" />
                    <span>Reel FYP</span>
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
