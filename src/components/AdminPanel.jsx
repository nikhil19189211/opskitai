import { useCallback, useEffect, useState } from 'react';
import {
  ArrowClockwise,
  ArrowLeft,
  ChartBar,
  FilmSlate,
  LockKey,
  Package,
  Plus,
  Receipt,
  SignOut,
  SlidersHorizontal,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  EMPTY_ANALYTICS,
  EMPTY_PRODUCT,
  EMPTY_REEL,
  MAX_UPLOAD_BYTES,
  PRODUCT_CATEGORIES,
} from './admin/adminConstants';
import AdminAnalytics from './admin/AdminAnalytics';
import AdminConfirmDialog from './admin/AdminConfirmDialog';
import AdminLogin from './admin/AdminLogin';
import AdminOrders from './admin/AdminOrders';
import AdminProductDrawer from './admin/AdminProductDrawer';
import AdminProductsView from './admin/AdminProductsView';
import AdminReelDrawer from './admin/AdminReelDrawer';
import AdminReelsView from './admin/AdminReelsView';
import AdminSystemOps from './admin/AdminSystemOps';

const VALID_TABS = new Set(['analytics', 'orders', 'products', 'reels', 'system']);

function getInitialTabFromLocation() {
  if (typeof window === 'undefined') return 'analytics';
  const params = new URLSearchParams(window.location.search);
  const candidate = params.get('tab') || '';
  return VALID_TABS.has(candidate) ? candidate : 'analytics';
}

