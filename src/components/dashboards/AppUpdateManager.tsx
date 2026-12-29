import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  RefreshCw,
  CalendarClock,
  CheckCircle2,
  Clock,
  Rocket,
  RotateCcw,
  ShieldAlert,
  Bell,
  Trash2,
  Loader2,
  Sparkles,
  Tag,
  Layers,
  Save,
  History,
  Cloud
} from 'lucide-react';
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
import {
  AppReleaseItem,
  ScheduledUpdateConfig,
  UpdateChannel,
  UpdateFrequency,
  ReleaseType
} from '../../types/updates';
import { useAuth } from '../../context/AuthContext';
import { db, OperationType, handleFirestoreError } from '../../firebase';

const UPDATE_CONFIG_KEY = 'dramaku_update_config';
const RELEASE_HISTORY_KEY = 'dramaku_release_history';

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const FREQUENCY_OPTIONS: Array<{ value: UpdateFrequency; label: string; desc: string }> = [
  { value: 'harian', label: 'Harian', desc: 'Cek & terapkan setiap hari' },
  { value: 'mingguan', label: 'Mingguan', desc: 'Rilis rutin seminggu sekali' },
  { value: 'dwimingguan', label: 'Setiap 2 Minggu', desc: 'Siklus sprint 14 hari' },
  { value: 'bulanan', label: 'Bulanan', desc: 'Pembaruan besar tiap bulan' },
  { value: 'manual', label: 'Manual', desc: 'Hanya saat dipicu pemilik' }
];

const CHANNEL_OPTIONS: Array<{ value: UpdateChannel; label: string }> = [
  { value: 'production', label: 'Production (Publik)' },
  { value: 'beta', label: 'Beta Tester' },
  { value: 'internal', label: 'Internal Pemilik' }
];

function computeNextScheduledTimestamp(
  frequency: UpdateFrequency,
  preferredTime: string,
  preferredDay: string
): number {
  const now = new Date();
  const [hourStr, minuteStr] = preferredTime.split(':');
  const hour = Math.max(0, Math.min(23, Number(hourStr) || 2));
  const minute = Math.max(0, Math.min(59, Number(minuteStr) || 0));

  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setHours(hour, minute, 0, 0);

  if (frequency === 'harian') {
    if (next.getTime() <= now.getTime()) {
      next.setDate(next.getDate() + 1);
    }
    return next.getTime();
  }

  if (frequency === 'mingguan' || frequency === 'dwimingguan') {
    const targetDayIndex = DAY_NAMES.indexOf(preferredDay);
    const desiredDay = targetDayIndex >= 0 ? targetDayIndex : 0;
    const currentDay = next.getDay();
    let diff = (desiredDay - currentDay + 7) % 7;
    if (diff === 0 && next.getTime() <= now.getTime()) {
      diff = 7;
    }
    if (frequency === 'dwimingguan' && diff < 7) {
      diff += 7;
    }
    next.setDate(next.getDate() + diff);
    return next.getTime();
  }

  if (frequency === 'bulanan') {
    next.setMonth(next.getMonth() + 1);
    next.setDate(1);
    return next.getTime();
  }

  // manual
  return 0;
}

