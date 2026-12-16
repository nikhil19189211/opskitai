import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useMemo,
  useDeferredValue,
  useCallback,
} from 'react';
import { Stack, MagnifyingGlass, Sparkle, CheckCircle } from '@phosphor-icons/react';
import { CATALOG_ITEMS, CATEGORIES } from './data/catalog';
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
import CheckoutModal from './components/CheckoutModal';
import VaultDrawer from './components/VaultDrawer';
import TokenRecovery from './components/TokenRecovery';
import Footer from './components/Footer';

const VAULT_STORAGE_KEY = 'opskitai_vault_entries_v1';

function loadSavedVault() {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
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
  const [activeItemId, setActiveItemId] = useState(getItemIdFromLocation);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);

  const [vaultEntries, setVaultEntries] = useState(loadSavedVault);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [checkoutModalItem, setCheckoutModalItem] = useState(null);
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

  // Sync browser Back/Forward & hash navigation
  useEffect(() => {
    function handleRouteChange() {
      const nextId = getItemIdFromLocation();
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
    () => (activeItemId ? CATALOG_ITEMS.find((i) => i.id === activeItemId) || null : null),
    [activeItemId]
  );

  // Update page title for current view
  useEffect(() => {
    if (activeItemId && activeDetailItem) {
      document.title = `${activeDetailItem.title} — OpsKitAI`;
    } else if (activeItemId) {
      document.title = `Not Found — OpsKitAI`;
    } else {
      document.title = 'OpsKitAI — Resources, Setup Guides & College Projects';
    }
  }, [activeItemId, activeDetailItem]);

  useEffect(() => {
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vaultEntries));
    } catch {
      // Ignore storage failures
    }
  }, [vaultEntries]);

  const navigateToItem = useCallback((itemId) => {
    window.location.hash = `/item/${encodeURIComponent(itemId)}`;
    setActiveItemId(itemId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateHome = useCallback(() => {
    if (window.location.hash) {
      window.location.hash = '/';
    }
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
    const activeBtn = tabRefs.current[activeCategory];
    if (activeBtn && window.innerWidth < 1024) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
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
      completed: CATALOG_ITEMS.filter((i) => i.status === 'completed').length,
      ongoing: CATALOG_ITEMS.filter((i) => i.status === 'ongoing').length,
      guides: CATALOG_ITEMS.filter((i) => Boolean(i.guide)).length,
    };
  }, []);

  const filteredItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return CATALOG_ITEMS.filter((item) => {
      let matchesCat = true;
      if (activeCategory === 'Completed') {
        matchesCat = item.status === 'completed';
      } else if (activeCategory === 'Ongoing') {
        matchesCat = item.status === 'ongoing';
      } else if (activeCategory !== 'All') {
        matchesCat = item.category === activeCategory;
      }

      if (!matchesCat) return false;
      if (!q) return true;

      const haystack = [item.title, item.summary, item.category, item.status, ...item.stack]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeCategory, deferredSearch]);

  const unlockedIds = useMemo(() => new Set(vaultEntries.map((e) => e.id)), [vaultEntries]);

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

  function unlockItemInVault(item, token, email = '', paidLabel = 'Free') {
    setVaultEntries((prev) => {
      const next = {
        id: item.id,
        title: item.title,
        archiveName: item.archiveName,
        fileSize: item.fileSize,
        downloadUrl: item.downloadUrl || '',
        receiptToken: token,
        email,
        paidLabel,
        unlockedAt: new Date().toISOString(),
      };
      const existingIdx = prev.findIndex((p) => p.id === item.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = next;
        return copy;
      }
      return [next, ...prev];
    });
  }

  function triggerBundleDownload(entry) {
    const safeUrl = getSafeExternalUrl(entry.downloadUrl);
    if (safeUrl) {
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
      showToast(`Starting download: ${entry.archiveName}`);
      return;
    }

    const catalogItem = CATALOG_ITEMS.find((i) => i.id === entry.id);
    const lines = [
      `OpsKitAI (@opskitai) — Resource Bundle Manifest`,
      `================================================`,
      `Project: ${entry.title}`,
      `Archive: ${entry.archiveName} (${entry.fileSize})`,
      `Receipt Token: ${entry.receiptToken}`,
      ``,
      `Summary:`,
      `${catalogItem?.summary || ''}`,
      ``,
      `Folder Structure:`,
      ...(catalogItem?.fileTree || []),
      ``,
      `Setup Steps:`,
      ...(catalogItem?.guide?.steps || []).map(
        (s) => `- ${s.title}\n  ${s.note || ''}\n  $ ${s.command || ''}`
      ),
      ``,
      `Note: Attach your hosted .zip URL via 'downloadUrl' in src/data/catalog.js.`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entry.id}-manifest.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded manifest for ${entry.title}`);
  }

  function handleBuyOrDownload(item) {
    if (item.pricingType === 'free') {
      const token = `FREE-${item.id.slice(0, 6).toUpperCase()}-${Date.now()
        .toString(36)
        .slice(-4)
        .toUpperCase()}`;
      unlockItemInVault(item, token, '', 'Free');
      setVaultOpen(true);
      showToast(`${item.title} added to Vault`);
      return;
    }
    setCheckoutModalItem(item);
  }

  function handleSelectHighlight(highlight) {
    const targetItem = CATALOG_ITEMS.find((i) => i.id === highlight.catalogId);
    if (targetItem) {
      navigateToItem(targetItem.id);
    } else {
      const safeHref = getSafeExternalUrl(highlight.href);
      if (safeHref) {
        window.open(safeHref, '_blank', 'noopener,noreferrer');
      }
    }
  }

  function handleRecoverToken(cleanedToken) {
    const existing = vaultEntries.find((e) => e.receiptToken === cleanedToken);
    if (existing) {
      setVaultOpen(true);
      showToast(`Recovered ${existing.title}`);
      return { ok: true };
    }
    return {
      ok: false,
      message: 'Token not found in this browser vault. Connect a backend verifier to recover across devices.',
    };
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        currencyState={currencyState}
        onSelectCurrency={handleSelectCurrency}
        onResetAutoCurrency={handleResetAutoCurrency}
        vaultCount={vaultEntries.length}
        onOpenVault={() => setVaultOpen(true)}
        onFocusSearch={() => {
          navigateHome();
          setTimeout(() => {
            document.getElementById('projectsSection')?.scrollIntoView({ behavior: 'smooth' });
            searchInputRef.current?.focus();
          }, 80);
        }}
        onResetFilters={() => {
          navigateHome();
          setActiveCategory('All');
          setSearchQuery('');
        }}
      />

      <main className="flex-1">
        {activeItemId ? (
          <ItemDetailPage
            item={activeDetailItem}
            currencyCode={currencyState.code}
            isUnlocked={Boolean(activeDetailItem && unlockedIds.has(activeDetailItem.id))}
            onBack={navigateHome}
            onSelectItem={navigateToItem}
            onBuyOrDownload={handleBuyOrDownload}
            onOpenVault={() => setVaultOpen(true)}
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

            <ReelStrip onSelectHighlight={handleSelectHighlight} />

            {/* Main Catalog Section */}
            <section
              id="projectsSection"
              className="relative pt-8 pb-8 sm:pt-12 sm:pb-12 px-4 sm:px-6 lg:px-8"
            >
              <div className="max-w-[1260px] mx-auto">
                {/* Section Title Pill & Count */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-sm max-w-full">
                    <Stack size={15} weight="bold" className="text-[#FB923C] shrink-0" aria-hidden="true" />
                    <h2 className="font-display text-sm sm:text-base font-bold tracking-[-0.02em] truncate">
                      Resources, Guides &amp; Projects
                    </h2>
                  </div>

                  <div className="font-mono-code tabular-nums text-[11px] text-muted shrink-0">
                    {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
                  </div>
                </div>

                {/* Sleek Filter & Search Toolbar */}
                <div className="surface-card rounded-2xl lg:rounded-full p-1.5 sm:p-2 mb-7 flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                  <div
                    ref={filterBarRef}
                    role="tablist"
                    aria-label="Filter catalog by category or build status"
                    className="relative flex flex-nowrap lg:flex-wrap items-center gap-1 overflow-x-auto lg:overflow-visible no-scrollbar touch-pan-x pb-0.5 lg:pb-0"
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
                          onClick={() => setActiveCategory(category)}
                          className={`filter-tab relative z-10 h-8 px-3 text-[11px] sm:text-xs whitespace-nowrap cursor-pointer shrink-0 ${
                            isActive ? 'active' : ''
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full lg:w-60 shrink-0">
                    <MagnifyingGlass
                      size={14}
                      weight="bold"
                      className="text-accent/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      aria-label="Search projects, stack, or setup guides"
                      placeholder="Search stack or guide..."
                      className="field-input w-full h-9 sm:h-8 pl-8.5 pr-3.5 rounded-full text-base sm:text-xs"
                    />
                  </div>
                </div>

                {/* Spacious Catalog Grid */}
                {filteredItems.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
                    {filteredItems.map((item) => (
                      <CatalogCard
                        key={item.id}
                        item={item}
                        currencyCode={currencyState.code}
                        isUnlocked={unlockedIds.has(item.id)}
                        onOpenDetail={navigateToItem}
                        onBuyOrDownload={handleBuyOrDownload}
                        onOpenVault={() => setVaultOpen(true)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="surface-card rounded-[20px] p-8 text-center max-w-md mx-auto">
                    <Sparkle size={24} weight="duotone" className="text-accent mx-auto mb-2" aria-hidden="true" />
                    <h3 className="font-display font-bold text-sm text-primary">
                      No matching projects or guides
                    </h3>
                    <p className="mt-1 text-xs text-secondary">
                      Try clearing your search or switching back to All categories.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory('All');
                        setSearchQuery('');
                      }}
                      className="mt-3.5 inline-flex items-center h-8 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                )}
              </div>
            </section>

            <TokenRecovery onRecoverToken={handleRecoverToken} />
          </>
        )}
      </main>

      <Footer />

      <CheckoutModal
        item={checkoutModalItem}
        currencyCode={currencyState.code}
        onClose={() => setCheckoutModalItem(null)}
        onSuccessUnlock={(item, token, email, paidLabel) => {
          unlockItemInVault(item, token, email, paidLabel);
          showToast(`${item.title} unlocked in Vault`);
        }}
      />

      <VaultDrawer
        open={vaultOpen}
        entries={vaultEntries}
        onClose={() => setVaultOpen(false)}
        onDownloadEntry={triggerBundleDownload}
        onCopyToken={async (token) => {
          try {
            await navigator.clipboard.writeText(token);
            showToast('Receipt token copied');
          } catch {
            showToast('Copy failed');
          }
        }}
        onRemoveEntry={(id) => {
          setVaultEntries((prev) => prev.filter((e) => e.id !== id));
          showToast('Removed from Vault');
        }}
      />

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
