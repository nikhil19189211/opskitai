import { useMemo, useState } from 'react';
import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  ChartBar,
  DownloadSimple,
  Eye,
  Globe,
  PencilSimple,
  Receipt,
  Table,
} from '@phosphor-icons/react';
import { EMPTY_ANALYTICS, PRODUCT_CATEGORIES, formatCountryLabel } from './adminConstants';

export default function AdminAnalytics({
  analytics,
  analyticsRange,
  loadingAnalytics,
  stats,
  products,
  reels,
  orders,
  onChangeRange,
  onEditProductById,
  onGoToOrders,
}) {
  const [sortBy, setSortBy] = useState('total');
  const [sortDir, setSortDir] = useState('desc');
  const [chartViewMode, setChartViewMode] = useState('chart');
  const [selectedDay, setSelectedDay] = useState(null);

  const aSum = analytics?.summary || EMPTY_ANALYTICS.summary;
  const byItem = analytics?.byItem || {};
  const daily = analytics?.dailySeries || [];
  const countries = analytics?.topCountries || [];

  const activeDay = useMemo(() => {
    if (!daily.length) return null;
    if (selectedDay) {
      const match = daily.find((d) => d.day === selectedDay);
      if (match) return match;
    }
    return daily[daily.length - 1];
  }, [daily, selectedDay]);

  const maxDailyTraffic = Math.max(
    1,
    ...daily.map((d) => Math.max(d.pageViews || 0, (d.itemViews || 0) + (d.itemDownloads || 0)))
  );
  const totalCountryVisits = Math.max(
    1,
    countries.reduce((acc, c) => acc + (c.visits || 0), 0)
  );

  const conversionRate =
    aSum.itemViews > 0 ? Math.round((aSum.itemDownloads / aSum.itemViews) * 100) : 0;

  const rankedItems = useMemo(() => {
    const rows = products.map((p) => {
      const m = byItem[p.id] || { views: 0, downloads: 0, checkouts: 0 };
      const paidCount = orders.filter((o) => o.item_id === p.id).length;
      return {
        id: p.id,
        title: p.title,
        category: p.category,
        pricingType: p.pricingType,
        published: p.published !== false,
        statusBadge: p.statusBadge || (p.isLatest ? 'Latest' : ''),
        views: m.views,
        downloads: m.downloads,
        checkouts: m.checkouts,
        paidCount,
        totalActivity: m.views + m.downloads + m.checkouts,
      };
    });

    const factor = sortDir === 'asc' ? -1 : 1;
    return rows.sort((a, b) => {
      if (sortBy === 'views') return factor * (b.views - a.views || b.downloads - a.downloads);
      if (sortBy === 'downloads') return factor * (b.downloads - a.downloads || b.views - a.views);
      return factor * (b.totalActivity - a.totalActivity || b.views - a.views);
    });
  }, [products, byItem, orders, sortBy, sortDir]);

  const sectionTotals = useMemo(() => {
    return PRODUCT_CATEGORIES.map((cat) => {
      const list = rankedItems.filter((i) => i.category === cat);
      const views = list.reduce((s, i) => s + i.views, 0);
      const downloads = list.reduce((s, i) => s + i.downloads, 0);
      return {
        category: cat,
        items: list.length,
        views,
        downloads,
        rate: views > 0 ? Math.round((downloads / views) * 100) : 0,
      };
    });
  }, [rankedItems]);

  function toggleSort(col) {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  }

  const otherCurrencies = Object.entries(stats?.otherRevenueByCurrency || {});

  return (
    <div className="space-y-5">
      {/* Primary Business KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="admin-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-secondary">
            <span>India Revenue (Razorpay)</span>
            <Receipt size={15} weight="bold" className="text-[var(--admin-accent-text)]" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-2xl text-primary mt-1.5 tabular-nums">
            ₹{Number(stats?.inrRevenue || 0).toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-muted mt-1">All-time settled INR</div>
        </div>

        <div className="admin-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-secondary">
            <span>Global Revenue (Dodo)</span>
            <Globe size={15} weight="bold" className="text-[var(--admin-success-text)]" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-2xl text-primary mt-1.5 tabular-nums">
            ${Number(stats?.usdRevenue || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-muted mt-1 truncate">
            {otherCurrencies.length > 0
              ? otherCurrencies.map(([cur, amt]) => `${cur} ${amt.toLocaleString()}`).join(' · ')
              : 'All-time settled USD'}
          </div>
        </div>

        <div className="admin-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-secondary">
            <span>Paid Orders (D1)</span>
            <Receipt size={15} weight="bold" className="text-secondary" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-2xl text-primary mt-1.5 tabular-nums">
            {Number(stats?.totalOrders || 0).toLocaleString()}
          </div>
          <div className="text-xs mt-1">
            {stats?.failedEmails > 0 ? (
              <button
                type="button"
                onClick={onGoToOrders}
                className="font-semibold text-[var(--admin-danger-text)] hover:underline cursor-pointer"
              >
                {stats.failedEmails} delivery email failed
              </button>
            ) : (
              <span className="text-[var(--admin-success-text)] font-medium">All emails delivered</span>
            )}
          </div>
        </div>

        <div className="admin-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-secondary">
            <span>PDF Engagement ({analyticsRange})</span>
            <DownloadSimple size={15} weight="bold" className="text-[var(--admin-accent-text)]" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-2xl text-primary mt-1.5 tabular-nums">
            {aSum.itemDownloads.toLocaleString()}{' '}
            <span className="text-sm font-mono-code font-normal text-muted">
              / {aSum.itemViews.toLocaleString()} views
            </span>
          </div>
          <div className="text-xs text-muted mt-1 tabular-nums">
            {conversionRate}% download rate · {products.length} items · {reels.length} reels
          </div>
        </div>
      </div>

      {/* Visitors & Daily Traffic Panel */}
      <div className="admin-card rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-primary">
              Visitors &amp; Traffic Telemetry
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              Privacy-safe daily unique visitors, PDF opens, downloads, and checkout intents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="admin-inset inline-flex items-center p-0.5 rounded-lg gap-0.5" role="group" aria-label="Analytics time range">
              {[
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: 'all', label: 'All Time' },
              ].map((opt) => {
                const active = analyticsRange === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={loadingAnalytics}
                    aria-busy={loadingAnalytics && active}
                    onClick={() => onChangeRange(opt.id)}
                    aria-pressed={active}
                    className={`min-h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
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

            <div className="admin-inset inline-flex items-center p-0.5 rounded-lg gap-0.5" role="group" aria-label="Traffic display mode">
              <button
                type="button"
                aria-pressed={chartViewMode === 'chart'}
                onClick={() => setChartViewMode('chart')}
                className={`inline-flex items-center gap-1 min-h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                  chartViewMode === 'chart'
                    ? 'bg-[var(--admin-surface)] text-primary shadow-xs font-semibold'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <ChartBar size={13} weight="bold" aria-hidden="true" />
                <span>Chart</span>
              </button>
              <button
                type="button"
                aria-pressed={chartViewMode === 'table'}
                onClick={() => setChartViewMode('table')}
                className={`inline-flex items-center gap-1 min-h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                  chartViewMode === 'table'
                    ? 'bg-[var(--admin-surface)] text-primary shadow-xs font-semibold'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <Table size={13} weight="bold" aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>

            <button
              type="button"
              disabled={loadingAnalytics}
              aria-busy={loadingAnalytics}
              onClick={() => onChangeRange(analyticsRange)}
              aria-label="Refresh analytics"
              className="min-h-9 min-w-9 px-2.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-primary hover:bg-[var(--admin-subtle)] inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowClockwise
                size={14}
                weight="bold"
                className={loadingAnalytics ? 'animate-spin motion-reduce:animate-none' : ''}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Sub-metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="admin-inset rounded-lg p-3">
            <div className="text-xs font-medium text-secondary">Today Unique</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              {aSum.todayVisitors.toLocaleString()}
            </div>
            <div className="text-xs text-muted mt-0.5 tabular-nums">
              {aSum.todayPageViews.toLocaleString()} pageviews
            </div>
          </div>

          <div className="admin-inset rounded-lg p-3">
            <div className="text-xs font-medium text-secondary">Unique ({analyticsRange})</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              {aSum.uniqueVisitors.toLocaleString()}
            </div>
            <div className="text-xs text-muted mt-0.5 tabular-nums">
              {aSum.pageViews.toLocaleString()} total pageviews
            </div>
          </div>

          <div className="admin-inset rounded-lg p-3">
            <div className="text-xs font-medium text-secondary">PDF Opens</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              {aSum.itemViews.toLocaleString()}
            </div>
            <div className="text-xs text-muted mt-0.5 tabular-nums">
              +{aSum.reelClicks.toLocaleString()} reel clicks
            </div>
          </div>

          <div className="admin-inset rounded-lg p-3">
            <div className="text-xs font-medium text-secondary">Checkout Opens</div>
            <div className="font-display font-bold text-xl text-primary mt-1 tabular-nums">
              {aSum.checkoutOpens.toLocaleString()}
            </div>
            <div className="text-xs text-muted mt-0.5">Paid modal triggers</div>
          </div>
        </div>

        {/* 14-Day Traffic Chart / Accessible Data Table */}
        <div className="admin-inset rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-sm text-primary">
                Daily Traffic Trend (Last 14 Active Days)
              </h3>
              {activeDay && chartViewMode === 'chart' && (
                <p className="text-xs text-secondary mt-0.5 font-mono-code tabular-nums" aria-live="polite">
                  {activeDay.day}: {activeDay.uniqueVisitors} unique · {activeDay.pageViews} pageviews ·{' '}
                  {activeDay.itemViews} PDF views · {activeDay.itemDownloads} downloads
                </p>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[var(--text-primary)]" aria-hidden="true" /> Pageviews
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent)]" aria-hidden="true" /> Item Views + DL
              </span>
            </div>
          </div>

          {daily.length === 0 ? (
            <p className="text-xs text-secondary py-6 text-center">
              No visitor traffic recorded in D1 yet. Visit the storefront via Cloudflare Pages or{' '}
              <code className="font-mono-code">wrangler pages dev</code> to record events.
            </p>
          ) : chartViewMode === 'table' ? (
            <div className="overflow-x-auto bg-[var(--admin-surface)] rounded-lg border border-[var(--admin-border)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-secondary font-medium">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Unique</th>
                    <th className="py-2.5 px-3 text-right">Pageviews</th>
                    <th className="py-2.5 px-3 text-right">PDF Views</th>
                    <th className="py-2.5 px-3 text-right">Downloads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {daily.map((d) => (
                    <tr key={d.day}>
                      <td className="py-2 px-3 font-mono-code text-primary">{d.day}</td>
                      <td className="py-2 px-3 text-right font-mono-code tabular-nums">{d.uniqueVisitors}</td>
                      <td className="py-2 px-3 text-right font-mono-code tabular-nums">{d.pageViews}</td>
                      <td className="py-2 px-3 text-right font-mono-code tabular-nums">{d.itemViews}</td>
                      <td className="py-2 px-3 text-right font-mono-code font-semibold text-[var(--admin-success-text)] tabular-nums">
                        {d.itemDownloads}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="relative pt-2">
              <div className="pointer-events-none absolute inset-x-0 top-2 bottom-6 flex flex-col justify-between" aria-hidden="true">
                <div className="border-t border-dashed border-[var(--admin-border)]" />
                <div className="border-t border-dashed border-[var(--admin-border)]" />
                <div className="border-t border-[var(--admin-border)]" />
              </div>
              <div className="relative grid grid-flow-col auto-cols-fr gap-1.5 sm:gap-2 items-end h-36">
                {daily.map((d) => {
                  const pvPct = Math.max(6, Math.round(((d.pageViews || 0) / maxDailyTraffic) * 100));
                  const itemAct = (d.itemViews || 0) + (d.itemDownloads || 0);
                  const itemPct = itemAct > 0 ? Math.max(6, Math.round((itemAct / maxDailyTraffic) * 100)) : 0;
                  const isSelected = activeDay?.day === d.day;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedDay(d.day)}
                      onFocus={() => setSelectedDay(d.day)}
                      onMouseEnter={() => setSelectedDay(d.day)}
                      aria-label={`${d.day}: ${d.uniqueVisitors} unique visitors, ${d.pageViews} pageviews, ${d.itemViews} PDF views, ${d.itemDownloads} downloads`}
                      aria-pressed={isSelected}
                      className={`group flex flex-col items-center justify-end h-full gap-1.5 min-w-0 rounded-md p-1 cursor-pointer transition-colors ${
                        isSelected ? 'bg-[var(--admin-surface)] ring-1 ring-[var(--border-strong)]' : 'hover:bg-[var(--admin-surface)]/60'
                      }`}
                    >
                      <span className="w-full flex items-end justify-center gap-1 flex-1 min-h-0">
                        <span
                          style={{ height: `${pvPct}%` }}
                          className="w-2 sm:w-2.5 rounded-t-xs bg-[var(--text-primary)]/85 transition-all"
                        />
                        <span
                          style={{ height: `${itemPct}%` }}
                          className="w-2 sm:w-2.5 rounded-t-xs bg-[var(--accent)] transition-all"
                        />
                      </span>
                      <span className="font-mono-code text-[11px] text-secondary truncate max-w-full">
                        {d.day.slice(5)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section Summary + Top Countries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="admin-card rounded-xl p-4 sm:p-5 space-y-3">
          <h3 className="font-display font-bold text-sm text-primary">Section Breakdown</h3>
          <div className="space-y-2">
            {sectionTotals.map((sec) => (
              <div
                key={sec.category}
                className="admin-inset rounded-lg px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-display font-semibold text-primary">{sec.category}</span>
                  <span className="font-mono-code text-xs text-muted ml-2">
                    {sec.items} {sec.items === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <div className="font-mono-code text-xs flex items-center gap-3 tabular-nums shrink-0">
                  <span className="text-primary">{sec.views} views</span>
                  <span className="text-[var(--admin-success-text)] font-semibold">{sec.downloads} DL</span>
                  <span className="text-secondary">({sec.rate}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-card rounded-xl p-4 sm:p-5 space-y-3">
          <h3 className="font-display font-bold text-sm text-primary">Top Visitor Countries</h3>
          {countries.length === 0 ? (
            <p className="text-xs text-secondary py-4">No country telemetry recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {countries.map((c) => {
                const pct = Math.round((c.visits / totalCountryVisits) * 100);
                return (
                  <div key={c.country} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-primary">{formatCountryLabel(c.country)}</span>
                      <span className="font-mono-code text-secondary tabular-nums">
                        {c.visits.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--admin-subtle)] overflow-hidden border border-[var(--admin-border)]">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className="h-full rounded-full bg-[var(--accent)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Item Leaderboard */}
      <div className="admin-card rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-primary">
              Item Views &amp; Downloads Leaderboard
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Top 3 active items receive a Popular indicator. Click Edit to update any item.
            </p>
          </div>

          <div className="admin-inset inline-flex items-center p-0.5 rounded-lg gap-0.5" role="group" aria-label="Leaderboard sort order">
            {[
              { id: 'total', label: 'Top Activity' },
              { id: 'views', label: 'Most Viewed' },
              { id: 'downloads', label: 'Most Downloaded' },
            ].map((opt) => {
              const active = sortBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSortBy(opt.id);
                    setSortDir('desc');
                  }}
                  className={`min-h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-secondary font-medium">
                <th className="py-2.5 pr-3">Item</th>
                <th className="py-2.5 pr-3">Section</th>
                <th
                  className="py-2.5 pr-3 text-right"
                  aria-sort={sortBy === 'views' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort('views')}
                    className="inline-flex items-center gap-1 font-medium text-secondary hover:text-primary cursor-pointer"
                  >
                    <span>Views</span>
                    {sortBy === 'views' &&
                      (sortDir === 'asc' ? <CaretUp size={12} weight="bold" aria-hidden="true" /> : <CaretDown size={12} weight="bold" aria-hidden="true" />)}
                  </button>
                </th>
                <th
                  className="py-2.5 pr-3 text-right"
                  aria-sort={sortBy === 'downloads' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort('downloads')}
                    className="inline-flex items-center gap-1 font-medium text-secondary hover:text-primary cursor-pointer"
                  >
                    <span>Downloads</span>
                    {sortBy === 'downloads' &&
                      (sortDir === 'asc' ? <CaretUp size={12} weight="bold" aria-hidden="true" /> : <CaretDown size={12} weight="bold" aria-hidden="true" />)}
                  </button>
                </th>
                <th className="py-2.5 pr-3 text-right">Buy / Paid</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {rankedItems.map((row, idx) => (
                <tr key={row.id} className="align-middle hover:bg-[var(--admin-subtle)]/50">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {idx < 3 && row.totalActivity > 0 && sortDir === 'desc' && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-mono-code font-semibold bg-[var(--accent-soft)] text-[var(--admin-accent-text)] shrink-0">
                          #{idx + 1} Popular
                        </span>
                      )}
                      <span className="font-display font-medium text-primary truncate">{row.title}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono-code text-secondary">{row.category}</td>
                  <td className="py-2.5 pr-3 text-right font-mono-code font-semibold text-primary tabular-nums">
                    {row.views.toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono-code font-semibold text-[var(--admin-success-text)] tabular-nums">
                    {row.downloads.toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono-code text-secondary tabular-nums">
                    {row.pricingType === 'paid' ? `${row.checkouts} / ${row.paidCount}` : 'Free'}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="text-xs text-secondary">
                      {!row.published ? 'Draft' : row.statusBadge || 'Published'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onEditProductById(row.id)}
                      className="inline-flex items-center gap-1 min-h-8 px-2.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer"
                    >
                      <PencilSimple size={12} weight="bold" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
