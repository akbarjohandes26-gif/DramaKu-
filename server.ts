import express, { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const APP_URL = (process.env.APP_URL || '').replace(/\/+$/, '');

// Read public Firebase web config for ID token verification
interface PublicFirebaseConfig {
  projectId: string;
  apiKey: string;
}

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig: PublicFirebaseConfig = JSON.parse(
  fs.readFileSync(firebaseConfigPath, 'utf8')
);

const OWNER_SETTLEMENT_DEFAULT = {
  bank: 'SeaBank',
  accountNumber: '901260900613',
  accountName: 'Pemilik Dramaku',
  packageName: 'com.dramaku.stream.shortdrama'
};

// Canonical server-side pricing table — never trust client-submitted amount/coins
const COIN_PACKAGES: Record<
  string,
  { id: string; coins: number; bonusCoins: number; priceRp: number; sku: string; label: string }
> = {
  sku_coins_100: {
    id: 'sku_coins_100',
    coins: 100,
    bonusCoins: 0,
    priceRp: 15000,
    sku: 'com.dramaku.coins.100',
    label: '100 Koin Dramaku'
  },
  sku_coins_350: {
    id: 'sku_coins_350',
    coins: 350,
    bonusCoins: 50,
    priceRp: 49000,
    sku: 'com.dramaku.coins.350',
    label: '400 Koin Dramaku (+50 Bonus)'
  },
  sku_coins_800: {
    id: 'sku_coins_800',
    coins: 800,
    bonusCoins: 150,
    priceRp: 99000,
    sku: 'com.dramaku.coins.800',
    label: '950 Koin Dramaku (+150 Bonus)'
  },
  sku_vip_monthly: {
    id: 'sku_vip_monthly',
    coins: 1200,
    bonusCoins: 300,
    priceRp: 79000,
    sku: 'com.dramaku.sub.vip_monthly',
    label: 'Sultan VIP Pass Bulanan (1500 Koin)'
  }
};

const ALLOWED_PAYMENT_HOSTS = new Set([
  'app.midtrans.com',
  'app.sandbox.midtrans.com',
  'checkout.xendit.co',
  'checkout-staging.xendit.co'
]);

function isSafePaymentRedirectUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_PAYMENT_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

function safeEqualHexOrText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  displayName?: string;
}

async function verifyFirebaseUser(req: Request): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; displayName?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user.email || user.emailVerified !== true) return null;
    return {
      uid: user.localId,
      email: user.email,
      displayName: user.displayName
    };
  } catch {
    return null;
  }
}

function getSafeReturnUrl(req: Request, pathSuffix: string): string {
  if (APP_URL && /^https?:\/\//.test(APP_URL)) {
    return `${APP_URL}${pathSuffix}`;
  }
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  return `${proto}://${host}${pathSuffix}`;
}

app.use(express.json({ limit: '1mb' }));

// Public server gateway capability status (never leaks secret keys)
app.get('/api/payments/config', (_req: Request, res: Response) => {
  const midtransServerKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  const midtransClientKey = (process.env.MIDTRANS_CLIENT_KEY || '').trim();
  const midtransIsProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  const xenditSecretKey = (process.env.XENDIT_SECRET_KEY || '').trim();
  const xenditCallbackToken = (process.env.XENDIT_CALLBACK_TOKEN || '').trim();
  const playAccessToken = (process.env.GOOGLE_PLAY_ACCESS_TOKEN || '').trim();

  res.json({
    midtransConfigured: Boolean(midtransServerKey),
    midtransClientKey: midtransServerKey ? midtransClientKey : '',
    midtransEnv: midtransIsProduction ? 'production' : 'sandbox',
    xenditConfigured: Boolean(xenditSecretKey),
    xenditWebhookConfigured: Boolean(xenditCallbackToken),
    playBillingServerConfigured: Boolean(playAccessToken),
    settlement: OWNER_SETTLEMENT_DEFAULT
  });
});

