import { useState, useRef, useEffect } from 'react';
import {
  MagnifyingGlass,
  FolderSimpleLock,
  GlobeHemisphereWest,
  CaretDown,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '../data/catalog';
import { SUPPORTED_CURRENCIES } from '../utils/currency';

export default function Header({
  currencyState,
  onSelectCurrency,
  onResetAutoCurrency,
  vaultCount,
  onOpenVault,
  onFocusSearch,
  onResetFilters,
}) {
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCurrencyOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setCurrencyOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const activeCurrency = SUPPORTED_CURRENCIES[currencyState.code] || SUPPORTED_CURRENCIES.USD;

  return (
    <header className="sticky top-0 z-40 pt-[max(0.65rem,env(safe-area-inset-top))] sm:pt-3.5 px-3 sm:px-6 lg:px-8 pointer-events-none">
      <div className="site-header max-w-[1260px] mx-auto h-11 sm:h-12 px-2.5 sm:px-4 rounded-full flex items-center justify-between gap-2 pointer-events-auto">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onResetFilters();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="group inline-flex items-center gap-2 min-h-9 shrink-0 rounded-full pr-1"
        >
          <img
            src="/opskitai-avatar.jpg"
            alt="OpsKitAI logo"
            className="w-7 h-7 rounded-full object-cover border border-[var(--border-strong)] shadow-xs group-hover:scale-105 transition-transform duration-200 shrink-0"
          />
          <span className="font-display font-bold text-[16px] sm:text-[18px] tracking-[-0.02em] leading-none text-primary">
            OpsKit<span className="text-accent">AI</span>
          </span>
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono-code bg-[var(--surface-muted)] text-muted border border-hairline">
            {SITE_CONFIG.handle}
          </span>
        </a>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Auto-location currency selector */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setCurrencyOpen((prev) => !prev)}
              aria-expanded={currencyOpen}
              aria-haspopup="menu"
              aria-label={`Currency: ${activeCurrency.code} (${currencyState.source})`}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-[11px] font-medium text-primary border border-hairline transition-colors cursor-pointer"
            >
              <GlobeHemisphereWest size={13} className="text-accent shrink-0" aria-hidden="true" />
              <span className="font-mono-code font-medium">
                {activeCurrency.symbol} {activeCurrency.code}
              </span>
              {currencyState.source === 'auto' && (
                <span className="hidden sm:inline text-[9px] uppercase tracking-wider px-1.5 rounded-full bg-[var(--bg-elevated)] text-muted border border-hairline">
                  Auto
                </span>
              )}
              <CaretDown size={10} className="text-muted shrink-0" aria-hidden="true" />
            </button>

            {currencyOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-44 max-w-[calc(100vw-1.5rem)] surface-panel rounded-2xl p-1.5 z-50 animate-panel"
              >
                <div className="px-2.5 py-1 text-[10px] font-mono-code text-muted border-b border-hairline mb-1">
                  Location Currency
                </div>
                {Object.values(SUPPORTED_CURRENCIES).map((cur) => {
                  const selected = cur.code === currencyState.code;
                  return (
                    <button
                      key={cur.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        onSelectCurrency(cur.code);
                        setCurrencyOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-accent font-semibold'
                          : 'text-primary hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <span>
                        {cur.symbol} {cur.code}
                      </span>
                      {selected && <span className="text-[10px] font-mono-code">Active</span>}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    onResetAutoCurrency();
                    setCurrencyOpen(false);
                  }}
                  className="w-full mt-1 pt-1.5 border-t border-hairline text-left px-2.5 py-1.5 rounded-xl text-[11px] text-muted hover:text-accent hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                  Reset to Auto-detect
                </button>
              </div>
            )}
          </div>

          {/* Search button */}
          <button
            type="button"
            onClick={onFocusSearch}
            aria-label="Search projects and guides"
            className="hidden min-[380px]:inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline transition-colors cursor-pointer"
          >
            <MagnifyingGlass size={14} weight="bold" aria-hidden="true" />
          </button>

          {/* Vault / Downloads drawer trigger */}
          <button
            type="button"
            onClick={onOpenVault}
            aria-label={`Open Vault (${vaultCount} items)`}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-full bg-[var(--text-primary)] hover:bg-[var(--accent)] text-[var(--bg-elevated)] text-[11px] font-medium transition-colors cursor-pointer shrink-0"
          >
            <FolderSimpleLock size={13} weight="bold" aria-hidden="true" />
            <span className="hidden min-[350px]:inline">Vault</span>
            <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-[var(--bg-elevated)]/20 text-[10px] font-mono-code tabular-nums">
              {vaultCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
