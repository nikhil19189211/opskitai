import { useState, useRef } from 'react';
import {
  FolderOpen,
  CaretDown,
  CaretUp,
  ArrowUpRight,
  DownloadSimple,
  ShoppingBagOpen,
  CheckCircle,
  ClockCountdown,
  LockOpen,
} from '@phosphor-icons/react';
import { resolveItemPrice } from '../utils/currency';

export default function CatalogCard({
  item,
  currencyCode,
  isUnlocked,
  onOpenDetail,
  onBuyOrDownload,
  onOpenVault,
}) {
  const [treeExpanded, setTreeExpanded] = useState(false);
  const cardRef = useRef(null);

  const price = resolveItemPrice(item, currencyCode);
  const isOngoing = item.status === 'ongoing';
  const isPaid = item.pricingType === 'paid';
  const visibleTreeLines = treeExpanded ? item.fileTree : item.fileTree.slice(0, 3);
  const detailHref = `#/item/${item.id}`;

  function handlePointerMove(e) {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = cardRef.current.getBoundingClientRect();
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
    if (!cardRef.current) return;
    cardRef.current.style.transform = '';
    cardRef.current.style.setProperty('--glare-opacity', '0');
  }

  return (
    <article
      id={`item-${item.id}`}
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="catalog-card rounded-[18px] p-4 flex flex-col justify-between gap-3 min-w-0"
    >
      <div className="min-w-0">
        {/* Top Meta Badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--surface-muted)] text-secondary border border-hairline">
            {item.category}
          </span>

          <div className="flex items-center gap-1">
            {isOngoing ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--ongoing-soft)] text-[var(--ongoing)]">
                <ClockCountdown size={11} weight="fill" aria-hidden="true" />
                <span>Ongoing{typeof item.progress === 'number' ? ` · ${item.progress}%` : ''}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--success-soft)] text-[var(--success)]">
                <CheckCircle size={11} weight="fill" aria-hidden="true" />
                <span>Completed</span>
              </span>
            )}
          </div>
        </div>

        {/* Clickable Title & Version */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display font-bold text-[15px] sm:text-base leading-snug text-primary min-w-0">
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
            <span className="shrink-0 font-mono-code text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--surface-muted)] text-muted">
              {item.version}
            </span>
          )}
        </div>

        <p className="mt-1.5 text-xs sm:text-[13px] text-secondary leading-relaxed line-clamp-3">
          {item.summary}
        </p>

        {/* Ongoing Progress Bar */}
        {isOngoing && typeof item.progress === 'number' && (
          <div className="mt-2.5">
            <div className="h-1 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--ongoing)] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(5, item.progress))}%` }}
              />
            </div>
          </div>
        )}

        {/* Tech Stack Chips */}
        <div className="mt-2.5 flex flex-wrap gap-1">
          {item.stack.map((tech) => (
            <span
              key={tech}
              className="px-2 py-0.5 rounded-md text-[10px] font-mono-code bg-[var(--bg)] text-secondary border border-hairline"
            >
              {tech}
            </span>
          ))}
        </div>

        {/* Compact Inspectable Folder Tree */}
        {item.fileTree && item.fileTree.length > 0 && (
          <div className="mt-3 surface-inset rounded-xl p-2.5 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-medium text-secondary min-w-0">
                <FolderOpen size={12} weight="duotone" className="text-accent shrink-0" aria-hidden="true" />
                <span className="truncate">{item.archiveName}</span>
              </span>
              <span className="font-mono-code text-[10px] text-muted shrink-0">
                {item.fileSize}
              </span>
            </div>

            <pre className="font-mono-code text-[10px] leading-[1.45] text-secondary overflow-x-auto whitespace-pre max-w-full">
              {visibleTreeLines.join('\n')}
            </pre>

            {item.fileTree.length > 3 && (
              <button
                type="button"
                onClick={() => setTreeExpanded((prev) => !prev)}
                aria-expanded={treeExpanded}
                className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-accent hover:text-[var(--accent-hover)] cursor-pointer"
              >
                <span>{treeExpanded ? 'Collapse' : `View all ${item.fileTree.length} paths`}</span>
                {treeExpanded ? (
                  <CaretUp size={10} weight="bold" aria-hidden="true" />
                ) : (
                  <CaretDown size={10} weight="bold" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Compact Card Footer Actions */}
      <div className="pt-2.5 border-t border-hairline flex items-center justify-between gap-2">
        <div className="shrink-0">
          <div className="text-[9px] font-mono-code uppercase tracking-wider text-muted leading-none">
            {isPaid ? 'Lifetime' : 'Open'}
          </div>
          <div className="font-display font-bold text-sm sm:text-base text-primary tabular-nums mt-0.5">
            {price.formatted}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={detailHref}
            onClick={(e) => {
              e.preventDefault();
              onOpenDetail(item.id);
            }}
            className="inline-flex items-center justify-center gap-1 h-8 px-2.5 sm:px-3 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent text-[11px] font-medium border border-hairline transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Details</span>
            <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
          </a>

          {isUnlocked ? (
            <button
              type="button"
              onClick={onOpenVault}
              className="inline-flex items-center justify-center gap-1 h-8 px-3 rounded-full bg-[var(--success-soft)] text-[var(--success)] text-[11px] font-semibold border border-[var(--success)]/25 cursor-pointer whitespace-nowrap"
            >
              <LockOpen size={13} weight="bold" aria-hidden="true" />
              <span>In Vault</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onBuyOrDownload(item)}
              className="inline-flex items-center justify-center gap-1 h-8 px-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {isPaid ? (
                <>
                  <ShoppingBagOpen size={13} weight="bold" aria-hidden="true" />
                  <span>Buy {price.formatted}</span>
                </>
              ) : (
                <>
                  <DownloadSimple size={13} weight="bold" aria-hidden="true" />
                  <span>Get Free</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
