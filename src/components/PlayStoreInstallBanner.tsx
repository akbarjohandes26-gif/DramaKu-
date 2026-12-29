import React, { useState } from 'react';
import { Smartphone, Download, X, Gift, Sparkles, ShieldCheck } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PlayStoreInstallBannerProps {
  onOpenPlayStoreModal: () => void;
}

export const PlayStoreInstallBanner: React.FC<PlayStoreInstallBannerProps> = ({
  onOpenPlayStoreModal
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  if (dismissed || isInstalled) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSModal(true);
    } else {
      onOpenPlayStoreModal();
    }
  };

  return (
    <>
      <div className="bg-linear-to-r from-emerald-950 via-neutral-900 to-neutral-950 border-b border-emerald-500/30 text-white px-4 py-2 text-xs relative z-30">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <span className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
              <Smartphone className="w-4 h-4" />
            </span>
            <p className="text-neutral-200">
              <strong className="text-white">Aplikasi Resmi di Google Play Store & Web:</strong>{' '}
              <span className="text-emerald-400 font-semibold">
                Dapatkan Bonus Saldo Rp 20.000 + 100 Koin Pertama
              </span>{' '}
              saat pasang di perangkatmu!
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleInstallClick}
              className="px-3.5 py-1.5 rounded-xl bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 flex items-center gap-1.5 transition-all hover:scale-102"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Pasang Aplikasi / Play Store</span>
            </button>

            <button
              onClick={() => setDismissed(true)}
              className="p-1 text-neutral-400 hover:text-white transition-colors"
              title="Tutup banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* iOS instructions modal if user is on iPhone/iPad */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="max-w-sm w-full bg-neutral-900 border border-neutral-700 rounded-3xl p-6 text-white text-center">
            <Smartphone className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
            <h4 className="text-base font-bold mb-2">Pasang di iPhone / iPad</h4>
            <p className="text-xs text-neutral-300 leading-relaxed text-left bg-neutral-800 p-3 rounded-xl mb-4">
              1. Buka halaman ini di browser <strong>Safari</strong>.<br />
              2. Ketuk ikon <strong>Bagikan (Share)</strong> di bagian bawah layar.<br />
              3. Gulir ke bawah lalu pilih <strong>&quot;Tambahkan ke Layar Utama&quot; (Add to Home Screen)</strong>.
            </p>
            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 rounded-xl text-xs font-bold"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
