import { useEffect, useRef, useState } from 'react';
import { CloudArrowUp, WarningCircle, X } from '@phosphor-icons/react';
import {
  EMPTY_REEL,
  REEL_GRADIENTS,
  isValidUrlOrRelativePath,
  normalizeSlug,
} from './adminConstants';
import { useFocusTrap } from './useFocusTrap';

export default function AdminReelDrawer({
  open,
  confirmOpen = false,
  editingReelId,
  initialReel,
  existingReels,
  products,
  busyAction,
  serverNotice,
  onClearServerNotice,
  onUploadFile,
  onSave,
  onClose,
}) {
  const [form, setForm] = useState(initialReel || EMPTY_REEL);
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorSummary, setErrorSummary] = useState([]);

  const drawerRef = useRef(null);
  const firstInputRef = useRef(null);
  const errorSummaryRef = useRef(null);
  const videoInputRef = useRef(null);
  const posterInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const next = initialReel || EMPTY_REEL;
    setForm(next);
    setInitialSnapshot(JSON.stringify(next));
    setFieldErrors({});
    setErrorSummary([]);
  }, [open, initialReel]);

  const isDirty = open && JSON.stringify(form) !== initialSnapshot;

  useFocusTrap({
    open,
    containerRef: drawerRef,
    initialFocusRef: firstInputRef,
    paused: confirmOpen,
    onEscape: () => {
      if (busyAction !== 'save-reel') onClose(isDirty);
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
    !editingReelId && normalizedSlug ? existingReels.find((r) => r.id === normalizedSlug) : null;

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
      errors.id = 'Enter a lowercase reel ID (e.g. reel-12).';
      summary.push({ id: 'reel-id', message: errors.id });
    } else if (duplicateSlug) {
      errors.id = `Reel ID "${normalizedSlug}" already exists ("${duplicateSlug.title}").`;
      summary.push({ id: 'reel-id', message: errors.id });
    }

    if (!String(form.title || '').trim()) {
      errors.title = 'Enter a reel title.';
      summary.push({ id: 'reel-title', message: errors.title });
    }

    if (!isValidUrlOrRelativePath(form.href, { allowRelative: false })) {
      errors.href = 'Instagram Reel link must start with https://.';
      summary.push({ id: 'reel-href', message: errors.href });
    }

    if (!isValidUrlOrRelativePath(form.videoUrl, { allowRelative: true })) {
      errors.videoUrl = 'Video URL must be a valid https:// URL or /path.';
      summary.push({ id: 'reel-video', message: errors.videoUrl });
    }

    if (!isValidUrlOrRelativePath(form.posterUrl, { allowRelative: true })) {
      errors.posterUrl = 'Poster URL must be a valid https:// URL or /path.';
      summary.push({ id: 'reel-poster', message: errors.posterUrl });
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
      mode: editingReelId ? 'upsert' : 'create',
    });
  }

  const saving = busyAction === 'save-reel';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reel-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose(isDirty);
      }}
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
    >
      <div ref={drawerRef} className="w-full max-w-md h-full bg-[var(--admin-surface)] border-l border-[var(--admin-border)] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[var(--admin-border)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="reel-drawer-title" className="font-display font-bold text-base text-primary truncate">
              {editingReelId ? `Edit Reel: ${editingReelId}` : 'Create Showcase Reel'}
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              {isDirty ? 'Unsaved edits' : '9:16 Showcase cylinder carousel entry'}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => onClose(isDirty)}
            aria-label="Close reel editor"
            className="w-9 h-9 rounded-lg hover:bg-[var(--admin-subtle)] text-secondary hover:text-primary inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>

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

          <fieldset className="space-y-3">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              1. Reel Details
            </legend>

            <div>
              <label htmlFor="reel-id" className="block text-xs font-medium text-primary mb-1">
                Reel ID <span className="text-[var(--danger)]" aria-hidden="true">*</span>
              </label>
              <input
                ref={editingReelId ? undefined : firstInputRef}
                id="reel-id"
                type="text"
                readOnly={Boolean(editingReelId)}
                value={form.id}
                onChange={(e) => updateField('id', e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.id)}
                aria-describedby={fieldErrors.id ? 'reel-id-err' : 'reel-id-help'}
                placeholder="reel-12"
                className={`admin-input w-full h-10 sm:h-9 px-3 rounded-lg font-mono-code text-base sm:text-xs ${
                  editingReelId ? 'opacity-70 cursor-not-allowed bg-[var(--admin-subtle)]' : ''
                }`}
              />
              {fieldErrors.id ? (
                <p id="reel-id-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.id}
                </p>
              ) : (
                <p id="reel-id-help" className="mt-1 text-[11px] text-secondary font-mono-code">
                  Stored ID: {normalizedSlug || '—'}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reel-title" className="block text-xs font-medium text-primary mb-1">
                Reel Title <span className="text-[var(--danger)]" aria-hidden="true">*</span>
              </label>
              <input
                ref={editingReelId ? firstInputRef : undefined}
                id="reel-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? 'reel-title-err' : undefined}
                placeholder="Clipip Trial Reels Playbook"
                className="admin-input w-full h-10 sm:h-9 px-3 rounded-lg text-base sm:text-xs"
              />
              {fieldErrors.title && (
                <p id="reel-title-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reel-tag" className="block text-xs font-medium text-primary mb-1">
                  Tag
                </label>
                <input
                  id="reel-tag"
                  type="text"
                  value={form.tag}
                  onChange={(e) => updateField('tag', e.target.value)}
                  placeholder="AI Prompt"
                  className="admin-input w-full h-9 px-3 rounded-lg text-xs"
                />
              </div>
              <div>
                <label htmlFor="reel-metric" className="block text-xs font-medium text-primary mb-1">
                  Metric Label
                </label>
                <input
                  id="reel-metric"
                  type="text"
                  value={form.metric}
                  onChange={(e) => updateField('metric', e.target.value)}
                  placeholder="Setup guide"
                  className="admin-input w-full h-9 px-3 rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reel-href" className="block text-xs font-medium text-primary mb-1">
                Instagram Reel Link
              </label>
              <input
                id="reel-href"
                type="url"
                value={form.href}
                onChange={(e) => updateField('href', e.target.value)}
                aria-invalid={Boolean(fieldErrors.href)}
                aria-describedby={fieldErrors.href ? 'reel-href-err' : undefined}
                placeholder="https://www.instagram.com/reel/..."
                className="admin-input w-full h-9 px-3 rounded-lg text-xs"
              />
              {fieldErrors.href && (
                <p id="reel-href-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.href}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reel-guide" className="block text-xs font-medium text-primary mb-1">
                Linked Setup Guide / Project
              </label>
              <select
                id="reel-guide"
                value={form.guideId}
                onChange={(e) => updateField('guideId', e.target.value)}
                className="admin-input w-full h-9 px-2.5 rounded-lg text-xs"
              >
                <option value="">None</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              2. Video, Poster &amp; Card Theme
            </legend>

            <div className="admin-inset rounded-lg p-3 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) =>
                    onUploadFile(e.target, {
                      scope: 'public',
                      itemId: normalizedSlug || 'reel',
                      folder: 'reels',
                      onDone: (res) => updateField('videoUrl', res.publicUrl),
                      onError: (msg) => setFieldErrors((prev) => ({ ...prev, videoUrl: msg })),
                    })
                  }
                />
                <button
                  type="button"
                  disabled={busyAction === 'upload-public'}
                  aria-busy={busyAction === 'upload-public'}
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer disabled:opacity-50"
                >
                  <CloudArrowUp size={14} weight="bold" aria-hidden="true" />
                  <span>Upload .mp4 / .webm</span>
                </button>

                <input
                  ref={posterInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) =>
                    onUploadFile(e.target, {
                      scope: 'public',
                      itemId: normalizedSlug || 'reel',
                      folder: 'reels',
                      onDone: (res) => updateField('posterUrl', res.publicUrl),
                      onError: (msg) => setFieldErrors((prev) => ({ ...prev, posterUrl: msg })),
                    })
                  }
                />
                <button
                  type="button"
                  disabled={busyAction === 'upload-public'}
                  aria-busy={busyAction === 'upload-public'}
                  onClick={() => posterInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-medium text-primary hover:bg-[var(--admin-subtle)] cursor-pointer disabled:opacity-50"
                >
                  <CloudArrowUp size={14} weight="bold" aria-hidden="true" />
                  <span>Upload Poster (.jpg/.png/.webp)</span>
                </button>
              </div>

              {form.posterUrl && isValidUrlOrRelativePath(form.posterUrl, { allowRelative: true }) && (
                <div className="w-24 aspect-[9/16] rounded-md overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <img src={form.posterUrl} alt="Reel poster preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reel-video" className="block text-xs font-medium text-primary mb-1">
                Video URL
              </label>
              <input
                id="reel-video"
                type="text"
                value={form.videoUrl}
                onChange={(e) => updateField('videoUrl', e.target.value)}
                aria-invalid={Boolean(fieldErrors.videoUrl)}
                aria-describedby={fieldErrors.videoUrl ? 'reel-video-err' : undefined}
                placeholder="/reels/reel-12.mp4 or /api/assets?..."
                className="admin-input w-full h-9 px-3 rounded-lg font-mono-code text-xs"
              />
              {fieldErrors.videoUrl && (
                <p id="reel-video-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.videoUrl}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reel-poster" className="block text-xs font-medium text-primary mb-1">
                Poster Image URL
              </label>
              <input
                id="reel-poster"
                type="text"
                value={form.posterUrl}
                onChange={(e) => updateField('posterUrl', e.target.value)}
                aria-invalid={Boolean(fieldErrors.posterUrl)}
                aria-describedby={fieldErrors.posterUrl ? 'reel-poster-err' : undefined}
                placeholder="/reels/reel-12.jpg or /api/assets?..."
                className="admin-input w-full h-9 px-3 rounded-lg font-mono-code text-xs"
              />
              {fieldErrors.posterUrl && (
                <p id="reel-poster-err" className="mt-1 text-xs text-[var(--admin-danger-text)]">
                  {fieldErrors.posterUrl}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-medium text-primary mb-1.5">Fallback Card Gradient</span>
              <div className="flex flex-wrap gap-2">
                {REEL_GRADIENTS.map((g) => {
                  const selected = form.gradient === g.value;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => updateField('gradient', g.value)}
                      className={`inline-flex items-center gap-1.5 min-h-8 px-2.5 rounded-lg border text-xs cursor-pointer ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--admin-accent-text)] font-semibold'
                          : 'border-[var(--admin-border)] bg-[var(--admin-surface)] text-secondary hover:text-primary'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-br ${g.value}`} aria-hidden="true" />
                      <span>{g.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-xs font-display font-bold uppercase tracking-wider text-secondary pb-1 border-b border-[var(--admin-border)] w-full">
              3. Visibility
            </legend>

            <label className="flex items-center gap-2 min-h-9 text-xs font-medium text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={form.published !== false}
                onChange={(e) => updateField('published', e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>Published on storefront</span>
            </label>

            <label className="flex items-center gap-2 min-h-9 text-xs font-medium text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isLatest)}
                onChange={(e) => updateField('isLatest', e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>Pin as Latest Reel</span>
            </label>
          </fieldset>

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
              {saving ? 'Saving...' : editingReelId ? 'Update Reel in D1' : 'Save Reel to D1'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
