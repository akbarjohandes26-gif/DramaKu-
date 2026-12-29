import React, { useState, useEffect } from 'react';
import {
  Building2,
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  RefreshCw,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  BankProvider,
  EWalletProvider,
  PaymentConfig,
  PaymentGatewayMode,
  PaymentOrderStatus,
  GatewayServerStatus
} from '../../types/finance';
import { fetchGatewayServerStatus } from '../../utils/paymentGateway';

const BANK_OPTIONS: BankProvider[] = ['SeaBank', 'BCA', 'Mandiri', 'BRI', 'BNI', 'Bank Jago'];
const EWALLET_OPTIONS: Array<EWalletProvider | 'QRIS'> = [
  'QRIS',
  'DANA',
  'GoPay',
  'OVO',
  'ShopeePay',
  'LinkAja'
];

export const PaymentGatewayManager: React.FC = () => {
  const {
    paymentConfig,
    paymentOrders,
    updatePaymentConfig,
    refreshPaymentOrders,
    approvePaymentOrder,
    rejectPaymentOrder
  } = useFinance();

  const [draft, setDraft] = useState<PaymentConfig>(paymentConfig);
  const [serverStatus, setServerStatus] = useState<GatewayServerStatus>({
    midtransConfigured: false,
    midtransClientKey: '',
    midtransEnv: 'sandbox',
    xenditConfigured: false,
    xenditWebhookConfigured: false,
    playBillingServerConfigured: false
  });
  const [orderFilter, setOrderFilter] = useState<'all' | 'verify' | PaymentOrderStatus>('verify');
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    setDraft(paymentConfig);
  }, [paymentConfig]);

  useEffect(() => {
    void fetchGatewayServerStatus().then(status => setServerStatus(status));
    void refreshPaymentOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1800);
  };

  const toggleEWallet = (name: EWalletProvider | 'QRIS') => {
    setDraft(prev => {
      const exists = prev.enabledEWallets.includes(name);
      return {
        ...prev,
        enabledEWallets: exists
          ? prev.enabledEWallets.filter(item => item !== name)
          : [...prev.enabledEWallets, name]
      };
    });
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setNotice(null);
    try {
      await updatePaymentConfig(draft);
      setNotice({
        ok: true,
        text: `Pengaturan pembayaran tersimpan! Rekening penerima aktif: ${draft.settlementBank} ${draft.settlementAccountNumber}.`
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan pembayaran.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      refreshPaymentOrders(),
      fetchGatewayServerStatus().then(s => setServerStatus(s))
    ]);
    setIsRefreshing(false);
  };

  const handleOrderAction = async (orderId: string, action: 'approve' | 'reject') => {
    setBusyOrderId(orderId);
    setNotice(null);
    try {
      if (action === 'approve') {
        await approvePaymentOrder(orderId);
        setNotice({
          ok: true,
          text: `Pembayaran ${orderId} dikonfirmasi lunas! Koin telah dikirim ke akun pembeli.`
        });
      } else {
        await rejectPaymentOrder(orderId);
        setNotice({
          ok: true,
          text: `Pesanan ${orderId} ditolak.`
        });
      }
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal memperbarui status pembayaran.'
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const verifyCount = paymentOrders.filter(o => o.status === 'Menunggu Verifikasi').length;
  const filteredOrders = paymentOrders.filter(o => {
    if (orderFilter === 'all') return true;
    if (orderFilter === 'verify') return o.status === 'Menunggu Verifikasi';
    return o.status === orderFilter;
  });

  const originUrl = typeof window !== 'undefined' ? window.location.origin : 'https://domain-anda';

  return (
    <section id="payment-gateway-manager" className="space-y-6 pt-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-neutral-800 pt-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-white">
              Payment Gateway & Rekening Settlement Pemilik
            </h2>
            <p className="text-xs text-neutral-400">
              Penerimaan pembayaran asli via SeaBank, E-Wallet Indonesia, Midtrans, Xendit & Google Play Billing.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-bold text-neutral-200 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Cek Status & Pesanan</span>
        </button>
      </div>

      {/* Live Gateway Status Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">Midtrans Snap</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                serverStatus.midtransConfigured
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              {serverStatus.midtransConfigured
                ? `Aktif (${serverStatus.midtransEnv})`
                : 'Belum Diisi Key'}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400">GoPay, ShopeePay, QRIS & Virtual Account</p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">Xendit Invoice</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                serverStatus.xenditConfigured
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              {serverStatus.xenditConfigured ? 'Aktif' : 'Belum Diisi Key'}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400">DANA, OVO, ShopeePay, LinkAja & QRIS</p>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">Google Play Billing</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                serverStatus.playBillingServerConfigured
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
              }`}
            >
              {serverStatus.playBillingServerConfigured ? 'Siap Play Store' : 'Menunggu Rilis AAB'}
            </span>
          </div>
          <p className="text-[11px] text-neutral-400">Package: com.dramaku.stream.shortdrama</p>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
            notice.ok
              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
          }`}
        >
          {notice.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* SeaBank Settlement Config Form */}
        <form
          onSubmit={handleSaveConfig}
          className="xl:col-span-2 p-5 rounded-3xl bg-neutral-900/70 border border-neutral-800 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Rekening Tujuan Utama</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Cloud Sync
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-neutral-400 font-semibold block mb-1">
                Bank Settlement
              </label>
              <select
                value={draft.settlementBank}
                onChange={e =>
                  setDraft({ ...draft, settlementBank: e.target.value as BankProvider })
                }
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                {BANK_OPTIONS.map(bank => (
                  <option key={bank} value={bank}>
                    {bank}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] text-neutral-400 font-semibold block mb-1">
                Jalur Utama
              </label>
              <select
                value={draft.activeGateway}
                onChange={e =>
                  setDraft({ ...draft, activeGateway: e.target.value as PaymentGatewayMode })
                }
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="manual_seabank">SeaBank & E-Wallet</option>
                <option value="midtrans">Midtrans Snap</option>
                <option value="xendit">Xendit Invoice</option>
                <option value="play_billing">Play Billing</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-neutral-400 font-semibold block mb-1">
              Nomor Rekening SeaBank / Bank
            </label>
            <input
              type="text"
              value={draft.settlementAccountNumber}
              onChange={e => setDraft({ ...draft, settlementAccountNumber: e.target.value })}
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-300 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] text-neutral-400 font-semibold block mb-1">
              Nama Pemilik Rekening
            </label>
            <input
              type="text"
              value={draft.settlementAccountName}
              onChange={e => setDraft({ ...draft, settlementAccountName: e.target.value })}
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] text-neutral-400 font-semibold block mb-1.5">
              E-Wallet Indonesia Aktif
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EWALLET_OPTIONS.map(ew => {
                const active = draft.enabledEWallets.includes(ew);
                return (
                  <button
                    key={ew}
                    type="button"
                    onClick={() => toggleEWallet(ew)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                      active
                        ? 'bg-emerald-600/25 border-emerald-500 text-emerald-200'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-500'
                    }`}
                  >
                    {ew}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-[11px] text-neutral-400 font-semibold block mb-1">
              URL Gambar QRIS (Opsional)
            </label>
            <input
              type="url"
              value={draft.qrisImageUrl}
              onChange={e => setDraft({ ...draft, qrisImageUrl: e.target.value })}
              placeholder="https://.../qris-dramaku.png"
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] text-neutral-400 font-semibold block mb-1">
              No. WhatsApp Konfirmasi (Opsional)
            </label>
            <input
              type="text"
              value={draft.confirmationWhatsapp}
              onChange={e => setDraft({ ...draft, confirmationWhatsapp: e.target.value })}
              placeholder="62812..."
              className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Simpan Rekening & Pengaturan</span>
          </button>
        </form>

        {/* Incoming Payment Orders Verification Queue */}
        <div className="xl:col-span-3 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-sky-400" />
              <span>Antrean Pembayaran Masuk</span>
              {verifyCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40">
                  {verifyCount} Perlu Cek
                </span>
              )}
            </h3>

            <div className="flex flex-wrap gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800 text-[10px] font-bold">
              {(
                [
                  { id: 'verify', label: `Perlu Cek (${verifyCount})` },
                  { id: 'Menunggu Pembayaran', label: 'Belum Bayar' },
                  { id: 'Berhasil Dibayar', label: 'Lunas' },
                  { id: 'all', label: 'Semua' }
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOrderFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    orderFilter === tab.id
                      ? 'bg-sky-500 text-neutral-950'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 space-y-2.5 max-h-[420px] overflow-y-auto">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-10 text-xs text-neutral-500">
                Belum ada pesanan top-up pada filter ini.
              </div>
            ) : (
              filteredOrders.map(order => {
                const isActionable =
                  order.status === 'Menunggu Verifikasi' || order.status === 'Menunggu Pembayaran';
                const isBusy = busyOrderId === order.id;

                return (
                  <div
                    key={order.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                      order.status === 'Menunggu Verifikasi'
                        ? 'bg-sky-950/25 border-sky-500/40'
                        : 'bg-neutral-950/70 border-neutral-800'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white">{order.userName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-sky-300 font-semibold">
                          {order.paymentMethodLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 truncate">
                        {order.userEmail} • {order.coins + order.bonusCoins} Koin
                      </p>
                      <p className="text-[10px] text-neutral-500 font-mono">{order.id}</p>
                      {order.proofReference && (
                        <p className="text-[11px] text-emerald-300 font-semibold">
                          Bukti: {order.proofReference}
                        </p>
                      )}
                    </div>

                    <div className="sm:text-right shrink-0 flex flex-col sm:items-end gap-1.5">
                      <span className="font-black text-sm text-amber-300">
                        Rp {order.totalPayRp.toLocaleString('id-ID')}
                      </span>
                      <span className="text-[10px] text-neutral-400 flex items-center gap-1 font-semibold">
                        {order.status === 'Berhasil Dibayar' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : order.status === 'Ditolak' ? (
                          <XCircle className="w-3 h-3 text-rose-400" />
                        ) : (
                          <Clock className="w-3 h-3 text-sky-400" />
                        )}
                        {order.status}
                      </span>

                      {isActionable && (
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOrderAction(order.id, 'approve')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[10px] font-bold flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>{isBusy ? 'Proses...' : 'Lunas (+Koin)'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOrderAction(order.id, 'reject')}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/40 disabled:opacity-50 text-rose-300 text-[10px] font-bold flex items-center gap-1"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Setup Checklist for Automatic Settlement to SeaBank */}
          <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2.5 text-[11px] text-neutral-300">
            <h4 className="text-xs font-bold text-white">
              Langkah Aktivasi Otomatis ke SeaBank {paymentConfig.settlementAccountNumber}
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-neutral-400 leading-relaxed">
              <li>
                Daftar merchant di <strong className="text-neutral-200">Midtrans</strong> atau{' '}
                <strong className="text-neutral-200">Xendit</strong>, lalu daftarkan rekening pencairan (settlement) ke{' '}
                <strong className="text-emerald-300">SeaBank {paymentConfig.settlementAccountNumber}</strong>.
              </li>
              <li>
                Tambahkan kunci server di pengaturan <strong>Secrets</strong> aplikasi:{' '}
                <code className="text-sky-300">MIDTRANS_SERVER_KEY</code>,{' '}
                <code className="text-sky-300">MIDTRANS_CLIENT_KEY</code>, atau{' '}
                <code className="text-sky-300">XENDIT_SECRET_KEY</code>,{' '}
                <code className="text-sky-300">XENDIT_CALLBACK_TOKEN</code>.
              </li>
              <li className="flex flex-wrap items-center gap-1.5">
                <span>Isi Webhook Midtrans:</span>
                <code className="text-neutral-200 bg-neutral-900 px-1.5 py-0.5 rounded">
                  {originUrl}/api/payments/midtrans/webhook
                </code>
                <button
                  type="button"
                  onClick={() => copyText('wh-mid', `${originUrl}/api/payments/midtrans/webhook`)}
                  className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5"
                >
                  {copiedKey === 'wh-mid' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
              </li>
              <li className="flex flex-wrap items-center gap-1.5">
                <span>Isi Webhook Xendit:</span>
                <code className="text-neutral-200 bg-neutral-900 px-1.5 py-0.5 rounded">
                  {originUrl}/api/payments/xendit/webhook
                </code>
                <button
                  type="button"
                  onClick={() => copyText('wh-xen', `${originUrl}/api/payments/xendit/webhook`)}
                  className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-0.5"
                >
                  {copiedKey === 'wh-xen' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
              </li>
              <li>
                Setelah aplikasi Android dirilis ke Google Play Console, aktifkan profil pembayaran ke SeaBank dan isi{' '}
                <code className="text-sky-300">GOOGLE_PLAY_ACCESS_TOKEN</code>.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};
