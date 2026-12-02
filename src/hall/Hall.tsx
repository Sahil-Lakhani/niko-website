import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { photoNumber, photoSrc } from '../data/photos';
import { memory, liftStyle, VT_NAME } from '../state/memory';
import { navigate } from '../hooks/useRoute';
import {
  BAY, CEIL_Y, DOOR_Z, END_Z, FLOOR_Y, FRAME_Y, GLANCE, HUNG, HW, MAT, RIM,
  Z_MAX, Z_MIN, Z_START, currentAt, standAt,
} from './geometry';

export interface HallState {
  cur: number;      // print being walked past (-1 door, -2 far wall)
  focus: number;    // print stepped up to, or -1
}

export interface HallApi {
  next: () => void;
  prev: () => void;
  goTo: (i: number) => void;
  stepBack: () => void;
  open: (i: number) => void;
}

interface Cam { x: number; y: number; z: number; yaw: number; pitch: number }

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/** Perspective (px) and how far to stand from a print to see it whole. */
function lens() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const P = Math.round(Math.min(vh, vw * 0.9));
  const view = Math.min(vw * 0.6, vh * 0.62);
  const d = clamp(((330 + MAT * 2 + RIM * 2) * P) / view, 300, HW * 2 - 220);
  return { P, d };
}

