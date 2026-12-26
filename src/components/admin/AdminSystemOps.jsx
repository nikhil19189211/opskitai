import { ArrowClockwise, CheckCircle, Database, WarningCircle } from '@phosphor-icons/react';

export default function AdminSystemOps({
  health,
  busyAction,
  seoSyncResult,
  onRequestSeedD1,
  onSeoSync,
}) {
  const healthItems = [
    ['Cloudflare D1 (DB)', health.d1Database, 'Required for catalog, orders, and analytics'],
    ['Cloudflare R2 (PROJECTS_BUCKET)', health.r2Bucket, 'Required for private .zip and public media uploads'],
    ['Download Signing Secret', health.downloadSigner, 'Signs expiring buyer /api/download tokens'],
    ['Dedicated ADMIN_SECRET', health.dedicatedAdminSecret, 'Recommended separate key for admin session cookies'],
    ['Cloudflare Access JWT Auth', health.cfAccessConfigured, 'Optional Zero Trust JWT verification'],
    ['Brevo / Email Delivery', health.emailProvider ?? health.resendEmail, 'Transactional purchase delivery emails'],
    ['Razorpay Webhook Secret', health.razorpay, 'Verifies Razorpay INR payment webhooks'],
    ['Razorpay Live Order API', health.razorpayApi, 'Creates server-side INR payment links'],
    ['Dodo Payments Webhook Key', health.dodoPayments, 'Verifies Dodo Payments Standard Webhooks'],
    ['Dodo Payments Checkout API', health.dodoApi, 'Creates global USD/EUR/GBP checkout sessions'],
    ['Optional KV Dedupe (ORDERS_KV)', health.ordersKv, 'Fallback order dedupe & rate limit store'],
  ];

  return (
    <div className="space-y-5">
      <div className="admin-card rounded-xl p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="font-display font-bold text-base text-primary">
            Database &amp; Search Operations
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Run explicit maintenance actions for Cloudflare D1 seed defaults and IndexNow search indexing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="admin-inset rounded-lg p-4 flex flex-col justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-sm text-primary">
                Seed Static Defaults to D1
              </h3>
              <p className="text-xs text-secondary mt-1 leading-relaxed">
                Imports all entries from <code className="font-mono-code">src/data/catalog.js</code> into D1.
                Any custom edits to seeded IDs will be reset to static defaults.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={onRequestSeedD1}
                disabled={busyAction === 'seed'}
                aria-busy={busyAction === 'seed'}
                className="inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--ongoing-soft)] text-xs font-semibold text-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Database size={14} weight="bold" aria-hidden="true" />
                <span>{busyAction === 'seed' ? 'Seeding D1...' : 'Seed D1 Defaults'}</span>
              </button>
            </div>
          </div>

          <div className="admin-inset rounded-lg p-4 flex flex-col justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-sm text-primary">
                Ping IndexNow Search Crawlers
              </h3>
              <p className="text-xs text-secondary mt-1 leading-relaxed">
                Submits the homepage and all published local catalog PDF URLs to IndexNow for fast search re-indexing.
              </p>
              {seoSyncResult && (
                <p
                  role="status"
                  className={`mt-2 text-xs font-medium ${
                    seoSyncResult.ok ? 'text-[var(--admin-success-text)]' : 'text-[var(--admin-danger-text)]'
                  }`}
                >
                  {seoSyncResult.message}
                </p>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={onSeoSync}
                disabled={busyAction === 'seo'}
                aria-busy={busyAction === 'seo'}
                className="inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowClockwise
                  size={14}
                  weight="bold"
                  className={busyAction === 'seo' ? 'animate-spin motion-reduce:animate-none' : ''}
                  aria-hidden="true"
                />
                <span>{busyAction === 'seo' ? 'Pinging IndexNow...' : 'Ping IndexNow'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-card rounded-xl p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="font-display font-bold text-base text-primary">
            Cloudflare Bindings &amp; Security Health
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Runtime verification of environment secrets and Cloudflare bindings.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {healthItems.map(([label, ok, desc]) => (
            <div key={label} className="admin-inset rounded-lg p-3 flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-primary">{label}</div>
                <div className="text-[11px] text-secondary mt-0.5 leading-snug">{desc}</div>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                  ok
                    ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                    : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
                }`}
              >
                {ok ? (
                  <CheckCircle size={12} weight="fill" aria-hidden="true" />
                ) : (
                  <WarningCircle size={12} weight="fill" aria-hidden="true" />
                )}
                <span>{ok ? 'Ready' : 'Missing'}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
