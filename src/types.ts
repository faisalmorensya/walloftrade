export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  APP_URL: string;
  EMAIL_PEPPER?: string;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  STRIPE_CHECKOUT_URL?: string;
  POLAR_ACCESS_TOKEN?: string;
  POLAR_PRO_PRODUCT_ID?: string;
  POLAR_WEBHOOK_SECRET?: string;
  POLAR_SANDBOX?: string;
  X_CLIENT_ID?: string;
  X_CLIENT_SECRET?: string;
  ADMIN_HANDLE?: string;
}

export interface TraderRow {
  id: string;
  handle: string;
  email_hash: string;
  x_id_hash: string | null;
  wallet_hash: string | null;
  wallet_mask: string | null;
  plan: "free" | "pro";
  visibility: "public" | "private";
  pnl_share_id?: string | null;
  pnl_visibility?: "public" | "view_once" | "members" | "private";
  pnl_title?: string | null;
  created_at: number;
}

export interface AccountRow {
  id: string;
  trader_id: string;
  firm: string;
  broker_server: string;
  status: "ACTIVE" | "BLOWN";
  equity_cents: number;
  ytd_bps: number;
  max_dd_bps: number;
  updated_at: number;
}

export interface PayoutRow {
  id: string;
  trader_id: string;
  firm: string;
  amount_cents: number;
  tier: 1 | 2 | 3;
  label: string;
  proof_hash: string;
  trail_json: string;
  r2_card_key: string | null;
  verified_at: number;
}

export interface InviteLinkRow {
  id: string;
  trader_id: string;
  token: string;
  label: string;
  max_views: number | null;
  views: number;
  expires_at: number;
  created_at: number;
}

export interface PromoCodeRow {
  id: string;
  trader_id: string;
  firm: string;
  code: string;
  discount: string | null;
  url: string | null;
  created_at: number;
}
