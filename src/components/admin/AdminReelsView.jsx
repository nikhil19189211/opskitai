import { ArrowSquareOut, FilmSlate, MagnifyingGlass, PencilSimple, Plus, Trash, X } from '@phosphor-icons/react';
import { getSafeExternalUrl } from '../../utils/url';

export default function AdminReelsView({
  reels,
  products,
  reelQuery,
  onReelQueryChange,
  onCreateReel,
  onEditReel,
  onRequestDeleteReel,
}) {
  const productTitleById = new Map(products.map((p) => [p.id, p.title]));

  const filteredReels = reels.filter((r) => {
    const q = reelQuery.trim().toLowerCase();
    if (!q) return true;
    return [r.id, r.title, r.tag, r.guideId, productTitleById.get(r.guideId) || '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="admin-card rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base text-primary">
            9:16 Showcase Reels ({filteredReels.length})
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Manage 3D carousel reels, video/poster uploads, and linked catalog setup guides.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateReel}
          className="inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
        >
          <Plus size={14} weight="bold" aria-hidden="true" />
          <span>New Reel</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <MagnifyingGlass
          size={14}
          weight="bold"
          className="text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <label htmlFor="reel-search" className="sr-only">
          Filter showcase reels
        </label>
        <input
          id="reel-search"
          type="search"
          value={reelQuery}
          onChange={(e) => onReelQueryChange(e.target.value)}
          placeholder="Filter by title, tag, or linked guide..."
          className="admin-input w-full h-10 sm:h-9 pl-9 pr-9 rounded-lg text-base sm:text-xs"
        />
        {reelQuery && (
          <button
            type="button"
            onClick={() => onReelQueryChange('')}
            aria-label="Clear reel search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md text-secondary hover:text-primary hover:bg-[var(--admin-subtle)] inline-flex items-center justify-center cursor-pointer"
          >
            <X size={13} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>

      {filteredReels.length === 0 ? (
        <div className="admin-inset rounded-lg p-8 text-center space-y-2.5">
          <p className="text-xs text-secondary">
            {reelQuery ? `No reels match "${reelQuery}".` : 'No showcase reels found.'}
          </p>
          {reelQuery && (
            <button
              type="button"
              onClick={() => onReelQueryChange('')}
              className="min-h-8 px-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer"
            >
              Reset Search
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-2.5 md:hidden">
            {filteredReels.map((r) => {
              const poster = getSafeExternalUrl(r.posterUrl);
              const igHref = getSafeExternalUrl(r.href);
              return (
                <div key={r.id} className="admin-inset rounded-lg p-3 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 aspect-[9/16] rounded-md overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-center shrink-0">
                      {poster ? (
                        <img src={poster} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <FilmSlate size={15} className="text-muted" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-semibold text-xs text-primary truncate">{r.title}</div>
                      <div className="font-mono-code text-[11px] text-secondary truncate mt-0.5">
                        {r.id} · {r.tag}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            r.published !== false
                              ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                              : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
                          }`}
                        >
                          {r.published !== false ? 'Published' : 'Draft'}
                        </span>
                        {r.isLatest && (
                          <span className="px-2 py-0.5 rounded-full font-semibold bg-[var(--accent-soft)] text-[var(--admin-accent-text)]">
                            Pinned Latest
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                    {igHref && (
                      <a
                        href={igHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-9 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary"
                      >
                        <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                        <span>Reel</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditReel(r)}
                      className="inline-flex items-center gap-1 min-h-9 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary cursor-pointer"
                    >
                      <PencilSimple size={13} weight="bold" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteReel(r)}
                      aria-label={`Delete ${r.title}`}
                      className="inline-flex items-center justify-center min-w-9 min-h-9 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-danger-text)] cursor-pointer"
                    >
                      <Trash size={14} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-secondary font-medium">
                  <th className="py-2.5 pr-3">Reel</th>
                  <th className="py-2.5 pr-3">Tag</th>
                  <th className="py-2.5 pr-3">Linked Guide</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredReels.map((r) => {
                  const poster = getSafeExternalUrl(r.posterUrl);
                  const igHref = getSafeExternalUrl(r.href);
                  const guideTitle = r.guideId ? productTitleById.get(r.guideId) || r.guideId : 'None';
                  return (
                    <tr key={r.id} className="hover:bg-[var(--admin-subtle)]/50 align-middle">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 aspect-[9/16] rounded-md overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-subtle)] flex items-center justify-center shrink-0">
                            {poster ? (
                              <img src={poster} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <FilmSlate size={14} className="text-muted" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-semibold text-primary truncate max-w-[260px]">
                              {r.title}
                            </div>
                            <div className="font-mono-code text-[11px] text-secondary truncate max-w-[260px]">
                              {r.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code text-secondary whitespace-nowrap">{r.tag}</td>
                      <td className="py-2.5 pr-3 text-secondary truncate max-w-[220px]">{guideTitle}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              r.published !== false
                                ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                                : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
                            }`}
                          >
                            {r.published !== false ? 'Published' : 'Draft'}
                          </span>
                          {r.isLatest && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-soft)] text-[var(--admin-accent-text)]">
                              Latest
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {igHref && (
                            <a
                              href={igHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Watch ${r.title} on Instagram`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-secondary hover:text-primary"
                            >
                              <ArrowSquareOut size={14} weight="bold" aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditReel(r)}
                            className="inline-flex items-center gap-1 min-h-8 px-2.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer"
                          >
                            <PencilSimple size={13} weight="bold" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteReel(r)}
                            aria-label={`Delete ${r.title}`}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)] cursor-pointer"
                          >
                            <Trash size={14} weight="bold" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
