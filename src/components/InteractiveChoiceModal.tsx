import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GitFork, Sparkles, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { StoryChoice } from '../types/drama';

interface InteractiveChoiceModalProps {
  choice: StoryChoice;
  onSelectOption: (optionIndex: number) => void;
  onDismiss: () => void;
}

export const InteractiveChoiceModal: React.FC<InteractiveChoiceModalProps> = ({
  choice,
  onSelectOption,
  onDismiss
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);

  const handlePick = (idx: number) => {
    setSelectedIdx(idx);
    setShowResult(true);
    confetti({
      particleCount: 60,
      spread: 60,
      origin: { y: 0.5 },
      colors: ['#e11d48', '#fb7185', '#fbbf24']
    });
  };

  const handleProceed = () => {
    if (selectedIdx !== null) {
      onSelectOption(selectedIdx);
    } else {
      onDismiss();
    }
  };

  return (
    <AnimatePresence>
      <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="max-w-xl w-full bg-linear-to-b from-neutral-900 to-neutral-950 border border-rose-500/30 rounded-2xl p-6 sm:p-8 shadow-2xl text-white relative overflow-hidden"
        >
          {/* Glowing accent border top */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-rose-500 via-amber-400 to-purple-600" />

          {!showResult ? (
            <>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                  <GitFork className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 uppercase tracking-wider">
                      Plot Twist Interaktif
                    </span>
                    <span className="text-xs text-neutral-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-400" /> Tentukan Takdir Cerita
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-neutral-100 mt-1">
                    Titik Balik Dramatis!
                  </h3>
                </div>
              </div>

              <div className="bg-neutral-800/60 border border-neutral-700/60 rounded-xl p-4 mb-6">
                <p className="text-neutral-200 text-sm sm:text-base leading-relaxed font-medium">
                  {choice.prompt}
                </p>
              </div>

              <div className="space-y-3">
                {choice.options.map((opt, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => handlePick(idx)}
                    className="w-full text-left p-4 rounded-xl border border-neutral-700 hover:border-rose-500/80 bg-neutral-800/40 hover:bg-neutral-800/90 transition-all group flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center justify-center group-hover:bg-rose-500 group-hover:text-white transition-colors">
                          {idx === 0 ? 'A' : 'B'}
                        </span>
                        <h4 className="font-semibold text-neutral-100 group-hover:text-rose-400 transition-colors">
                          {opt.label}
                        </h4>
                      </div>
                      <p className="text-xs text-neutral-400 pl-8 leading-relaxed">
                        {opt.description}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-neutral-500 group-hover:text-rose-400 group-hover:translate-x-1 transition-all shrink-0 mt-2" />
                  </motion.button>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={onDismiss}
                  className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors px-3 py-1.5"
                >
                  Lewati pilihan & lanjutkan default
                </button>
              </div>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-2"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                Pilihan Kamu Telah Dicatat!
              </h3>
              <p className="text-rose-400 text-sm font-semibold mb-4">
                &quot;{choice.options[selectedIdx!].label}&quot;
              </p>
              <div className="bg-neutral-800/80 border border-neutral-700 rounded-xl p-4 mb-6 text-left">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 mb-1">
                  <AlertCircle className="w-4 h-4" /> Alur Cerita Baru Terbuka:
                </div>
                <p className="text-neutral-200 text-sm leading-relaxed">
                  {choice.options[selectedIdx!].outcomeSummary}
                </p>
              </div>
              <button
                onClick={handleProceed}
                className="w-full py-3 px-6 rounded-xl bg-linear-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 font-semibold text-white shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-2"
              >
                <span>Tonton Kelanjutan Adegan Ini</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
