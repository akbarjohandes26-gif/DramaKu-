import React, { useState, useRef } from 'react';
import {
  Landmark,
  Plus,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  AlertCircle,
  Globe,
  Smartphone,
  Flame,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { useAuth } from '../../context/AuthContext';
import { OperatingCashCategory, OperatingCashType } from '../../types/finance';

const CATEGORY_LABELS: Record<OperatingCashCategory, string> = {
  modal_awal: 'Modal Awal',
  topup_modal: 'Tambah Modal',
  domain_hosting: 'Domain / Hosting',
  server_storage: 'Server / Storage',
  promosi: 'Promosi & Konten',
  operasional: 'Operasional',
  lainnya: 'Lainnya'
};

const CAPITAL_CATEGORIES: OperatingCashCategory[] = ['modal_awal', 'topup_modal', 'lainnya'];
const EXPENSE_CATEGORIES: OperatingCashCategory[] = [
  'domain_hosting',
  'server_storage',
  'promosi',
  'operasional',
  'lainnya'
];

type ServicePreset = {
  id: string;
  label: string;
  title: string;
  category: OperatingCashCategory;
  estimateText: string;
  suggestedAmount: number;
  methods: string;
  noteHint: string;
  portalUrl: string;
  portalLabel: string;
  icon: 'domain' | 'playstore' | 'firebase';
};

const SERVICE_PRESETS: ServicePreset[] = [
  {
    id: 'domain',
    label: 'Domain Murah (.my.id / .biz.id)',
    title: 'Beli domain .my.id / .biz.id',
    category: 'domain_hosting',
    estimateText: '± Rp 15.000 – Rp 35.000 / tahun',
    suggestedAmount: 25000,
    methods: 'SeaBank VA / QRIS, DANA, GoPay, OVO, ShopeePay',
    noteHint: 'Nama domain & nomor invoice registrar',
    portalUrl: 'https://pandi.id/registrar/',
    portalLabel: 'Daftar Registrar Resmi (.id)',
    icon: 'domain'
  },
  {
    id: 'playstore',
    label: 'Google Play Console',
    title: 'Daftar Akun Google Play Console',
    category: 'operasional',
    estimateText: 'US$25 sekali bayar (± Rp 400.000 – Rp 450.000)',
    suggestedAmount: 420000,
    methods: 'Kartu Debit/Kredit Visa/Mastercard (mis. kartu debit SeaBank / Jago)',
    noteHint: 'ID transaksi Google Payments',
    portalUrl: 'https://play.google.com/console/signup',
    portalLabel: 'Buka Google Play Console',
    icon: 'playstore'
  },
  {
    id: 'firebase',
    label: 'Firebase Blaze (Storage / CDN)',
    title: 'Tagihan Firebase Blaze Storage & Bandwidth',
    category: 'server_storage',
    estimateText: 'Bayar sesuai pemakaian (gratis di kuota awal)',
    suggestedAmount: 50000,
    methods: 'Kartu Debit/Kredit Visa/Mastercard di Google Cloud Billing',
    noteHint: 'Periode tagihan bulan berjalan',
    portalUrl: 'https://console.firebase.google.com/',
    portalLabel: 'Buka Firebase Console',
    icon: 'firebase'
  }
];

export const OperatingCashPanel: React.FC = () => {
  const {
    operatingCashEntries,
    addOperatingCashEntry,
    deleteOperatingCashEntry,
    ownerStats,
    withdrawals,
    paymentConfig
  } = useFinance();
  const { isAdmin } = useAuth();

  const paymentMethods = [
    `${paymentConfig.settlementBank} (${paymentConfig.settlementAccountNumber})`,
    'QRIS',
    'DANA',
    'GoPay',
    'OVO',
    'ShopeePay',
    'LinkAja',
    'Kartu Debit/Kredit'
  ];

  const formRef = useRef<HTMLFormElement>(null);
  const [entryType, setEntryType] = useState<OperatingCashType>('capital_in');
  const [category, setCategory] = useState<OperatingCashCategory>('modal_awal');
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dateIso, setDateIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentSource, setPaymentSource] = useState(paymentMethods[0]);
  const [note, setNote] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);

  if (!isAdmin) return null;

  const totalCapitalInRp = operatingCashEntries
    .filter(e => e.type === 'capital_in')
    .reduce((sum, e) => sum + e.amountRp, 0);

  const totalExpenseRp = operatingCashEntries
    .filter(e => e.type === 'expense')
    .reduce((sum, e) => sum + e.amountRp, 0);

  const totalApprovedPayoutsRp = withdrawals
    .filter(w => w.status === 'Berhasil Ditransfer')
    .reduce((sum, w) => sum + w.amountRp, 0);

  const realCashEstimateRp =
    totalCapitalInRp + ownerStats.iapRevenueRp - totalExpenseRp - totalApprovedPayoutsRp;

  const handleTypeSwitch = (next: OperatingCashType) => {
    setEntryType(next);
    setCategory(next === 'capital_in' ? 'topup_modal' : 'domain_hosting');
    setActivePresetId(null);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard?.writeText(paymentConfig.settlementAccountNumber);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleUsePreset = (preset: ServicePreset) => {
    setActivePresetId(preset.id);
    setEntryType('expense');
    setCategory(preset.category);
    setTitle(preset.title);
    setAmountStr(String(preset.suggestedAmount));
    setPaymentSource(
      preset.id === 'domain'
        ? `${paymentConfig.settlementBank} (${paymentConfig.settlementAccountNumber})`
        : 'Kartu Debit/Kredit'
    );
    setNote(preset.noteHint);
    setErrorMsg('');
    setSuccessMsg('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleQuickSeed50k = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsSaving(true);
    try {
      await addOperatingCashEntry({
        type: 'capital_in',
        category: 'modal_awal',
        title: `Modal Awal ${paymentConfig.settlementBank}`,
        amountRp: 50000,
        dateIso: new Date().toISOString().slice(0, 10),
        note: `Sumber: ${paymentConfig.settlementBank} (${paymentConfig.settlementAccountNumber})`
      });
      setSuccessMsg('Modal awal Rp 50.000 berhasil dicatat.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan modal awal.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const parsedAmount = parseInt(amountStr, 10);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 100) {
      setErrorMsg('Masukkan nominal minimal Rp 100.');
      return;
    }

    const combinedNote = [`Via: ${paymentSource}`, note.trim()].filter(Boolean).join(' • ');

    setIsSaving(true);
    try {
      await addOperatingCashEntry({
        type: entryType,
        category,
        title,
        amountRp: parsedAmount,
        dateIso,
        note: combinedNote
      });
      setSuccessMsg(
        entryType === 'capital_in'
          ? `Modal masuk Rp ${parsedAmount.toLocaleString('id-ID')} berhasil dicatat.`
          : `Pembayaran "${title.trim()}" sebesar Rp ${parsedAmount.toLocaleString('id-ID')} via ${paymentSource} berhasil dicatat.`
      );
      setTitle('');
      setAmountStr('');
      setNote('');
      setActivePresetId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mencatat transaksi kas.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (entryId: string) => {
    setBusyDeleteId(entryId);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await deleteOperatingCashEntry(entryId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus catatan kas.');
    } finally {
      setBusyDeleteId(null);
    }
  };

  const renderPresetIcon = (icon: ServicePreset['icon']) => {
    if (icon === 'domain') return <Globe className="w-4 h-4 text-sky-400" />;
    if (icon === 'playstore') return <Smartphone className="w-4 h-4 text-emerald-400" />;
    return <Flame className="w-4 h-4 text-amber-400" />;
  };

  const categoryOptions = entryType === 'capital_in' ? CAPITAL_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Landmark className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Kas Modal Operasional & Pembayaran Layanan
            </h3>
            <p className="text-[11px] text-neutral-400">
              Bayar langsung dari aplikasi {paymentConfig.settlementBank} / e-wallet ke penyedia layanan, lalu catat di sini agar saldo kas riil selalu akurat.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopyAccount()}
          className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-bold text-neutral-200 flex items-center gap-2 self-start sm:self-auto"
        >
          <span className="text-neutral-400 font-normal">{paymentConfig.settlementBank}:</span>
          <span className="font-mono text-emerald-300">{paymentConfig.settlementAccountNumber}</span>
          {copiedAccount ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-neutral-400" />
          )}
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1">
          <span className="text-[11px] text-neutral-400 block">Total Modal Masuk</span>
          <span className="text-lg font-black text-emerald-400 block">
            Rp {totalCapitalInRp.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1">
          <span className="text-[11px] text-neutral-400 block">Omzet Order Lunas</span>
          <span className="text-lg font-black text-sky-400 block">
            Rp {ownerStats.iapRevenueRp.toLocaleString('id-ID')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1">
          <span className="text-[11px] text-neutral-400 block">Biaya & Pencairan Keluar</span>
          <span className="text-lg font-black text-rose-400 block">
            Rp {(totalExpenseRp + totalApprovedPayoutsRp).toLocaleString('id-ID')}
          </span>
        </div>

        <div
          className={`p-4 rounded-2xl border space-y-1 ${
            realCashEstimateRp >= 0
              ? 'bg-emerald-950/35 border-emerald-500/40'
              : 'bg-rose-950/35 border-rose-500/40'
          }`}
        >
          <span className="text-[11px] text-neutral-300 flex items-center gap-1">
            <Wallet className="w-3 h-3" /> Estimasi Kas Riil
          </span>
          <span
            className={`text-lg font-black block ${
              realCashEstimateRp >= 0 ? 'text-white' : 'text-rose-300'
            }`}
          >
            Rp {realCashEstimateRp.toLocaleString('id-ID')}
          </span>
        </div>
      </div>

      {/* Direct Payment Guides to Service Providers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {SERVICE_PRESETS.map(preset => {
          const isSelected = activePresetId === preset.id;
          const isPaid = operatingCashEntries.some(
            e =>
              e.type === 'expense' &&
              e.category === preset.category &&
              e.title.toLowerCase().includes(preset.id === 'domain' ? 'domain' : preset.id === 'playstore' ? 'play' : 'firebase')
          );

          return (
            <div
              key={preset.id}
              className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-all ${
                isSelected
                  ? 'bg-emerald-950/30 border-emerald-500/50'
                  : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center shrink-0">
                      {renderPresetIcon(preset.icon)}
                    </div>
                    <h4 className="text-xs font-bold text-white leading-snug">{preset.label}</h4>
                  </div>
                  {isPaid && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Tercatat
                    </span>
                  )}
                </div>

                <p className="text-[11px] font-bold text-amber-300">{preset.estimateText}</p>
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  Bayar via: {preset.methods}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleUsePreset(preset)}
                  className="flex-1 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-emerald-600 text-white text-[11px] font-bold transition-colors text-center"
                >
                  Catat Pembayaran
                </button>
                <a
                  href={preset.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1"
                  title={preset.portalLabel}
                >
                  <span>Situs</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Input Form */}
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-3"
        >
          <div className="grid grid-cols-2 gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => handleTypeSwitch('capital_in')}
              className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
                entryType === 'capital_in'
                  ? 'bg-emerald-600 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Modal Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
                entryType === 'expense'
                  ? 'bg-rose-600 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Bayar Layanan</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={e => setCategory(e.target.value as OperatingCashCategory)}
              className="bg-neutral-950 border border-neutral-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              {categoryOptions.map(cat => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateIso}
              onChange={e => setDateIso(e.target.value)}
              className="bg-neutral-950 border border-neutral-800 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <select
            value={paymentSource}
            onChange={e => setPaymentSource(e.target.value)}
            aria-label="Sumber pembayaran SeaBank atau e-wallet"
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            {paymentMethods.map(method => (
              <option key={method} value={method}>
                Sumber: {method}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder={
              entryType === 'capital_in'
                ? 'Contoh: Modal Awal SeaBank'
                : 'Contoh: Beli domain dramaku.my.id'
            }
            required
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
          />

          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-neutral-500 font-bold">
              Rp
            </span>
            <input
              type="number"
              min={100}
              value={amountStr}
              onChange={e => setAmountStr(e.target.value)}
              placeholder="50000"
              required
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="No. invoice / bukti transfer (opsional)"
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
          />

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-[11px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSaving || !title.trim() || !amountStr}
            className={`w-full py-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-40 transition-all ${
              entryType === 'capital_in'
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>
              {isSaving
                ? 'Menyimpan...'
                : entryType === 'capital_in'
                ? 'Catat Modal Masuk'
                : 'Simpan Catatan Pembayaran'}
            </span>
          </button>
        </form>

        {/* Entries Ledger */}
        <div className="lg:col-span-2 bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-2.5 max-h-96 overflow-y-auto">
          {operatingCashEntries.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-xs text-neutral-400 max-w-md mx-auto">
                Belum ada catatan modal atau pembayaran layanan. Mulai dengan mencatat modal awal Anda di rekening {paymentConfig.settlementBank}, lalu pilih layanan di atas setiap kali Anda membayar domain, Play Console, atau Firebase.
              </p>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleQuickSeed50k}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat Modal Awal Rp 50.000</span>
              </button>
            </div>
          ) : (
            operatingCashEntries.map(item => {
              const isCapital = item.type === 'capital_in';
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800/80 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          isCapital
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="font-bold text-white truncate">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                      <span className="font-mono">{item.dateIso}</span>
                      {item.note && <span className="truncate">• {item.note}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`font-black text-sm ${
                        isCapital ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isCapital ? '+' : '-'}Rp {item.amountRp.toLocaleString('id-ID')}
                    </span>
                    <button
                      type="button"
                      disabled={busyDeleteId === item.id}
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-950/60 disabled:opacity-40 transition-colors"
                      title="Hapus catatan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
