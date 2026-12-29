import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Clapperboard,
  X,
  Play,
  RotateCcw,
  BookOpen,
  Copy,
  Check,
  Flame,
  Volume2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ScriptStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DramaTemplate {
  trope: string;
  protagonist: string;
  antagonist: string;
  setting: string;
  plotHook: string;
  cliffhanger: string;
}

const TEMPLATES: DramaTemplate[] = [
  {
    trope: 'CEO Konglomerat Menyamar Jadi OB',
    protagonist: 'Arga (Pewaris Rahasia Grup Halim)',
    antagonist: 'Kevin (Manajer Sombong)',
    setting: 'Lobi Gedung Pencakar Langit Jakarta',
    plotHook: 'Arga membersihkan tumpahan kopi di sepatu Kevin, lalu tiba-tiba Direktur Utama membungkuk 90 derajat di hadapan Arga.',
    cliffhanger: 'Arga mengeluarkan Black Card tanpa batas limit dan bertanya: "Berapa harga seluruh gedung ini?"'
  },
  {
    trope: 'Reinkarnasi Ratu Bisnis yang Dikhianati',
    protagonist: 'Lin Yue (Putri Sulung Keluarga Ning)',
    antagonist: 'Adik Tiri & Tunangan Munafik',
    setting: 'Pesta Ulang Tahun Konglomerat Farmasi',
    plotHook: 'Terbangun tepat 10 menit sebelum surat wasiat palsu dibacakan. Lin Yue tersenyum dan membuka brankas rahasia.',
    cliffhanger: 'Lin Yue menampar adik tirinya dengan bukti rekaman CCTV: "Kau pikir aku mati semudah itu?"'
  },
  {
    trope: 'Pernikahan Kontrak dengan Tuan Muda Dingin',
    protagonist: 'Eun-seo (Pianis Muda)',
    antagonist: 'Ibu Tiri Ambisius',
    setting: 'Penthouse Mewah Menghadap Sungai Han',
    plotHook: 'Kontrak 100 hari demi melunasi hutang rumah sakit, tetapi klausul rahasia nomor 7 baru dibaca malam ini.',
    cliffhanger: 'Tae-mu menarik tangan Eun-seo di bawah hujan salju: "Mulai malam ini, kontrak kita tidak berlaku... kamu milikku selamanya."'
  }
];

