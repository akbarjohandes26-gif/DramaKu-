import React from 'react';
import { Compass, Flame, Bookmark, Gift, Crown, BarChart3 } from 'lucide-react';
import { AppTab } from './Navbar';
import { useDrama } from '../context/DramaContext';
import { useAuth } from '../context/AuthContext';

interface MobileBottomNavProps {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onSelectTab
}) => {
  const { watchlist, playVerticalReel, dramas } = useDrama();
  const { isAdmin } = useAuth();

  const handleOpenFyp = () => {
    const shortDrama = dramas.find(d => d.category === 'short_vertical') || dramas[0];
    if (shortDrama) {
      playVerticalReel(shortDrama, 0);
    }
  };

  return (
    <nav
      aria-label="Navigasi bawah seluler"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-neutral-950/95 backdrop-blur-xl border-t border-neutral-800/90 pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'} h-16 items-center px-1`}>
        <button
          type="button"
          onClick={() => onSelectTab('explore')}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
            currentTab === 'explore' ? 'text-rose-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-semibold leading-none">Jelajah</span>
        </button>

        <button
          type="button"
          onClick={handleOpenFyp}
          className="flex flex-col items-center justify-center gap-0.5 h-full text-rose-400 hover:text-rose-300 transition-colors"
        >
          <Flame className="w-5 h-5 fill-rose-500/80" />
          <span className="text-[10px] font-bold leading-none">Reel FYP</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('watchlist')}
          className={`relative flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
            currentTab === 'watchlist' ? 'text-sky-400' : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <div className="relative">
            <Bookmark className="w-5 h-5" />
            {watchlist.length > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {watchlist.length > 9 ? '9+' : watchlist.length}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold leading-none">Koleksi</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('dashboard_viewer')}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
            currentTab === 'dashboard_viewer'
              ? 'text-emerald-400'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Gift className="w-5 h-5" />
          <span className="text-[10px] font-semibold leading-none">Penonton</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('dashboard_creator')}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
            currentTab === 'dashboard_creator'
              ? 'text-purple-400'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Crown className="w-5 h-5" />
          <span className="text-[10px] font-semibold leading-none">Kreator</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onSelectTab('dashboard_owner')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors ${
              currentTab === 'dashboard_owner'
                ? 'text-amber-400'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px] font-semibold leading-none">Pemilik</span>
          </button>
        )}
      </div>
    </nav>
  );
};
