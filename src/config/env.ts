/**
 * Single place that reads environment variables.
 * Dev/prod switching is handled by Next.js env files
 * (.env.development.local vs .env.production.local) — see .env.example.
 */

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const publicEnv = {
  siteName: process.env.NEXT_PUBLIC_SITE_NAME ?? "Neo",
  // On Vercel the production domain is used when NEXT_PUBLIC_SITE_URL is not set.
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  isProduction: process.env.NODE_ENV === "production",
};

export function getSupabasePublicConfig() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", publicEnv.supabaseUrl),
    key: required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      publicEnv.supabasePublishableKey,
    ),
  };
}

/**
 * Razorpay keys, or null while payments are not set up (the site then shows "opening soon").
 * Test keys start with rzp_test_, live keys with rzp_live_: use test keys in dev.
 */
export function getRazorpayEnv() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret, webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? null };
}

/**
 * The Chrome extension ids allowed to connect StepStack to a Neo account (comma separated,
 * the 32-letter id from chrome://extensions). Empty in development = any extension may connect,
 * so an unpacked copy works; empty in production = nobody can connect until it is set.
 */
export function getStepstackEnv() {
  return {
    extensionIds: (process.env.STEPSTACK_EXTENSION_IDS ?? "")
      .split(",")
      .map((id) => id.trim().toLowerCase())
      .filter(Boolean),
  };
}

/** Server-only values. Never import the result into a client component. */
export function getServerEnv() {
  return {
    supabaseSecretKey: required(
      "SUPABASE_SECRET_KEY",
      process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    mediaBucket: process.env.SUPABASE_MEDIA_BUCKET ?? "project-media",
    adminEmails: (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  };
}
