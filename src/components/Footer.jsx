import { InstagramLogo } from '@phosphor-icons/react';
import { SITE_CONFIG } from '../data/catalog';

export default function Footer() {
  return (
    <footer className="relative z-10 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))] px-4 sm:px-6 lg:px-8 flex justify-center">
      <div className="w-full sm:w-fit surface-card rounded-2xl sm:rounded-full px-4 py-2 flex flex-wrap items-center justify-center gap-2 text-center text-[11px] text-muted">
        <span>
          © {new Date().getFullYear()} {SITE_CONFIG.brandName}. Built for builders &amp; students.
        </span>
        <span aria-hidden="true" className="hidden sm:inline text-[var(--border-strong)]">
          •
        </span>
        <a
          href={SITE_CONFIG.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-primary hover:text-accent transition-colors"
        >
          <InstagramLogo size={13} weight="bold" className="text-accent" aria-hidden="true" />
          <span>{SITE_CONFIG.handle}</span>
        </a>
      </div>
    </footer>
  );
}
