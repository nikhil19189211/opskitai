import { useEffect, useRef, useState } from 'react';
import {
  ArrowSquareOut,
  Check,
  CheckCircle,
  Copy,
  DownloadSimple,
  Eye,
  FilePdf,
  FolderOpen,
  ShareNetwork,
  ShoppingBagOpen,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { resolveItemPrice } from '../utils/currency';
import { getShareableItemUrl } from '../utils/catalogUrl';
import { getSafeExternalUrl } from '../utils/url';

export default function ItemDetailModal({
  item,
  currencyCode,
  paused = false,
  onClose,
  onBuyOrDownload,
  onViewPdf,
  onNotify,
}) {
  const [copiedKey, setCopiedKey] = useState('');
  const [failedThumb, setFailedThumb] = useState('');
  const closeBtnRef = useRef(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  });

  useEffect(() => {
    if (!item) return undefined;
    setCopiedKey('');
    const prevFocused = document.activeElement;
    const timer = setTimeout(() => {
      if (!pausedRef.current) closeBtnRef.current?.focus();
    }, 0);

    function handleKeyDown(e) {
      if (pausedRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [item, onClose]);

  if (!item) return null;

  const isPaid = item.pricingType === 'paid';
  const price = resolveItemPrice(item, currencyCode);
  const safePdfUrl = !isPaid ? getSafeExternalUrl(item.downloadUrl) : null;
  const safeDemoUrl = getSafeExternalUrl(item.demoUrl);
  const rawThumbSrc = getSafeExternalUrl(item.thumbnailUrl) || '';
  const thumbSrc = rawThumbSrc && failedThumb !== rawThumbSrc ? rawThumbSrc : '';
  const statusLabel =
    String(item.statusBadge || '').trim() || (item.isLatest ? 'Latest' : '');
  const shareUrl = getShareableItemUrl(
    item.id,
    typeof window !== 'undefined' ? window.location.origin : 'https://opskitai.pages.dev'
  );

  async function copyText(key, text, toastLabel) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
      onNotify?.(toastLabel);
    } catch {
      onNotify?.('Could not copy automatically — copy URL from address bar.');
    }
  }

  async function handleShare() {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: item.title,
          text: item.summary || item.title,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await copyText('share', shareUrl, `Share link copied: ${shareUrl}`);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full sm:max-w-2xl max-h-[92dvh] surface-panel rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-panel">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-hairline flex items-center justify-between gap-3 bg-[var(--bg-elevated)]">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--surface-muted)] text-primary border border-hairline">
              {item.category}
            </span>
            {statusLabel && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-ink)]">
                {statusLabel}
              </span>
            )}
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                isPaid
                  ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)]'
                  : 'bg-[var(--success-soft)] text-[var(--success)]'
              }`}
            >
              {isPaid ? price.formatted : 'Free'}
            </span>
            {item.version && (
              <span className="font-mono-code text-[11px] text-muted">{item.version}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-xs font-semibold transition-colors cursor-pointer"
            >
              {copiedKey === 'share' ? (
                <Check size={14} weight="bold" aria-hidden="true" />
              ) : (
                <ShareNetwork size={14} weight="bold" aria-hidden="true" />
              )}
              <span>{copiedKey === 'share' ? 'Copied' : 'Share Link'}</span>
            </button>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close item details"
              className="w-8 h-8 rounded-full hover:bg-[var(--surface-muted)] text-secondary hover:text-primary inline-flex items-center justify-center cursor-pointer"
            >
              <X size={16} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {thumbSrc && (
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[var(--surface-muted)] border border-hairline">
              <img
                src={thumbSrc}
                alt={item.title}
                onError={() => setFailedThumb(rawThumbSrc)}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="space-y-2.5">
            <h2
              id="item-detail-title"
              className="font-display font-bold text-xl sm:text-2xl leading-tight text-primary"
            >
              {item.title}
            </h2>
            {item.summary && (
              <p className="text-xs sm:text-sm leading-relaxed text-secondary">{item.summary}</p>
            )}

            {(item.stack || []).length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-0.5 rounded-md text-[11px] font-mono-code bg-[var(--bg)] text-secondary border border-hairline"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Share URL Bar */}
          <div className="surface-inset rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 border border-hairline">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-mono-code uppercase tracking-wider text-muted">
                Shareable Page Link
              </div>
              <div className="font-mono-code text-xs text-primary truncate">{shareUrl}</div>
            </div>
            <button
              type="button"
              onClick={() => copyText('bar', shareUrl, `Copied link for ${item.title}`)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--accent-soft)] border border-hairline text-xs font-semibold text-primary hover:text-accent cursor-pointer shrink-0"
            >
              {copiedKey === 'bar' ? (
                <Check size={13} weight="bold" aria-hidden="true" />
              ) : (
                <Copy size={13} weight="bold" aria-hidden="true" />
              )}
              <span>{copiedKey === 'bar' ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>

          {/* Overview */}
          {(item.overview || []).length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display font-bold text-sm text-primary">Overview</h3>
              <div className="space-y-2 text-xs sm:text-sm text-secondary leading-relaxed">
                {item.overview.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>
          )}

          {/* Highlights */}
          {(item.highlights || []).length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display font-bold text-sm text-primary">What You Get</h3>
              <ul className="space-y-1.5">
                {item.highlights.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-secondary">
                    <CheckCircle
                      size={15}
                      weight="fill"
                      className="text-[var(--success)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Deliverables */}
          {(item.deliverables || []).length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display font-bold text-sm text-primary">Included Deliverables</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {item.deliverables.map((deliv, idx) => (
                  <div key={idx} className="surface-inset rounded-xl p-3 border border-hairline">
                    <div className="font-display font-semibold text-xs text-primary">{deliv.label}</div>
                    {deliv.detail && (
                      <div className="text-[11px] text-secondary mt-0.5">{deliv.detail}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* File Tree */}
          {(item.fileTree || []).length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display font-bold text-sm text-primary flex items-center gap-1.5">
                <FolderOpen size={15} weight="bold" className="text-accent" aria-hidden="true" />
                <span>Folder Structure</span>
              </h3>
              <pre className="surface-inset rounded-xl p-3.5 border border-hairline font-mono-code text-[11px] sm:text-xs text-primary overflow-x-auto leading-relaxed">
                {item.fileTree.join('\n')}
              </pre>
            </div>
          )}

          {/* Checklists / Safety Notes */}
          {(item.checklists || []).length > 0 &&
            item.checklists.map((list, idx) => (
              <div
                key={idx}
                className="rounded-xl p-3.5 border border-hairline bg-[var(--surface-muted)] space-y-1.5"
              >
                <div className="font-display font-bold text-xs text-primary flex items-center gap-1.5">
                  <WarningCircle size={14} weight="bold" className="text-accent" aria-hidden="true" />
                  <span>{list.title}</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-secondary">
                  {(list.items || []).map((entry, j) => (
                    <li key={j}>{entry}</li>
                  ))}
                </ul>
              </div>
            ))}

          {/* Official External Links / Demo Reel */}
          {((item.links || []).length > 0 || safeDemoUrl) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {safeDemoUrl && (
                <a
                  href={safeDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-xs font-semibold text-primary hover:text-accent border border-hairline"
                >
                  <span>Watch Demo Reel</span>
                  <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                </a>
              )}
              {(item.links || []).map((link, idx) => {
                const safeHref = getSafeExternalUrl(link.url);
                if (!safeHref) return null;
                return (
                  <a
                    key={idx}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-xs font-semibold text-primary hover:text-accent border border-hairline"
                  >
                    <span>{link.label}</span>
                    <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-hairline bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-muted min-w-0">
            <FilePdf size={15} weight="duotone" className="text-accent shrink-0" aria-hidden="true" />
            <span className="truncate">
              {item.archiveName || `${item.id}.pdf`}
              {item.fileSize ? ` · ${item.fileSize}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            {isPaid ? (
              <button
                type="button"
                onClick={() => onBuyOrDownload?.(item)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold shadow-xs cursor-pointer"
              >
                <ShoppingBagOpen size={15} weight="bold" aria-hidden="true" />
                <span>Buy &amp; Email {price.formatted}</span>
              </button>
            ) : (
              <>
                {safePdfUrl && (
                  <a
                    href={safePdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onViewPdf?.(item)}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-xs font-semibold"
                  >
                    <Eye size={14} weight="bold" aria-hidden="true" />
                    <span>View PDF</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onBuyOrDownload?.(item)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold shadow-xs cursor-pointer"
                >
                  <DownloadSimple size={14} weight="bold" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
