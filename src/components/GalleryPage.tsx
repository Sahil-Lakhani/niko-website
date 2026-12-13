import { useEffect, useMemo, useState } from 'react';
import { NIKO_PHOTOS, NIKO_CATEGORIES, photoSrc } from '../data/photos';
import { isSelected, useSelection } from '../order/selection';
import { SelectButton } from './SelectButton';
import { Lightbox } from './Lightbox';
import { isModalOpen } from '../hooks/useModal';

const ARROW = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d={d} strokeLinecap="square" />
  </svg>
);

type Filter = (typeof NIKO_CATEGORIES)[number];

/** Position in the visible list one step from `pos`, wrapping at both ends. */
const stepPos = (pos: number, dir: number, length: number) => {
  const np = pos + dir;
  if (np < 0) return length - 1;
  if (np >= length) return 0;
  return np;
};

export function GalleryPage() {
  const photos = NIKO_PHOTOS;
  const [filter, setFilter] = useState<Filter>('All');
  const [active, setActive] = useState(0); // index into full photos array
  const selection = useSelection();
  const [viewing, setViewing] = useState(false); // big viewer + order form

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: photos.length };
    photos.forEach(p => { c[p.cat] = (c[p.cat] || 0) + 1; });
    return c;
  }, [photos]);

  // visible list under current filter
  const visible = useMemo(
    () => photos.map((p, i) => ({ ...p, i })).filter(p => filter === 'All' || p.cat === filter),
    [photos, filter]
  );

  // When the filter changes, ensure the active photo stays in the visible set
  const applyFilter = (c: Filter) => {
    setFilter(c);
    if (c !== 'All' && photos[active].cat !== c) {
      const first = photos.findIndex(p => p.cat === c);
      if (first >= 0) setActive(first);
    }
  };

  const cur = photos[active];
  const posInVisible = visible.findIndex(p => p.i === active);

  const go = (dir: number) => {
    if (!visible.length) return;
    setActive(visible[stepPos(posInVisible, dir, visible.length)].i);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Arrow keys belong to form fields and open dialogs (picker, order panel)
      if (isModalOpen()) return;
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [aria-modal="true"]')) return;
      const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!dir || !visible.length) return;
      setActive(visible[stepPos(posInVisible, dir, visible.length)].i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, posInVisible]);

  return (
    <div className="gp">
      {/* Slim top bar */}
      {/* Backdrop for the fixed site nav, which shows the "Gallery" title */}
      <header className="gp__top">
        <h1 className="sr-only">Gallery</h1>
      </header>

      {/* Filter bar */}
      <div className="gp__filters">
        <span className="flabel">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 5h18M6 12h12M10 19h4" strokeLinecap="square" />
          </svg>
          Filter
        </span>
        {NIKO_CATEGORIES.map(c => (
          <button
            key={c}
            className={'filter-btn' + (filter === c ? ' is-active' : '')}
            onClick={() => applyFilter(c)}
            aria-pressed={filter === c}
            data-cursor="link"
          >
            {c}<span className="count">{String(counts[c] || 0).padStart(2, '0')}</span>
          </button>
        ))}
        <span className="gp__count">{String(visible.length).padStart(2, '0')} Frames</span>
      </div>

      {/* Body */}
      <div className="gp__body">
        {/* Left — index grid */}
        <div className="gp__index">
          <div className="gp__grid">
            {photos.map((p, i) => {
              const hidden = !(filter === 'All' || p.cat === filter);
              const inOrder = isSelected(selection, p.file);
              return (
                <button
                  key={p.file}
                  data-cursor="view"
                  className={'gp__thumb' + (i === active ? ' is-active' : '') + (hidden ? ' is-hidden' : '')}
                  onClick={() => setActive(i)}
                >
                  <img src={photoSrc(p)} alt={`${p.place} ${p.year}`} loading="lazy" decoding="async" style={{ objectPosition: p.pos }} />
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  {inOrder && (
                    <span className="gp__check">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="square" />
                      </svg>
                      <span className="sr-only">In order</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right — showcase */}
        <div className="gp__showcase">
          <div
            className="gp__stage"
            data-cursor="view"
            style={{ aspectRatio: `${cur.w} / ${cur.h}` }}
            role="button"
            tabIndex={0}
            aria-label={`View ${cur.place} ${cur.year} and order a print`}
            onClick={() => setViewing(true)}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setViewing(true); }
            }}
          >
            <figure className="gp__frame">
              <img key={active} src={photoSrc(cur, 'lg')} alt={`${cur.place} ${cur.year}`} />
              <span className="badge"><span>{cur.cat}</span></span>
              <span className="frame-no">{String(active + 1).padStart(2, '0')}</span>
            </figure>
          </div>

          <div className="gp__details">
            <div className="gp__title-row">
              <h2>{cur.place}</h2>
              <span className="yr">{cur.year}</span>
            </div>

            <dl className="gp__specs">
              <div><dt>Series</dt><dd>{cur.cat}</dd></div>
              <div><dt>Location</dt><dd>{cur.place}</dd></div>
              <div><dt>Camera</dt><dd>{cur.camera}</dd></div>
              <div><dt>Film</dt><dd>{cur.film}</dd></div>
              <div><dt>Year</dt><dd>{cur.year}</dd></div>
              <div><dt>Edition</dt><dd>Print of 12 · Silver gelatin</dd></div>
            </dl>

            <div className="gp__nav">
              <button onClick={() => go(-1)} aria-label="Previous">{ARROW('M15 5l-7 7 7 7')}</button>
              <button onClick={() => go(1)} aria-label="Next">{ARROW('M9 5l7 7-7 7')}</button>
              <span className="pos">
                {String(posInVisible + 1).padStart(2, '0')} / {String(visible.length).padStart(2, '0')}
                {filter !== 'All' ? ` · ${filter}` : ''}
              </span>
              <SelectButton file={cur.file} variant="label" className="gp__order" />
            </div>
          </div>
        </div>
      </div>

      <Lightbox
        photos={visible}
        index={viewing ? posInVisible : -1}
        onClose={() => setViewing(false)}
        onChange={pos => setActive(visible[pos].i)}
      />

      <footer className="footer">
        <div>© 2026 Niko Photography</div>
        <div className="center">Hand printed in Lisbon</div>
        <div className="right"><a href="/">← Back home</a></div>
      </footer>
    </div>
  );
}
