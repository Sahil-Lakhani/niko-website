import { useRef, useEffect } from 'react';
import { NIKO_PHOTOS, photoSrc } from '../data/photos';

const N      = NIKO_PHOTOS.length;
const STEP   = 360 / N;
const RADIUS = 520;
const SPEED  = 0.025;

interface CarouselState {
  rotation:     number;
  velocity:     number;
  isDragging:   boolean;
  dragStartX:   number;
  dragStartRot: number;
  lastX:        number;
  lastDx:       number;
  autoSpin:     boolean;
  expandedIdx:  number | null;
  resumeTO:     ReturnType<typeof setTimeout> | null;
  snapAF:       number | null;
  raf:          number | null;
}

export function Carousel3D() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const ringRef  = useRef<HTMLDivElement>(null);
  const s = useRef<CarouselState>({
    rotation: 0, velocity: 0, isDragging: false,
    dragStartX: 0, dragStartRot: 0, lastX: 0, lastDx: 0,
    autoSpin: true, expandedIdx: null,
    resumeTO: null, snapAF: null, raf: null,
  });

  useEffect(() => {
    const scene = sceneRef.current!;
    const ring  = ringRef.current!;
    const st    = s.current;

    const cardEls: HTMLDivElement[] = NIKO_PHOTOS.map((photo, i) => {
      const card  = document.createElement('div');
      card.className = 'c3d__card';
      const inner = document.createElement('div');
      inner.className = 'c3d__inner';
      const img   = document.createElement('img');
      img.src       = photoSrc(photo.seed, 360, 504);
      img.className = 'c3d__img';
      img.loading   = 'lazy';
      img.draggable = false;
      const label = document.createElement('div');
      label.className = 'c3d__label';
      label.innerHTML =
        `<span class="c3d__place">${photo.place}</span>` +
        `<span class="c3d__year">${photo.year}</span>`;
      inner.appendChild(img);
      inner.appendChild(label);
      card.appendChild(inner);
      card.addEventListener('click', () => handleClick(i));
      ring.appendChild(card);
      return card;
    });

    function centerIndex(): number {
      const norm = ((st.rotation % 360) + 360) % 360;
      return Math.round(norm / STEP) % N;
    }

    function updateCards() {
      const ci = centerIndex();
      cardEls.forEach((card, i) => {
        const angle = i * STEP - st.rotation;
        const norm  = ((angle % 360) + 360) % 360;
        const dist  = Math.min(norm, 360 - norm);
        if (dist >= 105) { card.style.visibility = 'hidden'; return; }
        card.style.visibility = 'visible';
        const dn    = dist / 105;
        const scale = st.expandedIdx === i ? 1.28 : 1 - dn * 0.22;
        const opa   = st.expandedIdx !== null
          ? (st.expandedIdx === i ? 1 : 0.22)
          : 1 - dn * 0.5;
        card.style.transform = `rotateY(${angle}deg) translateZ(${RADIUS}px) scale(${scale})`;
        card.style.opacity   = String(opa);
        card.style.zIndex    = String(i === ci ? 10 : Math.round(100 - dist));
      });
    }

    function animateTo(target: number) {
      st.autoSpin = false;
      if (st.resumeTO) clearTimeout(st.resumeTO);
      if (st.snapAF)   cancelAnimationFrame(st.snapAF);
      const step = () => {
        const diff = target - st.rotation;
        if (Math.abs(diff) < 0.05) {
          st.rotation = target;
          updateCards();
          st.resumeTO = setTimeout(() => { st.autoSpin = true; }, 1200);
          return;
        }
        st.rotation += diff * 0.1;
        updateCards();
        st.snapAF = requestAnimationFrame(step);
      };
      step();
    }

    function handleClick(i: number) {
      if (st.isDragging) return;
      const ci = centerIndex();
      if (i !== ci) {
        const diff  = i - ci;
        const short = ((diff + N / 2) % N) - N / 2;
        animateTo(st.rotation + short * STEP);
        st.expandedIdx = null;
        return;
      }
      st.expandedIdx = st.expandedIdx === i ? null : i;
      st.autoSpin    = st.expandedIdx === null;
    }

    function onDown(e: PointerEvent) {
      if (e.button !== 0) return;
      st.isDragging   = true;
      st.dragStartX   = e.clientX;
      st.dragStartRot = st.rotation;
      st.lastX        = e.clientX;
      st.lastDx       = 0;
      st.velocity     = 0;
      st.autoSpin     = false;
      if (st.resumeTO) clearTimeout(st.resumeTO);
      scene.setPointerCapture(e.pointerId);
    }

    function onMove(e: PointerEvent) {
      if (!st.isDragging) return;
      st.lastDx   = e.clientX - st.lastX;
      st.lastX    = e.clientX;
      st.rotation = st.dragStartRot - (e.clientX - st.dragStartX) * 0.28;
      updateCards();
    }

    function onUp() {
      if (!st.isDragging) return;
      st.isDragging = false;
      st.velocity   = -st.lastDx * 0.28;
      if (st.expandedIdx === null)
        st.resumeTO = setTimeout(() => { st.autoSpin = true; }, 1800);
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && st.expandedIdx !== null) {
        st.expandedIdx = null;
        st.autoSpin    = true;
      }
    }

    scene.addEventListener('pointerdown', onDown);
    scene.addEventListener('pointermove', onMove);
    scene.addEventListener('pointerup',   onUp);
    document.addEventListener('keydown',  onKey);

    const tick = () => {
      if (!st.isDragging) {
        if (st.autoSpin) {
          st.rotation += SPEED;
        } else if (Math.abs(st.velocity) > 0.02) {
          st.rotation += st.velocity;
          st.velocity *= 0.93;
        } else {
          st.velocity = 0;
        }
      }
      updateCards();
      st.raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      scene.removeEventListener('pointerdown', onDown);
      scene.removeEventListener('pointermove', onMove);
      scene.removeEventListener('pointerup',   onUp);
      document.removeEventListener('keydown',  onKey);
      if (st.raf)      cancelAnimationFrame(st.raf);
      if (st.snapAF)   cancelAnimationFrame(st.snapAF);
      if (st.resumeTO) clearTimeout(st.resumeTO);
      ring.innerHTML = '';
    };
  }, []);

  return (
    <div className="c3d" ref={sceneRef}>
      <div className="c3d__ring" ref={ringRef} />
    </div>
  );
}