export const ScriptStudioModal: React.FC<ScriptStudioModalProps> = ({
  isOpen,
  onClose
}) => {
  const [selectedTrope, setSelectedTrope] = useState(TEMPLATES[0].trope);
  const [protagonist, setProtagonist] = useState(TEMPLATES[0].protagonist);
  const [antagonist, setAntagonist] = useState(TEMPLATES[0].antagonist);
  const [setting, setSetting] = useState(TEMPLATES[0].setting);
  const [generatedScript, setGeneratedScript] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleApplyTemplate = (t: DramaTemplate) => {
    setSelectedTrope(t.trope);
    setProtagonist(t.protagonist);
    setAntagonist(t.antagonist);
    setSetting(t.setting);
  };

  const handleGenerateScript = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const scriptContent = `🎬 [JUDUL EPISODE]: Titisan Sang Penguasa: Hari Pembalasan
📍 [LOKASI]: ${setting}
👥 [KARAKTER]:
- ${protagonist} (Pemeran Utama)
- ${antagonist} (Antagonis)
- Kerumunan Tamu Elit & Wartawan

========================================
[ADEGAN 1 - KETEGANGAN MEMUNCAK]
(Kamera zoom-in tajam ke wajah ${antagonist} yang menyeringai sinis)
SFX: [MUSIK BIOLA DINGIN & TEGANG]

${antagonist.toUpperCase()}:
(Melempar berkas ke lantai, mencemooh)
"Kau pikir hanya karena kau datang dengan setelan sewaan ini, kau setara dengan kami? Sampah tetaplah sampah!"

${protagonist.toUpperCase()}:
(Menunduk sejenak, lalu mengangkat dagunya dengan senyuman dingin berwibawa)
"Sepatu yang kau injak ini bernilai lebih dari seluruh perusahaanmu, Kevin."

SFX: [DENTUMAN DRUM TEGANG - HEARTBEAT]
(Pintu aula ganda terbuka lebar secara serempak. Tiga puluh pengawal bersetelan jas hitam masuk berbaris.)

ASISTEN PRIBADI:
(Berlari tergesa-gesa, lalu bersujud dengan hormat di depan ${protagonist})
"Lapor Tuan Besar! Seluruh saham Grup telah dialihkan ke rekening Anda. Kapan kita umumkan kebangkrutan keluarga mereka?"

(Kerumunan tamu VIP terkesiap kaget, cangkir sampanye jatuh berkeping-keping di lantai marmer!)

========================================
⚡ [CLIFFHANGER PILIHAN PENONTON]:
Apa yang harus ${protagonist} lakukan selanjutnya?
[A] Cabut seluruh investasi sekarang dan biarkan mereka berlutut memohon di jalanan!
[B] Beri waktu 24 jam untuk melunasi hutang 500 Milyar dengan bunga 100%!`;

      setGeneratedScript(scriptContent);
      setIsGenerating(false);
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#e11d48', '#fbbf24', '#38bdf8']
      });
    }, 700);
  };

  const handleCopyScript = () => {
    if (!generatedScript) return;
    navigator.clipboard?.writeText(generatedScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="max-w-3xl w-full bg-neutral-900 border border-neutral-700 rounded-3xl p-6 sm:p-8 text-white shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                <Clapperboard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>Studio Penulis Drama & Naskah Pendek</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                    Kreator Mode
                  </span>
                </h3>
                <p className="text-xs text-neutral-400">
                  Rancang plot drama balas dendam viral, skenario cliffhanger, dan dialog menegangkan.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-neutral-800 text-neutral-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto py-4 space-y-5">
            {/* Template selector pills */}
            <div>
              <label className="text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-rose-500" /> Pilih Tema Drama Populer (Trope):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {TEMPLATES.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyTemplate(t)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selectedTrope === t.trope
                        ? 'bg-rose-950/40 border-rose-500 text-white shadow-md'
                        : 'bg-neutral-800/40 border-neutral-700/60 text-neutral-300 hover:bg-neutral-800'
                    }`}
                  >
                    <span className="text-[10px] font-bold text-rose-400 block mb-0.5">
                      Tema {idx + 1}
                    </span>
                    <span className="text-xs font-semibold line-clamp-1">{t.trope}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Input fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-neutral-300 font-medium block mb-1">
                  Pemeran Utama (Protagonis):
                </label>
                <input
                  type="text"
                  value={protagonist}
                  onChange={e => setProtagonist(e.target.value)}
                  placeholder="Misal: Arga (Pewaris Rahasia)"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-xs text-neutral-300 font-medium block mb-1">
                  Karakter Antagonis:
                </label>
                <input
                  type="text"
                  value={antagonist}
                  onChange={e => setAntagonist(e.target.value)}
                  placeholder="Misal: Kevin (Manajer Sombong)"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs text-neutral-300 font-medium block mb-1">
                  Setting Lokasi Adegan:
                </label>
                <input
                  type="text"
                  value={setting}
                  onChange={e => setSetting(e.target.value)}
                  placeholder="Misal: Lobi Gedung Megah / Pesta Ulang Tahun Mertua"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            </div>

            {/* Action button */}
            <button
              onClick={handleGenerateScript}
              disabled={isGenerating}
              className="w-full py-3 rounded-2xl bg-linear-to-r from-rose-600 via-rose-500 to-amber-500 hover:opacity-90 font-bold text-sm text-white shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isGenerating ? 'Menyusun Adegan Epik...' : 'Buat Skenario Drama Sekarang'}</span>
            </button>

            {/* Result Skenario Preview */}
            {generatedScript && (
              <div className="bg-neutral-950 border border-rose-500/40 rounded-2xl p-4 relative">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800">
                  <span className="text-xs font-mono text-rose-400 flex items-center gap-1.5 font-bold">
                    <BookOpen className="w-3.5 h-3.5" /> Naskah Skenario Episode Siap Syuting
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyScript}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-300 hover:text-white flex items-center gap-1 transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Salin Naskah
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <pre className="text-xs font-mono text-neutral-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                  {generatedScript}
                </pre>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-neutral-800 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-300"
            >
              Tutup Studio
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
