import { useState } from 'react';
import { ArrowLeft, Eye, EyeSlash, LockKey } from '@phosphor-icons/react';

export default function AdminLogin({
  authConfigured,
  busy,
  error,
  onClearError,
  onSubmit,
  onBackToSite,
}) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function handleFormSubmit(e) {
    e.preventDefault();
    onSubmit(password, () => setPassword(''));
  }

  return (
    <div className="admin-shell min-h-dvh flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-sm admin-card rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono-code font-semibold text-[var(--admin-accent-text)]">
            <LockKey size={16} weight="bold" aria-hidden="true" />
            <span>OpsKitAI Console</span>
          </div>
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1 min-h-9 px-2.5 rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-[var(--admin-subtle)] cursor-pointer"
          >
            <ArrowLeft size={13} weight="bold" aria-hidden="true" />
            <span>Storefront</span>
          </button>
        </div>

        <div>
          <h1 className="font-display font-bold text-xl text-primary">Owner Sign In</h1>
          <p className="text-xs text-secondary mt-1 leading-relaxed">
            Manage D1 catalog items, private R2 project archives, Reels, and orders.
          </p>
        </div>

        {!authConfigured && (
          <div className="admin-inset rounded-lg p-3 text-xs text-secondary leading-relaxed">
            Admin endpoints require Cloudflare Pages (<code className="font-mono-code">wrangler pages dev dist</code>{' '}
            or live deploy) with <code className="font-mono-code">ADMIN_PASSWORD</code> &amp;{' '}
            <code className="font-mono-code">DOWNLOAD_SIGNING_SECRET</code> (or{' '}
            <code className="font-mono-code">ADMIN_SECRET</code>) configured.
          </div>
        )}

        <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="admin-pass" className="block text-xs font-medium text-primary mb-1.5">
              Admin Password <span className="text-[var(--danger)]" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id="admin-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) onClearError?.();
                }}
                aria-required="true"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'admin-pass-err' : undefined}
                placeholder="Enter ADMIN_PASSWORD"
                className="admin-input w-full h-11 sm:h-10 pl-3 pr-10 rounded-lg text-base sm:text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md text-secondary hover:text-primary hover:bg-[var(--admin-subtle)] inline-flex items-center justify-center cursor-pointer"
              >
                {showPassword ? (
                  <EyeSlash size={16} weight="bold" aria-hidden="true" />
                ) : (
                  <Eye size={16} weight="bold" aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <p id="admin-pass-err" role="alert" className="mt-1.5 text-xs font-medium text-[var(--admin-danger-text)]">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className="w-full h-11 sm:h-10 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busy ? 'Verifying...' : 'Unlock Admin Workspace'}
          </button>
        </form>
      </div>
    </div>
  );
}
