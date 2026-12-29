import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  HardDrive,
  Search,
  RefreshCw,
  Upload,
  Play,
  Globe,
  Lock,
  Trash2,
  Pencil,
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Film,
  FileText,
  Clock,
  ShieldAlert,
  LogOut,
  Plus
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  DriveFile,
  DriveListFilter,
  DriveQuotaInfo,
  DriveAuthError,
  listDriveFiles,
  findDramakuFolderId,
  ensureDramakuFolder,
  getDriveStorageQuota,
  getDriveEmbedUrl,
  isDriveVideoFile,
  uploadVideoToDriveResumable,
  setFilePublicReader,
  renameDriveFile,
  trashDriveFile
} from '../utils/googleDrive';
import { formatBytes, formatDurationSec } from '../utils/videoStorage';

export interface SelectedDriveVideo {
  fileId: string;
  url: string;
  title: string;
  durationSec?: number;
  shared?: boolean;
}

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'manage' | 'picker';
  onSelectVideo?: (video: SelectedDriveVideo) => void;
}

type ConfirmActionState =
  | { type: 'share'; file: DriveFile }
  | { type: 'trash'; file: DriveFile }
  | { type: 'rename'; file: DriveFile; draftName: string }
  | null;

function cleanTitleFromFilename(name: string): string {
  return name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || name;
}

function formatDriveSize(size?: string): string {
  if (!size) return '-';
  const num = Number(size);
  if (!Number.isFinite(num) || num <= 0) return '-';
  return formatBytes(num);
}

