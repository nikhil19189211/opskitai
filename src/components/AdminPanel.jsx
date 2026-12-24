import { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowClockwise,
  ChartBar,
  CheckCircle,
  CloudArrowUp,
  Database,
  DownloadSimple,
  Eye,
  FilmSlate,
  Globe,
  LockKey,
  Package,
  Plus,
  Receipt,
  SignOut,
  Trash,
  Users,
  WarningCircle,
} from '@phosphor-icons/react';
import { CATEGORIES } from '../data/catalog';

const EMPTY_ANALYTICS = {
  range: '30d',
  summary: {
    todayVisitors: 0,
    todayPageViews: 0,
    uniqueVisitors: 0,
    pageViews: 0,
    itemViews: 0,
    itemDownloads: 0,
    checkoutOpens: 0,
    reelClicks: 0,
  },
  dailySeries: [],
  byItem: {},
  topCountries: [],
};

const PRODUCT_CATEGORIES = CATEGORIES;
const STATUS_BADGES = ['', 'Latest', 'Popular', 'Trending', 'Must Try', 'Updated'];
const MAX_UPLOAD_BYTES = 95 * 1024 * 1024;

const EMPTY_PRODUCT = {
  id: '',
  title: '',
  category: PRODUCT_CATEGORIES[0] || 'Guide',
  pricingType: 'paid',
  priceInr: 299,
  priceUsd: 9,
  version: 'v1.0',
  statusBadge: 'Latest',
  thumbnailUrl: '',
  archiveName: '',
  fileSize: '',
  summary: '',
  stackText: 'React, Node.js',
  r2Key: '',
  razorpayUrl: '',
  dodoProductId: '',
  downloadUrl: '',
  demoUrl: '',
  isLatest: true,
  published: true,
};

const EMPTY_REEL = {
  id: '',
  tag: 'AI Workflow',
  title: '',
  metric: 'Setup guide',
  gradient: 'from-[#0F766E] via-[#115E59] to-[#134E4A]',
  videoUrl: '',
  posterUrl: '',
  href: '',
  guideId: '',
  isLatest: true,
  published: true,
};

