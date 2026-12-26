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

export default function CheckoutModal({ item, currencyCode, onClose, onNotify }) {
  const [method, setMethod] = useState(currencyCode === 'INR' ? 'upi' : 'card');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [step, setStep] = useState('pay');
  const [launchedUrl, setLaunchedUrl] = useState('');
  const [previewOrderId, setPreviewOrderId] = useState('');
  const [copied, setCopied] = useState(false);

  const [showResend, setShowResend] = useState(false);
  const [resendOrderId, setResendOrderId] = useState('');
  const [resendStatus, setResendStatus] = useState('');
  const [resendBusy, setResendBusy] = useState(false);

  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!item) return;
    setStep('pay');
    setEmailError('');
    setLaunchedUrl('');
    setPreviewOrderId('');
    setCopied(false);
    setShowResend(false);
    setResendStatus('');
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

  const paymentTabs = isIndia
    ? [
        { id: 'upi', label: 'UPI / QR', icon: DeviceMobile },
        { id: 'card', label: 'Cards', icon: CreditCard },
        { id: 'net', label: 'NetBank', icon: Bank },
      ]
    : [
        { id: 'card', label: 'Intl Card', icon: CreditCard },
        { id: 'net', label: 'Apple / GPay', icon: DeviceMobile },
      ];

  async function handlePay(e) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid email address for your download link and Order ID.');
      return;
    }

    setEmailError('');
    setStep('verifying');

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: item.id,
          email: trimmed,
          currencyCode,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        const safeUrl = getSafeExternalUrl(data.checkoutUrl);
        if (safeUrl) {
          setLaunchedUrl(safeUrl);
          setStep('opened');
          window.open(safeUrl, '_blank', 'noopener,noreferrer');
          onNotify?.(`Checkout opened — download will be emailed to ${trimmed}`);
          return;
        }
        setPreviewOrderId(data.orderId || generatePreviewOrderId());
        setStep('success');
        onNotify?.(`Preview order created for ${trimmed}`);
        return;
      }
      if (contentType.includes('application/json')) {
        const errData = await res.json().catch(() => null);
        if (errData?.error) {
          setEmailError(errData.error);
          setStep('pay');
          return;
        }
      }
    } catch {
      // Fallback cleanly to static/preview flow in local Vite dev
    }

    const fallbackUrl = getSafeExternalUrl(isIndia ? item.razorpayUrl || item.checkoutUrl : item.checkoutUrl);
    if (fallbackUrl) {
      setLaunchedUrl(fallbackUrl);
      setStep('opened');
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const orderId = generatePreviewOrderId();
    setPreviewOrderId(orderId);
    setStep('success');
    onNotify?.(`Preview order ${orderId} created for ${trimmed}`);
  }

  async function handleResend(e) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedOrder = resendOrderId.trim();
    if (!trimmedEmail || !trimmedOrder) {
      setResendStatus('Enter both your delivery email and Order ID.');
      return;
    }

    setResendBusy(true);
    setResendStatus('');
    try {
      const res = await fetch('/api/orders/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, orderId: trimmedOrder }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setResendStatus(data.message || `Download link re-sent to ${trimmedEmail}.`);
      } else {
        setResendStatus(data.error || 'Could not find a matching paid order.');
      }
    } catch {
      setResendStatus('Resend API requires Cloudflare Pages + D1 deployment.');
    } finally {
      setResendBusy(false);
    }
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
              <span>{isIndia ? 'Razorpay UPI & Card' : 'Dodo Payments Global'}</span>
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

        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 space-y-3">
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
                    Expiring private R2 link and Order ID are sent straight to this email right after payment.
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
                Checkout routes automatically via{' '}
                <strong className="text-primary">{isIndia ? 'Razorpay (India INR)' : 'Dodo Payments (Global)'}</strong>.
                Verified webhooks email your private <strong className="text-primary">{item.archiveName}</strong> link automatically.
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
                  <span>Continue to Pay {price.formatted}</span>
                  <ArrowSquareOut size={13} weight="bold" aria-hidden="true" />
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
                Creating {isIndia ? 'Razorpay' : 'Dodo Payments'} session...
              </div>
              <p className="text-[11px] text-muted">Validating item pricing for {email}</p>
            </div>
          )}

          {step === 'success' && (
            <div className="py-3 text-center space-y-3.5">
              <div className="w-10 h-10 mx-auto rounded-full bg-[var(--success-soft)] text-[var(--success)] inline-flex items-center justify-center">
                <CheckCircle size={22} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-primary">
                  Preview Session Ready
                </h3>
                <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                  Add Razorpay / Dodo API keys + R2 bucket + Resend in Cloudflare Pages to charge{' '}
                  <strong className="text-primary">{price.formatted}</strong> and email{' '}
                  <strong className="text-primary">{email}</strong> automatically.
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

          {/* Compact Buyer Self-Serve Resend Toggle */}
          {step === 'pay' && (
            <div className="pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => setShowResend((prev) => !prev)}
                className="text-[11px] font-medium text-accent hover:underline cursor-pointer"
              >
                {showResend ? 'Hide resend form' : 'Already purchased? Resend link to email'}
              </button>

              {showResend && (
                <form onSubmit={handleResend} className="mt-2.5 space-y-2">
                  <input
                    type="text"
                    value={resendOrderId}
                    onChange={(e) => setResendOrderId(e.target.value)}
                    placeholder="Order / Payment ID (e.g. pay_...)"
                    className="field-input w-full h-8 px-2.5 rounded-lg font-mono-code text-[11px]"
                  />
                  <button
                    type="submit"
                    disabled={resendBusy}
                    className="w-full h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent border border-hairline text-[11px] font-semibold cursor-pointer"
                  >
                    {resendBusy ? 'Sending...' : 'Email Fresh Download Link'}
                  </button>
                  {resendStatus && (
                    <p className="text-[11px] text-secondary leading-snug">{resendStatus}</p>
                  )}
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
