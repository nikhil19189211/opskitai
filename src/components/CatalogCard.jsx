import { useRef, useState } from 'react';
import {
  Check,
  DownloadSimple,
  Eye,
  FilePdf,
  ShareNetwork,
  ShoppingBagOpen,
} from '@phosphor-icons/react';
import { resolveItemPrice } from '../utils/currency';
import { getShareableItemUrl } from '../utils/catalogUrl';
import { getSafeExternalUrl } from '../utils/url';

export default function CatalogCard({
  item,
  currencyCode,
  onBuyOrDownload,
  onViewPdf,
  onOpenDetail,
  onShareItem,
  className = '',
}) {
  const cardRef = useRef(null);
  const tiltRafRef = useRef(0);
  const [failedSrc, setFailedSrc] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const price = resolveItemPrice(item, currencyCode);
  const isPaid = item.pricingType === 'paid';
  const safePdfUrl = !isPaid ? getSafeExternalUrl(item.downloadUrl) : null;
  const detailPath = getShareableItemUrl(item.id);
  const rawThumbSrc = getSafeExternalUrl(item.thumbnailUrl) || '';
  const thumbSrc = rawThumbSrc && failedSrc !== rawThumbSrc ? rawThumbSrc : '';

  const statusLabel =
    String(item.statusBadge || '').trim() || (item.isLatest ? 'Latest' : '');
  const visibleStack = (item.stack || []).slice(0, 3);
  const extraStackCount = Math.max(0, (item.stack || []).length - 3);

  function handlePointerEnter(e) {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    cardRef.current.style.transition = 'box-shadow 220ms ease, border-color 220ms ease';
  }

  function handlePointerMove(e) {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { clientX, clientY } = e;
    if (tiltRafRef.current) return;

    tiltRafRef.current = requestAnimationFrame(() => {
      tiltRafRef.current = 0;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      const rx = (0.5 - y) * 4.5;
      const ry = (x - 0.5) * 5;
      el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      el.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-opacity', '1');
    });
  }

  function handlePointerLeave() {
    if (tiltRafRef.current) {
      cancelAnimationFrame(tiltRafRef.current);
      tiltRafRef.current = 0;
    }
    if (!cardRef.current) return;
    cardRef.current.style.transition = '';
    cardRef.current.style.transform = '';
    cardRef.current.style.setProperty('--glare-opacity', '0');
  }

  function openDetailAction(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onOpenDetail?.(item);
  }

  async function handleCopyCardShare(e) {
    e.preventDefault();
    e.stopPropagation();
    const ok = await onShareItem?.(item);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    }
  }

  return (
    <article
      id={`item-${item.id}`}
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`catalog-card rounded-[16px] sm:rounded-[18px] overflow-hidden flex flex-col justify-between min-w-0 ${className}`}
    >
      {/* 16:9 Thumbnail & Corner Badges */}
      <a
        href={detailPath}
        onClick={openDetailAction}
        aria-label={`View details: ${item.title}`}
        className="group relative block aspect-video w-full overflow-hidden bg-[var(--surface-muted)] border-b border-hairline"
      >
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={item.title}
            width="1280"
            height="720"
            loading="lazy"
            decoding="async"
            onError={() => setFailedSrc(rawThumbSrc)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#FBF3EC] via-[#EFE9DF] to-[#E5DDD0] flex flex-col items-center justify-center gap-1.5 p-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-hairline shadow-xs flex items-center justify-center text-accent">
              <FilePdf size={20} weight="duotone" aria-hidden="true" />
            </div>
            <span className="font-mono-code text-[10px] uppercase tracking-wider text-muted">
              {item.category} · PDF
            </span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/35 to-transparent"
        />

        {/* Top-Left Status Badge */}
        {statusLabel && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs whitespace-nowrap">
            {statusLabel === 'Latest' && (
              <span className="w-1 h-1 rounded-full bg-[var(--accent-ink)]" aria-hidden="true" />
            )}
            {statusLabel}
          </span>
        )}

        {/* Top-Right Access / Price Badge */}
        <span
          className={`absolute top-2.5 right-2.5 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold shadow-xs whitespace-nowrap ${
            isPaid
              ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)]'
              : 'bg-[var(--success-soft)] text-[var(--success)]'
          }`}
        >
          {isPaid ? price.formatted : 'Free'}
        </span>

        {/* Bottom-Left Chapter / Depth Badge */}
        {item.version && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono-code font-medium bg-[#1C1917]/80 text-[#FFFDF9] backdrop-blur-xs whitespace-nowrap">
            {item.version}
          </span>
        )}
      </a>

      {/* Body: Title + Tech Stack Only */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2.5 min-w-0">
          <h3 className="font-display font-bold text-[14px] sm:text-base leading-snug text-primary line-clamp-2 min-w-0">
            <a
              href={detailPath}
              onClick={openDetailAction}
              className="hover:text-accent transition-colors"
            >
              {item.title}
            </a>
          </h3>

          {visibleStack.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {visibleStack.map((tech) => (
                <span
                  key={tech}
                  className="px-2 py-0.5 rounded-md text-[10px] font-mono-code bg-[var(--bg)] text-secondary border border-hairline whitespace-nowrap"
                >
                  {tech}
                </span>
              ))}
              {extraStackCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono-code text-muted whitespace-nowrap">
                  +{extraStackCount}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions: View PDF + Download (Free) or Buy (Paid) + Share Link */}
        <div className="pt-2.5 border-t border-hairline flex items-center gap-1.5">
          {isPaid ? (
            <button
              type="button"
              onClick={() => onBuyOrDownload(item)}
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] sm:text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingBagOpen className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              <span className="truncate">Buy &amp; Email {price.formatted}</span>
            </button>
          ) : (
            <div className="flex-1 min-w-0 grid grid-cols-2 gap-1.5">
              {safePdfUrl ? (
                <a
                  href={safePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View PDF: ${item.title}`}
                  onClick={() => onViewPdf?.(item)}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                  <span>View PDF</span>
                </a>
              ) : (
                <a
                  href={detailPath}
                  aria-label={`View details: ${item.title}`}
                  onClick={openDetailAction}
                  className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                  <span>Details</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => onBuyOrDownload(item)}
                className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] sm:text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <DownloadSimple className="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyCardShare}
            aria-label={`Copy share link for ${item.title}`}
            title="Copy shareable link"
            className="w-8 h-8 sm:h-9 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-secondary hover:text-accent border border-hairline inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <Check className="w-3.5 h-3.5 text-[var(--success)]" weight="bold" aria-hidden="true" />
            ) : (
              <ShareNetwork className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
