import { useEffect, useRef, useState } from 'react';
import {
  X,
  ShieldCheck,
  CreditCard,
  DeviceMobile,
  Bank,
  CheckCircle,
  Copy,
  Check,
  ArrowSquareOut,
  EnvelopeSimple,
} from '@phosphor-icons/react';
import { resolveItemPrice } from '../utils/currency';
import { getSafeExternalUrl } from '../utils/url';

function buildCheckoutRedirectUrl(baseUrl, email, itemId) {
  try {
    const parsed = new URL(baseUrl, window.location.origin);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('stripe.com')) {
      parsed.searchParams.set('prefilled_email', email);
      parsed.searchParams.set('client_reference_id', itemId);
    } else if (host.includes('razorpay.com')) {
      parsed.searchParams.set('email', email);
      parsed.searchParams.set('item_id', itemId);
    }
    return parsed.toString();
  } catch {
    return baseUrl;
  }
}

function generatePreviewOrderId() {
  const bytes = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `ORD-PREVIEW-${hex}`;
}

export default function CheckoutModal({
  item,
  currencyCode,
  onClose,
  onNotify,
}) {
  const [method, setMethod] = useState(currencyCode === 'INR' ? 'upi' : 'card');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [step, setStep] = useState('pay');
  const [launchedUrl, setLaunchedUrl] = useState('');
  const [previewOrderId, setPreviewOrderId] = useState('');
  const [copied, setCopied] = useState(false);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!item) return;
    setStep('pay');
    setEmailError('');
    setLaunchedUrl('');
    setPreviewOrderId('');
    setCopied(false);
    setMethod(currencyCode === 'INR' ? 'upi' : 'card');
    const prevFocused = document.activeElement;
    closeBtnRef.current?.focus();

    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (prevFocused && typeof prevFocused.focus === 'function') {
        prevFocused.focus();
      }
    };
  }, [item, currencyCode, onClose]);

  if (!item) return null;

  const price = resolveItemPrice(item, currencyCode);
  const isIndia = currencyCode === 'INR';

  const rawPaymentUrl = isIndia
    ? item.razorpayUrl || item.checkoutUrl
    : item.stripeUrl || item.checkoutUrl;
  const externalCheckoutUrl = getSafeExternalUrl(rawPaymentUrl);

  const paymentTabs = isIndia
    ? [
        { id: 'upi', label: 'UPI / QR', icon: DeviceMobile },
        { id: 'card', label: 'Cards', icon: CreditCard },
        { id: 'net', label: 'NetBank', icon: Bank },
      ]
    : [
        { id: 'card', label: 'Intl Card', icon: CreditCard },
        { id: 'net', label: 'Express Pay', icon: DeviceMobile },
      ];

  function handlePay(e) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid email address for your download link and Order ID.');
      return;
    }

    setEmailError('');

    if (externalCheckoutUrl) {
      const targetUrl = buildCheckoutRedirectUrl(externalCheckoutUrl, trimmed, item.id);
      setLaunchedUrl(targetUrl);
      setStep('opened');
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      onNotify?.(`Checkout opened — download will be emailed to ${trimmed}`);
      return;
    }

    setStep('verifying');
    setTimeout(() => {
      const orderId = generatePreviewOrderId();
      setPreviewOrderId(orderId);
      setStep('success');
      onNotify?.(`Preview order ${orderId} created for ${trimmed}`);
    }, 700);
  }

  async function copyOrderId() {
    if (!previewOrderId) return;
    try {
      await navigator.clipboard.writeText(previewOrderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chk-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-xs"
    >
      <div className="surface-panel rounded-t-[22px] sm:rounded-[20px] max-w-sm w-full max-h-[92dvh] overflow-y-auto animate-panel">
        <div className="px-4 py-3.5 border-b border-hairline flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-muted">
              <ShieldCheck size={13} weight="fill" className="text-[var(--success)]" aria-hidden="true" />
              <span>{isIndia ? 'Razorpay UPI & Card' : 'Stripe Global Checkout'}</span>
            </div>
            <h2 id="chk-modal-title" className="font-display font-bold text-sm sm:text-base text-primary mt-0.5">
              {item.title}
            </h2>
            <p className="font-mono-code text-[11px] text-muted mt-0.5 truncate">
              {item.archiveName} · {item.fileSize}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="w-7 h-7 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent inline-flex items-center justify-center cursor-pointer"
            >
              <X size={13} weight="bold" aria-hidden="true" />
            </button>
            <div className="font-display font-bold text-base text-accent tabular-nums">
              {price.formatted}
            </div>
          </div>
        </div>

        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4">
          {step === 'pay' && (
            <form onSubmit={handlePay} noValidate className="space-y-3.5">
              <div>
                <label htmlFor="chk-email" className="block text-[11px] font-medium text-secondary mb-1">
                  Delivery Email
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder="you@college.edu"
                  className="field-input w-full h-10 sm:h-9 px-3 rounded-xl text-base sm:text-xs"
                  required
                />
                {emailError ? (
                  <p role="alert" className="mt-1 text-[11px] text-[var(--danger)]">
                    {emailError}
                  </p>
                ) : (
                  <p className="mt-1 text-[10px] text-muted">
                    Direct download link and Order ID are sent to this email right after payment.
                  </p>
                )}
              </div>

              <div>
                <div className="text-[11px] font-medium text-secondary mb-1">Payment Method</div>
                <div
                  className={`grid gap-1.5 ${
                    isIndia ? 'grid-cols-1 min-[320px]:grid-cols-3' : 'grid-cols-2'
                  }`}
                >
                  {paymentTabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = method === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMethod(tab.id)}
                        className={`h-9 px-2 rounded-xl border text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-accent font-semibold'
                            : 'bg-[var(--surface)] border-hairline text-secondary hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <Icon size={13} weight="bold" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="surface-inset rounded-xl p-2.5 text-[11px] text-secondary leading-relaxed">
                {externalCheckoutUrl ? (
                  <span>
                    Opens {isIndia ? 'Razorpay' : 'Stripe'} securely for{' '}
                    <strong className="text-primary">{price.formatted}</strong>. After payment, your{' '}
                    <strong className="text-primary">{item.archiveName}</strong> link arrives via email.
                  </span>
                ) : (
                  <span>
                    Preview mode: add <code className="font-mono-code">razorpayUrl</code> /{' '}
                    <code className="font-mono-code">stripeUrl</code> and <code className="font-mono-code">r2Key</code> in{' '}
                    <code className="font-mono-code">catalog.js</code> for live checkout and R2 email delivery.
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-3.5 rounded-full text-xs font-medium text-secondary hover:text-primary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  {externalCheckoutUrl ? (
                    <>
                      <span>Pay {price.formatted}</span>
                      <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                    </>
                  ) : (
                    <span>Preview Order {price.formatted}</span>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 'opened' && (
            <div className="py-3 text-center space-y-3.5">
              <div className="w-10 h-10 mx-auto rounded-full bg-[var(--accent-soft)] text-accent inline-flex items-center justify-center">
                <EnvelopeSimple size={21} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-primary">
                  Complete Payment in New Tab
                </h3>
                <p className="text-[11px] text-secondary mt-1 leading-relaxed">
                  Once paid, we email your private download link and Order ID straight to{' '}
                  <strong className="text-primary">{email}</strong>.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {launchedUrl && (
                  <a
                    href={launchedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold transition-colors"
                  >
                    <span>Re-open Checkout Tab</span>
                    <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-9 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary text-xs font-medium transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {step === 'verifying' && (
            <div className="py-8 text-center space-y-2.5">
              <div className="w-8 h-8 mx-auto rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
              <div className="font-display font-semibold text-sm text-primary">
                Simulating email delivery...
              </div>
              <p className="text-[11px] text-muted">Preparing preview receipt for {email}</p>
            </div>
          )}

          {step === 'success' && (
            <div className="py-3 text-center space-y-3.5">
              <div className="w-10 h-10 mx-auto rounded-full bg-[var(--success-soft)] text-[var(--success)] inline-flex items-center justify-center">
                <CheckCircle size={22} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-primary">
                  Preview Order Ready
                </h3>
                <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                  With R2 + Resend keys configured, <strong className="text-primary">{item.archiveName}</strong> is emailed to{' '}
                  <strong className="text-primary">{email}</strong> automatically after webhook confirmation.
                </p>
              </div>

              <div className="surface-inset rounded-xl p-2.5 flex items-center justify-between gap-2">
                <code className="font-mono-code text-[11px] font-semibold text-primary truncate">
                  {previewOrderId}
                </code>
                <button
                  type="button"
                  onClick={copyOrderId}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-hairline text-[11px] font-medium text-primary hover:text-accent shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check size={12} weight="bold" className="text-[var(--success)]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} weight="bold" aria-hidden="true" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full h-9 rounded-full bg-[var(--text-primary)] hover:bg-[var(--accent)] text-[var(--bg-elevated)] text-xs font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