function formatDriveDate(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function parseDurationSec(file: DriveFile): number | undefined {
  const millis = file.videoMediaMetadata?.durationMillis;
  if (!millis) return undefined;
  const num = Number(millis);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Math.max(1, Math.round(num / 1000));
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  mode = 'manage',
  onSelectVideo
}) => {
  const {
    driveAccessToken,
    isConnectingDrive,
    connectGoogleDrive,
    clearDriveToken,
    authError,
    clearAuthError
  } = useAuth();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = useState<DriveListFilter>('videos');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [dramakuFolderId, setDramakuFolderId] = useState<string | null>(null);
  const [quotaInfo, setQuotaInfo] = useState<DriveQuotaInfo | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsReconnect, setNeedsReconnect] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [makeUploadedPublic, setMakeUploadedPublic] = useState(true);

  // Preview & confirm action modals
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [isMutating, setIsMutating] = useState(false);

  const handleDriveError = useCallback(
    (err: unknown) => {
      if (err instanceof DriveAuthError) {
        clearDriveToken();
        setNeedsReconnect(true);
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Terjadi kendala saat mengakses Google Drive.'
        );
      }
    },
    [clearDriveToken]
  );

  const loadQuotaAndFolder = useCallback(
    async (token: string) => {
      try {
        const [quota, folderId] = await Promise.all([
          getDriveStorageQuota(token),
          findDramakuFolderId(token)
        ]);
        setQuotaInfo(quota);
        setDramakuFolderId(folderId);
        return folderId;
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleDriveError(err);
        }
        return null;
      }
    },
    [handleDriveError]
  );

  const fetchFiles = useCallback(
    async (
      token: string,
      opts: {
        filterVal: DriveListFilter;
        searchVal: string;
        folderIdOverride?: string | null;
        append?: boolean;
        pageToken?: string;
      }
    ) => {
      if (opts.append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
      }
      setErrorMsg('');
      setNeedsReconnect(false);

      try {
        let activeFolderId =
          opts.folderIdOverride !== undefined ? opts.folderIdOverride : dramakuFolderId;
        if (opts.filterVal === 'dramaku_folder' && !activeFolderId) {
          activeFolderId = await findDramakuFolderId(token);
          setDramakuFolderId(activeFolderId);
        }

        const result = await listDriveFiles(token, {
          filter: opts.filterVal,
          searchQuery: opts.searchVal,
          folderId: activeFolderId,
          pageToken: opts.pageToken
        });

        setFiles(prev => (opts.append ? [...prev, ...result.files] : result.files));
        setNextPageToken(result.nextPageToken);
      } catch (err) {
        handleDriveError(err);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [dramakuFolderId, handleDriveError]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (!driveAccessToken) {
      setFiles([]);
      setNextPageToken(undefined);
      setQuotaInfo(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const folderId = await loadQuotaAndFolder(driveAccessToken);
      if (cancelled) return;
      await fetchFiles(driveAccessToken, {
        filterVal: filter,
        searchVal: appliedSearch,
        folderIdOverride: folderId
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, driveAccessToken, filter, appliedSearch, loadQuotaAndFolder, fetchFiles]);

  if (!isOpen) return null;

  const handleConnect = async () => {
    clearAuthError();
    setErrorMsg('');
    setNotice(null);
    setNeedsReconnect(false);
    const token = await connectGoogleDrive();
    if (token) {
      const folderId = await loadQuotaAndFolder(token);
      await fetchFiles(token, {
        filterVal: filter,
        searchVal: appliedSearch,
        folderIdOverride: folderId
      });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const handleRefresh = () => {
    if (!driveAccessToken) return;
    setNotice(null);
    void loadQuotaAndFolder(driveAccessToken);
    void fetchFiles(driveAccessToken, {
      filterVal: filter,
      searchVal: appliedSearch
    });
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !driveAccessToken) return;

    setNotice(null);
    setErrorMsg('');
    setIsUploading(true);
    setUploadProgress(5);

    try {
      const folderId = await ensureDramakuFolder(driveAccessToken);
      setDramakuFolderId(folderId);
      const uploaded = await uploadVideoToDriveResumable(driveAccessToken, file, {
        folderId,
        makePublic: makeUploadedPublic,
        onProgress: pct => setUploadProgress(pct)
      });
      setFiles(prev => [uploaded, ...prev.filter(item => item.id !== uploaded.id)]);
      setNotice({
        ok: true,
        text: `"${uploaded.name}" berhasil diunggah ke folder Dramaku Videos di Google Drive${
          makeUploadedPublic ? ' dan dibagikan untuk streaming' : ''
        }.`
      });
      void loadQuotaAndFolder(driveAccessToken);
    } catch (err) {
      handleDriveError(err);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction || !driveAccessToken) return;
    setIsMutating(true);
    setErrorMsg('');
    setNotice(null);

    try {
      if (confirmAction.type === 'share') {
        await setFilePublicReader(driveAccessToken, confirmAction.file.id);
        setFiles(prev =>
          prev.map(f => (f.id === confirmAction.file.id ? { ...f, shared: true } : f))
        );
        setNotice({
          ok: true,
          text: `"${confirmAction.file.name}" sekarang dapat ditonton oleh siapa saja yang memiliki tautan.`
        });
      } else if (confirmAction.type === 'rename') {
        const updated = await renameDriveFile(
          driveAccessToken,
          confirmAction.file.id,
          confirmAction.draftName
        );
        setFiles(prev =>
          prev.map(f => (f.id === confirmAction.file.id ? { ...f, ...updated } : f))
        );
        setNotice({
          ok: true,
          text: `Nama file berhasil diubah menjadi "${updated.name}".`
        });
      } else if (confirmAction.type === 'trash') {
        await trashDriveFile(driveAccessToken, confirmAction.file.id);
        setFiles(prev => prev.filter(f => f.id !== confirmAction.file.id));
        if (previewFile?.id === confirmAction.file.id) {
          setPreviewFile(null);
        }
        setNotice({
          ok: true,
          text: `"${confirmAction.file.name}" telah dipindahkan ke Sampah Google Drive.`
        });
      }
      setConfirmAction(null);
    } catch (err) {
      handleDriveError(err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleImportToDramaku = (file: DriveFile) => {
    if (!onSelectVideo) return;
    onSelectVideo({
      fileId: file.id,
      url: getDriveEmbedUrl(file.id),
      title: cleanTitleFromFilename(file.name),
      durationSec: parseDurationSec(file),
      shared: file.shared
    });
  };

  const usedBytes = Number(quotaInfo?.storageQuota?.usage || 0);
  const limitBytes = Number(quotaInfo?.storageQuota?.limit || 0);
  const quotaPct = limitBytes > 0 ? Math.min(100, Math.round((usedBytes / limitBytes) * 100)) : 0;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 14 }}
          className="max-w-5xl w-full bg-neutral-900 border border-neutral-700 rounded-3xl overflow-hidden shadow-2xl text-white my-4 flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-neutral-800 bg-neutral-950/70 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-sky-600 via-emerald-500 to-amber-400 flex items-center justify-center shadow-lg shadow-sky-600/20 shrink-0">
                <HardDrive className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  {mode === 'picker' ? 'Pilih Video dari Google Drive' : 'Google Drive Dramaku'}
                </h2>
                <p className="text-[11px] text-neutral-400 truncate">
                  {driveAccessToken && quotaInfo?.user?.emailAddress
                    ? `${quotaInfo.user.emailAddress}${
                        limitBytes > 0
                          ? ` • ${formatBytes(usedBytes)} / ${formatBytes(limitBytes)} terpakai (${quotaPct}%)`
                          : ''
                      }`
                    : 'Kelola, unggah, dan impor video drama langsung dari Google Drive.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {driveAccessToken && (
                <button
                  type="button"
                  onClick={() => {
                    clearDriveToken();
                    setNotice(null);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-[11px] font-semibold flex items-center gap-1 border border-neutral-700"
                  title="Putuskan sesi akses Google Drive di tab ini"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Putuskan</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                aria-label="Tutup Google Drive"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {!driveAccessToken ? (
              <div className="py-10 sm:py-14 max-w-lg mx-auto text-center space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center mx-auto">
                  <HardDrive className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-black text-white">
                    Hubungkan Google Drive Anda
                  </h3>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Akses file video drama dari Google Drive, unggah video langsung ke folder{' '}
                    <strong className="text-neutral-200">Dramaku Videos</strong>, dan putar di
                    seluruh perangkat tanpa batas penyimpanan lokal browser.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left text-[11px] text-neutral-300">
                  <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-1">
                    <Film className="w-4 h-4 text-sky-400" />
                    <p className="font-bold text-white">Impor Video</p>
                    <p className="text-neutral-400">Pilih video yang sudah ada di Drive Anda.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-1">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    <p className="font-bold text-white">Upload Resumable</p>
                    <p className="text-neutral-400">Unggah MP4/WebM langsung dengan progres nyata.</p>
                  </div>
                  <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-1">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <p className="font-bold text-white">Kontrol Penuh</p>
                    <p className="text-neutral-400">Aksi berbagi & hapus selalu meminta konfirmasi.</p>
                  </div>
                </div>

                {(errorMsg || authError) && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2 text-left">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                    <span>{errorMsg || authError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={isConnectingDrive}
                  className="mx-auto px-6 py-3 rounded-full bg-white hover:bg-neutral-100 text-[#1f1f1f] font-semibold text-sm flex items-center justify-center gap-3 shadow-lg transition-all disabled:opacity-60 border border-[#747775] cursor-pointer"
                >
                  {isConnectingDrive ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-neutral-700" />
                      <span>Menghubungkan Google Drive...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      </svg>
                      <span>Sign in with Google</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <>
                {/* Toolbar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800 w-fit">
                    {(
                      [
                        { id: 'videos', label: 'Video' },
                        { id: 'dramaku_folder', label: 'Folder Dramaku' },
                        { id: 'all', label: 'Semua File' }
                      ] as const
                    ).map(tab => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          filter === tab.id
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:flex-none sm:w-56">
                      <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        placeholder="Cari nama file di Drive..."
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none"
                      />
                    </form>

                    <button
                      type="button"
                      onClick={handleRefresh}
                      disabled={isLoading}
                      className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700 disabled:opacity-50"
                      title="Muat ulang daftar file"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-sky-600/20 disabled:opacity-50"
                    >
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading ? `${uploadProgress}%` : 'Upload ke Drive'}</span>
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/*"
                      onChange={handleUploadFile}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Upload sharing preference */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-neutral-950/60 border border-neutral-800 text-[11px]">
                  <label className="flex items-center gap-2 text-neutral-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={makeUploadedPublic}
                      onChange={e => setMakeUploadedPublic(e.target.checked)}
                      className="rounded border-neutral-600 bg-neutral-900 accent-sky-500"
                    />
                    <span>
                      Izinkan siapa saja dengan tautan menonton video yang baru diunggah ke Drive
                    </span>
                  </label>
                  <span className="text-neutral-500 flex items-center gap-1">
                    <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
                    Tujuan: Dramaku Videos
                  </span>
                </div>

                {/* Upload Progress Bar */}
                {isUploading && (
                  <div className="space-y-1.5 p-3 rounded-xl bg-sky-950/40 border border-sky-500/30">
                    <div className="flex items-center justify-between text-[11px] text-sky-200">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Mengunggah video ke Google Drive...
                      </span>
                      <span className="font-bold">{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-500 transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Notices & Errors */}
                {notice && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                      notice.ok
                        ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                        : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{notice.text}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                    {needsReconnect ? (
                      <button
                        type="button"
                        onClick={handleConnect}
                        className="px-3 py-1 rounded-lg bg-white text-neutral-900 font-bold text-[11px]"
                      >
                        Hubungkan Ulang
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRefresh}
                        className="px-3 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-[11px]"
                      >
                        Coba Lagi
                      </button>
                    )}
                  </div>
                )}

                {/* Inline Preview Player */}
                {previewFile && (
                  <div className="rounded-2xl overflow-hidden bg-black border border-sky-500/40">
                    <div className="flex items-center justify-between px-4 py-2 bg-neutral-950 border-b border-neutral-800 text-xs">
                      <span className="font-bold text-white truncate">
                        Pratinjau: {previewFile.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {onSelectVideo && isDriveVideoFile(previewFile) && (
                          <button
                            type="button"
                            onClick={() => handleImportToDramaku(previewFile)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Pakai Video Ini</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewFile(null)}
                          className="p-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                          aria-label="Tutup pratinjau"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="aspect-video bg-black">
                      <iframe
                        src={getDriveEmbedUrl(previewFile.id)}
                        title={previewFile.name}
                        allow="autoplay; fullscreen"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    </div>
                  </div>
                )}

                {/* File Grid */}
                {isLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-neutral-950/60 border border-neutral-800 overflow-hidden animate-pulse"
                      >
                        <div className="h-32 bg-neutral-800/70" />
                        <div className="p-3 space-y-2">
                          <div className="h-3.5 bg-neutral-800 rounded w-3/4" />
                          <div className="h-3 bg-neutral-800/70 rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : files.length === 0 ? (
                  <div className="py-14 px-6 rounded-2xl bg-neutral-950/50 border border-dashed border-neutral-800 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-neutral-800 text-neutral-500 flex items-center justify-center mx-auto">
                      <FolderOpen className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">
                        {appliedSearch
                          ? 'Tidak ada file yang cocok dengan pencarian'
                          : filter === 'dramaku_folder'
                          ? 'Folder Dramaku Videos masih kosong'
                          : 'Belum ada file video di Google Drive Anda'}
                      </h4>
                      <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto">
                        Unggah video pertama Anda ke Google Drive agar dapat diputar di semua perangkat dan diimpor ke katalog Dramaku.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Video ke Drive</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {files.map(file => {
                        const isVideo = isDriveVideoFile(file);
                        const durationSec = parseDurationSec(file);
                        return (
                          <div
                            key={file.id}
                            className="rounded-2xl bg-neutral-950/75 border border-neutral-800 hover:border-sky-500/40 overflow-hidden flex flex-col transition-all"
                          >
                            {/* Thumbnail */}
                            <div className="relative h-32 bg-neutral-900 flex items-center justify-center overflow-hidden">
                              {file.thumbnailLink ? (
                                <img
                                  src={file.thumbnailLink}
                                  alt={file.name}
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : isVideo ? (
                                <Film className="w-9 h-9 text-neutral-600" />
                              ) : (
                                <FileText className="w-9 h-9 text-neutral-600" />
                              )}

                              <div className="absolute top-2 left-2 flex items-center gap-1">
                                {file.shared ? (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                                    <Globe className="w-2.5 h-2.5" /> Publik
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-md bg-neutral-950/90 border border-neutral-700 text-neutral-300 text-[10px] font-semibold flex items-center gap-1">
                                    <Lock className="w-2.5 h-2.5" /> Privat
                                  </span>
                                )}
                              </div>

                              {durationSec && (
                                <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-semibold flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5" />
                                  {formatDurationSec(durationSec)}
                                </span>
                              )}
                            </div>

                            {/* Details & Actions */}
                            <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="text-xs font-bold text-white truncate" title={file.name}>
                                  {file.name}
                                </h4>
                                <p className="text-[10px] text-neutral-400 mt-0.5">
                                  {formatDriveSize(file.size)} • {formatDriveDate(file.modifiedTime)}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {onSelectVideo && isVideo && (
                                  <button
                                    type="button"
                                    onClick={() => handleImportToDramaku(file)}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center gap-1"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>{mode === 'picker' ? 'Pilih' : 'Impor'}</span>
                                  </button>
                                )}

                                {isVideo && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewFile(file)}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sky-300 text-[11px] font-semibold flex items-center gap-1 border border-neutral-700"
                                    title="Putar pratinjau video"
                                  >
                                    <Play className="w-3 h-3 fill-sky-300" />
                                    <span>Pratinjau</span>
                                  </button>
                                )}

                                {!file.shared && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction({ type: 'share', file })}
                                    className="p-1.5 rounded-lg bg-neutral-900 hover:bg-emerald-950/70 text-neutral-400 hover:text-emerald-300 border border-neutral-800"
                                    title="Bagikan agar bisa ditonton semua pengguna"
                                  >
                                    <Globe className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction({
                                      type: 'rename',
                                      file,
                                      draftName: file.name
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800"
                                  title="Ganti nama file"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>

                                {file.webViewLink && (
                                  <a
                                    href={file.webViewLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-sky-300 border border-neutral-800"
                                    title="Buka di Google Drive"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setConfirmAction({ type: 'trash', file })}
                                  className="p-1.5 rounded-lg bg-neutral-900 hover:bg-rose-950/70 text-neutral-400 hover:text-rose-300 border border-neutral-800 ml-auto"
                                  title="Pindahkan ke Sampah Google Drive"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {nextPageToken && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          disabled={isLoadingMore}
                          onClick={() =>
                            fetchFiles(driveAccessToken, {
                              filterVal: filter,
                              searchVal: appliedSearch,
                              append: true,
                              pageToken: nextPageToken
                            })
                          }
                          className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-neutral-200 border border-neutral-700 flex items-center gap-2 disabled:opacity-50"
                        >
                          {isLoadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Muat Lebih Banyak</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>

        {/* Explicit Confirmation Dialog for Drive Mutations */}
        {confirmAction && (
          <div className="fixed inset-0 z-70 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-neutral-900 border border-neutral-700 rounded-2xl p-5 space-y-4 shadow-2xl text-white">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    confirmAction.type === 'trash'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : confirmAction.type === 'share'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                  }`}
                >
                  {confirmAction.type === 'trash' ? (
                    <Trash2 className="w-5 h-5" />
                  ) : confirmAction.type === 'share' ? (
                    <Globe className="w-5 h-5" />
                  ) : (
                    <Pencil className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white">
                    {confirmAction.type === 'trash'
                      ? 'Pindahkan File ke Sampah?'
                      : confirmAction.type === 'share'
                      ? 'Bagikan Video Secara Publik?'
                      : 'Ganti Nama File Drive'}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    {confirmAction.type === 'trash'
                      ? `File "${confirmAction.file.name}" akan dipindahkan ke Sampah Google Drive Anda. Anda tetap dapat memulihkannya dari Sampah Drive.`
                      : confirmAction.type === 'share'
                      ? `Izin baca publik (siapa saja yang memiliki tautan) akan diaktifkan untuk "${confirmAction.file.name}" agar penonton lain dapat memutar video ini di Dramaku.`
                      : `Masukkan nama baru untuk file "${confirmAction.file.name}".`}
                  </p>
                </div>
              </div>

              {confirmAction.type === 'rename' && (
                <input
                  type="text"
                  value={confirmAction.draftName}
                  onChange={e =>
                    setConfirmAction({ ...confirmAction, draftName: e.target.value })
                  }
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-sky-500 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                  autoFocus
                />
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => setConfirmAction(null)}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold border border-neutral-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={
                    isMutating ||
                    (confirmAction.type === 'rename' && !confirmAction.draftName.trim())
                  }
                  onClick={executeConfirmedAction}
                  className={`px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 ${
                    confirmAction.type === 'trash'
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : confirmAction.type === 'share'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-sky-600 hover:bg-sky-500'
                  }`}
                >
                  {isMutating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {confirmAction.type === 'trash'
                      ? 'Ya, Pindahkan'
                      : confirmAction.type === 'share'
                      ? 'Ya, Bagikan Publik'
                      : 'Simpan Nama'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AnimatePresence>
  );
};