export const Hall = forwardRef<HallApi, { onState: (s: HallState) => void; onIntroDone: () => void }>(
  function Hall({ onState, onIntroDone }, apiRef) {
    const viewRef = useRef<HTMLDivElement>(null);
    const worldRef = useRef<HTMLDivElement>(null);
    const bayRefs = useRef<(HTMLDivElement | null)[]>([]);
    const frameRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [focus, setFocus] = useState(memory.hall?.focus ?? -1);
    const [lgLoaded, setLgLoaded] = useState<Record<string, boolean>>({});

    // Everything the frame loop reads lives here (no re-render per frame)
    const st = useRef({
      tz: memory.hall?.z ?? Z_START,
      focus: memory.hall?.focus ?? -1,
      vel: 0,
      cam: null as Cam | null,
      dragged: false,
      lens: { P: 900, d: 560 },
      lastCur: -99,
      lastFocus: -99,
      opened: false,
    });

    const setFocusBoth = (f: number) => {
      st.current.focus = f;
      setFocus(f);
    };

    const api: HallApi = {
      goTo: (i) => {
        const s = st.current;
        const n = clamp(i, 0, HUNG.length - 1);
        if (s.focus >= 0) setFocusBoth(n);
        s.tz = standAt(n);
        s.vel = 0;
      },
      next: () => {
        const s = st.current;
        const c = s.focus >= 0 ? s.focus : currentAt(s.tz);
        if (c === -2) return;
        api.goTo(c === -1 ? 0 : c + 1 >= HUNG.length ? HUNG.length - 1 : c + 1);
        if (c === HUNG.length - 1 && s.focus < 0) s.tz = Z_MIN;
      },
      prev: () => {
        const s = st.current;
        const c = s.focus >= 0 ? s.focus : currentAt(s.tz);
        if (c === -2) { api.goTo(HUNG.length - 1); return; }
        if (c <= 0) { if (s.focus >= 0) api.goTo(0); else { s.tz = Z_START; s.vel = 0; } return; }
        api.goTo(c - 1);
      },
      stepBack: () => {
        const s = st.current;
        if (s.focus < 0) return;
        s.tz = standAt(s.focus);
        setFocusBoth(-1);
      },
      open: (i) => {
        const h = HUNG[i];
        st.current.opened = true;
        st.current.focus = i;
        memory.lifted = h.photo.file;
        document.querySelectorAll<HTMLElement>('[data-lift]').forEach(el => { el.style.viewTransitionName = ''; });
        const img = frameRefs.current[i]?.querySelector<HTMLElement>('[data-lift]');
        if (img) img.style.viewTransitionName = VT_NAME;
        navigate(`/print/${photoNumber(h.photo.file)}`);
      },
    };
    const apiLatest = useRef(api);
    useEffect(() => { apiLatest.current = api; });
    useImperativeHandle(apiRef, () => ({
      next: () => apiLatest.current.next(),
      prev: () => apiLatest.current.prev(),
      goTo: (i) => apiLatest.current.goTo(i),
      stepBack: () => apiLatest.current.stepBack(),
      open: (i) => apiLatest.current.open(i),
    }), []);

    useEffect(() => {
      const view = viewRef.current!;
      const world = worldRef.current!;
      const s = st.current;
      s.lens = lens();
      view.style.perspective = `${s.lens.P}px`;

      const onResize = () => {
        s.lens = lens();
        view.style.perspective = `${s.lens.P}px`;
      };
      window.addEventListener('resize', onResize);

      // ---------- where the camera wants to be ----------
      const target = (): Cam => {
        if (s.focus >= 0) {
          const h = HUNG[s.focus];
          return { x: h.side * (HW - s.lens.d), y: FRAME_Y * 0.9, z: h.z, yaw: h.side * 90, pitch: 0 };
        }
        const c = currentAt(s.tz);
        const side = c >= 0 ? HUNG[c].side : 0;
        // Glance toward the print you are passing and drift away from its wall
        return { x: -side * 110, y: 0, z: s.tz, yaw: side * GLANCE, pitch: 0 };
      };

      // ---------- arrival: fly in low from outside the door ----------
      const reduced = reducedMotion();
      const playIntro = !memory.introPlayed && !memory.hall && !reduced;
      const rest = target();
      s.cam = playIntro
        ? { x: -260, y: 170, z: Z_START + 2600, yaw: -14, pitch: -5 }
        : { ...rest };
      const from = { ...s.cam };
      const t0 = performance.now();
      const INTRO_MS = 3600;
      let introRunning = playIntro;
      if (!playIntro) {
        memory.introPlayed = true;
        onIntroDone();
      } else {
        view.classList.add('is-arriving');
        requestAnimationFrame(() => view.classList.add('is-lit'));
      }

      // ---------- frame loop ----------
      let raf = 0;
      let lastT = 0;
      const tick = (t: number) => {
        const f = lastT ? Math.min((t - lastT) / 16.67, 4) : 1;
        lastT = t;
        const cam = s.cam!;

        // inertia from drags / throws
        if (Math.abs(s.vel) > 0.05) {
          s.tz = clamp(s.tz + s.vel * f, Z_MIN, Z_MAX);
          s.vel *= Math.pow(0.92, f);
        }

        const tg = target();
        if (introRunning) {
          const k = clamp((t - t0) / INTRO_MS, 0, 1);
          const e = easeOut(k);
          (Object.keys(cam) as (keyof Cam)[]).forEach(key => { cam[key] = from[key] + (tg[key] - from[key]) * e; });
          if (k >= 1) {
            introRunning = false;
            memory.introPlayed = true;
            view.classList.remove('is-arriving');
            onIntroDone();
          }
        } else {
          const a = 1 - Math.pow(1 - (s.focus >= 0 ? 0.075 : 0.08), f);
          const ay = 1 - Math.pow(1 - 0.06, f);
          cam.x += (tg.x - cam.x) * ay;
          cam.y += (tg.y - cam.y) * a;
          cam.z += (tg.z - cam.z) * a;
          cam.yaw += (tg.yaw - cam.yaw) * ay;
          cam.pitch += (tg.pitch - cam.pitch) * a;
        }

        world.style.transform =
          `translateZ(${s.lens.P}px) rotateX(${cam.pitch}deg) rotateY(${cam.yaw}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`;

        // cull bays far behind or far ahead, fog the distance
        HUNG.forEach((h, i) => {
          const el = bayRefs.current[i];
          if (!el) return;
          const ahead = cam.z - h.z;
          const behind = h.z - BAY / 2 - cam.z;
          const lookingSide = Math.abs(cam.yaw) > 45;
          const hide = behind > (lookingSide ? 900 : 260) || ahead > 9000;
          el.style.visibility = hide ? 'hidden' : '';
          el.style.setProperty('--fog', String(clamp((ahead - 900) / 5200, 0, 0.9).toFixed(3)));
        });

        const cur = s.focus >= 0 ? s.focus : currentAt(cam.z);
        if (cur !== s.lastCur || s.focus !== s.lastFocus) {
          s.lastCur = cur;
          s.lastFocus = s.focus;
          onState({ cur, focus: s.focus });
        }
        raf = requestAnimationFrame(tick);
      };

      const run = () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = 0; return; }
        if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); }
      };
      document.addEventListener('visibilitychange', run);
      run();

      // ---------- input: wheel, drag, keys ----------
      const stopIntro = () => {
        if (!introRunning) return;
        introRunning = false;
        memory.introPlayed = true;
        view.classList.remove('is-arriving');
        onIntroDone();
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        stopIntro();
        const unit = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1;
        const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
        if (s.focus >= 0) {
          if (Math.abs(d) < 12) return;
          s.tz = standAt(s.focus);
          setFocusBoth(-1);
        }
        s.vel = 0;
        s.tz = clamp(s.tz - d * 1.6, Z_MIN, Z_MAX);
      };

      let down: { x: number; y: number; lx: number; ly: number; t: number; id: number } | null = null;
      let samples: { d: number; t: number }[] = [];
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: e.timeStamp, id: e.pointerId };
        s.dragged = false;
        s.vel = 0;
        samples = [];
      };
      const onMove = (e: PointerEvent) => {
        if (!down || e.pointerId !== down.id) return;
        const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
        down.lx = e.clientX; down.ly = e.clientY;
        if (!s.dragged && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) {
          s.dragged = true;
          stopIntro();
          view.setPointerCapture(e.pointerId);
          view.classList.add('is-dragging');
          if (s.focus >= 0) { s.tz = standAt(s.focus); setFocusBoth(-1); }
        }
        if (!s.dragged) return;
        // Pulling the floor toward you walks forward: drag up or left
        const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
        const k = 2.6 * (900 / Math.max(500, window.innerHeight));
        s.tz = clamp(s.tz + d * k, Z_MIN, Z_MAX);
        samples.push({ d: d * k, t: e.timeStamp });
        if (samples.length > 6) samples.shift();
      };
      const onUp = (e: PointerEvent) => {
        if (!down || e.pointerId !== down.id) return;
        if (s.dragged) {
          const recent = samples.filter(sm => e.timeStamp - sm.t < 90);
          const dist = recent.reduce((acc, sm) => acc + sm.d, 0);
          const dt = recent.length > 1 ? Math.max(16, recent[recent.length - 1].t - recent[0].t) : 16;
          s.vel = clamp((dist / dt) * 16.67, -90, 90);
          view.classList.remove('is-dragging');
        }
        down = null;
      };

      const onKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
        const tgt = e.target as Element | null;
        if (tgt?.closest('input, textarea, select, [aria-modal="true"]')) return;
        const A = apiLatest.current;
        const onFrame = !!tgt?.closest('.hall__frame');
        switch (e.key) {
          case 'ArrowRight': A.next(); break;
          case 'ArrowLeft': A.prev(); break;
          case 'ArrowUp': case 'w': case 'PageDown':
            if (s.focus >= 0) A.stepBack(); s.tz = clamp(s.tz - BAY * 0.8, Z_MIN, Z_MAX); break;
          case 'ArrowDown': case 's': case 'PageUp':
            if (s.focus >= 0) A.stepBack(); s.tz = clamp(s.tz + BAY * 0.8, Z_MIN, Z_MAX); break;
          case ' ': if (onFrame || tgt?.closest('button, a')) return;
            s.tz = clamp(s.tz - BAY * (e.shiftKey ? -0.8 : 0.8), Z_MIN, Z_MAX); break;
          case 'Home': A.goTo(0); s.tz = Z_START; break;
          case 'End': s.tz = Z_MIN; break;
          case 'Escape': if (s.focus < 0) return; A.stepBack(); break;
          default: return;
        }
        stopIntro();
        e.preventDefault();
      };

      view.addEventListener('wheel', onWheel, { passive: false });
      view.addEventListener('pointerdown', onDown);
      view.addEventListener('pointermove', onMove);
      view.addEventListener('pointerup', onUp);
      view.addEventListener('pointercancel', onUp);
      window.addEventListener('keydown', onKey);

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', run);
        view.removeEventListener('wheel', onWheel);
        view.removeEventListener('pointerdown', onDown);
        view.removeEventListener('pointermove', onMove);
        view.removeEventListener('pointerup', onUp);
        view.removeEventListener('pointercancel', onUp);
        window.removeEventListener('keydown', onKey);
        // Remember where we stood. Facing a print only survives when we left by opening it.
        const f = s.focus;
        memory.hall = f >= 0
          ? { z: standAt(f), focus: s.opened ? f : -1 }
          : { z: s.tz, focus: -1 };
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onFrameClick = (i: number) => {
      const s = st.current;
      if (s.dragged) { s.dragged = false; return; }
      if (s.focus === i) api.open(i);
      else { setFocusBoth(i); s.vel = 0; }
    };

    const onBackgroundClick = (e: React.MouseEvent) => {
      const s = st.current;
      if (s.dragged) { s.dragged = false; return; }
      if ((e.target as Element).closest('.hall__frame, a, button')) return;
      if (s.focus >= 0) api.stepBack();
    };

    // Keyboard focus walks you to the print (pointer clicks are handled by onClick)
    const pointerFocus = useRef(false);
    const onFrameFocus = (i: number) => {
      if (pointerFocus.current) { pointerFocus.current = false; return; }
      const s = st.current;
      if (s.focus >= 0 && s.focus !== i) setFocusBoth(i);
      s.tz = standAt(i);
      s.vel = 0;
    };

    const wallH = FLOOR_Y - CEIL_Y;
    const lightY = ((FRAME_Y - CEIL_Y) / wallH) * 100;

    return (
      <div
        className="hall"
        ref={viewRef}
        onClick={onBackgroundClick}
        data-tip={focus >= 0 ? 'Step back' : undefined}
        data-focus={focus >= 0 || undefined}
      >
        <div className="hall__world" ref={worldRef}>
          {/* The entrance: a dark facade with the hall's name over the door */}
          <div className="hall__facade hall__facade--l" style={{ transform: `translate3d(${-HW - 1400}px, ${CEIL_Y - 600}px, ${DOOR_Z}px)`, width: 1400, height: wallH + 600 }} />
          <div className="hall__facade hall__facade--r" style={{ transform: `translate3d(${HW}px, ${CEIL_Y - 600}px, ${DOOR_Z}px)`, width: 1400, height: wallH + 600 }} />
          <div className="hall__facade hall__lintel" style={{ transform: `translate3d(${-HW}px, ${CEIL_Y - 600}px, ${DOOR_Z}px)`, width: HW * 2, height: 600 }}>
            <span className="hall__lintel-kicker">Photographs, 2022 to 2024</span>
            <span className="hall__lintel-title">The long hall</span>
          </div>
          <div
            className="hall__floor hall__floor--porch"
            style={{ transform: `translate3d(0, ${FLOOR_Y}px, ${DOOR_Z + 900}px) rotateX(90deg) translate(-50%, -50%)`, width: HW * 6, height: 1800 }}
          />

          {HUNG.map((h, i) => {
            const isLeft = h.side < 0;
            const fw = h.w + MAT * 2 + RIM * 2;
            const fh = h.h + MAT * 2 + RIM * 2;
            const isFocus = focus === i;
            // Painted flat into its wall, so it can never sort behind it
            const frame = (
                <button
                  type="button"
                  ref={el => { frameRefs.current[i] = el; }}
                  className={'hall__frame' + (isFocus ? ' is-focus' : '')}
                  style={{ top: `${lightY}%`, width: fw, height: fh }}
                  aria-label={`N° ${photoNumber(h.photo.file)}, ${h.photo.place}, ${h.photo.year}. ${isFocus ? 'Open the print' : 'Look closer'}`}
                  data-tip={isFocus ? 'Open the print' : 'Look closer'}
                  onPointerDown={() => { pointerFocus.current = true; }}
                  onFocus={() => onFrameFocus(i)}
                  onClick={(e) => { e.stopPropagation(); onFrameClick(i); }}
                >
                  <span className="hall__mat">
                    <img
                      data-lift
                      className="hall__img"
                      src={photoSrc(h.photo)}
                      alt=""
                      draggable={false}
                      decoding="async"
                      loading={i < 5 ? 'eager' : 'lazy'}
                      style={{ objectPosition: h.photo.pos, ...liftStyle(h.photo.file) }}
                    />
                    {isFocus && (
                      <img
                        className={'hall__img hall__img--lg' + (lgLoaded[h.photo.file] ? ' is-loaded' : '')}
                        src={photoSrc(h.photo, 'lg')}
                        alt=""
                        draggable={false}
                        onLoad={() => setLgLoaded(l => ({ ...l, [h.photo.file]: true }))}
                      />
                    )}
                  </span>
                  <span className="hall__placard" aria-hidden="true">
                    <span className="hall__placard-no">N° {photoNumber(h.photo.file)}</span>
                    <span className="hall__placard-title">{h.photo.place}</span>
                    <span className="hall__placard-sub">{h.photo.year}, {h.photo.film}</span>
                  </span>
                </button>
            );
            return (
              <div
                key={h.photo.file}
                className="hall__bay"
                ref={el => { bayRefs.current[i] = el; }}
                style={{ '--fog': 0 } as CSSProperties}
              >
                {/* walls */}
                <div
                  className={'hall__wall' + (isLeft ? ' is-lit' : '')}
                  style={{
                    transform: `translate3d(${-HW}px, ${(CEIL_Y + FLOOR_Y) / 2}px, ${h.z}px) rotateY(90deg) translate(-50%, -50%)`,
                    width: BAY + 2, height: wallH, '--ly': `${lightY}%`,
                  } as CSSProperties}
                >
                  {isLeft && frame}
                </div>
                <div
                  className={'hall__wall' + (!isLeft ? ' is-lit' : '')}
                  style={{
                    transform: `translate3d(${HW}px, ${(CEIL_Y + FLOOR_Y) / 2}px, ${h.z}px) rotateY(-90deg) translate(-50%, -50%)`,
                    width: BAY + 2, height: wallH, '--ly': `${lightY}%`,
                  } as CSSProperties}
                >
                  {!isLeft && frame}
                </div>
                <div
                  className={'hall__floor' + (isLeft ? ' is-left' : ' is-right')}
                  style={{ transform: `translate3d(0, ${FLOOR_Y}px, ${h.z}px) rotateX(90deg) translate(-50%, -50%)`, width: HW * 2 + 2, height: BAY + 2 }}
                />
                <div
                  className="hall__ceil"
                  style={{ transform: `translate3d(0, ${CEIL_Y}px, ${h.z}px) rotateX(-90deg) translate(-50%, -50%)`, width: HW * 2 + 2, height: BAY + 2 }}
                />

              </div>
            );
          })}

          {/* The far wall */}
          <div
            className="hall__end"
            style={{ transform: `translate3d(0, ${(CEIL_Y + FLOOR_Y) / 2}px, ${END_Z}px) translate(-50%, -50%)`, width: HW * 2 + 2, height: wallH }}
          >
            <span className="kicker">End of the hall</span>
            <span className="hall__end-title">That's the whole roll</span>
            <span className="hall__end-links">
              <a className="link-arrow" href="/gallery">See all {HUNG.length} in the index <span aria-hidden="true">→</span></a>
              <a className="link-arrow" href="/info">Meet the photographer <span aria-hidden="true">→</span></a>
            </span>
          </div>
        </div>
        <div className="hall__veil" aria-hidden="true" />
      </div>
    );
  },
);