// Create real Midtrans Snap transaction (GoPay, ShopeePay, QRIS, VA, DANA/OVO via QRIS)
app.post('/api/payments/midtrans/create', async (req: Request, res: Response) => {
  const caller = await verifyFirebaseUser(req);
  if (!caller) {
    res.status(401).json({ error: 'Silakan login dengan akun Google terverifikasi terlebih dahulu.' });
    return;
  }

  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) {
    res.status(503).json({
      error: 'Midtrans belum diaktifkan di server. Tambahkan MIDTRANS_SERVER_KEY di pengaturan Secrets atau gunakan transfer langsung SeaBank 901260900613.'
    });
    return;
  }

  const packageId = typeof req.body?.packageId === 'string' ? req.body.packageId : '';
  const pkg = COIN_PACKAGES[packageId];
  if (!pkg) {
    res.status(400).json({ error: 'Paket koin tidak valid.' });
    return;
  }

  const rawOrderId = typeof req.body?.orderId === 'string' ? req.body.orderId : '';
  const orderId = /^[a-zA-Z0-9_-]{6,64}$/.test(rawOrderId)
    ? rawOrderId
    : `DRM-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

  const isProd = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  const endpoint = isProd
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;

  try {
    const snapRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: pkg.priceRp
        },
        item_details: [
          {
            id: pkg.sku,
            price: pkg.priceRp,
            quantity: 1,
            name: pkg.label.slice(0, 50)
          }
        ],
        customer_details: {
          first_name: (caller.displayName || caller.email.split('@')[0] || 'Penonton').slice(0, 50),
          email: caller.email
        },
        enabled_payments: ['gopay', 'shopeepay', 'qris', 'other_qris', 'bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel'],
        callbacks: {
          finish: getSafeReturnUrl(req, '/?payment=finish')
        }
      })
    });

    const data = (await snapRes.json()) as { token?: string; redirect_url?: string; error_messages?: string[] };
    if (!snapRes.ok || !data.redirect_url || !isSafePaymentRedirectUrl(data.redirect_url)) {
      res.status(502).json({
        error: data.error_messages?.[0] || 'Gagal membuat transaksi Midtrans Snap.'
      });
      return;
    }

    res.json({
      orderId,
      token: data.token || '',
      redirectUrl: data.redirect_url,
      amountRp: pkg.priceRp,
      env: isProd ? 'production' : 'sandbox'
    });
  } catch {
    res.status(502).json({ error: 'Koneksi ke server Midtrans gagal.' });
  }
});

// Midtrans HTTP notification webhook (signature verified)
app.post('/api/payments/midtrans/webhook', (req: Request, res: Response) => {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) {
    res.status(503).json({ error: 'Midtrans webhook belum dikonfigurasi.' });
    return;
  }

  const orderId = String(req.body?.order_id || '');
  const statusCode = String(req.body?.status_code || '');
  const grossAmount = String(req.body?.gross_amount || '');
  const signatureKey = String(req.body?.signature_key || '');

  if (!orderId || !statusCode || !grossAmount || !signatureKey) {
    res.status(400).json({ error: 'Payload webhook tidak lengkap.' });
    return;
  }

  const expectedSignature = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');

  if (!safeEqualHexOrText(expectedSignature, signatureKey)) {
    res.status(403).json({ error: 'Signature Midtrans tidak valid.' });
    return;
  }

  const transactionStatus = String(req.body?.transaction_status || '');
  const fraudStatus = String(req.body?.fraud_status || 'accept');
  const paid =
    transactionStatus === 'settlement' ||
    (transactionStatus === 'capture' && fraudStatus === 'accept');

  // Acknowledge valid notification; order reconciliation updates via owner/Firestore admin integration
  res.json({ received: true, orderId, paid, transactionStatus });
});

// Create real Xendit Invoice (DANA, OVO, ShopeePay, LinkAja, QRIS, VA)
app.post('/api/payments/xendit/create', async (req: Request, res: Response) => {
  const caller = await verifyFirebaseUser(req);
  if (!caller) {
    res.status(401).json({ error: 'Silakan login dengan akun Google terverifikasi terlebih dahulu.' });
    return;
  }

  const secretKey = (process.env.XENDIT_SECRET_KEY || '').trim();
  if (!secretKey) {
    res.status(503).json({
      error: 'Xendit belum diaktifkan di server. Tambahkan XENDIT_SECRET_KEY di pengaturan Secrets atau gunakan transfer langsung SeaBank 901260900613.'
    });
    return;
  }

  const packageId = typeof req.body?.packageId === 'string' ? req.body.packageId : '';
  const pkg = COIN_PACKAGES[packageId];
  if (!pkg) {
    res.status(400).json({ error: 'Paket koin tidak valid.' });
    return;
  }

  const rawOrderId = typeof req.body?.orderId === 'string' ? req.body.orderId : '';
  const externalId = /^[a-zA-Z0-9_-]{6,64}$/.test(rawOrderId)
    ? rawOrderId
    : `XND-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

  const authHeader = `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`;

  try {
    const invoiceRes = await fetch('https://api.xendit.co/v2/invoices', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        external_id: externalId,
        amount: pkg.priceRp,
        payer_email: caller.email,
        description: pkg.label,
        currency: 'IDR',
        invoice_duration: 3600,
        success_redirect_url: getSafeReturnUrl(req, '/?payment=success'),
        failure_redirect_url: getSafeReturnUrl(req, '/?payment=failed'),
        payment_methods: ['DANA', 'OVO', 'SHOPEEPAY', 'LINKAJA', 'QRIS', 'BCA', 'BNI', 'BRI', 'MANDIRI']
      })
    });

    const data = (await invoiceRes.json()) as { id?: string; invoice_url?: string; message?: string };
    if (!invoiceRes.ok || !data.invoice_url || !isSafePaymentRedirectUrl(data.invoice_url)) {
      res.status(502).json({
        error: data.message || 'Gagal membuat invoice pembayaran Xendit.'
      });
      return;
    }

    res.json({
      orderId: externalId,
      invoiceId: data.id || '',
      redirectUrl: data.invoice_url,
      amountRp: pkg.priceRp
    });
  } catch {
    res.status(502).json({ error: 'Koneksi ke server Xendit gagal.' });
  }
});

