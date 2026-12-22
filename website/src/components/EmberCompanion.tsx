'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LANDING_COPY, SEASON_GLOW, seasonFor, type Season } from '@/domain';

type Mood = 'dawn' | 'open' | 'mid' | 'late' | 'dusk';

/** The picture and the light around it for each part of the day, as in the app. */
const MOOD_LOOK: Record<Mood, { pose: string; glow: string }> = {
  dawn: { pose: 'wave', glow: 'rgba(253, 230, 138, 0.45)' },
  open: { pose: 'happy', glow: 'rgba(251, 113, 133, 0.4)' },
  mid: { pose: 'idle', glow: 'rgba(232, 124, 32, 0.42)' },
  late: { pose: 'proud', glow: 'rgba(139, 92, 246, 0.4)' },
  dusk: { pose: 'calm', glow: 'rgba(99, 102, 241, 0.4)' },
};

/** Shown for a moment when someone taps Ember. */
const TAP_POSE = 'cheer';

const poseSrc = (pose: string) => `/images/ember/ember-${pose}.webp`;

function moodFromHour(h: number): Mood {
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 11) return 'open';
  if (h >= 11 && h < 15) return 'mid';
  if (h >= 15 && h < 19) return 'late';
  return 'dusk';
}

const SIZE = 64;
const LERP = 0.12;
const OFFSET = { x: 28, y: 28 };
const WHISPER_MS = 5000;
const CINEMATIC_SELECTOR = '.landing-cinematic-hero';

export function EmberCompanion() {
  const { ariaLabel, whispers } = LANDING_COPY.emberCompanion;
  const [active, setActive] = useState(false);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [bounce, setBounce] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [coarsePointer, setCoarsePointer] = useState(false);
  // The page is built ahead of time, so the visitor's hour is only known once it runs in their
  // browser. Reading it during the first render would keep the picture from the build hour.
  const [mood, setMood] = useState<Mood>('mid');
  const [season, setSeason] = useState<Season | null>(null);
  useEffect(() => {
    const now = new Date();
    setMood(moodFromHour(now.getHours()));
    setSeason(seasonFor(now));
  }, []);
  const look = MOOD_LOOK[mood];
  const glow = season ? SEASON_GLOW[season] : look.glow;

  const rootRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const raf = useRef<number | null>(null);
  const visibleOk = useRef(true);
  const whisperTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const whisperIndex = useRef(0);

  const parkOnly = reduceMotion || coarsePointer;

  useEffect(() => {
    new window.Image().src = poseSrc(TAP_POSE);
  }, []);

  const clearWhisperTimer = useCallback(() => {
    if (whisperTimer.current) clearTimeout(whisperTimer.current);
    whisperTimer.current = null;
  }, []);

  const clearBounceTimer = useCallback(() => {
    if (bounceTimer.current) clearTimeout(bounceTimer.current);
    bounceTimer.current = null;
  }, []);

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqPointer = window.matchMedia('(pointer: coarse)');
    const sync = () => {
      setReduceMotion(mqMotion.matches);
      setCoarsePointer(mqPointer.matches);
    };
    sync();
    mqMotion.addEventListener('change', sync);
    mqPointer.addEventListener('change', sync);
    return () => {
      mqMotion.removeEventListener('change', sync);
      mqPointer.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    const el = document.querySelector(CINEMATIC_SELECTOR);
    if (!el) {
      setActive(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setActive(!(entry.isIntersecting && entry.intersectionRatio > 0.15));
      },
      { threshold: [0, 0.15, 0.5, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    pos.current = {
      x: window.innerWidth - 96,
      y: window.innerHeight - 120,
    };
    target.current = { ...pos.current };
  }, []);

  const tick = useCallback(() => {
    if (!visibleOk.current || parkOnly) {
      raf.current = null;
      return;
    }
    const p = pos.current;
    const t = target.current;
    p.x += (t.x - p.x) * LERP;
    p.y += (t.y - p.y) * LERP;
    const node = rootRef.current;
    if (node) {
      node.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    }
    raf.current = requestAnimationFrame(tick);
  }, [parkOnly]);

  useEffect(() => {
    if (!active || parkOnly) {
      if (raf.current != null) cancelAnimationFrame(raf.current);
      raf.current = null;
      if (parkOnly && rootRef.current) {
        rootRef.current.style.transform = '';
      }
      return;
    }
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
    };
  }, [active, parkOnly, tick]);

  useEffect(() => {
    if (!active || parkOnly) return;

    const onMove = (e: PointerEvent) => {
      target.current = {
        x: e.clientX + OFFSET.x,
        y: e.clientY + OFFSET.y,
      };
    };
    const onVis = () => {
      visibleOk.current = document.visibilityState === 'visible';
      if (visibleOk.current && raf.current == null && active && !parkOnly) {
        raf.current = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [active, parkOnly, tick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWhisper(null);
        clearWhisperTimer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clearWhisperTimer]);

  useEffect(() => {
    return () => {
      clearWhisperTimer();
      clearBounceTimer();
    };
  }, [clearWhisperTimer, clearBounceTimer]);

  const onActivate = () => {
    if (whisper) {
      setWhisper(null);
      clearWhisperTimer();
      return;
    }
    const line = whispers[whisperIndex.current % whispers.length];
    whisperIndex.current += 1;
    setWhisper(line);
    setBounce(true);
    clearBounceTimer();
    bounceTimer.current = setTimeout(() => setBounce(false), 420);
    clearWhisperTimer();
    whisperTimer.current = setTimeout(() => setWhisper(null), WHISPER_MS);
  };

  const parkedClass = parkOnly ? ' ember-companion--parked' : '';
  const hiddenClass = !active ? ' ember-companion--hidden' : '';

  return (
    <div
      className={`ember-companion${parkedClass}${hiddenClass}${
        bounce && !parkOnly ? ' ember-companion--bounce' : ''
      }`}
      ref={rootRef}
      aria-hidden={!active}
      style={
        parkOnly
          ? undefined
          : {
              transform: `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`,
            }
      }
    >
      {whisper ? (
        <div className="ember-companion-whisper" role="status" aria-live="polite">
          {whisper}
        </div>
      ) : null}
      <button
        type="button"
        className="ember-companion-btn"
        aria-label={ariaLabel}
        onClick={onActivate}
        disabled={!active}
        tabIndex={active ? 0 : -1}
      >
        <span
          className="ember-companion-glow"
          style={{ background: `radial-gradient(circle, ${glow} 0%, transparent 70%)` }}
          aria-hidden
        />
        <span className="ember-companion-body">
          {/* A small local file that changes on tap, so next/image adds nothing here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="ember-companion-art"
            src={poseSrc(bounce ? TAP_POSE : look.pose)}
            width={SIZE}
            height={SIZE}
            alt=""
            draggable={false}
          />
          {season ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="ember-companion-hat"
              src={`/images/ember/ember-hat-${season}.webp`}
              width={SIZE}
              height={SIZE}
              alt=""
              draggable={false}
            />
          ) : null}
        </span>
      </button>
    </div>
  );
}
