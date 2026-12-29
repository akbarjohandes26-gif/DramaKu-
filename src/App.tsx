/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DramaProvider, useDrama } from './context/DramaContext';
import { FinanceProvider } from './context/FinanceContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import { Navbar, AppTab } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PlayStoreInstallBanner } from './components/PlayStoreInstallBanner';
import { HeroBanner } from './components/HeroBanner';
import { FilterSection } from './components/FilterSection';
import { DramaCard } from './components/DramaCard';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { VerticalReelPlayer } from './components/VerticalReelPlayer';
import { CoinUnlockModal } from './components/CoinUnlockModal';
import { ScriptStudioModal } from './components/ScriptStudioModal';
import { DramaDetailModal } from './components/DramaDetailModal';
import { PlayStoreModal } from './components/PlayStoreModal';
import { VideoUploadModal } from './components/VideoUploadModal';
import { GoogleDriveModal, SelectedDriveVideo } from './components/GoogleDriveModal';
import { Top10View } from './components/Top10View';
import { WatchlistView } from './components/WatchlistView';
import { ContinueWatchingRow } from './components/ContinueWatchingRow';
import { ViewerDashboard } from './components/dashboards/ViewerDashboard';
import { ContributorDashboard } from './components/dashboards/ContributorDashboard';
import { OwnerDashboard } from './components/dashboards/OwnerDashboard';
import { DramaCategory } from './types/drama';
import {
  Flame,
  Tv,
  Film,
  Clapperboard,
  Heart,
  Search,
  ArrowRight,
  Gift,
  Crown,
  BarChart3
} from 'lucide-react';

