import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Cloud,
  ShieldCheck,
  LogOut,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Crown,
  User as UserIcon,
  Coins,
  Bookmark,
  Film,
  RefreshCw,
  Copy,
  Check,
  HardDrive
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDrama } from '../context/DramaContext';
import firebaseConfig from '../../firebase-applet-config.json';

const STORAGE_RULES_SNIPPET = `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /videos/{userId}/{fileName} {
      allow read: if true;
      allow create, update: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.uid == userId
        && request.resource.size < 250 * 1024 * 1024
        && request.resource.contentType.matches('video/.*');
      allow delete: if request.auth != null
        && request.auth.token.email_verified == true
        && (request.auth.uid == userId || request.auth.token.email == 'akbarjohandes@gmail.com');
    }
    match /thumbnails/{userId}/{fileName} {
      allow read: if true;
      allow create, update: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.uid == userId
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
      allow delete: if request.auth != null
        && request.auth.token.email_verified == true
        && (request.auth.uid == userId || request.auth.token.email == 'akbarjohandes@gmail.com');
    }
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}`;

export const AuthModal: React.FC = () => {
  const {
    user,
    profile,
    isAdmin,
    isSigningIn,
    isConnectingDrive,
    isDriveConnected,
    authError,
    isAuthModalOpen,
    closeAuthModal,
    signInWithGoogle,
    connectGoogleDrive,
    clearDriveToken,
    signOutUser,
    clearAuthError
  } = useAuth();
  const { syncCloudCatalog, isCloudSyncing, lastCloudSyncAt } = useDrama();
  const [syncResult, setSyncResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleLogin = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      closeAuthModal();
    }
  };

  const handleSyncNow = async () => {
    setSyncResult(null);
    const res = await syncCloudCatalog();
    setSyncResult({ ok: res.ok, text: res.message });
  };

  const handleCopyRules = () => {
    navigator.clipboard?.writeText(STORAGE_RULES_SNIPPET);
    setCopiedRules(true);
    window.setTimeout(() => setCopiedRules(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="max-w-md w-full bg-neutral-900 border border-neutral-700 rounded-3xl overflow-hidden shadow-2xl text-white"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-950/60">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-sky-500 to-rose-500 flex items-center justify-center">
                <Cloud className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-base font-black text-white">
                  {user ? 'Akun & Cloud Sync' : 'Masuk ke Dramaku'}
                </h2>
                <p className="text-[11px] text-neutral-400">
                  {user ? 'Data tersinkron otomatis ke cloud' : 'Akses & simpan data di semua perangkat'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                clearAuthError();
                closeAuthModal();
              }}
              className="p-2 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {!user ? (
              <>
                <div className="space-y-2 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-linear-to-tr from-rose-600 via-rose-500 to-amber-500 flex items-center justify-center mx-auto shadow-lg shadow-rose-600/30">
                    <Film className="w-7 h-7 text-white fill-white" />
                  </div>
                  <h3 className="text-lg font-black pt-1">Satu Akun untuk Semua Peran</h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Masuk menggunakan akun Google untuk menyimpan dan menyinkronkan datamu di database cloud secara aman.
                  </p>
                </div>

                <div className="space-y-2 bg-neutral-950/70 border border-neutral-800 rounded-2xl p-4 text-xs text-neutral-300">
                  <div className="flex items-center gap-2.5">
                    <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Koin VIP, saldo penonton & royalti tersimpan di cloud</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Bookmark className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Koleksi drama, like & riwayat tonton lintas HP/laptop</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Riwayat pencairan & upload drama terlindungi akun</span>
                  </div>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={isSigningIn}
                  className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-neutral-100 text-neutral-900 font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all disabled:opacity-60 cursor-pointer"
                >
                  {isSigningIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-neutral-700" />
                      <span>Menghubungkan ke Google...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                      <span>Lanjutkan dengan Google</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-neutral-950 border border-neutral-800">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={profile?.displayName || 'Profil'}
                      className="w-12 h-12 rounded-full object-cover border border-emerald-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <UserIcon className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-black text-white truncate">
                        {profile?.displayName || user.displayName || 'Pengguna Dramaku'}
                      </h3>
                      {isAdmin ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1">
                          <Crown className="w-3 h-3" /> Pemilik
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                          Terverifikasi
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400 truncate mt-0.5">{user.email}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-200 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="leading-relaxed">
                        Sinkronisasi database cloud aktif. Koin, koleksi, riwayat tonton, upload drama, dan pencairan dana terhubung ke Firebase Cloud.
                      </p>
                      {lastCloudSyncAt && (
                        <p className="text-[10px] text-emerald-300/80">
                          Sinkron terakhir: {new Date(lastCloudSyncAt).toLocaleTimeString('id-ID')}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isCloudSyncing}
                    onClick={handleSyncNow}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                    <span>{isCloudSyncing ? 'Menyinkronkan...' : 'Sinkronkan Data Cloud Sekarang'}</span>
                  </button>
                  {syncResult && (
                    <p
                      className={`text-[11px] p-2 rounded-lg border ${
                        syncResult.ok
                          ? 'bg-emerald-950/70 border-emerald-500/30 text-emerald-200'
                          : 'bg-amber-950/70 border-amber-500/30 text-amber-200'
                      }`}
                    >
                      {syncResult.text}
                    </p>
                  )}
                </div>

                {isAdmin && (
                  <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-300">Koneksi Firebase Console</span>
                      <button
                        type="button"
                        onClick={handleCopyRules}
                        className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold flex items-center gap-1"
                      >
                        {copiedRules ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedRules ? 'Tersalin' : 'Salin Storage Rules'}</span>
                      </button>
                    </div>
                    <div className="space-y-1 text-neutral-400 font-mono text-[10px] break-all">
                      <p>Project: <span className="text-neutral-200">{firebaseConfig.projectId}</span></p>
                      <p>Storage: <span className="text-neutral-200">{firebaseConfig.storageBucket}</span></p>
                    </div>
                    <p className="text-[10px] text-neutral-400 leading-relaxed">
                      Agar video lokal bisa tayang di semua perangkat, buka Firebase Console → Build → Storage → Rules, lalu tempel aturan yang disalin & klik Publish.
                    </p>
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HardDrive className={`w-4 h-4 ${isDriveConnected ? 'text-sky-400' : 'text-neutral-500'}`} />
                      <span className="font-bold text-white">Google Drive</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        isDriveConnected
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                          : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                      }`}
                    >
                      {isDriveConnected ? 'Terhubung' : 'Belum Aktif'}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed">
                    {isDriveConnected
                      ? 'Sesi akses Google Drive aktif di tab ini untuk impor & upload video.'
                      : 'Hubungkan Google Drive untuk mengimpor atau mengunggah video drama ke Drive Anda.'}
                  </p>
                  {isDriveConnected ? (
                    <button
                      type="button"
                      onClick={clearDriveToken}
                      className="w-full py-1.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 font-semibold text-[11px]"
                    >
                      Putuskan Sesi Google Drive
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isConnectingDrive}
                      onClick={() => void connectGoogleDrive()}
                      className="w-full py-1.5 px-3 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-200 font-bold text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {isConnectingDrive && <Loader2 className="w-3 h-3 animate-spin" />}
                      <span>Hubungkan Google Drive</span>
                    </button>
                  )}
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={signOutUser}
                  className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-rose-950/70 hover:text-rose-300 border border-neutral-700 hover:border-rose-500/40 text-neutral-200 font-bold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar dari Akun</span>
                </button>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
