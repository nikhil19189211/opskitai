import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useDeferredValue,
  useCallback,
  lazy,
  Suspense,
} from 'react';
import { Stack, MagnifyingGlass, Sparkle, CheckCircle, EnvelopeSimple, X } from '@phosphor-icons/react';
import { CATALOG_ITEMS, CATEGORIES, REEL_HIGHLIGHTS } from './data/catalog';
import {
  getInitialCurrencyState,
  detectVisitorCurrency,
  detectCurrencyFromEdge,
  hasManualCurrencyOverride,
  saveCurrencyOverride,
} from './utils/currency';
import { getSafeExternalUrl } from './utils/url';
import Header from './components/Header';
import Hero from './components/Hero';
import ReelStrip from './components/ReelStrip';
import CatalogCard from './components/CatalogCard';
import ItemDetailPage from './components/ItemDetailPage';
import Footer from './components/Footer';

const AdminPanel = lazy(() => import('./components/AdminPanel'));
const CheckoutModal = lazy(() => import('./components/CheckoutModal'));

const SITE_ORIGIN = 'https://opskitai.pages.dev';
const DEFAULT_TITLE = 'OpsKitAI — Resources, Setup Guides & Projects';
const DEFAULT_DESCRIPTION =
  'Explore real project folder trees, follow copy-paste setup guides, grab free projects, and buy production-ready projects by @opskitai.';
const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1';

function getPaymentBannerFromLocation() {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const hashQueryIndex = window.location.hash.indexOf('?');
  const hashParams =
    hashQueryIndex >= 0
      ? new URLSearchParams(window.location.hash.slice(hashQueryIndex + 1))
      : null;

  const status = searchParams.get('payment') || hashParams?.get('payment');
  if (status !== 'success') return null;

  return {
    itemTitle: searchParams.get('item') || hashParams?.get('item') || '',
    orderId: searchParams.get('order') || hashParams?.get('order') || '',
  };
}

function isAdminLocation() {
  if (typeof window === 'undefined') return false;
  const cleanPath = window.location.pathname.replace(/\/+$/g, '') || '/';
  return cleanPath === '/admin' || window.location.hash === '#/admin';
}

