import { ArrowSquareOut, MagnifyingGlass, Package, PencilSimple, Plus, Trash, X } from '@phosphor-icons/react';
import { getSafeExternalUrl } from '../../utils/url';
import { PRODUCT_CATEGORIES } from './adminConstants';

export default function AdminProductsView({
  products,
  analyticsByItem,
  categoryFilter,
  onCategoryFilterChange,
  onCreateProduct,
  onEditProduct,
  onRequestDeleteProduct,
  searchQuery,
  onSearchQueryChange,
  priceFilter,
  onPriceFilterChange,
}) {
  const sectionCounts = PRODUCT_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = products.filter((p) => p.category === cat).length;
      return acc;
    },
    { All: products.length }
  );

  const filteredProducts = products.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (priceFilter !== 'all' && p.pricingType !== priceFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return [p.id, p.title, p.category, ...(p.stack || [])].join(' ').toLowerCase().includes(q);
  });

  const hasFilters = categoryFilter !== 'All' || priceFilter !== 'all' || searchQuery.trim() !== '';

  function resetFilters() {
    onCategoryFilterChange('All');
    onPriceFilterChange('all');
    onSearchQueryChange('');
  }

  return (
    <div className="admin-card rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base text-primary">
            Catalog Items ({filteredProducts.length})
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Create, organize, and upload private paid .zip archives or public PDF guides.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProduct}
          className="inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
        >
          <Plus size={14} weight="bold" aria-hidden="true" />
          <span>New Product</span>
        </button>
      </div>

      {/* Category Chips & Search */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by catalog section">
          {['All', ...PRODUCT_CATEGORIES].map((cat) => {
            const active = categoryFilter === cat;
            const count = sectionCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryFilterChange(cat)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 min-h-8 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)] border-transparent font-semibold'
                    : 'bg-[var(--admin-surface)] text-secondary border-[var(--admin-border)] hover:text-primary hover:bg-[var(--admin-subtle)]'
                }`}
              >
                <span>{cat}</span>
                <span className="font-mono-code text-[11px] opacity-85">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <MagnifyingGlass
              size={14}
              weight="bold"
              className="text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="product-search" className="sr-only">
              Filter catalog items
            </label>
            <input
              id="product-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Filter by title, slug, or tech stack..."
              className="admin-input w-full h-10 sm:h-9 pl-9 pr-9 rounded-lg text-base sm:text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear product search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md text-secondary hover:text-primary hover:bg-[var(--admin-subtle)] inline-flex items-center justify-center cursor-pointer"
              >
                <X size={13} weight="bold" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="admin-inset inline-flex items-center p-0.5 rounded-lg gap-0.5 shrink-0" role="group" aria-label="Filter by pricing">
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
                  onClick={() => onPriceFilterChange(opt.id)}
                  aria-pressed={active}
                  className={`min-h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--text-primary)] text-[var(--bg-elevated)] font-semibold'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="admin-inset rounded-lg p-8 text-center space-y-2.5">
          <p className="text-xs text-secondary">No catalog items match current filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-8 px-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-2.5 md:hidden">
            {filteredProducts.map((p) => {
              const thumb = getSafeExternalUrl(p.thumbnailUrl);
              const pdfUrl = p.pricingType === 'free' ? getSafeExternalUrl(p.downloadUrl) : null;
              const stats = analyticsByItem?.[p.id] || { views: 0, downloads: 0 };
              return (
                <div key={p.id} className="admin-inset rounded-lg p-3 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <div className="w-16 aspect-video rounded-md overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-center shrink-0">
                      {thumb ? (
                        <img src={thumb} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Package size={16} className="text-muted" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-semibold text-xs text-primary truncate">{p.title}</div>
                      <div className="font-mono-code text-[11px] text-secondary truncate mt-0.5">
                        {p.id} · {p.category}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold ${
                            p.published !== false
                              ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                              : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
                          }`}
                        >
                          {p.published !== false ? 'Published' : 'Draft'}
                        </span>
                        <span className="font-mono-code text-primary">
                          {p.pricingType === 'paid' ? `₹${p.priceInr} / $${p.priceUsd}` : 'Free'}
                        </span>
                        <span className="font-mono-code text-muted tabular-nums">
                          {stats.views}v / {stats.downloads}dl
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-9 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary"
                      >
                        <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                        <span>Open</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      className="inline-flex items-center gap-1 min-h-9 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary cursor-pointer"
                    >
                      <PencilSimple size={13} weight="bold" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteProduct(p)}
                      aria-label={`Delete ${p.title}`}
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
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 pr-3">Section</th>
                  <th className="py-2.5 pr-3">Pricing</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3 text-right">Views / DL</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredProducts.map((p) => {
                  const thumb = getSafeExternalUrl(p.thumbnailUrl);
                  const pdfUrl = p.pricingType === 'free' ? getSafeExternalUrl(p.downloadUrl) : null;
                  const stats = analyticsByItem?.[p.id] || { views: 0, downloads: 0 };
                  return (
                    <tr key={p.id} className="hover:bg-[var(--admin-subtle)]/50 align-middle">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 aspect-video rounded-md overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-subtle)] flex items-center justify-center shrink-0">
                            {thumb ? (
                              <img src={thumb} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Package size={15} className="text-muted" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-semibold text-primary truncate max-w-[260px]">
                              {p.title}
                            </div>
                            <div className="font-mono-code text-[11px] text-secondary truncate max-w-[260px]">
                              {p.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code text-secondary whitespace-nowrap">
                        {p.category}
                      </td>
                      <td className="py-2.5 pr-3 font-mono-code text-primary whitespace-nowrap tabular-nums">
                        {p.pricingType === 'paid' ? `₹${p.priceInr} / $${p.priceUsd}` : 'Free'}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              p.published !== false
                                ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                                : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
                            }`}
                          >
                            {p.published !== false ? 'Published' : 'Draft'}
                          </span>
                          {p.statusBadge && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-soft)] text-[var(--admin-accent-text)]">
                              {p.statusBadge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono-code text-secondary tabular-nums whitespace-nowrap">
                        {stats.views} / <span className="text-[var(--admin-success-text)] font-semibold">{stats.downloads}</span>
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          {pdfUrl && (
                            <a
                              href={pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open PDF for ${p.title}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-secondary hover:text-primary"
                            >
                              <ArrowSquareOut size={14} weight="bold" aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditProduct(p)}
                            className="inline-flex items-center gap-1 min-h-8 px-2.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer"
                          >
                            <PencilSimple size={13} weight="bold" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteProduct(p)}
                            aria-label={`Delete ${p.title}`}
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
