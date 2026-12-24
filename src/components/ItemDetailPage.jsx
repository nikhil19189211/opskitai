import { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenText,
  Check,
  CheckCircle,
  CheckSquare,
  Clock,
  ClockCountdown,
  Code,
  Copy,
  DownloadSimple,
  FolderOpen,
  InstagramLogo,
  LinkSimple,
  ListChecks,
  Package,
  Question,
  ShareNetwork,
  ShoppingBagOpen,
  Table as TableIcon,
  Terminal,
  WarningCircle,
} from '@phosphor-icons/react';
import { CATALOG_ITEMS } from '../data/catalog';
import { resolveItemPrice } from '../utils/currency';
import { getSafeExternalUrl } from '../utils/url';

export default function ItemDetailPage({
  item,
  allItems = CATALOG_ITEMS,
  currencyCode,
  onBack,
  onSelectItem,
  onBuyOrDownload,
  onNotify,
}) {
  const [copiedCmdIdx, setCopiedCmdIdx] = useState(null);
  const [copiedPromptIdx, setCopiedPromptIdx] = useState(null);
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
  const isPaid = item.pricingType === 'paid';

  const relatedItems = allItems.filter((other) => other.id !== item.id)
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

  async function copyPrompt(text, idx) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPromptIdx(idx);
      setTimeout(() => setCopiedPromptIdx(null), 1600);
      onNotify?.('Copied to clipboard');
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
    <article className="py-4 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1140px] mx-auto space-y-4 sm:space-y-6">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 h-7 sm:h-8 px-2.5 sm:px-3 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--surface-muted)] text-primary border border-hairline text-[11px] sm:text-xs font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3 sm:w-[13px] sm:h-[13px]" weight="bold" aria-hidden="true" />
            <span>Back to Catalog</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 h-7 sm:h-8 px-2.5 sm:px-3 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--accent-soft)] text-secondary hover:text-accent border border-hairline text-[11px] sm:text-xs font-medium transition-colors cursor-pointer"
          >
            <ShareNetwork className="w-3 h-3 sm:w-[13px] sm:h-[13px]" weight="bold" aria-hidden="true" />
            <span>Share Link</span>
          </button>
        </div>

        {/* Two-Column Editorial + Sticky Action Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_310px] lg:grid-rows-[auto_1fr] gap-4 sm:gap-6 lg:gap-x-8 lg:gap-y-6 items-start">
          {/* Hero Detail Card */}
          <header className="lg:col-start-1 lg:row-start-1 surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-3 sm:space-y-4">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {item.isLatest && (
                  <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-semibold bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs">
                    <span className="w-1 h-1 rounded-full bg-[var(--accent-ink)]" aria-hidden="true" />
                    Latest
                  </span>
                )}

                <span className="inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium bg-[var(--surface-muted)] text-secondary border border-hairline">
                  {item.category}
                </span>

                <span
                  className={`inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-medium ${
                    isPaid
                      ? 'bg-[var(--accent-soft)] text-accent'
                      : 'bg-[var(--success-soft)] text-[var(--success)]'
                  }`}
                >
                  {isPaid ? `Paid · ${price.formatted}` : 'Free'}
                </span>

                {item.version && (
                  <span className="font-mono-code text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md bg-[var(--bg)] text-muted border border-hairline">
                    {item.version}
                  </span>
                )}

                {item.updatedAt && (
                  <span className="font-mono-code text-[9px] sm:text-[10px] text-muted">
                    Updated: {item.updatedAt}
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-display font-bold text-lg sm:text-3xl tracking-[-0.02em] leading-snug sm:leading-tight text-primary">
                  {item.title}
                </h1>
                <p className="mt-1.5 sm:mt-2.5 text-xs sm:text-[15px] text-secondary leading-[1.6]">
                  {item.summary}
                </p>
              </div>

              <div className="flex flex-wrap gap-1 sm:gap-1.5 pt-0.5 sm:pt-1">
                {item.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2 sm:px-2.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-mono-code bg-[var(--bg)] text-secondary border border-hairline"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </header>

          {/* Action Sidebar: placed above Overview on mobile, sticky right column on desktop */}
          <aside className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-20 space-y-3 sm:space-y-4">
            <div className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-5 space-y-3 sm:space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-[9px] sm:text-[10px] font-mono-code uppercase tracking-wider text-muted">
                    {isPaid ? 'Lifetime Access' : 'Open Resource'}
                  </div>
                  <div className="font-display font-bold text-xl sm:text-2xl text-primary tabular-nums mt-0.5">
                    {price.formatted}
                  </div>
                </div>
                <span className="font-mono-code text-[10px] sm:text-[11px] px-2 py-0.5 rounded-md bg-[var(--surface-muted)] text-muted">
                  {item.fileSize}
                </span>
              </div>

              <div className="space-y-1 text-[10px] sm:text-[11px] text-secondary border-t border-b border-hairline py-2.5 sm:py-3">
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
                <button
                  type="button"
                  onClick={() => onBuyOrDownload(item)}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] sm:text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {isPaid ? (
                    <>
                      <ShoppingBagOpen className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                      <span>Buy &amp; Email Delivery {price.formatted}</span>
                    </>
                  ) : (
                    <>
                      <DownloadSimple className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
                      <span>Get Free (Download)</span>
                    </>
                  )}
                </button>

                {safeDemoUrl && (
                  <a
                    href={safeDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 px-3.5 sm:px-4 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-[11px] sm:text-xs font-medium transition-colors"
                  >
                    <InstagramLogo className="w-3.5 h-3.5 text-accent" weight="bold" aria-hidden="true" />
                    <span>Watch Reel on Instagram</span>
                    <ArrowUpRight className="w-3 h-3" weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>

              {/* Section Jump Links */}
              <div className="pt-0.5 flex flex-wrap gap-1.5">
                {item.guide && (
                  <a
                    href="#detail-guide"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('detail-guide')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg)] border border-hairline text-[10px] sm:text-[11px] text-secondary hover:text-accent"
                  >
                    Setup Steps
                  </a>
                )}
                {item.prompts?.length > 0 && (
                  <a
                    href="#detail-prompts"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('detail-prompts')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg)] border border-hairline text-[10px] sm:text-[11px] text-secondary hover:text-accent"
                  >
                    Prompts &amp; Code
                  </a>
                )}
                {item.tables?.length > 0 && (
                  <a
                    href="#detail-tables"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('detail-tables')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg)] border border-hairline text-[10px] sm:text-[11px] text-secondary hover:text-accent"
                  >
                    Specs &amp; Tables
                  </a>
                )}
                {item.fileTree?.length > 0 && (
                  <a
                    href="#detail-tree"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('detail-tree')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg)] border border-hairline text-[10px] sm:text-[11px] text-secondary hover:text-accent"
                  >
                    Folder Tree
                  </a>
                )}
              </div>
            </div>
          </aside>

          {/* Main Sections (Overview through FAQs) */}
          <div className="lg:col-start-1 lg:row-start-2 min-w-0 space-y-4 sm:space-y-6">
            {/* Full Overview */}
            {item.overview?.length > 0 && (
              <section className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-2.5 sm:space-y-3">
                <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                  Overview
                </h2>
                <div className="space-y-2.5 sm:space-y-3 text-[11px] sm:text-sm text-secondary leading-[1.6]">
                  {item.overview.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>

                {item.highlights?.length > 0 && (
                  <ul className="pt-2 space-y-1.5 sm:space-y-2 border-t border-hairline">
                    {item.highlights.map((hl) => (
                      <li key={hl} className="flex items-start gap-2 text-[11px] sm:text-[13px] text-primary leading-relaxed">
                        <CheckCircle
                          className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] text-[var(--success)] shrink-0 mt-0.5"
                          weight="fill"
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
              <section className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent" weight="duotone" aria-hidden="true" />
                  <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                    What&apos;s Included
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  {item.deliverables.map((del) => (
                    <div key={del.label} className="surface-inset rounded-xl p-2.5 sm:p-3 space-y-0.5 sm:space-y-1">
                      <div className="font-display font-semibold text-[11px] sm:text-[13px] text-primary">
                        {del.label}
                      </div>
                      <p className="text-[10px] sm:text-xs text-secondary">{del.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Inline Step-by-Step Setup Playbook */}
            {item.guide && (
              <section id="detail-guide" className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-3 sm:space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpenText className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent" weight="duotone" aria-hidden="true" />
                    <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                      Setup Playbook
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono-code text-[10px] sm:text-[11px] text-accent">
                    <Clock className="w-3 h-3 sm:w-[13px] sm:h-[13px]" weight="bold" aria-hidden="true" />
                    <span>{item.guide.duration || 'Quick Setup'}</span>
                  </span>
                </div>

                {item.guide.prerequisites?.length > 0 && (
                  <div className="surface-inset rounded-xl p-2.5 sm:p-3">
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-primary mb-1.5 sm:mb-2">
                      <ListChecks className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent" weight="bold" aria-hidden="true" />
                      <span>Prerequisites</span>
                    </div>
                    <div className="flex flex-wrap gap-1 sm:gap-1.5">
                      {item.guide.prerequisites.map((req) => (
                        <span
                          key={req}
                          className="px-2 sm:px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[10px] sm:text-[11px] text-secondary"
                        >
                          {req}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 sm:space-y-3">
                  {item.guide.steps.map((step, idx) => (
                    <div key={step.title} className="rounded-xl p-3 sm:p-3.5 bg-[var(--bg)] border border-hairline min-w-0">
                      <h3 className="font-display font-semibold text-xs sm:text-sm text-primary">
                        {step.title}
                      </h3>
                      {step.note && (
                        <p className="mt-1 text-[11px] sm:text-xs text-secondary leading-relaxed">{step.note}</p>
                      )}

                      {step.command && (
                        <div className="mt-2 sm:mt-2.5 rounded-lg bg-[#1C1917] text-[#F8F5F0] p-2 sm:p-2.5 flex items-start justify-between gap-2 min-w-0">
                          <div className="flex items-start gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar">
                            <Terminal className="w-3 h-3 sm:w-[13px] sm:h-[13px] text-[#FB923C] shrink-0 mt-0.5" aria-hidden="true" />
                            <code className="font-mono-code text-[10px] sm:text-[11px] whitespace-pre leading-relaxed">
                              {step.command}
                            </code>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyCommand(step.command, idx)}
                            aria-label={`Copy command for ${step.title}`}
                            className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 sm:py-1 rounded-md bg-white/10 hover:bg-white/20 text-[9px] sm:text-[10px] font-medium transition-colors cursor-pointer"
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

            {/* Copy-Paste Prompts & Code Blocks */}
            {item.prompts?.length > 0 && (
              <section id="detail-prompts" className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent" weight="duotone" aria-hidden="true" />
                  <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                    Copy-Paste Prompts &amp; Snippets
                  </h2>
                </div>

                <div className="space-y-3 sm:space-y-4">
                  {item.prompts.map((block, idx) => (
                    <div
                      key={block.title}
                      className="rounded-xl overflow-hidden bg-[#1C1917] text-[#F8F5F0] border border-[#292524]"
                    >
                      <div className="px-3 sm:px-3.5 py-2 sm:py-2.5 bg-white/5 border-b border-white/10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <span className="font-display font-semibold text-[11px] sm:text-xs text-[#FFFDF9] truncate">
                            {block.title}
                          </span>
                          {block.badge && (
                            <span className="hidden min-[380px]:inline-block shrink-0 px-1.5 sm:px-2 py-0.5 rounded-full bg-[#C2410C]/30 text-[#FDBA74] font-mono-code text-[8px] sm:text-[9px] uppercase tracking-wider">
                              {block.badge}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => copyPrompt(block.content, idx)}
                          aria-label={`Copy ${block.title}`}
                          className="shrink-0 inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md bg-white/10 hover:bg-white/20 text-[9px] sm:text-[10px] font-medium transition-colors cursor-pointer"
                        >
                          {copiedPromptIdx === idx ? (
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
                      <pre className="p-3 sm:p-3.5 font-mono-code text-[10px] sm:text-[11px] leading-[1.6] text-[#F5EFE6] overflow-x-auto whitespace-pre-wrap break-words">
                        {block.content}
                      </pre>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Reference & Comparison Tables */}
            {item.tables?.length > 0 && (
              <section id="detail-tables" className="space-y-3 sm:space-y-4">
                {item.tables.map((tbl) => (
                  <div key={tbl.title} className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-2.5 sm:space-y-3">
                    <div className="flex items-center gap-2">
                      <TableIcon className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent" weight="duotone" aria-hidden="true" />
                      <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                        {tbl.title}
                      </h2>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-hairline">
                      <table className="w-full text-left border-collapse text-[11px] sm:text-xs">
                        <thead>
                          <tr className="bg-[var(--text-primary)] text-[var(--bg-elevated)]">
                            {tbl.headers.map((h) => (
                              <th
                                key={h}
                                className="px-2.5 sm:px-3 py-2 sm:py-2.5 font-mono-code text-[9px] sm:text-[10px] uppercase tracking-wider font-semibold whitespace-nowrap"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border)] bg-[var(--bg-elevated)]">
                          {tbl.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-[var(--surface-muted)]/45">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-2.5 sm:px-3 py-2 sm:py-2.5 align-top leading-relaxed ${
                                    cIdx === 0
                                      ? 'font-medium text-primary whitespace-nowrap'
                                      : 'text-secondary'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Checklists & Safety Rules */}
            {item.checklists?.length > 0 && (
              <section className="space-y-3 sm:space-y-4">
                {item.checklists.map((chk) => {
                  const isWarning = chk.tone === 'warning';
                  return (
                    <div
                      key={chk.title}
                      className={`rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-2.5 sm:space-y-3 border ${
                        isWarning
                          ? 'bg-[var(--accent-soft)]/55 border-[var(--accent)]/35'
                          : 'surface-card'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isWarning ? (
                          <WarningCircle className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent shrink-0" weight="fill" aria-hidden="true" />
                        ) : (
                          <CheckSquare className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-[var(--success)] shrink-0" weight="duotone" aria-hidden="true" />
                        )}
                        <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                          {chk.title}
                        </h2>
                      </div>
                      <ul className="space-y-1.5 sm:space-y-2">
                        {chk.items.map((line) => (
                          <li key={line} className="flex items-start gap-2 text-[11px] sm:text-[13px] text-secondary leading-relaxed">
                            <span
                              aria-hidden="true"
                              className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                isWarning ? 'bg-[var(--accent)]' : 'bg-[var(--success)]'
                              }`}
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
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
              <section id="detail-tree" className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderOpen className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent shrink-0" weight="duotone" aria-hidden="true" />
                    <h2 className="font-display font-bold text-sm sm:text-lg text-primary truncate">
                      Complete Folder Structure
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={copyFolderTree}
                    className="inline-flex items-center gap-1 h-6 sm:h-7 px-2 sm:px-2.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-[10px] sm:text-[11px] font-medium text-primary hover:text-accent border border-hairline cursor-pointer shrink-0"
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

                <div className="surface-inset rounded-xl p-3 sm:p-3.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2 font-mono-code text-[10px] sm:text-[11px] text-muted">
                    <span className="truncate">{item.archiveName}</span>
                    <span className="shrink-0">{item.fileSize}</span>
                  </div>
                  <pre className="font-mono-code text-[10px] sm:text-xs leading-[1.55] sm:leading-[1.6] text-secondary overflow-x-auto whitespace-pre max-w-full">
                    {item.fileTree.join('\n')}
                  </pre>
                </div>
              </section>
            )}

            {/* Official Links */}
            {item.links?.length > 0 && (
              <section className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-2.5 sm:space-y-3">
                <div className="flex items-center gap-2">
                  <LinkSimple className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent" weight="duotone" aria-hidden="true" />
                  <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                    Official Portals &amp; Repos
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.links.map((lnk) => {
                    const safe = getSafeExternalUrl(lnk.url);
                    if (!safe) return null;
                    return (
                      <a
                        key={lnk.label + lnk.url}
                        href={safe}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-[11px] sm:text-xs font-medium transition-colors"
                      >
                        <span>{lnk.label}</span>
                        <ArrowUpRight className="w-3 h-3" weight="bold" aria-hidden="true" />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {/* FAQs */}
            {item.faqs?.length > 0 && (
              <section className="surface-card rounded-[16px] sm:rounded-[20px] p-4 sm:p-6 space-y-2.5 sm:space-y-3">
                <div className="flex items-center gap-2">
                  <Question className="w-4 h-4 sm:w-[17px] sm:h-[17px] text-accent" weight="duotone" aria-hidden="true" />
                  <h2 className="font-display font-bold text-sm sm:text-lg text-primary">
                    Common Questions
                  </h2>
                </div>
                <div className="space-y-2 sm:space-y-2.5">
                  {item.faqs.map((faq) => (
                    <div key={faq.q} className="surface-inset rounded-xl p-3 sm:p-3.5 space-y-1">
                      <h3 className="font-display font-semibold text-[11px] sm:text-[13px] text-primary">
                        {faq.q}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-secondary leading-relaxed">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Related Projects & Guides */}
        {relatedItems.length > 0 && (
          <section className="pt-2 sm:pt-4 space-y-2.5 sm:space-y-3">
            <h2 className="font-display font-bold text-xs sm:text-base text-primary">
              More Projects, Resources &amp; Guides
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {relatedItems.map((rel) => {
                const relPrice = resolveItemPrice(rel, currencyCode);
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectItem(rel.id)}
                    className="surface-card rounded-[14px] sm:rounded-[16px] p-3 sm:p-3.5 text-left hover:border-[var(--border-strong)] transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-[9px] sm:text-[10px] font-mono-code text-accent mb-0.5 sm:mb-1">
                        {rel.category}
                      </div>
                      <div className="font-display font-bold text-xs sm:text-sm text-primary leading-snug">
                        {rel.title}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] pt-1.5 border-t border-hairline">
                      <span className="font-mono-code font-semibold text-primary">
                        {relPrice.formatted}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-accent font-medium">
                        <span>View page</span>
                        <ArrowUpRight className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]" weight="bold" aria-hidden="true" />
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
