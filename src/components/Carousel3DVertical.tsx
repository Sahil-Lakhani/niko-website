// src/components/Carousel3DVertical.tsx
import { useRef, useEffect } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';

const PHOTOS = NIKO_PHOTOS.slice(0, 14);
const N      = PHOTOS.length;
const STEP   = 360 / N;
const RADIUS = 300;
const SPEED  = 0.018;
const LERP   = 0.08;

interface State {
  rotation:     number;
  velocity:     number;
  isDragging:   boolean;
  dragStartY:   number;
  dragStartRot: number;
  lastY:        number;
  lastDy:       number;
  raf:          number | null;
}

export function Carousel3DVertical() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const ringRef  = useRef<HTMLDivElement>(null);
  const s = useRef<State>({
    rotation: 0, velocity: SPEED, isDragging: false,
    dragStartY: 0, dragStartRot: 0, lastY: 0, lastDy: 0,
    raf: null,
  });

  useEffect(() => {
    const ring = ringRef.current!;
    const st   = s.current;

    const cardEls: HTMLDivElement[] = PHOTOS.map((photo) => {
      const card  = document.createElement('div');
      card.className = 'c3dv__card';
      const inner = document.createElement('div');
      inner.className = 'c3dv__inner';
      const img   = document.createElement('img');
      img.src       = photoSrc(photo.seed, 400, 560);
      img.className = 'c3dv__img';
      img.loading   = 'lazy';
      img.draggable = false;
      const label = document.createElement('div');
      label.className = 'c3dv__label';
      label.innerHTML =
        `<span class="c3dv__place">${photo.place}</span>` +
        `<span class="c3dv__year">${photo.year}</span>`;
      inner.appendChild(img);
      inner.appendChild(label);
      card.appendChild(inner);
      ring.appendChild(card);
      return card;
    });

    function updateCards() {
      cardEls.forEach((card, i) => {
        const angle = i * STEP - st.rotation;
        const norm  = ((angle % 360) + 360) % 360;
        const dist  = Math.min(norm, 360 - norm);
        if (dist >= 100) { card.style.visibility = 'hidden'; return; }
        card.style.visibility = 'visible';
        const dn = dist / 100;
        card.style.transform = `rotateX(${angle}deg) translateZ(${RADIUS}px) scale(${1 - dn * 0.25})`;
        card.style.opacity   = String(1 - dn * 0.55);
        card.style.zIndex    = String(Math.round(100 - dist));
      });
    }

    function onDown(e: PointerEvent) {
      st.isDragging   = true;
      st.dragStartY   = e.clientY;
      st.dragStartRot = st.rotation;
      st.lastY        = e.clientY;
      st.lastDy       = 0;
      st.velocity     = 0;
      ring.setPointerCapture(e.pointerId);
    }

    function onMove(e: PointerEvent) {
      if (!st.isDragging) return;
      const dy  = e.clientY - st.lastY;
      st.lastDy = st.lastDy * 0.6 + dy * 0.4;
      st.lastY  = e.clientY;
      // drag down → rotation increases (next card comes up)
      st.rotation = st.dragStartRot - (e.clientY - st.dragStartY) * 0.3;
    }

    function stopDrag() {
      if (!st.isDragging) return;
      st.isDragging = false;
      const throwVel = -st.lastDy * 0.3;
      st.velocity = Math.abs(throwVel) > SPEED ? throwVel : SPEED;
    }

    ring.addEventListener('pointerdown',   onDown);
    ring.addEventListener('pointermove',   onMove);
    ring.addEventListener('pointerup',     stopDrag);
    ring.addEventListener('pointercancel', stopDrag);

    const tick = () => {
      if (!st.isDragging) {
        st.velocity += (SPEED - st.velocity) * LERP;
        st.rotation += st.velocity;
      }
      updateCards();
      st.raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      ring.removeEventListener('pointerdown',   onDown);
      ring.removeEventListener('pointermove',   onMove);
      ring.removeEventListener('pointerup',     stopDrag);
      ring.removeEventListener('pointercancel', stopDrag);
      if (st.raf) cancelAnimationFrame(st.raf);
      ring.innerHTML = '';
    };
  }, []);

  return (
    <div className="c3dv" ref={sceneRef}>
      <div className="c3dv__ring" ref={ringRef} />
    </div>
  );
}
