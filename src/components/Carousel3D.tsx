import { useRef, useEffect } from 'react';
import { HERO_PHOTOS as PHOTOS, photoSrc } from '../data/photos';

const N      = PHOTOS.length;
const STEP   = 360 / N;
const SPEED  = 0.025;  // target auto-spin velocity (degrees per 60Hz frame; tick scales by elapsed time)
const LERP   = 0.08;   // how fast velocity pulls back to SPEED after release

// Paired with the card sizes in CSS: neighbours must not intersect, i.e. 2r·sin(STEP/2) >= card width.
function getRadius(w: number) {
  return w < 1100 ? 380 : 560;
}

interface CarouselState {
  rotation:     number;
  velocity:     number;   // degrees/frame; lerps toward SPEED when not dragging
  isDragging:   boolean;
  dragStartX:   number;
  dragStartRot: number;
  lastX:        number;
  lastDx:       number;
  raf:          number | null;
}

export function Carousel3D() {
  const sceneRef  = useRef<HTMLDivElement>(null);
  const ringRef   = useRef<HTMLDivElement>(null);
  const radiusRef = useRef(560);
  const s = useRef<CarouselState>({
    rotation: 0, velocity: SPEED, isDragging: false,
    dragStartX: 0, dragStartRot: 0, lastX: 0, lastDx: 0,
    raf: null,
  });

  useEffect(() => {
    const ring  = ringRef.current!;
    const scene = sceneRef.current!;
    const st    = s.current;

    radiusRef.current = getRadius(scene.getBoundingClientRect().width);
    const ro = new ResizeObserver(entries => {
      radiusRef.current = getRadius(entries[0]?.contentRect.width ?? window.innerWidth);
    });
    ro.observe(scene);

    const cardEls: HTMLDivElement[] = PHOTOS.map((photo) => {
      const card  = document.createElement('div');
      card.className = 'c3d__card';
      const inner = document.createElement('div');
      inner.className = 'c3d__inner';
      const img   = document.createElement('img');
      img.src       = photoSrc(photo);
      if (photo.pos) img.style.objectPosition = photo.pos;
      img.className = 'c3d__img';
      img.decoding  = 'async';
      img.draggable = false;
      const label = document.createElement('div');
      label.className = 'c3d__label';
      const place = document.createElement('span');
      place.className = 'c3d__place';
      place.textContent = photo.place;
      const year = document.createElement('span');
      year.className = 'c3d__year';
      year.textContent = photo.year;
      label.append(place, year);
      inner.appendChild(img);
      inner.appendChild(label);
      card.appendChild(inner);
      ring.appendChild(card);
      return card;
    });

    function updateCards() {
      const r = radiusRef.current;
      cardEls.forEach((card, i) => {
        const angle = i * STEP - st.rotation;
        const norm  = ((angle % 360) + 360) % 360;
        const dist  = Math.min(norm, 360 - norm);
        if (dist >= 105) { card.style.visibility = 'hidden'; return; }
        card.style.visibility = 'visible';
        const dn = dist / 105;
        card.style.transform = `rotateY(${angle}deg) translateZ(${r}px) scale(${1 - dn * 0.22})`;
        card.style.opacity   = String(1 - dn * 0.5);
        card.style.zIndex    = String(Math.round(100 - dist));
      });
    }

    function onDown(e: PointerEvent) {
      if (e.button !== 0) return;
      st.isDragging   = true;
      st.dragStartX   = e.clientX;
      st.dragStartRot = st.rotation;
      st.lastX        = e.clientX;
      st.lastDx       = 0;
      st.velocity     = 0;
      ring.setPointerCapture(e.pointerId);
    }

    function onMove(e: PointerEvent) {
      if (!st.isDragging) return;
      const dx  = e.clientX - st.lastX;
      st.lastDx = st.lastDx * 0.6 + dx * 0.4;
      st.lastX  = e.clientX;
      st.rotation = st.dragStartRot - (e.clientX - st.dragStartX) * 0.28;
    }

    function stopDrag() {
      if (!st.isDragging) return;
      st.isDragging = false;
      const throwVel = -st.lastDx * 0.28;
      // If throw speed exceeds auto-spin, use it; otherwise start at SPEED immediately
      st.velocity = Math.abs(throwVel) > SPEED ? throwVel : SPEED;
    }

    ring.addEventListener('pointerdown',   onDown);
    ring.addEventListener('pointermove',   onMove);
    ring.addEventListener('pointerup',     stopDrag);
    ring.addEventListener('pointercancel', stopDrag);

    // Under reduced motion the ring rests (and throws still decay to rest).
    const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lastT = 0;
    const tick = (t: number) => {
      // Time-based: 1 unit = one 60Hz frame. Clamp gaps so a stalled tab doesn't jump.
      const f = lastT ? Math.min((t - lastT) / 16.67, 4) : 1;
      lastT = t;
      if (!st.isDragging) {
        const target = reduceMq.matches ? 0 : SPEED;
        // Always pull velocity toward target — decelerates throw, accelerates from rest
        st.velocity += (target - st.velocity) * (1 - Math.pow(1 - LERP, f));
        st.rotation += st.velocity * f;
      }
      updateCards();
      st.raf = requestAnimationFrame(tick);
    };

    // Only run the loop while the hero is on screen and the tab is visible.
    let onScreen = true;
    const sync = () => {
      const run = onScreen && !document.hidden;
      if (run && st.raf === null) {
        lastT = 0;
        st.raf = requestAnimationFrame(tick);
      } else if (!run && st.raf !== null) {
        cancelAnimationFrame(st.raf);
        st.raf = null;
      }
    };
    const io = new IntersectionObserver(entries => {
      onScreen = entries[entries.length - 1]?.isIntersecting ?? true;
      sync();
    });
    io.observe(scene);
    document.addEventListener('visibilitychange', sync);
    updateCards();
    sync();

    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      ring.removeEventListener('pointerdown',   onDown);
      ring.removeEventListener('pointermove',   onMove);
      ring.removeEventListener('pointerup',     stopDrag);
      ring.removeEventListener('pointercancel', stopDrag);
      if (st.raf !== null) cancelAnimationFrame(st.raf);
      st.raf = null;
      ring.innerHTML = '';
    };
  }, []);

  return (
    <div className="c3d" ref={sceneRef}>
      <div className="c3d__ring" ref={ringRef} />
    </div>
  );
}
