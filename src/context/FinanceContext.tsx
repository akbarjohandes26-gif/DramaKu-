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
  serverTimestamp,
  Timestamp,
  increment
} from 'firebase/firestore';
import {
  WithdrawalTransaction,
  WatchMission,
  PlayStoreCoinPackage,
  DramaRoyaltyItem,
  UserRole,
  PaymentConfig,
  PaymentOrder,
  PaymentChannel,
  OperatingCashEntry,
  OperatingCashType,
  OperatingCashCategory,
  OWNER_DEFAULT_PAYMENT_CONFIG
} from '../types/finance';
import { useDrama } from './DramaContext';
import { useAuth } from './AuthContext';
import { db, OperationType, handleFirestoreError } from '../firebase';

export const PLAYSTORE_PACKAGES: PlayStoreCoinPackage[] = [
  {
    id: 'sku_coins_100',
    coins: 100,
    bonusCoins: 0,
    priceRp: 15000,
    priceFormatted: 'Rp 15.000',
    playStoreSku: 'com.dramaku.coins.100',
    badge: 'Pemula'
  },
  {
    id: 'sku_coins_350',
    coins: 350,
    bonusCoins: 50,
    priceRp: 49000,
    priceFormatted: 'Rp 49.000',
    playStoreSku: 'com.dramaku.coins.350',
    badge: 'Paling Populer'
  },
  {
    id: 'sku_coins_800',
    coins: 800,
    bonusCoins: 150,
    priceRp: 99000,
    priceFormatted: 'Rp 99.000',
    playStoreSku: 'com.dramaku.coins.800',
    badge: 'Hemat 30%'
  },
  {
    id: 'sku_vip_monthly',
    coins: 1200,
    bonusCoins: 300,
    priceRp: 79000,
    priceFormatted: 'Rp 79.000/bln',
    playStoreSku: 'com.dramaku.sub.vip_monthly',
    badge: 'Sultan Pass',
    isSubscription: true
  }
];

const getTodayIsoDate = () => new Date().toISOString().slice(0, 10);

const INITIAL_MISSIONS: WatchMission[] = [
  {
    id: 'm1',
    title: 'Nonton 3 Episode Drama Pendek',
    description: 'Tonton 3 episode drama apa saja untuk klaim bonus koin VIP.',
    rewardRp: 0,
    rewardCoins: 25,
    currentCount: 0,
    targetCount: 3,
    completed: false,
    claimed: false,
    iconName: 'Tv'
  },
  {
    id: 'm2',
    title: 'Check-in Harian Penonton',
    description: 'Buka aplikasi Dramaku setiap hari untuk bonus koin loyalitas.',
    rewardRp: 0,
    rewardCoins: 15,
    currentCount: 1,
    targetCount: 1,
    completed: true,
    claimed: false,
    iconName: 'Calendar'
  },
  {
    id: 'm3',
    title: 'Tulis Ulasan & Rating Drama',
    description: 'Kirim ulasan pada drama favoritmu di pemutar video.',
    rewardRp: 0,
    rewardCoins: 20,
    currentCount: 0,
    targetCount: 1,
    completed: false,
    claimed: false,
    iconName: 'Star'
  },
  {
    id: 'm4',
    title: 'Bagikan Drama ke Teman / Sosmed',
    description: 'Klik tombol Bagikan pada halaman detail atau pemutar drama.',
    rewardRp: 0,
    rewardCoins: 30,
    currentCount: 0,
    targetCount: 1,
    completed: false,
    claimed: false,
    iconName: 'Share2'
  }
];

const ZERO_OWNER_STATS = {
  totalGmvRp: 0,
  iapRevenueRp: 0,
  adRevenueRp: 0,
  creatorPayoutsRp: 0,
  platformNetRp: 0
};

interface FinanceContextType {
  // Balances per role
  viewerBalanceRp: number;
  creatorBalanceRp: number;
  ownerBalanceRp: number;
  creatorRoyalties: DramaRoyaltyItem[];

  // Platform Owner Stats
  ownerStats: {
    totalGmvRp: number;
    iapRevenueRp: number;
    adRevenueRp: number;
    creatorPayoutsRp: number;
    platformNetRp: number;
  };

  // Withdrawals, Orders, Payment Config, Operating Cash & Missions
  withdrawals: WithdrawalTransaction[];
  paymentConfig: PaymentConfig;
  paymentOrders: PaymentOrder[];
  operatingCashEntries: OperatingCashEntry[];
  missions: WatchMission[];

