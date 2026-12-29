export type EWalletProvider = 'DANA' | 'GoPay' | 'OVO' | 'ShopeePay' | 'LinkAja';

export type BankProvider = 'BCA' | 'Mandiri' | 'BRI' | 'BNI' | 'Bank Jago' | 'SeaBank';

export type UserRole = 'viewer' | 'creator' | 'owner';

export interface WithdrawalTransaction {
  id: string;
  role: UserRole;
  amountRp: number;
  methodType: 'ewallet' | 'bank';
  provider: EWalletProvider | BankProvider;
  accountNumber: string;
  accountName: string;
  status: 'Diproses' | 'Berhasil Ditransfer' | 'Ditolak';
  createdAt: number;
  receiptNumber: string;
  notes?: string;
}

export interface WatchMission {
  id: string;
  title: string;
  description: string;
  rewardRp: number;
  rewardCoins: number;
  currentCount: number;
  targetCount: number;
  completed: boolean;
  claimed: boolean;
  iconName: string;
}

export interface PlayStoreCoinPackage {
  id: string;
  coins: number;
  bonusCoins: number;
  priceRp: number;
  priceFormatted: string;
  playStoreSku: string;
  badge?: string;
  isSubscription?: boolean;
}

export interface DramaRoyaltyItem {
  dramaId: string;
  dramaTitle: string;
  episodesUnlocked: number;
  totalViews: number;
  royaltyEarnedRp: number;
  tipsEarnedRp: number;
}

export type PaymentGatewayMode = 'manual_seabank' | 'midtrans' | 'xendit' | 'play_billing';

export type PaymentChannel =
  | 'seabank_transfer'
  | 'ewallet_direct'
  | 'midtrans'
  | 'xendit'
  | 'play_billing';

export type PaymentOrderStatus =
  | 'Menunggu Pembayaran'
  | 'Menunggu Verifikasi'
  | 'Berhasil Dibayar'
  | 'Ditolak'
  | 'Kedaluwarsa';

export interface PaymentConfig {
  activeGateway: PaymentGatewayMode;
  settlementBank: BankProvider;
  settlementAccountNumber: string;
  settlementAccountName: string;
  enabledEWallets: Array<EWalletProvider | 'QRIS'>;
  qrisImageUrl: string;
  confirmationWhatsapp: string;
  playBillingEnabled: boolean;
  midtransEnabled: boolean;
  xenditEnabled: boolean;
  updatedAt?: number;
}

export interface PaymentOrder {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  packageId: string;
  playStoreSku: string;
  coins: number;
  bonusCoins: number;
  amountRp: number;
  uniqueCode: number;
  totalPayRp: number;
  channel: PaymentChannel;
  paymentMethodLabel: string;
  status: PaymentOrderStatus;
  settlementBank: string;
  settlementAccountNumber: string;
  externalOrderId?: string;
  redirectUrl?: string;
  proofReference?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface GatewayServerStatus {
  midtransConfigured: boolean;
  midtransClientKey: string;
  midtransEnv: 'sandbox' | 'production';
  xenditConfigured: boolean;
  xenditWebhookConfigured: boolean;
  playBillingServerConfigured: boolean;
}

export const OWNER_DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  activeGateway: 'manual_seabank',
  settlementBank: 'SeaBank',
  settlementAccountNumber: '901260900613',
  settlementAccountName: 'Pemilik Dramaku',
  enabledEWallets: ['QRIS', 'DANA', 'GoPay', 'OVO', 'ShopeePay', 'LinkAja'],
  qrisImageUrl: '',
  confirmationWhatsapp: '',
  playBillingEnabled: true,
  midtransEnabled: true,
  xenditEnabled: true
};

export type OperatingCashType = 'capital_in' | 'expense';

export type OperatingCashCategory =
  | 'modal_awal'
  | 'topup_modal'
  | 'domain_hosting'
  | 'server_storage'
  | 'promosi'
  | 'operasional'
  | 'lainnya';

export interface OperatingCashEntry {
  id: string;
  type: OperatingCashType;
  category: OperatingCashCategory;
  title: string;
  amountRp: number;
  note?: string;
  dateIso: string;
  createdBy: string;
  createdAt: number;
}
