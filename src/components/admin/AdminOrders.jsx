import { useState } from 'react';
import { CheckCircle, MagnifyingGlass, WarningCircle, X } from '@phosphor-icons/react';

export default function AdminOrders({
  orders,
  totalOrdersCount,
  loadingData,
  busyAction,
  orderActionNotice,
  onClearNotice,
  onResendOrder,
}) {
  const [query, setQuery] = useState('');

  const filteredOrders = orders.filter((o) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [o.order_id, o.email, o.item_id, o.item_title, o.provider]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="admin-card rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base text-primary">
            Orders &amp; Fulfillment Log
          </h2>
          <p className="text-xs text-secondary mt-0.5">
            Showing {filteredOrders.length} of {totalOrdersCount || orders.length} recorded orders (latest 200 loaded).
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <MagnifyingGlass
            size={14}
            weight="bold"
            className="text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="order-search" className="sr-only">
            Search orders by email, Order ID, or product
          </label>
          <input
            id="order-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search email, Order ID, product..."
            className="admin-input h-10 sm:h-9 pl-9 pr-9 rounded-lg text-base sm:text-xs w-full"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear order search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md text-secondary hover:text-primary hover:bg-[var(--admin-subtle)] inline-flex items-center justify-center cursor-pointer"
            >
              <X size={13} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {orderActionNotice && (
        <div
          role={orderActionNotice.ok ? 'status' : 'alert'}
          className={`rounded-lg px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 ${
            orderActionNotice.ok
              ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
              : 'bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)]'
          }`}
        >
          <span>{orderActionNotice.message}</span>
          <button
            type="button"
            onClick={onClearNotice}
            aria-label="Dismiss order notice"
            className="w-6 h-6 rounded-md hover:bg-black/10 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X size={12} weight="bold" aria-hidden="true" />
          </button>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="admin-inset rounded-lg p-8 text-center space-y-2">
          <p className="text-xs text-secondary">
            {loadingData
              ? 'Loading orders...'
              : query
                ? `No orders match "${query}".`
                : 'No paid orders recorded in D1 yet.'}
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="min-h-8 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="space-y-2.5 md:hidden">
            {filteredOrders.map((o) => {
              const sending = busyAction === `resend-${o.order_id}`;
              const sentOk = o.email_sent !== 0;
              return (
                <div key={o.id} className="admin-inset rounded-lg p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-xs text-primary truncate">
                        {o.item_title}
                      </div>
                      <div className="font-mono-code text-xs text-secondary truncate mt-0.5">
                        {o.order_id} · <span className="capitalize">{o.provider}</span>
                      </div>
                    </div>
                    <span className="font-mono-code text-xs font-semibold text-primary shrink-0 tabular-nums">
                      {o.amount_label || o.currency}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-secondary truncate">{o.email}</div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          sentOk
                            ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                            : 'bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)]'
                        }`}
                      >
                        {sentOk ? (
                          <CheckCircle size={12} weight="fill" aria-hidden="true" />
                        ) : (
                          <WarningCircle size={12} weight="fill" aria-hidden="true" />
                        )}
                        <span>{sentOk ? 'Delivered' : 'Failed'}</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onResendOrder(o.order_id)}
                      disabled={sending}
                      aria-busy={sending}
                      className="inline-flex items-center min-h-9 px-3 rounded-lg bg-[var(--accent-soft)] text-[var(--admin-accent-text)] text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sending ? 'Sending...' : 'Resend Link'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-secondary font-medium">
                  <th className="py-2.5 pr-3">Order ID</th>
                  <th className="py-2.5 pr-3">Buyer Email</th>
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 pr-3">Provider</th>
                  <th className="py-2.5 pr-3">Delivery</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredOrders.map((o) => {
                  const sending = busyAction === `resend-${o.order_id}`;
                  const sentOk = o.email_sent !== 0;
                  return (
                    <tr key={o.id} className="hover:bg-[var(--admin-subtle)]/50">
                      <td className="py-2.5 pr-3 font-mono-code text-primary">{o.order_id}</td>
                      <td className="py-2.5 pr-3 text-secondary">{o.email}</td>
                      <td className="py-2.5 pr-3 text-primary font-medium">{o.item_title}</td>
                      <td className="py-2.5 pr-3 text-right font-mono-code tabular-nums">
                        {o.amount_label || o.currency}
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-secondary">{o.provider}</td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            sentOk
                              ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                              : 'bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)]'
                          }`}
                        >
                          {sentOk ? (
                            <CheckCircle size={12} weight="fill" aria-hidden="true" />
                          ) : (
                            <WarningCircle size={12} weight="fill" aria-hidden="true" />
                          )}
                          <span>{sentOk ? 'Delivered' : 'Failed'}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onResendOrder(o.order_id)}
                          disabled={sending}
                          aria-busy={sending}
                          className="inline-flex items-center min-h-8 px-3 rounded-lg bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--admin-accent-text)] hover:text-[var(--accent-ink)] text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {sending ? 'Sending...' : 'Resend Link'}
                        </button>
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