  // Actions
  claimMissionReward: (missionId: string) => void;
  recordEpisodeWatch: () => void;
  recordMissionEvent: (missionId: 'm3' | 'm4') => void;
  addOperatingCashEntry: (params: {
    type: OperatingCashType;
    category: OperatingCashCategory;
    title: string;
    amountRp: number;
    dateIso: string;
    note?: string;
  }) => Promise<void>;
  deleteOperatingCashEntry: (entryId: string) => Promise<void>;
  submitWithdrawal: (
    role: UserRole,
    amountRp: number,
    methodType: 'ewallet' | 'bank',
    provider: any,
    accountNumber: string,
    accountName: string
  ) => Promise<WithdrawalTransaction>;
  updateWithdrawalStatus: (
    withdrawalId: string,
    newStatus: 'Berhasil Ditransfer' | 'Ditolak',
    note?: string
  ) => Promise<void>;
  updatePaymentConfig: (next: PaymentConfig) => Promise<void>;
  refreshPaymentOrders: () => Promise<void>;
  createPaymentOrder: (params: {
    pkg: PlayStoreCoinPackage;
    channel: PaymentChannel;
    paymentMethodLabel: string;
    externalOrderId?: string;
    redirectUrl?: string;
    withUniqueCode?: boolean;
  }) => Promise<PaymentOrder>;
  submitPaymentProof: (
    orderId: string,
    proofReference: string,
    paymentMethodLabel?: string
  ) => Promise<void>;
  approvePaymentOrder: (orderId: string, note?: string) => Promise<void>;
  rejectPaymentOrder: (orderId: string, note?: string) => Promise<void>;
  buyPlayStoreCoins: (pkg: PlayStoreCoinPackage, paymentMethodName: string) => Promise<boolean>;
  sendTipToCreator: (dramaId: string, dramaTitle: string, amountRp: number) => boolean;
  registerContributorWork: (title: string, dramaId?: string) => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addCoins } = useDrama();
  const { user, authReady, userStateReady, isAdmin } = useAuth();
  const cloudHydratedRef = useRef<string | null>(null);
  const skipNextBalancePushRef = useRef<boolean>(false);
  const lastCheckInDateRef = useRef<string>('');
  const watchedCountRef = useRef<number>(0);
  const completedMissionIdsRef = useRef<string[]>([]);
  const [operatingCashEntries, setOperatingCashEntries] = useState<OperatingCashEntry[]>([]);

  // Viewer Balance in Rupiah (starts at 0 for real accounts)
  const [viewerBalanceRp, setViewerBalanceRp] = useState<number>(() => {
    const saved = localStorage.getItem('dramaku_viewer_rp');
    const parsed = saved !== null ? parseInt(saved, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });

  // Writer / Contributor Balance in Rupiah (starts at 0 for real accounts)
  const [creatorBalanceRp, setCreatorBalanceRp] = useState<number>(() => {
    const saved = localStorage.getItem('dramaku_creator_rp');
    const parsed = saved !== null ? parseInt(saved, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });

  // Platform Owner Withdrawable Net Balance in Rupiah (derived from paid orders - owner payouts)
  const [ownerBalanceRp, setOwnerBalanceRp] = useState<number>(0);

  const [creatorRoyalties, setCreatorRoyalties] = useState<DramaRoyaltyItem[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_creator_royalties');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Platform Owner Overview (derived strictly from real Firestore paymentOrders & withdrawals)
  const [ownerStats, setOwnerStats] = useState<{
    totalGmvRp: number;
    iapRevenueRp: number;
    adRevenueRp: number;
    creatorPayoutsRp: number;
    platformNetRp: number;
  }>(ZERO_OWNER_STATS);

  // Missions
  const [missions, setMissions] = useState<WatchMission[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_missions');
      return saved ? JSON.parse(saved) : INITIAL_MISSIONS;
    } catch {
      return INITIAL_MISSIONS;
    }
  });

  // Payment Config (SeaBank 901260900613 default) & Payment Orders
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(() => {
    try {
      const saved = localStorage.getItem('dramaku_payment_config');
      if (!saved) return OWNER_DEFAULT_PAYMENT_CONFIG;
      const parsed = JSON.parse(saved) as Partial<PaymentConfig>;
      return {
        ...OWNER_DEFAULT_PAYMENT_CONFIG,
        ...parsed,
        settlementAccountNumber: parsed.settlementAccountNumber || OWNER_DEFAULT_PAYMENT_CONFIG.settlementAccountNumber,
        settlementBank: parsed.settlementBank || OWNER_DEFAULT_PAYMENT_CONFIG.settlementBank
      };
    } catch {
      return OWNER_DEFAULT_PAYMENT_CONFIG;
    }
  });
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrder[]>([]);

  // Withdrawal transaction log (zero fake seeds)
  const [withdrawals, setWithdrawals] = useState<WithdrawalTransaction[]>(() => {
    try {
      const saved = localStorage.getItem('dramaku_withdrawals');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('dramaku_viewer_rp', viewerBalanceRp.toString());
  }, [viewerBalanceRp]);

  useEffect(() => {
    localStorage.setItem('dramaku_creator_rp', creatorBalanceRp.toString());
  }, [creatorBalanceRp]);

  useEffect(() => {
    localStorage.setItem('dramaku_owner_rp', ownerBalanceRp.toString());
  }, [ownerBalanceRp]);

  useEffect(() => {
    localStorage.setItem('dramaku_creator_royalties', JSON.stringify(creatorRoyalties));
  }, [creatorRoyalties]);

  useEffect(() => {
    localStorage.setItem('dramaku_owner_stats', JSON.stringify(ownerStats));
  }, [ownerStats]);

  useEffect(() => {
    localStorage.setItem('dramaku_missions', JSON.stringify(missions));
  }, [missions]);

  useEffect(() => {
    localStorage.setItem('dramaku_withdrawals', JSON.stringify(withdrawals));
  }, [withdrawals]);

  useEffect(() => {
    localStorage.setItem('dramaku_payment_config', JSON.stringify(paymentConfig));
  }, [paymentConfig]);

  // Recompute real owner stats & withdrawable net balance strictly from real orders & withdrawals
  useEffect(() => {
    const paidOrders = paymentOrders.filter(o => o.status === 'Berhasil Dibayar');
    const iapRevenueRp = paidOrders.reduce((sum, o) => sum + o.amountRp, 0);
    const platformNetRp = paidOrders.reduce((sum, o) => sum + Math.round(o.amountRp * 0.3), 0);

    const completedWithdrawals = withdrawals.filter(w => w.status === 'Berhasil Ditransfer');
    const creatorPayoutsRp = completedWithdrawals
      .filter(w => w.role !== 'owner')
      .reduce((sum, w) => sum + w.amountRp, 0);
    const ownerWithdrawnRp = withdrawals
      .filter(w => w.role === 'owner' && w.status !== 'Ditolak')
      .reduce((sum, w) => sum + w.amountRp, 0);

    setOwnerStats({
      totalGmvRp: iapRevenueRp,
      iapRevenueRp,
      adRevenueRp: 0,
      creatorPayoutsRp,
      platformNetRp
    });
    setOwnerBalanceRp(Math.max(0, platformNetRp - ownerWithdrawnRp));
  }, [paymentOrders, withdrawals]);

  const mapPaymentOrderSnap = (raw: Record<string, unknown>): PaymentOrder => {
    const toMs = (val: unknown): number => {
      if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
        return (val as Timestamp).toMillis();
      }
      return typeof val === 'number' ? val : Date.now();
    };
    return {
      id: String(raw.id || ''),
      userId: String(raw.userId || ''),
      userEmail: String(raw.userEmail || ''),
      userName: String(raw.userName || 'Penonton Dramaku'),
      packageId: String(raw.packageId || 'sku_coins_100'),
      playStoreSku: String(raw.playStoreSku || ''),
      coins: Number(raw.coins || 0),
      bonusCoins: Number(raw.bonusCoins || 0),
      amountRp: Number(raw.amountRp || 0),
      uniqueCode: Number(raw.uniqueCode || 0),
      totalPayRp: Number(raw.totalPayRp || 0),
      channel: (raw.channel as PaymentChannel) || 'seabank_transfer',
      paymentMethodLabel: String(raw.paymentMethodLabel || 'Transfer SeaBank'),
      status: (raw.status as PaymentOrder['status']) || 'Menunggu Pembayaran',
      settlementBank: String(raw.settlementBank || 'SeaBank'),
      settlementAccountNumber: String(raw.settlementAccountNumber || '901260900613'),
      externalOrderId: typeof raw.externalOrderId === 'string' ? raw.externalOrderId : undefined,
      redirectUrl: typeof raw.redirectUrl === 'string' ? raw.redirectUrl : undefined,
      proofReference: typeof raw.proofReference === 'string' ? raw.proofReference : undefined,
      notes: typeof raw.notes === 'string' ? raw.notes : undefined,
      createdAt: toMs(raw.createdAt),
      updatedAt: toMs(raw.updatedAt)
    };
  };

  const refreshPaymentOrders = async () => {
    if (!user) {
      setPaymentOrders([]);
      return;
    }
    try {
      const ordersQuery = isAdmin
        ? query(collection(db, 'paymentOrders'), limit(80))
        : query(
            collection(db, 'paymentOrders'),
            where('userId', '==', user.uid),
            limit(40)
          );
      const snaps = await getDocs(ordersQuery);
      const mapped = snaps.docs
        .map(d => mapPaymentOrderSnap(d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt - a.createdAt);
      setPaymentOrders(mapped);
    } catch (error) {
      console.warn('Unable to load paymentOrders:', error);
    }
  };

  // Hydrate balances & scoped withdrawals from Firestore on login
  useEffect(() => {
    if (!authReady || !user || !userStateReady) {
      if (!user) cloudHydratedRef.current = null;
      return;
    }
    if (cloudHydratedRef.current === user.uid) return;
    cloudHydratedRef.current = user.uid;

    let cancelled = false;

    const loadCloudFinance = async () => {
      // 1. Load balances from userStates/{uid}
      const statePath = `userStates/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'userStates', user.uid));
        if (snap.exists() && !cancelled) {
          const data = snap.data() as {
            viewerBalanceRp?: number;
            creatorBalanceRp?: number;
          };
          skipNextBalancePushRef.current = true;
          if (typeof data.viewerBalanceRp === 'number') {
            setViewerBalanceRp(data.viewerBalanceRp);
          }
          if (typeof data.creatorBalanceRp === 'number') {
            setCreatorBalanceRp(data.creatorBalanceRp);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, statePath);
      }

      // 2. Load scoped withdrawals
      try {
        const wdQuery = isAdmin
          ? query(collection(db, 'withdrawals'), limit(50))
          : query(
              collection(db, 'withdrawals'),
              where('userId', '==', user.uid),
              limit(50)
            );
        const wdSnaps = await getDocs(wdQuery);
        if (!cancelled && !wdSnaps.empty) {
          const cloudTxs: WithdrawalTransaction[] = wdSnaps.docs
            .map(snap => {
              const d = snap.data() as {
                id: string;
                role: UserRole;
                amountRp: number;
                methodType: 'ewallet' | 'bank';
                provider: WithdrawalTransaction['provider'];
                accountNumber: string;
                accountName: string;
                status: WithdrawalTransaction['status'];
                receiptNumber: string;
                notes?: string;
                createdAt?: Timestamp | number;
              };
              const createdMs =
                d.createdAt && typeof d.createdAt === 'object' && 'toMillis' in d.createdAt
                  ? d.createdAt.toMillis()
                  : typeof d.createdAt === 'number'
                  ? d.createdAt
                  : Date.now();
              return {
                id: d.id,
                role: d.role,
                amountRp: d.amountRp,
                methodType: d.methodType,
                provider: d.provider,
                accountNumber: d.accountNumber,
                accountName: d.accountName,
                status: d.status,
                createdAt: createdMs,
                receiptNumber: d.receiptNumber,
                notes: d.notes
              };
            })
            .sort((a, b) => b.createdAt - a.createdAt);

          setWithdrawals(prev => {
            const seen = new Set(cloudTxs.map(t => t.id));
            return [...cloudTxs, ...prev.filter(t => !seen.has(t.id))];
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'withdrawals');
      }

      // 3. Load owner paymentConfig/default (SeaBank settlement account & active gateway)
      try {
        const cfgSnap = await getDoc(doc(db, 'paymentConfig', 'default'));
        if (cfgSnap.exists() && !cancelled) {
          const d = cfgSnap.data() as Omit<Partial<PaymentConfig>, 'updatedAt'> & {
            updatedAt?: Timestamp | number;
          };
          setPaymentConfig({
            activeGateway: d.activeGateway || OWNER_DEFAULT_PAYMENT_CONFIG.activeGateway,
            settlementBank: d.settlementBank || OWNER_DEFAULT_PAYMENT_CONFIG.settlementBank,
            settlementAccountNumber:
              d.settlementAccountNumber || OWNER_DEFAULT_PAYMENT_CONFIG.settlementAccountNumber,
            settlementAccountName:
              d.settlementAccountName || OWNER_DEFAULT_PAYMENT_CONFIG.settlementAccountName,
            enabledEWallets: Array.isArray(d.enabledEWallets)
              ? d.enabledEWallets
              : OWNER_DEFAULT_PAYMENT_CONFIG.enabledEWallets,
            qrisImageUrl: typeof d.qrisImageUrl === 'string' ? d.qrisImageUrl : '',
            confirmationWhatsapp:
              typeof d.confirmationWhatsapp === 'string' ? d.confirmationWhatsapp : '',
            playBillingEnabled: d.playBillingEnabled !== false,
            midtransEnabled: d.midtransEnabled !== false,
            xenditEnabled: d.xenditEnabled !== false,
            updatedAt:
              d.updatedAt && typeof d.updatedAt === 'object' && 'toMillis' in d.updatedAt
                ? d.updatedAt.toMillis()
                : typeof d.updatedAt === 'number'
                ? d.updatedAt
                : undefined
          });
        }
      } catch {
        // Fallback to OWNER_DEFAULT_PAYMENT_CONFIG (SeaBank 901260900613)
      }

      // 4. Load payment orders (owner sees all; users see own orders)
      if (!cancelled) {
        await refreshPaymentOrders();
      }

      // 5. Load persisted viewer missions from /userMissions/{uid}
      try {
        const missionSnap = await getDoc(doc(db, 'userMissions', user.uid));
        const today = getTodayIsoDate();
        if (!cancelled) {
          if (missionSnap.exists()) {
            const md = missionSnap.data() as {
              watchedCount?: number;
              claimedMissionIds?: string[];
              completedMissionIds?: string[];
              lastCheckInDate?: string;
            };
            const watchedCount = typeof md.watchedCount === 'number' ? md.watchedCount : 0;
            const claimedSet = new Set(Array.isArray(md.claimedMissionIds) ? md.claimedMissionIds : []);
            const completedList = Array.isArray(md.completedMissionIds) ? md.completedMissionIds : [];
            const completedSet = new Set(completedList);
            const lastCheckIn = typeof md.lastCheckInDate === 'string' ? md.lastCheckInDate : '';
            watchedCountRef.current = watchedCount;
            completedMissionIdsRef.current = completedList;
            lastCheckInDateRef.current = lastCheckIn;

            setMissions(
              INITIAL_MISSIONS.map(m => {
                if (m.id === 'm1') {
                  const count = Math.min(m.targetCount, watchedCount);
                  return {
                    ...m,
                    currentCount: count,
                    completed: watchedCount >= m.targetCount,
                    claimed: claimedSet.has('m1')
                  };
                }
                if (m.id === 'm2') {
                  const checkedInToday = lastCheckIn === today;
                  return {
                    ...m,
                    currentCount: 1,
                    completed: true,
                    claimed: checkedInToday
                  };
                }
                const isDone = claimedSet.has(m.id) || completedSet.has(m.id);
                return {
                  ...m,
                  claimed: claimedSet.has(m.id),
                  completed: isDone,
                  currentCount: isDone ? m.targetCount : m.currentCount
                };
              })
            );
          } else {
            watchedCountRef.current = 0;
            completedMissionIdsRef.current = [];
            lastCheckInDateRef.current = '';
            setMissions(INITIAL_MISSIONS);
          }
        }
      } catch {
        // Keep current mission state if offline
      }

      // 6. Load real creatorRoyalties from Firestore
      try {
        const rSnaps = await getDocs(query(collection(db, 'creatorRoyalties'), limit(50)));
        if (!cancelled) {
          const items: DramaRoyaltyItem[] = rSnaps.docs.map(rs => {
            const rd = rs.data() as {
              dramaId: string;
              dramaTitle: string;
              episodesUnlocked: number;
              totalViews: number;
              royaltyEarnedRp: number;
              tipsEarnedRp: number;
            };
            return {
              dramaId: rd.dramaId,
              dramaTitle: rd.dramaTitle,
              episodesUnlocked: rd.episodesUnlocked || 0,
              totalViews: rd.totalViews || 0,
              royaltyEarnedRp: rd.royaltyEarnedRp || 0,
              tipsEarnedRp: rd.tipsEarnedRp || 0
            };
          });
          setCreatorRoyalties(items);
        }
      } catch {
        // Keep local cache if offline
      }

      // 7. Load admin-only real operating cash ledger (/operatingCashEntries)
      if (isAdmin) {
        try {
          const cashSnaps = await getDocs(query(collection(db, 'operatingCashEntries'), limit(100)));
          if (!cancelled) {
            const entries: OperatingCashEntry[] = cashSnaps.docs
              .map(cs => {
                const cd = cs.data() as Omit<OperatingCashEntry, 'createdAt'> & {
                  createdAt?: Timestamp | number;
                };
                const createdMs =
                  cd.createdAt && typeof cd.createdAt === 'object' && 'toMillis' in cd.createdAt
                    ? cd.createdAt.toMillis()
                    : typeof cd.createdAt === 'number'
                    ? cd.createdAt
                    : Date.now();
                return {
                  id: cd.id,
                  type: cd.type,
                  category: cd.category,
                  title: cd.title,
                  amountRp: Number(cd.amountRp || 0),
                  note: typeof cd.note === 'string' ? cd.note : undefined,
                  dateIso: cd.dateIso || getTodayIsoDate(),
                  createdBy: cd.createdBy || '',
                  createdAt: createdMs
                };
              })
              .sort((a, b) => b.dateIso.localeCompare(a.dateIso) || b.createdAt - a.createdAt);
            setOperatingCashEntries(entries);
          }
        } catch {
          // Non-fatal if rules not deployed yet
        }
      } else if (!cancelled) {
        setOperatingCashEntries([]);
      }
    };

    void loadCloudFinance();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user, userStateReady, isAdmin]);

  // Debounced targeted write for balances in userStates/{uid}
  useEffect(() => {
    if (!authReady || !user || !userStateReady || !user.emailVerified) return;
    if (skipNextBalancePushRef.current) {
      skipNextBalancePushRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      const statePath = `userStates/${user.uid}`;
      try {
        await updateDoc(doc(db, 'userStates', user.uid), {
          viewerBalanceRp: Math.max(0, Math.min(1000000000, Math.round(viewerBalanceRp))),
          creatorBalanceRp: Math.max(0, Math.min(1000000000, Math.round(creatorBalanceRp))),
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, statePath);
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [authReady, user, userStateReady, viewerBalanceRp, creatorBalanceRp]);

  // Helper to persist viewer mission progress to /userMissions/{uid}
  const persistMissionsToCloud = async (
    nextWatchedCount: number,
    nextClaimedIds: string[],
    nextCheckInDate: string,
    nextCompletedIds: string[] = completedMissionIdsRef.current
  ) => {
    if (!user || !user.emailVerified) return;
    try {
      await setDoc(doc(db, 'userMissions', user.uid), {
        ownerId: user.uid,
        watchedCount: Math.max(0, Math.min(100000, Math.round(nextWatchedCount))),
        claimedMissionIds: nextClaimedIds.slice(0, 50),
        completedMissionIds: Array.from(new Set(nextCompletedIds)).slice(0, 50),
        lastCheckInDate: nextCheckInDate.slice(0, 16),
        updatedAt: serverTimestamp()
      });
    } catch {
      // Non-fatal; state remains synced locally
    }
  };

  // Claim watch mission reward (coins-only to protect owner operating capital)
  const claimMissionReward = (missionId: string) => {
    let didClaim = false;
    let rewardRp = 0;
    let rewardCoins = 0;
    let nextClaimedIds: string[] = [];
    let nextCheckIn = lastCheckInDateRef.current;

    setMissions(prev => {
      const updated = prev.map(m => {
        if (m.id === missionId && m.completed && !m.claimed) {
          didClaim = true;
          rewardRp = m.rewardRp;
          rewardCoins = m.rewardCoins;
          if (missionId === 'm2') {
            nextCheckIn = getTodayIsoDate();
            lastCheckInDateRef.current = nextCheckIn;
          }
          return { ...m, claimed: true };
        }
        return m;
      });
      nextClaimedIds = updated.filter(m => m.claimed && m.id !== 'm2').map(m => m.id);
      return updated;
    });

    if (didClaim) {
      if (rewardRp > 0) setViewerBalanceRp(cur => cur + rewardRp);
      if (rewardCoins > 0) addCoins(rewardCoins);
      void persistMissionsToCloud(watchedCountRef.current, nextClaimedIds, nextCheckIn);
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10b981', '#fbbf24', '#e11d48']
      });
    }
  };

  // Trigger watch progress for missions
  const recordEpisodeWatch = () => {
    const nextWatched = watchedCountRef.current + 1;
    watchedCountRef.current = nextWatched;

    let nextClaimedIds: string[] = [];
    setMissions(prev => {
      const updated = prev.map(m => {
        if (m.id === 'm1' && !m.completed) {
          const nextCount = Math.min(m.targetCount, nextWatched);
          return {
            ...m,
            currentCount: nextCount,
            completed: nextWatched >= m.targetCount
          };
        }
        return m;
      });
      nextClaimedIds = updated.filter(m => m.claimed && m.id !== 'm2').map(m => m.id);
      return updated;
    });

    void persistMissionsToCloud(nextWatched, nextClaimedIds, lastCheckInDateRef.current);
  };

  // Real completion triggers for review (m3) and share (m4) missions
  const recordMissionEvent = (missionId: 'm3' | 'm4') => {
    let changed = false;
    let nextClaimedIds: string[] = [];
    const nextCompleted = Array.from(new Set([...completedMissionIdsRef.current, missionId]));

    setMissions(prev => {
      const updated = prev.map(m => {
        if (m.id === missionId && !m.completed) {
          changed = true;
          return { ...m, currentCount: m.targetCount, completed: true };
        }
        return m;
      });
      nextClaimedIds = updated.filter(m => m.claimed && m.id !== 'm2').map(m => m.id);
      return updated;
    });

    if (changed) {
      completedMissionIdsRef.current = nextCompleted;
      void persistMissionsToCloud(
        watchedCountRef.current,
        nextClaimedIds,
        lastCheckInDateRef.current,
        nextCompleted
      );
    }
  };

  // Admin-only real operating cash ledger actions
  const addOperatingCashEntry = async (params: {
    type: OperatingCashType;
    category: OperatingCashCategory;
    title: string;
    amountRp: number;
    dateIso: string;
    note?: string;
  }): Promise<void> => {
    if (!isAdmin || !user || !user.emailVerified) {
      throw new Error('Hanya pemilik platform yang dapat mencatat kas modal operasional.');
    }
    const cleanTitle = params.title.trim().slice(0, 120);
    if (!cleanTitle) {
      throw new Error('Judul transaksi wajib diisi.');
    }
    const amountRp = Math.round(params.amountRp);
    if (!Number.isFinite(amountRp) || amountRp < 100 || amountRp > 1000000000) {
      throw new Error('Nominal harus antara Rp 100 dan Rp 1.000.000.000.');
    }
    const dateIso = /^\d{4}-\d{2}-\d{2}$/.test(params.dateIso) ? params.dateIso : getTodayIsoDate();
    const cleanNote = params.note?.trim().slice(0, 200);
    const id = `cash-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const payload: Record<string, unknown> = {
      id,
      type: params.type,
      category: params.category,
      title: cleanTitle,
      amountRp,
      dateIso,
      createdBy: user.uid,
      createdAt: serverTimestamp()
    };
    if (cleanNote) payload.note = cleanNote;

    const entryPath = `operatingCashEntries/${id}`;
    try {
      await setDoc(doc(db, 'operatingCashEntries', id), payload);
      const localEntry: OperatingCashEntry = {
        id,
        type: params.type,
        category: params.category,
        title: cleanTitle,
        amountRp,
        note: cleanNote,
        dateIso,
        createdBy: user.uid,
        createdAt: Date.now()
      };
      setOperatingCashEntries(prev =>
        [localEntry, ...prev].sort((a, b) => b.dateIso.localeCompare(a.dateIso) || b.createdAt - a.createdAt)
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, entryPath);
    }
  };

  const deleteOperatingCashEntry = async (entryId: string): Promise<void> => {
    if (!isAdmin || !user || !user.emailVerified) {
      throw new Error('Hanya pemilik platform yang dapat menghapus catatan kas.');
    }
    const entryPath = `operatingCashEntries/${entryId}`;
    try {
      await deleteDoc(doc(db, 'operatingCashEntries', entryId));
      setOperatingCashEntries(prev => prev.filter(item => item.id !== entryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, entryPath);
    }
  };

  // Submit Withdrawal to E-Wallet / Bank
  const submitWithdrawal = async (
    role: UserRole,
    amountRp: number,
    methodType: 'ewallet' | 'bank',
    provider: any,
    accountNumber: string,
    accountName: string
  ): Promise<WithdrawalTransaction> => {
    if (role === 'viewer') {
      if (viewerBalanceRp < amountRp) {
        throw new Error('Saldo hadiah penonton tidak mencukupi');
      }
      setViewerBalanceRp(cur => cur - amountRp);
    } else if (role === 'creator') {
      if (creatorBalanceRp < amountRp) {
        throw new Error('Saldo royalti kontributor tidak mencukupi');
      }
      setCreatorBalanceRp(cur => cur - amountRp);
    } else {
      if (ownerBalanceRp < amountRp) {
        throw new Error('Saldo laba pemilik platform tidak mencukupi');
      }
      setOwnerBalanceRp(cur => cur - amountRp);
    }

    const randNum = Math.floor(100000 + Math.random() * 900000);
    const receipt = `TRX-${provider.toUpperCase()}-${Date.now().toString().slice(-6)}-${randNum}`;
    const initialStatus: WithdrawalTransaction['status'] =
      isAdmin && role === 'owner' ? 'Berhasil Ditransfer' : 'Diproses';

    const newTx: WithdrawalTransaction = {
      id: `wd-${Date.now()}`,
      role,
      amountRp,
      methodType,
      provider,
      accountNumber,
      accountName,
      status: initialStatus,
      createdAt: Date.now(),
      receiptNumber: receipt,
      notes:
        initialStatus === 'Diproses'
          ? `Permintaan pencairan ${
              role === 'viewer' ? 'Penonton' : role === 'creator' ? 'Kontributor' : 'Pemilik Platform'
            } via ${provider} (menunggu persetujuan Pemilik)`
          : `Pencairan Pemilik Platform via ${provider}`
    };

    setWithdrawals(prev => [newTx, ...prev]);

    if (user && user.emailVerified) {
      const safeAccNum = accountNumber.replace(/[^0-9-]/g, '').slice(0, 32) || '000000';
      const cloudRole: UserRole = role === 'owner' && !isAdmin ? 'creator' : role;
      const wdPath = `withdrawals/${newTx.id}`;
      try {
        await setDoc(doc(db, 'withdrawals', newTx.id), {
          id: newTx.id,
          userId: user.uid,
          role: cloudRole,
          amountRp: Math.max(10000, Math.min(500000000, Math.round(amountRp))),
          methodType,
          provider: String(provider).slice(0, 40),
          accountNumber: safeAccNum.length >= 6 ? safeAccNum : safeAccNum.padEnd(6, '0'),
          accountName: accountName.trim().slice(0, 100) || 'Pengguna Dramaku',
          status: initialStatus,
          receiptNumber: receipt.slice(0, 64),
          notes: (newTx.notes || '').slice(0, 200),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, wdPath);
      }
    }

    if (role !== 'owner' && initialStatus === 'Berhasil Ditransfer') {
      setOwnerStats(prev => ({
        ...prev,
        creatorPayoutsRp: prev.creatorPayoutsRp + amountRp
      }));
    }

    confetti({
      particleCount: initialStatus === 'Berhasil Ditransfer' ? 80 : 40,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#059669', '#3b82f6', '#fbbf24']
    });

    return newTx;
  };

  // Owner approves or rejects a pending withdrawal request
  const updateWithdrawalStatus = async (
    withdrawalId: string,
    newStatus: 'Berhasil Ditransfer' | 'Ditolak',
    note?: string
  ): Promise<void> => {
    const target = withdrawals.find(w => w.id === withdrawalId);
    if (!target || target.status !== 'Diproses') return;

    const finalNote = (
      note?.trim() ||
      (newStatus === 'Berhasil Ditransfer'
        ? `Disetujui & ditransfer oleh Pemilik via ${target.provider}`
        : `Ditolak oleh Pemilik. Dana dikembalikan ke saldo ${
            target.role === 'viewer'
              ? 'Penonton'
              : target.role === 'creator'
              ? 'Kontributor'
              : 'Pemilik'
          }.`)
    ).slice(0, 200);

    setWithdrawals(prev =>
      prev.map(w =>
        w.id === withdrawalId ? { ...w, status: newStatus, notes: finalNote } : w
      )
    );

    if (newStatus === 'Berhasil Ditransfer' && target.role !== 'owner') {
      setOwnerStats(prev => ({
        ...prev,
        creatorPayoutsRp: prev.creatorPayoutsRp + target.amountRp
      }));
    } else if (newStatus === 'Ditolak') {
      if (target.role === 'viewer') {
        setViewerBalanceRp(cur => cur + target.amountRp);
      } else if (target.role === 'creator') {
        setCreatorBalanceRp(cur => cur + target.amountRp);
      } else {
        setOwnerBalanceRp(cur => cur + target.amountRp);
      }
    }

    if (isAdmin && user && user.emailVerified) {
      const wdPath = `withdrawals/${withdrawalId}`;
      try {
        await updateDoc(doc(db, 'withdrawals', withdrawalId), {
          status: newStatus,
          notes: finalNote,
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, wdPath);
      }
    }
  };

  // Owner updates SeaBank settlement & active gateway configuration
  const updatePaymentConfig = async (next: PaymentConfig): Promise<void> => {
    if (!isAdmin || !user || !user.emailVerified) {
      throw new Error('Hanya pemilik platform yang dapat mengubah pengaturan pembayaran.');
    }
    const cleanAccount = next.settlementAccountNumber.replace(/[^0-9-]/g, '').slice(0, 32);
    if (cleanAccount.length < 6) {
      throw new Error('Nomor rekening tidak valid (minimal 6 digit angka).');
    }
    const cleanName = next.settlementAccountName.trim().slice(0, 100);
    if (cleanName.length < 2) {
      throw new Error('Nama pemilik rekening wajib diisi.');
    }
    const cleanQris = next.qrisImageUrl.trim();
    if (cleanQris && !/^https?:\/\//i.test(cleanQris)) {
      throw new Error('URL gambar QRIS harus diawali https:// atau http://.');
    }
    const cleanWa = next.confirmationWhatsapp.replace(/[^0-9+\-\s]/g, '').slice(0, 24);

    const normalized: PaymentConfig = {
      activeGateway: next.activeGateway,
      settlementBank: next.settlementBank,
      settlementAccountNumber: cleanAccount,
      settlementAccountName: cleanName,
      enabledEWallets: next.enabledEWallets.slice(0, 8),
      qrisImageUrl: cleanQris.slice(0, 500),
      confirmationWhatsapp: cleanWa,
      playBillingEnabled: Boolean(next.playBillingEnabled),
      midtransEnabled: Boolean(next.midtransEnabled),
      xenditEnabled: Boolean(next.xenditEnabled),
      updatedAt: Date.now()
    };

    const cfgPath = 'paymentConfig/default';
    try {
      await setDoc(doc(db, 'paymentConfig', 'default'), {
        activeGateway: normalized.activeGateway,
        settlementBank: normalized.settlementBank,
        settlementAccountNumber: normalized.settlementAccountNumber,
        settlementAccountName: normalized.settlementAccountName,
        enabledEWallets: normalized.enabledEWallets,
        qrisImageUrl: normalized.qrisImageUrl,
        confirmationWhatsapp: normalized.confirmationWhatsapp,
        playBillingEnabled: normalized.playBillingEnabled,
        midtransEnabled: normalized.midtransEnabled,
        xenditEnabled: normalized.xenditEnabled,
        updatedBy: user.uid,
        updatedAt: serverTimestamp()
      });
      setPaymentConfig(normalized);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cfgPath);
    }
  };

  // Create real cloud payment order before paying via SeaBank/E-Wallet/Midtrans/Xendit
  const createPaymentOrder = async ({
    pkg,
    channel,
    paymentMethodLabel,
    externalOrderId,
    redirectUrl,
    withUniqueCode = false
  }: {
    pkg: PlayStoreCoinPackage;
    channel: PaymentChannel;
    paymentMethodLabel: string;
    externalOrderId?: string;
    redirectUrl?: string;
    withUniqueCode?: boolean;
  }): Promise<PaymentOrder> => {
    if (!user || !user.email || !user.emailVerified) {
      throw new Error('Silakan masuk dengan akun Google terverifikasi terlebih dahulu untuk membeli koin.');
    }

    const orderId = `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const uniqueCode = withUniqueCode ? Math.floor(101 + Math.random() * 798) : 0;
    const totalPayRp = pkg.priceRp + uniqueCode;
    const now = Date.now();

    const order: PaymentOrder = {
      id: orderId,
      userId: user.uid,
      userEmail: user.email.slice(0, 254),
      userName: (user.displayName || user.email.split('@')[0] || 'Penonton Dramaku').slice(0, 100),
      packageId: pkg.id,
      playStoreSku: pkg.playStoreSku,
      coins: pkg.coins,
      bonusCoins: pkg.bonusCoins,
      amountRp: pkg.priceRp,
      uniqueCode,
      totalPayRp,
      channel,
      paymentMethodLabel: paymentMethodLabel.slice(0, 100),
      status: 'Menunggu Pembayaran',
      settlementBank: paymentConfig.settlementBank,
      settlementAccountNumber: paymentConfig.settlementAccountNumber,
      externalOrderId: externalOrderId?.slice(0, 120),
      redirectUrl: redirectUrl && /^https:\/\//.test(redirectUrl) ? redirectUrl.slice(0, 500) : undefined,
      createdAt: now,
      updatedAt: now
    };

    const payload: Record<string, unknown> = {
      id: order.id,
      userId: order.userId,
      userEmail: order.userEmail,
      userName: order.userName,
      packageId: order.packageId,
      playStoreSku: order.playStoreSku,
      coins: order.coins,
      bonusCoins: order.bonusCoins,
      amountRp: order.amountRp,
      uniqueCode: order.uniqueCode,
      totalPayRp: order.totalPayRp,
      channel: order.channel,
      paymentMethodLabel: order.paymentMethodLabel,
      status: order.status,
      settlementBank: order.settlementBank,
      settlementAccountNumber: order.settlementAccountNumber,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (order.externalOrderId) payload.externalOrderId = order.externalOrderId;
    if (order.redirectUrl) payload.redirectUrl = order.redirectUrl;

    const orderPath = `paymentOrders/${order.id}`;
    try {
      await setDoc(doc(db, 'paymentOrders', order.id), payload);
      setPaymentOrders(prev => [order, ...prev]);
      return order;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, orderPath);
    }
  };

  // Buyer submits transfer reference / e-wallet confirmation for owner review
  const submitPaymentProof = async (
    orderId: string,
    proofReference: string,
    paymentMethodLabel?: string
  ): Promise<void> => {
    if (!user || !user.emailVerified) {
      throw new Error('Silakan masuk dengan akun Google terlebih dahulu.');
    }
    const cleanRef = proofReference.trim().slice(0, 160);
    if (cleanRef.length < 3) {
      throw new Error('Masukkan nomor referensi transfer, nama pengirim, atau catatan bukti bayar.');
    }

    const existing = paymentOrders.find(o => o.id === orderId);
    const nextLabel = (paymentMethodLabel || existing?.paymentMethodLabel || 'Transfer SeaBank').slice(0, 100);
    const orderPath = `paymentOrders/${orderId}`;
    try {
      await updateDoc(doc(db, 'paymentOrders', orderId), {
        status: 'Menunggu Verifikasi',
        proofReference: cleanRef,
        paymentMethodLabel: nextLabel,
        updatedAt: serverTimestamp()
      });
      setPaymentOrders(prev =>
        prev.map(o =>
          o.id === orderId
            ? {
                ...o,
                status: 'Menunggu Verifikasi',
                proofReference: cleanRef,
                paymentMethodLabel: nextLabel,
                updatedAt: Date.now()
              }
            : o
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, orderPath);
    }
  };

  // Owner verifies real payment receipt and releases coins to buyer's cloud account
  const approvePaymentOrder = async (orderId: string, note?: string): Promise<void> => {
    if (!isAdmin || !user || !user.emailVerified) {
      throw new Error('Hanya pemilik platform yang dapat mengonfirmasi pembayaran.');
    }
    const target = paymentOrders.find(o => o.id === orderId);
    if (!target || (target.status !== 'Menunggu Verifikasi' && target.status !== 'Menunggu Pembayaran')) {
      return;
    }

    const finalNote = (
      note?.trim() ||
      `Lunas terverifikasi masuk ke ${target.settlementBank} (${target.settlementAccountNumber}). Koin telah dikirim.`
    ).slice(0, 240);

    const orderPath = `paymentOrders/${orderId}`;
    try {
      await updateDoc(doc(db, 'paymentOrders', orderId), {
        status: 'Berhasil Dibayar',
        notes: finalNote,
        updatedAt: serverTimestamp()
      });

      // Credit coins directly to buyer's Firestore userStates document
      const totalCoins = target.coins + target.bonusCoins;
      await updateDoc(doc(db, 'userStates', target.userId), {
        coins: increment(totalCoins),
        updatedAt: serverTimestamp()
      });

      if (target.userId === user.uid) {
        addCoins(totalCoins);
      }

      const platformFee = Math.round(target.amountRp * 0.3);
      const creatorCut = Math.round(target.amountRp * 0.7);
      setCreatorBalanceRp(prev => prev + creatorCut);
      setOwnerBalanceRp(prev => prev + platformFee);
      setOwnerStats(prev => ({
        ...prev,
        totalGmvRp: prev.totalGmvRp + target.amountRp,
        iapRevenueRp: prev.iapRevenueRp + target.amountRp,
        platformNetRp: prev.platformNetRp + platformFee
      }));

      setPaymentOrders(prev =>
        prev.map(o =>
          o.id === orderId
            ? { ...o, status: 'Berhasil Dibayar', notes: finalNote, updatedAt: Date.now() }
            : o
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, orderPath);
    }
  };

  // Owner rejects an invalid or unpaid order
  const rejectPaymentOrder = async (orderId: string, note?: string): Promise<void> => {
    if (!isAdmin || !user || !user.emailVerified) {
      throw new Error('Hanya pemilik platform yang dapat menolak order.');
    }
    const target = paymentOrders.find(o => o.id === orderId);
    if (!target || (target.status !== 'Menunggu Verifikasi' && target.status !== 'Menunggu Pembayaran')) {
      return;
    }
    const finalNote = (
      note?.trim() ||
      `Dana belum diterima di ${target.settlementBank} (${target.settlementAccountNumber}). Hubungi pemilik jika sudah transfer.`
    ).slice(0, 240);

    const orderPath = `paymentOrders/${orderId}`;
    try {
      await updateDoc(doc(db, 'paymentOrders', orderId), {
        status: 'Ditolak',
        notes: finalNote,
        updatedAt: serverTimestamp()
      });
      setPaymentOrders(prev =>
        prev.map(o =>
          o.id === orderId
            ? { ...o, status: 'Ditolak', notes: finalNote, updatedAt: Date.now() }
            : o
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, orderPath);
    }
  };

  // Buy Coins via Google Play Billing
  const buyPlayStoreCoins = async (
    pkg: PlayStoreCoinPackage,
    _paymentMethodName: string
  ): Promise<boolean> => {
    const totalCoins = pkg.coins + pkg.bonusCoins;
    addCoins(totalCoins);

    // Revenue sharing breakdown:
    // 30% to Platform Owner, 70% to Drama Creator/Writer Pool
    const platformFee = Math.round(pkg.priceRp * 0.3);
    const creatorCut = Math.round(pkg.priceRp * 0.7);

    setCreatorBalanceRp(prev => prev + creatorCut);
    setOwnerBalanceRp(prev => prev + platformFee);
    setOwnerStats(prev => ({
      ...prev,
      totalGmvRp: prev.totalGmvRp + pkg.priceRp,
      iapRevenueRp: prev.iapRevenueRp + pkg.priceRp,
      platformNetRp: prev.platformNetRp + platformFee
    }));

    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.5 },
      colors: ['#f59e0b', '#ec4899', '#3b82f6', '#10b981']
    });

    return true;
  };

  // Viewer Tipping Creator directly (persists to /creatorTips and increments /creatorRoyalties)
  const sendTipToCreator = (
    dramaId: string,
    dramaTitle: string,
    amountRp: number
  ): boolean => {
    const safeAmount = Math.round(amountRp);
    if (safeAmount < 1000 || viewerBalanceRp < safeAmount) {
      return false;
    }
    setViewerBalanceRp(prev => prev - safeAmount);
    setCreatorBalanceRp(prev => prev + safeAmount);

    setCreatorRoyalties(prev => {
      const exists = prev.some(item => item.dramaId === dramaId);
      if (exists) {
        return prev.map(item =>
          item.dramaId === dramaId
            ? { ...item, tipsEarnedRp: item.tipsEarnedRp + safeAmount }
            : item
        );
      }
      return [
        {
          dramaId,
          dramaTitle: dramaTitle.slice(0, 140) || 'Drama Pilihan',
          episodesUnlocked: 0,
          totalViews: 0,
          royaltyEarnedRp: 0,
          tipsEarnedRp: safeAmount
        },
        ...prev
      ];
    });

    if (user && user.emailVerified) {
      const tipId = `tip-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      void setDoc(doc(db, 'creatorTips', tipId), {
        id: tipId,
        fromUserId: user.uid,
        dramaId: dramaId.slice(0, 128),
        dramaTitle: (dramaTitle || 'Drama Pilihan').slice(0, 140),
        amountRp: Math.min(10000000, safeAmount),
        createdAt: serverTimestamp()
      }).catch(() => {});

      const royaltyRef = doc(db, 'creatorRoyalties', dramaId);
      void getDoc(royaltyRef)
        .then(snap => {
          if (snap.exists()) {
            return updateDoc(royaltyRef, {
              tipsEarnedRp: increment(safeAmount),
              updatedAt: serverTimestamp()
            });
          }
          return setDoc(royaltyRef, {
            dramaId: dramaId.slice(0, 128),
            dramaTitle: (dramaTitle || 'Drama Pilihan').slice(0, 140),
            ownerId: user.uid,
            episodesUnlocked: 0,
            totalViews: 0,
            royaltyEarnedRp: 0,
            tipsEarnedRp: safeAmount,
            updatedAt: serverTimestamp()
          });
        })
        .catch(() => {});
    }

    confetti({
      particleCount: 70,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#e11d48', '#fbbf24', '#ff85c0']
    });

    return true;
  };

  // Contributor registers a new script/story draft or uploaded drama (zero-based real royalty record)
  const registerContributorWork = (title: string, dramaId?: string) => {
    const cleanTitle = title.trim().slice(0, 140);
    if (!cleanTitle) return;
    const targetId = (dramaId || `draft-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
    if (creatorRoyalties.some(item => item.dramaId === targetId)) return;

    const newItem: DramaRoyaltyItem = {
      dramaId: targetId,
      dramaTitle: cleanTitle,
      episodesUnlocked: 0,
      totalViews: 0,
      royaltyEarnedRp: 0,
      tipsEarnedRp: 0
    };
    setCreatorRoyalties(prev => [newItem, ...prev]);

    if (user && user.emailVerified) {
      void setDoc(doc(db, 'creatorRoyalties', targetId), {
        dramaId: targetId,
        dramaTitle: cleanTitle,
        ownerId: user.uid,
        episodesUnlocked: 0,
        totalViews: 0,
        royaltyEarnedRp: 0,
        tipsEarnedRp: 0,
        updatedAt: serverTimestamp()
      }).catch(() => {});
    }
  };

  return (
    <FinanceContext.Provider
      value={{
        viewerBalanceRp,
        creatorBalanceRp,
        ownerBalanceRp,
        creatorRoyalties,
        ownerStats,
        withdrawals,
        paymentConfig,
        paymentOrders,
        operatingCashEntries,
        missions,
        claimMissionReward,
        recordEpisodeWatch,
        recordMissionEvent,
        addOperatingCashEntry,
        deleteOperatingCashEntry,
        submitWithdrawal,
        updateWithdrawalStatus,
        updatePaymentConfig,
        refreshPaymentOrders,
        createPaymentOrder,
        submitPaymentProof,
        approvePaymentOrder,
        rejectPaymentOrder,
        buyPlayStoreCoins,
        sendTipToCreator,
        registerContributorWork
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
