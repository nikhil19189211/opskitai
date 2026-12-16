import { useEffect, useRef } from 'react';
import { X, DownloadSimple, Copy, FolderSimpleLock, Trash } from '@phosphor-icons/react';

export default function VaultDrawer({
  open,
  entries,
  onClose,
  onDownloadEntry,
  onCopyToken,
  onRemoveEntry,
}) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vault-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
    >
      <div className="w-full sm:max-w-sm h-full bg-[var(--bg-elevated)] sm:border-l border-[var(--border-strong)] shadow-2xl flex flex-col animate-panel">
        <div className="px-4 pt-[max(0.9rem,env(safe-area-inset-top))] pb-3.5 border-b border-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-accent inline-flex items-center justify-center shrink-0">
              <FolderSimpleLock size={16} weight="bold" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="vault-drawer-title"
                className="font-display font-bold text-sm text-primary truncate"
              >
                Your Downloads Vault
              </h2>
              <p className="text-[11px] text-muted">
                {entries.length} {entries.length === 1 ? 'item saved' : 'items saved'} locally
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close vault drawer"
            className="w-8 h-8 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-primary hover:text-accent inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-2.5">
          {entries.length === 0 ? (
            <div className="surface-inset rounded-2xl p-5 text-center space-y-1.5 mt-3">
              <p className="font-display font-semibold text-xs text-primary">
                Your Vault is empty
              </p>
              <p className="text-[11px] text-secondary leading-relaxed">
                Grab any free resource, setup guide, or paid college project to access its archive
                and receipt token here anytime.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="surface-card rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-xs sm:text-sm text-primary truncate">
                      {entry.title}
                    </h3>
                    <p className="font-mono-code text-[10px] text-muted truncate">
                      {entry.archiveName} · {entry.fileSize}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono-code bg-[var(--accent-soft)] text-accent font-semibold">
                    {entry.paidLabel}
                  </span>
                </div>

                <div className="surface-inset rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <code className="font-mono-code text-[10px] text-secondary truncate">
                    {entry.receiptToken}
                  </code>
                  <button
                    type="button"
                    onClick={() => onCopyToken(entry.receiptToken)}
                    aria-label={`Copy token for ${entry.title}`}
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-accent hover:text-[var(--accent-hover)] shrink-0 cursor-pointer"
                  >
                    <Copy size={11} weight="bold" aria-hidden="true" />
                    <span>Copy</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onRemoveEntry(entry.id)}
                    aria-label={`Remove ${entry.title} from vault`}
                    className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash size={12} weight="bold" aria-hidden="true" />
                    <span>Remove</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDownloadEntry(entry)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <DownloadSimple size={13} weight="bold" aria-hidden="true" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
