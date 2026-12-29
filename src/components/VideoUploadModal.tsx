import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Upload,
  Video,
  Link2,
  Image as ImageIcon,
  Film,
  Crown,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  Plus,
  Trash2,
  Sparkles,
  Clock,
  FileVideo,
  HardDrive
} from 'lucide-react';
import { ref, uploadBytesResumable, uploadString, getDownloadURL } from 'firebase/storage';
import { Drama, DramaCategory, DramaGenre, Episode } from '../types/drama';
import { useDrama } from '../context/DramaContext';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import { storage } from '../firebase';
import {
  saveVideoBlob,
  isSafeHttpUrl,
  formatBytes,
  formatDurationSec,
  getEmbedVideoInfo
} from '../utils/videoStorage';
import {
  ensureDramakuFolder,
  uploadVideoToDriveResumable,
  getDriveEmbedUrl,
  DriveAuthError
} from '../utils/googleDrive';
import type { SelectedDriveVideo } from './GoogleDriveModal';

interface VideoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDramaId?: string | null;
  initialDriveVideo?: SelectedDriveVideo | null;
  onClearInitialDriveVideo?: () => void;
  onOpenDrivePicker?: () => void;
}

const MAX_VIDEO_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB browser storage guard
const DEFAULT_POSTER_FALLBACK =
  'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80';
const DEFAULT_CREATOR_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80';

const ALL_GENRES: DramaGenre[] = [
  'Romantis',
  'Balas Dendam',
  'CEO & Pewaris',
  'Pernikahan Kontrak',
  'Keluarga & Rahasia',
  'Fantasi & Reinkarnasi',
  'Misteri & Thriller',
  'Komedi'
];

const CATEGORY_OPTIONS: Array<{ value: DramaCategory; label: string; desc: string }> = [
  { value: 'short_vertical', label: 'Drama Pendek FYP', desc: 'Layar vertikal 9:16' },
  { value: 'indonesia', label: 'Drama Indonesia', desc: 'Seri & sinetron lokal' },
  { value: 'kdrama', label: 'K-Drama', desc: 'Romansa & melodrama' },
  { value: 'cdrama', label: 'C-Drama', desc: 'Dracin & fantasi' }
];

function isValidVideoFile(file: File): boolean {
  if (file.type && file.type.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v|mkv|ogg)$/i.test(file.name);
}

function captureThumbnailFromVideo(videoEl: HTMLVideoElement): Promise<string | null> {
  return new Promise(resolve => {
    const draw = () => {
      try {
        const vw = videoEl.videoWidth;
        const vh = videoEl.videoHeight;
        if (!vw || !vh) {
          resolve(null);
          return;
        }
        const maxWidth = 640;
        const scale = vw > maxWidth ? maxWidth / vw : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vw * scale);
        canvas.height = Math.round(vh * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      } catch {
        resolve(null);
      }
    };

    if (videoEl.readyState >= 2) {
      const targetTime =
        Number.isFinite(videoEl.duration) && videoEl.duration > 1
          ? Math.min(1.5, videoEl.duration * 0.25)
          : 0;
      if (targetTime > 0) {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          videoEl.removeEventListener('seeked', finish);
          draw();
        };
        const timer = window.setTimeout(finish, 1500);
        videoEl.addEventListener('seeked', finish, { once: true });
        try {
          videoEl.currentTime = targetTime;
        } catch {
          finish();
        }
      } else {
        draw();
      }
    } else {
      resolve(null);
    }
  });
}