export default function AdminPanel({ onBackToSite, onCatalogUpdated, onNotify }) {
  const [authState, setAuthState] = useState({ loading: true, authenticated: false, authConfigured: true });
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState(getInitialTabFromLocation);
  const [loadingData, setLoadingData] = useState(false);
  const [products, setProducts] = useState([]);
  const [reels, setReels] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    totalOrders: 0,
    inrRevenue: 0,
    usdRevenue: 0,
    otherRevenueByCurrency: {},
    failedEmails: 0,
  });
  const [analytics, setAnalytics] = useState(EMPTY_ANALYTICS);
  const [analyticsRange, setAnalyticsRange] = useState('30d');
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [health, setHealth] = useState({});
  const [dataSource, setDataSource] = useState('static');

  const [productQuery, setProductQuery] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('All');
  const [productPriceFilter, setProductPriceFilter] = useState('all');
  const [reelQuery, setReelQuery] = useState('');

  const [productDrawerOpen, setProductDrawerOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productDraft, setProductDraft] = useState(EMPTY_PRODUCT);
  const [productNotice, setProductNotice] = useState(null);

  const [reelDrawerOpen, setReelDrawerOpen] = useState(false);
  const [editingReelId, setEditingReelId] = useState(null);
  const [reelDraft, setReelDraft] = useState(EMPTY_REEL);
  const [reelNotice, setReelNotice] = useState(null);

  const [orderActionNotice, setOrderActionNotice] = useState(null);
  const [seoSyncResult, setSeoSyncResult] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  const selectTab = useCallback((nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    setTab(nextTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.pathname = '/admin';
      url.hash = '';
      url.searchParams.set('tab', nextTab);
      window.history.pushState({}, '', `${url.pathname}${url.search}`);
    }
  }, []);

  useEffect(() => {
    function onPopState() {
      setTab(getInitialTabFromLocation());
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const labels = {
      analytics: 'Analytics',
      orders: 'Orders',
      products: 'Products',
      reels: 'Reels',
      system: 'System & Ops',
    };
    document.title = `${labels[tab] || 'Admin'} — OpsKitAI Admin`;
  }, [tab]);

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
      setStats(
        data.stats || {
          totalOrders: 0,
          inrRevenue: 0,
          usdRevenue: 0,
          otherRevenueByCurrency: {},
          failedEmails: 0,
        }
      );
      setAnalytics(data.analytics || EMPTY_ANALYTICS);
      setHealth(data.health || {});
      setDataSource(data.source || 'static');
    } catch {
      onNotify?.('Admin API unavailable (run via Wrangler Pages or Cloudflare)');
    } finally {
      setLoadingData(false);
    }
  }, [onNotify]);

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

  async function handleLogin(passwordValue, resetInput) {
    setLoginError('');
    setBusyAction('login');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: passwordValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || 'Invalid password or admin secret missing.');
        return;
      }
      resetInput?.();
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
    setProductDrawerOpen(false);
    setReelDrawerOpen(false);
    setAuthState({ loading: false, authenticated: false, authConfigured: true });
  }

  async function executeSeedCatalog() {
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
      setConfirmDialog(null);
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
    setSeoSyncResult(null);
    try {
      const res = await fetch('/api/admin/seo-sync', { method: 'POST', credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'IndexNow sync failed');
      const msg = `IndexNow synced ${data.submitted} URLs (HTTP ${data.status})`;
      setSeoSyncResult({ ok: data.ok !== false, message: msg });
      onNotify?.(msg);
    } catch (err) {
      const msg = err.message || 'IndexNow sync failed';
      setSeoSyncResult({ ok: false, message: msg });
      onNotify?.(msg);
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

  function openCreateProduct() {
    setEditingProductId(null);
    setProductNotice(null);
    setProductDraft({
      ...EMPTY_PRODUCT,
      category:
        productCategoryFilter !== 'All' && PRODUCT_CATEGORIES.includes(productCategoryFilter)
          ? productCategoryFilter
          : PRODUCT_CATEGORIES[0],
    });
    setProductDrawerOpen(true);
  }

  function openEditProduct(p) {
    setEditingProductId(p.id);
    const hasValidCategory = PRODUCT_CATEGORIES.includes(p.category);
    setProductNotice(
      hasValidCategory
        ? null
        : {
            ok: false,
            message: `Legacy category "${p.category}" mapped to "${PRODUCT_CATEGORIES[0]}". Confirm target section and save.`,
          }
    );
    setProductDraft({
      ...EMPTY_PRODUCT,
      ...p,
      category: hasValidCategory ? p.category : PRODUCT_CATEGORIES[0],
      statusBadge: p.statusBadge || (p.isLatest ? 'Latest' : ''),
      thumbnailUrl: p.thumbnailUrl || '',
      stackText: (p.stack || []).join(', '),
    });
    setProductDrawerOpen(true);
  }

  function closeProductDrawer(isDirty) {
    if (!isDirty) {
      setProductDrawerOpen(false);
      return;
    }
    setConfirmDialog({
      title: 'Discard unsaved product changes?',
      message: 'You have edited fields in this product that have not been saved to Cloudflare D1.',
      confirmLabel: 'Discard Changes',
      cancelLabel: 'Keep Editing',
      tone: 'warning',
      onConfirm: () => {
        setConfirmDialog(null);
        setProductDrawerOpen(false);
      },
    });
  }

  async function handleSaveProduct(formPayload) {
    setProductNotice(null);
    setBusyAction('save-product');
    try {
      const stack = String(formPayload.stackText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const isLatest = formPayload.statusBadge === 'Latest';

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...formPayload, stack, isLatest }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product');

      onNotify?.(`Saved "${data.id}" to D1`);
      setProductDrawerOpen(false);
      setEditingProductId(null);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      const msg = err.message || 'Save failed';
      setProductNotice({ ok: false, message: msg });
    } finally {
      setBusyAction('');
    }
  }

  function requestDeleteProduct(p) {
    setConfirmDialog({
      title: `Delete "${p.title}"?`,
      message: `This removes "${p.id}" from the storefront and admin catalog. Existing orders remain in D1.`,
      confirmLabel: 'Delete Product',
      cancelLabel: 'Keep Product',
      tone: 'danger',
      onConfirm: async () => {
        setBusyAction(`del-prod-${p.id}`);
        try {
          const res = await fetch(`/api/admin/products?id=${encodeURIComponent(p.id)}`, {
            method: 'DELETE',
            credentials: 'include',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Delete failed');
          if (editingProductId === p.id) {
            setProductDrawerOpen(false);
            setEditingProductId(null);
          }
          setConfirmDialog(null);
          onNotify?.(`Deleted ${p.id}`);
          await loadWorkspace();
          onCatalogUpdated?.();
        } catch (err) {
          setConfirmDialog(null);
          onNotify?.(err.message || 'Delete failed');
        } finally {
          setBusyAction('');
        }
      },
    });
  }

  function openCreateReel() {
    setEditingReelId(null);
    setReelNotice(null);
    setReelDraft(EMPTY_REEL);
    setReelDrawerOpen(true);
  }

  function openEditReel(r) {
    setEditingReelId(r.id);
    setReelNotice(null);
    setReelDraft({ ...EMPTY_REEL, ...r });
    setReelDrawerOpen(true);
  }

  function closeReelDrawer(isDirty) {
    if (!isDirty) {
      setReelDrawerOpen(false);
      return;
    }
    setConfirmDialog({
      title: 'Discard unsaved reel changes?',
      message: 'You have edited fields in this reel that have not been saved to Cloudflare D1.',
      confirmLabel: 'Discard Changes',
      cancelLabel: 'Keep Editing',
      tone: 'warning',
      onConfirm: () => {
        setConfirmDialog(null);
        setReelDrawerOpen(false);
      },
    });
  }

  async function handleSaveReel(formPayload) {
    setBusyAction('save-reel');
    setReelNotice(null);
    try {
      const res = await fetch('/api/admin/reels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save reel');

      onNotify?.(`Saved reel "${data.id}"`);
      setReelDrawerOpen(false);
      setEditingReelId(null);
      await loadWorkspace();
      onCatalogUpdated?.();
    } catch (err) {
      setReelNotice({ ok: false, message: err.message || 'Save failed' });
    } finally {
      setBusyAction('');
    }
  }

  function requestDeleteReel(r) {
    setConfirmDialog({
      title: `Delete "${r.title}"?`,
      message: `This removes reel "${r.id}" from the storefront 3D showcase carousel.`,
      confirmLabel: 'Delete Reel',
      cancelLabel: 'Keep Reel',
      tone: 'danger',
      onConfirm: async () => {
        setBusyAction(`del-reel-${r.id}`);
        try {
          const res = await fetch(`/api/admin/reels?id=${encodeURIComponent(r.id)}`, {
            method: 'DELETE',
            credentials: 'include',
          });
          if (!res.ok) throw new Error('Delete failed');
          if (editingReelId === r.id) {
            setReelDrawerOpen(false);
            setEditingReelId(null);
          }
          setConfirmDialog(null);
          onNotify?.(`Deleted reel ${r.id}`);
          await loadWorkspace();
          onCatalogUpdated?.();
        } catch (err) {
          setConfirmDialog(null);
          onNotify?.(err.message || 'Delete failed');
        } finally {
          setBusyAction('');
        }
      },
    });
  }

  async function handleResendOrder(orderId) {
    setBusyAction(`resend-${orderId}`);
    setOrderActionNotice(null);
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Resend failed');
      const msg = `Fresh download link emailed to ${data.email} for ${orderId}.`;
      setOrderActionNotice({ ok: true, message: msg });
      onNotify?.(msg);
      await loadWorkspace();
    } catch (err) {
      setOrderActionNotice({ ok: false, message: err.message || 'Resend failed.' });
    } finally {
      setBusyAction('');
    }
  }

  if (authState.loading) {
    return (
      <div className="admin-shell min-h-dvh flex items-center justify-center p-6">
        <div
          className="w-8 h-8 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin"
          aria-label="Checking admin session"
        />
      </div>
    );
  }

  if (!authState.authenticated) {
    return (
      <AdminLogin
        authConfigured={authState.authConfigured}
        busy={busyAction === 'login'}
        error={loginError}
        onClearError={() => setLoginError('')}
        onSubmit={handleLogin}
        onBackToSite={onBackToSite}
      />
    );
  }

  const missingHealthCount = [
    health.d1Database,
    health.r2Bucket,
    health.downloadSigner,
    health.dedicatedAdminSecret,
    health.emailProvider ?? health.resendEmail,
    health.razorpay,
    health.razorpayApi,
    health.dodoPayments,
    health.dodoApi,
  ].filter((ok) => !ok).length;

  const navItems = [
    { id: 'analytics', label: 'Analytics', icon: ChartBar },
    { id: 'orders', label: 'Orders', count: stats.totalOrders || orders.length, icon: Receipt },
    { id: 'products', label: 'Products', count: products.length, icon: Package },
    { id: 'reels', label: 'Reels', count: reels.length, icon: FilmSlate },
    {
      id: 'system',
      label: 'System & Ops',
      badge: missingHealthCount > 0 ? missingHealthCount : null,
      icon: SlidersHorizontal,
    },
  ];

  const activeNavMeta = navItems.find((n) => n.id === tab) || navItems[0];

  return (
    <div className="admin-shell min-h-dvh flex flex-col lg:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-[var(--admin-surface)] border-r border-[var(--admin-border)] sticky top-0 h-dvh">
        <div className="px-4 py-4 border-b border-[var(--admin-border)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-display font-bold text-sm text-primary">
              <LockKey size={15} weight="bold" className="text-[var(--admin-accent-text)]" aria-hidden="true" />
              <span>OpsKitAI Admin</span>
            </div>
            <div className="font-mono-code text-[11px] text-secondary mt-0.5">source: {dataSource}</div>
          </div>
        </div>

        <nav aria-label="Admin sections" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 min-h-10 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--admin-accent-text)] font-semibold'
                    : 'text-secondary hover:text-primary hover:bg-[var(--admin-subtle)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon size={16} weight="bold" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="font-mono-code text-[11px] text-secondary tabular-nums">{item.count}</span>
                )}
                {item.badge && (
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] font-mono-code font-semibold bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--admin-border)] space-y-1.5">
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full flex items-center gap-2 min-h-9 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer"
          >
            <ArrowLeft size={14} weight="bold" aria-hidden="true" />
            <span>Back to Storefront</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 min-h-9 px-3 rounded-lg bg-[var(--text-primary)] hover:opacity-90 text-[var(--bg-elevated)] text-xs font-medium cursor-pointer"
          >
            <SignOut size={14} weight="bold" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Workspace Header */}
        <div className="sticky top-0 z-30 bg-[var(--admin-surface)]/95 backdrop-blur-xs border-b border-[var(--admin-border)] px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBackToSite}
                aria-label="Back to storefront"
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-primary cursor-pointer"
              >
                <ArrowLeft size={15} weight="bold" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display font-bold text-base sm:text-lg text-primary truncate">
                  {activeNavMeta.label}
                </h1>
                <div className="lg:hidden font-mono-code text-[11px] text-secondary">
                  OpsKitAI · {dataSource}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loadingData}
                aria-busy={loadingData}
                onClick={loadWorkspace}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer disabled:opacity-50"
              >
                <ArrowClockwise
                  size={14}
                  weight="bold"
                  className={loadingData ? 'animate-spin motion-reduce:animate-none' : ''}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{loadingData ? 'Refreshing...' : 'Refresh'}</span>
              </button>

              {tab === 'products' && (
                <button
                  type="button"
                  onClick={openCreateProduct}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  <Plus size={14} weight="bold" aria-hidden="true" />
                  <span>New Product</span>
                </button>
              )}

              {tab === 'reels' && (
                <button
                  type="button"
                  onClick={openCreateReel}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  <Plus size={14} weight="bold" aria-hidden="true" />
                  <span>New Reel</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="lg:hidden inline-flex items-center gap-1 min-h-9 px-3 rounded-lg bg-[var(--text-primary)] text-[var(--bg-elevated)] text-xs font-medium cursor-pointer"
              >
                <SignOut size={14} weight="bold" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Nav */}
          <nav
            aria-label="Admin sections mobile"
            className="lg:hidden max-w-6xl mx-auto mt-2.5 pt-2.5 border-t border-[var(--admin-border)] flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => selectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent font-semibold'
                      : 'bg-[var(--admin-surface)] text-secondary border-[var(--admin-border)]'
                  }`}
                >
                  <Icon size={14} weight="bold" aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono-code text-[11px] opacity-85">({item.count})</span>
                  )}
                  {item.badge && (
                    <span
                      className={`px-1.5 rounded-full text-[11px] font-mono-code font-semibold ${
                        active
                          ? 'bg-[var(--bg-elevated)] text-[var(--admin-accent-text)]'
                          : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Workspace Body */}
        <div className="flex-1 p-4 sm:p-6">
          <div className="max-w-6xl mx-auto space-y-5">
            {stats.failedEmails > 0 && (
              <div
                role="alert"
                className="rounded-xl p-3.5 bg-[var(--admin-danger-soft)] border border-red-200 text-[var(--admin-danger-text)] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <WarningCircle size={16} weight="fill" aria-hidden="true" />
                  <span>
                    {stats.failedEmails} paid order{stats.failedEmails > 1 ? 's have' : ' has'} an unsent or failed
                    delivery email.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => selectTab('orders')}
                  className="min-h-8 px-3 rounded-lg bg-[var(--admin-surface)] border border-red-300 text-xs font-semibold text-[var(--admin-danger-text)] hover:bg-red-50 cursor-pointer"
                >
                  Review Orders
                </button>
              </div>
            )}

            {tab === 'analytics' && (
              <AdminAnalytics
                analytics={analytics}
                analyticsRange={analyticsRange}
                loadingAnalytics={loadingAnalytics}
                stats={stats}
                products={products}
                reels={reels}
                orders={orders}
                onChangeRange={handleChangeAnalyticsRange}
                onGoToOrders={() => selectTab('orders')}
                onEditProductById={(id) => {
                  const target = products.find((p) => p.id === id);
                  if (target) {
                    selectTab('products');
                    openEditProduct(target);
                  }
                }}
              />
            )}

            {tab === 'orders' && (
              <AdminOrders
                orders={orders}
                totalOrdersCount={stats.totalOrders}
                loadingData={loadingData}
                busyAction={busyAction}
                orderActionNotice={orderActionNotice}
                onClearNotice={() => setOrderActionNotice(null)}
                onResendOrder={handleResendOrder}
              />
            )}

            {tab === 'products' && (
              <AdminProductsView
                products={products}
                analyticsByItem={analytics?.byItem}
                categoryFilter={productCategoryFilter}
                onCategoryFilterChange={setProductCategoryFilter}
                onCreateProduct={openCreateProduct}
                onEditProduct={openEditProduct}
                onRequestDeleteProduct={requestDeleteProduct}
                searchQuery={productQuery}
                onSearchQueryChange={setProductQuery}
                priceFilter={productPriceFilter}
                onPriceFilterChange={setProductPriceFilter}
              />
            )}

            {tab === 'reels' && (
              <AdminReelsView
                reels={reels}
                products={products}
                reelQuery={reelQuery}
                onReelQueryChange={setReelQuery}
                onCreateReel={openCreateReel}
                onEditReel={openEditReel}
                onRequestDeleteReel={requestDeleteReel}
              />
            )}

            {tab === 'system' && (
              <AdminSystemOps
                health={health}
                busyAction={busyAction}
                seoSyncResult={seoSyncResult}
                onSeoSync={handleSeoSync}
                onRequestSeedD1={() =>
                  setConfirmDialog({
                    title: 'Seed static catalog defaults to D1?',
                    message:
                      'This imports all entries from src/data/catalog.js into D1 and overwrites any custom edits made to seeded IDs.',
                    confirmLabel: 'Seed D1 Defaults',
                    cancelLabel: 'Cancel',
                    tone: 'warning',
                    onConfirm: executeSeedCatalog,
                  })
                }
              />
            )}
          </div>
        </div>
      </div>

      <AdminProductDrawer
        open={productDrawerOpen}
        confirmOpen={Boolean(confirmDialog)}
        editingProductId={editingProductId}
        initialProduct={productDraft}
        existingProducts={products}
        busyAction={busyAction}
        serverNotice={productNotice}
        onClearServerNotice={() => setProductNotice(null)}
        onUploadFile={handleUploadFile}
        onSave={handleSaveProduct}
        onClose={closeProductDrawer}
      />

      <AdminReelDrawer
        open={reelDrawerOpen}
        confirmOpen={Boolean(confirmDialog)}
        editingReelId={editingReelId}
        initialReel={reelDraft}
        existingReels={reels}
        products={products}
        busyAction={busyAction}
        serverNotice={reelNotice}
        onClearServerNotice={() => setReelNotice(null)}
        onUploadFile={handleUploadFile}
        onSave={handleSaveReel}
        onClose={closeReelDrawer}
      />

      <AdminConfirmDialog
        open={Boolean(confirmDialog)}
        title={confirmDialog?.title || ''}
        message={confirmDialog?.message || ''}
        confirmLabel={confirmDialog?.confirmLabel}
        cancelLabel={confirmDialog?.cancelLabel}
        tone={confirmDialog?.tone}
        busy={Boolean(busyAction && (busyAction === 'seed' || busyAction.startsWith('del-')))}
        onConfirm={confirmDialog?.onConfirm}
        onCancel={() => {
          if (!busyAction) setConfirmDialog(null);
        }}
      />
    </div>
  );
}