function bumpVersion(currentVersion: string, type: ReleaseType): string {
  const parts = currentVersion.split('.').map(n => parseInt(n, 10));
  const major = Number.isFinite(parts[0]) ? parts[0] : 2;
  const minor = Number.isFinite(parts[1]) ? parts[1] : 4;
  const patch = Number.isFinite(parts[2]) ? parts[2] : 0;

  if (type === 'major') return `${major + 1}.0.0`;
  if (type === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function formatDateTimeId(ts: number): string {
  if (!ts) return 'Manual';
  return new Date(ts).toLocaleString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getDefaultReleases(): AppReleaseItem[] {
  const now = Date.now();
  return [
    {
      id: 'rel-240',
      version: '2.4.0',
      buildNumber: 240,
      title: 'Fitur Upload Video & Penyimpanan Episode Lokal',
      notes: 'Kontributor dapat mengunggah file video MP4/WebM langsung atau tautan URL, lengkap dengan thumbnail otomatis dan pengaturan akses VIP.',
      releaseType: 'minor',
      channel: 'production',
      rolloutPercent: 100,
      releasedAt: now - 86400000 * 1,
      status: 'Aktif',
      mandatory: false
    },
    {
      id: 'rel-230',
      version: '2.3.0',
      buildNumber: 230,
      title: 'Pemisahan Dashboard Penonton, Kontributor & Pemilik',
      notes: 'Masing-masing peran kini memiliki halaman khusus untuk pantauan saldo, royalti, dan pencairan ke e-wallet maupun bank.',
      releaseType: 'minor',
      channel: 'production',
      rolloutPercent: 100,
      releasedAt: now - 86400000 * 7,
      status: 'Diarsipkan',
      mandatory: false
    },
    {
      id: 'rel-221',
      version: '2.2.1',
      buildNumber: 221,
      title: 'Optimasi Pemutar Reel FYP & Komentar Danmaku',
      notes: 'Peningkatan kelancaran perpindahan episode vertikal 9:16 dan perbaikan sinkronisasi koin VIP.',
      releaseType: 'patch',
      channel: 'production',
      rolloutPercent: 100,
      releasedAt: now - 86400000 * 14,
      status: 'Diarsipkan',
      mandatory: false
    }
  ];
}

function getDefaultConfig(): ScheduledUpdateConfig {
  return {
    autoUpdateEnabled: true,
    frequency: 'mingguan',
    preferredTime: '02:00',
    preferredDay: 'Minggu',
    channel: 'production',
    rolloutPercent: 100,
    requireForceUpdate: false,
    notifyUsers: true,
    lastCheckedAt: Date.now() - 3600000 * 3,
    nextScheduledAt: computeNextScheduledTimestamp('mingguan', '02:00', 'Minggu')
  };
}

interface AppUpdateManagerProps {
  onVersionChange?: (version: string) => void;
}

export const AppUpdateManager: React.FC<AppUpdateManagerProps> = ({
  onVersionChange
}) => {
  const { user, authReady, isAdmin } = useAuth();
  const [cloudSynced, setCloudSynced] = useState(false);

  const [config, setConfig] = useState<ScheduledUpdateConfig>(() => {
    try {
      const saved = localStorage.getItem(UPDATE_CONFIG_KEY);
      if (saved) {
        return JSON.parse(saved) as ScheduledUpdateConfig;
      }
    } catch {
      // fall back to default
    }
    return getDefaultConfig();
  });

  const [releases, setReleases] = useState<AppReleaseItem[]>(() => {
    try {
      const saved = localStorage.getItem(RELEASE_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppReleaseItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fall back to default
    }
    return getDefaultReleases();
  });

  // UI state
  const [isChecking, setIsChecking] = useState(false);
  const [checkNotice, setCheckNotice] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  // Draft release form
  const activeRelease = useMemo(
    () => releases.find(r => r.status === 'Aktif') || releases[0],
    [releases]
  );

  const [releaseType, setReleaseType] = useState<ReleaseType>('patch');
  const [customVersion, setCustomVersion] = useState<string>(() =>
    bumpVersion(activeRelease?.version || '2.4.0', 'patch')
  );
  const [releaseTitle, setReleaseTitle] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [releaseMandatory, setReleaseMandatory] = useState(false);
  const [releaseError, setReleaseError] = useState('');

  // Persist changes
  useEffect(() => {
    try {
      localStorage.setItem(UPDATE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(RELEASE_HISTORY_KEY, JSON.stringify(releases));
    } catch {
      // ignore storage errors
    }
    if (activeRelease && onVersionChange) {
      onVersionChange(activeRelease.version);
    }
  }, [releases, activeRelease, onVersionChange]);

  // Load cloud update settings & releases when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setCloudSynced(false);
      return;
    }

    let cancelled = false;
    const loadCloudUpdates = async () => {
      try {
        const cfgSnap = await getDoc(doc(db, 'platformConfig', 'updateSettings'));
        if (cfgSnap.exists() && !cancelled) {
          const d = cfgSnap.data() as Partial<ScheduledUpdateConfig>;
          setConfig(prev => ({
            ...prev,
            autoUpdateEnabled: typeof d.autoUpdateEnabled === 'boolean' ? d.autoUpdateEnabled : prev.autoUpdateEnabled,
            frequency: d.frequency || prev.frequency,
            preferredTime: d.preferredTime || prev.preferredTime,
            preferredDay: d.preferredDay || prev.preferredDay,
            channel: d.channel || prev.channel,
            rolloutPercent: typeof d.rolloutPercent === 'number' ? d.rolloutPercent : prev.rolloutPercent,
            requireForceUpdate: typeof d.requireForceUpdate === 'boolean' ? d.requireForceUpdate : prev.requireForceUpdate,
            notifyUsers: typeof d.notifyUsers === 'boolean' ? d.notifyUsers : prev.notifyUsers,
            lastCheckedAt: typeof d.lastCheckedAt === 'number' ? d.lastCheckedAt : prev.lastCheckedAt,
            nextScheduledAt: typeof d.nextScheduledAt === 'number' ? d.nextScheduledAt : prev.nextScheduledAt
          }));
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'platformConfig/updateSettings');
      }

      try {
        const relQuery = isAdmin
          ? query(collection(db, 'appReleases'), limit(40))
          : query(
              collection(db, 'appReleases'),
              where('status', 'in', ['Aktif', 'Diarsipkan']),
              limit(40)
            );
        const relSnaps = await getDocs(relQuery);
        if (!cancelled && !relSnaps.empty) {
          const cloudReleases = relSnaps.docs
            .map(s => s.data() as AppReleaseItem)
            .sort((a, b) => b.buildNumber - a.buildNumber);
          setReleases(cloudReleases);
        }
        if (!cancelled) setCloudSynced(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'appReleases');
      }
    };

    void loadCloudUpdates();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isAdmin]);

  const persistConfigToCloud = async (cfg: ScheduledUpdateConfig, activeVer: string) => {
    if (!user || !isAdmin) return;
    const cfgPath = 'platformConfig/updateSettings';
    try {
      await setDoc(doc(db, 'platformConfig', 'updateSettings'), {
        autoUpdateEnabled: Boolean(cfg.autoUpdateEnabled),
        frequency: cfg.frequency,
        preferredTime: /^\d{2}:\d{2}$/.test(cfg.preferredTime) ? cfg.preferredTime : '02:00',
        preferredDay: (cfg.preferredDay || 'Minggu').slice(0, 20),
        channel: cfg.channel,
        rolloutPercent: Math.max(10, Math.min(100, Math.round(cfg.rolloutPercent))),
        requireForceUpdate: Boolean(cfg.requireForceUpdate),
        notifyUsers: Boolean(cfg.notifyUsers),
        activeVersion: /^\d+\.\d+\.\d+$/.test(activeVer) ? activeVer : '2.4.0',
        lastCheckedAt: Math.max(0, Math.round(cfg.lastCheckedAt || 0)),
        nextScheduledAt: Math.max(0, Math.round(cfg.nextScheduledAt || 0)),
        updatedBy: user.uid,
        updatedAt: serverTimestamp()
      });
      setCloudSynced(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, cfgPath);
    }
  };

  // Keep suggested version synced when releaseType or activeRelease changes
  useEffect(() => {
    if (activeRelease) {
      setCustomVersion(bumpVersion(activeRelease.version, releaseType));
    }
  }, [releaseType, activeRelease]);

  const scheduledReleases = releases.filter(r => r.status === 'Terjadwal');
  const pastReleases = releases.filter(r => r.status !== 'Terjadwal');

  const updateConfigField = <K extends keyof ScheduledUpdateConfig>(
    key: K,
    value: ScheduledUpdateConfig[K]
  ) => {
    setConfig(prev => {
      const next = { ...prev, [key]: value };
      if (key === 'frequency' || key === 'preferredTime' || key === 'preferredDay') {
        next.nextScheduledAt = computeNextScheduledTimestamp(
          next.frequency,
          next.preferredTime,
          next.preferredDay
        );
      }
      return next;
    });
  };

  const handleSaveSchedule = () => {
    const nextCfg: ScheduledUpdateConfig = {
      ...config,
      nextScheduledAt: computeNextScheduledTimestamp(
        config.frequency,
        config.preferredTime,
        config.preferredDay
      )
    };
    setConfig(nextCfg);
    if (isAdmin && user) {
      void persistConfigToCloud(nextCfg, activeRelease?.version || '2.4.0');
      setSaveNotice('Jadwal pembaruan berkala berhasil disimpan ke cloud.');
    } else {
      setSaveNotice('Jadwal pembaruan berkala berhasil disimpan secara lokal.');
    }
    setTimeout(() => setSaveNotice(''), 3500);
  };

  const handleCheckForUpdates = async () => {
    setIsChecking(true);
    setCheckNotice('');

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
        }
      }
    } catch {
      // Ignore SW check error if no SW is registered
    }

    setTimeout(() => {
      const now = Date.now();
      setConfig(prev => ({ ...prev, lastCheckedAt: now }));
      setIsChecking(false);

      if (scheduledReleases.length > 0) {
        setCheckNotice(
          `Ditemukan ${scheduledReleases.length} pembaruan terjadwal siap diterapkan (${scheduledReleases[0].version}).`
        );
      } else {
        setCheckNotice(`Aplikasi versi v${activeRelease?.version || '2.4.0'} sudah paling mutakhir.`);
      }
      setTimeout(() => setCheckNotice(''), 5000);
    }, 850);
  };

  const handleCreateRelease = (deployNow: boolean) => {
    setReleaseError('');
    const versionTrim = customVersion.trim().replace(/^v/i, '');
    if (!/^\d+\.\d+\.\d+$/.test(versionTrim)) {
      setReleaseError('Format versi harus menggunakan pola angka seperti 2.4.1.');
      return;
    }
    if (!releaseTitle.trim()) {
      setReleaseError('Judul pembaruan wajib diisi.');
      return;
    }
    if (!releaseNotes.trim()) {
      setReleaseError('Catatan rilis / perubahan wajib diisi.');
      return;
    }

    const maxBuild = releases.reduce((m, r) => Math.max(m, r.buildNumber), 240);
    const now = Date.now();
    const scheduledTs =
      config.nextScheduledAt > now
        ? config.nextScheduledAt
        : computeNextScheduledTimestamp(
            config.frequency === 'manual' ? 'mingguan' : config.frequency,
            config.preferredTime,
            config.preferredDay
          );

    const newItem: AppReleaseItem = {
      id: `rel-${now}`,
      version: versionTrim,
      buildNumber: maxBuild + 1,
      title: releaseTitle.trim(),
      notes: releaseNotes.trim(),
      releaseType,
      channel: config.channel,
      rolloutPercent: config.rolloutPercent,
      releasedAt: deployNow ? now : scheduledTs,
      status: deployNow ? 'Aktif' : 'Terjadwal',
      mandatory: releaseMandatory || config.requireForceUpdate
    };

    if (deployNow) {
      const prevActive = releases.find(r => r.status === 'Aktif');
      setReleases(prev => [
        newItem,
        ...prev.map(r => (r.status === 'Aktif' ? { ...r, status: 'Diarsipkan' as const } : r))
      ]);

      if (isAdmin && user) {
        const relPath = `appReleases/${newItem.id}`;
        void (async () => {
          try {
            await setDoc(doc(db, 'appReleases', newItem.id), {
              ...newItem,
              createdBy: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
            if (prevActive && prevActive.id !== newItem.id) {
              await updateDoc(doc(db, 'appReleases', prevActive.id), {
                status: 'Diarsipkan',
                updatedAt: serverTimestamp()
              }).catch(() => {
                // Ignore if previous default release wasn't stored in cloud yet
              });
            }
            await persistConfigToCloud(config, newItem.version);
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, relPath);
          }
        })();
      }

      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#f59e0b', '#0ea5e9', '#10b981']
      });
      setSaveNotice(`Versi v${versionTrim} berhasil dirilis ke jalur ${config.channel}!`);
    } else {
      setReleases(prev => [newItem, ...prev]);

      if (isAdmin && user) {
        const relPath = `appReleases/${newItem.id}`;
        void setDoc(doc(db, 'appReleases', newItem.id), {
          ...newItem,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }).catch(error => {
          handleFirestoreError(error, OperationType.CREATE, relPath);
        });
      }

      setSaveNotice(`Versi v${versionTrim} dijadwalkan untuk ${formatDateTimeId(scheduledTs)}.`);
    }

    setReleaseTitle('');
    setReleaseNotes('');
    setReleaseMandatory(false);
    setTimeout(() => setSaveNotice(''), 4500);
  };

  const handleDeployScheduled = (releaseId: string) => {
    const target = releases.find(r => r.id === releaseId);
    if (!target) return;
    const prevActive = releases.find(r => r.status === 'Aktif');
    const now = Date.now();
    setReleases(prev =>
      prev.map(r => {
        if (r.id === releaseId) {
          return { ...r, status: 'Aktif', releasedAt: now };
        }
        if (r.status === 'Aktif') {
          return { ...r, status: 'Diarsipkan' };
        }
        return r;
      })
    );

    if (isAdmin && user) {
      void (async () => {
        try {
          await updateDoc(doc(db, 'appReleases', releaseId), {
            status: 'Aktif',
            releasedAt: now,
            updatedAt: serverTimestamp()
          });
          if (prevActive && prevActive.id !== releaseId) {
            await updateDoc(doc(db, 'appReleases', prevActive.id), {
              status: 'Diarsipkan',
              updatedAt: serverTimestamp()
            }).catch(() => {});
          }
          await persistConfigToCloud(config, target.version);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `appReleases/${releaseId}`);
        }
      })();
    }

    confetti({
      particleCount: 65,
      spread: 65,
      origin: { y: 0.65 },
      colors: ['#10b981', '#f59e0b', '#38bdf8']
    });
    setSaveNotice(`Pembaruan terjadwal v${target.version} kini aktif untuk pengguna!`);
    setTimeout(() => setSaveNotice(''), 4000);
  };

  const handleDeleteScheduled = (releaseId: string) => {
    setReleases(prev => prev.filter(r => r.id !== releaseId));
    if (isAdmin && user) {
      void deleteDoc(doc(db, 'appReleases', releaseId)).catch(error => {
        handleFirestoreError(error, OperationType.DELETE, `appReleases/${releaseId}`);
      });
    }
  };

  const handleRollback = (releaseId: string) => {
    const target = releases.find(r => r.id === releaseId);
    if (!target) return;
    const prevActive = releases.find(r => r.status === 'Aktif');
    const now = Date.now();
    setReleases(prev =>
      prev.map(r => {
        if (r.id === releaseId) {
          return { ...r, status: 'Aktif', releasedAt: now };
        }
        if (r.status === 'Aktif') {
          return { ...r, status: 'Diarsipkan' };
        }
        return r;
      })
    );

    if (isAdmin && user) {
      void (async () => {
        try {
          await updateDoc(doc(db, 'appReleases', releaseId), {
            status: 'Aktif',
            releasedAt: now,
            updatedAt: serverTimestamp()
          });
          if (prevActive && prevActive.id !== releaseId) {
            await updateDoc(doc(db, 'appReleases', prevActive.id), {
              status: 'Diarsipkan',
              updatedAt: serverTimestamp()
            }).catch(() => {});
          }
          await persistConfigToCloud(config, target.version);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `appReleases/${releaseId}`);
        }
      })();
    }

    setSaveNotice(`Berhasil kembali (rollback) ke versi v${target.version}.`);
    setTimeout(() => setSaveNotice(''), 4000);
  };

  const channelLabel = (ch: UpdateChannel) => {
    switch (ch) {
      case 'production':
        return 'Production';
      case 'beta':
        return 'Beta';
      default:
        return 'Internal';
    }
  };

  return (
    <section id="app-update-manager" className="space-y-5 pt-2">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-neutral-800 pt-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-white">
                Update Aplikasi Berkala
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-mono">
                v{activeRelease?.version || '2.4.0'} (Build {activeRelease?.buildNumber || 240})
              </span>
              {cloudSynced && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <Cloud className="w-3 h-3" /> Cloud
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Atur jadwal pembaruan otomatis, rilis versi baru, tahapan rollout, dan rollback aplikasi Dramaku.
            </p>
          </div>
        </div>

        <button
          onClick={handleCheckForUpdates}
          disabled={isChecking}
          className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center gap-2 transition-all self-start sm:self-auto disabled:opacity-60"
        >
          {isChecking ? (
            <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
          ) : (
            <RefreshCw className="w-4 h-4 text-sky-400" />
          )}
          <span>{isChecking ? 'Memeriksa...' : 'Cek Pembaruan Sekarang'}</span>
        </button>
      </div>

      {/* Notices */}
      {(checkNotice || saveNotice) && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{checkNotice || saveNotice}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-neutral-400 block">Status Update Otomatis</span>
            <span
              className={`text-sm font-black mt-0.5 block ${
                config.autoUpdateEnabled ? 'text-emerald-400' : 'text-neutral-400'
              }`}
            >
              {config.autoUpdateEnabled ? 'Aktif Terjadwal' : 'Nonaktif (Manual)'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => updateConfigField('autoUpdateEnabled', !config.autoUpdateEnabled)}
            className={`w-12 h-6 rounded-full p-0.5 transition-colors flex items-center ${
              config.autoUpdateEnabled ? 'bg-emerald-500 justify-end' : 'bg-neutral-700 justify-start'
            }`}
            aria-label="Toggle update otomatis"
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-400" /> Jadwal Update Berikutnya
          </span>
          <span className="text-sm font-bold text-white block">
            {config.autoUpdateEnabled && config.frequency !== 'manual'
              ? formatDateTimeId(config.nextScheduledAt)
              : 'Menunggu perintah manual'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1">
          <span className="text-[11px] text-neutral-400 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-sky-400" /> Jalur & Rollout Aktif
          </span>
          <span className="text-sm font-bold text-white block">
            {channelLabel(config.channel)} • {config.rolloutPercent}% Pengguna
          </span>
          <span className="text-[10px] text-neutral-500 block">
            Dicek: {formatDateTimeId(config.lastCheckedAt)}
          </span>
        </div>
      </div>

      {/* Main Config & Release Composer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Periodic Schedule Config */}
        <div className="p-5 rounded-3xl bg-neutral-900/70 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-400" />
              <span>Pengaturan Jadwal Berkala</span>
            </h3>
            <span className="text-[10px] font-semibold text-neutral-400">WIB (UTC+7)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-neutral-300 block mb-1.5">
                Frekuensi Pembaruan
              </label>
              <select
                value={config.frequency}
                onChange={e => updateConfigField('frequency', e.target.value as UpdateFrequency)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} — {opt.desc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-neutral-300 block mb-1.5">
                Jalur Rilis (Channel)
              </label>
              <select
                value={config.channel}
                onChange={e => updateConfigField('channel', e.target.value as UpdateChannel)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                {CHANNEL_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {(config.frequency === 'mingguan' || config.frequency === 'dwimingguan') && (
              <div>
                <label className="text-[11px] font-semibold text-neutral-300 block mb-1.5">
                  Hari Pembaruan
                </label>
                <select
                  value={config.preferredDay}
                  onChange={e => updateConfigField('preferredDay', e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                >
                  {DAY_NAMES.map(day => (
                    <option key={day} value={day}>
                      Setiap {day}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {config.frequency !== 'manual' && (
              <div>
                <label className="text-[11px] font-semibold text-neutral-300 block mb-1.5">
                  Jam Eksekusi
                </label>
                <input
                  type="time"
                  value={config.preferredTime}
                  onChange={e => updateConfigField('preferredTime', e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Rollout Slider */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-300 font-semibold">Tahapan Distribusi (Staged Rollout)</span>
              <span className="font-black text-sky-400">{config.rolloutPercent}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={10}
              value={config.rolloutPercent}
              onChange={e => updateConfigField('rolloutPercent', Number(e.target.value))}
              className="w-full accent-sky-500"
            />
            <p className="text-[10px] text-neutral-500">
              Sebarkan pembaruan bertahap ke sebagian pengguna terlebih dahulu sebelum 100% publik.
            </p>
          </div>

          {/* Policy Toggles */}
          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
              <span className="flex items-center gap-2 text-neutral-200">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Wajibkan update (Force Update) untuk rilis penting</span>
              </span>
              <input
                type="checkbox"
                checked={config.requireForceUpdate}
                onChange={e => updateConfigField('requireForceUpdate', e.target.checked)}
                className="accent-amber-500 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 cursor-pointer">
              <span className="flex items-center gap-2 text-neutral-200">
                <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Kirim pemberitahuan pembaruan ke pengguna</span>
              </span>
              <input
                type="checkbox"
                checked={config.notifyUsers}
                onChange={e => updateConfigField('notifyUsers', e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleSaveSchedule}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Jadwal Pembaruan</span>
          </button>
        </div>

        {/* Publish / Schedule New Release */}
        <div className="p-5 rounded-3xl bg-neutral-900/70 border border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Rilis & Jadwalkan Versi Baru</span>
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
              Dari v{activeRelease?.version || '2.4.0'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'patch', label: 'Patch', hint: 'Perbaikan' },
                { id: 'minor', label: 'Minor', hint: 'Fitur Baru' },
                { id: 'major', label: 'Major', hint: 'Besar' }
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setReleaseType(t.id)}
                className={`p-2 rounded-xl border text-left transition-all ${
                  releaseType === t.id
                    ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                    : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                }`}
              >
                <span className="text-xs font-bold block">{t.label}</span>
                <span className="text-[10px] opacity-80 block">{t.hint}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                Nomor Versi
              </label>
              <div className="relative">
                <Tag className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customVersion}
                  onChange={e => setCustomVersion(e.target.value)}
                  placeholder="2.4.1"
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 rounded-xl pl-8 pr-3 py-2 text-xs text-white font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                Judul Pembaruan
              </label>
              <input
                type="text"
                value={releaseTitle}
                onChange={e => setReleaseTitle(e.target.value)}
                placeholder="Contoh: Performa player & katalog baru"
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
              Catatan Rilis (Changelog)
            </label>
            <textarea
              rows={3}
              value={releaseNotes}
              onChange={e => setReleaseNotes(e.target.value)}
              placeholder="Tuliskan ringkasan fitur baru, peningkatan, atau perbaikan bug..."
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none resize-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={releaseMandatory}
              onChange={e => setReleaseMandatory(e.target.checked)}
              className="accent-amber-500 w-4 h-4"
            />
            <span>Tandai sebagai pembaruan wajib untuk semua pengguna</span>
          </label>

          {releaseError && (
            <p className="text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/30 p-2 rounded-lg">
              {releaseError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleCreateRelease(false)}
              className="py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <CalendarClock className="w-4 h-4 text-sky-400" />
              <span>Jadwalkan Rilis</span>
            </button>

            <button
              type="button"
              onClick={() => handleCreateRelease(true)}
              className="py-2.5 px-3 rounded-xl bg-linear-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-neutral-950 text-xs font-black flex items-center justify-center gap-1.5 transition-all"
            >
              <Rocket className="w-4 h-4" />
              <span>Terapkan Sekarang</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scheduled Queue & Release History */}
      <div className="space-y-4">
        {scheduledReleases.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>Antrean Pembaruan Terjadwal ({scheduledReleases.length})</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scheduledReleases.map(rel => (
                <div
                  key={rel.id}
                  className="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/35 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black font-mono text-sky-300">
                        v{rel.version}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 font-bold">
                        Terjadwal
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        {formatDateTimeId(rel.releasedAt)}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{rel.title}</h4>
                    <p className="text-[11px] text-neutral-300 leading-relaxed">{rel.notes}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleDeployScheduled(rel.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      <span>Rilis Sekarang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteScheduled(rel.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-rose-950/60 text-neutral-400 hover:text-rose-300 border border-neutral-800 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Batalkan</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
            <History className="w-4 h-4 text-amber-400" />
            <span>Riwayat Versi Aplikasi ({pastReleases.length})</span>
          </h3>

          <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-2.5 max-h-80 overflow-y-auto">
            {pastReleases.map(rel => (
              <div
                key={rel.id}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  rel.status === 'Aktif'
                    ? 'bg-emerald-950/25 border-emerald-500/40'
                    : 'bg-neutral-950/70 border-neutral-800/80'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black font-mono text-white">
                      v{rel.version}
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono">
                      Build {rel.buildNumber}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        rel.status === 'Aktif'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {rel.status}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">
                      {channelLabel(rel.channel)} • {rel.rolloutPercent}%
                    </span>
                    {rel.mandatory && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        Wajib
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-white">{rel.title}</h4>
                  <p className="text-[11px] text-neutral-400">{rel.notes}</p>
                  <span className="text-[10px] text-neutral-500 block">
                    Dirilis: {formatDateTimeId(rel.releasedAt)}
                  </span>
                </div>

                {rel.status === 'Diarsipkan' && (
                  <button
                    type="button"
                    onClick={() => handleRollback(rel.id)}
                    className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-[11px] font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-center"
                    title="Kembalikan versi aktif ke rilis ini"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Rollback</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
