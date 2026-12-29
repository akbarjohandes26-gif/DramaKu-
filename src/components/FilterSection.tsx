import React from 'react';
import { Sparkles, Flame, Tv, Film, Clapperboard, Filter, ArrowUpDown } from 'lucide-react';
import { DRAMA_CATEGORIES, DRAMA_GENRES, TRENDING_TAGS } from '../data/dramas';
import { DramaCategory } from '../types/drama';

interface FilterSectionProps {
  selectedCategory: DramaCategory;
  onSelectCategory: (cat: DramaCategory) => void;
  selectedGenre: string;
  onSelectGenre: (genre: string) => void;
  sortBy: 'popular' | 'rating' | 'newest';
  onSortChange: (sort: 'popular' | 'rating' | 'newest') => void;
  activeTrendingTag: string | null;
  onSelectTrendingTag: (tag: string | null) => void;
}

export const FilterSection: React.FC<FilterSectionProps> = ({
  selectedCategory,
  onSelectCategory,
  selectedGenre,
  onSelectGenre,
  sortBy,
  onSortChange,
  activeTrendingTag,
  onSelectTrendingTag
}) => {
  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Flame':
        return <Flame className="w-4 h-4 text-rose-500 fill-rose-500" />;
      case 'Tv':
        return <Tv className="w-4 h-4 text-sky-400" />;
      case 'Film':
        return <Film className="w-4 h-4 text-amber-400" />;
      case 'Clapperboard':
        return <Clapperboard className="w-4 h-4 text-emerald-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-purple-400" />;
    }
  };

  return (
    <div className="space-y-4 pt-4">
      {/* Category Pills Slider */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {DRAMA_CATEGORIES.map(cat => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id as DramaCategory)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all shrink-0 ${
                isSelected
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800'
              }`}
            >
              {getCategoryIcon(cat.icon)}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-Filters: Genre pills & Sort By Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        {/* Genre dropdown */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none flex-1">
          <Filter className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
          {DRAMA_GENRES.map(genre => {
            const isSelected = selectedGenre === genre;
            return (
              <button
                key={genre}
                onClick={() => onSelectGenre(genre)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all shrink-0 ${
                  isSelected
                    ? 'bg-neutral-100 text-neutral-950 font-bold'
                    : 'bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 border border-neutral-800/80'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
          <ArrowUpDown className="w-3.5 h-3.5 text-neutral-400" />
          <span className="text-xs text-neutral-400">Urutkan:</span>
          <select
            value={sortBy}
            onChange={e => onSortChange(e.target.value as 'popular' | 'rating' | 'newest')}
            className="bg-neutral-900 text-neutral-200 text-xs font-semibold rounded-xl px-2.5 py-1.5 border border-neutral-800 focus:outline-none focus:border-rose-500"
          >
            <option value="popular">Paling Populer</option>
            <option value="rating">Rating Tertinggi</option>
            <option value="newest">Terbaru Rilis</option>
          </select>
        </div>
      </div>

      {/* Trending Hashtag Bar */}
      <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none text-xs">
        <span className="text-[11px] font-bold text-rose-400 shrink-0 uppercase tracking-wider flex items-center gap-1">
          <Flame className="w-3 h-3 fill-rose-500" /> Sedang Ramai:
        </span>
        {TRENDING_TAGS.map(tag => {
          const isTagActive = activeTrendingTag === tag;
          return (
            <button
              key={tag}
              onClick={() => onSelectTrendingTag(isTagActive ? null : tag)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${
                isTagActive
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 border border-neutral-800'
              }`}
            >
              {tag}
            </button>
          );
        })}
        {activeTrendingTag && (
          <button
            onClick={() => onSelectTrendingTag(null)}
            className="text-[10px] text-neutral-400 hover:text-rose-400 underline shrink-0"
          >
            Reset Tag
          </button>
        )}
      </div>
    </div>
  );
};
