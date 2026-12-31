import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useDeferredValue,
  useCallback,
  lazy,
  Suspense,
} from 'react';
import {
  Stack,
  MagnifyingGlass,
  Sparkle,
  CheckCircle,
  EnvelopeSimple,
  X,
  CaretLeft,
  CaretRight,
  ShareNetwork,
} from '@phosphor-icons/react';
import { CATALOG_ITEMS, CATEGORIES, REEL_HIGHLIGHTS } from './data/catalog';
import {
  getInitialCurrencyState,
  detectVisitorCurrency,
  detectCurrencyFromEdge,
  hasManualCurrencyOverride,
  saveCurrencyOverride,
} from './utils/currency';
import { getSafeExternalUrl } from './utils/url';
import {
  buildCatalogUrl,
  getShareableFilterUrl,
  getShareableItemUrl,
  parseCatalogRoute,
} from './utils/catalogUrl';
import {
  trackPageViewOncePerSession,
  trackItemView,
  trackItemDownload,
  trackCheckoutOpen,
  trackReelClick,
} from './utils/analytics';
import Header from './components/Header';
import Hero from './components/Hero';
import ReelStrip from './components/ReelStrip';
import CatalogCard from './components/CatalogCard';
import Footer from './components/Footer';

const AdminPanel = lazy(() => import('./components/AdminPanel'));
const CheckoutModal = lazy(() => import('./components/CheckoutModal'));
const ItemDetailModal = lazy(() => import('./components/ItemDetailModal'));
const CatalogBot = lazy(() => import('./components/CatalogBot'));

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

function getInitialCatalogRoute() {
  if (typeof window === 'undefined') {
    return parseCatalogRoute({}, CATEGORIES);
  }
  return parseCatalogRoute(window.location, CATEGORIES);
}

