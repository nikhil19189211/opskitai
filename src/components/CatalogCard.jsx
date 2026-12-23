import { useRef } from 'react';
import {
  ArrowUpRight,
  DownloadSimple,
  ShoppingBagOpen,
} from '@phosphor-icons/react';
import { resolveItemPrice } from '../utils/currency';

export default function CatalogCard({
  item,
  currencyCode,
  onOpenDetail,
  onBuyOrDownload,
}) {
  const cardRef = useRef(null);
  const rectRef = useRef(null);

  const price = resolveItemPrice(item, currencyCode);
  const isPaid = item.pricingType === 'paid';
  const detailHref = `/item/${encodeURIComponent(item.id)}`;

  function handlePointerEnter(e) {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    rectRef.current = cardRef.current.getBoundingClientRect();
  }

  function handlePointerMove(e) {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = rectRef.current || cardRef.current.getBoundingClientRect();
    rectRef.current = rect;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const rx = (0.5 - y) * 5;
    const ry = (x - 0.5) * 6;
    cardRef.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    cardRef.current.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--glare-opacity', '1');
  }

  function handlePointerLeave() {
    rectRef.current = null;
    if (!cardRef.current) return;
    cardRef.current.style.transform = '';
    cardRef.current.style.setProperty('--glare-opacity', '0');
  }

  return (
    <article
      id={`item-${item.id}`}
      ref={cardRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="catalog-card rounded-[15px] sm:rounded-[18px] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-3 min-w-0"
    >
      <div className="min-w-0">
        {/* Top Meta Badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2 sm:mb-2.5">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium bg-[var(--surface-muted)] text-secondary border border-hairline">
            {item.category}
          </span>

          <div className="flex items-center gap-1.5">
            {item.isLatest && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs">
                <span className="w-1 h-1 rounded-full bg-[var(--accent-ink)]" aria-hidden="true" />
                Latest
              </span>
            )}

            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium ${
                isPaid
                  ? 'bg-[var(--accent-soft)] text-accent'
                  : 'bg-[var(--success-soft)] text-[var(--success)]'
              }`}
            >
              {isPaid ? 'Paid' : 'Free'}
            </span>
          </div>
        </div>

        {/* Clickable Title & Version */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-bold text-[13px] sm:text-base leading-snug text-primary min-w-0">
            <a
              href={detailHref}
              onClick={(e) => {
                e.preventDefault();
                onOpenDetail(item.id);
              }}
              className="hover:text-accent transition-colors focus-visible:underline"
            >
              {item.title}
            </a>
          </h3>
          {item.version && (
            <span className="shrink-0 font-mono-code text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--surface-muted)] text-muted">
              {item.version}
            </span>
          )}
        </div>

        <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-[13px] text-secondary leading-[1.55] line-clamp-2 sm:line-clamp-3">
          {item.summary}
        </p>

        {/* Tech Stack Chips */}
        <div className="mt-2 sm:mt-2.5 flex flex-wrap gap-1">
          {item.stack.map((tech) => (
            <span
              key={tech}
              className="px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[10px] font-mono-code bg-[var(--bg)] text-secondary border border-hairline"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Compact Card Footer Actions */}
      <div className="pt-2 sm:pt-2.5 border-t border-hairline flex items-center justify-between gap-2">
        <div className="shrink-0">
          <div className="text-[8px] sm:text-[9px] font-mono-code uppercase tracking-wider text-muted leading-none">
            {isPaid ? 'Lifetime' : 'Open'}
          </div>
          <div className="font-display font-bold text-[13px] sm:text-base text-primary tabular-nums mt-0.5">
            {price.formatted}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={detailHref}
            onClick={(e) => {
              e.preventDefault();
              onOpenDetail(item.id);
            }}
            className="inline-flex items-center justify-center gap-1 h-7 sm:h-8 px-2.5 sm:px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent text-[10px] sm:text-[11px] font-medium border border-hairline transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Details</span>
            <ArrowUpRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" weight="bold" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => onBuyOrDownload(item)}
            className="inline-flex items-center justify-center gap-1 h-7 sm:h-8 px-2.5 sm:px-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[10px] sm:text-[11px] font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            {isPaid ? (
              <>
                <ShoppingBagOpen className="w-3 h-3 sm:w-[13px] sm:h-[13px]" weight="bold" aria-hidden="true" />
                <span>Buy {price.formatted}</span>
              </>
            ) : (
              <>
                <DownloadSimple className="w-3 h-3 sm:w-[13px] sm:h-[13px]" weight="bold" aria-hidden="true" />
                <span>Get Free</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
