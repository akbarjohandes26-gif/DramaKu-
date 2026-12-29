import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wallet,
  Building2,
  CheckCircle2,
  ArrowRight,
  X,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  Gift,
  Crown,
  BarChart3,
  Clock
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { UserRole, EWalletProvider, BankProvider, WithdrawalTransaction } from '../types/finance';

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: UserRole;
}

const EWALLET_OPTIONS: { id: EWalletProvider; name: string; color: string }[] = [
  { id: 'DANA', name: 'DANA', color: '#108ee9' },
  { id: 'GoPay', name: 'GoPay', color: '#00aa13' },
  { id: 'OVO', name: 'OVO', color: '#4c2a86' },
  { id: 'ShopeePay', name: 'ShopeePay', color: '#ee4d2d' },
  { id: 'LinkAja', name: 'LinkAja', color: '#e31b23' }
];

const BANK_OPTIONS: { id: BankProvider; name: string; code: string }[] = [
  { id: 'BCA', name: 'Bank Central Asia (BCA)', code: '014' },
  { id: 'Mandiri', name: 'Bank Mandiri', code: '008' },
  { id: 'BRI', name: 'Bank Rakyat Indonesia (BRI)', code: '002' },
  { id: 'BNI', name: 'Bank Negara Indonesia (BNI)', code: '009' },
  { id: 'Bank Jago', name: 'Bank Jago Digital', code: '542' },
  { id: 'SeaBank', name: 'SeaBank Indonesia', code: '535' }
];