export default function App() {
  const initialRouteRef = useRef(null);
  if (!initialRouteRef.current) {
    initialRouteRef.current = getInitialCatalogRoute();
  }
  const initialRoute = initialRouteRef.current;

  const [currencyState, setCurrencyState] = useState(getInitialCurrencyState);
  const [isAdminRoute, setIsAdminRoute] = useState(isAdminLocation);
  const [catalogItems, setCatalogItems] = useState(CATALOG_ITEMS);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [reelHighlights, setReelHighlights] = useState(REEL_HIGHLIGHTS);
  const [activeCategory, setActiveCategory] = useState(initialRoute.category);
  const [priceFilter, setPriceFilter] = useState(initialRoute.priceFilter);
  const [onlyLatest, setOnlyLatest] = useState(initialRoute.onlyLatest);
  const [searchQuery, setSearchQuery] = useState(initialRoute.searchQuery);
  const [selectedItemId, setSelectedItemId] = useState(initialRoute.itemId);
  const [botReady, setBotReady] = useState(false);
  const trackedRouteItemRef = useRef('');
  const deferredSearch = useDeferredValue(searchQuery);

  const handleSelectCategory = (category) => {
    setActiveCategory(category);
  };

  const [checkoutModalItem, setCheckoutModalItem] = useState(null);
  const [paymentBanner, setPaymentBanner] = useState(getPaymentBannerFromLocation);
  const [toastMsg, setToastMsg] = useState('');

  const searchInputRef = useRef(null);
  const filterBarRef = useRef(null);
  const tabRefs = useRef({});
  const catalogSectionRef = useRef(null);
  const cardsTrackRef = useRef(null);
  const scrollRafRef = useRef(0);
  const activeCardIdxRef = useRef(0);
  const [activeCardIdx, setActiveCardIdx] = useState(0);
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
    } finally {
      setCatalogLoaded(true);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadLiveCatalog(controller.signal);
    return () => controller.abort();
  }, [loadLiveCatalog]);

  useEffect(() => {
    if (!isAdminRoute) {
      trackPageViewOncePerSession();
    }
  }, [isAdminRoute]);

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return catalogItems.find((item) => item.id === selectedItemId) || null;
  }, [catalogItems, selectedItemId]);

  // Sync route state & meta tags on Back/Forward navigation
  useEffect(() => {
    function handleRouteChange() {
      const admin = isAdminLocation();
      setIsAdminRoute(admin);
      if (admin) return;
      const parsed = parseCatalogRoute(window.location, CATEGORIES);
      setSelectedItemId(parsed.itemId);
      if (!parsed.itemId || parsed.hasExplicitCategory) {
        setActiveCategory(parsed.category);
      }
      setPriceFilter(parsed.priceFilter);
      setOnlyLatest(parsed.onlyLatest);
      setSearchQuery(parsed.searchQuery);
    }
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  // Align category behind shared /item/<slug> link, track view once, and clear invalid slug after D1 load
  useEffect(() => {
    if (isAdminRoute || !selectedItemId) {
      trackedRouteItemRef.current = '';
      return;
    }
    if (selectedItem) {
      if (trackedRouteItemRef.current !== selectedItem.id) {
        trackedRouteItemRef.current = selectedItem.id;
        trackItemView(selectedItem.id);
      }
      if (selectedItem.category && CATEGORIES.includes(selectedItem.category)) {
        setActiveCategory(selectedItem.category);
      }
      return;
    }
    if (catalogLoaded) {
      setSelectedItemId('');
      const fallbackUrl = buildCatalogUrl(
        { category: activeCategory, priceFilter, onlyLatest, searchQuery },
        CATEGORIES[0]
      );
      window.history.replaceState({}, '', fallbackUrl);
    }
  }, [
    isAdminRoute,
    selectedItemId,
    selectedItem,
    catalogLoaded,
    activeCategory,
    priceFilter,
    onlyLatest,
    searchQuery,
  ]);

  // Keep filter URL query params synced whenever filters change on storefront
  useEffect(() => {
    if (isAdminRoute || selectedItemId) return;
    const nextUrl = buildCatalogUrl(
      {
        category: activeCategory,
        priceFilter,
        onlyLatest,
        searchQuery: deferredSearch,
      },
      CATEGORIES[0]
    );
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  }, [isAdminRoute, selectedItemId, activeCategory, priceFilter, onlyLatest, deferredSearch]);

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
    } else if (selectedItem) {
      document.title = `${selectedItem.title} — OpsKitAI`;
      setMetaContent(
        'meta[name="description"]',
        selectedItem.summary || DEFAULT_DESCRIPTION
      );
      setMetaContent('meta[name="robots"]', DEFAULT_ROBOTS);
      if (canonicalEl) {
        canonicalEl.setAttribute('href', `${SITE_ORIGIN}/item/${encodeURIComponent(selectedItem.id)}`);
      }
    } else {
      const filterTitle =
        activeCategory !== CATEGORIES[0]
          ? `${activeCategory} — OpsKitAI`
          : DEFAULT_TITLE;
      document.title = filterTitle;
      setMetaContent('meta[name="description"]', DEFAULT_DESCRIPTION);
      setMetaContent('meta[name="robots"]', DEFAULT_ROBOTS);
      const canonicalPath = buildCatalogUrl(
        { category: activeCategory, priceFilter, onlyLatest },
        CATEGORIES[0]
      );
      if (canonicalEl) canonicalEl.setAttribute('href', `${SITE_ORIGIN}${canonicalPath}`);
    }
  }, [isAdminRoute, selectedItem, activeCategory, priceFilter, onlyLatest]);

  const navigateHome = useCallback(() => {
    if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
      window.history.pushState({}, '', '/');
    }
    setSelectedItemId('');
    setIsAdminRoute(false);
  }, []);

  const openItemDetail = useCallback((item) => {
    if (!item?.id) return;
    if (item.category && CATEGORIES.includes(item.category)) {
      setActiveCategory(item.category);
    }
    setSelectedItemId(item.id);
    const nextUrl = buildCatalogUrl({ itemId: item.id }, CATEGORIES[0]);
    if (window.location.pathname !== nextUrl || window.location.search || window.location.hash) {
      window.history.pushState({}, '', nextUrl);
    }
  }, []);

  const closeItemDetail = useCallback(() => {
    setSelectedItemId('');
    const backUrl = buildCatalogUrl(
      {
        category: activeCategory,
        priceFilter,
        onlyLatest,
        searchQuery,
      },
      CATEGORIES[0]
    );
    window.history.pushState({}, '', backUrl);
  }, [activeCategory, priceFilter, onlyLatest, searchQuery]);

  const handleShareItem = useCallback(
    async (item) => {
      if (!item?.id) return false;
      const origin =
        typeof window !== 'undefined' ? window.location.origin : SITE_ORIGIN;
      const shareUrl = getShareableItemUrl(item.id, origin);
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: item.title,
            text: item.summary || item.title,
            url: shareUrl,
          });
          return true;
        } catch (err) {
          if (err?.name === 'AbortError') return false;
        }
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(`Link copied: ${shareUrl}`);
        return true;
      } catch {
        showToast(shareUrl);
        return false;
      }
    },
    [showToast]
  );

  const handleShareFilter = useCallback(async () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : SITE_ORIGIN;
    const shareUrl = getShareableFilterUrl(
      { category: activeCategory, priceFilter, onlyLatest, searchQuery },
      CATEGORIES[0],
      origin
    );
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`Filter link copied: ${shareUrl}`);
    } catch {
      showToast(shareUrl);
    }
  }, [activeCategory, priceFilter, onlyLatest, searchQuery, showToast]);

  useEffect(() => {
    if (isAdminRoute || botReady) return undefined;
    let idleId = 0;
    let timerId = 0;
    const activate = () => setBotReady(true);

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(activate, { timeout: 2600 });
    } else {
      timerId = window.setTimeout(activate, 1800);
    }

    window.addEventListener('pointerdown', activate, { once: true, passive: true });
    window.addEventListener('keydown', activate, { once: true, passive: true });
    return () => {
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId) window.clearTimeout(timerId);
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
    };
  }, [isAdminRoute, botReady]);

  const updatePill = useCallback(() => {
    const activeBtn = tabRefs.current[activeCategory];
    const bar = filterBarRef.current;
    if (!activeBtn || !bar) return;
    requestAnimationFrame(() => {
      setPillStyle({
        left: activeBtn.offsetLeft,
        top: activeBtn.offsetTop,
        width: activeBtn.offsetWidth,
        height: activeBtn.offsetHeight,
        opacity: 1,
      });
    });
  }, [activeCategory]);

  useEffect(() => {
    if (isAdminRoute) return;
    updatePill();
  }, [activeCategory, isAdminRoute, updatePill]);

  useEffect(() => {
    if (isAdminRoute) return;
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
  }, [isAdminRoute, updatePill]);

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

  const filteredItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return categoryItems.filter((item) => {
      if (priceFilter !== 'all' && item.pricingType !== priceFilter) return false;
      if (onlyLatest && !item.isLatest && item.statusBadge !== 'Latest') return false;
      if (!q) return true;

      const haystack = [item.title, item.summary, item.category, ...(item.stack || [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryItems, priceFilter, onlyLatest, deferredSearch]);

  const hasActiveFilters =
    priceFilter !== 'all' || onlyLatest || searchQuery.trim() !== '';

  const resetFilters = () => {
    setPriceFilter('all');
    setOnlyLatest(false);
    setSearchQuery('');
  };

  useEffect(() => {
    activeCardIdxRef.current = 0;
    setActiveCardIdx(0);
    if (cardsTrackRef.current) {
      cardsTrackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [activeCategory, priceFilter, onlyLatest, deferredSearch]);

  const handleCardsScroll = useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = 0;
      const track = cardsTrackRef.current;
      if (!track || !track.children.length) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      let closestIdx = 0;
      let closestDist = Infinity;
      for (let i = 0; i < track.children.length; i += 1) {
        const child = track.children[i];
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const dist = Math.abs(center - childCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }
      if (closestIdx !== activeCardIdxRef.current) {
        activeCardIdxRef.current = closestIdx;
        setActiveCardIdx(closestIdx);
      }
    });
  }, []);

  const scrollToCard = useCallback((idx) => {
    const track = cardsTrackRef.current;
    if (!track || !track.children.length) return;
    const clamped = Math.max(0, Math.min(idx, track.children.length - 1));
    const target = track.children[clamped];
    if (!target) return;
    const targetLeft = target.offsetLeft - (track.clientWidth - target.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    activeCardIdxRef.current = clamped;
    setActiveCardIdx(clamped);
  }, []);

  const handleBotNavigate = useCallback(
    (action) => {
      if (!action) return;
      if (action.type === 'reels') {
        document.getElementById('reelStripSection')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (action.type === 'reset') {
        setPriceFilter('all');
        setOnlyLatest(false);
        setSearchQuery('');
        return;
      }
      if (action.type === 'filter') {
        if (action.category) setActiveCategory(action.category);
        if (action.priceFilter !== undefined) setPriceFilter(action.priceFilter);
        if (action.onlyLatest !== undefined) setOnlyLatest(Boolean(action.onlyLatest));
        if (action.searchQuery !== undefined) setSearchQuery(action.searchQuery);
        document.getElementById('projectsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (action.type === 'item' && action.item) {
        const target = action.item;
        setPriceFilter('all');
        setOnlyLatest(false);
        setSearchQuery('');
        openItemDetail(target);
      }
    },
    [openItemDetail]
  );

  const handlePickRandomFromSection = useCallback(() => {
    const pool = filteredItems.length ? filteredItems : categoryItems;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const safePdf = pick.pricingType === 'free' ? getSafeExternalUrl(pick.downloadUrl) : null;
    if (safePdf) {
      window.open(safePdf, '_blank', 'noopener,noreferrer');
      showToast(`Bot picked: ${pick.title}`);
      return;
    }
    const idx = filteredItems.findIndex((i) => i.id === pick.id);
    if (idx >= 0) scrollToCard(idx);
    document.getElementById(`item-${pick.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`Bot picked: ${pick.title}`);
  }, [filteredItems, categoryItems, scrollToCard, showToast]);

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
    trackItemDownload(item.id);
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
    trackCheckoutOpen(item.id);
    setCheckoutModalItem(item);
  }

  function handleOpenGuideFromReel(guideId) {
    const target = catalogItems.find((i) => i.id === guideId);
    if (!target) {
      showToast('Guide not found');
      return;
    }
    setPriceFilter('all');
    setOnlyLatest(false);
    openItemDetail(target);
  }

  function handleSelectHighlight(highlight) {
    if (highlight.guideId && !highlight.href) {
      handleOpenGuideFromReel(highlight.guideId);
      return;
    }
    trackReelClick(highlight.id);
    const safeHref = getSafeExternalUrl(highlight.href);
    if (safeHref) {
      window.open(safeHref, '_blank', 'noopener,noreferrer');
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {!isAdminRoute && (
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
            setPriceFilter('all');
            setOnlyLatest(true);
            setSearchQuery('');
          }}
        />
      )}

      <main className="flex-1">
        {!isAdminRoute && paymentBanner && (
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
              onOpenGuide={handleOpenGuideFromReel}
            />

            {/* Main Catalog Section */}
            <section
              ref={catalogSectionRef}
              id="projectsSection"
              className="relative overflow-x-clip pt-5 pb-6 sm:pt-12 sm:pb-12 px-4 sm:px-6 lg:px-8"
            >
              {botReady && (
                <Suspense fallback={null}>
                  <CatalogBot
                    containerRef={catalogSectionRef}
                    catalogItems={catalogItems}
                    activeCategory={activeCategory}
                    itemCount={filteredItems.length}
                    hasActiveFilters={hasActiveFilters}
                    onPickRandomItem={handlePickRandomFromSection}
                    onGuideNavigate={handleBotNavigate}
                  />
                </Suspense>
              )}
              <div className="max-w-[1260px] mx-auto">
                {/* Section Title Pill & Count */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-sm max-w-full">
                    <Stack className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] text-[#FB923C] shrink-0" weight="bold" aria-hidden="true" />
                    <h2 className="font-display text-xs sm:text-base font-bold tracking-[-0.02em] truncate">
                      Resources, Guides &amp; Projects
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleShareFilter}
                      aria-label={`Copy shareable link for ${activeCategory} filter`}
                      className="inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-[11px] font-medium text-secondary hover:text-accent border border-hairline transition-colors cursor-pointer"
                    >
                      <ShareNetwork size={12} weight="bold" aria-hidden="true" />
                      <span>Copy Filter Link</span>
                    </button>
                    <div className="font-mono-code tabular-nums text-[10px] sm:text-[11px] text-muted shrink-0">
                      {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
                    </div>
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
                        className="absolute top-0 left-0 rounded-full bg-[var(--accent)] pointer-events-none transition-[transform,width,height,opacity] duration-200 ease-out"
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
                            className={`filter-tab relative z-10 min-h-8 sm:min-h-9 px-3 sm:px-3.5 text-xs whitespace-nowrap cursor-pointer shrink-0 border ${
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

                  {/* Per-Section Sub-Filters (All, Free, Paid, Latest) */}
                  <div
                    role="group"
                    aria-label={`Filters for ${activeCategory}`}
                    className="pt-2 flex flex-wrap items-center justify-between gap-2"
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
                              className={`min-h-8 px-3 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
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
                        className={`inline-flex items-center gap-1.5 min-h-8 px-3 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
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
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="min-h-8 px-3 rounded-full text-xs font-semibold text-accent hover:bg-[var(--accent-soft)] whitespace-nowrap transition-colors cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobile Horizontal Slider (<sm) + Desktop Grid (sm+) */}
                {filteredItems.length > 0 ? (
                  <>
                    <div
                      ref={cardsTrackRef}
                      onScroll={handleCardsScroll}
                      className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 no-scrollbar scroll-smooth sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-7"
                    >
                      {filteredItems.map((item) => (
                        <CatalogCard
                          key={item.id}
                          item={item}
                          currencyCode={currencyState.code}
                          onBuyOrDownload={handleBuyOrDownload}
                          onViewPdf={(viewed) => trackItemView(viewed.id)}
                          onOpenDetail={openItemDetail}
                          onShareItem={handleShareItem}
                          className="shrink-0 w-[85%] max-w-[330px] snap-center sm:w-auto sm:max-w-none sm:snap-none"
                        />
                      ))}
                    </div>

                    {filteredItems.length > 1 && (
                      <div className="sm:hidden mt-3 flex items-center justify-between gap-2 px-0.5">
                        <div className="flex items-center gap-0.5" role="group" aria-label="Card slide indicator">
                          {filteredItems.map((item, idx) => {
                            const isCurrent = idx === activeCardIdx;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => scrollToCard(idx)}
                                aria-label={`Go to card ${idx + 1}: ${item.title}`}
                                aria-current={isCurrent ? 'true' : undefined}
                                className="min-w-6 min-h-6 inline-flex items-center justify-center cursor-pointer"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`block h-1.5 w-3.5 rounded-full transition-transform duration-200 ${
                                    isCurrent
                                      ? 'bg-[var(--accent)] scale-x-100 opacity-100'
                                      : 'bg-[var(--border-strong)] scale-x-50 opacity-60'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-code text-[10px] text-muted tabular-nums mr-1">
                            {activeCardIdx + 1} / {filteredItems.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => scrollToCard(activeCardIdx - 1)}
                            disabled={activeCardIdx === 0}
                            aria-label="Previous card"
                            className="w-8 h-8 rounded-full surface-card inline-flex items-center justify-center text-primary disabled:opacity-40 cursor-pointer"
                          >
                            <CaretLeft size={13} weight="bold" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollToCard(activeCardIdx + 1)}
                            disabled={activeCardIdx >= filteredItems.length - 1}
                            aria-label="Next card"
                            className="w-8 h-8 rounded-full surface-card inline-flex items-center justify-center text-primary disabled:opacity-40 cursor-pointer"
                          >
                            <CaretRight size={13} weight="bold" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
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
                        className="mt-3 inline-flex items-center h-8 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                      >
                        {hasActiveFilters
                          ? onlyLatest && priceFilter === 'all' && !searchQuery.trim()
                            ? `Show All ${activeCategory}`
                            : 'Reset Filters'
                          : `Browse ${CATEGORIES[0]}`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {!isAdminRoute && <Footer />}

      {selectedItem && (
        <Suspense fallback={null}>
          <ItemDetailModal
            item={selectedItem}
            currencyCode={currencyState.code}
            paused={Boolean(checkoutModalItem)}
            onClose={closeItemDetail}
            onBuyOrDownload={handleBuyOrDownload}
            onViewPdf={(viewed) => trackItemView(viewed.id)}
            onNotify={showToast}
          />
        </Suspense>
      )}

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
