import { useState } from 'react';
import { Key, DownloadSimple } from '@phosphor-icons/react';

export default function TokenRecovery({ onRecoverToken }) {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = token.trim().toUpperCase();
    if (!cleaned || cleaned.length < 6) {
      setError('Enter a valid receipt token (e.g., OPSKIT-XXXX-XXXX).');
      return;
    }
    setError('');
    const result = onRecoverToken(cleaned);
    if (!result.ok) {
      setError(result.message);
    } else {
      setToken('');
    }
  }

  return (
    <section
      id="tokenRecoverySection"
      className="relative py-8 sm:py-10 px-4 sm:px-6 lg:px-8"
      aria-labelledby="recovery-heading"
    >
      <div className="max-w-[780px] mx-auto surface-card rounded-[20px] p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-sm">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-code text-accent">
              <Key size={13} weight="bold" aria-hidden="true" />
              <span>Receipt Recovery</span>
            </div>
            <h2 id="recovery-heading" className="font-display font-bold text-base sm:text-lg text-primary">
              Already unlocked a project?
            </h2>
            <p className="text-xs text-secondary">
              Paste your receipt token to restore your archive in the Vault.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="w-full md:w-auto flex flex-col sm:flex-row gap-2">
            <div className="w-full sm:w-48">
              <label htmlFor="recovery-token-input" className="sr-only">
                Receipt token
              </label>
              <input
                id="recovery-token-input"
                type="text"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  if (error) setError('');
                }}
                placeholder="OPSKIT-XXXX-XXXX"
                className="field-input w-full h-9 px-3.5 rounded-full font-mono-code text-base sm:text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--text-primary)] hover:bg-[var(--accent)] text-[var(--bg-elevated)] text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Recover</span>
            </button>
          </form>
        </div>

        {error && (
          <p role="alert" className="mt-2.5 text-xs text-[var(--danger)]">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