// Xendit Invoice callback webhook (callback token verified)
app.post('/api/payments/xendit/webhook', (req: Request, res: Response) => {
  const configuredToken = (process.env.XENDIT_CALLBACK_TOKEN || '').trim();
  if (!configuredToken) {
    res.status(503).json({ error: 'Xendit webhook token belum dikonfigurasi.' });
    return;
  }

  const incomingToken = String(req.headers['x-callback-token'] || '');
  if (!incomingToken || !safeEqualHexOrText(configuredToken, incomingToken)) {
    res.status(403).json({ error: 'Callback token Xendit tidak valid.' });
    return;
  }

  const externalId = String(req.body?.external_id || '');
  const status = String(req.body?.status || '');
  res.json({ received: true, orderId: externalId, paid: status === 'PAID' || status === 'SETTLED', status });
});

// Google Play Digital Goods purchase verification (for Android TWA released on Play Store)
app.post('/api/payments/play-billing/verify', async (req: Request, res: Response) => {
  const caller = await verifyFirebaseUser(req);
  if (!caller) {
    res.status(401).json({ error: 'Silakan login dengan akun Google terverifikasi terlebih dahulu.' });
    return;
  }

  const packageId = typeof req.body?.packageId === 'string' ? req.body.packageId : '';
  const purchaseToken = typeof req.body?.purchaseToken === 'string' ? req.body.purchaseToken.trim() : '';
  const pkg = COIN_PACKAGES[packageId];

  if (!pkg || !purchaseToken || purchaseToken.length > 1024) {
    res.status(400).json({ error: 'Data pembelian Google Play tidak valid.' });
    return;
  }

  const accessToken = (process.env.GOOGLE_PLAY_ACCESS_TOKEN || '').trim();
  if (!accessToken) {
    res.status(503).json({
      error: 'Verifikasi server Google Play Billing belum aktif. Tambahkan GOOGLE_PLAY_ACCESS_TOKEN setelah aplikasi dirilis di Google Play Console.'
    });
    return;
  }

  try {
    const endpoint = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
      OWNER_SETTLEMENT_DEFAULT.packageName
    )}/purchases/products/${encodeURIComponent(pkg.sku)}/tokens/${encodeURIComponent(purchaseToken)}`;

    const verifyRes = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!verifyRes.ok) {
      res.status(400).json({ error: 'Token pembelian Google Play tidak dapat diverifikasi.' });
      return;
    }

    const data = (await verifyRes.json()) as { purchaseState?: number; orderId?: string };
    if (data.purchaseState !== 0) {
      res.status(400).json({ error: 'Status pembelian Google Play belum lunas.' });
      return;
    }

    res.json({
      verified: true,
      orderId: data.orderId || '',
      sku: pkg.sku,
      coins: pkg.coins + pkg.bonusCoins,
      amountRp: pkg.priceRp
    });
  } catch {
    res.status(502).json({ error: 'Gagal menghubungi Google Play Developer API.' });
  }
});

// Serve production Vite build
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Dramaku server running on http://0.0.0.0:${PORT}`);
});
