import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CreditCard,
  Smartphone,
  Coins,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Download,
  X,
  Copy,
  Check,
  Building2,
  Wallet,
  Clock,
  AlertCircle,
  Loader2,
  ExternalLink,
  RefreshCw,
  LogIn
} from 'lucide-react';
import { useFinance, PLAYSTORE_PACKAGES } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import {
  PlayStoreCoinPackage,
  PaymentOrder,
  GatewayServerStatus
} from '../types/finance';
import {
  fetchGatewayServerStatus,
  createMidtransCheckout,
  createXenditCheckout,
  isGooglePlayBillingAvailable,
  purchaseWithGooglePlayBilling,
  isSafeGatewayRedirectUrl
} from '../utils/paymentGateway';

interface PlayStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'playstore' | 'twa';
}

type CheckoutMode = 'seabank_ewallet' | 'midtrans' | 'xendit' | 'play_billing';

export const PlayStoreModal: React.FC<PlayStoreModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'playstore'
}) => {
  const {
    paymentConfig,
    paymentOrders,
    refreshPaymentOrders,
    createPaymentOrder,
    submitPaymentProof,
    buyPlayStoreCoins
  } = useFinance();
  const { user, openAuthModal } = useAuth();

  const [activeTab, setActiveTab] = useState<'playstore' | 'twa'>(initialTab);
  const [checkoutMode, setCheckoutMode] = useState<CheckoutMode>('seabank_ewallet');
  const [selectedEWallet, setSelectedEWallet] = useState<string>('Transfer SeaBank');
  const [serverStatus, setServerStatus] = useState<GatewayServerStatus>({
    midtransConfigured: false,
    midtransClientKey: '',
    midtransEnv: 'sandbox',
    xenditConfigured: false,
    xenditWebhookConfigured: false,
    playBillingServerConfigured: false
  });
  const [playBillingReady, setPlayBillingReady] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [activeOrder, setActiveOrder] = useState<PaymentOrder | null>(null);
  const [proofInput, setProofInput] = useState('');
  const [isSubmittingProof, setIsSubmittingProof] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setFeedback(null);
    void fetchGatewayServerStatus().then(status => setServerStatus(status));
    void isGooglePlayBillingAvailable().then(ready => setPlayBillingReady(ready));
    if (user) {
      void refreshPaymentOrders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user]);

  if (!isOpen) return null;

  const userOrders = user
    ? paymentOrders.filter(o => o.userId === user.uid).slice(0, 6)
    : [];

  const copyValue = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleStartOrder = async (pkg: PlayStoreCoinPackage) => {
    setFeedback(null);
    if (!user || !user.emailVerified) {
      setFeedback({
        ok: false,
        text: 'Silakan masuk dengan akun Google terlebih dahulu agar transaksi dan koin tercatat di akun cloud Anda.'
      });
      return;
    }

    setIsProcessing(true);
    try {
      if (checkoutMode === 'seabank_ewallet') {
        const isDirectBank = selectedEWallet === 'Transfer SeaBank';
        const order = await createPaymentOrder({
          pkg,
          channel: isDirectBank ? 'seabank_transfer' : 'ewallet_direct',
          paymentMethodLabel: isDirectBank
            ? `Transfer ${paymentConfig.settlementBank}`
            : `${selectedEWallet} → ${paymentConfig.settlementBank}`,
          withUniqueCode: true
        });
        setActiveOrder(order);
        setProofInput('');
        setFeedback({
          ok: true,
          text: `Order ${order.id} dibuat! Silakan transfer tepat Rp ${order.totalPayRp.toLocaleString('id-ID')} ke ${order.settlementBank} ${order.settlementAccountNumber}.`
        });
      } else if (checkoutMode === 'midtrans') {
        const orderId = `DRM-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        const session = await createMidtransCheckout(pkg.id, orderId);
        const order = await createPaymentOrder({
          pkg,
          channel: 'midtrans',
          paymentMethodLabel: 'Midtrans (GoPay / ShopeePay / QRIS / VA)',
          externalOrderId: session.orderId,
          redirectUrl: session.redirectUrl
        });
        setActiveOrder(order);
        setFeedback({
          ok: true,
          text: 'Sesi Midtrans siap! Klik tombol "Bayar via Midtrans" di bawah untuk menyelesaikan pembayaran.'
        });
      } else if (checkoutMode === 'xendit') {
        const orderId = `XND-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        const session = await createXenditCheckout(pkg.id, orderId);
        const order = await createPaymentOrder({
          pkg,
          channel: 'xendit',
          paymentMethodLabel: 'Xendit (DANA / OVO / ShopeePay / LinkAja / QRIS)',
          externalOrderId: session.orderId,
          redirectUrl: session.redirectUrl
        });
        setActiveOrder(order);
        setFeedback({
          ok: true,
          text: 'Invoice Xendit siap! Klik tombol "Bayar via Xendit" di bawah untuk menyelesaikan pembayaran.'
        });
      } else if (checkoutMode === 'play_billing') {
        const result = await purchaseWithGooglePlayBilling(pkg.playStoreSku, pkg.id, pkg.priceRp);
        if (result.verified) {
          await buyPlayStoreCoins(pkg, 'Google Play Billing (Terverifikasi)');
          setFeedback({
            ok: true,
            text: `Pembelian Google Play Billing terverifikasi! +${result.coins || pkg.coins + pkg.bonusCoins} koin telah ditambahkan.`
          });
        }
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal memproses pembayaran. Silakan coba lagi.'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setIsSubmittingProof(true);
    setFeedback(null);
    try {
      await submitPaymentProof(activeOrder.id, proofInput, activeOrder.paymentMethodLabel);
      setActiveOrder({
        ...activeOrder,
        status: 'Menunggu Verifikasi',
        proofReference: proofInput.trim()
      });
      setProofInput('');
      setFeedback({
        ok: true,
        text: 'Bukti transfer berhasil dikirim! Pemilik akan memeriksa mutasi SeaBank dan mengirim koin ke akun Anda.'
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal mengirim bukti pembayaran.'
      });
    } finally {
      setIsSubmittingProof(false);
    }
  };

  const getOrderStatusBadge = (status: PaymentOrder['status']) => {
    if (status === 'Berhasil Dibayar') {
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
    }
    if (status === 'Menunggu Verifikasi') {
      return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
    }
    if (status === 'Ditolak' || status === 'Kedaluwarsa') {
      return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
    }
    return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          className="max-w-4xl w-full bg-neutral-900 border border-neutral-700 rounded-3xl overflow-hidden shadow-2xl text-white relative my-4 flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/80 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">
                  Top-up Koin & Pembayaran Resmi
                </h3>
                <p className="text-xs text-neutral-400">
                  E-Wallet Indonesia, {paymentConfig.settlementBank}, Midtrans, Xendit & Google Play Billing.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-neutral-800 text-neutral-400 hover:text-white"
              aria-label="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sub-tabs */}
          <div className="flex border-b border-neutral-800 bg-neutral-950/50 px-4 pt-2 gap-1 text-xs font-bold shrink-0">
            <button
              onClick={() => setActiveTab('playstore')}
              className={`py-3 px-4 rounded-t-xl transition-all border-b-2 flex items-center gap-2 ${
                activeTab === 'playstore'
                  ? 'border-rose-500 text-rose-400 bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Beli Koin VIP</span>
            </button>

            <button
              onClick={() => setActiveTab('twa')}
              className={`py-3 px-4 rounded-t-xl transition-all border-b-2 flex items-center gap-2 ${
                activeTab === 'twa'
                  ? 'border-sky-500 text-sky-400 bg-neutral-800/60'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Status Play Store & TWA</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {activeTab === 'playstore' && (
              <>
                {!user && (
                  <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-amber-200">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Masuk dengan Google terlebih dahulu agar pesanan & koin masuk ke akun Anda.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        openAuthModal();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white text-neutral-900 font-bold text-[11px] flex items-center gap-1"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Masuk Sekarang</span>
                    </button>
                  </div>
                )}

                {/* Gateway Selector */}
                <div className="space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                    Pilih Jalur Pembayaran
                  </span>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutMode('seabank_ewallet');
                        setFeedback(null);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        checkoutMode === 'seabank_ewallet'
                          ? 'bg-emerald-950/60 border-emerald-500 text-white'
                          : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Building2 className="w-4 h-4 text-emerald-400" />
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          Aktif
                        </span>
                      </div>
                      <p className="text-xs font-bold">{paymentConfig.settlementBank} & E-Wallet</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">Transfer langsung</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutMode('midtrans');
                        setFeedback(null);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        checkoutMode === 'midtrans'
                          ? 'bg-sky-950/60 border-sky-500 text-white'
                          : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Wallet className="w-4 h-4 text-sky-400" />
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            serverStatus.midtransConfigured
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {serverStatus.midtransConfigured ? 'Siap' : 'Perlu Key'}
                        </span>
                      </div>
                      <p className="text-xs font-bold">Midtrans Snap</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">GoPay, ShopeePay, QRIS</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutMode('xendit');
                        setFeedback(null);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        checkoutMode === 'xendit'
                          ? 'bg-indigo-950/60 border-indigo-500 text-white'
                          : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <CreditCard className="w-4 h-4 text-indigo-400" />
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            serverStatus.xenditConfigured
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {serverStatus.xenditConfigured ? 'Siap' : 'Perlu Key'}
                        </span>
                      </div>
                      <p className="text-xs font-bold">Xendit Invoice</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">DANA, OVO, LinkAja</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutMode('play_billing');
                        setFeedback(null);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        checkoutMode === 'play_billing'
                          ? 'bg-amber-950/60 border-amber-500 text-white'
                          : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Smartphone className="w-4 h-4 text-amber-400" />
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            playBillingReady && serverStatus.playBillingServerConfigured
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {playBillingReady ? 'TWA Aktif' : 'Play Store'}
                        </span>
                      </div>
                      <p className="text-xs font-bold">Google Play Billing</p>
                      <p className="text-[10px] text-neutral-400 mt-0.5">Aplikasi Android resmi</p>
                    </button>
                  </div>

                  {/* Direct SeaBank + E-Wallet sub-picker */}
                  {checkoutMode === 'seabank_ewallet' && (
                    <div className="p-3.5 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-neutral-300 font-semibold">
                          Rekening Penerima Resmi:
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-emerald-300">
                            {paymentConfig.settlementBank} • {paymentConfig.settlementAccountNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyValue('header-acc', paymentConfig.settlementAccountNumber)}
                            className="px-2 py-0.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px] font-bold flex items-center gap-1"
                          >
                            {copiedKey === 'header-acc' ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedKey === 'header-acc' ? 'Tersalin' : 'Salin'}</span>
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {['Transfer SeaBank', ...paymentConfig.enabledEWallets].map(method => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setSelectedEWallet(method)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                              selectedEWallet === method
                                ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {checkoutMode === 'midtrans' && !serverStatus.midtransConfigured && (
                    <div className="p-3 rounded-xl bg-sky-950/40 border border-sky-500/30 text-[11px] text-sky-200">
                      Gateway otomatis Midtrans membutuhkan <code>MIDTRANS_SERVER_KEY</code> di Secrets server. Selama belum diaktifkan, gunakan jalur <strong>{paymentConfig.settlementBank} & E-Wallet</strong> untuk menerima pembayaran asli hari ini.
                    </div>
                  )}

                  {checkoutMode === 'xendit' && !serverStatus.xenditConfigured && (
                    <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-[11px] text-indigo-200">
                      Gateway otomatis Xendit membutuhkan <code>XENDIT_SECRET_KEY</code> di Secrets server. Selama belum diaktifkan, gunakan jalur <strong>{paymentConfig.settlementBank} & E-Wallet</strong> untuk menerima pembayaran asli hari ini.
                    </div>
                  )}

                  {checkoutMode === 'play_billing' && !playBillingReady && (
                    <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-200">
                      Google Play Billing aktif otomatis saat Dramaku dibuka dari aplikasi Android yang dirilis di Google Play Store. Untuk pembelian lewat browser web/PWA, gunakan <strong>{paymentConfig.settlementBank} & E-Wallet</strong>, Midtrans, atau Xendit.
                    </div>
                  )}
                </div>

                {feedback && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-start gap-2 ${
                      feedback.ok
                        ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                        : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                    }`}
                  >
                    {feedback.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                {/* Active Order Payment Instruction Box */}
                {activeOrder && (
                  <div className="p-4 sm:p-5 rounded-3xl bg-neutral-950 border border-emerald-500/40 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono text-neutral-400 block">
                          Order ID: {activeOrder.id}
                        </span>
                        <h4 className="text-sm font-black text-white mt-0.5">
                          {activeOrder.coins + activeOrder.bonusCoins} Koin • {activeOrder.paymentMethodLabel}
                        </h4>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${getOrderStatusBadge(
                          activeOrder.status
                        )}`}
                      >
                        {activeOrder.status}
                      </span>
                    </div>

                    {(activeOrder.channel === 'seabank_transfer' || activeOrder.channel === 'ewallet_direct') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-1">
                          <span className="text-[10px] text-neutral-400 block">Transfer ke Rekening</span>
                          <p className="font-bold text-white">{activeOrder.settlementBank} — {paymentConfig.settlementAccountName}</p>
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="font-mono text-sm font-black text-emerald-300">
                              {activeOrder.settlementAccountNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyValue('ord-acc', activeOrder.settlementAccountNumber)}
                              className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[10px] font-bold text-white flex items-center gap-1"
                            >
                              {copiedKey === 'ord-acc' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedKey === 'ord-acc' ? 'Disalin' : 'Salin'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-1">
                          <span className="text-[10px] text-neutral-400 block">
                            Nominal Tepat (termasuk kode unik +{activeOrder.uniqueCode})
                          </span>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="font-mono text-lg font-black text-amber-300">
                              Rp {activeOrder.totalPayRp.toLocaleString('id-ID')}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyValue('ord-amt', String(activeOrder.totalPayRp))}
                              className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[10px] font-bold text-white flex items-center gap-1"
                            >
                              {copiedKey === 'ord-amt' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedKey === 'ord-amt' ? 'Disalin' : 'Salin'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {paymentConfig.qrisImageUrl &&
                      (activeOrder.channel === 'ewallet_direct' || activeOrder.channel === 'seabank_transfer') && (
                        <div className="p-3 rounded-2xl bg-white w-fit mx-auto">
                          <img
                            src={paymentConfig.qrisImageUrl}
                            alt="QRIS Dramaku"
                            className="w-44 h-44 object-contain"
                          />
                        </div>
                      )}

                    {activeOrder.redirectUrl && isSafeGatewayRedirectUrl(activeOrder.redirectUrl) && (
                      <a
                        href={activeOrder.redirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <span>
                          Bayar via {activeOrder.channel === 'midtrans' ? 'Midtrans' : 'Xendit'} Sekarang
                        </span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                    {activeOrder.status === 'Menunggu Pembayaran' &&
                      (activeOrder.channel === 'seabank_transfer' || activeOrder.channel === 'ewallet_direct') && (
                        <form onSubmit={handleSubmitProof} className="space-y-2.5 pt-1">
                          <label className="text-[11px] font-bold text-neutral-300 block">
                            Konfirmasi Transfer (Nama Pengirim / No. Referensi / No. HP E-Wallet)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={proofInput}
                              onChange={e => setProofInput(e.target.value)}
                              placeholder="Contoh: Transfer dari DANA Budi / Ref 88192012"
                              className="flex-1 bg-neutral-900 border border-neutral-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={isSubmittingProof || proofInput.trim().length < 3}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 shrink-0"
                            >
                              {isSubmittingProof && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              <span>Saya Sudah Transfer</span>
                            </button>
                          </div>
                        </form>
                      )}

                    {activeOrder.status === 'Menunggu Verifikasi' && (
                      <div className="text-[11px] text-sky-300 flex items-center gap-2">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>
                          Bukti tercatat: <strong>{activeOrder.proofReference}</strong>. Menunggu verifikasi pemilik ke rekening {activeOrder.settlementBank}.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Coin Packages Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PLAYSTORE_PACKAGES.map(pkg => (
                    <div
                      key={pkg.id}
                      className="p-5 rounded-3xl bg-neutral-800/50 hover:bg-neutral-800 border border-neutral-700/70 hover:border-rose-500/60 transition-all flex flex-col justify-between relative"
                    >
                      {pkg.badge && (
                        <span className="absolute top-3 right-3 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-linear-to-r from-rose-600 to-amber-500 text-white">
                          {pkg.badge}
                        </span>
                      )}

                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Coins className="w-5 h-5 text-amber-400 fill-amber-400" />
                          <h5 className="text-lg font-black text-white">
                            {pkg.coins} Koin
                            {pkg.bonusCoins > 0 && (
                              <span className="text-xs font-bold text-emerald-400 ml-1.5">
                                +{pkg.bonusCoins} Bonus
                              </span>
                            )}
                          </h5>
                        </div>
                        <p className="text-xs text-neutral-400 font-mono">
                          SKU: {pkg.playStoreSku}
                        </p>
                      </div>

                      <div className="pt-4 mt-3 border-t border-neutral-700/60 flex items-center justify-between gap-2">
                        <span className="text-base font-black text-white">
                          {pkg.priceFormatted}
                        </span>

                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleStartOrder(pkg)}
                          className="px-4 py-2 rounded-xl bg-linear-to-r from-rose-600 to-amber-500 hover:opacity-90 disabled:opacity-40 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                        >
                          {isProcessing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              <span>
                                {checkoutMode === 'seabank_ewallet'
                                  ? 'Buat Tagihan'
                                  : checkoutMode === 'midtrans'
                                  ? 'Bayar Midtrans'
                                  : checkoutMode === 'xendit'
                                  ? 'Bayar Xendit'
                                  : 'Beli Play Store'}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Buyer's Recent Cloud Payment Orders */}
                {userOrders.length > 0 && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                        Riwayat Pesanan Top-up Anda
                      </h4>
                      <button
                        type="button"
                        onClick={() => void refreshPaymentOrders()}
                        className="text-[11px] text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Refresh</span>
                      </button>
                    </div>
                    <div className="space-y-2">
                      {userOrders.map(order => (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => setActiveOrder(order)}
                          className="w-full p-3 rounded-xl bg-neutral-950/70 hover:bg-neutral-950 border border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-left text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">
                              {order.coins + order.bonusCoins} Koin • {order.paymentMethodLabel}
                            </p>
                            <p className="text-[10px] text-neutral-500 font-mono">
                              {order.id} • {new Date(order.createdAt).toLocaleString('id-ID')}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-amber-300">
                              Rp {order.totalPayRp.toLocaleString('id-ID')}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getOrderStatusBadge(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'twa' && (
              <div className="p-5 rounded-3xl bg-neutral-800/40 border border-neutral-700/60 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      <span>Konfigurasi Google Play Store & TWA</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                        Siap Publikasi
                      </span>
                    </h4>
                    <p className="text-xs text-neutral-400">
                      Arsitektur PWA + Trusted Web Activity standar Google Play Store.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-neutral-400 text-[11px] block">Android Package Name:</span>
                    <span className="font-mono text-white font-bold">
                      com.dramaku.stream.shortdrama
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-neutral-400 text-[11px] block">Rekening Settlement Pemilik:</span>
                    <span className="text-emerald-400 font-bold font-mono">
                      {paymentConfig.settlementBank} • {paymentConfig.settlementAccountNumber}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-neutral-400 text-[11px] block">Gateway Web & Android:</span>
                    <span className="text-sky-300 font-bold">
                      Midtrans, Xendit, E-Wallet & Play Billing
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-neutral-400 text-[11px] block">Status Google Play Protect:</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Terverifikasi Aman
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-sky-950/40 border border-sky-500/30 text-xs space-y-2">
                  <h5 className="font-bold text-sky-300 flex items-center gap-1.5">
                    <Download className="w-4 h-4" /> Cara Pasang & Rilis Play Store:
                  </h5>
                  <ol className="list-decimal list-inside text-neutral-300 space-y-1 leading-relaxed">
                    <li>Buka aplikasi ini di Chrome Android atau Safari iOS lalu klik <strong>Tambahkan ke Layar Utama</strong>.</li>
                    <li>Untuk rilis <code>.aab</code> ke Google Play Console, jalankan <code>npx @bubblewrap/cli init --manifest=https://.../manifest.json</code>.</li>
                    <li>Aktifkan <strong>Digital Goods API</strong> & sambungkan rekening <strong>{paymentConfig.settlementBank} {paymentConfig.settlementAccountNumber}</strong> di profil pembayaran Google Play Console, Midtrans, atau Xendit.</li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-neutral-800 flex justify-end bg-neutral-950/60 shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-white transition-colors"
            >
              Tutup
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
