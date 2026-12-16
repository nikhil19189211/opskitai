import { useEffect, useRef } from 'react';
import { ArrowUpRight, InstagramLogo, Play, Terminal } from '@phosphor-icons/react';
import { REEL_HIGHLIGHTS } from '../data/catalog';

function ReelCard({ item, idx, onSelectHighlight, registerCardRef }) {
  const staggerDelay = `${(idx % REEL_HIGHLIGHTS.length) * -1.1}s`;

  return (
    <button
      ref={(el) => registerCardRef(idx, el)}
      type="button"
      onClick={() => onSelectHighlight(item)}
      aria-label={`${item.title} — Inspect reel item`}
      className={`reel-strip-card group relative shrink-0 w-[134px] sm:w-[158px] aspect-[9/16] rounded-[18px] bg-gradient-to-br ${item.gradient} text-left overflow-hidden shadow-[0_14px_30px_-16px_rgba(28,25,23,0.4)] border border-white/20 cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
    >
      {item.videoUrl ? (
        <video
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

      {/* Bottom Gradient + Compact Play & Instagram Badges */}
      <div className="absolute inset-x-0 bottom-0 p-2.5 flex items-center justify-between gap-2 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none">
        <span
          aria-hidden="true"
          className="w-6 h-6 rounded-full bg-[var(--accent)] text-[#FFFDF9] shadow-md border border-white/35 inline-flex items-center justify-center shrink-0"
        >
          <Play size={10} weight="fill" className="translate-x-[0.5px]" />
        </span>

        <span
          aria-hidden="true"
          className="w-6 h-6 rounded-full text-white shadow-md border border-white/35 inline-flex items-center justify-center shrink-0"
          style={{
            background: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%)',
          }}
        >
          <InstagramLogo size={12} weight="bold" />
        </span>
      </div>
    </button>
  );
}

export default function ReelStrip({ onSelectHighlight }) {
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const didDragRef = useRef(false);

  const items = [...REEL_HIGHLIGHTS, ...REEL_HIGHLIGHTS, ...REEL_HIGHLIGHTS];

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
          : track.scrollWidth / 3;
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
          vid.play().catch(() => {});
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
          className="reel-strip-track flex items-center gap-4 sm:gap-6 py-2 px-3"
        >
          {items.map((item, idx) => (
            <ReelCard
              key={`${item.id}-${idx}`}
              item={item}
              idx={idx}
              onSelectHighlight={handleSelect}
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
