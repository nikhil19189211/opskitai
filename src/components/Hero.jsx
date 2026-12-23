import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  InstagramLogo,
  Sparkle,
  FolderOpen,
  ShoppingBagOpen,
  BookOpenText,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '../data/catalog';

export default function Hero({ stats, onExploreClick }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const badgeRef = useRef(null);
  const [bounce, setBounce] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;

    let width = 0;
    let height = 0;
    let mouseX = -9999;
    let mouseY = -9999;
    let rafId = 0;
    let cachedRect = null;

    const spacing = 28;
    const radiusInfluence = 120;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = section.clientWidth;
      height = section.clientHeight;
      cachedRect = section.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scheduleDraw();
    }

    function draw() {
      rafId = 0;
      ctx.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      const interactive = !reducedMotion && !coarsePointer && mouseX > -999;

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const x = c * spacing + 10;
          const y = r * spacing + 10;

          if (interactive) {
            const dx = x - mouseX;
            const dy = y - mouseY;
            const dist = Math.hypot(dx, dy);
            if (dist < radiusInfluence) {
              const factor = 1 - dist / radiusInfluence;
              const dotRadius = 1.2 + factor * 1.9;
              ctx.fillStyle = `rgba(194, 65, 12, ${0.15 + factor * 0.48})`;
              ctx.beginPath();
              ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
              ctx.fill();
              continue;
            }
          }

          ctx.fillStyle = 'rgba(110, 101, 94, 0.18)';
          ctx.beginPath();
          ctx.arc(x, y, 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function scheduleDraw() {
      if (rafId) return;
      rafId = requestAnimationFrame(draw);
    }

    resize();

    function handleMove(e) {
      if (e.pointerType !== 'mouse' || reducedMotion || coarsePointer) return;
      const rect = cachedRect || section.getBoundingClientRect();
      cachedRect = rect;
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      const nx = mouseX / rect.width - 0.5;
      const ny = mouseY / rect.height - 0.5;
      if (badgeRef.current) {
        badgeRef.current.style.transform = `perspective(600px) rotateX(${(-ny * 14).toFixed(2)}deg) rotateY(${(nx * 18).toFixed(2)}deg)`;
      }
      scheduleDraw();
    }

    function handleLeave() {
      mouseX = -9999;
      mouseY = -9999;
      cachedRect = null;
      if (badgeRef.current) {
        badgeRef.current.style.transform = '';
      }
      scheduleDraw();
    }

    window.addEventListener('resize', resize);
    section.addEventListener('pointermove', handleMove);
    section.addEventListener('pointerleave', handleLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', handleMove);
      section.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative pt-5 pb-4 sm:pt-12 sm:pb-10 px-5 sm:px-6 lg:px-8 overflow-hidden"
    >
      {/* Interactive dot-grid canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-85"
      />
      {/* Warm sand fade vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_38%,var(--bg)_92%)]"
      />

      <div className="relative z-10 max-w-[780px] mx-auto text-center flex flex-col items-center">
        {/* Interactive Studio Mascot / Profile Avatar */}
        <button
          ref={badgeRef}
          type="button"
          onClick={() => {
            setBounce(true);
            setTimeout(() => setBounce(false), 300);
          }}
          aria-label="OpsKitAI creator profile"
          style={bounce ? { transform: 'scale(0.93)' } : undefined}
          className="mb-3 sm:mb-5 w-14 h-14 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-[var(--bg-elevated)] border-2 border-[var(--bg-elevated)] ring-1 ring-[var(--border-strong)] shadow-[0_14px_30px_-14px_rgba(194,65,12,0.32)] inline-flex items-center justify-center transition-transform duration-200 cursor-pointer select-none"
        >
          <img
            src="/opskitai-avatar.webp"
            alt="OpsKitAI creator character"
            width="96"
            height="96"
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover pointer-events-none"
          />
        </button>

        {/* Creator Pill */}
        <div className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline shadow-xs mb-3 sm:mb-4 max-w-full">
          <Sparkle className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-accent shrink-0" weight="fill" aria-hidden="true" />
          <span className="text-[10px] sm:text-[11px] font-medium text-secondary leading-snug">
            {SITE_CONFIG.heroEyebrow} · Projects, Guides &amp; Codebases
          </span>
        </div>

        {/* Display Headline with Editorial Italic Script Accent */}
        <h1 className="font-display font-bold text-[22px] min-[390px]:text-[25px] sm:text-[42px] lg:text-[48px] tracking-[-0.03em] leading-[1.15] text-primary max-w-[330px] sm:max-w-[700px]">
          <span className="font-editorial italic font-normal text-accent text-[27px] min-[390px]:text-[30px] sm:text-[50px] lg:text-[58px] pr-1 sm:pr-1.5">
            {SITE_CONFIG.heroScriptWord}
          </span>
          {SITE_CONFIG.heroHeadline}
        </h1>

        <p className="mt-2.5 sm:mt-4 text-xs sm:text-[15px] text-secondary max-w-[310px] sm:max-w-[560px] leading-[1.6]">
          {SITE_CONFIG.heroSubcopy}
        </p>

        {/* Live Catalog Pulse Counters */}
        <div className="mt-3.5 sm:mt-5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[10px] sm:text-[11px] text-secondary">
            <BookOpenText className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-accent" weight="fill" aria-hidden="true" />
            <strong className="font-mono-code text-primary">{stats.guides}</strong> Setup Guides
          </span>
          <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[10px] sm:text-[11px] text-secondary">
            <FolderOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[var(--success)]" weight="fill" aria-hidden="true" />
            <strong className="font-mono-code text-primary">{stats.freeProjects}</strong> Free Projects
          </span>
          <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[10px] sm:text-[11px] text-secondary">
            <ShoppingBagOpen className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-accent" weight="fill" aria-hidden="true" />
            <strong className="font-mono-code text-primary">{stats.paidProjects}</strong> Paid Projects
          </span>
        </div>

        {/* Compact CTA Pair */}
        <div className="mt-4.5 sm:mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-10 px-3.5 sm:px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-[11px] sm:text-[13px] font-semibold shadow-[0_8px_20px_-8px_rgba(194,65,12,0.5)] transition-colors cursor-pointer"
          >
            <span>Browse Projects</span>
            <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5" weight="bold" aria-hidden="true" />
          </button>

          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-10 px-3.5 sm:px-5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--surface-muted)] text-primary border border-[var(--border-strong)] text-[11px] sm:text-[13px] font-medium transition-colors"
          >
            <InstagramLogo className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] text-accent" weight="bold" aria-hidden="true" />
            <span>{SITE_CONFIG.handle}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