function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak dapat dimuat.'));
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const VideoUploadModal: React.FC<VideoUploadModalProps> = ({
  isOpen,
  onClose,
  defaultDramaId,
  initialDriveVideo,
  onClearInitialDriveVideo,
  onOpenDrivePicker
}) => {
  const { dramas, addDrama, addEpisodeToDrama, playCinemaDrama, playVerticalReel } = useDrama();
  const { registerContributorWork } = useFinance();
  const { user, driveAccessToken, connectGoogleDrive, clearDriveToken } = useAuth();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const previewObjectUrlRef = useRef<string | null>(null);
  const handedOffUrlRef = useRef<boolean>(false);

  // Mode & Source
  const [uploadMode, setUploadMode] = useState<'new_drama' | 'new_episode'>(
    defaultDramaId ? 'new_episode' : 'new_drama'
  );
  const [sourceMode, setSourceMode] = useState<'file' | 'url'>('file');
  const [storageTarget, setStorageTarget] = useState<'auto' | 'drive'>('auto');
  const [makeDriveFilePublic, setMakeDriveFilePublic] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  // Selected video state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>('');
  const [videoUrlInput, setVideoUrlInput] = useState<string>('');
  const [durationSec, setDurationSec] = useState<number>(60);
  const [durationDetected, setDurationDetected] = useState<boolean>(false);

  // Thumbnail / Poster state
  const [thumbnailData, setThumbnailData] = useState<string>('');
  const [thumbnailUrlInput, setThumbnailUrlInput] = useState<string>('');
  const [thumbnailSource, setThumbnailSource] = useState<'auto' | 'upload' | 'url'>('auto');

  // New Drama fields
  const [dramaTitle, setDramaTitle] = useState('');
  const [dramaTagline, setDramaTagline] = useState('');
  const [dramaSynopsis, setDramaSynopsis] = useState('');
  const [category, setCategory] = useState<DramaCategory>('short_vertical');
  const [dramaStatus, setDramaStatus] = useState<'Baru' | 'On-going' | 'Tamat'>('Baru');
  const [selectedGenres, setSelectedGenres] = useState<DramaGenre[]>(['Romantis']);

  // Episode fields
  const [targetDramaId, setTargetDramaId] = useState<string>(
    defaultDramaId || dramas[0]?.id || ''
  );
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [episodeSynopsis, setEpisodeSynopsis] = useState('');
  const [isVip, setIsVip] = useState(false);
  const [costCoins, setCostCoins] = useState(20);

  // Status state
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatusLabel, setUploadStatusLabel] = useState('Menyimpan video & memperbarui katalog...');
  const [publishedResult, setPublishedResult] = useState<{
    drama: Drama;
    episodeIndex: number;
    isNewDrama: boolean;
    storageMode: 'cloud' | 'drive' | 'local' | 'url';
    storageNotice?: string;
  } | null>(null);

  // Sync mode when modal re-opens with a default drama
  useEffect(() => {
    if (isOpen) {
      if (defaultDramaId) {
        setUploadMode('new_episode');
        setTargetDramaId(defaultDramaId);
      } else {
        setUploadMode('new_drama');
        if (!targetDramaId && dramas[0]) {
          setTargetDramaId(dramas[0].id);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultDramaId]);

  // Populate fields when a video is imported from Google Drive picker
  useEffect(() => {
    if (isOpen && initialDriveVideo) {
      setSourceMode('url');
      setVideoUrlInput(initialDriveVideo.url);
      if (initialDriveVideo.title) {
        setEpisodeTitle(prev => prev.trim() ? prev : initialDriveVideo.title);
        if (uploadMode === 'new_drama') {
          setDramaTitle(prev => prev.trim() ? prev : initialDriveVideo.title);
        }
      }
      if (initialDriveVideo.durationSec && initialDriveVideo.durationSec > 0) {
        setDurationSec(initialDriveVideo.durationSec);
        setDurationDetected(true);
      }
      setErrorMsg('');
      onClearInitialDriveVideo?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialDriveVideo]);

  // Cleanup unsubmitted object URL on unmount
  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current && !handedOffUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const cleanupPreviewUrl = () => {
    if (previewObjectUrlRef.current && !handedOffUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
    }
    previewObjectUrlRef.current = null;
    handedOffUrlRef.current = false;
  };

  const resetForm = () => {
    cleanupPreviewUrl();
    setVideoFile(null);
    setVideoPreviewUrl('');
    setVideoUrlInput('');
    setDurationSec(60);
    setDurationDetected(false);
    setThumbnailData('');
    setThumbnailUrlInput('');
    setThumbnailSource('auto');
    setDramaTitle('');
    setDramaTagline('');
    setDramaSynopsis('');
    setCategory('short_vertical');
    setDramaStatus('Baru');
    setSelectedGenres(['Romantis']);
    setEpisodeTitle('');
    setEpisodeSynopsis('');
    setIsVip(false);
    setCostCoins(20);
    setErrorMsg('');
    setProgress(0);
    setPublishedResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (thumbInputRef.current) thumbInputRef.current.value = '';
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSelectedVideoFile = (file: File) => {
    setErrorMsg('');
    if (!isValidVideoFile(file)) {
      setErrorMsg('Format file tidak didukung. Pilih file MP4, WebM, MOV, atau MKV.');
      return;
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      setErrorMsg('Ukuran video melebihi batas 250 MB untuk penyimpanan lokal browser.');
      return;
    }

    cleanupPreviewUrl();
    const objUrl = URL.createObjectURL(file);
    previewObjectUrlRef.current = objUrl;
    handedOffUrlRef.current = false;

    setVideoFile(file);
    setVideoPreviewUrl(objUrl);
    setDurationDetected(false);
    setThumbnailSource('auto');
    setThumbnailData('');

    if (!episodeTitle.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (cleanName) {
        setEpisodeTitle(cleanName);
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSelectedVideoFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleSelectedVideoFile(file);
    }
  };

  const handleVideoLoadedMetadata = async () => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
      setDurationSec(Math.round(vid.duration));
      setDurationDetected(true);
    }
    if (thumbnailSource === 'auto' && !thumbnailData && sourceMode === 'file') {
      const frame = await captureThumbnailFromVideo(vid);
      if (frame) {
        setThumbnailData(frame);
      }
    }
  };

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('File poster/thumbnail harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    try {
      setErrorMsg('');
      const resized = await resizeImageFileToDataUrl(file);
      setThumbnailData(resized);
      setThumbnailSource('upload');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses gambar thumbnail.');
    }
  };

  const toggleGenre = (genre: DramaGenre) => {
    setSelectedGenres(prev => {
      if (prev.includes(genre)) {
        return prev.length > 1 ? prev.filter(g => g !== genre) : prev;
      }
      if (prev.length >= 3) return prev;
      return [...prev, genre];
    });
  };

  const targetDrama = dramas.find(d => d.id === targetDramaId);
  const nextEpisodeNumber = targetDrama
    ? Math.max(...targetDrama.episodes.map(e => e.episodeNumber), targetDrama.episodes.length, 0) + 1
    : 1;

  const resolvedThumbnail = (() => {
    if (thumbnailSource === 'url' && isSafeHttpUrl(thumbnailUrlInput)) {
      return thumbnailUrlInput.trim();
    }
    if (thumbnailData) return thumbnailData;
    if (uploadMode === 'new_episode' && targetDrama?.posterUrl) {
      return targetDrama.posterUrl;
    }
    return DEFAULT_POSTER_FALLBACK;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Validate video source
    if (sourceMode === 'file') {
      if (!videoFile || !videoPreviewUrl) {
        setErrorMsg('Pilih file video terlebih dahulu untuk diupload.');
        return;
      }
    } else {
      if (!videoUrlInput.trim() || !isSafeHttpUrl(videoUrlInput)) {
        setErrorMsg('Masukkan URL video yang valid (harus diawali https:// atau http://).');
        return;
      }
    }

    // Validate optional thumbnail URL
    if (thumbnailSource === 'url' && thumbnailUrlInput.trim() && !isSafeHttpUrl(thumbnailUrlInput)) {
      setErrorMsg('URL poster/thumbnail harus diawali https:// atau http://.');
      return;
    }

    // Validate metadata
    if (uploadMode === 'new_drama') {
      if (!dramaTitle.trim()) {
        setErrorMsg('Judul drama wajib diisi.');
        return;
      }
      if (!dramaSynopsis.trim()) {
        setErrorMsg('Sinopsis drama wajib diisi.');
        return;
      }
    } else {
      if (!targetDrama) {
        setErrorMsg('Pilih drama tujuan terlebih dahulu.');
        return;
      }
      if (!episodeTitle.trim()) {
        setErrorMsg('Judul episode baru wajib diisi.');
        return;
      }
    }

    setIsSubmitting(true);
    setProgress(15);
    setUploadStatusLabel('Menyiapkan video untuk diupload...');

    try {
      let localVideoId: string | undefined;
      let finalVideoUrl = videoUrlInput.trim();
      let finalThumbnail = resolvedThumbnail;
      let storageMode: 'cloud' | 'drive' | 'local' | 'url' = 'url';
      let storageNotice: string | undefined;

      if (sourceMode === 'file' && videoFile) {
        const tempVidId = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const extMatch = videoFile.name.match(/\.(mp4|webm|mov|m4v|mkv|ogg)$/i);
        const safeExt = extMatch ? extMatch[1].toLowerCase() : 'mp4';

        if (storageTarget === 'drive') {
          let activeToken = driveAccessToken;
          if (!activeToken) {
            setUploadStatusLabel('Menghubungkan akun Google Drive...');
            activeToken = await connectGoogleDrive();
          }
          if (!activeToken) {
            throw new Error('Koneksi Google Drive dibatalkan. Silakan coba lagi atau pilih penyimpanan Cloud/Lokal.');
          }
          setUploadStatusLabel('Mengupload video ke Google Drive (folder Dramaku Videos)...');
          try {
            const folderId = await ensureDramakuFolder(activeToken);
            const driveFile = await uploadVideoToDriveResumable(activeToken, videoFile, {
              folderId,
              makePublic: makeDriveFilePublic,
              onProgress: pct => setProgress(Math.min(92, Math.round(pct * 0.78) + 14))
            });
            finalVideoUrl = getDriveEmbedUrl(driveFile.id);
            localVideoId = undefined;
            storageMode = 'drive';
            if (!makeDriveFilePublic) {
              storageNotice =
                'Video tersimpan privat di Google Drive. Bagikan file secara publik dari menu Google Drive agar penonton lain dapat memutarnya.';
            }
          } catch (driveErr) {
            if (driveErr instanceof DriveAuthError) {
              clearDriveToken();
            }
            throw driveErr;
          }
        } else if (user && user.emailVerified) {
          setUploadStatusLabel('Mengupload video ke Cloud Storage (lintas perangkat)...');
          try {
            const storageRef = ref(storage, `videos/${user.uid}/${tempVidId}.${safeExt}`);
            const uploadTask = uploadBytesResumable(storageRef, videoFile, {
              contentType: videoFile.type || `video/${safeExt === 'mov' ? 'quicktime' : safeExt}`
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

              const resetStallTimer = () => {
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
                snapshot => {
                  if (snapshot.bytesTransferred > 0) {
                    resetStallTimer();
                  }
                  if (snapshot.totalBytes > 0) {
                    const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 70) + 15;
                    setProgress(Math.min(85, pct));
                  }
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
                    const url = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(url);
                  } catch (urlErr) {
                    reject(urlErr);
                  }
                }
              );
            });

            finalVideoUrl = downloadUrl;
            localVideoId = undefined;
            storageMode = 'cloud';

            // Best-effort upload for data-URL poster/thumbnail so it renders on all devices
            if (resolvedThumbnail.startsWith('data:image/')) {
              try {
                const thumbRef = ref(storage, `thumbnails/${user.uid}/${tempVidId}.jpg`);
                await uploadString(thumbRef, resolvedThumbnail, 'data_url');
                finalThumbnail = await getDownloadURL(thumbRef);
              } catch {
                // Keep fallback poster on failure; main video upload already succeeded
              }
            }
          } catch (storageErr) {
            const errCode =
              typeof storageErr === 'object' && storageErr !== null && 'code' in storageErr
                ? String((storageErr as { code?: unknown }).code)
                : storageErr instanceof Error
                ? storageErr.message
                : 'storage/error';
            console.warn('Firebase Storage fallback to IndexedDB:', errCode);

            // Graceful fallback to local IndexedDB when Storage rules/bucket are not yet enabled or offline
            setUploadStatusLabel('Cloud Storage belum aktif — menyimpan ke penyimpanan lokal perangkat...');
            localVideoId = tempVidId;
            setProgress(65);
            await saveVideoBlob(localVideoId, videoFile);
            finalVideoUrl = videoPreviewUrl;
            handedOffUrlRef.current = true;
            storageMode = 'local';
            storageNotice =
              `Video tersimpan di browser perangkat ini (${errCode}). Untuk bisa diputar di perangkat lain, aktifkan aturan Firebase Storage atau gunakan tautan MP4/YouTube.`;
          }
        } else {
          setUploadStatusLabel('Menyimpan video ke penyimpanan lokal perangkat...');
          localVideoId = tempVidId;
          setProgress(55);
          await saveVideoBlob(localVideoId, videoFile);
          finalVideoUrl = videoPreviewUrl;
          handedOffUrlRef.current = true;
          storageMode = 'local';
          storageNotice =
            'Video disimpan di perangkat ini. Masuk dengan Google terlebih dahulu agar upload video dapat disinkronkan ke cloud.';
        }
        setProgress(90);
      } else {
        setUploadStatusLabel('Menyimpan tautan video & memperbarui katalog...');
        setProgress(75);
        storageMode = 'url';
      }

      const finalDurationSec = Math.max(5, Math.round(durationSec || 60));
      const finalDurationLabel = formatDurationSec(finalDurationSec);
      const now = Date.now();

      if (uploadMode === 'new_drama') {
        const dramaId = `user-drama-${now}`;
        const epId = `${dramaId}-e1`;
        const newEpisode: Episode = {
          id: epId,
          episodeNumber: 1,
          title: episodeTitle.trim() || 'Episode 1: Pembuka',
          duration: finalDurationLabel,
          durationSec: finalDurationSec,
          thumbnail: finalThumbnail,
          videoUrl: finalVideoUrl,
          isVip,
          costCoins: isVip ? Math.max(5, Math.min(500, costCoins)) : 0,
          synopsis: episodeSynopsis.trim() || dramaSynopsis.trim(),
          danmaku: [
            {
              id: `dm-${now}-1`,
              timeSec: 2,
              text: 'Episode perdana karya kreator! 🔥',
              color: '#ffd666',
              senderName: 'Dramaku'
            }
          ],
          localVideoId,
          isLocalOnly: storageMode === 'local',
          isUserUploaded: true
        };

        const newDrama: Drama = {
          id: dramaId,
          title: dramaTitle.trim(),
          tagline: dramaTagline.trim() || 'Karya original terbaru dari kreator Dramaku.',
          synopsis: dramaSynopsis.trim(),
          category,
          genres: selectedGenres,
          posterUrl: finalThumbnail,
          backdropUrl: finalThumbnail,
          rating: 9.5,
          views: '0.1K',
          totalEpisodes: 1,
          status: dramaStatus,
          releaseYear: new Date().getFullYear(),
          country: category === 'kdrama' ? 'Korea Selatan' : category === 'cdrama' ? 'Tiongkok' : 'Indonesia',
          matchScore: 98,
          isTrending: false,
          episodes: [newEpisode],
          cast: [
            {
              name: 'Kreator Dramaku',
              role: 'Kontributor & Pemilik Karya',
              avatar: DEFAULT_CREATOR_AVATAR
            }
          ],
          reviews: [],
          isUserUploaded: true,
          createdAt: now
        };

        addDrama(newDrama);
        registerContributorWork(newDrama.title, newDrama.id);
        setProgress(100);
        setPublishedResult({
          drama: newDrama,
          episodeIndex: 0,
          isNewDrama: true,
          storageMode,
          storageNotice
        });
      } else if (targetDrama) {
        const epId = `${targetDrama.id}-u-${now}`;
        const newEpisode: Episode = {
          id: epId,
          episodeNumber: nextEpisodeNumber,
          title: episodeTitle.trim(),
          duration: finalDurationLabel,
          durationSec: finalDurationSec,
          thumbnail: finalThumbnail,
          videoUrl: finalVideoUrl,
          isVip,
          costCoins: isVip ? Math.max(5, Math.min(500, costCoins)) : 0,
          synopsis: episodeSynopsis.trim() || `Episode ${nextEpisodeNumber} dari ${targetDrama.title}.`,
          danmaku: [
            {
              id: `dm-${now}-1`,
              timeSec: 2,
              text: `Episode ${nextEpisodeNumber} baru saja rilis! 🎬`,
              color: '#69c0ff',
              senderName: 'Dramaku'
            }
          ],
          localVideoId,
          isLocalOnly: storageMode === 'local',
          isUserUploaded: true
        };

        addEpisodeToDrama(targetDrama.id, newEpisode);
        const updatedDrama: Drama = {
          ...targetDrama,
          episodes: [...targetDrama.episodes, newEpisode],
          totalEpisodes: Math.max(targetDrama.totalEpisodes + 1, targetDrama.episodes.length + 1)
        };
        setProgress(100);
        setPublishedResult({
          drama: updatedDrama,
          episodeIndex: updatedDrama.episodes.length - 1,
          isNewDrama: false,
          storageMode,
          storageNotice
        });
      }
    } catch (err) {
      handedOffUrlRef.current = false;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan video. Pastikan ruang penyimpanan browser mencukupi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePlayNow = () => {
    if (!publishedResult) return;
    const { drama, episodeIndex } = publishedResult;
    const ep = drama.episodes[episodeIndex];
    resetForm();
    onClose();
    if (drama.category === 'short_vertical') {
      playVerticalReel(drama, episodeIndex);
    } else {
      playCinemaDrama(drama, ep);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          className="max-w-3xl w-full bg-neutral-900 border border-neutral-700 rounded-3xl overflow-hidden shadow-2xl text-white my-6 flex flex-col max-h-[92vh]"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-neutral-800 bg-neutral-950/60 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-purple-600 to-rose-500 flex items-center justify-center shadow-lg shadow-purple-600/20">
                <Upload className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-white">
                  Upload Video Drama
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Unggah file video dari perangkat atau tautan langsung ke katalog Dramaku.
                </p>
              </div>
            </div>

            <button
              onClick={handleClose}
              disabled={isSubmitting}
              className="p-2 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors disabled:opacity-40"
              aria-label="Tutup modal upload"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {publishedResult ? (
              <div className="py-8 text-center space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-xl font-black text-white">
                    {publishedResult.isNewDrama
                      ? 'Drama Berhasil Dipublikasikan!'
                      : 'Episode Baru Berhasil Ditambahkan!'}
                  </h3>
                  <p className="text-xs text-neutral-400 max-w-md mx-auto">
                    {publishedResult.isNewDrama
                      ? `"${publishedResult.drama.title}" sudah tampil di katalog dan Reel FYP. Bonus publikasi Rp 25.000 telah ditambahkan ke saldo royalti kontributor.`
                      : `Episode ${publishedResult.drama.episodes[publishedResult.episodeIndex]?.episodeNumber} dari "${publishedResult.drama.title}" siap ditonton sekarang.`}
                  </p>
                </div>

                {publishedResult.storageMode === 'cloud' && (
                  <div className="max-w-md mx-auto p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 text-[11px] flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Tersimpan di Cloud Storage — dapat diputar di semua perangkat!</span>
                  </div>
                )}

                {publishedResult.storageMode === 'drive' && (
                  <div className="max-w-md mx-auto p-3 rounded-xl bg-sky-950/50 border border-sky-500/30 text-sky-300 text-[11px] flex items-center justify-center gap-2">
                    <HardDrive className="w-4 h-4 shrink-0" />
                    <span>Tersimpan di Google Drive (folder Dramaku Videos)!</span>
                  </div>
                )}

                {publishedResult.storageNotice && (
                  <div className="max-w-md mx-auto p-3 rounded-xl bg-amber-950/50 border border-amber-500/30 text-amber-200 text-[11px] flex items-start gap-2 text-left">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    <span>{publishedResult.storageNotice}</span>
                  </div>
                )}

                <div className="max-w-sm mx-auto p-3.5 rounded-2xl bg-neutral-950/70 border border-neutral-800 flex items-center gap-3 text-left">
                  <img
                    src={publishedResult.drama.episodes[publishedResult.episodeIndex]?.thumbnail || publishedResult.drama.posterUrl}
                    alt={publishedResult.drama.title}
                    className="w-20 h-14 rounded-xl object-cover bg-neutral-800 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {publishedResult.drama.title}
                    </p>
                    <p className="text-[11px] text-purple-300 truncate mt-0.5">
                      Ep {publishedResult.drama.episodes[publishedResult.episodeIndex]?.episodeNumber}:{' '}
                      {publishedResult.drama.episodes[publishedResult.episodeIndex]?.title}
                    </p>
                    <p className="text-[10px] text-neutral-500 mt-0.5">
                      Durasi {publishedResult.drama.episodes[publishedResult.episodeIndex]?.duration}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handlePlayNow}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-600/30 transition-all"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Putar Sekarang</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs flex items-center gap-1.5 border border-neutral-700 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Upload Video Lain</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-neutral-400 hover:text-white font-semibold text-xs border border-neutral-800 transition-all"
                  >
                    Selesai
                  </button>
                </div>
              </div>
            ) : (
              <form id="video-upload-form" onSubmit={handleSubmit} className="space-y-6">
                {/* Upload Mode Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-950 rounded-2xl border border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      setUploadMode('new_drama');
                      setErrorMsg('');
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      uploadMode === 'new_drama'
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Seri Drama Baru</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadMode('new_episode');
                      setErrorMsg('');
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      uploadMode === 'new_episode'
                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <Film className="w-4 h-4" />
                    <span>Tambah Episode</span>
                  </button>
                </div>

                {/* Video Source Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                      Sumber Video
                    </label>
                    <div className="flex flex-wrap items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      <button
                        type="button"
                        onClick={() => {
                          setSourceMode('file');
                          setErrorMsg('');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                          sourceMode === 'file'
                            ? 'bg-neutral-800 text-white'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        <FileVideo className="w-3.5 h-3.5" />
                        <span>File Lokal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSourceMode('url');
                          setErrorMsg('');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                          sourceMode === 'url'
                            ? 'bg-neutral-800 text-white'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Link URL</span>
                      </button>
                      {onOpenDrivePicker && (
                        <button
                          type="button"
                          onClick={onOpenDrivePicker}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all bg-sky-600/20 hover:bg-sky-600/35 text-sky-300 border border-sky-500/30"
                        >
                          <HardDrive className="w-3.5 h-3.5" />
                          <span>Google Drive</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {sourceMode === 'file' ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-neutral-950/70 border border-neutral-800 text-[11px]">
                        <span className="text-neutral-400 font-semibold">Tujuan Penyimpanan:</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setStorageTarget('auto')}
                            className={`px-2.5 py-1 rounded-lg font-bold border transition-all ${
                              storageTarget === 'auto'
                                ? 'bg-purple-600/25 border-purple-500 text-purple-200'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                            }`}
                          >
                            Cloud / Lokal
                          </button>
                          <button
                            type="button"
                            onClick={() => setStorageTarget('drive')}
                            className={`px-2.5 py-1 rounded-lg font-bold border flex items-center gap-1 transition-all ${
                              storageTarget === 'drive'
                                ? 'bg-sky-600/25 border-sky-500 text-sky-200'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                            }`}
                          >
                            <HardDrive className="w-3 h-3" />
                            <span>Google Drive</span>
                          </button>
                        </div>
                        {storageTarget === 'drive' && (
                          <label className="w-full flex items-center gap-2 text-neutral-300 pt-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={makeDriveFilePublic}
                              onChange={e => setMakeDriveFilePublic(e.target.checked)}
                              className="rounded border-neutral-600 bg-neutral-900 accent-sky-500"
                            />
                            <span>Bagikan tautan publik agar penonton lain dapat memutar video</span>
                          </label>
                        )}
                      </div>
                      {!videoFile ? (
                        <div
                          onDragOver={e => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all ${
                            isDragging
                              ? 'border-purple-400 bg-purple-950/30'
                              : 'border-neutral-700 bg-neutral-950/50 hover:border-purple-500/70 hover:bg-neutral-950/80'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-400 flex items-center justify-center mx-auto mb-3 border border-purple-500/30">
                            <Video className="w-6 h-6" />
                          </div>
                          <p className="text-sm font-bold text-white">
                            Tarik & lepas file video di sini, atau klik untuk memilih
                          </p>
                          <p className="text-[11px] text-neutral-400 mt-1">
                            Mendukung MP4, WebM, MOV, MKV • Maksimal 250 MB • Tersimpan di browser ini
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-2xl overflow-hidden bg-neutral-950 border border-neutral-800">
                          <div className="relative bg-black max-h-64 flex items-center justify-center">
                            {videoPreviewUrl && (
                              <video
                                ref={previewVideoRef}
                                src={videoPreviewUrl}
                                controls
                                onLoadedMetadata={handleVideoLoadedMetadata}
                                className="w-full max-h-64 object-contain"
                              />
                            )}
                          </div>
                          <div className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="min-w-0 flex items-center gap-2">
                              <FileVideo className="w-4 h-4 text-purple-400 shrink-0" />
                              <span className="font-semibold text-white truncate max-w-[200px] sm:max-w-xs">
                                {videoFile.name}
                              </span>
                              <span className="text-[11px] text-neutral-400 shrink-0">
                                ({formatBytes(videoFile.size)})
                              </span>
                              {durationDetected && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shrink-0">
                                  <Clock className="w-3 h-3" />
                                  {formatDurationSec(durationSec)}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                cleanupPreviewUrl();
                                setVideoFile(null);
                                setVideoPreviewUrl('');
                                setDurationDetected(false);
                                if (thumbnailSource === 'auto') setThumbnailData('');
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                              className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Ganti Video</span>
                            </button>
                          </div>
                        </div>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/*"
                        onChange={handleFileInputChange}
                        className="hidden"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <input
                        type="url"
                        value={videoUrlInput}
                        onChange={e => setVideoUrlInput(e.target.value)}
                        placeholder="https://youtube.com/watch?v=... atau https://.../video.mp4"
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none"
                      />
                      {isSafeHttpUrl(videoUrlInput) && (() => {
                        const embedInfo = getEmbedVideoInfo(videoUrlInput);
                        if (embedInfo) {
                          return (
                            <div className="space-y-1.5">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Tautan {embedInfo.label} terdeteksi — akan diputar via embed player.
                              </span>
                              <div className="rounded-2xl overflow-hidden bg-black border border-neutral-800 aspect-video">
                                <iframe
                                  src={embedInfo.embedUrl.replace('autoplay=1&', '').replace('?autoplay=1', '')}
                                  title="Preview Video Embed"
                                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  className="w-full h-full border-0"
                                />
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div className="rounded-2xl overflow-hidden bg-black border border-neutral-800">
                            <video
                              ref={previewVideoRef}
                              src={videoUrlInput.trim()}
                              controls
                              onLoadedMetadata={handleVideoLoadedMetadata}
                              className="w-full max-h-56 object-contain"
                            />
                          </div>
                        );
                      })()}
                      <p className="text-[11px] text-neutral-500">
                        Mendukung tautan langsung (.mp4 / .webm) serta tautan YouTube, Google Drive, dan Vimeo.
                      </p>
                    </div>
                  )}
                </div>

                {/* Metadata Fields */}
                {uploadMode === 'new_drama' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                          Judul Drama <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={dramaTitle}
                          onChange={e => setDramaTitle(e.target.value)}
                          placeholder="Contoh: Cinta Rahasia Sang Arsitek"
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                          Kategori Tayangan
                        </label>
                        <select
                          value={category}
                          onChange={e => setCategory(e.target.value as DramaCategory)}
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                        >
                          {CATEGORY_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label} — {opt.desc}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                          Status Seri
                        </label>
                        <select
                          value={dramaStatus}
                          onChange={e =>
                            setDramaStatus(e.target.value as 'Baru' | 'On-going' | 'Tamat')
                          }
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                        >
                          <option value="Baru">Baru</option>
                          <option value="On-going">On-going</option>
                          <option value="Tamat">Tamat</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                          Tagline Singkat (Opsional)
                        </label>
                        <input
                          type="text"
                          value={dramaTagline}
                          onChange={e => setDramaTagline(e.target.value)}
                          placeholder="Satu kalimat memikat untuk banner drama..."
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                          Sinopsis Drama <span className="text-rose-400">*</span>
                        </label>
                        <textarea
                          rows={3}
                          value={dramaSynopsis}
                          onChange={e => setDramaSynopsis(e.target.value)}
                          placeholder="Ceritakan konflik utama dan daya tarik drama ini..."
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none resize-none"
                        />
                      </div>
                    </div>

                    {/* Genre Selection */}
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-2">
                        Genre (Pilih 1–3)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {ALL_GENRES.map(genre => {
                          const active = selectedGenres.includes(genre);
                          return (
                            <button
                              key={genre}
                              type="button"
                              onClick={() => toggleGenre(genre)}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                                active
                                  ? 'bg-purple-600/25 border-purple-500 text-purple-200'
                                  : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                              }`}
                            >
                              {genre}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Episode 1 Details */}
                    <div className="p-4 rounded-2xl bg-neutral-950/60 border border-neutral-800 space-y-3">
                      <h4 className="text-xs font-bold text-neutral-200">Detail Episode 1</h4>
                      <input
                        type="text"
                        value={episodeTitle}
                        onChange={e => setEpisodeTitle(e.target.value)}
                        placeholder="Judul Episode 1 (misal: Pertemuan Tak Terduga)"
                        className="w-full bg-neutral-900 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={episodeSynopsis}
                        onChange={e => setEpisodeSynopsis(e.target.value)}
                        placeholder="Ringkasan singkat episode 1 (opsional)"
                        className="w-full bg-neutral-900 border border-neutral-800 focus:border-purple-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                        Pilih Drama Tujuan <span className="text-rose-400">*</span>
                      </label>
                      <select
                        value={targetDramaId}
                        onChange={e => setTargetDramaId(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
                      >
                        {dramas.map(d => (
                          <option key={d.id} value={d.id}>
                            {d.title} ({d.episodes.length} Ep)
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-neutral-400 mt-1">
                        Video ini akan ditambahkan sebagai{' '}
                        <span className="text-rose-300 font-bold">Episode {nextEpisodeNumber}</span>.
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                        Judul Episode <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={episodeTitle}
                        onChange={e => setEpisodeTitle(e.target.value)}
                        placeholder={`Contoh: Rahasia yang Terungkap`}
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                        Sinopsis Episode (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={episodeSynopsis}
                        onChange={e => setEpisodeSynopsis(e.target.value)}
                        placeholder="Ringkasan alur pada episode ini..."
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-rose-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* Thumbnail & Poster */}
                <div className="p-4 rounded-2xl bg-neutral-950/60 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-neutral-200 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-sky-400" />
                      <span>Poster / Thumbnail</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => thumbInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-neutral-200 border border-neutral-700"
                      >
                        Upload Gambar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setThumbnailSource(thumbnailSource === 'url' ? 'auto' : 'url')
                        }
                        className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-neutral-200 border border-neutral-700"
                      >
                        {thumbnailSource === 'url' ? 'Pakai Otomatis' : 'Link Gambar'}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <img
                      src={resolvedThumbnail}
                      alt="Preview Thumbnail"
                      className="w-24 h-16 rounded-xl object-cover bg-neutral-800 border border-neutral-700 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      {thumbnailSource === 'url' ? (
                        <input
                          type="url"
                          value={thumbnailUrlInput}
                          onChange={e => setThumbnailUrlInput(e.target.value)}
                          placeholder="https://contoh-gambar.com/poster.jpg"
                          className="w-full bg-neutral-900 border border-neutral-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
                        />
                      ) : (
                        <p className="text-[11px] text-neutral-400 leading-relaxed">
                          {thumbnailData && thumbnailSource === 'auto'
                            ? 'Thumbnail diambil otomatis dari cuplikan video.'
                            : thumbnailSource === 'upload'
                            ? 'Menggunakan gambar poster pilihanmu.'
                            : 'Cuplikan otomatis dibuat saat file video dimuat, atau pilih gambar sendiri.'}
                        </p>
                      )}
                    </div>
                  </div>
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleThumbUpload}
                    className="hidden"
                  />
                </div>

                {/* Monetization Settings */}
                <div className="p-4 rounded-2xl bg-neutral-950/60 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Pengaturan Akses Episode</h4>
                      <p className="text-[11px] text-neutral-400">
                        Jadikan gratis untuk penonton luas atau kunci sebagai Episode VIP berkoin.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsVip(false)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        !isVip
                          ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                      }`}
                    >
                      Gratis
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsVip(true)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        isVip
                          ? 'bg-amber-600/25 border-amber-500 text-amber-300'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                      }`}
                    >
                      VIP
                    </button>
                    {isVip && (
                      <div className="flex items-center gap-1 bg-neutral-900 border border-amber-500/40 rounded-xl px-2 py-1">
                        <input
                          type="number"
                          min={5}
                          max={500}
                          value={costCoins}
                          onChange={e => setCostCoins(Number(e.target.value) || 20)}
                          className="w-12 bg-transparent text-xs font-bold text-amber-300 focus:outline-none text-center"
                        />
                        <span className="text-[10px] text-neutral-400">koin</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Error Message */}
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Upload Progress */}
                {isSubmitting && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-neutral-300">
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                        {uploadStatusLabel}
                      </span>
                      <span className="font-bold text-purple-300">{progress}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full bg-linear-to-r from-purple-500 to-rose-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Modal Footer (only when form visible) */}
          {!publishedResult && (
            <div className="px-5 sm:px-6 py-4 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-neutral-400 hidden sm:inline">
                {uploadMode === 'new_drama'
                  ? 'Bonus publikasi Rp 25.000 otomatis masuk ke saldo kontributor.'
                  : `Menambahkan Episode ${nextEpisodeNumber} ke "${targetDrama?.title || 'Drama'}".`}
              </span>
              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold border border-neutral-700 disabled:opacity-40"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  form="video-upload-form"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-linear-to-r from-purple-600 to-rose-600 hover:from-purple-500 hover:to-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-purple-600/25 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengupload...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>
                        {uploadMode === 'new_drama'
                          ? 'Publikasikan Drama'
                          : 'Upload Episode'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