function getItemIdFromLocation() {
  if (typeof window === 'undefined') return null;
  const hashMatch = window.location.hash.match(/^#\/item\/([^/?#]+)/);
  if (hashMatch) return decodeURIComponent(hashMatch[1]);
  const pathMatch = window.location.pathname.match(/^\/item\/([^/?#]+)/);
  return pathMatch ? decodeURIComponent(pathMatch[1]) : null;
}

export default function App() {
  const [currencyState, setCurrencyState] = useState(getInitialCurrencyState);
  const [isAdminRoute, setIsAdminRoute] = useState(isAdminLocation);
  const [activeItemId, setActiveItemId] = useState(getItemIdFromLocation);
  const [catalogItems, setCatalogItems] = useState(CATALOG_ITEMS);
  const [reelHighlights, setReelHighlights] = useState(REEL_HIGHLIGHTS);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [priceFilter, setPriceFilter] = useState('all');
  const [onlyLatest, setOnlyLatest] = useState(false);
  const [activeTag, setActiveTag] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);

  const handleSelectCategory = (category) => {
    setActiveCategory(category);
    setActiveTag('All');
  };

  const [checkoutModalItem, setCheckoutModalItem] = useState(null);
  const [paymentBanner, setPaymentBanner] = useState(getPaymentBannerFromLocation);
  const [toastMsg, setToastMsg] = useState('');

  const searchInputRef = useRef(null);
  const filterBarRef = useRef(null);
  const tabRefs = useRef({});
  const [pillStyle, setPillStyle] = useState({ left: 0, top: 0, width: 0, height: 0, opacity: 0 });
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  }, []);

  // Refine currency via Cloudflare Edge `/api/currency` when no manual choice exists
  useEffect(() => {
    if (hasManualCurrencyOverride()) return;
    const controller = new AbortController();
    detectCurrencyFromEdge(controller.signal).then((edgeState) => {
      if (edgeState && !hasManualCurrencyOverride()) {
        setCurrencyState(edgeState);
      }
    });
    return () => controller.abort();
  }, []);

  const loadLiveCatalog = useCallback(async (signal) => {
    try {
      const res = await fetch('/api/catalog', {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return;
      const data = await res.json();
      if (Array.isArray(data?.items) && data.items.length > 0) {
        setCatalogItems(data.items);
      }
      if (Array.isArray(data?.reels) && data.reels.length > 0) {
        setReelHighlights(data.reels);
      }
    } catch {
      // Fallback silently to static catalog during local vite dev
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadLiveCatalog(controller.signal);
    return () => controller.abort();
  }, [loadLiveCatalog]);

  // Normalize legacy `#/item/<id>` hash URLs cleanly and sync Back/Forward navigation
  useEffect(() => {
    const legacyMatch = window.location.hash.match(/^#\/item\/([^/?#]+)/);
    if (legacyMatch) {
      window.history.replaceState({}, '', `/item/${encodeURIComponent(decodeURIComponent(legacyMatch[1]))}`);
    }

    function handleRouteChange() {
      const adminActive = isAdminLocation();
      const nextId = adminActive ? null : getItemIdFromLocation();
      setIsAdminRoute(adminActive);
      setActiveItemId(nextId);
      if (nextId) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  const activeDetailItem = useMemo(
    () => (activeItemId ? catalogItems.find((i) => i.id === activeItemId) || null : null),
    [activeItemId, catalogItems]
  );

  // Sync title, description, canonical URL, and noindex state on client route changes
  useEffect(() => {
    const setMetaContent = (selector, value) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute('content', value);
    };
    const canonicalEl = document.querySelector('link[rel="canonical"]');

    if (isAdminRoute) {
      document.title = 'Admin — OpsKitAI';
      setMetaContent('meta[name="robots"]', 'noindex, nofollow');
      if (canonicalEl) canonicalEl.setAttribute('href', `${SITE_ORIGIN}/admin`);
    } else if (activeItemId && activeDetailItem) {
      const pageUrl = `${SITE_ORIGIN}/item/${encodeURIComponent(activeDetailItem.id)}`;
      document.title = `${activeDetailItem.title} — OpsKitAI`;
      setMetaContent('meta[name="description"]', activeDetailItem.summary || DEFAULT_DESCRIPTION);
      setMetaContent('meta[name="robots"]', DEFAULT_ROBOTS);
      if (canonicalEl) canonicalEl.setAttribute('href', pageUrl);
    } else if (activeItemId) {
      document.title = 'Item Not Found — OpsKitAI';
      setMetaContent('meta[name="robots"]', 'noindex, nofollow');
      if (canonicalEl) canonicalEl.setAttribute('href', `${SITE_ORIGIN}/`);
    } else {
      document.title = DEFAULT_TITLE;
      setMetaContent('meta[name="description"]', DEFAULT_DESCRIPTION);
      setMetaContent('meta[name="robots"]', DEFAULT_ROBOTS);
      if (canonicalEl) canonicalEl.setAttribute('href', `${SITE_ORIGIN}/`);
    }
  }, [isAdminRoute, activeItemId, activeDetailItem]);

  const navigateToItem = useCallback((itemId) => {
    const targetPath = `/item/${encodeURIComponent(itemId)}`;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({ itemId }, '', targetPath);
    }
    setIsAdminRoute(false);
    setActiveItemId(itemId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateHome = useCallback(() => {
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    setActiveItemId(null);
  }, []);

  const updatePill = useCallback(() => {
    const activeBtn = tabRefs.current[activeCategory];
    const bar = filterBarRef.current;
    if (!activeBtn || !bar) return;
    setPillStyle({
      left: activeBtn.offsetLeft,
      top: activeBtn.offsetTop,
      width: activeBtn.offsetWidth,
      height: activeBtn.offsetHeight,
      opacity: 1,
    });
  }, [activeCategory]);

  useLayoutEffect(() => {
    if (activeItemId) return;
    updatePill();
  }, [activeCategory, activeItemId, updatePill]);

  useEffect(() => {
    if (activeItemId) return;
    const bar = filterBarRef.current;
    if (!bar) return;
    const ro = new ResizeObserver(updatePill);
    ro.observe(bar);
    window.addEventListener('resize', updatePill);
    document.fonts?.ready?.then(updatePill);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updatePill);
    };
  }, [activeItemId, updatePill]);

  const stats = useMemo(() => {
    return {
      guides: catalogItems.filter((i) =>
        ['Guide', 'Prompt', 'Resources', 'Setup Guides'].includes(i.category)
      ).length,
      github: catalogItems.filter((i) => i.category === 'Github').length,
      projects: catalogItems.filter((i) =>
        ['Project', 'Free Project', 'Paid Project'].includes(i.category)
      ).length,
    };
  }, [catalogItems]);

  const categoryItems = useMemo(() => {
    return catalogItems.filter((item) => item.category === activeCategory);
  }, [catalogItems, activeCategory]);

  const availableTags = useMemo(() => {
    const counts = new Map();
    for (const item of categoryItems) {
      for (const tag of item.stack || []) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 7)
      .map(([tag]) => tag);
  }, [categoryItems]);

  const filteredItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return categoryItems.filter((item) => {
      if (priceFilter !== 'all' && item.pricingType !== priceFilter) return false;
      if (onlyLatest && !item.isLatest) return false;
      if (activeTag !== 'All' && !(item.stack || []).includes(activeTag)) return false;
      if (!q) return true;

      const haystack = [item.title, item.summary, item.category, ...(item.stack || [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryItems, priceFilter, onlyLatest, activeTag, deferredSearch]);

  const hasActiveFilters =
    priceFilter !== 'all' || onlyLatest || activeTag !== 'All' || searchQuery.trim() !== '';

  const resetFilters = () => {
    setPriceFilter('all');
    setOnlyLatest(false);
    setActiveTag('All');
    setSearchQuery('');
  };

  function handleSelectCurrency(code) {
    saveCurrencyOverride(code);
    setCurrencyState({ code, source: 'manual' });
    showToast(`Currency switched to ${code}`);
  }

  function handleResetAutoCurrency() {
    saveCurrencyOverride(null);
    const detected = detectVisitorCurrency();
    setCurrencyState(detected);
    detectCurrencyFromEdge().then((edgeState) => {
      if (edgeState && !hasManualCurrencyOverride()) {
        setCurrencyState(edgeState);
        showToast(`Auto-detected location currency: ${edgeState.code}`);
      } else {
        showToast(`Auto-detected location currency: ${detected.code}`);
      }
    });
  }

  function triggerFreeDownload(item) {
    const safeUrl = getSafeExternalUrl(item.downloadUrl);
    if (safeUrl) {
      if (safeUrl.startsWith('/')) {
        const a = document.createElement('a');
        a.href = safeUrl;
        a.download = item.archiveName || safeUrl.split('/').pop() || 'opskitai-guide.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast(`Downloading ${a.download}`);
      } else {
        window.open(safeUrl, '_blank', 'noopener,noreferrer');
        showToast(`Starting download: ${item.archiveName}`);
      }
      return;
    }

    const lines = [
      `OpsKitAI (@opskitai) — Resource & Setup Playbook`,
      `================================================`,
      `Title: ${item.title}`,
      `Archive: ${item.archiveName} (${item.fileSize})`,
      ``,
      `Summary:`,
      `${item.summary || ''}`,
      ``,
      ...(item.overview?.length ? [`Overview:`, ...item.overview, ``] : []),
      ...(item.highlights?.length
        ? [`Highlights:`, ...item.highlights.map((h) => `* ${h}`), ``]
        : []),
      ...(item.fileTree?.length ? [`Folder Structure:`, ...item.fileTree, ``] : []),
      ...(item.guide?.steps?.length
        ? [
            `Setup Steps:`,
            ...item.guide.steps.map(
              (s) => `- ${s.title}\n  ${s.note || ''}${s.command ? `\n${s.command}` : ''}`
            ),
            ``,
          ]
        : []),
      ...(item.prompts?.length
        ? [
            `Copy-Paste Prompts & Code:`,
            ...item.prompts.map((p) => `--- ${p.title} ---\n${p.content}\n`),
          ]
        : []),
      ...(item.tables?.length
        ? [
            `Reference Tables:`,
            ...item.tables.map(
              (t) =>
                `[${t.title}]\n${t.headers.join(' | ')}\n${t.rows.map((r) => r.join(' | ')).join('\n')}\n`
            ),
          ]
        : []),
      ...(item.checklists?.length
        ? [
            `Checklists & Rules:`,
            ...item.checklists.map(
              (c) => `[${c.title}]\n${c.items.map((x) => `- ${x}`).join('\n')}\n`
            ),
          ]
        : []),
      ...(item.links?.length
        ? [`Official Links:`, ...item.links.map((l) => `- ${l.label}: ${l.url}`), ``]
        : []),
      `Note: Attach your hosted .zip URL via 'downloadUrl' in src/data/catalog.js.`,
    ];

    const downloadFilename = item.archiveName?.endsWith('.txt')
      ? item.archiveName
      : `${item.id}-playbook.txt`;

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloading ${downloadFilename}`);
  }

  function handleBuyOrDownload(item) {
    if (item.pricingType === 'free') {
      triggerFreeDownload(item);
      return;
    }
    setCheckoutModalItem(item);
  }

  function handleSelectHighlight(highlight) {
    const targetItem = catalogItems.find((i) => i.id === highlight.catalogId);
    if (targetItem) {
      navigateToItem(targetItem.id);
    } else {
      const safeHref = getSafeExternalUrl(highlight.href);
      if (safeHref) {
        window.open(safeHref, '_blank', 'noopener,noreferrer');
      }
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        currencyState={currencyState}
        onSelectCurrency={handleSelectCurrency}
        onResetAutoCurrency={handleResetAutoCurrency}
        onFocusSearch={() => {
          navigateHome();
          setTimeout(() => {
            document.getElementById('projectsSection')?.scrollIntoView({ behavior: 'smooth' });
            searchInputRef.current?.focus();
          }, 80);
        }}
        onResetFilters={() => {
          navigateHome();
          handleSelectCategory(CATEGORIES[0]);
          resetFilters();
        }}
      />

      <main className="flex-1">
        {paymentBanner && (
          <div className="pt-4 px-4 sm:px-6 lg:px-8">
            <div className="max-w-[1260px] mx-auto surface-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border border-[var(--success)]/30 bg-[var(--success-soft)]/50">
              <div className="flex items-center gap-2.5 min-w-0">
                <EnvelopeSimple className="w-4 h-4 text-[var(--success)] shrink-0" weight="bold" aria-hidden="true" />
                <p className="text-[11px] sm:text-xs text-primary">
                  Payment confirmed{paymentBanner.itemTitle ? ` for ${paymentBanner.itemTitle}` : ''}. Check your email for your download link
                  {paymentBanner.orderId ? ` (Order ID: ${paymentBanner.orderId})` : ''}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentBanner(null)}
                aria-label="Dismiss payment notice"
                className="w-6 h-6 rounded-full hover:bg-black/10 inline-flex items-center justify-center text-secondary shrink-0 cursor-pointer"
              >
                <X size={12} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {isAdminRoute ? (
          <Suspense
            fallback={
              <div className="py-16 text-center text-xs text-muted">Loading Admin Workspace...</div>
            }
          >
            <AdminPanel
              onBackToSite={navigateHome}
              onCatalogUpdated={() => loadLiveCatalog()}
              onNotify={showToast}
            />
          </Suspense>
        ) : activeItemId ? (
          <ItemDetailPage
            item={activeDetailItem}
            allItems={catalogItems}
            currencyCode={currencyState.code}
            onBack={navigateHome}
            onSelectItem={navigateToItem}
            onBuyOrDownload={handleBuyOrDownload}
            onNotify={showToast}
          />
        ) : (
          <>
            <Hero
              stats={stats}
              onExploreClick={() => {
                document.getElementById('projectsSection')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <ReelStrip
              reels={reelHighlights}
              onSelectHighlight={handleSelectHighlight}
              onOpenGuide={navigateToItem}
            />

            {/* Main Catalog Section */}
            <section
              id="projectsSection"
              className="relative pt-5 pb-6 sm:pt-12 sm:pb-12 px-4 sm:px-6 lg:px-8"
            >
              <div className="max-w-[1260px] mx-auto">
                {/* Section Title Pill & Count */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-sm max-w-full">
                    <Stack className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] text-[#FB923C] shrink-0" weight="bold" aria-hidden="true" />
                    <h2 className="font-display text-xs sm:text-base font-bold tracking-[-0.02em] truncate">
                      Resources, Guides &amp; Projects
                    </h2>
                  </div>

                  <div className="font-mono-code tabular-nums text-[10px] sm:text-[11px] text-muted shrink-0">
                    {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
                  </div>
                </div>

                {/* Unified Section Tabs, Search & Per-Section Sub-Filters */}
                <div className="surface-card rounded-2xl p-2 sm:p-2.5 mb-5 sm:mb-7">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2 border-b border-hairline">
                    <div
                      ref={filterBarRef}
                      role="tablist"
                      aria-label="Filter catalog by section"
                      className="relative flex flex-wrap items-center gap-1 sm:gap-1.5"
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          transform: `translate(${pillStyle.left}px, ${pillStyle.top}px)`,
                          width: `${pillStyle.width}px`,
                          height: `${pillStyle.height}px`,
                          opacity: pillStyle.opacity,
                        }}
                        className="absolute top-0 left-0 rounded-full bg-[var(--accent)] pointer-events-none transition-all duration-200 ease-out"
                      />

                      {CATEGORIES.map((category) => {
                        const isActive = activeCategory === category;
                        return (
                          <button
                            key={category}
                            ref={(el) => {
                              tabRefs.current[category] = el;
                            }}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => handleSelectCategory(category)}
                            className={`filter-tab relative z-10 h-7 sm:h-8 px-2.5 sm:px-3.5 text-[11px] sm:text-xs whitespace-nowrap cursor-pointer shrink-0 border ${
                              isActive
                                ? 'active border-transparent'
                                : 'bg-[var(--bg)]/80 border-hairline sm:bg-transparent sm:border-transparent'
                            }`}
                          >
                            {category}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full lg:w-60 shrink-0">
                      <MagnifyingGlass
                        className="w-3.5 h-3.5 text-accent/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        weight="bold"
                        aria-hidden="true"
                      />
                      <input
                        ref={searchInputRef}
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Search projects, stack, or setup guides"
                        placeholder="Search stack or guide..."
                        className="field-input w-full h-8 pl-8 pr-3 rounded-full text-xs"
                      />
                    </div>
                  </div>

                  {/* Per-Section Sub-Filters (Pricing Track, Latest, Section Stack Tags) */}
                  <div
                    role="group"
                    aria-label={`Filters for ${activeCategory}`}
                    className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2"
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="surface-inset inline-flex items-center p-0.5 rounded-full gap-0.5">
                        {[
                          { id: 'all', label: 'All' },
                          { id: 'free', label: 'Free' },
                          { id: 'paid', label: 'Paid' },
                        ].map((opt) => {
                          const active = priceFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setPriceFilter(opt.id)}
                              aria-pressed={active}
                              className={`h-7 px-2.5 sm:px-3 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-xs font-semibold'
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
                        onClick={() => setOnlyLatest((v) => !v)}
                        aria-pressed={onlyLatest}
                        className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                          onlyLatest
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent shadow-xs font-semibold'
                            : 'bg-[var(--surface)] text-secondary border-hairline hover:border-[var(--border-strong)] hover:text-primary'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            onlyLatest ? 'bg-[var(--accent-ink)]' : 'bg-[var(--accent)]'
                          }`}
                        />
                        Latest
                      </button>

                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="sm:hidden ml-auto h-7 px-2.5 rounded-full text-[11px] font-semibold text-accent hover:bg-[var(--accent-soft)] whitespace-nowrap transition-colors cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    {availableTags.length > 0 && (
                      <>
                        <span
                          aria-hidden="true"
                          className="hidden sm:inline-block h-4 w-px bg-[var(--border)] shrink-0"
                        />

                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap min-w-0 flex-1 py-0.5">
                          <span className="hidden md:inline font-mono-code text-[10px] uppercase tracking-wider text-muted mr-0.5 shrink-0">
                            Stack:
                          </span>
                          {availableTags.map((tag) => {
                            const active = activeTag === tag;
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setActiveTag(active ? 'All' : tag)}
                                aria-pressed={active}
                                className={`h-7 px-2.5 rounded-full font-mono-code text-[10px] sm:text-[11px] whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--accent-soft)] text-accent border-[var(--accent)]/40 font-semibold'
                                    : 'bg-[var(--bg)] text-secondary border-hairline hover:border-[var(--border-strong)] hover:text-primary'
                                }`}
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="hidden sm:inline-flex items-center h-7 px-2.5 rounded-full text-[11px] font-semibold text-accent hover:bg-[var(--accent-soft)] whitespace-nowrap shrink-0 transition-colors cursor-pointer ml-auto"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Spacious Catalog Grid */}
                {filteredItems.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-7">
                    {filteredItems.map((item) => (
                      <CatalogCard
                        key={item.id}
                        item={item}
                        currencyCode={currencyState.code}
                        onOpenDetail={navigateToItem}
                        onBuyOrDownload={handleBuyOrDownload}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="surface-card rounded-[16px] sm:rounded-[20px] p-6 sm:p-8 text-center max-w-md mx-auto">
                    <Sparkle className="w-5 h-5 sm:w-6 sm:h-6 text-accent mx-auto mb-2" weight="duotone" aria-hidden="true" />
                    <h3 className="font-display font-bold text-xs sm:text-sm text-primary">
                      {!hasActiveFilters
                        ? `No ${activeCategory} added yet`
                        : 'No matching items found'}
                    </h3>
                    <p className="mt-1 text-[11px] sm:text-xs text-secondary">
                      {!hasActiveFilters
                        ? `New drops are added regularly — check back soon or explore ${CATEGORIES[0]}.`
                        : `Try clearing your filters inside ${activeCategory} or switch sections.`}
                    </p>
                    {(hasActiveFilters || activeCategory !== CATEGORIES[0]) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (hasActiveFilters) {
                            resetFilters();
                          } else {
                            handleSelectCategory(CATEGORIES[0]);
                          }
                        }}
                        className="mt-3 inline-flex items-center h-7 sm:h-8 px-3.5 sm:px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] sm:text-xs font-semibold cursor-pointer"
                      >
                        {hasActiveFilters ? 'Reset Filters' : `Browse ${CATEGORIES[0]}`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />

      {checkoutModalItem && (
        <Suspense fallback={null}>
          <CheckoutModal
            item={checkoutModalItem}
            currencyCode={currencyState.code}
            onClose={() => setCheckoutModalItem(null)}
            onNotify={showToast}
          />
        </Suspense>
      )}

      {/* Live Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 sm:inset-x-auto sm:right-5 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-full bg-[var(--text-primary)] text-[var(--bg-elevated)] text-xs font-medium shadow-xl max-w-sm mx-auto sm:mx-0 animate-panel"
        >
          <CheckCircle size={14} weight="fill" className="text-[#4ADE80] shrink-0" aria-hidden="true" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
