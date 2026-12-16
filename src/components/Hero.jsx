import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  InstagramLogo,
  Sparkle,
  CheckCircle,
  ClockCountdown,
  BookOpenText,
} from '@phosphor-icons/react';
import { SITE_CONFIG } from '../data/catalog';

export default function Hero({ stats, onExploreClick }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const badgeRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, bounce: false });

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

    const spacing = 28;
    const radiusInfluence = 120;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = section.clientWidth;
      height = section.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);

      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const x = c * spacing + 10;
          const y = r * spacing + 10;
          const dx = x - mouseX;
          const dy = y - mouseY;
          const dist = Math.hypot(dx, dy);

          if (!reducedMotion && !coarsePointer && dist < radiusInfluence) {
            const factor = 1 - dist / radiusInfluence;
            const dotRadius = 1.2 + factor * 1.9;
            ctx.fillStyle = `rgba(194, 65, 12, ${0.15 + factor * 0.48})`;
            ctx.beginPath();
            ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(110, 101, 94, 0.18)';
            ctx.beginPath();
            ctx.arc(x, y, 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (!reducedMotion && !coarsePointer) {
        rafId = requestAnimationFrame(draw);
      }
    }

    resize();
    draw();

    function handleMove(e) {
      if (e.pointerType !== 'mouse' || reducedMotion) return;
      const rect = section.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt((prev) => ({ ...prev, rx: -ny * 14, ry: nx * 18 }));
    }

    function handleLeave() {
      mouseX = -9999;
      mouseY = -9999;
      setTilt((prev) => ({ ...prev, rx: 0, ry: 0 }));
    }

    window.addEventListener('resize', resize);
    section.addEventListener('pointermove', handleMove);
    section.addEventListener('pointerleave', handleLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      section.removeEventListener('pointermove', handleMove);
      section.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative pt-7 pb-6 sm:pt-12 sm:pb-10 px-4 sm:px-6 lg:px-8 overflow-hidden"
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
            setTilt((prev) => ({ ...prev, bounce: true }));
            setTimeout(() => setTilt((prev) => ({ ...prev, bounce: false })), 300);
          }}
          aria-label="OpsKitAI creator profile"
          style={{
            transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${
              tilt.bounce ? 0.93 : 1
            })`,
          }}
          className="mb-4 sm:mb-5 w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-[var(--bg-elevated)] border-2 border-[var(--bg-elevated)] ring-1 ring-[var(--border-strong)] shadow-[0_16px_36px_-14px_rgba(194,65,12,0.35)] inline-flex items-center justify-center transition-transform duration-200 cursor-pointer select-none"
        >
          <img
            src="/opskitai-avatar.jpg"
            alt="OpsKitAI creator character"
            className="w-full h-full object-cover pointer-events-none"
          />
        </button>

        {/* Creator Pill */}
        <div className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline shadow-xs mb-4 max-w-full">
          <Sparkle size={12} weight="fill" className="text-accent shrink-0" aria-hidden="true" />
          <span className="text-[11px] font-medium text-secondary leading-snug">
            {SITE_CONFIG.heroEyebrow} · Projects, Guides &amp; Codebases
          </span>
        </div>

        {/* Display Headline with Editorial Italic Script Accent */}
        <h1 className="font-display font-bold text-[28px] min-[390px]:text-[32px] sm:text-[42px] lg:text-[48px] tracking-[-0.03em] leading-[1.1] text-primary max-w-[700px]">
          <span className="font-editorial italic font-normal text-accent text-[34px] min-[390px]:text-[39px] sm:text-[50px] lg:text-[58px] pr-1.5">
            {SITE_CONFIG.heroScriptWord}
          </span>
          {SITE_CONFIG.heroHeadline}
        </h1>

        <p className="mt-3.5 sm:mt-4 text-[13px] sm:text-[15px] text-secondary max-w-[560px] leading-relaxed">
          {SITE_CONFIG.heroSubcopy}
        </p>

        {/* Live Catalog Pulse Counters */}
        <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] text-secondary">
            <CheckCircle size={12} weight="fill" className="text-[var(--success)]" aria-hidden="true" />
            <strong className="font-mono-code text-primary">{stats.completed}</strong> Completed
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] text-secondary">
            <ClockCountdown size={12} weight="fill" className="text-[var(--ongoing)]" aria-hidden="true" />
            <strong className="font-mono-code text-primary">{stats.ongoing}</strong> Ongoing
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-hairline text-[11px] text-secondary">
            <BookOpenText size={12} weight="fill" className="text-accent" aria-hidden="true" />
            <strong className="font-mono-code text-primary">{stats.guides}</strong> Guides
          </span>
        </div>

        {/* Compact CTA Pair */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-4 sm:px-5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] text-xs sm:text-[13px] font-semibold shadow-[0_10px_24px_-8px_rgba(194,65,12,0.5)] transition-colors cursor-pointer"
          >
            <span>Browse Projects</span>
            <ArrowDown size={14} weight="bold" aria-hidden="true" />
          </button>

          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-4 sm:px-5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--surface-muted)] text-primary border border-[var(--border-strong)] text-xs sm:text-[13px] font-medium transition-colors"
          >
            <InstagramLogo size={15} weight="bold" className="text-accent" aria-hidden="true" />
            <span>{SITE_CONFIG.handle}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