export default function AdminPanel({ onBackToSite, onCatalogUpdated, onNotify }) {
  const [authState, setAuthState] = useState({ loading: true, authenticated: false, authConfigured: true });
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState('analytics');
  const [loadingData, setLoadingData] = useState(false);
  const [products, setProducts] = useState([]);
  const [reels, setReels] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ totalOrders: 0, inrRevenue: 0, usdRevenue: 0, failedEmails: 0 });
  const [analytics, setAnalytics] = useState(EMPTY_ANALYTICS);
  const [analyticsRange, setAnalyticsRange] = useState('30d');
  const [analyticsSort, setAnalyticsSort] = useState('total');
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [health, setHealth] = useState({});
  const [dataSource, setDataSource] = useState('static');

  const [orderQuery, setOrderQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [productPriceFilter, setProductPriceFilter] = useState('all');
  const [reelQuery, setReelQuery] = useState('');

  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productNotice, setProductNotice] = useState(null);

  const [reelForm, setReelForm] = useState(EMPTY_REEL);
  const [editingReelId, setEditingReelId] = useState(null);
  const [reelNotice, setReelNotice] = useState(null);

  const [confirmDeleteKey, setConfirmDeleteKey] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const productFormRef = useRef(null);
  const reelFormRef = useRef(null);
  const confirmTimerRef = useRef(null);

  const loadWorkspace = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/bootstrap', { credentials: 'include' });
      if (res.status === 401) {
        setAuthState((prev) => ({ ...prev, loading: false, authenticated: false }));
        return;
      }
      if (!res.ok) throw new Error('Failed to fetch admin data');
      const data = await res.json();
      setProducts(data.products || []);
      setReels(data.reels || []);
      setOrders(data.orders || []);
      setStats(data.stats || { totalOrders: 0, inrRevenue: 0, usdRevenue: 0, failedEmails: 0 });
      setAnalytics(data.analytics || EMPTY_ANALYTICS);
      setHealth(data.health || {});
      setDataSource(data.source || 'static');
    } catch {
      onNotify?.('Admin API unavailable (run via Wrangler Pages or Cloudflare)');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify]);

  async function handleChangeAnalyticsRange(nextRange) {
    setAnalyticsRange(nextRange);
    setLoadingAnalytics(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${encodeURIComponent(nextRange)}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to load analytics');
      const data = await res.json();
      setAnalytics(data || EMPTY_ANALYTICS);
    } catch (err) {
      onNotify?.(err.message || 'Analytics refresh failed');
    } finally {
      setLoadingAnalytics(false);
    }
  }

  useEffect(() => {
    fetch('/api/admin/auth', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return { authenticated: false, authConfigured: false };
        const ct = res.headers.get('content-type') || '';
        return ct.includes('application/json') ? res.json() : { authenticated: false, authConfigured: false };
      })
      .then((data) => {
        setAuthState({
          loading: false,
          authenticated: Boolean(data.authenticated),
          authConfigured: data.authConfigured !== false,
        });
        if (data.authenticated) loadWorkspace();
      })
      .catch(() => {
        setAuthState({ loading: false, authenticated: false, authConfigured: false });
      });
  }, [loadWorkspace]);

  useEffect(() => {
    return () => clearTimeout(confirmTimerRef.current);
  }, []);

  function armDelete(key) {
    setConfirmDeleteKey(key);
    clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = setTimeout(() => setConfirmDeleteKey(''), 3500);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    setBusyAction('login');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || 'Invalid password or admin secret missing.');
        return;
      }
      setPassword('');
      setAuthState({ loading: false, authenticated: true, authConfigured: true });
      await loadWorkspace();
    } catch {
      setLoginError('Admin API requires Cloudflare Pages / Wrangler runtime.');
    } finally {
      setBusyAction('');
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE', credentials: 'include' }).catch(() => {});
    setAuthState({ loading: false, authenticated: false, authConfigured: true });
  }

  async function handleSeedCatalog() {
    setBusyAction('seed');
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'seed' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Seed failed');
      onNotify?.(`Seeded ${data.productsSeeded} products & ${data.reelsSeeded} reels to D1`);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      onNotify?.(err.message || 'Seed failed');
    } finally {
      setBusyAction('');
    }
  }

  async function handleSeoSync() {
    setBusyAction('seo');
    try {
      const res = await fetch('/api/admin/seo-sync', { method: 'POST', credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'IndexNow sync failed');
      onNotify?.(`IndexNow synced ${data.submitted} URLs (HTTP ${data.status})`);
    } catch (err) {
      onNotify?.(err.message || 'IndexNow sync failed');
    } finally {
      setBusyAction('');
    }
  }

  async function handleUploadFile(inputEl, { scope, itemId, folder, onDone, onError }) {
    const file = inputEl?.files?.[0];
    if (inputEl) inputEl.value = '';
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      onError?.(`File exceeds 95 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`);
      return;
    }

    setBusyAction(`upload-${scope}`);
    try {
      const qs = new URLSearchParams({
        scope,
        itemId: itemId || 'general',
        folder: folder || 'guides',
        filename: file.name,
        size: String(file.size),
      });
      const res = await fetch(`/api/admin/upload?${qs.toString()}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      onDone(data);
      onNotify?.(`Uploaded ${data.filename} (${data.sizeLabel || 'saved'}) to R2`);
    } catch (err) {
      const msg = err.message || 'Upload failed';
      onError?.(msg);
      onNotify?.(msg);
    } finally {
      setBusyAction('');
    }
  }

  function startCreateProduct() {
    setEditingProductId(null);
    setProductNotice(null);
    setProductForm({
      ...EMPTY_PRODUCT,
      category:
        productCategoryFilter !== 'All' && PRODUCT_CATEGORIES.includes(productCategoryFilter)
          ? productCategoryFilter
          : PRODUCT_CATEGORIES[0],
    });
    productFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function startEditProduct(p) {
    setEditingProductId(p.id);
    const hasValidCategory = PRODUCT_CATEGORIES.includes(p.category);
    setProductNotice(
      hasValidCategory
        ? null
        : {
            ok: false,
            message: `Legacy category "${p.category}" mapped to "${PRODUCT_CATEGORIES[0]}". Pick target section and Save.`,
          }
    );
    setProductForm({
      ...EMPTY_PRODUCT,
      ...p,
      category: hasValidCategory ? p.category : PRODUCT_CATEGORIES[0],
      statusBadge: p.statusBadge || (p.isLatest ? 'Latest' : ''),
      thumbnailUrl: p.thumbnailUrl || '',
      stackText: (p.stack || []).join(', '),
    });
    productFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setProductNotice(null);

    const cleanId = String(productForm.id || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-');
    const cleanDownloadUrl = String(productForm.downloadUrl || '').trim();
    if (cleanDownloadUrl) {
      const dup = products.find(
        (item) => String(item.downloadUrl || '').trim() === cleanDownloadUrl && item.id !== cleanId
      );
      if (dup) {
        const msg = `PDF "${cleanDownloadUrl}" already belongs to "${dup.title}" (${dup.category}). One PDF can only be in one section.`;
        setProductNotice({ ok: false, message: msg });
        onNotify?.(msg);
        return;
      }
    }

    setBusyAction('save-product');
    try {
      const stack = String(productForm.stackText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const isLatest = productForm.statusBadge === 'Latest';

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...productForm, stack, isLatest }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product');

      setProductNotice({ ok: true, message: `Saved "${data.id}" to D1.` });
      onNotify?.(`Saved ${data.id} to D1`);
      setEditingProductId(null);
      setProductForm(EMPTY_PRODUCT);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      const msg = err.message || 'Save failed';
      setProductNotice({ ok: false, message: msg });
      onNotify?.(msg);
    } finally {
      setBusyAction('');
    }
  }

  async function handleDeleteProduct(id) {
    const key = `prod:${id}`;
    if (confirmDeleteKey !== key) {
      armDelete(key);
      return;
    }
    setConfirmDeleteKey('');
    setBusyAction(`del-prod-${id}`);
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      if (editingProductId === id) {
        setEditingProductId(null);
        setProductForm(EMPTY_PRODUCT);
      }
      onNotify?.(`Deleted ${id} from D1`);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      onNotify?.(err.message || 'Delete failed');
    } finally {
      setBusyAction('');
    }
  }

  function startCreateReel() {
    setEditingReelId(null);
    setReelNotice(null);
    setReelForm(EMPTY_REEL);
    reelFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function startEditReel(r) {
    setEditingReelId(r.id);
    setReelNotice(null);
    setReelForm({ ...EMPTY_REEL, ...r });
    reelFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSaveReel(e) {
    e.preventDefault();
    setBusyAction('save-reel');
    setReelNotice(null);
    try {
      const res = await fetch('/api/admin/reels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(reelForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save reel');

      setReelNotice({ ok: true, message: `Saved reel "${data.id}" to D1.` });
      onNotify?.(`Saved reel ${data.id}`);
      setEditingReelId(null);
      setReelForm(EMPTY_REEL);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      const msg = err.message || 'Save failed';
      setReelNotice({ ok: false, message: msg });
      onNotify?.(msg);
    } finally {
      setBusyAction('');
    }
  }

  async function handleDeleteReel(id) {
    const key = `reel:${id}`;
    if (confirmDeleteKey !== key) {
      armDelete(key);
      return;
    }
    setConfirmDeleteKey('');
    setBusyAction(`del-reel-${id}`);
    try {
      const res = await fetch(`/api/admin/reels?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Delete failed');
      if (editingReelId === id) {
        setEditingReelId(null);
        setReelForm(EMPTY_REEL);
      }
      onNotify?.(`Deleted reel ${id}`);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      onNotify?.(err.message || 'Delete failed');
    } finally {
      setBusyAction('');
    }
  }

  async function handleResendOrder(orderId) {
    setBusyAction(`resend-${orderId}`);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Resend failed');
      onNotify?.(`Fresh link emailed to ${data.email}`);
      await loadWorkspace();
    } catch (err) {
      onNotify?.(err.message || 'Resend failed');
    } finally {
      setBusyAction('');
    }
  }

  if (authState.loading) {
    return (
      <section className="py-16 px-4 text-center">
        <div className="w-8 h-8 mx-auto rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
      </section>
    );
  }

  if (!authState.authenticated) {
    return (
      <section className="py-14 px-4">
        <div className="max-w-sm mx-auto surface-card rounded-[20px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-xs font-mono-code text-accent">
              <LockKey size={16} weight="bold" aria-hidden="true" />
              <span>OpsKitAI Admin</span>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="min-h-10 sm:min-h-8 px-2 text-xs text-muted hover:text-primary cursor-pointer"
            >
              Back to site
            </button>
          </div>

          <div>
            <h1 className="font-display font-bold text-lg text-primary">Owner Sign In</h1>
            <p className="text-xs text-secondary mt-1">
              Manage D1 products, private R2 `.zip` files, Reels, and Razorpay + Dodo Payments orders.
            </p>
          </div>

          {!authState.authConfigured && (
            <div className="surface-inset rounded-xl p-3 text-[11px] text-secondary leading-relaxed">
              Admin endpoints require Cloudflare Pages (`wrangler pages dev dist` or live deploy) with{' '}
              <code className="font-mono-code">ADMIN_PASSWORD</code> &amp;{' '}
              <code className="font-mono-code">DOWNLOAD_SIGNING_SECRET</code> configured.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label htmlFor="admin-pass" className="block text-[11px] font-medium text-secondary mb-1">
                Admin Password
              </label>
              <input
                id="admin-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter ADMIN_PASSWORD"
                className="field-input w-full h-11 sm:h-9 px-3 rounded-xl text-base sm:text-xs"
                required
              />
            </div>
            {loginError && (
              <p role="alert" className="text-[11px] text-[var(--danger)]">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={busyAction === 'login'}
              className="w-full h-11 sm:h-9 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
            >
              {busyAction === 'login' ? 'Verifying...' : 'Unlock Admin Workspace'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const q = orderQuery.trim().toLowerCase();
    if (!q) return true;
    return [o.order_id, o.email, o.item_id, o.item_title, o.provider]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const productSectionCounts = PRODUCT_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = products.filter((p) => p.category === cat).length;
      return acc;
    },
    { All: products.length }
  );

  const filteredProducts = products.filter((p) => {
    if (productCategoryFilter !== 'All' && p.category !== productCategoryFilter) return false;
    if (productPriceFilter !== 'all' && p.pricingType !== productPriceFilter) return false;
    const q = productQuery.trim().toLowerCase();
    if (!q) return true;
    return [p.id, p.title, p.category, ...(p.stack || [])].join(' ').toLowerCase().includes(q);
  });

  const filteredReels = reels.filter((r) => {
    const q = reelQuery.trim().toLowerCase();
    if (!q) return true;
    return [r.id, r.title, r.tag, r.guideId].join(' ').toLowerCase().includes(q);
  });

  const healthItems = [
    ['Cloudflare D1 (DB)', health.d1Database],
    ['Cloudflare R2 (PROJECTS_BUCKET)', health.r2Bucket],
    ['Signed Download Secret', health.downloadSigner],
    ['Brevo / Email Delivery', health.emailProvider ?? health.resendEmail],
    ['Razorpay Webhook Secret', health.razorpay],
    ['Razorpay Live Order API', health.razorpayApi],
    ['Dodo Payments Webhook Key', health.dodoPayments],
    ['Dodo Payments Checkout API', health.dodoApi],
    ['Optional KV Dedupe (ORDERS_KV)', health.ordersKv],
  ];
  const missingHealthCount = healthItems.filter(([, ok]) => !ok).length;

  return (
    <section className="py-5 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1200px] mx-auto space-y-5">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--bg-elevated)] border border-hairline text-xs font-medium text-primary hover:text-accent cursor-pointer"
            >
              <ArrowLeft size={13} weight="bold" aria-hidden="true" />
              <span>Storefront</span>
            </button>
            <h1 className="font-display font-bold text-base sm:text-xl text-primary">
              OpsKitAI Admin
            </h1>
            <span className="font-mono-code text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-muted border border-hairline">
              {dataSource}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSeedCatalog}
              disabled={busyAction === 'seed'}
              className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-xs font-medium text-primary border border-hairline cursor-pointer"
            >
              <Database size={13} weight="bold" aria-hidden="true" />
              <span>{busyAction === 'seed' ? 'Seeding...' : 'Seed D1'}</span>
            </button>
            <button
              type="button"
              onClick={handleSeoSync}
              disabled={busyAction === 'seo'}
              className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-xs font-medium text-primary border border-hairline cursor-pointer"
            >
              <ArrowClockwise size={13} weight="bold" aria-hidden="true" />
              <span>{busyAction === 'seo' ? 'Pinging...' : 'Ping IndexNow'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--text-primary)] text-[var(--bg-elevated)] text-xs font-medium cursor-pointer"
            >
              <SignOut size={13} weight="bold" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="surface-card rounded-2xl p-3.5">
            <div className="text-[10px] font-mono-code uppercase text-muted">India Revenue (Razorpay)</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              ₹{stats.inrRevenue.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="surface-card rounded-2xl p-3.5">
            <div className="text-[10px] font-mono-code uppercase text-muted">Global Revenue (Dodo)</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              ${stats.usdRevenue}
            </div>
          </div>
          <div className="surface-card rounded-2xl p-3.5">
            <div className="text-[10px] font-mono-code uppercase text-muted">Paid Orders (D1)</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              {stats.totalOrders}
            </div>
          </div>
          <div className="surface-card rounded-2xl p-3.5">
            <div className="text-[10px] font-mono-code uppercase text-muted">Catalog &amp; Reels</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              {products.length} · {reels.length}
            </div>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div role="tablist" aria-label="Admin sections" className="flex flex-wrap gap-2">
          {[
            { id: 'analytics', label: 'Analytics', icon: ChartBar },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Receipt },
            { id: 'products', label: `Products (${products.length})`, icon: Package },
            { id: 'reels', label: `Reels (${reels.length})`, icon: FilmSlate },
            {
              id: 'health',
              label: 'Backend Health',
              icon: CheckCircle,
              badge: missingHealthCount > 0 ? missingHealthCount : null,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer border ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent font-semibold'
                    : 'bg-[var(--bg-elevated)] text-secondary border-hairline hover:text-primary'
                }`}
              >
                <Icon size={13} weight="bold" aria-hidden="true" />
                <span>{t.label}</span>
                {t.badge && (
                  <span
                    className={`px-1.5 rounded-full text-[10px] font-mono-code ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--ongoing-soft)] text-[var(--ongoing)]'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 0: Visitors & Item Views Analytics Dashboard */}
        {tab === 'analytics' && (() => {
          const aSum = analytics?.summary || EMPTY_ANALYTICS.summary;
          const byItem = analytics?.byItem || {};
          const daily = analytics?.dailySeries || [];
          const countries = analytics?.topCountries || [];
          const maxDailyTraffic = Math.max(
            1,
            ...daily.map((d) => Math.max(d.pageViews || 0, (d.itemViews || 0) + (d.itemDownloads || 0)))
          );
          const totalCountryVisits = Math.max(
            1,
            countries.reduce((acc, c) => acc + (c.visits || 0), 0)
          );

          const rankedItems = products
            .map((p) => {
              const m = byItem[p.id] || { views: 0, downloads: 0, checkouts: 0 };
              const paidCount = orders.filter((o) => o.item_id === p.id).length;
              return {
                id: p.id,
                title: p.title,
                category: p.category,
                pricingType: p.pricingType,
                statusBadge: p.statusBadge || (p.isLatest ? 'Latest' : ''),
                views: m.views,
                downloads: m.downloads,
                checkouts: m.checkouts,
                paidCount,
                totalActivity: m.views + m.downloads + m.checkouts,
              };
            })
            .sort((a, b) => {
              if (analyticsSort === 'views') return b.views - a.views || b.downloads - a.downloads;
              if (analyticsSort === 'downloads') return b.downloads - a.downloads || b.views - a.views;
              return b.totalActivity - a.totalActivity || b.views - a.views;
            });

          const sectionTotals = PRODUCT_CATEGORIES.map((cat) => {
            const list = rankedItems.filter((i) => i.category === cat);
            return {
              category: cat,
              items: list.length,
              views: list.reduce((s, i) => s + i.views, 0),
              downloads: list.reduce((s, i) => s + i.downloads, 0),
            };
          });

          return (
            <div className="space-y-4">
              {/* Header & Range Switcher */}
              <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-sm sm:text-base text-primary">
                      Visitors &amp; Item Engagement
                    </h2>
                    <p className="text-[11px] text-muted">
                      Privacy-safe daily unique visitors, PDF opens, downloads &amp; country share stored in D1.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="surface-inset inline-flex items-center p-0.5 rounded-full gap-0.5">
                      {[
                        { id: '7d', label: '7 Days' },
                        { id: '30d', label: '30 Days' },
                        { id: 'all', label: 'All Time' },
                      ].map((opt) => {
                        const active = analyticsRange === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={loadingAnalytics}
                            onClick={() => handleChangeAnalyticsRange(opt.id)}
                            aria-pressed={active}
                            className={`min-h-8 sm:min-h-7 px-2.5 sm:px-3 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)] font-semibold'
                                : 'text-secondary hover:text-primary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={loadingAnalytics}
                      onClick={() => handleChangeAnalyticsRange(analyticsRange)}
                      aria-label="Refresh analytics"
                      className="min-h-8 min-w-8 sm:min-h-7 sm:min-w-7 px-2 rounded-full bg-[var(--surface-muted)] border border-hairline text-primary hover:text-accent inline-flex items-center justify-center cursor-pointer"
                    >
                      <ArrowClockwise size={13} weight="bold" className={loadingAnalytics ? 'animate-spin' : ''} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Analytics KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="surface-inset rounded-2xl p-3">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-code uppercase text-muted">
                      <span>Today Visitors</span>
                      <Users size={13} weight="bold" className="text-accent" aria-hidden="true" />
                    </div>
                    <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
                      {aSum.todayVisitors.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-mono-code text-muted mt-0.5 tabular-nums">
                      {aSum.todayPageViews} pageviews today
                    </div>
                  </div>

                  <div className="surface-inset rounded-2xl p-3">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-code uppercase text-muted">
                      <span>Unique Visitors ({analyticsRange})</span>
                      <Globe size={13} weight="bold" className="text-[var(--success)]" aria-hidden="true" />
                    </div>
                    <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
                      {aSum.uniqueVisitors.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-mono-code text-muted mt-0.5 tabular-nums">
                      {aSum.pageViews.toLocaleString()} total pageviews
                    </div>
                  </div>

                  <div className="surface-inset rounded-2xl p-3">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-code uppercase text-muted">
                      <span>PDF Views</span>
                      <Eye size={13} weight="bold" className="text-accent" aria-hidden="true" />
                    </div>
                    <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
                      {aSum.itemViews.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-mono-code text-muted mt-0.5 tabular-nums">
                      +{aSum.reelClicks} reel clicks
                    </div>
                  </div>

                  <div className="surface-inset rounded-2xl p-3">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-code uppercase text-muted">
                      <span>PDF Downloads</span>
                      <DownloadSimple size={13} weight="bold" className="text-[var(--success)]" aria-hidden="true" />
                    </div>
                    <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
                      {aSum.itemDownloads.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-mono-code text-muted mt-0.5 tabular-nums">
                      {aSum.checkoutOpens} checkout opens
                    </div>
                  </div>
                </div>

                {/* 14-Day Activity Chart */}
                <div className="surface-inset rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-semibold text-xs text-primary">
                      Daily Traffic Trend (Last 14 Active Days)
                    </span>
                    <div className="flex items-center gap-3 text-[10px] font-mono-code text-muted">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-[var(--text-primary)]" /> Pageviews
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-xs bg-[var(--accent)]" /> Item Views+DL
                      </span>
                    </div>
                  </div>

                  {daily.length === 0 ? (
                    <p className="text-xs text-muted py-6 text-center">
                      No visitor traffic recorded in D1 yet. Visit the storefront via Cloudflare Pages or `wrangler pages dev` to record visits.
                    </p>
                  ) : (
                    <div className="grid grid-flow-col auto-cols-fr gap-1.5 sm:gap-2 items-end h-28 pt-2">
                      {daily.map((d) => {
                        const pvPct = Math.max(6, Math.round(((d.pageViews || 0) / maxDailyTraffic) * 100));
                        const itemAct = (d.itemViews || 0) + (d.itemDownloads || 0);
                        const itemPct = itemAct > 0 ? Math.max(6, Math.round((itemAct / maxDailyTraffic) * 100)) : 0;
                        return (
                          <div
                            key={d.day}
                            title={`${d.day}: ${d.uniqueVisitors} unique, ${d.pageViews} views, ${d.itemViews} PDF views, ${d.itemDownloads} downloads`}
                            className="flex flex-col items-center justify-end h-full gap-1 min-w-0"
                          >
                            <div className="w-full flex items-end justify-center gap-0.5 flex-1 min-h-0">
                              <span
                                style={{ height: `${pvPct}%` }}
                                className="w-2 sm:w-2.5 rounded-t-sm bg-[var(--text-primary)]/85 transition-all"
                              />
                              <span
                                style={{ height: `${itemPct}%` }}
                                className="w-2 sm:w-2.5 rounded-t-sm bg-[var(--accent)] transition-all"
                              />
                            </div>
                            <span className="font-mono-code text-[9px] text-muted truncate max-w-full">
                              {d.day.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Section Summary + Top Countries */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
                  <h3 className="font-display font-bold text-sm text-primary">
                    Section Breakdown
                  </h3>
                  <div className="space-y-2">
                    {sectionTotals.map((sec) => (
                      <div
                        key={sec.category}
                        className="surface-inset rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-display font-semibold text-primary">{sec.category}</span>
                          <span className="font-mono-code text-[10px] text-muted ml-2">
                            {sec.items} {sec.items === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        <div className="font-mono-code text-[11px] flex items-center gap-3 tabular-nums">
                          <span className="text-primary">{sec.views} views</span>
                          <span className="text-[var(--success)] font-semibold">{sec.downloads} DL</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
                  <h3 className="font-display font-bold text-sm text-primary">
                    Top Visitor Countries
                  </h3>
                  {countries.length === 0 ? (
                    <p className="text-xs text-muted py-4">No country telemetry recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {countries.map((c) => {
                        const pct = Math.round((c.visits / totalCountryVisits) * 100);
                        return (
                          <div key={c.country} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono-code">
                              <span className="font-semibold text-primary">{c.country === 'XX' ? 'Local / Unknown' : c.country}</span>
                              <span className="text-muted tabular-nums">
                                {c.visits} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                              <div
                                style={{ width: `${Math.max(4, pct)}%` }}
                                className="h-full rounded-full bg-[var(--accent)]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Per-Item Performance Table */}
              <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-primary">
                      Item Views &amp; Downloads Leaderboard
                    </h3>
                    <p className="text-[11px] text-muted">
                      Top 3 active items get a Popular hint badge to help curate your storefront.
                    </p>
                  </div>

                  <div className="surface-inset inline-flex items-center p-0.5 rounded-full gap-0.5">
                    {[
                      { id: 'total', label: 'Top Activity' },
                      { id: 'views', label: 'Most Viewed' },
                      { id: 'downloads', label: 'Most Downloaded' },
                    ].map((opt) => {
                      const active = analyticsSort === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAnalyticsSort(opt.id)}
                          className={`min-h-7 px-2.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)] font-semibold'
                              : 'text-secondary hover:text-primary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-hairline text-[10px] font-mono-code uppercase text-muted">
                        <th className="py-2 pr-3">Item</th>
                        <th className="py-2 pr-3">Section</th>
                        <th className="py-2 pr-3">Views</th>
                        <th className="py-2 pr-3">Downloads</th>
                        <th className="py-2 pr-3">Buy / Paid</th>
                        <th className="py-2">Badge</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {rankedItems.map((row, idx) => (
                        <tr key={row.id} className="align-middle">
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-1.5">
                              {idx < 3 && row.totalActivity > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono-code font-semibold bg-[var(--accent-soft)] text-accent shrink-0">
                                  #{idx + 1} Popular
                                </span>
                              )}
                              <span className="font-display font-medium text-primary">
                                {row.title}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3 font-mono-code text-[11px] text-secondary">
                            {row.category}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-code font-semibold text-primary tabular-nums">
                            {row.views}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-code font-semibold text-[var(--success)] tabular-nums">
                            {row.downloads}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-code text-muted tabular-nums">
                            {row.pricingType === 'paid' ? `${row.checkouts} / ${row.paidCount}` : 'Free'}
                          </td>
                          <td className="py-2.5 font-mono-code text-[10px] text-muted">
                            {row.statusBadge || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Tab 1: Orders Ledger */}
        {tab === 'orders' && (
          <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-sm sm:text-base text-primary">
                Orders &amp; Fulfillment Log
              </h2>
              <div className="w-full sm:w-64">
                <label htmlFor="order-search" className="sr-only">
                  Search orders
                </label>
                <input
                  id="order-search"
                  type="search"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Search email or Order ID..."
                  className="field-input h-10 sm:h-8 px-3 rounded-full text-base sm:text-xs w-full"
                />
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="surface-inset rounded-xl p-6 text-center text-xs text-secondary">
                {loadingData ? 'Loading orders...' : 'No orders recorded in D1 yet.'}
              </div>
            ) : (
              <>
                {/* Mobile Card Layout */}
                <div className="space-y-2.5 md:hidden">
                  {filteredOrders.map((o) => (
                    <div key={o.id} className="surface-inset rounded-xl p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display font-semibold text-xs text-primary truncate">
                            {o.item_title}
                          </div>
                          <div className="font-mono-code text-[10px] text-muted truncate">
                            {o.order_id} · <span className="capitalize">{o.provider}</span>
                          </div>
                        </div>
                        <span className="font-mono-code text-xs font-semibold text-primary shrink-0 tabular-nums">
                          {o.amount_label || o.currency}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-hairline">
                        <span className="text-[11px] text-secondary truncate">{o.email}</span>
                        <button
                          type="button"
                          onClick={() => handleResendOrder(o.order_id)}
                          disabled={busyAction === `resend-${o.order_id}`}
                          className="inline-flex items-center min-h-9 px-3 rounded-full bg-[var(--accent-soft)] text-accent text-[11px] font-semibold cursor-pointer shrink-0"
                        >
                          {busyAction === `resend-${o.order_id}` ? 'Sending...' : 'Resend Link'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table Layout */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-hairline text-muted font-mono-code text-[10px] uppercase">
                        <th className="py-2 pr-3">Order ID</th>
                        <th className="py-2 pr-3">Buyer Email</th>
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Provider</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {filteredOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2.5 pr-3 font-mono-code text-[11px] text-primary">{o.order_id}</td>
                          <td className="py-2.5 pr-3 text-secondary">{o.email}</td>
                          <td className="py-2.5 pr-3 text-primary font-medium">{o.item_title}</td>
                          <td className="py-2.5 pr-3 font-mono-code tabular-nums">{o.amount_label || o.currency}</td>
                          <td className="py-2.5 pr-3 capitalize text-secondary">{o.provider}</td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleResendOrder(o.order_id)}
                              disabled={busyAction === `resend-${o.order_id}`}
                              className="inline-flex items-center h-7 px-2.5 rounded-full bg-[var(--accent-soft)] text-accent text-[11px] font-semibold cursor-pointer"
                            >
                              {busyAction === `resend-${o.order_id}` ? 'Sending...' : 'Resend Link'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: Products & R2 File Uploader */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-4 items-start">
            <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm sm:text-base text-primary">
                  Catalog Items ({filteredProducts.length})
                </h2>
                <button
                  type="button"
                  onClick={startCreateProduct}
                  className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  <Plus size={12} weight="bold" aria-hidden="true" />
                  <span>New Item</span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
                  {['All', ...PRODUCT_CATEGORIES].map((cat) => {
                    const active = productCategoryFilter === cat;
                    const count = productSectionCounts[cat] ?? 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setProductCategoryFilter(cat)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1 min-h-8 sm:min-h-7 px-2.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent font-semibold'
                            : 'bg-[var(--bg)] text-secondary border-hairline hover:text-primary'
                        }`}
                      >
                        <span>{cat}</span>
                        <span className="font-mono-code text-[10px] opacity-80">{count}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    aria-label="Filter catalog items"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Filter by title, slug, or stack..."
                    className="field-input flex-1 min-w-[180px] h-10 sm:h-8 px-3 rounded-full text-base sm:text-xs"
                  />

                  <div className="surface-inset inline-flex items-center p-0.5 rounded-full gap-0.5 shrink-0">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'free', label: 'Free' },
                      { id: 'paid', label: 'Paid' },
                    ].map((opt) => {
                      const active = productPriceFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setProductPriceFilter(opt.id)}
                          aria-pressed={active}
                          className={`min-h-8 sm:min-h-7 px-2.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)] font-semibold'
                              : 'text-secondary hover:text-primary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {filteredProducts.length === 0 && (
                  <p className="text-xs text-muted py-4 text-center">
                    No catalog items match current filters.
                  </p>
                )}
                {filteredProducts.map((p) => {
                  const delKey = `prod:${p.id}`;
                  const confirming = confirmDeleteKey === delKey;
                  return (
                    <div
                      key={p.id}
                      className={`surface-inset rounded-xl p-3 flex items-center justify-between gap-2 ${
                        editingProductId === p.id ? 'ring-1 ring-[var(--accent)]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-semibold text-xs text-primary truncate">
                            {p.title}
                          </span>
                          {p.isLatest && (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-[var(--accent)] text-white shrink-0">
                              Latest
                            </span>
                          )}
                        </div>
                        <div className="font-mono-code text-[10px] text-muted truncate">
                          {p.id} · {p.category} · {p.pricingType === 'paid' ? `₹${p.priceInr} / $${p.priceUsd}` : 'Free'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditProduct(p)}
                          className="min-h-10 sm:min-h-7 px-3 sm:px-2.5 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] font-medium text-primary cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          aria-label={confirming ? `Confirm delete ${p.title}` : `Delete ${p.title}`}
                          className={`inline-flex items-center justify-center rounded-full border text-[11px] font-semibold cursor-pointer ${
                            confirming
                              ? 'min-h-10 sm:min-h-7 px-2.5 bg-[var(--danger)] text-white border-transparent'
                              : 'min-w-10 min-h-10 sm:min-w-7 sm:min-h-7 bg-[var(--bg-elevated)] border-hairline text-[var(--danger)]'
                          }`}
                        >
                          {confirming ? 'Confirm?' : <Trash size={12} weight="bold" aria-hidden="true" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              ref={productFormRef}
              onSubmit={handleSaveProduct}
              className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm text-primary">
                  {editingProductId ? `Editing: ${editingProductId}` : 'Create New Product'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={startCreateProduct}
                    className="text-[11px] font-medium text-accent hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="prod-id" className="block text-[11px] font-medium text-secondary mb-1">
                  Slug ID
                </label>
                <input
                  id="prod-id"
                  type="text"
                  readOnly={Boolean(editingProductId)}
                  value={productForm.id}
                  onChange={(e) => setProductForm({ ...productForm, id: e.target.value })}
                  placeholder="smart-campus-ai"
                  className={`field-input w-full h-10 sm:h-8 px-3 rounded-xl font-mono-code text-base sm:text-xs ${
                    editingProductId ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                  required
                />
              </div>

              <div>
                <label htmlFor="prod-title" className="block text-[11px] font-medium text-secondary mb-1">
                  Product Title
                </label>
                <input
                  id="prod-title"
                  type="text"
                  value={productForm.title}
                  onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                  placeholder="Smart Campus RAG Kit"
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="prod-cat" className="block text-[11px] font-medium text-secondary mb-1">
                    Category
                  </label>
                  <select
                    id="prod-cat"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="field-input w-full h-10 sm:h-8 px-2.5 rounded-xl text-base sm:text-xs"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prod-pricing" className="block text-[11px] font-medium text-secondary mb-1">
                    Pricing
                  </label>
                  <select
                    id="prod-pricing"
                    value={productForm.pricingType}
                    onChange={(e) => setProductForm({ ...productForm, pricingType: e.target.value })}
                    className="field-input w-full h-10 sm:h-8 px-2.5 rounded-xl text-base sm:text-xs"
                  >
                    <option value="paid">Paid</option>
                    <option value="free">Free</option>
                  </select>
                </div>
              </div>

              {productForm.pricingType === 'paid' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="prod-inr" className="block text-[11px] font-medium text-secondary mb-1">
                      India Price (INR ₹)
                    </label>
                    <input
                      id="prod-inr"
                      type="number"
                      min="0"
                      value={productForm.priceInr}
                      onChange={(e) => setProductForm({ ...productForm, priceInr: Number(e.target.value) })}
                      className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="prod-usd" className="block text-[11px] font-medium text-secondary mb-1">
                      Global Price (USD $)
                    </label>
                    <input
                      id="prod-usd"
                      type="number"
                      min="0"
                      value={productForm.priceUsd}
                      onChange={(e) => setProductForm({ ...productForm, priceUsd: Number(e.target.value) })}
                      className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="prod-version" className="block text-[11px] font-medium text-secondary mb-1">
                    Chapter / Depth Badge
                  </label>
                  <input
                    id="prod-version"
                    type="text"
                    value={productForm.version}
                    onChange={(e) => setProductForm({ ...productForm, version: e.target.value })}
                    placeholder="12 Chapters or 5-Step"
                    className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="prod-status" className="block text-[11px] font-medium text-secondary mb-1">
                    Status Badge
                  </label>
                  <select
                    id="prod-status"
                    value={productForm.statusBadge}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        statusBadge: e.target.value,
                        isLatest: e.target.value === 'Latest',
                      })
                    }
                    className="field-input w-full h-10 sm:h-8 px-2.5 rounded-xl text-base sm:text-xs"
                  >
                    {STATUS_BADGES.map((b) => (
                      <option key={b || 'none'} value={b}>
                        {b || 'None'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prod-stack" className="block text-[11px] font-medium text-secondary mb-1">
                  Tech Stack (comma-separated)
                </label>
                <input
                  id="prod-stack"
                  type="text"
                  value={productForm.stackText}
                  onChange={(e) => setProductForm({ ...productForm, stackText: e.target.value })}
                  placeholder="React, n8n, Python"
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                />
              </div>

              <div>
                <label htmlFor="prod-summary" className="block text-[11px] font-medium text-secondary mb-1">
                  Search Keywords / Short Summary (optional)
                </label>
                <input
                  id="prod-summary"
                  type="text"
                  value={productForm.summary}
                  onChange={(e) => setProductForm({ ...productForm, summary: e.target.value })}
                  placeholder="Used for catalog search matching..."
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                />
              </div>

              {/* Thumbnail Upload Zone */}
              <div className="surface-inset rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono-code text-muted uppercase">
                    Card Thumbnail Image (16:9)
                  </span>
                  <label className="inline-flex items-center gap-1 min-h-8 sm:min-h-7 px-2.5 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] font-medium text-primary hover:text-accent cursor-pointer">
                    <CloudArrowUp size={12} weight="bold" aria-hidden="true" />
                    <span>{busyAction === 'upload-public' ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadFile(e.target, {
                          scope: 'public',
                          itemId: productForm.id || 'product',
                          folder: 'thumbnails',
                          onDone: (res) => {
                            if (res.publicUrl) {
                              setProductForm((prev) => ({ ...prev, thumbnailUrl: res.publicUrl }));
                            }
                          },
                          onError: (msg) => setProductNotice({ ok: false, message: msg }),
                        });
                      }}
                    />
                  </label>
                </div>
                <input
                  id="prod-thumb"
                  type="text"
                  value={productForm.thumbnailUrl}
                  onChange={(e) => setProductForm({ ...productForm, thumbnailUrl: e.target.value })}
                  placeholder="/api/assets?key=... or /reels/reel-1.jpg"
                  className="field-input w-full h-10 sm:h-8 px-2.5 rounded-lg font-mono-code text-base sm:text-[11px]"
                />
              </div>

              <div>
                <label htmlFor="prod-demo" className="block text-[11px] font-medium text-secondary mb-1">
                  Instagram Reel URL (optional)
                </label>
                <input
                  id="prod-demo"
                  type="url"
                  value={productForm.demoUrl}
                  onChange={(e) => setProductForm({ ...productForm, demoUrl: e.target.value })}
                  placeholder="https://www.instagram.com/reel/..."
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                />
              </div>

              {/* R2 Upload Zone */}
              <div className="surface-inset rounded-xl p-3 space-y-2">
                <div className="text-[10px] font-mono-code text-muted uppercase">
                  {productForm.pricingType === 'paid'
                    ? 'Private Paid Archive (.zip -> R2, max 95 MB)'
                    : 'Free Guide File (.pdf / .zip -> R2 Public, max 95 MB)'}
                </div>
                <label className="inline-flex items-center gap-1.5 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--bg-elevated)] border border-hairline text-xs sm:text-[11px] font-medium text-primary hover:text-accent cursor-pointer">
                  <CloudArrowUp size={13} weight="bold" aria-hidden="true" />
                  <span>{busyAction.startsWith('upload') ? 'Uploading...' : 'Upload File to R2'}</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const scope = productForm.pricingType === 'paid' ? 'private' : 'public';
                      handleUploadFile(e.target, {
                        scope,
                        itemId: productForm.id || 'product',
                        folder: 'guides',
                        onDone: (res) => {
                          setProductForm((prev) => ({
                            ...prev,
                            archiveName: res.filename,
                            fileSize: res.sizeLabel || prev.fileSize,
                            ...(res.r2Key ? { r2Key: res.r2Key } : {}),
                            ...(res.publicUrl ? { downloadUrl: res.publicUrl } : {}),
                          }));
                        },
                        onError: (msg) => setProductNotice({ ok: false, message: msg }),
                      });
                    }}
                  />
                </label>

                {productForm.pricingType === 'paid' ? (
                  <div>
                    <label htmlFor="prod-r2key" className="block text-[10px] text-muted mb-1">
                      Private R2 Key
                    </label>
                    <input
                      id="prod-r2key"
                      type="text"
                      value={productForm.r2Key}
                      onChange={(e) => setProductForm({ ...productForm, r2Key: e.target.value })}
                      placeholder="projects/smart-campus-ai/kit.zip"
                      className="field-input w-full h-10 sm:h-8 px-2.5 rounded-lg font-mono-code text-base sm:text-[11px]"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="prod-dlurl" className="block text-[10px] text-muted mb-1">
                      Public Download URL
                    </label>
                    <input
                      id="prod-dlurl"
                      type="text"
                      value={productForm.downloadUrl}
                      onChange={(e) => setProductForm({ ...productForm, downloadUrl: e.target.value })}
                      placeholder="/guides/file.pdf or /api/assets?key=..."
                      className="field-input w-full h-10 sm:h-8 px-2.5 rounded-lg font-mono-code text-base sm:text-[11px]"
                    />
                  </div>
                )}
              </div>

              {productForm.pricingType === 'paid' && (
                <div className="space-y-2">
                  <div>
                    <label htmlFor="prod-dodo" className="block text-[11px] font-medium text-secondary mb-1">
                      Dodo Payments Product ID
                    </label>
                    <input
                      id="prod-dodo"
                      type="text"
                      value={productForm.dodoProductId}
                      onChange={(e) => setProductForm({ ...productForm, dodoProductId: e.target.value })}
                      placeholder="pdt_..."
                      className="field-input w-full h-10 sm:h-8 px-3 rounded-xl font-mono-code text-base sm:text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="prod-rzp" className="block text-[11px] font-medium text-secondary mb-1">
                      Optional Razorpay Fallback Link
                    </label>
                    <input
                      id="prod-rzp"
                      type="url"
                      value={productForm.razorpayUrl}
                      onChange={(e) => setProductForm({ ...productForm, razorpayUrl: e.target.value })}
                      placeholder="https://pages.razorpay.com/..."
                      className="field-input w-full h-10 sm:h-8 px-3 rounded-xl font-mono-code text-base sm:text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 text-xs pt-0.5">
                <label className="inline-flex items-center gap-1.5 min-h-9 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.published !== false}
                    onChange={(e) => setProductForm({ ...productForm, published: e.target.checked })}
                  />
                  <span>Published</span>
                </label>
              </div>

              {productNotice && (
                <div
                  role={productNotice.ok ? 'status' : 'alert'}
                  className={`rounded-xl px-3 py-2 text-xs ${
                    productNotice.ok
                      ? 'bg-[var(--success-soft)] text-[var(--success)]'
                      : 'bg-red-50 text-[var(--danger)] border border-red-200'
                  }`}
                >
                  {productNotice.message}
                </div>
              )}

              <button
                type="submit"
                disabled={busyAction === 'save-product'}
                className="w-full h-11 sm:h-9 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'save-product'
                  ? 'Saving...'
                  : editingProductId
                    ? 'Update Product in D1'
                    : 'Save Product to D1'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Reels Manager */}
        {tab === 'reels' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 items-start">
            <div className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm sm:text-base text-primary">9:16 Showcase Reels</h2>
                <button
                  type="button"
                  onClick={startCreateReel}
                  className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  <Plus size={12} weight="bold" aria-hidden="true" />
                  <span>New Reel</span>
                </button>
              </div>

              <input
                type="search"
                aria-label="Filter reels"
                value={reelQuery}
                onChange={(e) => setReelQuery(e.target.value)}
                placeholder="Filter reels..."
                className="field-input w-full h-10 sm:h-8 px-3 rounded-full text-base sm:text-xs"
              />

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredReels.map((r) => {
                  const delKey = `reel:${r.id}`;
                  const confirming = confirmDeleteKey === delKey;
                  return (
                    <div
                      key={r.id}
                      className={`surface-inset rounded-xl p-3 flex items-center justify-between gap-2 ${
                        editingReelId === r.id ? 'ring-1 ring-[var(--accent)]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-display font-semibold text-xs text-primary truncate">{r.title}</div>
                        <div className="font-mono-code text-[10px] text-muted truncate">
                          {r.id} · {r.tag} · guide: {r.guideId || 'none'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditReel(r)}
                          className="min-h-10 sm:min-h-7 px-3 sm:px-2.5 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReel(r.id)}
                          aria-label={confirming ? `Confirm delete ${r.title}` : `Delete ${r.title}`}
                          className={`inline-flex items-center justify-center rounded-full border text-[11px] font-semibold cursor-pointer ${
                            confirming
                              ? 'min-h-10 sm:min-h-7 px-2.5 bg-[var(--danger)] text-white border-transparent'
                              : 'min-w-10 min-h-10 sm:min-w-7 sm:min-h-7 bg-[var(--bg-elevated)] border-hairline text-[var(--danger)]'
                          }`}
                        >
                          {confirming ? 'Confirm?' : <Trash size={12} weight="bold" aria-hidden="true" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              ref={reelFormRef}
              onSubmit={handleSaveReel}
              className="surface-card rounded-[20px] p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm text-primary">
                  {editingReelId ? `Editing: ${editingReelId}` : 'Create New Reel'}
                </h2>
                {editingReelId && (
                  <button
                    type="button"
                    onClick={startCreateReel}
                    className="text-[11px] font-medium text-accent hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="reel-id" className="block text-[11px] font-medium text-secondary mb-1">
                  Reel ID
                </label>
                <input
                  id="reel-id"
                  type="text"
                  readOnly={Boolean(editingReelId)}
                  value={reelForm.id}
                  onChange={(e) => setReelForm({ ...reelForm, id: e.target.value })}
                  placeholder="reel-12"
                  className={`field-input w-full h-10 sm:h-8 px-3 rounded-xl font-mono-code text-base sm:text-xs ${
                    editingReelId ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                  required
                />
              </div>

              <div>
                <label htmlFor="reel-title" className="block text-[11px] font-medium text-secondary mb-1">
                  Reel Title
                </label>
                <input
                  id="reel-title"
                  type="text"
                  value={reelForm.title}
                  onChange={(e) => setReelForm({ ...reelForm, title: e.target.value })}
                  placeholder="Clipip Trial Reels Playbook"
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="reel-tag" className="block text-[11px] font-medium text-secondary mb-1">
                    Tag
                  </label>
                  <input
                    id="reel-tag"
                    type="text"
                    value={reelForm.tag}
                    onChange={(e) => setReelForm({ ...reelForm, tag: e.target.value })}
                    placeholder="AI Prompt"
                    className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="reel-metric" className="block text-[11px] font-medium text-secondary mb-1">
                    Metric Label
                  </label>
                  <input
                    id="reel-metric"
                    type="text"
                    value={reelForm.metric}
                    onChange={(e) => setReelForm({ ...reelForm, metric: e.target.value })}
                    placeholder="Setup guide"
                    className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reel-href" className="block text-[11px] font-medium text-secondary mb-1">
                  Instagram Reel Link
                </label>
                <input
                  id="reel-href"
                  type="url"
                  value={reelForm.href}
                  onChange={(e) => setReelForm({ ...reelForm, href: e.target.value })}
                  placeholder="https://www.instagram.com/reel/..."
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl text-base sm:text-xs"
                />
              </div>

              <div>
                <label htmlFor="reel-guide" className="block text-[11px] font-medium text-secondary mb-1">
                  Linked Setup Guide / Project
                </label>
                <select
                  id="reel-guide"
                  value={reelForm.guideId}
                  onChange={(e) => setReelForm({ ...reelForm, guideId: e.target.value })}
                  className="field-input w-full h-10 sm:h-8 px-2.5 rounded-xl text-base sm:text-xs"
                >
                  <option value="">None</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--surface-muted)] border border-hairline text-xs sm:text-[11px] cursor-pointer">
                  <CloudArrowUp size={12} weight="bold" aria-hidden="true" />
                  <span>Upload .mp4</span>
                  <input
                    type="file"
                    accept="video/mp4"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadFile(e.target, {
                        scope: 'public',
                        folder: 'reels',
                        onDone: (res) => setReelForm((prev) => ({ ...prev, videoUrl: res.publicUrl })),
                        onError: (msg) => setReelNotice({ ok: false, message: msg }),
                      })
                    }
                  />
                </label>
                <label className="inline-flex items-center gap-1 min-h-10 sm:min-h-8 px-3 rounded-full bg-[var(--surface-muted)] border border-hairline text-xs sm:text-[11px] cursor-pointer">
                  <CloudArrowUp size={12} weight="bold" aria-hidden="true" />
                  <span>Upload .jpg Poster</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadFile(e.target, {
                        scope: 'public',
                        folder: 'reels',
                        onDone: (res) => setReelForm((prev) => ({ ...prev, posterUrl: res.publicUrl })),
                        onError: (msg) => setReelNotice({ ok: false, message: msg }),
                      })
                    }
                  />
                </label>
              </div>

              <div>
                <label htmlFor="reel-video" className="block text-[11px] font-medium text-secondary mb-1">
                  Video URL
                </label>
                <input
                  id="reel-video"
                  type="text"
                  value={reelForm.videoUrl}
                  onChange={(e) => setReelForm({ ...reelForm, videoUrl: e.target.value })}
                  placeholder="/reels/reel-12.mp4 or /api/assets?..."
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl font-mono-code text-base sm:text-[11px]"
                />
              </div>

              <div>
                <label htmlFor="reel-poster" className="block text-[11px] font-medium text-secondary mb-1">
                  Poster Image URL
                </label>
                <input
                  id="reel-poster"
                  type="text"
                  value={reelForm.posterUrl}
                  onChange={(e) => setReelForm({ ...reelForm, posterUrl: e.target.value })}
                  placeholder="/reels/reel-12.jpg or /api/assets?..."
                  className="field-input w-full h-10 sm:h-8 px-3 rounded-xl font-mono-code text-base sm:text-[11px]"
                />
              </div>

              <label className="inline-flex items-center gap-1.5 min-h-9 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(reelForm.isLatest)}
                  onChange={(e) => setReelForm({ ...reelForm, isLatest: e.target.checked })}
                />
                <span>Pin as Latest Reel</span>
              </label>

              {reelNotice && (
                <div
                  role={reelNotice.ok ? 'status' : 'alert'}
                  className={`rounded-xl px-3 py-2 text-xs ${
                    reelNotice.ok
                      ? 'bg-[var(--success-soft)] text-[var(--success)]'
                      : 'bg-red-50 text-[var(--danger)] border border-red-200'
                  }`}
                >
                  {reelNotice.message}
                </div>
              )}

              <button
                type="submit"
                disabled={busyAction === 'save-reel'}
                className="w-full h-11 sm:h-9 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
              >
                {busyAction === 'save-reel'
                  ? 'Saving...'
                  : editingReelId
                    ? 'Update Reel in D1'
                    : 'Save Reel to D1'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: Backend Health Matrix */}
        {tab === 'health' && (
          <div className="surface-card rounded-[20px] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {healthItems.map(([label, ok]) => (
              <div key={label} className="surface-inset rounded-xl px-3 py-2.5 flex items-center justify-between">
                <span className="text-xs text-primary font-medium">{label}</span>
                {ok ? (
                  <CheckCircle size={16} weight="fill" className="text-[var(--success)] shrink-0" aria-hidden="true" />
                ) : (
                  <WarningCircle size={16} weight="fill" className="text-[var(--ongoing)] shrink-0" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
