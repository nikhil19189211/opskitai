import { useRef } from 'react';
import { Warning, X } from '@phosphor-icons/react';
import { useFocusTrap } from './useFocusTrap';

export default function AdminConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);

  useFocusTrap({
    open,
    containerRef: dialogRef,
    initialFocusRef: cancelBtnRef,
    paused: busy,
    onEscape: onCancel,
  });

  if (!open) return null;

  const isDanger = tone === 'danger';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
      aria-describedby="admin-confirm-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel?.();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
    >
      <div
        ref={dialogRef}
        className="admin-card rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl animate-panel"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isDanger
                  ? 'bg-[var(--admin-danger-soft)] text-[var(--admin-danger-text)]'
                  : 'bg-[var(--ongoing-soft)] text-[var(--admin-warning-text)]'
              }`}
            >
              <Warning size={18} weight="bold" aria-hidden="true" />
            </div>
            <div>
              <h2 id="admin-confirm-title" className="font-display font-bold text-base text-primary">
                {title}
              </h2>
              <p id="admin-confirm-desc" className="text-xs text-secondary leading-relaxed mt-1">
                {message}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="w-8 h-8 rounded-lg hover:bg-[var(--admin-subtle)] text-secondary hover:text-primary inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            <X size={15} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-9 px-3.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-subtle)] text-xs font-medium text-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            aria-busy={busy}
            onClick={onConfirm}
            className={`min-h-9 px-4 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isDanger
                ? 'bg-[var(--danger)] hover:bg-red-800 text-white'
                : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)]'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
