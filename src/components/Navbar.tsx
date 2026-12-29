import React, { useState } from 'react';
import {
  Flame,
  Search,
  Coins,
  Crown,
  Bookmark,
  Sparkles,
  Clapperboard,
  Tv,
  Film,
  Menu,
  X,
  Wallet,
  Smartphone,
  Gift,
  BarChart3,
  Upload,
  LogIn,
  User as UserIcon,
  HardDrive
} from 'lucide-react';
import { useDrama } from '../context/DramaContext';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';

export type AppTab =
  | 'explore'
  | 'top10'
  | 'watchlist'
  | 'dashboard_viewer'
  | 'dashboard_creator'
  | 'dashboard_owner';

interface NavbarProps {
  currentTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenScriptStudio: () => void;
  onOpenPlayStoreModal: (tab?: 'playstore' | 'twa') => void;
  onOpenUploadModal: () => void;
  onOpenDriveModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  onOpenScriptStudio,
  onOpenPlayStoreModal,
  onOpenUploadModal,
  onOpenDriveModal
}) => {
  const { coins, watchlist, playVerticalReel, dramas } = useDrama();
  const { viewerBalanceRp } = useFinance();
  const { user, isAdmin, openAuthModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleOpenFyp = () => {
    const shortDrama = dramas.find(d => d.category === 'short_vertical') || dramas[0];
    playVerticalReel(shortDrama, 0);
  };

  return (
    <header className="sticky top-0 z-40 bg-neutral-950/85 backdrop-blur-xl border-b border-neutral-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo + Nav */}
        <div className="flex items-center gap-4 xl:gap-5">
          <button
            onClick={() => onSelectTab('explore')}
            className="flex items-center gap-2.5 group text-left cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-rose-600 via-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-600/30 group-hover:scale-105 transition-transform">
              <Film className="w-5 h-5 text-white fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xl tracking-tight bg-linear-to-r from-white via-neutral-100 to-rose-400 bg-clip-text text-transparent">
                  Dramaku
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  HD
                </span>
              </div>
              <span className="text-[9px] text-neutral-400 block -mt-1 font-medium tracking-wide">
                Streaming & Penghasilan
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center gap-1 text-xs font-semibold">
            <button
              onClick={() => onSelectTab('explore')}
              className={`px-2.5 py-2 rounded-xl transition-all ${
                currentTab === 'explore'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              Jelajah
            </button>

            <button
              onClick={handleOpenFyp}
              className="px-2.5 py-2 rounded-xl hover:bg-neutral-900 flex items-center gap-1 transition-all text-rose-400 font-bold"
            >
              <Flame className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              <span>Reel FYP</span>
            </button>

            <button
              onClick={() => onSelectTab('top10')}
              className={`px-2.5 py-2 rounded-xl transition-all ${
                currentTab === 'top10'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              Top 10
            </button>

            <button
              onClick={() => onSelectTab('watchlist')}
              className={`px-2.5 py-2 rounded-xl flex items-center gap-1 transition-all ${
                currentTab === 'watchlist'
                  ? 'bg-neutral-800 text-white font-bold'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Koleksi ({watchlist.length})</span>
            </button>

            <div className="h-5 w-px bg-neutral-800 mx-1" />

            {/* Separated Role Dashboards */}
            <button
              onClick={() => onSelectTab('dashboard_viewer')}
              className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                currentTab === 'dashboard_viewer'
                  ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 font-bold'
                  : 'text-neutral-300 hover:text-emerald-300 hover:bg-neutral-900'
              }`}
              title="Dashboard Penonton (Watch-to-Earn)"
            >
              <Gift className="w-3.5 h-3.5 text-emerald-400" />
              <span>Penonton</span>
            </button>

            <button
              onClick={() => onSelectTab('dashboard_creator')}
              className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                currentTab === 'dashboard_creator'
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 font-bold'
                  : 'text-neutral-300 hover:text-purple-300 hover:bg-neutral-900'
              }`}
              title="Dashboard Kontributor & Penulis"
            >
              <Crown className="w-3.5 h-3.5 text-purple-400" />
              <span>Kontributor</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => onSelectTab('dashboard_owner')}
                className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                  currentTab === 'dashboard_owner'
                    ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40 font-bold'
                    : 'text-neutral-300 hover:text-amber-300 hover:bg-neutral-900'
                }`}
                title="Dashboard Pemilik Platform"
              >
                <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
                <span>Pemilik</span>
              </button>
            )}

            <button
              onClick={onOpenScriptStudio}
              className="px-2.5 py-2 rounded-xl text-neutral-300 hover:text-white hover:bg-neutral-900 flex items-center gap-1 transition-all"
              title="Buka Studio Naskah Drama"
            >
              <Clapperboard className="w-3.5 h-3.5 text-rose-400" />
              <span>Studio</span>
            </button>
          </nav>
        </div>

        {/* Search Bar & Actions */}
        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="relative hidden md:block w-40 lg:w-48">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Cari drama..."
              className="w-full bg-neutral-900/90 border border-neutral-800 focus:border-rose-500/80 rounded-xl pl-9 pr-7 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Viewer Cash Balance Pill -> Opens Viewer Dashboard */}
          <button
            onClick={() => onSelectTab('dashboard_viewer')}
            className="flex items-center gap-1.5 bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-500/40 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all shadow-sm group"
            title="Buka Dashboard Penonton"
          >
            <Wallet className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-black text-emerald-300">
              Rp {viewerBalanceRp.toLocaleString('id-ID')}
            </span>
          </button>

          {/* Coin Wallet Button -> Opens Play Store Top-up */}
          <button
            onClick={() => onOpenPlayStoreModal('playstore')}
            className="flex items-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 border border-amber-500/40 hover:border-amber-500 px-2.5 py-1.5 rounded-xl transition-all shadow-sm group"
            title="Koin Drama (Top-up Google Play Store)"
          >
            <Coins className="w-4 h-4 text-amber-400 fill-amber-400 group-hover:rotate-12 transition-transform" />
            <span className="text-xs font-bold text-amber-300">{coins}</span>
          </button>

          {/* Upload Video Button */}
          <button
            onClick={onOpenUploadModal}
            className="hidden sm:flex items-center gap-1.5 bg-linear-to-r from-purple-600 to-rose-600 hover:from-purple-500 hover:to-rose-500 text-white font-bold text-xs px-2.5 lg:px-3 py-1.5 rounded-xl transition-all shadow-md shadow-purple-600/20"
            title="Upload Video Drama"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Upload</span>
          </button>

          {/* Google Drive Button */}
          <button
            onClick={onOpenDriveModal}
            className="hidden md:flex items-center gap-1 bg-sky-950/70 hover:bg-sky-900/80 border border-sky-500/40 text-sky-300 font-bold text-xs px-2.5 py-1.5 rounded-xl transition-all"
            title="Google Drive — Kelola & Impor Video"
          >
            <HardDrive className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden 2xl:inline">Drive</span>
          </button>

          {/* Google Play Store / PWA Hub */}
          <button
            onClick={() => onOpenPlayStoreModal('twa')}
            className="hidden sm:flex items-center gap-1 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-sky-300 font-bold text-xs px-2.5 py-1.5 rounded-xl transition-all"
            title="Google Play Store & PWA Status"
          >
            <Smartphone className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden 2xl:inline">Play Store</span>
          </button>

          {/* Login / User Account Button */}
          <button
            onClick={openAuthModal}
            className={`flex items-center gap-1.5 font-bold text-xs px-2.5 py-1.5 rounded-xl border transition-all ${
              user
                ? 'bg-emerald-950/60 hover:bg-emerald-900/70 border-emerald-500/40 text-emerald-200'
                : 'bg-white hover:bg-neutral-100 border-white text-neutral-900 shadow-sm'
            }`}
            title={user ? `Akun: ${user.email}` : 'Masuk dengan Google & Sinkronisasi Cloud'}
          >
            {user ? (
              user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profil'}
                  className="w-4 h-4 rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
              )
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline max-w-[80px] truncate">
              {user ? (user.displayName?.split(' ')[0] || 'Akun') : 'Masuk'}
            </span>
          </button>

          {/* Mobile / Tablet hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-xl bg-neutral-900 text-neutral-300 hover:text-white border border-neutral-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-neutral-950 border-b border-neutral-800 p-4 space-y-3 animate-fade-in">
          <div className="relative w-full md:hidden">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="Cari drama, genre, atau aktor..."
              className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
            />
          </div>

          <div className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider px-1">
            Dashboard Terpisah Berdasarkan Peran
          </div>
          <div className={`grid grid-cols-1 gap-2 ${isAdmin ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            <button
              onClick={() => {
                onSelectTab('dashboard_viewer');
                setMobileMenuOpen(false);
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                currentTab === 'dashboard_viewer'
                  ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                  : 'bg-neutral-900 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <Gift className="w-4 h-4 text-emerald-400" />
              <span>Dashboard Penonton</span>
            </button>

            <button
              onClick={() => {
                onSelectTab('dashboard_creator');
                setMobileMenuOpen(false);
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                currentTab === 'dashboard_creator'
                  ? 'bg-purple-600/25 border-purple-500 text-purple-300'
                  : 'bg-neutral-900 border-purple-500/30 text-purple-300'
              }`}
            >
              <Crown className="w-4 h-4 text-purple-400" />
              <span>Dashboard Kontributor</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => {
                  onSelectTab('dashboard_owner');
                  setMobileMenuOpen(false);
                }}
                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  currentTab === 'dashboard_owner'
                    ? 'bg-amber-600/25 border-amber-500 text-amber-300'
                    : 'bg-neutral-900 border-amber-500/30 text-amber-300'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-amber-400" />
                <span>Dashboard Pemilik</span>
              </button>
            )}
          </div>

          <div className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider px-1 pt-1">
            Tonton & Fitur
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => {
                onSelectTab('explore');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-neutral-900 text-neutral-200 text-xs font-semibold flex items-center gap-2"
            >
              <Tv className="w-4 h-4 text-rose-500" />
              <span>Jelajah Drama</span>
            </button>

            <button
              onClick={() => {
                handleOpenFyp();
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center gap-2"
            >
              <Flame className="w-4 h-4 text-rose-500 fill-rose-500" />
              <span>Reel FYP</span>
            </button>

            <button
              onClick={() => {
                onSelectTab('top10');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-neutral-900 text-neutral-200 text-xs font-semibold flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Top 10</span>
            </button>

            <button
              onClick={() => {
                onSelectTab('watchlist');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-neutral-900 text-neutral-200 text-xs font-semibold flex items-center gap-2"
            >
              <Bookmark className="w-4 h-4 text-blue-400" />
              <span>Koleksi ({watchlist.length})</span>
            </button>

            <button
              onClick={() => {
                onOpenPlayStoreModal('twa');
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-neutral-900 text-sky-300 text-xs font-semibold flex items-center gap-2 border border-sky-500/20"
            >
              <Smartphone className="w-4 h-4 text-sky-400" />
              <span>Play Store</span>
            </button>

            <button
              onClick={() => {
                onOpenUploadModal();
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-linear-to-r from-purple-600/90 to-rose-600/90 text-white text-xs font-bold flex items-center gap-2 col-span-2"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Video Drama / Episode Baru</span>
            </button>

            <button
              onClick={() => {
                onOpenDriveModal();
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-sky-950/70 border border-sky-500/40 text-sky-200 text-xs font-bold flex items-center gap-2 col-span-2"
            >
              <HardDrive className="w-4 h-4 text-sky-400" />
              <span>Google Drive (Impor & Upload Video)</span>
            </button>

            <button
              onClick={() => {
                onOpenScriptStudio();
                setMobileMenuOpen(false);
              }}
              className="p-2.5 rounded-xl bg-neutral-900 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-2 col-span-2"
            >
              <Clapperboard className="w-4 h-4" />
              <span>Studio Naskah</span>
            </button>

            <button
              onClick={() => {
                openAuthModal();
                setMobileMenuOpen(false);
              }}
              className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 col-span-2 ${
                user
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-white border-white text-neutral-900'
              }`}
            >
              {user ? <UserIcon className="w-4 h-4 text-emerald-400" /> : <LogIn className="w-4 h-4" />}
              <span>{user ? `Akun Cloud (${user.email})` : 'Masuk dengan Google (Cloud Sync)'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
