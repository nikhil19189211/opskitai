import { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenText,
  Check,
  CheckCircle,
  Clock,
  ClockCountdown,
  Copy,
  DownloadSimple,
  FolderOpen,
  InstagramLogo,
  ListChecks,
  LockOpen,
  Package,
  Question,
  ShareNetwork,
  ShoppingBagOpen,
  Terminal,
} from '@phosphor-icons/react';
import { CATALOG_ITEMS } from '../data/catalog';
import { resolveItemPrice } from '../utils/currency';
import { getSafeExternalUrl } from '../utils/url';

export default function ItemDetailPage({
  item,
  currencyCode,
  isUnlocked,
  onBack,
  onSelectItem,
  onBuyOrDownload,
  onOpenVault,
  onNotify,
}) {
  const [copiedCmdIdx, setCopiedCmdIdx] = useState(null);
  const [copiedTree, setCopiedTree] = useState(false);

  if (!item) {
    return (
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto surface-card rounded-[20px] p-6 text-center space-y-3">
          <h1 className="font-display font-bold text-lg text-primary">Item not found</h1>
          <p className="text-xs text-secondary">
            This project, resource, or setup guide link does not exist or may have been moved.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft size={13} weight="bold" aria-hidden="true" />
            <span>Back to Catalog</span>
          </button>
        </div>
      </section>
    );
  }

  const price = resolveItemPrice(item, currencyCode);
  const safeDemoUrl = getSafeExternalUrl(item.demoUrl);
  const isOngoing = item.status === 'ongoing';
  const isPaid = item.pricingType === 'paid';

  const relatedItems = CATALOG_ITEMS.filter((other) => other.id !== item.id)
    .sort((a, b) => (a.category === item.category ? -1 : 1))
    .slice(0, 3);

  async function copyCommand(command, idx) {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedCmdIdx(idx);
      setTimeout(() => setCopiedCmdIdx(null), 1600);
    } catch {
      onNotify?.('Copy failed');
    }
  }

  async function copyFolderTree() {
    if (!item.fileTree?.length) return;
    try {
      await navigator.clipboard.writeText(item.fileTree.join('\n'));
      setCopiedTree(true);
      setTimeout(() => setCopiedTree(false), 1600);
      onNotify?.('Folder tree copied');
    } catch {
      onNotify?.('Copy failed');
    }
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      onNotify?.('Page link copied');
    } catch {
      onNotify?.('Copy link from address bar');
    }
  }

  return (
    <article className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-6">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--surface-muted)] text-primary border border-hairline text-xs font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft size={13} weight="bold" aria-hidden="true" />
            <span>Back to Catalog</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--accent-soft)] text-secondary hover:text-accent border border-hairline text-xs font-medium transition-colors cursor-pointer"
          >
            <ShareNetwork size={13} weight="bold" aria-hidden="true" />
            <span>Share Link</span>
          </button>
        </div>

        {/* Two-Column Editorial + Sticky Action Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_310px] gap-6 lg:gap-8 items-start">
          {/* Left Main Content */}
          <div className="min-w-0 space-y-6">
            {/* Hero Detail Card */}
            <header className="surface-card rounded-[20px] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[var(--surface-muted)] text-secondary border border-hairline">
                  {item.category}
                </span>

                {isOngoing ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[var(--ongoing-soft)] text-[var(--ongoing)]">
                    <ClockCountdown size={11} weight="fill" aria-hidden="true" />
                    <span>
                      Ongoing{typeof item.progress === 'number' ? ` · ${item.progress}%` : ''}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[var(--success-soft)] text-[var(--success)]">
                    <CheckCircle size={11} weight="fill" aria-hidden="true" />
                    <span>Completed</span>
                  </span>
                )}

                {item.version && (
                  <span className="font-mono-code text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg)] text-muted border border-hairline">
                    {item.version}
                  </span>
                )}

                {item.updatedAt && (
                  <span className="font-mono-code text-[10px] text-muted">
                    Updated: {item.updatedAt}
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-[-0.02em] leading-tight text-primary">
                  {item.title}
                </h1>
                <p className="mt-2.5 text-sm sm:text-[15px] text-secondary leading-relaxed">
                  {item.summary}
                </p>
              </div>

              {isOngoing && typeof item.progress === 'number' && (
                <div className="pt-1">
                  <div className="flex items-center justify-between text-[11px] font-mono-code text-muted mb-1">
                    <span>Build Progress</span>
                    <span>{item.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--ongoing)]"
                      style={{ width: `${Math.min(100, Math.max(5, item.progress))}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-0.5 rounded-md text-[11px] font-mono-code bg-[var(--bg)] text-secondary border border-hairline"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </header>

            {/* Full Overview */}
            {item.overview?.length > 0 && (
              <section className="surface-card rounded-[20px] p-5 sm:p-6 space-y-3">
                <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                  Overview
                </h2>
                <div className="space-y-3 text-xs sm:text-sm text-secondary leading-relaxed">
                  {item.overview.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>

                {item.highlights?.length > 0 && (
                  <ul className="pt-2 space-y-2 border-t border-hairline">
                    {item.highlights.map((hl) => (
                      <li key={hl} className="flex items-start gap-2 text-xs sm:text-[13px] text-primary">
                        <CheckCircle
                          size={15}
                          weight="fill"
                          className="text-[var(--success)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* Deliverables / What's Inside */}
            {item.deliverables?.length > 0 && (
              <section className="surface-card rounded-[20px] p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center gap-2">
                  <Package size={17} weight="duotone" className="text-accent" aria-hidden="true" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                    What&apos;s Included
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {item.deliverables.map((del) => (
                    <div key={del.label} className="surface-inset rounded-xl p-3 space-y-1">
                      <div className="font-display font-semibold text-xs sm:text-[13px] text-primary">
                        {del.label}
                      </div>
                      <p className="text-[11px] sm:text-xs text-secondary">{del.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Build Milestones */}
            {item.milestones?.length > 0 && (
              <section className="surface-card rounded-[20px] p-5 sm:p-6 space-y-3">
                <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                  Project Milestones
                </h2>
                <div className="space-y-2">
                  {item.milestones.map((m) => (
                    <div
                      key={m.label}
                      className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 bg-[var(--bg)] border border-hairline"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {m.done ? (
                          <CheckCircle
                            size={15}
                            weight="fill"
                            className="text-[var(--success)] shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ClockCountdown
                            size={15}
                            weight="fill"
                            className="text-[var(--ongoing)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-xs sm:text-[13px] text-primary truncate">{m.label}</span>
                      </div>
                      <span
                        className={`shrink-0 text-[10px] font-mono-code px-2 py-0.5 rounded-full ${
                          m.done
                            ? 'bg-[var(--success-soft)] text-[var(--success)]'
                            : 'bg-[var(--ongoing-soft)] text-[var(--ongoing)]'
                        }`}
                      >
                        {m.done ? 'Shipped' : 'In Progress'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Full Project Folder Tree */}
            {item.fileTree?.length > 0 && (
              <section id="detail-tree" className="surface-card rounded-[20px] p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderOpen size={17} weight="duotone" className="text-accent shrink-0" aria-hidden="true" />
                    <h2 className="font-display font-bold text-base sm:text-lg text-primary truncate">
                      Complete Folder Structure
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={copyFolderTree}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-[11px] font-medium text-primary hover:text-accent border border-hairline cursor-pointer shrink-0"
                  >
                    {copiedTree ? (
                      <>
                        <Check size={11} weight="bold" className="text-[var(--success)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={11} weight="bold" aria-hidden="true" />
                        <span>Copy Tree</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="surface-inset rounded-xl p-3.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2 font-mono-code text-[11px] text-muted">
                    <span className="truncate">{item.archiveName}</span>
                    <span className="shrink-0">{item.fileSize}</span>
                  </div>
                  <pre className="font-mono-code text-[11px] sm:text-xs leading-[1.6] text-secondary overflow-x-auto whitespace-pre max-w-full">
                    {item.fileTree.join('\n')}
                  </pre>
                </div>
              </section>
            )}

            {/* Inline Step-by-Step Setup Playbook */}
            {item.guide && (
              <section id="detail-guide" className="surface-card rounded-[20px] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpenText size={17} weight="duotone" className="text-accent" aria-hidden="true" />
                    <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                      Setup Playbook
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-accent">
                    <Clock size={13} weight="bold" aria-hidden="true" />
                    <span>{item.guide.duration || 'Quick Setup'}</span>
                  </span>
                </div>

                {item.guide.prerequisites?.length > 0 && (
                  <div className="surface-inset rounded-xl p-3">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary mb-2">
                      <ListChecks size={14} weight="bold" className="text-accent" aria-hidden="true" />
                      <span>Prerequisites</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.guide.prerequisites.map((req) => (
                        <span
                          key={req}
                          className="px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] text-secondary"
                        >
                          {req}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {item.guide.steps.map((step, idx) => (
                    <div key={step.title} className="rounded-xl p-3.5 bg-[var(--bg)] border border-hairline min-w-0">
                      <h3 className="font-display font-semibold text-xs sm:text-sm text-primary">
                        {step.title}
                      </h3>
                      {step.note && <p className="mt-1 text-xs text-secondary">{step.note}</p>}

                      {step.command && (
                        <div className="mt-2.5 rounded-lg bg-[#1C1917] text-[#F8F5F0] p-2.5 flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar">
                            <Terminal size={13} className="text-[#FB923C] shrink-0" aria-hidden="true" />
                            <code className="font-mono-code text-[11px] whitespace-pre">
                              {step.command}
                            </code>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyCommand(step.command, idx)}
                            aria-label={`Copy command for ${step.title}`}
                            className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-medium transition-colors cursor-pointer"
                          >
                            {copiedCmdIdx === idx ? (
                              <>
                                <Check size={11} weight="bold" className="text-[#4ADE80]" aria-hidden="true" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={11} weight="bold" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FAQs */}
            {item.faqs?.length > 0 && (
              <section className="surface-card rounded-[20px] p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Question size={17} weight="duotone" className="text-accent" aria-hidden="true" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-primary">
                    Common Questions
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {item.faqs.map((faq) => (
                    <div key={faq.q} className="surface-inset rounded-xl p-3.5 space-y-1">
                      <h3 className="font-display font-semibold text-xs sm:text-[13px] text-primary">
                        {faq.q}
                      </h3>
                      <p className="text-xs text-secondary leading-relaxed">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sticky Action Sidebar */}
          <aside className="lg:sticky lg:top-20 space-y-4">
            <div className="surface-card rounded-[20px] p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono-code uppercase tracking-wider text-muted">
                    {isPaid ? 'Lifetime Access' : 'Open Resource'}
                  </div>
                  <div className="font-display font-bold text-2xl text-primary tabular-nums mt-0.5">
                    {price.formatted}
                  </div>
                </div>
                <span className="font-mono-code text-[11px] px-2 py-0.5 rounded-md bg-[var(--surface-muted)] text-muted">
                  {item.fileSize}
                </span>
              </div>

              <div className="space-y-1.5 text-[11px] text-secondary border-t border-b border-hairline py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Archive</span>
                  <code className="font-mono-code text-primary truncate max-w-[180px]">
                    {item.archiveName}
                  </code>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">License</span>
                  <span className="text-right text-primary">{item.license || 'Standard'}</span>
                </div>
              </div>

              <div className="space-y-2">
                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={onOpenVault}
                    className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--success-soft)] text-[var(--success)] text-xs font-semibold border border-[var(--success)]/25 cursor-pointer"
                  >
                    <LockOpen size={14} weight="bold" aria-hidden="true" />
                    <span>Open in Vault</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onBuyOrDownload(item)}
                    className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    {isPaid ? (
                      <>
                        <ShoppingBagOpen size={14} weight="bold" aria-hidden="true" />
                        <span>Buy &amp; Unlock {price.formatted}</span>
                      </>
                    ) : (
                      <>
                        <DownloadSimple size={14} weight="bold" aria-hidden="true" />
                        <span>Get Free Resource</span>
                      </>
                    )}
                  </button>
                )}

                {safeDemoUrl && (
                  <a
                    href={safeDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-4 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-xs font-medium transition-colors"
                  >
                    <InstagramLogo size={14} weight="bold" className="text-accent" aria-hidden="true" />
                    <span>Watch Reel / Updates</span>
                    <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>

              {/* Section Jump Links */}
              <div className="pt-1 flex flex-wrap gap-1.5">
                {item.fileTree?.length > 0 && (
                  <a
                    href="#detail-tree"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('detail-tree')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2.5 py-1 rounded-full bg-[var(--bg)] border border-hairline text-[11px] text-secondary hover:text-accent"
                  >
                    Folder Tree
                  </a>
                )}
                {item.guide && (
                  <a
                    href="#detail-guide"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('detail-guide')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2.5 py-1 rounded-full bg-[var(--bg)] border border-hairline text-[11px] text-secondary hover:text-accent"
                  >
                    Setup Playbook
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Related Projects & Guides */}
        {relatedItems.length > 0 && (
          <section className="pt-4 space-y-3">
            <h2 className="font-display font-bold text-sm sm:text-base text-primary">
              More Projects, Resources &amp; Guides
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedItems.map((rel) => {
                const relPrice = resolveItemPrice(rel, currencyCode);
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectItem(rel.id)}
                    className="surface-card rounded-[16px] p-3.5 text-left hover:border-[var(--border-strong)] transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-[10px] font-mono-code text-accent mb-1">
                        {rel.category}
                      </div>
                      <div className="font-display font-bold text-sm text-primary leading-snug">
                        {rel.title}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-hairline">
                      <span className="font-mono-code font-semibold text-primary">
                        {relPrice.formatted}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-accent font-medium">
                        <span>View page</span>
                        <ArrowUpRight size={11} weight="bold" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
