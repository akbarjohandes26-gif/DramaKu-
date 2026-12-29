import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytesResumable, uploadString, getDownloadURL } from 'firebase/storage';
import { Drama, Episode, DanmakuComment } from '../types/drama';
import { DRAMA_DATA } from '../data/dramas';
import { getVideoBlob, deleteVideoBlob } from '../utils/videoStorage';
import { db, storage, OperationType, handleFirestoreError } from '../firebase';
import { useAuth } from './AuthContext';

const USER_DRAMAS_STORAGE_KEY = 'dramaku_user_dramas';
const USER_EPISODES_STORAGE_KEY = 'dramaku_user_episodes';
const CLOUD_FALLBACK_POSTER =
  'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80';

function toSafeCloudUrl(url: string | undefined, maxLen: number, fallback: string): string {
  if (url && /^https?:\/\/.+/.test(url.trim())) {
    return url.trim().slice(0, maxLen);
  }
  return fallback;
}

function sanitizeEpisodeForStorage(ep: Episode): Episode {
  if (ep.localVideoId) {
    return { ...ep, videoUrl: '' };
  }
  return ep;
}

function sanitizeDramaForStorage(drama: Drama): Drama {
  return {
    ...drama,
    episodes: drama.episodes.map(sanitizeEpisodeForStorage)
  };
}

