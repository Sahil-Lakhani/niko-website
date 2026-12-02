import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_PHOTOS, photoNumber, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { EDITION, PRINT_PAPERS, PRINT_SIZES } from '../data/prints';
import { getChoice, isSelected, setChoice, toggleSelected, useChoices, useSelection } from '../order/selection';
import { openOrder } from '../order/panel';
import { stepBack } from '../hooks/useRoute';
import { useReveal } from '../hooks/useReveal';
import { memory, VT_NAME } from '../state/memory';
import { liftTo } from '../state/lift';
import { standAt } from '../hall/geometry';
import { ChipGroup } from '../ui/Chip';

export function PrintPage({ photo }: { photo: Photo }) {
  const i = NIKO_PHOTOS.indexOf(photo);
  const n = photoNumber(photo.file);
  const total = String(NIKO_PHOTOS.length).padStart(2, '0');
  const prev = NIKO_PHOTOS[(i - 1 + NIKO_PHOTOS.length) % NIKO_PHOTOS.length];
  const next = NIKO_PHOTOS[(i + 1) % NIKO_PHOTOS.length];
  const selected = isSelected(useSelection(), photo.file);
  useChoices();
  const choice = getChoice(photo.file);
  const [lg, setLg] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useReveal(root, [photo.file]);

  useEffect(() => {
    memory.lifted = photo.file;
    // Returning to the hall should face this print
    if (memory.hall && memory.hall.focus >= 0) memory.hall = { z: standAt(i), focus: i };
  }, [photo.file, i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target as Element)?.closest('[aria-modal="true"]') && !document.querySelector('[aria-modal="true"]')) {
        stepBack('/gallery');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => { document.title = `${photo.place}, ${photo.year} · N° ${n} · Niko`; }, [photo, n]);

  return (
    <div className="page print" ref={root} key={photo.file}>
      <div className="print__media">
        <div className="print__wall">
          <figure className="print__frame" style={{ aspectRatio: `${photo.w} / ${photo.h}` }}>
            <img src={photoSrc(photo)} alt={`${photo.place}, ${photo.year}`} style={{ viewTransitionName: VT_NAME, objectPosition: photo.pos }} data-lift />
            <img className={'print__lg' + (lg ? ' is-loaded' : '')} src={photoSrc(photo, 'lg')} alt="" onLoad={() => setLg(true)} />
          </figure>
        </div>
      </div>

      <div className="print__info">
        <button type="button" className="link-back" onClick={() => stepBack('/gallery')}>
          <span aria-hidden="true">←</span> Step back
        </button>

        <p className="kicker">N° {n} of {total} · {photo.cat}</p>
        <h1 className="print__title">{photo.place}</h1>
        <p className="print__sub"><em>{photo.year}, on {photo.film} through a {photo.camera}.</em></p>

        <div className="print__options">
          <ChipGroup
            name="size"
            label="Size"
            value={choice.size}
            options={PRINT_SIZES}
            onChange={size => setChoice(photo.file, { size })}
          />
          <ChipGroup
            name="paper"
            label="Paper"
            value={choice.paper}
            options={PRINT_PAPERS}
            onChange={paper => setChoice(photo.file, { paper })}
          />
        </div>

        <button
          type="button"
          className={'cta' + (selected ? ' is-on' : '')}
          aria-pressed={selected}
          onClick={() => toggleSelected(photo.file)}
        >
          {selected ? 'In your selection' : 'Add to selection'}
        </button>
        <p className="print__note">
          {selected
            ? <>Saved. <button type="button" className="text-btn" onClick={openOrder}>Review your selection</button> or keep walking.</>
            : <>No payment here. Niko replies by email with the price and delivery.</>}
        </p>

        <dl className="specs" data-reveal>
          <div><dt>Series</dt><dd>{photo.cat}</dd></div>
          <div><dt>Place</dt><dd>{photo.place}</dd></div>
          <div><dt>Camera</dt><dd>{photo.camera}</dd></div>
          <div><dt>Film</dt><dd>{photo.film}</dd></div>
          <div><dt>Year</dt><dd>{photo.year}</dd></div>
          <div><dt>Edition</dt><dd>{EDITION}</dd></div>
        </dl>

        <nav className="print__next" aria-label="Neighbouring prints">
          {[{ p: prev, label: 'Previous on the wall' }, { p: next, label: 'Next on the wall' }].map(({ p, label }, k) => (
            <a
              key={label}
              className="nextcard"
              href={`/print/${photoNumber(p.file)}`}
              onClick={e => liftTo(e, p.file)}
              data-reveal
              style={{ '--reveal-delay': `${k * 90}ms` } as CSSProperties}
              data-tip="Open the print"
            >
              <span className="nextcard__media"><img data-lift src={photoSrc(p)} alt="" loading="lazy" style={{ objectPosition: p.pos }} /></span>
              <span className="kicker">{label}</span>
              <span className="nextcard__title">{p.place} <span aria-hidden="true">{k ? '→' : '←'}</span></span>
            </a>
          ))}
        </nav>
      </div>
    </div>
  );
}