const DramaAppContent: React.FC = () => {
  const { dramas, currentDrama, verticalReelDrama, playVerticalReel } = useDrama();
  const { user, isAdmin, authReady } = useAuth();

  // Navigation & Filter states
  const [currentTab, setCurrentTab] = useState<AppTab>('explore');
  const [searchQuery, setSearchQuery] = useState('');

  // Guard Owner Console tab so non-admins are redirected cleanly
  useEffect(() => {
    if (authReady && !isAdmin && currentTab === 'dashboard_owner') {
      setCurrentTab('explore');
    }
  }, [authReady, isAdmin, currentTab]);
  const [selectedCategory, setSelectedCategory] = useState<DramaCategory>('all');
  const [selectedGenre, setSelectedGenre] = useState('Semua Genre');
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'newest'>('popular');
  const [activeTrendingTag, setActiveTrendingTag] = useState<string | null>(null);

  // Modals
  const [isCoinsModalOpen, setIsCoinsModalOpen] = useState(false);
  const [isScriptStudioOpen, setIsScriptStudioOpen] = useState(false);
  const [detailedDramaId, setDetailedDramaId] = useState<string | null>(null);
  const detailedDrama = useMemo(
    () => (detailedDramaId ? dramas.find(d => d.id === detailedDramaId) || null : null),
    [detailedDramaId, dramas]
  );

  // Upload Video Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadDefaultDramaId, setUploadDefaultDramaId] = useState<string | null>(null);

  // Google Drive Modal (manage or picker mode)
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [driveModalMode, setDriveModalMode] = useState<'manage' | 'picker'>('manage');
  const [selectedDriveVideo, setSelectedDriveVideo] = useState<SelectedDriveVideo | null>(null);

  const handleOpenUploadModal = (dramaId?: string) => {
    setUploadDefaultDramaId(dramaId || null);
    setIsUploadModalOpen(true);
  };

  const handleOpenDriveModal = (mode: 'manage' | 'picker' = 'manage') => {
    setDriveModalMode(mode);
    setIsDriveModalOpen(true);
  };

  const handleSelectDriveVideo = (video: SelectedDriveVideo) => {
    setSelectedDriveVideo(video);
    setIsDriveModalOpen(false);
    setIsUploadModalOpen(true);
  };

  // Google Play Store & Top-up Modal
  const [isPlayStoreModalOpen, setIsPlayStoreModalOpen] = useState(false);
  const [playStoreModalTab, setPlayStoreModalTab] = useState<'playstore' | 'twa'>('playstore');

  const handleOpenPlayStoreModal = (tab: 'playstore' | 'twa' = 'playstore') => {
    setPlayStoreModalTab(tab);
    setIsPlayStoreModalOpen(true);
  };

  const handleNavigateTab = (tab: AppTab) => {
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Hide pending contributor uploads (isPublic === false) from public viewers
  const visibleDramas = useMemo(
    () => dramas.filter(d => d.isPublic !== false || isAdmin || (user && d.ownerId === user.uid)),
    [dramas, isAdmin, user]
  );

  // Top spotlight items for Hero Banner
  const featuredDramas = useMemo(() => {
    return visibleDramas.filter(d => d.isTrending || d.isTop10).slice(0, 4);
  }, [visibleDramas]);

  // Filtered & Sorted Dramas
  const filteredDramas = useMemo(() => {
    let result = [...visibleDramas];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        d =>
          d.title.toLowerCase().includes(q) ||
          d.originalTitle?.toLowerCase().includes(q) ||
          d.synopsis.toLowerCase().includes(q) ||
          d.genres.some(g => g.toLowerCase().includes(q)) ||
          d.cast.some(c => c.name.toLowerCase().includes(q))
      );
    }

    if (selectedCategory !== 'all') {
      result = result.filter(d => d.category === selectedCategory);
    }

    if (selectedGenre !== 'Semua Genre') {
      result = result.filter(d => d.genres.includes(selectedGenre as any));
    }

    if (activeTrendingTag) {
      const cleanTag = activeTrendingTag.replace('#', '').toLowerCase();
      result = result.filter(
        d =>
          d.title.toLowerCase().includes(cleanTag) ||
          d.synopsis.toLowerCase().includes(cleanTag) ||
          d.genres.some(g => g.toLowerCase().includes(cleanTag))
      );
    }

    if (sortBy === 'popular') {
      result.sort((a, b) => parseFloat(b.views) - parseFloat(a.views));
    } else if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'newest') {
      result.sort((a, b) => b.releaseYear - a.releaseYear);
    }

    return result;
  }, [visibleDramas, searchQuery, selectedCategory, selectedGenre, activeTrendingTag, sortBy]);

  // Section collections for Explore Tab
  const shortReels = useMemo(() => visibleDramas.filter(d => d.category === 'short_vertical'), [visibleDramas]);
  const kdramas = useMemo(() => visibleDramas.filter(d => d.category === 'kdrama'), [visibleDramas]);
  const cdramas = useMemo(() => visibleDramas.filter(d => d.category === 'cdrama'), [visibleDramas]);
  const indodramas = useMemo(() => visibleDramas.filter(d => d.category === 'indonesia'), [visibleDramas]);

  const isFilteringActive =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedGenre !== 'Semua Genre' ||
    activeTrendingTag !== null;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-rose-600 selection:text-white">
      {/* Top Google Play Store & PWA Installation Banner */}
      <PlayStoreInstallBanner
        onOpenPlayStoreModal={() => handleOpenPlayStoreModal('twa')}
      />

      {/* Navigation Bar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleNavigateTab}
        searchQuery={searchQuery}
        onSearchChange={q => {
          setSearchQuery(q);
          if (currentTab !== 'explore') setCurrentTab('explore');
        }}
        onOpenScriptStudio={() => setIsScriptStudioOpen(true)}
        onOpenPlayStoreModal={tab => handleOpenPlayStoreModal(tab)}
        onOpenUploadModal={() => handleOpenUploadModal()}
        onOpenDriveModal={() => handleOpenDriveModal('manage')}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {currentTab === 'explore' && (
          <>
            {!isFilteringActive && (
              <HeroBanner
                featuredDramas={featuredDramas}
                onOpenDetails={d => setDetailedDramaId(d.id)}
              />
            )}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 pb-16">
              <FilterSection
                selectedCategory={selectedCategory}
                onSelectCategory={cat => setSelectedCategory(cat)}
                selectedGenre={selectedGenre}
                onSelectGenre={g => setSelectedGenre(g)}
                sortBy={sortBy}
                onSortChange={s => setSortBy(s)}
                activeTrendingTag={activeTrendingTag}
                onSelectTrendingTag={t => setActiveTrendingTag(t)}
              />

              {isFilteringActive ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Search className="w-5 h-5 text-rose-500" />
                      <span>Hasil Temuan Drama ({filteredDramas.length})</span>
                    </h2>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('all');
                        setSelectedGenre('Semua Genre');
                        setActiveTrendingTag(null);
                      }}
                      className="text-xs text-rose-400 hover:text-rose-300 underline font-semibold"
                    >
                      Reset Semua Filter
                    </button>
                  </div>

                  {filteredDramas.length === 0 ? (
                    <div className="text-center py-20 bg-neutral-900/30 rounded-3xl border border-neutral-800 p-8">
                      <div className="w-16 h-16 rounded-2xl bg-neutral-800 text-neutral-500 flex items-center justify-center mx-auto mb-4">
                        <Film className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg font-bold text-white mb-1">
                        Tidak Ada Drama yang Cocok
                      </h3>
                      <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                        Coba kata kunci lain atau pilih genre berbeda untuk menemukan drama seru.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                      {filteredDramas.map(drama => (
                        <DramaCard
                          key={drama.id}
                          drama={drama}
                          onOpenDetails={d => setDetailedDramaId(d.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-12">
                  {/* Continue Watching row (renders only when user has real watch history) */}
                  <ContinueWatchingRow />

                  {/* Row 1: Drama Pendek Viral (Vertical FYP Reels) */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-rose-600/20 text-rose-500 flex items-center justify-center border border-rose-500/30">
                          <Flame className="w-4 h-4 fill-rose-500" />
                        </div>
                        <div>
                          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                            <span>Drama Pendek Viral FYP</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
                              Layar 9:16
                            </span>
                          </h2>
                          <p className="text-xs text-neutral-400">
                            Episode cepat 1-2 menit dengan plot twist balas dendam dan romansa CEO.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const firstShort = shortReels[0] || dramas[0];
                          playVerticalReel(firstShort, 0);
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1 group"
                      >
                        <span>Putar Reel Sekarang</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                      {shortReels.map(drama => (
                        <DramaCard
                          key={drama.id}
                          drama={drama}
                          onOpenDetails={d => setDetailedDramaId(d.id)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Row 2: K-Drama Populer */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-sky-600/20 text-sky-400 flex items-center justify-center border border-sky-500/30">
                          <Tv className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="text-lg sm:text-xl font-black text-white">
                            K-Drama Pilihan Terbaik
                          </h2>
                          <p className="text-xs text-neutral-400">
                            Kisah cinta romantis, pernikahan kontrak, dan melodrama Seoul.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedCategory('kdrama')}
                        className="text-xs text-neutral-400 hover:text-white font-semibold flex items-center gap-1"
                      >
                        <span>Lihat Semua</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                      {kdramas.map(drama => (
                        <DramaCard
                          key={drama.id}
                          drama={drama}
                          onOpenDetails={d => setDetailedDramaId(d.id)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Row 3: C-Drama & Dracin */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-600/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                          <Film className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="text-lg sm:text-xl font-black text-white">
                            C-Drama & Fantasi Reinkarnasi
                          </h2>
                          <p className="text-xs text-neutral-400">
                            Wuxia, ratu bisnis phoenix, dan kisah cinta abadi ribuan tahun.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedCategory('cdrama')}
                        className="text-xs text-neutral-400 hover:text-white font-semibold flex items-center gap-1"
                      >
                        <span>Lihat Semua</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                      {cdramas.map(drama => (
                        <DramaCard
                          key={drama.id}
                          drama={drama}
                          onOpenDetails={d => setDetailedDramaId(d.id)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Row 4: Sinetron & Drama Indonesia */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                          <Clapperboard className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="text-lg sm:text-xl font-black text-white">
                            Sinetron & Seri Indonesia Modern
                          </h2>
                          <p className="text-xs text-neutral-400">
                            Intrik keluarga konglomerat ibu kota dan konflik warisan prestisius.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedCategory('indonesia')}
                        className="text-xs text-neutral-400 hover:text-white font-semibold flex items-center gap-1"
                      >
                        <span>Lihat Semua</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                      {indodramas.map(drama => (
                        <DramaCard
                          key={drama.id}
                          drama={drama}
                          onOpenDetails={d => setDetailedDramaId(d.id)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Top 10 View Tab */}
        {currentTab === 'top10' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Top10View onOpenDetails={d => setDetailedDramaId(d.id)} />
          </div>
        )}

        {/* Watchlist View Tab */}
        {currentTab === 'watchlist' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <WatchlistView onOpenDetails={d => setDetailedDramaId(d.id)} />
          </div>
        )}

        {/* Separated Role Dashboard 1: Penonton */}
        {currentTab === 'dashboard_viewer' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
            <ViewerDashboard
              onOpenPlayStoreTopup={() => handleOpenPlayStoreModal('playstore')}
              onStartWatching={() => handleNavigateTab('explore')}
            />
          </div>
        )}

        {/* Separated Role Dashboard 2: Kontributor & Penulis */}
        {currentTab === 'dashboard_creator' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
            <ContributorDashboard
              onOpenScriptStudio={() => setIsScriptStudioOpen(true)}
              onOpenUploadModal={dramaId => handleOpenUploadModal(dramaId)}
              onOpenDriveModal={() => handleOpenDriveModal('manage')}
            />
          </div>
        )}

        {/* Separated Role Dashboard 3: Pemilik Platform (Admin Only) */}
        {currentTab === 'dashboard_owner' && isAdmin && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
            <OwnerDashboard
              onOpenPlayStoreConfig={() => handleOpenPlayStoreModal('twa')}
            />
          </div>
        )}
      </main>

      {/* Footer with Direct Role Dashboard Links */}
      <footer className="bg-neutral-950 border-t border-neutral-800/80 pt-12 pb-24 md:pb-8 text-neutral-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-neutral-800/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-rose-600 via-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-600/20">
                <Film className="w-5 h-5 fill-white" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Dramaku</h3>
                <p className="text-xs text-neutral-400">
                  Platform Streaming Drama dengan Dashboard Terpisah untuk Penonton, Kontributor & Pemilik
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => handleNavigateTab('dashboard_viewer')}
                className="px-3.5 py-2 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center gap-1.5"
              >
                <Gift className="w-4 h-4 text-emerald-400" />
                <span>Dashboard Penonton</span>
              </button>

              <button
                onClick={() => handleNavigateTab('dashboard_creator')}
                className="px-3.5 py-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-300 font-bold text-xs flex items-center gap-1.5"
              >
                <Crown className="w-4 h-4 text-purple-400" />
                <span>Dashboard Kontributor</span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => handleNavigateTab('dashboard_owner')}
                  className="px-3.5 py-2 rounded-xl bg-amber-950/80 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center gap-1.5"
                >
                  <BarChart3 className="w-4 h-4 text-amber-400" />
                  <span>Dashboard Pemilik</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-xs">
            <div>
              <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">
                Dashboard Peran
              </h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => handleNavigateTab('dashboard_viewer')}
                    className="hover:text-emerald-400 text-left"
                  >
                    Dashboard Penonton (Watch-to-Earn)
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => handleNavigateTab('dashboard_creator')}
                    className="hover:text-purple-400 text-left"
                  >
                    Dashboard Kontributor & Penulis
                  </button>
                </li>
                {isAdmin && (
                  <li>
                    <button
                      onClick={() => handleNavigateTab('dashboard_owner')}
                      className="hover:text-amber-400 text-left"
                    >
                      Dashboard Pemilik Platform
                    </button>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">
                Google Play Store & PWA
              </h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => handleOpenPlayStoreModal('twa')}
                    className="hover:text-sky-400 text-left"
                  >
                    Status Play Store & TWA
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => handleOpenPlayStoreModal('playstore')}
                    className="hover:text-sky-400 text-left"
                  >
                    Google Play Billing (IAP)
                  </button>
                </li>
                <li>
                  <span className="text-neutral-500">Google Play Protect: Verified</span>
                </li>
                <li>
                  <span className="text-neutral-500">Package: com.dramaku.stream.shortdrama</span>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">
                Kategori Drama
              </h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => {
                      setSelectedCategory('short_vertical');
                      handleNavigateTab('explore');
                    }}
                    className="hover:text-rose-400"
                  >
                    Drama Pendek FYP (9:16)
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setSelectedCategory('kdrama');
                      handleNavigateTab('explore');
                    }}
                    className="hover:text-rose-400"
                  >
                    K-Drama Korea
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setSelectedCategory('cdrama');
                      handleNavigateTab('explore');
                    }}
                    className="hover:text-rose-400"
                  >
                    C-Drama / Dracin
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => {
                      setSelectedCategory('indonesia');
                      handleNavigateTab('explore');
                    }}
                    className="hover:text-rose-400"
                  >
                    Sinetron Indonesia
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">
                Pencairan Benefit
              </h4>
              <p className="text-neutral-400 leading-relaxed text-[11px]">
                Penonton, kontributor, dan pemilik masing-masing memiliki dompet & pencairan instan tersendiri ke e-wallet DANA, GoPay, OVO, ShopeePay, LinkAja serta transfer bank BCA, Mandiri, BRI, BNI, Jago, dan SeaBank.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-500 gap-2">
            <p>© 2026 Dramaku Platform. Terhubung dengan Google Play Store Ecosystem.</p>
            <p className="flex items-center gap-1">
              Dibuat untuk penikmat drama & kreator dengan <Heart className="w-3 h-3 text-rose-500 fill-rose-500" /> di Indonesia
            </p>
          </div>
        </div>
      </footer>

      {/* Players and Modals */}
      {currentDrama && <VideoPlayerModal />}
      {verticalReelDrama && <VerticalReelPlayer />}
      {isCoinsModalOpen && (
        <CoinUnlockModal
          isOpen={isCoinsModalOpen}
          onClose={() => setIsCoinsModalOpen(false)}
        />
      )}
      {isScriptStudioOpen && (
        <ScriptStudioModal
          isOpen={isScriptStudioOpen}
          onClose={() => setIsScriptStudioOpen(false)}
        />
      )}
      {detailedDrama && (
        <DramaDetailModal
          drama={detailedDrama}
          onClose={() => setDetailedDramaId(null)}
          onUploadEpisode={dramaId => handleOpenUploadModal(dramaId)}
        />
      )}
      {isUploadModalOpen && (
        <VideoUploadModal
          isOpen={isUploadModalOpen}
          defaultDramaId={uploadDefaultDramaId}
          initialDriveVideo={selectedDriveVideo}
          onClearInitialDriveVideo={() => setSelectedDriveVideo(null)}
          onOpenDrivePicker={() => handleOpenDriveModal('picker')}
          onClose={() => {
            setIsUploadModalOpen(false);
            setUploadDefaultDramaId(null);
            setSelectedDriveVideo(null);
          }}
        />
      )}
      {isDriveModalOpen && (
        <GoogleDriveModal
          isOpen={isDriveModalOpen}
          mode={driveModalMode}
          onClose={() => setIsDriveModalOpen(false)}
          onSelectVideo={handleSelectDriveVideo}
        />
      )}
      {isPlayStoreModalOpen && (
        <PlayStoreModal
          isOpen={isPlayStoreModalOpen}
          initialTab={playStoreModalTab}
          onClose={() => setIsPlayStoreModalOpen(false)}
        />
      )}
      <AuthModal />
      <MobileBottomNav currentTab={currentTab} onSelectTab={handleNavigateTab} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DramaProvider>
          <FinanceProvider>
            <DramaAppContent />
          </FinanceProvider>
        </DramaProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
