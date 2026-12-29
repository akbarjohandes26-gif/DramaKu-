import { auth } from '../firebase';
import { GatewayServerStatus } from '../types/finance';

const ALLOWED_REDIRECT_HOSTS = new Set([
  'app.midtrans.com',
  'app.sandbox.midtrans.com',
  'checkout.xendit.co',
  'checkout-staging.xendit.co'
]);

export function isSafeGatewayRedirectUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_REDIRECT_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export async function fetchGatewayServerStatus(): Promise<GatewayServerStatus> {
  const fallback: GatewayServerStatus = {
    midtransConfigured: false,
    midtransClientKey: '',
    midtransEnv: 'sandbox',
    xenditConfigured: false,
    xenditWebhookConfigured: false,
    playBillingServerConfigured: false
  };

  try {
    const res = await fetch('/api/payments/config', {
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return fallback;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return fallback;
    const data = (await res.json()) as Partial<GatewayServerStatus>;
    return {
      midtransConfigured: Boolean(data.midtransConfigured),
      midtransClientKey: typeof data.midtransClientKey === 'string' ? data.midtransClientKey : '',
      midtransEnv: data.midtransEnv === 'production' ? 'production' : 'sandbox',
      xenditConfigured: Boolean(data.xenditConfigured),
      xenditWebhookConfigured: Boolean(data.xenditWebhookConfigured),
      playBillingServerConfigured: Boolean(data.playBillingServerConfigured)
    };
  } catch {
    return fallback;
  }
}

async function getIdTokenOrThrow(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu.');
  }
  return user.getIdToken();
}

export interface GatewaySessionResponse {
  orderId: string;
  redirectUrl: string;
  token?: string;
  invoiceId?: string;
  amountRp: number;
}

export async function createMidtransCheckout(
  packageId: string,
  orderId: string
): Promise<GatewaySessionResponse> {
  const idToken = await getIdTokenOrThrow();
  const res = await fetch('/api/payments/midtrans/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({ packageId, orderId })
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint Midtrans belum berjalan di mode preview ini. Gunakan transfer SeaBank 901260900613 atau jalankan server produksi.');
  }
  const data = (await res.json()) as Partial<GatewaySessionResponse> & { error?: string };
  if (!res.ok || !data.redirectUrl || !isSafeGatewayRedirectUrl(data.redirectUrl)) {
    throw new Error(data.error || 'Gagal membuat sesi pembayaran Midtrans.');
  }
  return {
    orderId: data.orderId || orderId,
    redirectUrl: data.redirectUrl,
    token: data.token,
    amountRp: data.amountRp || 0
  };
}

export async function createXenditCheckout(
  packageId: string,
  orderId: string
): Promise<GatewaySessionResponse> {
  const idToken = await getIdTokenOrThrow();
  const res = await fetch('/api/payments/xendit/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({ packageId, orderId })
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Endpoint Xendit belum berjalan di mode preview ini. Gunakan transfer SeaBank 901260900613 atau jalankan server produksi.');
  }
  const data = (await res.json()) as Partial<GatewaySessionResponse> & { error?: string };
  if (!res.ok || !data.redirectUrl || !isSafeGatewayRedirectUrl(data.redirectUrl)) {
    throw new Error(data.error || 'Gagal membuat invoice pembayaran Xendit.');
  }
  return {
    orderId: data.orderId || orderId,
    redirectUrl: data.redirectUrl,
    invoiceId: data.invoiceId,
    amountRp: data.amountRp || 0
  };
}

interface DigitalGoodsServiceLike {
  getDetails: (itemIds: string[]) => Promise<Array<{ itemId: string; title: string }>>;
}

type WindowWithDigitalGoods = Window & {
  getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsServiceLike>;
};

export async function isGooglePlayBillingAvailable(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const win = window as WindowWithDigitalGoods;
  if (typeof win.getDigitalGoodsService !== 'function') return false;
  try {
    const service = await win.getDigitalGoodsService('https://play.google.com/billing');
    return Boolean(service);
  } catch {
    return false;
  }
}

export async function purchaseWithGooglePlayBilling(
  sku: string,
  packageId: string,
  priceRp: number
): Promise<{ verified: boolean; orderId: string; coins: number }> {
  const win = window as WindowWithDigitalGoods;
  if (typeof win.getDigitalGoodsService !== 'function' || typeof PaymentRequest !== 'function') {
    throw new Error('Google Play Billing hanya aktif saat aplikasi dibuka melalui Android Play Store (TWA).');
  }

  const service = await win.getDigitalGoodsService('https://play.google.com/billing');
  if (!service) {
    throw new Error('Layanan Google Play Billing tidak tersedia di perangkat ini.');
  }

  const paymentMethods = [
    {
      supportedMethods: 'https://play.google.com/billing',
      data: { sku }
    }
  ];
  const paymentDetails = {
    total: {
      label: 'Top-up Koin Dramaku',
      amount: { currency: 'IDR', value: String(priceRp) }
    }
  };

  const request = new PaymentRequest(paymentMethods, paymentDetails);
  const response = await request.show();
  const details = (response.details || {}) as { purchaseToken?: string };
  const purchaseToken = details.purchaseToken || '';

  if (!purchaseToken) {
    await response.complete('fail');
    throw new Error('Token pembelian Google Play tidak diterima.');
  }

  const idToken = await getIdTokenOrThrow();
  const verifyRes = await fetch('/api/payments/play-billing/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`
    },
    body: JSON.stringify({ packageId, purchaseToken })
  });

  const contentType = verifyRes.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    await response.complete('fail');
    throw new Error('Server verifikasi Google Play Billing belum aktif.');
  }

  const verifyData = (await verifyRes.json()) as {
    verified?: boolean;
    orderId?: string;
    coins?: number;
    error?: string;
  };

  if (!verifyRes.ok || !verifyData.verified) {
    await response.complete('fail');
    throw new Error(verifyData.error || 'Pembelian Google Play gagal diverifikasi.');
  }

  await response.complete('success');
  return {
    verified: true,
    orderId: verifyData.orderId || '',
    coins: verifyData.coins || 0
  };
}