export const WithdrawModal: React.FC<WithdrawModalProps> = ({
  isOpen,
  onClose,
  role
}) => {
  const {
    viewerBalanceRp,
    creatorBalanceRp,
    ownerBalanceRp,
    paymentConfig,
    submitWithdrawal
  } = useFinance();

  const payoutStorageKey = `dramaku_payout_profile_${role}`;

  const [methodType, setMethodType] = useState<'ewallet' | 'bank'>(
    role === 'owner' ? 'bank' : 'ewallet'
  );
  const [selectedEWallet, setSelectedEWallet] = useState<EWalletProvider>('DANA');
  const [selectedBank, setSelectedBank] = useState<BankProvider>(
    role === 'owner' ? paymentConfig.settlementBank : 'SeaBank'
  );
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successReceipt, setSuccessReceipt] = useState<WithdrawalTransaction | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (role === 'owner') {
      setMethodType('bank');
      setSelectedBank(paymentConfig.settlementBank);
      setAccountNumber(paymentConfig.settlementAccountNumber);
      setAccountName(paymentConfig.settlementAccountName);
    } else {
      try {
        const saved = localStorage.getItem(payoutStorageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as {
            methodType?: 'ewallet' | 'bank';
            selectedEWallet?: EWalletProvider;
            selectedBank?: BankProvider;
            accountNumber?: string;
            accountName?: string;
          };
          setMethodType(parsed.methodType || 'ewallet');
          if (parsed.selectedEWallet) setSelectedEWallet(parsed.selectedEWallet);
          if (parsed.selectedBank) setSelectedBank(parsed.selectedBank);
          setAccountNumber(parsed.accountNumber || '');
          setAccountName(parsed.accountName || '');
        } else {
          setMethodType('ewallet');
          setSelectedEWallet('DANA');
          setSelectedBank('SeaBank');
          setAccountNumber('');
          setAccountName('');
        }
      } catch {
        setMethodType('ewallet');
        setAccountNumber('');
        setAccountName('');
      }
    }
    setAmountStr('');
    setErrorMsg('');
    setSuccessReceipt(null);
  }, [role, isOpen, payoutStorageKey, paymentConfig]);

  if (!isOpen) return null;

  const currentAvailableBalance =
    role === 'viewer'
      ? viewerBalanceRp
      : role === 'creator'
      ? creatorBalanceRp
      : ownerBalanceRp;

  const minWithdraw = role === 'viewer' ? 10000 : role === 'creator' ? 50000 : 100000;

  const roleConfig = {
    viewer: {
      title: 'Tarik Hadiah Penonton',
      subtitle: 'Saldo hasil misi nonton drama & check-in harian',
      badge: 'Dompet Penonton',
      accentText: 'text-emerald-400',
      accentBg: 'bg-emerald-500/20 border-emerald-500/30',
      icon: <Gift className="w-6 h-6" />
    },
    creator: {
      title: 'Tarik Royalti Kontributor',
      subtitle: 'Bagi hasil 70% naskah drama & saweran penonton',
      badge: 'Dompet Kontributor & Penulis',
      accentText: 'text-purple-400',
      accentBg: 'bg-purple-500/20 border-purple-500/30',
      icon: <Crown className="w-6 h-6" />
    },
    owner: {
      title: 'Cairkan Laba Bersih Pemilik',
      subtitle: 'Pendapatan bersih platform dari Play Store IAP & iklan',
      badge: 'Rekening Pemilik Platform',
      accentText: 'text-amber-400',
      accentBg: 'bg-amber-500/20 border-amber-500/30',
      icon: <BarChart3 className="w-6 h-6" />
    }
  }[role];

  const quickAmounts =
    role === 'owner'
      ? [500000, 1000000, 5000000, 10000000]
      : role === 'creator'
      ? [50000, 150000, 500000, 1000000]
      : [10000, 20000, 50000, 100000];

  const handleQuickAmount = (amt: number) => {
    setAmountStr(amt.toString());
    setErrorMsg('');
  };

  const handleWithdrawAll = () => {
    setAmountStr(currentAvailableBalance.toString());
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const amt = parseInt(amountStr, 10);
    if (isNaN(amt) || amt < minWithdraw) {
      setErrorMsg(`Minimal penarikan adalah Rp ${minWithdraw.toLocaleString('id-ID')}`);
      return;
    }

    if (amt > currentAvailableBalance) {
      setErrorMsg('Saldo tidak mencukupi untuk nominal penarikan ini.');
      return;
    }

    if (!accountNumber.trim() || !accountName.trim()) {
      setErrorMsg('Mohon isi nomor rekening/e-wallet dan nama pemilik dengan benar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const provider = methodType === 'ewallet' ? selectedEWallet : selectedBank;
      const receipt = await submitWithdrawal(
        role,
        amt,
        methodType,
        provider,
        accountNumber.trim(),
        accountName.trim()
      );
      if (role !== 'owner') {
        try {
          localStorage.setItem(
            payoutStorageKey,
            JSON.stringify({
              methodType,
              selectedEWallet,
              selectedBank,
              accountNumber: accountNumber.trim(),
              accountName: accountName.trim()
            })
          );
        } catch {
          // Non-fatal
        }
      }
      setSuccessReceipt(receipt);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memproses penarikan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyReceiptNo = () => {
    if (!successReceipt) return;
    navigator.clipboard?.writeText(successReceipt.receiptNumber);
    setCopiedReceipt(true);
    setTimeout(() => setCopiedReceipt(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="max-w-lg w-full bg-neutral-900 border border-neutral-700 rounded-3xl p-6 sm:p-7 text-white shadow-2xl relative my-6"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>

          {!successReceipt ? (
            <div>
              {/* Header Title */}
              <div className="flex items-center gap-3 mb-5">
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${roleConfig.accentBg} ${roleConfig.accentText}`}
                >
                  {roleConfig.icon}
                </div>
                <div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${roleConfig.accentText}`}>
                    {roleConfig.badge}
                  </span>
                  <h3 className="text-xl font-bold text-white leading-tight">
                    {roleConfig.title}
                  </h3>
                  <p className="text-xs text-neutral-400">{roleConfig.subtitle}</p>
                </div>
              </div>

              {/* Available Balance Box */}
              <div className="bg-neutral-950 p-4 rounded-2xl border border-neutral-800 flex items-center justify-between mb-4">
                <span className="text-xs text-neutral-400 font-medium">Saldo Tersedia:</span>
                <span className={`text-lg font-black ${roleConfig.accentText}`}>
                  Rp {currentAvailableBalance.toLocaleString('id-ID')}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Channel Type */}
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-2">
                    Metode Pembayaran:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMethodType('ewallet')}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all text-xs font-bold ${
                        methodType === 'ewallet'
                          ? 'bg-neutral-800 border-emerald-500 text-emerald-400 shadow-sm'
                          : 'bg-neutral-800/40 border-neutral-700 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <Wallet className="w-4 h-4" />
                      <span>E-Wallet Instan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMethodType('bank')}
                      className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all text-xs font-bold ${
                        methodType === 'bank'
                          ? 'bg-neutral-800 border-emerald-500 text-emerald-400 shadow-sm'
                          : 'bg-neutral-800/40 border-neutral-700 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>Transfer Bank</span>
                    </button>
                  </div>
                </div>

                {/* E-Wallet Selection */}
                {methodType === 'ewallet' && (
                  <div>
                    <label className="text-xs text-neutral-400 block mb-1.5 font-medium">
                      Pilih E-Wallet Tujuan:
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {EWALLET_OPTIONS.map(ew => (
                        <button
                          key={ew.id}
                          type="button"
                          onClick={() => setSelectedEWallet(ew.id)}
                          className={`p-2 rounded-xl border text-center transition-all ${
                            selectedEWallet === ew.id
                              ? 'bg-emerald-950/40 border-emerald-500 text-white'
                              : 'bg-neutral-800/50 border-neutral-700/60 text-neutral-400 hover:bg-neutral-800'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block mx-auto mb-1"
                            style={{ backgroundColor: ew.color }}
                          />
                          <p className="text-xs font-bold">{ew.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bank Selection */}
                {methodType === 'bank' && (
                  <div>
                    <label className="text-xs text-neutral-400 block mb-1.5 font-medium">
                      Pilih Bank Tujuan:
                    </label>
                    <select
                      value={selectedBank}
                      onChange={e => setSelectedBank(e.target.value as BankProvider)}
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                    >
                      {BANK_OPTIONS.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.name} (Kode {b.code})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Account Number & Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-neutral-400 block mb-1">
                      {methodType === 'ewallet' ? 'Nomor HP E-Wallet:' : 'Nomor Rekening:'}
                    </label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={e => setAccountNumber(e.target.value)}
                      placeholder={methodType === 'ewallet' ? '0812xxxx' : 'Nomor rekening'}
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs text-neutral-400 block mb-1">
                      Nama Pemilik Rekening:
                    </label>
                    <input
                      type="text"
                      value={accountName}
                      onChange={e => setAccountName(e.target.value)}
                      placeholder="Sesuai KTP / Akun"
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      required
                    />
                  </div>
                </div>

                {/* Amount */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-neutral-400">Nominal Penarikan (Rp):</span>
                    <button
                      type="button"
                      onClick={handleWithdrawAll}
                      className="text-emerald-400 hover:text-emerald-300 font-semibold"
                    >
                      Tarik Semua
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 font-bold">
                      Rp
                    </span>
                    <input
                      type="number"
                      value={amountStr}
                      onChange={e => setAmountStr(e.target.value)}
                      min={minWithdraw}
                      max={currentAvailableBalance}
                      placeholder={`Minimal ${minWithdraw.toLocaleString('id-ID')}`}
                      className="w-full bg-neutral-800 border border-neutral-700 rounded-xl pl-9 pr-3 py-2.5 text-sm font-bold text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {quickAmounts.map(amt => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handleQuickAmount(amt)}
                        className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium border border-neutral-700/60 transition-colors"
                      >
                        Rp {amt.toLocaleString('id-ID')}
                      </button>
                    ))}
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-neutral-800/40 border border-neutral-700/50 text-xs space-y-1">
                  <div className="flex justify-between text-neutral-400">
                    <span>Biaya Administrasi:</span>
                    <span className="text-emerald-400 font-bold">GRATIS (Rp 0 Promo)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Terverifikasi otomatis via sistem perbankan nasional & Google Play Ecosystem</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || currentAvailableBalance < minWithdraw}
                  className="w-full py-3 rounded-2xl bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Mengirim Permintaan...'
                      : role === 'owner'
                      ? 'Konfirmasi & Cairkan Sekarang'
                      : 'Ajukan Pencairan Dana'}
                  </span>
                </button>
              </form>
            </div>
          ) : (
            <div className="text-center py-2 space-y-4">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto border ${
                  successReceipt.status === 'Diproses'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                }`}
              >
                {successReceipt.status === 'Diproses' ? (
                  <Clock className="w-9 h-9" />
                ) : (
                  <CheckCircle2 className="w-10 h-10" />
                )}
              </div>

              <div>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                    successReceipt.status === 'Diproses'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  }`}
                >
                  {successReceipt.status === 'Diproses'
                    ? 'Menunggu Persetujuan (Diproses)'
                    : 'Transfer Berhasil'}
                </span>
                <h3 className="text-2xl font-black text-white mt-2">
                  Rp {successReceipt.amountRp.toLocaleString('id-ID')}
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  {successReceipt.status === 'Diproses'
                    ? 'Permintaan pencairan tercatat dan menunggu verifikasi Pemilik Platform sebelum ditransfer.'
                    : 'Dana telah berhasil dikirim ke rekening tujuan kamu!'}
                </p>
              </div>

              <div className="bg-neutral-800/60 border border-neutral-700/80 rounded-2xl p-4 text-xs space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-neutral-400">Penyedia:</span>
                  <span className="text-white font-bold">{successReceipt.provider}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Nomor Akun:</span>
                  <span className="text-white font-mono">{successReceipt.accountNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Nama Penerima:</span>
                  <span className="text-white font-semibold">{successReceipt.accountName}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-neutral-700">
                  <span className="text-neutral-400">No. Bukti Transaksi:</span>
                  <div className="flex items-center gap-1 font-mono text-[11px] text-amber-400">
                    <span>{successReceipt.receiptNumber}</span>
                    <button
                      onClick={copyReceiptNo}
                      className="p-1 hover:text-white"
                      title="Salin nomor bukti"
                    >
                      {copiedReceipt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setSuccessReceipt(null);
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold transition-all"
              >
                Selesai & Tutup
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
