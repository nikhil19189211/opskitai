import { useEffect, useRef, useState } from 'react';
import { CloudArrowUp, WarningCircle, X } from '@phosphor-icons/react';
import {
  EMPTY_PRODUCT,
  PRODUCT_CATEGORIES,
  STATUS_BADGES,
  isValidUrlOrRelativePath,
  normalizeSlug,
} from './adminConstants';
import { useFocusTrap } from './useFocusTrap';

export default function AdminProductDrawer({
  open,
  confirmOpen = false,
  editingProductId,
  initialProduct,
  existingProducts,
  busyAction,
  serverNotice,
  onClearServerNotice,
  onUploadFile,
  onSave,
  onClose,
}) {
  const [form, setForm] = useState(initialProduct || EMPTY_PRODUCT);
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorSummary, setErrorSummary] = useState([]);

  const drawerRef = useRef(null);
  const firstInputRef = useRef(null);
  const errorSummaryRef = useRef(null);
  const thumbInputRef = useRef(null);
  const assetInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const next = initialProduct || EMPTY_PRODUCT;
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
    setFieldErrors({});
    setErrorSummary([]);
  }, [open, initialProduct]);

  const isDirty = open && JSON.stringify(form) !== initialSnapshot;

  useFocusTrap({
    open,
    containerRef: drawerRef,
    initialFocusRef: firstInputRef,
    paused: confirmOpen,
    onEscape: () => {
      if (busyAction !== 'save-product') onClose(isDirty);
    },
  });

  useEffect(() => {
    if (!isDirty) return;
    function onBeforeUnload(e) {
      e.preventDefault();
      e.returnValue = '';
    }
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  if (!open) return null;

  const normalizedSlug = normalizeSlug(form.id);
  const duplicateSlug =
    !editingProductId && normalizedSlug
      ? existingProducts.find((p) => p.id === normalizedSlug)
      : null;

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
    if (serverNotice) onClearServerNotice?.();
  }

  function validateForm() {
    const errors = {};
    const summary = [];

    if (!normalizedSlug) {
      errors.id = 'Enter a lowercase slug ID (letters, numbers, hyphens).';
      summary.push({ id: 'prod-id', message: errors.id });
    } else if (duplicateSlug) {
      errors.id = `Slug "${normalizedSlug}" already belongs to "${duplicateSlug.title}".`;
      summary.push({ id: 'prod-id', message: errors.id });
    }

    if (!String(form.title || '').trim()) {
      errors.title = 'Enter a product title.';
      summary.push({ id: 'prod-title', message: errors.title });
    }

    if (form.pricingType === 'paid') {
      if (!Number.isFinite(Number(form.priceInr)) || Number(form.priceInr) < 0) {
        errors.priceInr = 'India price must be 0 or greater.';
        summary.push({ id: 'prod-inr', message: errors.priceInr });
      }
      if (!Number.isFinite(Number(form.priceUsd)) || Number(form.priceUsd) < 0) {
        errors.priceUsd = 'Global price must be 0 or greater.';
        summary.push({ id: 'prod-usd', message: errors.priceUsd });
      }
      const cleanR2Key = String(form.r2Key || '').trim();
      if (!cleanR2Key) {
        errors.r2Key = 'Upload a private .pdf or .zip file (or enter Private R2 Key) for paid delivery.';
        summary.push({ id: 'prod-r2key', message: errors.r2Key });
      } else if (cleanR2Key.startsWith('/') || cleanR2Key.includes('..') || cleanR2Key.includes('\\') || !/^[a-zA-Z0-9._/-]+$/.test(cleanR2Key)) {
        errors.r2Key = 'Private R2 Key must be a relative path like projects/slug/kit.zip (no spaces or leading /).';
        summary.push({ id: 'prod-r2key', message: errors.r2Key });
      }
    }

    if (!isValidUrlOrRelativePath(form.thumbnailUrl, { allowRelative: true })) {
      errors.thumbnailUrl = 'Enter a valid https:// URL or /path for the thumbnail.';
      summary.push({ id: 'prod-thumb', message: errors.thumbnailUrl });
    }

    if (!isValidUrlOrRelativePath(form.demoUrl, { allowRelative: false })) {
      errors.demoUrl = 'Instagram Reel URL must start with https://.';
      summary.push({ id: 'prod-demo', message: errors.demoUrl });
    }

    const cleanDl = String(form.downloadUrl || '').trim();
    if (!isValidUrlOrRelativePath(cleanDl, { allowRelative: true })) {
      errors.downloadUrl = 'Download URL must be a valid https:// URL or /path.';
      summary.push({ id: 'prod-dlurl', message: errors.downloadUrl });
    } else if (cleanDl) {
      const dup = existingProducts.find(
        (item) => String(item.downloadUrl || '').trim() === cleanDl && item.id !== normalizedSlug
      );
      if (dup) {
        errors.downloadUrl = `PDF "${cleanDl}" already belongs to "${dup.title}" (${dup.category}).`;
        summary.push({ id: 'prod-dlurl', message: errors.downloadUrl });
      }
    }

    if (!isValidUrlOrRelativePath(form.razorpayUrl, { allowRelative: false })) {
      errors.razorpayUrl = 'Razorpay fallback link must start with https://.';
      summary.push({ id: 'prod-rzp', message: errors.razorpayUrl });
    }

    setFieldErrors(errors);
    setErrorSummary(summary);
    if (summary.length > 0) {
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return false;
    }
    return true;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;
    onSave({
      ...form,
      id: normalizedSlug,
      mode: editingProductId ? 'upsert' : 'create',
    });
  }

  const saving = busyAction === 'save-product';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose(isDirty);
      }}
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
    >
      <div
        ref={drawerRef}
        className="w-full max-w-lg h-full bg-[var(--admin-surface)] border-l border-[var(--admin-border)] shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--admin-border)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="product-drawer-title" className="font-display font-bold text-base text-primary truncate">
              {editingProductId ? `Edit Product: ${editingProductId}` : 'Create Catalog Product'}
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              {isDirty ? 'Unsaved edits' : 'Saved changes sync directly to Cloudflare D1'}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => onClose(isDirty)}
            aria-label="Close product editor"
            className="w-9 h-9 rounded-lg hover:bg-[var(--admin-subtle)] text-secondary hover:text-primary inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorSummary.length > 0 && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              className="rounded-lg p-3 bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)] border border-red-200 space-y-1.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <WarningCircle size={15} weight="fill" aria-hidden="true" />
                <span>Please fix {errorSummary.length} validation issue{errorSummary.length > 1 ? 's' : ''}:</span>
              </div>
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {errorSummary.map((err) => (
                  <li key={err.id}>
                    <a
                      href={`#${err.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(err.id)?.focus();
                      }}
                      className="underline font-medium"
                    >
                      {err.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {serverNotice && (
            <div
              role={serverNotice.ok ? 'status' : 'alert'}
              className={`rounded-lg px-3.5 py-2.5 text-xs font-medium ${
                serverNotice.ok
                  ? 'bg-[var(--success-soft)] text-[var(--admin-success-text)]'
                  : 'bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)]'
              }`}
            >
              {serverNotice.message}
            </div>
          )}

          {/* Section 1: Basics */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              1. Basics
            </legend>

            <div>
              <label htmlFor="prod-id" className="block text-xs font-medium text-primary mb-1">
                Slug ID <span className="text-[var(--danger)]" aria-hidden="true">*</span>
              </label>
              <input
                ref={editingProductId ? undefined : firstInputRef}
                id="prod-id"
                type="text"
                readOnly={Boolean(editingProductId)}
                value={form.id}
                onChange={(e) => updateField('id', e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.id)}
                aria-describedby={fieldErrors.id ? 'prod-id-err' : 'prod-id-help'}
                placeholder="smart-campus-ai"
                className={`admin-input w-full h-10 sm:h-9 px-3 rounded-lg font-mono-code text-base sm:text-xs ${
                  editingProductId ? 'opacity-70 cursor-not-allowed bg-[var(--admin-subtle)]' : ''
                }`}
              />
              {fieldErrors.id ? (
                <p id="prod-id-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.id}
                </p>
              ) : (
                <p id="prod-id-help" className="mt-1 text-[11px] text-secondary font-mono-code">
                  Stored slug: {normalizedSlug || '—'}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="prod-title" className="block text-xs font-medium text-primary mb-1">
                Product Title <span className="text-[var(--danger)]" aria-hidden="true">*</span>
              </label>
              <input
                ref={editingProductId ? firstInputRef : undefined}
                id="prod-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'prod-title-err' : undefined}
                placeholder="Smart Campus RAG Kit"
                className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs"
              />
              {fieldErrors.title && (
                <p id="prod-title-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prod-cat" className="block text-xs font-medium text-primary mb-1">
                  Category
                </label>
                <select
                  id="prod-cat"
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="admin-input w-full h-10 sm:h-9 px-2.5 rounded-lg text-base sm:text-xs"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prod-status" className="block text-xs font-medium text-primary mb-1">
                  Status Badge
                </label>
                <select
                  id="prod-status"
                  value={form.statusBadge}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      statusBadge: e.target.value,
                      isLatest: e.target.value === 'Latest',
                    }))
                  }
                  className="admin-input w-full h-10 sm:h-9 px-2.5 rounded-lg text-base sm:text-xs"
                >
                  {STATUS_BADGES.map((b) => (
                    <option key={b || 'none'} value={b}>
                      {b || 'None'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="prod-stack" className="block text-xs font-medium text-primary mb-1">
                Tech Stack (comma-separated)
              </label>
              <input
                id="prod-stack"
                type="text"
                value={form.stackText}
                onChange={(e) => updateField('stackText', e.target.value)}
                placeholder="React, n8n, Python"
                className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs"
              />
            </div>

            <div>
              <label htmlFor="prod-summary" className="block text-xs font-medium text-primary mb-1">
                Search Keywords / Short Summary
              </label>
              <input
                id="prod-summary"
                type="text"
                value={form.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                placeholder="Used for catalog search matching..."
                className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs"
              />
            </div>
          </fieldset>

          {/* Section 2: Pricing & Checkout */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              2. Pricing &amp; Checkout
            </legend>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prod-pricing" className="block text-xs font-medium text-primary mb-1">
                  Pricing Model
                </label>
                <select
                  id="prod-pricing"
                  value={form.pricingType}
                  onChange={(e) => updateField('pricingType', e.target.value)}
                  className="admin-input w-full h-10 sm:h-9 px-2.5 rounded-lg text-base sm:text-xs"
                >
                  <option value="paid">Paid</option>
                  <option value="free">Free</option>
                </select>
              </div>
              <div>
                <label htmlFor="prod-version" className="block text-xs font-medium text-primary mb-1">
                  Chapter / Depth Label
                </label>
                <input
                  id="prod-version"
                  type="text"
                  value={form.version}
                  onChange={(e) => updateField('version', e.target.value)}
                  placeholder="12 Chapters or v1.0"
                  className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs"
                />
              </div>
            </div>

            {form.pricingType === 'paid' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prod-inr" className="block text-xs font-medium text-primary mb-1">
                      India Price (INR ₹)
                    </label>
                    <input
                      id="prod-inr"
                      type="number"
                      min="0"
                      value={form.priceInr}
                      onChange={(e) => updateField('priceInr', Number(e.target.value))}
                      aria-invalid={Boolean(fieldErrors.priceInr)}
                      aria-describedby={fieldErrors.priceInr ? 'prod-inr-err' : undefined}
                      className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs tabular-nums"
                    />
                    {fieldErrors.priceInr && (
                      <p id="prod-inr-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                        {fieldErrors.priceInr}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="prod-usd" className="block text-xs font-medium text-primary mb-1">
                      Global Price (USD $)
                    </label>
                    <input
                      id="prod-usd"
                      type="number"
                      min="0"
                      value={form.priceUsd}
                      onChange={(e) => updateField('priceUsd', Number(e.target.value))}
                      aria-invalid={Boolean(fieldErrors.priceUsd)}
                      aria-describedby={fieldErrors.priceUsd ? 'prod-usd-err' : undefined}
                      className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs tabular-nums"
                    />
                    {fieldErrors.priceUsd && (
                      <p id="prod-usd-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                        {fieldErrors.priceUsd}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="prod-dodo" className="block text-xs font-medium text-primary mb-1">
                    Dodo Payments Product ID
                  </label>
                  <input
                    id="prod-dodo"
                    type="text"
                    value={form.dodoProductId}
                    onChange={(e) => updateField('dodoProductId', e.target.value)}
                    placeholder="pdt_..."
                    className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg font-mono-code text-base sm:text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="prod-rzp" className="block text-xs font-medium text-primary mb-1">
                    Optional Razorpay Fallback Link
                  </label>
                  <input
                    id="prod-rzp"
                    type="url"
                    value={form.razorpayUrl}
                    onChange={(e) => updateField('razorpayUrl', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.razorpayUrl)}
                    aria-describedby={fieldErrors.razorpayUrl ? 'prod-rzp-err' : undefined}
                    placeholder="https://pages.razorpay.com/..."
                    className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg font-mono-code text-base sm:text-xs"
                  />
                  {fieldErrors.razorpayUrl && (
                    <p id="prod-rzp-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                      {fieldErrors.razorpayUrl}
                    </p>
                  )}
                </div>
              </div>
            )}
          </fieldset>

          {/* Section 3: Media & Files */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              3. Media &amp; R2 Assets
            </legend>

            <div className="admin-inset rounded-lg p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-primary">Card Thumbnail (16:9)</div>
                  <div className="text-[11px] text-secondary">PNG, JPG, or WebP (max 95 MB)</div>
                </div>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) =>
                    onUploadFile(e.target, {
                      scope: 'public',
                      itemId: normalizedSlug || 'product',
                      folder: 'thumbnails',
                      onDone: (res) => {
                        if (res.publicUrl) updateField('thumbnailUrl', res.publicUrl);
                      },
                      onError: (msg) => setFieldErrors((prev) => ({ ...prev, thumbnailUrl: msg })),
                    })
                  }
                />
                <button
                  type="button"
                  disabled={busyAction === 'upload-public'}
                  aria-busy={busyAction === 'upload-public'}
                  onClick={() => thumbInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer disabled:opacity-50"
                >
                  <CloudArrowUp size={14} weight="bold" aria-hidden="true" />
                  <span>{busyAction === 'upload-public' ? 'Uploading...' : 'Upload Image'}</span>
                </button>
              </div>

              {form.thumbnailUrl && isValidUrlOrRelativePath(form.thumbnailUrl, { allowRelative: true }) && (
                <div className="aspect-video w-full rounded-md overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <img
                    src={form.thumbnailUrl}
                    alt="Thumbnail preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div>
                <label htmlFor="prod-thumb" className="sr-only">
                  Thumbnail URL
                </label>
                <input
                  id="prod-thumb"
                  type="text"
                  value={form.thumbnailUrl}
                  onChange={(e) => updateField('thumbnailUrl', e.target.value)}
                  aria-invalid={Boolean(fieldErrors.thumbnailUrl)}
                  aria-describedby={fieldErrors.thumbnailUrl ? 'prod-thumb-err' : undefined}
                  placeholder="/api/assets?key=... or /thumbnails/guide.png"
                  className="admin-input w-full h-9 px-2.5 rounded-lg font-mono-code text-xs"
                />
                {fieldErrors.thumbnailUrl && (
                  <p id="prod-thumb-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                    {fieldErrors.thumbnailUrl}
                  </p>
                )}
              </div>
            </div>

            <div className="admin-inset rounded-lg p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-primary">
                    {form.pricingType === 'paid' ? 'Private Paid Archive' : 'Free Guide File'}
                  </div>
                  <div className="text-[11px] text-secondary">
                    {form.pricingType === 'paid' ? 'PDF or ZIP -> private R2' : 'PDF or ZIP -> public R2'}
                  </div>
                </div>
                <input
                  ref={assetInputRef}
                  type="file"
                  accept=".pdf,.zip,application/pdf,application/zip"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => {
                    const scope = form.pricingType === 'paid' ? 'private' : 'public';
                    onUploadFile(e.target, {
                      scope,
                      itemId: normalizedSlug || 'product',
                      folder: 'guides',
                      onDone: (res) => {
                        setForm((prev) => ({
                          ...prev,
                          archiveName: res.filename,
                          fileSize: res.sizeLabel || prev.fileSize,
                          ...(res.r2Key ? { r2Key: res.r2Key } : {}),
                          ...(res.publicUrl ? { downloadUrl: res.publicUrl } : {}),
                        }));
                      },
                      onError: (msg) =>
                        setFieldErrors((prev) => ({
                          ...prev,
                          [form.pricingType === 'paid' ? 'r2Key' : 'downloadUrl']: msg,
                        })),
                    });
                  }}
                />
                <button
                  type="button"
                  disabled={busyAction.startsWith('upload-')}
                  aria-busy={busyAction.startsWith('upload-')}
                  onClick={() => assetInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer disabled:opacity-50"
                >
                  <CloudArrowUp size={14} weight="bold" aria-hidden="true" />
                  <span>{busyAction.startsWith('upload-') ? 'Uploading...' : 'Upload File'}</span>
                </button>
              </div>

              {form.pricingType === 'paid' ? (
                <div>
                  <label htmlFor="prod-r2key" className="block text-xs font-medium text-secondary mb-1">
                    Private R2 Key
                  </label>
                  <input
                    id="prod-r2key"
                    type="text"
                    value={form.r2Key}
                    onChange={(e) => updateField('r2Key', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.r2Key)}
                    aria-describedby={fieldErrors.r2Key ? 'prod-r2key-err' : undefined}
                    placeholder="projects/smart-campus-ai/guide.pdf or kit.zip"
                    className="admin-input w-full h-9 px-2.5 rounded-lg font-mono-code text-xs"
                  />
                  {fieldErrors.r2Key && (
                    <p id="prod-r2key-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">{fieldErrors.r2Key}</p>
                  )}
                </div>
              ) : (
                <div>
                  <label htmlFor="prod-dlurl" className="block text-xs font-medium text-secondary mb-1">
                    Public Download URL
                  </label>
                  <input
                    id="prod-dlurl"
                    type="text"
                    value={form.downloadUrl}
                    onChange={(e) => updateField('downloadUrl', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.downloadUrl)}
                    aria-describedby={fieldErrors.downloadUrl ? 'prod-dlurl-err' : undefined}
                    placeholder="/guides/file.pdf or /api/assets?key=..."
                    className="admin-input w-full h-9 px-2.5 rounded-lg font-mono-code text-xs"
                  />
                  {fieldErrors.downloadUrl && (
                    <p id="prod-dlurl-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                      {fieldErrors.downloadUrl}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="prod-demo" className="block text-xs font-medium text-primary mb-1">
                Instagram Reel URL (optional)
              </label>
              <input
                id="prod-demo"
                type="url"
                value={form.demoUrl}
                onChange={(e) => updateField('demoUrl', e.target.value)}
                aria-invalid={Boolean(fieldErrors.demoUrl)}
                aria-describedby={fieldErrors.demoUrl ? 'prod-demo-err' : undefined}
                placeholder="https://www.instagram.com/reel/..."
                className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs"
              />
              {fieldErrors.demoUrl && (
                <p id="prod-demo-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.demoUrl}
                </p>
              )}
            </div>
          </fieldset>

          {/* Section 4: Visibility & Metadata */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              4. Visibility &amp; Metadata
            </legend>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prod-license" className="block text-xs font-medium text-primary mb-1">
                  License
                </label>
                <input
                  id="prod-license"
                  type="text"
                  value={form.license}
                  onChange={(e) => updateField('license', e.target.value)}
                  className="admin-input w-full h-9 px-3 rounded-lg text-xs"
                />
              </div>
              <div>
                <label htmlFor="prod-sort" className="block text-xs font-medium text-primary mb-1">
                  Sort Order
                </label>
                <input
                  id="prod-sort"
                  type="number"
                  min="0"
                  value={form.sortOrder ?? 0}
                  onChange={(e) => updateField('sortOrder', Number(e.target.value))}
                  className="admin-input w-full h-9 px-3 rounded-lg text-xs tabular-nums"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 min-h-9 text-xs font-medium text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={form.published !== false}
                onChange={(e) => updateField('published', e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>Published on public storefront</span>
            </label>
          </fieldset>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-end gap-2 sticky bottom-0 bg-[var(--admin-surface)] py-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => onClose(isDirty)}
              className="min-h-10 px-4 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              aria-busy={saving}
              className="min-h-10 px-5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving...' : editingProductId ? 'Update Product in D1' : 'Save Product to D1'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