function loadStoredUserDramas(): Drama[] {
  try {
    const saved = localStorage.getItem(USER_DRAMAS_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredAppendedEpisodes(): Record<string, Episode[]> {
  try {
    const saved = localStorage.getItem(USER_EPISODES_STORAGE_KEY);
    if (!saved) return {};
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export interface WatchHistoryItem {
  dramaId: string;
  episodeId: string;
  updatedAt: number;
  progressSec?: number;
  durationSec?: number;
}

interface DramaContextType {
  dramas: Drama[];
  coins: number;
  watchlist: string[];
  history: WatchHistoryItem[];
  unlockedEpisodes: string[];
  likedDramas: string[];
  resumeTarget: { dramaId: string; episodeId: string; progressSec: number } | null;
  clearResumeTarget: () => void;
  
  // Players
  currentDrama: Drama | null;
  currentEpisode: Episode | null;
  verticalReelDrama: Drama | null;
  verticalEpisodeIndex: number;
  isDanmakuEnabled: boolean;
  userDanmakuList: Record<string, DanmakuComment[]>;

  // Actions
  toggleDanmaku: () => void;
  addCoins: (amount: number, reason?: string) => void;
  unlockEpisode: (episodeId: string, cost: number) => boolean;
  toggleWatchlist: (dramaId: string) => void;
  isWatchlisted: (dramaId: string) => boolean;
  toggleLike: (dramaId: string) => void;
  isLiked: (dramaId: string) => boolean;
  playCinemaDrama: (drama: Drama, episode?: Episode, startSec?: number) => void;
  playVerticalReel: (drama: Drama, episodeIndex?: number) => void;
  updateWatchProgress: (dramaId: string, episodeId: string, progressSec: number, durationSec: number) => void;
  removeFromHistory: (dramaId: string) => void;
  setCurrentEpisode: (episode: Episode) => void;
  closeAllPlayers: () => void;
  postDanmaku: (episodeId: string, text: string, color?: string) => void;
  addReviewToDrama: (dramaId: string, rating: number, comment: string) => void;
  addDrama: (drama: Drama) => void;
  addEpisodeToDrama: (dramaId: string, episode: Episode) => void;
  moderateDramaVisibility: (dramaId: string, isPublic: boolean) => Promise<void>;
  deleteUploadedDrama: (dramaId: string) => Promise<void>;
  deleteUploadedEpisode: (dramaId: string, episodeId: string) => Promise<void>;
  isCloudSyncing: boolean;
  lastCloudSyncAt: number | null;
  syncCloudCatalog: () => Promise<{ ok: boolean; dramaCount: number; message: string }>;
  syncLocalEpisodeToCloud: (
    dramaId: string,
    episodeId: string
  ) => Promise<{ ok: boolean; message: string; errorCode?: string }>;
}

const DramaContext = createContext<DramaContextType | undefined>(undefined);

export const DramaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, userStateReady, isAdmin } = useAuth();
  const objectUrlsRef = useRef<Map<string, string>>(new Map());
  const hydratingIdsRef = useRef<Set<string>>(new Set());
  const builtInIds = useRef<Set<string>>(new Set(DRAMA_DATA.map(d => d.id)));
  const cloudHydratedRef = useRef<string | null>(null);
  const skipNextStatePushRef = useRef<boolean>(false);

  const [dramas, setDramas] = useState<Drama[]>(() => {
    const userDramas = loadStoredUserDramas();
    const appendedMap = loadStoredAppendedEpisodes();

    const mergedBuiltIn = DRAMA_DATA.map(drama => {
      const extraEpisodes = appendedMap[drama.id];
      if (!extraEpisodes || extraEpisodes.length === 0) return drama;
      const mergedEpisodes = [...drama.episodes, ...extraEpisodes];
      return {
        ...drama,
        episodes: mergedEpisodes,
        totalEpisodes: Math.max(drama.totalEpisodes, mergedEpisodes.length)
      };
    });

    return [...userDramas, ...mergedBuiltIn];
  });

  const [coins, setCoins] = useState<number>(() => {
    const saved = localStorage.getItem('dramaku_coins');
    return saved !== null ? parseInt(saved, 10) : 0;
  });

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_watchlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [history, setHistory] = useState<WatchHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [unlockedEpisodes, setUnlockedEpisodes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_unlocked');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [likedDramas, setLikedDramas] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_likes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isDanmakuEnabled, setIsDanmakuEnabled] = useState(true);
  const [userDanmakuList, setUserDanmakuList] = useState<Record<string, DanmakuComment[]>>({});
  const [resumeTarget, setResumeTarget] = useState<{
    dramaId: string;
    episodeId: string;
    progressSec: number;
  } | null>(null);

  // Active Players
  const [currentDrama, setCurrentDrama] = useState<Drama | null>(null);
  const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
  const [verticalReelDrama, setVerticalReelDrama] = useState<Drama | null>(null);
  const [verticalEpisodeIndex, setVerticalEpisodeIndex] = useState<number>(0);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<number | null>(null);

  // Hydrate IndexedDB video blobs for any episodes missing an active blob URL
  useEffect(() => {
    let cancelled = false;

    const hydrateLocalVideos = async () => {
      const missingIds: string[] = [];
      dramas.forEach(d => {
        d.episodes.forEach(ep => {
          if (
            ep.localVideoId &&
            !ep.videoUrl.startsWith('blob:') &&
            !hydratingIdsRef.current.has(ep.localVideoId)
          ) {
            missingIds.push(ep.localVideoId);
          }
        });
      });

      if (missingIds.length === 0) return;

      const uniqueIds = Array.from(new Set(missingIds));
      uniqueIds.forEach(id => hydratingIdsRef.current.add(id));

      const resolvedEntries: Array<[string, string]> = [];
      await Promise.all(
        uniqueIds.map(async localId => {
          const cached = objectUrlsRef.current.get(localId);
          if (cached) {
            resolvedEntries.push([localId, cached]);
            return;
          }
          const blob = await getVideoBlob(localId);
          if (blob && !cancelled) {
            const url = URL.createObjectURL(blob);
            objectUrlsRef.current.set(localId, url);
            resolvedEntries.push([localId, url]);
          }
        })
      );

      if (cancelled || resolvedEntries.length === 0) return;

      const urlLookup = new Map(resolvedEntries);
      const applyLookup = (drama: Drama): Drama => {
        let changed = false;
        const nextEpisodes = drama.episodes.map(ep => {
          if (ep.localVideoId && urlLookup.has(ep.localVideoId) && !ep.videoUrl.startsWith('blob:')) {
            changed = true;
            return { ...ep, videoUrl: urlLookup.get(ep.localVideoId)! };
          }
          return ep;
        });
        return changed ? { ...drama, episodes: nextEpisodes } : drama;
      };

      setDramas(prev => prev.map(applyLookup));
      setCurrentDrama(prev => (prev ? applyLookup(prev) : null));
      setCurrentEpisode(prev =>
        prev && prev.localVideoId && urlLookup.has(prev.localVideoId) && !prev.videoUrl.startsWith('blob:')
          ? { ...prev, videoUrl: urlLookup.get(prev.localVideoId)! }
          : prev
      );
      setVerticalReelDrama(prev => (prev ? applyLookup(prev) : null));
    };

    void hydrateLocalVideos();

    return () => {
      cancelled = true;
    };
  }, [dramas]);

  // Revoke object URLs on provider unmount
  useEffect(() => {
    const urlsMap = objectUrlsRef.current;
    return () => {
      urlsMap.forEach(url => {
        if (url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
      urlsMap.clear();
    };
  }, []);

  // Persist user-uploaded dramas & appended episodes (without raw blob URLs)
  useEffect(() => {
    const userDramas = dramas
      .filter(d => d.isUserUploaded)
      .map(sanitizeDramaForStorage);

    const safeWrite = (key: string, items: Drama[]) => {
      try {
        localStorage.setItem(key, JSON.stringify(items));
      } catch {
        // Retry without large inline base64 thumbnails so uploaded video metadata is never lost
        try {
          const compact = items.map(d => ({
            ...d,
            posterUrl: d.posterUrl.startsWith('data:') ? CLOUD_FALLBACK_POSTER : d.posterUrl,
            backdropUrl: d.backdropUrl.startsWith('data:') ? CLOUD_FALLBACK_POSTER : d.backdropUrl,
            episodes: d.episodes.map(ep => ({
              ...ep,
              thumbnail: ep.thumbnail.startsWith('data:') ? CLOUD_FALLBACK_POSTER : ep.thumbnail
            }))
          }));
          localStorage.setItem(key, JSON.stringify(compact));
        } catch {
          // Ignore storage quota errors gracefully
        }
      }
    };

    safeWrite(USER_DRAMAS_STORAGE_KEY, userDramas);

    const appendedMap: Record<string, Episode[]> = {};
    dramas.forEach(d => {
      if (!builtInIds.current.has(d.id)) return;
      const uploadedEps = d.episodes
        .filter(ep => ep.isUserUploaded)
        .map(sanitizeEpisodeForStorage);
      if (uploadedEps.length > 0) {
        appendedMap[d.id] = uploadedEps;
      }
    });
    try {
      localStorage.setItem(USER_EPISODES_STORAGE_KEY, JSON.stringify(appendedMap));
    } catch {
      try {
        const compactMap: Record<string, Episode[]> = {};
        Object.entries(appendedMap).forEach(([id, eps]) => {
          compactMap[id] = eps.map(ep => ({
            ...ep,
            thumbnail: ep.thumbnail.startsWith('data:') ? CLOUD_FALLBACK_POSTER : ep.thumbnail
          }));
        });
        localStorage.setItem(USER_EPISODES_STORAGE_KEY, JSON.stringify(compactMap));
      } catch {
        // Ignore storage quota errors gracefully
      }
    }
  }, [dramas]);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('dramaku_coins', coins.toString());
  }, [coins]);

  useEffect(() => {
    localStorage.setItem('dramaku_watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem('dramaku_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('dramaku_unlocked', JSON.stringify(unlockedEpisodes));
  }, [unlockedEpisodes]);

  useEffect(() => {
    localStorage.setItem('dramaku_likes', JSON.stringify(likedDramas));
  }, [likedDramas]);

  // Load userState & public cloud dramas when authenticated
  useEffect(() => {
    if (!authReady || !user || !userStateReady) {
      if (!user) cloudHydratedRef.current = null;
      return;
    }
    if (cloudHydratedRef.current === user.uid) return;
    cloudHydratedRef.current = user.uid;

    let cancelled = false;

    const loadCloudData = async () => {
      // 1. Load userState/{uid}
      const statePath = `userStates/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'userStates', user.uid));
        if (snap.exists() && !cancelled) {
          const data = snap.data() as {
            coins?: number;
            watchlist?: string[];
            likedDramas?: string[];
            unlockedEpisodes?: string[];
            recentHistory?: WatchHistoryItem[];
          };
          skipNextStatePushRef.current = true;
          if (typeof data.coins === 'number') setCoins(data.coins);
          if (Array.isArray(data.watchlist)) setWatchlist(data.watchlist);
          if (Array.isArray(data.likedDramas)) setLikedDramas(data.likedDramas);
          if (Array.isArray(data.unlockedEpisodes)) setUnlockedEpisodes(data.unlockedEpisodes);
          if (Array.isArray(data.recentHistory) && data.recentHistory.length > 0) {
            setHistory(data.recentHistory);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, statePath);
      }

      // 2. Load public cloud dramas (with bounded query matching security rule)
      try {
        const q = query(
          collection(db, 'dramas'),
          where('isPublic', '==', true),
          limit(40)
        );
        const dramaSnaps = await getDocs(q);
        if (cancelled || dramaSnaps.empty) return;

        const cloudDramas: Drama[] = [];
        for (const dSnap of dramaSnaps.docs) {
          const d = dSnap.data() as {
            id: string;
            ownerId: string;
            ownerName: string;
            title: string;
            tagline: string;
            synopsis: string;
            category: Drama['category'];
            genres: Drama['genres'];
            posterUrl: string;
            backdropUrl: string;
            status: Drama['status'];
            releaseYear: number;
            country: string;
          };

          const epSnaps = await getDocs(
            query(collection(db, 'dramas', d.id, 'episodes'), limit(50))
          );
          const eps: Episode[] = epSnaps.docs
            .map(eSnap => {
              const ep = eSnap.data() as {
                id: string;
                episodeNumber: number;
                title: string;
                duration: string;
                durationSec: number;
                thumbnail: string;
                videoUrl: string;
                isLocalOnly: boolean;
                isVip: boolean;
                costCoins: number;
                synopsis: string;
              };
              return {
                id: ep.id,
                episodeNumber: ep.episodeNumber,
                title: ep.title,
                duration: ep.duration,
                durationSec: ep.durationSec,
                thumbnail: ep.thumbnail || d.posterUrl || CLOUD_FALLBACK_POSTER,
                videoUrl: ep.videoUrl || '',
                isLocalOnly: Boolean(ep.isLocalOnly),
                isVip: ep.isVip,
                costCoins: ep.costCoins,
                synopsis: ep.synopsis,
                danmaku: [],
                isUserUploaded: true
              };
            })
            .sort((a, b) => a.episodeNumber - b.episodeNumber);

          cloudDramas.push({
            id: d.id,
            ownerId: d.ownerId,
            title: d.title,
            tagline: d.tagline,
            synopsis: d.synopsis,
            category: d.category,
            genres: d.genres,
            posterUrl: d.posterUrl || CLOUD_FALLBACK_POSTER,
            backdropUrl: d.backdropUrl || CLOUD_FALLBACK_POSTER,
            rating: 9.5,
            views: '0.1K',
            totalEpisodes: Math.max(1, eps.length),
            status: d.status,
            releaseYear: d.releaseYear,
            country: d.country,
            matchScore: 98,
            episodes: eps,
            cast: [
              {
                name: d.ownerName || 'Kreator Dramaku',
                role: 'Kontributor Cloud',
                avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'
              }
            ],
            reviews: [],
            isUserUploaded: true
          });
        }

        if (!cancelled && cloudDramas.length > 0) {
          setDramas(prev => {
            const existingMap = new Map<string, Drama>(prev.map(item => [item.id, item]));
            const additions: Drama[] = [];
            cloudDramas.forEach(cd => {
              const localVersion = existingMap.get(cd.id);
              if (!localVersion) {
                additions.push(cd);
              } else {
                // Merge any cloud episodes or valid cloud video URLs into local version
                const localEpMap = new Map<string, Episode>(
                  localVersion.episodes.map(ep => [ep.id, ep])
                );
                cd.episodes.forEach(cloudEp => {
                  const localEp = localEpMap.get(cloudEp.id);
                  if (!localEp) {
                    localEpMap.set(cloudEp.id, cloudEp);
                  } else if (!localEp.videoUrl && cloudEp.videoUrl) {
                    localEpMap.set(cloudEp.id, {
                      ...localEp,
                      videoUrl: cloudEp.videoUrl,
                      isLocalOnly: false
                    });
                  } else if (!localEp.localVideoId && !localEp.videoUrl && cloudEp.isLocalOnly) {
                    localEpMap.set(cloudEp.id, { ...localEp, isLocalOnly: true });
                  }
                });
                const mergedEps = Array.from(localEpMap.values()).sort(
                  (a, b) => a.episodeNumber - b.episodeNumber
                );
                existingMap.set(cd.id, {
                  ...localVersion,
                  ownerId: localVersion.ownerId || cd.ownerId,
                  episodes: mergedEps,
                  totalEpisodes: Math.max(localVersion.totalEpisodes, mergedEps.length)
                });
              }
            });
            return [...additions, ...Array.from(existingMap.values())];
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'dramas');
      } finally {
        if (!cancelled) {
          setLastCloudSyncAt(Date.now());
        }
      }
    };

    void loadCloudData();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, userStateReady]);

  // Debounced targeted write to userStates/{uid}
  useEffect(() => {
    if (!authReady || !user || !userStateReady || !user.emailVerified) return;
    if (skipNextStatePushRef.current) {
      skipNextStatePushRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      const statePath = `userStates/${user.uid}`;
      try {
        await updateDoc(doc(db, 'userStates', user.uid), {
          coins: Math.max(0, Math.min(10000000, Math.round(coins))),
          watchlist: watchlist.slice(0, 100),
          likedDramas: likedDramas.slice(0, 200),
          unlockedEpisodes: unlockedEpisodes.slice(0, 300),
          recentHistory: history.slice(0, 50),
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, statePath);
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authReady, user, userStateReady, coins, watchlist, likedDramas, unlockedEpisodes, history]);

  const toggleDanmaku = () => {
    setIsDanmakuEnabled(prev => !prev);
  };

  const addCoins = (amount: number) => {
    setCoins(prev => prev + amount);
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#ffd700', '#ff9800', '#ff4500']
    });
  };

  const unlockEpisode = (episodeId: string, cost: number): boolean => {
    if (coins < cost) {
      return false;
    }
    setCoins(prev => prev - cost);
    setUnlockedEpisodes(prev => [...prev, episodeId]);
    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#ff007f', '#7928ca', '#00dfd8']
    });
    return true;
  };

  const toggleWatchlist = (dramaId: string) => {
    setWatchlist(prev => 
      prev.includes(dramaId) 
        ? prev.filter(id => id !== dramaId)
        : [...prev, dramaId]
    );
  };

  const isWatchlisted = (dramaId: string) => watchlist.includes(dramaId);

  const toggleLike = (dramaId: string) => {
    setLikedDramas(prev => 
      prev.includes(dramaId)
        ? prev.filter(id => id !== dramaId)
        : [...prev, dramaId]
    );
  };

  const isLiked = (dramaId: string) => likedDramas.includes(dramaId);

  const recordHistory = (
    dramaId: string,
    episodeId: string,
    progressSec?: number,
    durationSec?: number
  ) => {
    setHistory(prev => {
      const existing = prev.find(item => item.dramaId === dramaId && item.episodeId === episodeId);
      const filtered = prev.filter(item => item.dramaId !== dramaId);
      const nextProgress =
        typeof progressSec === 'number' && Number.isFinite(progressSec)
          ? Math.max(0, Math.round(progressSec))
          : existing?.progressSec || 0;
      const nextDuration =
        typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0
          ? Math.round(durationSec)
          : existing?.durationSec || 0;
      return [
        {
          dramaId,
          episodeId,
          updatedAt: Date.now(),
          progressSec: nextProgress,
          durationSec: nextDuration
        },
        ...filtered
      ].slice(0, 50);
    });
  };

  const updateWatchProgress = (
    dramaId: string,
    episodeId: string,
    progressSec: number,
    durationSec: number
  ) => {
    recordHistory(dramaId, episodeId, progressSec, durationSec);
  };

  const removeFromHistory = (dramaId: string) => {
    setHistory(prev => prev.filter(item => item.dramaId !== dramaId));
  };

  const playCinemaDrama = (drama: Drama, episode?: Episode, startSec?: number) => {
    const targetEp = episode || drama.episodes[0];
    setCurrentDrama(drama);
    setCurrentEpisode(targetEp);
    setVerticalReelDrama(null);
    if (targetEp) {
      if (typeof startSec === 'number' && startSec > 2) {
        setResumeTarget({ dramaId: drama.id, episodeId: targetEp.id, progressSec: startSec });
      } else {
        setResumeTarget(null);
      }
      recordHistory(drama.id, targetEp.id, startSec, targetEp.durationSec);
    }
  };

  const playVerticalReel = (drama: Drama, episodeIndex: number = 0) => {
    setVerticalReelDrama(drama);
    setVerticalEpisodeIndex(episodeIndex);
    setCurrentDrama(null);
    setCurrentEpisode(null);
    setResumeTarget(null);
    const ep = drama.episodes[episodeIndex];
    if (ep) {
      recordHistory(drama.id, ep.id, 0, ep.durationSec);
    }
  };

  const closeAllPlayers = () => {
    setCurrentDrama(null);
    setCurrentEpisode(null);
    setVerticalReelDrama(null);
    setResumeTarget(null);
  };

  const postDanmaku = (episodeId: string, text: string, color: string = '#ffd666') => {
    const newComment: DanmakuComment = {
      id: `user-dm-${Date.now()}`,
      timeSec: 1, // trigger shortly
      text,
      color,
      senderName: 'Kamu'
    };
    setUserDanmakuList(prev => ({
      ...prev,
      [episodeId]: [...(prev[episodeId] || []), newComment]
    }));
  };

  const addReviewToDrama = (dramaId: string, rating: number, comment: string) => {
    setDramas(prevDramas =>
      prevDramas.map(d => {
        if (d.id !== dramaId) return d;
        const newReview = {
          id: `rev-${Date.now()}`,
          userName: 'Penonton Setia (Kamu)',
          userAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
          rating,
          date: 'Baru saja',
          comment,
          likes: 1
        };
        return {
          ...d,
          reviews: [newReview, ...d.reviews]
        };
      })
    );
  };

  const addDrama = (drama: Drama) => {
    const approvedPublic = Boolean(isAdmin);
    const ownedDrama: Drama = user
      ? { ...drama, ownerId: user.uid, isPublic: approvedPublic }
      : { ...drama, isPublic: approvedPublic };
    ownedDrama.episodes.forEach(ep => {
      if (ep.localVideoId && ep.videoUrl.startsWith('blob:')) {
        objectUrlsRef.current.set(ep.localVideoId, ep.videoUrl);
      }
    });
    setDramas(prev => [ownedDrama, ...prev]);

    if (user && user.emailVerified) {
      const safePoster = toSafeCloudUrl(ownedDrama.posterUrl, 500, CLOUD_FALLBACK_POSTER);
      const safeBackdrop = toSafeCloudUrl(ownedDrama.backdropUrl, 500, safePoster);
      const dramaPath = `dramas/${ownedDrama.id}`;
      void (async () => {
        try {
          await setDoc(doc(db, 'dramas', ownedDrama.id), {
            id: ownedDrama.id,
            ownerId: user.uid,
            ownerName: (user.displayName || user.email?.split('@')[0] || 'Kreator Dramaku').slice(0, 100),
            title: ownedDrama.title.slice(0, 140),
            tagline: (ownedDrama.tagline || '').slice(0, 220),
            synopsis: ownedDrama.synopsis.slice(0, 2000),
            category: ownedDrama.category === 'all' ? 'short_vertical' : ownedDrama.category,
            genres: ownedDrama.genres.slice(0, 3),
            posterUrl: safePoster,
            backdropUrl: safeBackdrop,
            status: ownedDrama.status,
            releaseYear: Math.max(2000, Math.min(2100, ownedDrama.releaseYear || 2026)),
            country: (ownedDrama.country || 'Indonesia').slice(0, 80),
            isPublic: approvedPublic,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });

          const firstEp = ownedDrama.episodes[0];
          if (firstEp) {
            await setDoc(doc(db, 'dramas', ownedDrama.id, 'episodes', firstEp.id), {
              id: firstEp.id,
              dramaId: ownedDrama.id,
              ownerId: user.uid,
              episodeNumber: Math.max(1, firstEp.episodeNumber),
              title: firstEp.title.slice(0, 160),
              duration: (firstEp.duration || '01:00').slice(0, 16),
              durationSec: Math.max(1, Math.min(36000, Math.round(firstEp.durationSec || 60))),
              thumbnail: toSafeCloudUrl(firstEp.thumbnail, 500, safePoster),
              videoUrl: firstEp.localVideoId ? '' : toSafeCloudUrl(firstEp.videoUrl, 1000, ''),
              isLocalOnly: Boolean(firstEp.localVideoId),
              isVip: Boolean(firstEp.isVip),
              costCoins: Math.max(0, Math.min(500, Math.round(firstEp.costCoins || 0))),
              synopsis: (firstEp.synopsis || '').slice(0, 1000),
              createdAt: serverTimestamp()
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, dramaPath);
        }
      })();
    }

    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#e11d48', '#a855f7', '#fbbf24']
    });
  };

  const addEpisodeToDrama = (dramaId: string, episode: Episode) => {
    if (episode.localVideoId && episode.videoUrl.startsWith('blob:')) {
      objectUrlsRef.current.set(episode.localVideoId, episode.videoUrl);
    }
    const parentDrama = dramas.find(d => d.id === dramaId);
    setDramas(prev =>
      prev.map(d => {
        if (d.id !== dramaId) return d;
        const nextEpisodes = [...d.episodes, episode];
        return {
          ...d,
          episodes: nextEpisodes,
          totalEpisodes: Math.max(d.totalEpisodes + 1, nextEpisodes.length)
        };
      })
    );

    if (
      user &&
      user.emailVerified &&
      parentDrama?.isUserUploaded &&
      (parentDrama.ownerId === user.uid || isAdmin)
    ) {
      const epPath = `dramas/${dramaId}/episodes/${episode.id}`;
      void setDoc(doc(db, 'dramas', dramaId, 'episodes', episode.id), {
        id: episode.id,
        dramaId,
        ownerId: user.uid,
        episodeNumber: Math.max(1, episode.episodeNumber),
        title: episode.title.slice(0, 160),
        duration: (episode.duration || '01:00').slice(0, 16),
        durationSec: Math.max(1, Math.min(36000, Math.round(episode.durationSec || 60))),
        thumbnail: toSafeCloudUrl(episode.thumbnail, 500, CLOUD_FALLBACK_POSTER),
        videoUrl: episode.localVideoId ? '' : toSafeCloudUrl(episode.videoUrl, 1000, ''),
        isLocalOnly: Boolean(episode.localVideoId),
        isVip: Boolean(episode.isVip),
        costCoins: Math.max(0, Math.min(500, Math.round(episode.costCoins || 0))),
        synopsis: (episode.synopsis || '').slice(0, 1000),
        createdAt: serverTimestamp()
      }).catch(error => {
        handleFirestoreError(error, OperationType.CREATE, epPath);
      });
    }

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#10b981', '#a855f7', '#fbbf24']
    });
  };

  const deleteUploadedDrama = async (dramaId: string) => {
    const target = dramas.find(d => d.id === dramaId && d.isUserUploaded);
    if (!target) return;

    const localIds = target.episodes
      .map(ep => ep.localVideoId)
      .filter((id): id is string => Boolean(id));

    await Promise.all(
      localIds.map(async id => {
        const activeUrl = objectUrlsRef.current.get(id);
        if (activeUrl && activeUrl.startsWith('blob:')) {
          URL.revokeObjectURL(activeUrl);
        }
        objectUrlsRef.current.delete(id);
        await deleteVideoBlob(id);
      })
    );

    if (
      user &&
      user.emailVerified &&
      target.ownerId &&
      (target.ownerId === user.uid || isAdmin)
    ) {
      const dramaPath = `dramas/${dramaId}`;
      try {
        await Promise.all(
          target.episodes.map(ep => deleteDoc(doc(db, 'dramas', dramaId, 'episodes', ep.id)))
        );
        await deleteDoc(doc(db, 'dramas', dramaId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, dramaPath);
      }
    }

    if (currentDrama?.id === dramaId || verticalReelDrama?.id === dramaId) {
      closeAllPlayers();
    }

    setDramas(prev => prev.filter(d => d.id !== dramaId));
    setWatchlist(prev => prev.filter(id => id !== dramaId));
    setLikedDramas(prev => prev.filter(id => id !== dramaId));
    setHistory(prev => prev.filter(item => item.dramaId !== dramaId));
  };

  const deleteUploadedEpisode = async (dramaId: string, episodeId: string) => {
    const targetDrama = dramas.find(d => d.id === dramaId);
    const targetEp = targetDrama?.episodes.find(
      ep => ep.id === episodeId && ep.isUserUploaded
    );
    if (!targetDrama || !targetEp) return;

    if (targetEp.localVideoId) {
      const activeUrl = objectUrlsRef.current.get(targetEp.localVideoId);
      if (activeUrl && activeUrl.startsWith('blob:')) {
        URL.revokeObjectURL(activeUrl);
      }
      objectUrlsRef.current.delete(targetEp.localVideoId);
      await deleteVideoBlob(targetEp.localVideoId);
    }

    if (
      user &&
      user.emailVerified &&
      targetDrama.ownerId &&
      (targetDrama.ownerId === user.uid || isAdmin)
    ) {
      const epPath = `dramas/${dramaId}/episodes/${episodeId}`;
      try {
        await deleteDoc(doc(db, 'dramas', dramaId, 'episodes', episodeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, epPath);
      }
    }

    if (currentEpisode?.id === episodeId) {
      closeAllPlayers();
    }

    setDramas(prev =>
      prev.map(d => {
        if (d.id !== dramaId) return d;
        const nextEpisodes = d.episodes.filter(ep => ep.id !== episodeId);
        return {
          ...d,
          episodes: nextEpisodes,
          totalEpisodes: Math.max(nextEpisodes.length, d.isUserUploaded ? nextEpisodes.length : d.totalEpisodes - 1)
        };
      })
    );
  };

  // Owner approves or hides a contributor-uploaded drama
  const moderateDramaVisibility = async (dramaId: string, isPublic: boolean): Promise<void> => {
    if (!isAdmin || !user || !user.emailVerified) {
      throw new Error('Hanya pemilik platform yang dapat memoderasi tayangan drama.');
    }
    const dramaPath = `dramas/${dramaId}`;
    try {
      await updateDoc(doc(db, 'dramas', dramaId), {
        isPublic,
        updatedAt: serverTimestamp()
      });
      setDramas(prev =>
        prev.map(d => (d.id === dramaId ? { ...d, isPublic } : d))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, dramaPath);
    }
  };

  // Manual re-sync of public dramas & episodes from Firebase Firestore
  const syncCloudCatalog = async (): Promise<{ ok: boolean; dramaCount: number; message: string }> => {
    if (!user) {
      return {
        ok: false,
        dramaCount: 0,
        message: 'Masuk dengan akun Google terlebih dahulu untuk menyinkronkan data dari Firebase Cloud.'
      };
    }

    setIsCloudSyncing(true);
    try {
      const q = isAdmin
        ? query(collection(db, 'dramas'), limit(60))
        : query(collection(db, 'dramas'), where('isPublic', '==', true), limit(40));
      const dramaSnaps = await getDocs(q);
      const docMap = new Map(dramaSnaps.docs.map(s => [s.id, s]));

      // Also include the signed-in contributor's own pending (isPublic: false) dramas
      if (!isAdmin && user) {
        try {
          const ownSnaps = await getDocs(
            query(collection(db, 'dramas'), where('ownerId', '==', user.uid), limit(25))
          );
          ownSnaps.docs.forEach(s => docMap.set(s.id, s));
        } catch {
          // Best-effort; public catalog still loads cleanly
        }
      }

      const cloudDramas: Drama[] = [];

      for (const dSnap of Array.from(docMap.values())) {
        const d = dSnap.data() as {
          id: string;
          ownerId: string;
          ownerName: string;
          title: string;
          tagline: string;
          synopsis: string;
          category: Drama['category'];
          genres: Drama['genres'];
          posterUrl: string;
          backdropUrl: string;
          status: Drama['status'];
          releaseYear: number;
          country: string;
          isPublic?: boolean;
        };

        const epSnaps = await getDocs(query(collection(db, 'dramas', d.id, 'episodes'), limit(50)));
        const eps: Episode[] = epSnaps.docs
          .map(eSnap => {
            const ep = eSnap.data() as {
              id: string;
              episodeNumber: number;
              title: string;
              duration: string;
              durationSec: number;
              thumbnail: string;
              videoUrl: string;
              isLocalOnly: boolean;
              isVip: boolean;
              costCoins: number;
              synopsis: string;
            };
            return {
              id: ep.id,
              episodeNumber: ep.episodeNumber,
              title: ep.title,
              duration: ep.duration,
              durationSec: ep.durationSec,
              thumbnail: ep.thumbnail || d.posterUrl || CLOUD_FALLBACK_POSTER,
              videoUrl: ep.videoUrl || '',
              isLocalOnly: Boolean(ep.isLocalOnly),
              isVip: ep.isVip,
              costCoins: ep.costCoins,
              synopsis: ep.synopsis,
              danmaku: [],
              isUserUploaded: true
            };
          })
          .sort((a, b) => a.episodeNumber - b.episodeNumber);

        cloudDramas.push({
          id: d.id,
          ownerId: d.ownerId,
          title: d.title,
          tagline: d.tagline,
          synopsis: d.synopsis,
          category: d.category,
          genres: d.genres,
          posterUrl: d.posterUrl || CLOUD_FALLBACK_POSTER,
          backdropUrl: d.backdropUrl || CLOUD_FALLBACK_POSTER,
          rating: 9.5,
          views: '0.1K',
          totalEpisodes: Math.max(1, eps.length),
          status: d.status,
          releaseYear: d.releaseYear,
          country: d.country,
          matchScore: 98,
          episodes: eps,
          cast: [
            {
              name: d.ownerName || 'Kreator Dramaku',
              role: 'Kontributor Cloud',
              avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80'
            }
          ],
          reviews: [],
          isUserUploaded: true,
          isPublic: d.isPublic !== false
        });
      }

      if (cloudDramas.length > 0) {
        setDramas(prev => {
          const existingMap = new Map<string, Drama>(prev.map(item => [item.id, item]));
          const additions: Drama[] = [];
          cloudDramas.forEach(cd => {
            const localVersion = existingMap.get(cd.id);
            if (!localVersion) {
              additions.push(cd);
            } else {
              const localEpMap = new Map<string, Episode>(
                localVersion.episodes.map(ep => [ep.id, ep])
              );
              cd.episodes.forEach(cloudEp => {
                const localEp = localEpMap.get(cloudEp.id);
                if (!localEp) {
                  localEpMap.set(cloudEp.id, cloudEp);
                } else if (!localEp.videoUrl && cloudEp.videoUrl) {
                  localEpMap.set(cloudEp.id, {
                    ...localEp,
                    videoUrl: cloudEp.videoUrl,
                    isLocalOnly: false
                  });
                } else if (!localEp.localVideoId && !localEp.videoUrl && cloudEp.isLocalOnly) {
                  localEpMap.set(cloudEp.id, { ...localEp, isLocalOnly: true });
                }
              });
              const mergedEps = Array.from(localEpMap.values()).sort(
                (a, b) => a.episodeNumber - b.episodeNumber
              );
              existingMap.set(cd.id, {
                ...localVersion,
                ownerId: localVersion.ownerId || cd.ownerId,
                isPublic: cd.isPublic,
                episodes: mergedEps,
                totalEpisodes: Math.max(localVersion.totalEpisodes, mergedEps.length)
              });
            }
          });
          return [...additions, ...Array.from(existingMap.values())];
        });
      }

      setLastCloudSyncAt(Date.now());
      return {
        ok: true,
        dramaCount: cloudDramas.length,
        message: `Berhasil sinkronisasi ${cloudDramas.length} drama publik dari Firebase Firestore.`
      };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : error instanceof Error
          ? error.message
          : 'firestore/error';
      return {
        ok: false,
        dramaCount: 0,
        message: `Gagal sinkronisasi katalog cloud (${code}). Periksa koneksi dan aturan Firestore.`
      };
    } finally {
      setIsCloudSyncing(false);
    }
  };

  // Promote a local IndexedDB video episode to Firebase Storage + Firestore
  const syncLocalEpisodeToCloud = async (
    dramaId: string,
    episodeId: string
  ): Promise<{ ok: boolean; message: string; errorCode?: string }> => {
    if (!user || !user.emailVerified) {
      return {
        ok: false,
        message: 'Masuk dengan akun Google terverifikasi terlebih dahulu untuk mengupload ke Firebase Cloud.'
      };
    }

    const drama = dramas.find(d => d.id === dramaId);
    const ep = drama?.episodes.find(e => e.id === episodeId);
    if (!drama || !ep) {
      return { ok: false, message: 'Data drama atau episode tidak ditemukan.' };
    }
    if (!ep.localVideoId) {
      return { ok: false, message: 'Episode ini tidak memiliki file video lokal untuk disinkronkan.' };
    }

    const blob = await getVideoBlob(ep.localVideoId);
    if (!blob) {
      return {
        ok: false,
        message: 'File video lokal tidak ditemukan di browser perangkat ini. Upload ulang file video terlebih dahulu.'
      };
    }

    setIsCloudSyncing(true);
    try {
      const safeExt = blob.type.includes('webm')
        ? 'webm'
        : blob.type.includes('quicktime')
        ? 'mov'
        : 'mp4';
      const storageRef = ref(storage, `videos/${user.uid}/${ep.localVideoId}.${safeExt}`);
      const uploadTask = uploadBytesResumable(storageRef, blob, {
        contentType: blob.type || `video/${safeExt === 'mov' ? 'quicktime' : safeExt}`
      });

      const downloadUrl = await new Promise<string>((resolve, reject) => {
        let settled = false;
        let stallTimer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            uploadTask.cancel();
            reject(new Error('storage/timeout'));
          }
        }, 12000);

        const resetTimer = () => {
          window.clearTimeout(stallTimer);
          stallTimer = window.setTimeout(() => {
            if (!settled) {
              settled = true;
              uploadTask.cancel();
              reject(new Error('storage/timeout'));
            }
          }, 15000);
        };

        uploadTask.on(
          'state_changed',
          snap => {
            if (snap.bytesTransferred > 0) resetTimer();
          },
          err => {
            if (!settled) {
              settled = true;
              window.clearTimeout(stallTimer);
              reject(err);
            }
          },
          async () => {
            if (settled) return;
            settled = true;
            window.clearTimeout(stallTimer);
            try {
              resolve(await getDownloadURL(uploadTask.snapshot.ref));
            } catch (urlErr) {
              reject(urlErr);
            }
          }
        );
      });

      // Best-effort upload for data URL thumbnail
      let finalThumb = ep.thumbnail;
      if (finalThumb.startsWith('data:image/')) {
        try {
          const thumbRef = ref(storage, `thumbnails/${user.uid}/${ep.localVideoId}.jpg`);
          await uploadString(thumbRef, finalThumb, 'data_url');
          finalThumb = await getDownloadURL(thumbRef);
        } catch {
          // Keep existing thumbnail if image upload fails
        }
      }
      const safeThumb = toSafeCloudUrl(finalThumb, 500, CLOUD_FALLBACK_POSTER);

      // Ensure parent drama doc exists in Firestore if this drama is user-uploaded
      const dramaRef = doc(db, 'dramas', drama.id);
      const dramaSnap = await getDoc(dramaRef);
      if (!dramaSnap.exists() && drama.isUserUploaded) {
        const safePoster = toSafeCloudUrl(drama.posterUrl, 500, safeThumb);
        await setDoc(dramaRef, {
          id: drama.id,
          ownerId: user.uid,
          ownerName: (user.displayName || user.email?.split('@')[0] || 'Kreator Dramaku').slice(0, 100),
          title: drama.title.slice(0, 140),
          tagline: (drama.tagline || '').slice(0, 220),
          synopsis: drama.synopsis.slice(0, 2000),
          category: drama.category === 'all' ? 'short_vertical' : drama.category,
          genres: drama.genres.slice(0, 3),
          posterUrl: safePoster,
          backdropUrl: toSafeCloudUrl(drama.backdropUrl, 500, safePoster),
          status: drama.status,
          releaseYear: Math.max(2000, Math.min(2100, drama.releaseYear || 2026)),
          country: (drama.country || 'Indonesia').slice(0, 80),
          isPublic: Boolean(isAdmin),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      // Create or update episode document in Firestore with cloud videoUrl
      const epRef = doc(db, 'dramas', drama.id, 'episodes', ep.id);
      const epSnap = await getDoc(epRef);
      if (epSnap.exists()) {
        await updateDoc(epRef, {
          videoUrl: downloadUrl.slice(0, 1000),
          thumbnail: safeThumb,
          isLocalOnly: false
        });
      } else {
        await setDoc(epRef, {
          id: ep.id,
          dramaId: drama.id,
          ownerId: user.uid,
          episodeNumber: Math.max(1, ep.episodeNumber),
          title: ep.title.slice(0, 160),
          duration: (ep.duration || '01:00').slice(0, 16),
          durationSec: Math.max(1, Math.min(36000, Math.round(ep.durationSec || 60))),
          thumbnail: safeThumb,
          videoUrl: downloadUrl.slice(0, 1000),
          isLocalOnly: false,
          isVip: Boolean(ep.isVip),
          costCoins: Math.max(0, Math.min(500, Math.round(ep.costCoins || 0))),
          synopsis: (ep.synopsis || '').slice(0, 1000),
          createdAt: serverTimestamp()
        });
      }

      const patchDrama = (item: Drama): Drama =>
        item.id !== dramaId
          ? item
          : {
              ...item,
              ownerId: item.ownerId || user.uid,
              episodes: item.episodes.map(e =>
                e.id === episodeId
                  ? {
                      ...e,
                      videoUrl: downloadUrl,
                      thumbnail: safeThumb,
                      localVideoId: undefined,
                      isLocalOnly: false
                    }
                  : e
              )
            };

      setDramas(prev => prev.map(patchDrama));
      setCurrentDrama(prev => (prev ? patchDrama(prev) : null));
      setCurrentEpisode(prev =>
        prev && prev.id === episodeId
          ? {
              ...prev,
              videoUrl: downloadUrl,
              thumbnail: safeThumb,
              localVideoId: undefined,
              isLocalOnly: false
            }
          : prev
      );
      setVerticalReelDrama(prev => (prev ? patchDrama(prev) : null));
      setLastCloudSyncAt(Date.now());

      return {
        ok: true,
        message: `Episode "${ep.title}" berhasil diunggah ke Firebase Storage & disinkronkan ke Firestore!`
      };
    } catch (error) {
      const errorCode =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : error instanceof Error
          ? error.message
          : 'storage/error';
      return {
        ok: false,
        errorCode,
        message: `Gagal mengunggah ke Firebase Cloud (${errorCode}). Pastikan Firebase Storage & aturan akses di Firebase Console sudah diaktifkan.`
      };
    } finally {
      setIsCloudSyncing(false);
    }
  };

  return (
    <DramaContext.Provider
      value={{
        dramas,
        coins,
        watchlist,
        history,
        unlockedEpisodes,
        likedDramas,
        resumeTarget,
        clearResumeTarget: () => setResumeTarget(null),
        currentDrama,
        currentEpisode,
        verticalReelDrama,
        verticalEpisodeIndex,
        isDanmakuEnabled,
        userDanmakuList,
        toggleDanmaku,
        addCoins,
        unlockEpisode,
        toggleWatchlist,
        isWatchlisted,
        toggleLike,
        isLiked,
        playCinemaDrama,
        playVerticalReel,
        updateWatchProgress,
        removeFromHistory,
        setCurrentEpisode,
        closeAllPlayers,
        postDanmaku,
        addReviewToDrama,
        addDrama,
        addEpisodeToDrama,
        moderateDramaVisibility,
        deleteUploadedDrama,
        deleteUploadedEpisode,
        isCloudSyncing,
        lastCloudSyncAt,
        syncCloudCatalog,
        syncLocalEpisodeToCloud
      }}
    >
      {children}
    </DramaContext.Provider>
  );
};

export const useDrama = () => {
  const context = useContext(DramaContext);
  if (!context) {
    throw new Error('useDrama must be used within a DramaProvider');
  }
  return context;
};
