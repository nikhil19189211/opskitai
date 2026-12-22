import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpenText, InstagramLogo, Terminal } from '@phosphor-icons/react';
import { REEL_HIGHLIGHTS } from '../data/catalog';

function ReelCard({ item, idx, onSelectHighlight, onSelectGuide, registerCardRef }) {
  const staggerDelay = `${(idx % REEL_HIGHLIGHTS.length) * -1.1}s`;
  const videoRef = useRef(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.defaultMuted = true;
    vid.muted = true;
    vid.play().catch(() => { });
  }, [item.videoUrl]);

  return (
    <div
      ref={(el) => registerCardRef(idx, el)}
      className={`reel-strip-card group relative shrink-0 w-[114px] sm:w-[158px] aspect-[9/16] rounded-[15px] sm:rounded-[18px] bg-gradient-to-br ${item.gradient} text-left overflow-hidden shadow-[0_12px_26px_-14px_rgba(28,25,23,0.38)] border border-white/20`}
    >
      {item.isLatest && (
        <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-[var(--accent)] text-[#FFFDF9] text-[8px] sm:text-[9px] font-semibold shadow-md border border-white/30 pointer-events-none">
          <span className="w-1 h-1 rounded-full bg-[#FFFDF9] animate-pulse" aria-hidden="true" />
          <span>Latest</span>
        </span>
      )}

      {/* Tapping card body opens the Reel on Instagram */}
      <button
        type="button"
        onClick={() => onSelectHighlight(item)}
        title={`${item.title} — Watch on Instagram (@opskitai)`}
        aria-label={`${item.title} — Watch Reel on Instagram`}
        className="block w-full h-full text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {item.videoUrl ? (
          <video
            ref={videoRef}
            src={item.videoUrl}
            poster={item.posterUrl || undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 p-3 flex flex-col justify-between pointer-events-none">
            <div
              aria-hidden="true"
              className="reel-live-scene absolute inset-0 opacity-20 bg-[radial-gradient(#FFFDF9_1px,transparent_1px)] [background-size:12px_12px]"
              style={{ animationDelay: staggerDelay }}
            />

            <div className="relative z-10 space-y-1.5">
              <div className="h-[2.5px] w-full rounded-full bg-white/20 overflow-hidden">
                <div
                  className="reel-progress-bar h-full w-full rounded-full bg-[#FFFDF9]/90"
                  style={{ animationDelay: staggerDelay }}
                />
              </div>

              <div className="flex items-center justify-between gap-1">
                <span className="px-1.5 py-0.5 rounded-full bg-black/35 backdrop-blur-xs text-[9px] font-mono-code text-[#FFFDF9] border border-white/15 truncate">
                  {item.tag}
                </span>

                <span
                  aria-hidden="true"
                  className="inline-flex items-end gap-[2px] h-2.5 px-1 py-0.5 rounded-full bg-black/30 shrink-0"
                >
                  <span className="reel-eq-1 w-[1.5px] h-2 rounded-full bg-[#FB923C]" />
                  <span className="reel-eq-2 w-[1.5px] h-2 rounded-full bg-[#FFFDF9]" />
                  <span className="reel-eq-3 w-[1.5px] h-2 rounded-full bg-[#FB923C]" />
                </span>
              </div>
            </div>

            <div
              className="reel-live-scene relative z-10 my-auto rounded-lg bg-black/35 backdrop-blur-xs border border-white/15 p-2 space-y-1"
              style={{ animationDelay: staggerDelay }}
            >
              <div className="flex items-center gap-1 text-[9px] font-mono-code text-[#FDECE3]/85">
                <Terminal size={10} weight="bold" className="text-[#FB923C] shrink-0" aria-hidden="true" />
                <span className="truncate">opskitai.dev</span>
              </div>
              <div className="font-mono-code text-[9px] leading-snug text-[#FFFDF9]/95 truncate">
                $ {item.previewCmd || 'npm run dev'}
              </div>
              <div className="flex gap-1 pt-0.5">
                <span className="h-0.5 flex-1 rounded-full bg-white/25" />
                <span className="h-0.5 w-4 rounded-full bg-[#FB923C]/80" />
              </div>
            </div>

            <div className="relative z-10 pb-8">
              <div className="text-[9px] font-mono-code text-[#FDECE3]/85 mb-0.5">
                {item.metric}
              </div>
              <h3 className="font-display font-semibold text-xs sm:text-[13px] leading-snug text-[#FFFDF9] line-clamp-2">
                {item.title}
              </h3>
              <div className="mt-1 inline-flex items-center gap-0.5 text-[9px] font-medium text-[#FDECE3]/90">
                <span>Inspect</span>
                <ArrowUpRight size={10} weight="bold" aria-hidden="true" />
              </div>
            </div>
          </div>
        )}
      </button>

      {/* Bottom Gradient + Setup Guide Pill Button & Instagram Reel Button */}
      <div className="absolute inset-x-0 bottom-0 p-2 sm:p-2.5 flex items-center justify-between gap-1.5 bg-gradient-to-t from-black/65 via-black/20 to-transparent pointer-events-none">
        {item.guideId ? (
          <a
            href={`#/item/${encodeURIComponent(item.guideId)}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSelectGuide(item);
            }}
            title={`Open Setup Guide for ${item.title}`}
            aria-label={`Open Setup Guide for ${item.title}`}
            className="pointer-events-auto inline-flex items-center gap-1 h-5 sm:h-6 px-1.5 sm:px-2 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#FFFDF9] text-[9px] sm:text-[10px] font-semibold shadow-md border border-white/35 transition-colors cursor-pointer shrink-0"
          >
            <BookOpenText className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]" weight="bold" aria-hidden="true" />
            <span>Guide</span>
          </a>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectHighlight(item);
          }}
          title="Watch Reel on Instagram"
          aria-label={`Watch ${item.title} Reel on Instagram`}
          className="pointer-events-auto w-5 h-5 sm:w-6 sm:h-6 rounded-full text-white shadow-md border border-white/35 inline-flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
          style={{
            background: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%)',
          }}
        >
          <InstagramLogo className="w-2.5 h-2.5 sm:w-3 sm:h-3" weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function ReelStrip({ onSelectHighlight, onOpenGuide }) {
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const didDragRef = useRef(false);

  const items = [...REEL_HIGHLIGHTS, ...REEL_HIGHLIGHTS];

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const baseCount = REEL_HIGHLIGHTS.length;

    let loopSpan = 0;
    let stageWidth = 0;
    let cardCenters = [];

    function measure() {
      stageWidth = stage.clientWidth || window.innerWidth;
      const cards = cardRefs.current.filter(Boolean);
      cardCenters = cards.map((el) => el.offsetLeft + el.offsetWidth / 2);
      loopSpan =
        cards.length > baseCount
          ? cards[baseCount].offsetLeft - cards[0].offsetLeft
          : track.scrollWidth / 2;
    }

    let offset = 0;
    let velocity = 0;
    let isDragging = false;
    let dragStartX = 0;
    let lastX = 0;
    let lastMoveTime = 0;
    let isHovered = false;
    let isVisible = true;
    let rafId = 0;
    let prevTime = performance.now();

    function wrapOffset() {
      if (loopSpan <= 0) return;
      while (offset <= -loopSpan) offset += loopSpan;
      while (offset > 0) offset -= loopSpan;
    }

    function tick(now) {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      if (!isDragging) {
        if (Math.abs(velocity) > 2) {
          offset += velocity * dt;
          velocity *= Math.pow(0.05, dt);
        } else {
          velocity = 0;
          if (!reducedMotion && !isHovered) {
            offset -= 38 * dt;
          }
        }
      }

      wrapOffset();
      track.style.transform = `translate3d(${offset.toFixed(1)}px, 0, 0)`;

      if (!reducedMotion && stageWidth > 0) {
        const centerX = stageWidth / 2;
        const spread = Math.max(240, stageWidth * 0.55);
        const cards = cardRefs.current;
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          if (!card) continue;
          const cardScreenCenter = offset + (cardCenters[i] || 0);
          const norm = Math.max(-1.25, Math.min(1.25, (cardScreenCenter - centerX) / spread));
          const rotY = (-norm * 12).toFixed(2);
          card.style.transform = `perspective(1100px) rotateY(${rotY}deg)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    function ensureVideosPlaying() {
      const videos = track.querySelectorAll('video');
      videos.forEach((vid) => {
        if (isVisible) {
          vid.play().catch(() => { });
        } else {
          vid.pause();
        }
      });
    }

    function onPointerDown(e) {
      isDragging = true;
      didDragRef.current = false;
      dragStartX = e.clientX;
      lastX = e.clientX;
      lastMoveTime = performance.now();
      velocity = 0;
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      if (!didDragRef.current && Math.abs(e.clientX - dragStartX) > 6) {
        didDragRef.current = true;
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failure
        }
      }
      const now = performance.now();
      const dtMs = Math.max(4, now - lastMoveTime);
      const dx = e.clientX - lastX;
      offset += dx;
      velocity = (dx / dtMs) * 1000;
      lastX = e.clientX;
      lastMoveTime = now;
    }

    function onPointerEnd() {
      isDragging = false;
      setTimeout(() => {
        didDragRef.current = false;
      }, 40);
    }

    function onPointerEnter(e) {
      if (e.pointerType === 'mouse') isHovered = true;
    }

    function onPointerLeave(e) {
      if (e.pointerType === 'mouse') isHovered = false;
    }

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    window.addEventListener('resize', measure);

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerEnd);
    stage.addEventListener('pointercancel', onPointerEnd);
    stage.addEventListener('pointerenter', onPointerEnter);
    stage.addEventListener('pointerleave', onPointerLeave);

    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisible = Boolean(entry?.isIntersecting);
          ensureVideosPlaying();
          if (isVisible && !rafId) {
            prevTime = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        },
        { threshold: 0.05 }
      );
      io.observe(stage);
    }

    prevTime = performance.now();
    rafId = requestAnimationFrame(tick);
    ensureVideosPlaying();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      io?.disconnect();
      window.removeEventListener('resize', measure);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerEnd);
      stage.removeEventListener('pointercancel', onPointerEnd);
      stage.removeEventListener('pointerenter', onPointerEnter);
      stage.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  function handleSelect(item) {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    onSelectHighlight(item);
  }

  function handleSelectGuide(item) {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (item.guideId) {
      onOpenGuide?.(item.guideId);
    }
  }

  return (
    <section
      aria-label="Featured 9:16 reels and live build previews"
      className="relative py-4 sm:py-6 overflow-hidden"
    >
      <div ref={stageRef} className="reel-stage relative w-full overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-20 lg:w-28 z-10 bg-gradient-to-r from-[var(--bg)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-20 lg:w-28 z-10 bg-gradient-to-l from-[var(--bg)] to-transparent"
        />

        <div
          ref={trackRef}
          className="reel-strip-track flex items-center gap-3.5 sm:gap-6 py-2 px-4"
        >
          {items.map((item, idx) => (
            <ReelCard
              key={`${item.id}-${idx}`}
              item={item}
              idx={idx}
              onSelectHighlight={handleSelect}
              onSelectGuide={handleSelectGuide}
              registerCardRef={(i, el) => {
                cardRefs.current[i] = el;
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
