import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpenText, CaretLeft, CaretRight, InstagramLogo, Terminal } from '@phosphor-icons/react';
import { REEL_HIGHLIGHTS } from '../data/catalog';
import { getSafeExternalUrl } from '../utils/url';

const SAFE_GRADIENT_RE = /^[a-z0-9\s\-#\[\]\/:]+$/i;
const DEFAULT_REEL_GRADIENT = 'from-[#0F766E] via-[#115E59] to-[#134E4A]';

function ReelCard({ item, idx, onSelectHighlight, onSelectGuide, registerCardRef, style }) {
  const staggerDelay = `${(idx % REEL_HIGHLIGHTS.length) * -1.1}s`;
  const videoRef = useRef(null);
  const safeVideoUrl = getSafeExternalUrl(item.videoUrl) || '';
  const safePosterUrl = getSafeExternalUrl(item.posterUrl) || '';
  const safeGradient =
    typeof item.gradient === 'string' && SAFE_GRADIENT_RE.test(item.gradient.trim())
      ? item.gradient.trim()
      : DEFAULT_REEL_GRADIENT;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.defaultMuted = true;
    vid.muted = true;
  }, [safeVideoUrl]);

  return (
    <div
      ref={(el) => registerCardRef(idx, el)}
      style={style}
      className={`reel-strip-card group absolute shrink-0 w-[118px] sm:w-[158px] aspect-[9/16] rounded-[15px] sm:rounded-[18px] bg-gradient-to-br ${safeGradient} text-left overflow-hidden border border-white/25 flex flex-col`}
    >
      {item.isLatest && (
        <span className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-[var(--accent)] text-[#FFFDF9] text-[8px] sm:text-[9px] font-semibold shadow-md border border-white/30 pointer-events-none">
          <span className="w-1 h-1 rounded-full bg-[#FFFDF9] animate-pulse" aria-hidden="true" />
          <span>Latest</span>
        </span>
      )}

      {safeVideoUrl && (
        <video
          ref={videoRef}
          src={safeVideoUrl}
          poster={safePosterUrl || undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}

      {/* Tapping card body opens the Reel on Instagram */}
      <button
        type="button"
        onClick={() => onSelectHighlight(item)}
        title={`${item.title} — Watch on Instagram (@opskitai)`}
        aria-label={`${item.title} — Watch Reel on Instagram`}
        className="relative z-10 flex-1 min-h-0 w-full text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {!safeVideoUrl && (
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

      {/* Bottom Gradient + Setup Guide Pill Button & Instagram Reel Button (non-overlapping hit areas) */}
      <div className="relative z-10 shrink-0 px-2 pb-2 pt-2 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 via-black/35 to-transparent">
        {item.guideId ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectGuide(item);
            }}
            title={`Open Guide for ${item.title}`}
            aria-label={`Open Guide for ${item.title}`}
            className="inline-flex items-center gap-1 min-h-7 px-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#FFFDF9] text-[10px] font-semibold shadow-md border border-white/35 transition-colors cursor-pointer shrink-0"
          >
            <BookOpenText className="w-3 h-3" weight="bold" aria-hidden="true" />
            <span>Guide</span>
          </button>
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
          className="w-7 h-7 rounded-full text-white shadow-md border border-white/35 inline-flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
          style={{
            background: 'linear-gradient(135deg, #F58529 0%, #DD2A7B 50%, #8134AF 100%)',
          }}
        >
          <InstagramLogo className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function ReelStrip({ reels = REEL_HIGHLIGHTS, onSelectHighlight, onOpenGuide }) {
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const didDragRef = useRef(false);
  const nudgeCylinderRef = useRef(null);

  const items = [...reels, ...reels];
  const faceCount = Math.max(1, items.length);

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const angleStep = 360 / faceCount;

    let radius = 480;
    let cardElements = [];
    let cardVideos = [];

    function measureAndLayout() {
      const stageWidth = stage.clientWidth || window.innerWidth;
      const isSm = stageWidth < 640;
      const minCircumference = isSm
        ? Math.max(2950, faceCount * 140)
        : Math.max(stageWidth * 3.15, faceCount * 194);
      radius = Math.round(minCircumference / (2 * Math.PI));

      cardElements = cardRefs.current.slice(0, faceCount).filter(Boolean);
      cardVideos = cardElements.map((el) => el.querySelector('video'));

      for (let i = 0; i < cardElements.length; i += 1) {
        const el = cardElements[i];
        el.style.transform = `rotateY(${(i * angleStep).toFixed(2)}deg) translateZ(${radius}px)`;
      }
    }

    let rotation = 0;
    let velocity = 0;
    let autoSpinRate = 0;
    let isDragging = false;
    let dragStartX = 0;
    let lastX = 0;
    let lastMoveTime = 0;
    let isHovered = false;
    let isVisible = true;
    let allowVideoPlayback = false;
    let rafId = 0;
    let resizeRafId = 0;
    let prevTime = performance.now();
    let lastSyncTime = 0;
    const prevState = [];

    function applyCylinderFrame(syncVideos = false, forcePauseAll = false) {
      const zPush = -Math.round(radius * 0.86);
      track.style.transform = `translateZ(${zPush}px) rotateY(${rotation.toFixed(4)}deg)`;

      let bestIdx = -1;
      let bestFacing = -1;
      const facings = new Array(cardElements.length);

      for (let i = 0; i < cardElements.length; i += 1) {
        const worldRad = ((i * angleStep + rotation) * Math.PI) / 180;
        const facing = Math.cos(worldRad);
        facings[i] = facing;
        if (facing > bestFacing) {
          bestFacing = facing;
          bestIdx = i;
        }
      }

      for (let i = 0; i < cardElements.length; i += 1) {
        const el = cardElements[i];
        const facing = facings[i];
        const frontVisible = facing > 0.05;
        const isCenterFocus = i === bestIdx && facing > 0.96;
        const nextOpacity = !frontVisible
          ? 0
          : isCenterFocus
            ? 1
            : Number(Math.max(0.45, Math.min(0.76, 0.34 + facing * 0.44)).toFixed(2));
        const nextPE = frontVisible ? 'auto' : 'none';

        const prev = prevState[i];
        if (!prev || prev.active !== isCenterFocus) {
          el.classList.toggle('reel-card-active', isCenterFocus);
        }
        if (!prev || prev.pe !== nextPE) {
          el.style.pointerEvents = nextPE;
        }
        if (!prev || Math.abs(prev.opacity - nextOpacity) >= 0.01) {
          el.style.opacity = String(nextOpacity);
        }
        prevState[i] = { active: isCenterFocus, pe: nextPE, opacity: nextOpacity };

        if (syncVideos) {
          const vid = cardVideos[i];
          if (!vid) continue;
          const shouldPlay = allowVideoPlayback && !forcePauseAll && isVisible && isCenterFocus;
          if (shouldPlay) {
            if (vid.paused) vid.play().catch(() => {});
          } else if (!vid.paused) {
            vid.pause();
          }
        }
      }
    }

    nudgeCylinderRef.current = (dir) => {
      if (reducedMotion) {
        rotation += dir * angleStep;
        applyCylinderFrame(true);
        return;
      }
      velocity += dir * angleStep * 3.6;
    };

    function tick(now) {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.04, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      if (!isDragging) {
        if (Math.abs(velocity) > 0.35) {
          rotation += velocity * dt;
          velocity *= Math.exp(-3.2 * dt);
          autoSpinRate = 0;
        } else {
          velocity = 0;
          const targetSpin = !reducedMotion && !isHovered ? -7.5 : 0;
          autoSpinRate += (targetSpin - autoSpinRate) * (1 - Math.exp(-4 * dt));
          rotation += autoSpinRate * dt;
        }
      } else {
        autoSpinRate = 0;
      }

      const shouldSyncVideos = now - lastSyncTime >= 220;
      if (shouldSyncVideos) lastSyncTime = now;
      applyCylinderFrame(shouldSyncVideos);

      rafId = requestAnimationFrame(tick);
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
      const dtSec = Math.max(0.004, (now - lastMoveTime) / 1000);
      const dx = e.clientX - lastX;
      const degDelta = dx * (180 / (Math.PI * Math.max(260, radius)));
      rotation += degDelta;
      velocity = degDelta / dtSec;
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

    function onWheel(e) {
      const horizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      if (!horizontalIntent) return;
      e.preventDefault();
      const deltaPx = Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const degPerPx = 180 / (Math.PI * Math.max(260, radius));
      const stepDeg = -deltaPx * degPerPx * 0.85;
      rotation += stepDeg;
      velocity = Math.max(-95, Math.min(95, velocity + stepDeg * 4.2));
    }

    const videoWarmTimer = setTimeout(() => {
      allowVideoPlayback = true;
      applyCylinderFrame(true);
    }, 1500);

    function enablePlaybackOnInteract() {
      if (!allowVideoPlayback) {
        allowVideoPlayback = true;
        applyCylinderFrame(true);
      }
    }

    function scheduleMeasure() {
      if (resizeRafId) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        measureAndLayout();
        applyCylinderFrame(true);
      });
    }

    scheduleMeasure();

    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(stage);
    window.addEventListener('resize', scheduleMeasure);

    stage.addEventListener('pointerdown', enablePlaybackOnInteract, { passive: true });
    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerEnd);
    stage.addEventListener('pointercancel', onPointerEnd);
    stage.addEventListener('pointerenter', onPointerEnter);
    stage.addEventListener('pointerleave', onPointerLeave);
    stage.addEventListener('wheel', onWheel, { passive: false });

    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisible = Boolean(entry?.isIntersecting);
          applyCylinderFrame(true, !isVisible);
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

    return () => {
      clearTimeout(videoWarmTimer);
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      ro.disconnect();
      io?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      stage.removeEventListener('pointerdown', enablePlaybackOnInteract);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerEnd);
      stage.removeEventListener('pointercancel', onPointerEnd);
      stage.removeEventListener('pointerenter', onPointerEnter);
      stage.removeEventListener('pointerleave', onPointerLeave);
      stage.removeEventListener('wheel', onWheel);
      nudgeCylinderRef.current = null;
    };
  }, [faceCount]);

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
      id="reelStripSection"
      aria-label="Featured 9:16 reels and live build previews"
      className="relative py-2 sm:py-4 overflow-hidden"
    >
      <div
        ref={stageRef}
        className="reel-stage relative w-full h-[246px] sm:h-[336px] flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        {/* Soft Floor Reflection / Ground Shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 sm:bottom-2 left-1/2 -translate-x-1/2 w-[78%] max-w-[820px] h-8 sm:h-11 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(28,25,23,0.18)_0%,rgba(194,65,12,0.08)_44%,transparent_72%)]"
        />

        {/* Desktop Prev / Next Circular Arrows */}
        <button
          type="button"
          onClick={() => nudgeCylinderRef.current?.(1)}
          aria-label="Previous reel"
          className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--bg-elevated)]/95 border border-hairline shadow-md text-primary hover:text-accent hover:border-[var(--accent)]/45 transition-colors cursor-pointer absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-[70]"
        >
          <CaretLeft size={16} weight="bold" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => nudgeCylinderRef.current?.(-1)}
          aria-label="Next reel"
          className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--bg-elevated)]/95 border border-hairline shadow-md text-primary hover:text-accent hover:border-[var(--accent)]/45 transition-colors cursor-pointer absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-[70]"
        >
          <CaretRight size={16} weight="bold" aria-hidden="true" />
        </button>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-20 lg:w-28 z-[60] bg-gradient-to-r from-[var(--bg)] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-20 lg:w-28 z-[60] bg-gradient-to-l from-[var(--bg)] to-transparent"
        />

        <div
          ref={trackRef}
          className="reel-strip-track relative w-full h-full flex items-center justify-center"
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
