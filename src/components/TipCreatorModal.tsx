import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, X, Send, Sparkles, CheckCircle2, Wallet } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { Drama } from '../types/drama';

interface TipCreatorModalProps {
  drama: Drama;
  isOpen: boolean;
  onClose: () => void;
}

export const TipCreatorModal: React.FC<TipCreatorModalProps> = ({
  drama,
  isOpen,
  onClose
}) => {
  const { viewerBalanceRp, sendTipToCreator } = useFinance();
  const [selectedAmount, setSelectedAmount] = useState(10000);
  const [customMsg, setCustomMsg] = useState('Semangat terus nulis naskahnya min! Episode selanjutnya bikin penasaran banget');
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSendTip = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (viewerBalanceRp < selectedAmount) {
      setErrorMsg(
        `Saldo hadiah penonton kamu (Rp ${viewerBalanceRp.toLocaleString('id-ID')}) kurang untuk tip ini. Tonton episode dulu atau klaim misi harian!`
      );
      return;
    }

    const ok = sendTipToCreator(drama.id, drama.title, selectedAmount);
    if (ok) {
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 2500);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="max-w-md w-full bg-neutral-900 border border-neutral-700 rounded-3xl p-6 text-white shadow-2xl relative"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>

          {!success ? (
            <div>
              <div className="text-center mb-5">
                <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-500 border border-rose-500/30 flex items-center justify-center mx-auto mb-3">
                  <Heart className="w-7 h-7 fill-rose-500 animate-pulse" />
                </div>
                <h3 className="text-lg font-bold text-white">
                  Kirim Saweran / Tip untuk Penulis
                </h3>
                <p className="text-xs text-rose-300 font-medium mt-0.5">
                  &quot;{drama.title}&quot;
                </p>
                <p className="text-xs text-neutral-400 mt-1">
                  100% tip disalurkan langsung ke saldo e-wallet/bank penulis drama ini!
                </p>
              </div>

              <div className="bg-neutral-800/70 p-3 rounded-2xl border border-neutral-700 mb-4 flex items-center justify-between text-xs">
                <span className="text-neutral-400">Saldo Penonton Kamu:</span>
                <span className="font-bold text-emerald-400 flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" /> Rp {viewerBalanceRp.toLocaleString('id-ID')}
                </span>
              </div>

              <form onSubmit={handleSendTip} className="space-y-4">
                <div>
                  <label className="text-xs text-neutral-300 font-semibold block mb-2">
                    Pilih Nominal Tip (Rupiah):
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[5000, 10000, 25000, 50000, 100000, 200000].map(amt => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setSelectedAmount(amt);
                          setErrorMsg('');
                        }}
                        className={`py-2 rounded-xl border text-xs font-bold transition-all ${
                          selectedAmount === amt
                            ? 'bg-rose-600 text-white border-rose-500 shadow-md'
                            : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                        }`}
                      >
                        Rp {amt.toLocaleString('id-ID')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-neutral-300 font-semibold block mb-1">
                    Pesan Semangat untuk Penulis:
                  </label>
                  <textarea
                    rows={2}
                    value={customMsg}
                    onChange={e => setCustomMsg(e.target.value)}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-xl p-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                    placeholder="Tulis pesan..."
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-400 bg-rose-950/40 p-2.5 rounded-xl border border-rose-500/40">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-linear-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 transition-transform hover:scale-102"
                >
                  <Heart className="w-4 h-4 fill-white" />
                  <span>Kirim Tip Rp {selectedAmount.toLocaleString('id-ID')}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="text-center py-6 space-y-3">
              <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-white">Terima Kasih Banyak!</h4>
              <p className="text-xs text-neutral-300">
                Tip sebesar <strong className="text-emerald-400">Rp {selectedAmount.toLocaleString('id-ID')}</strong> telah diteruskan ke penulis & kreator drama!
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
