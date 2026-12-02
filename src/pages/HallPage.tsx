import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Hall } from '../hall/Hall';
import type { HallApi, HallState } from '../hall/Hall';
import { HUNG } from '../hall/geometry';
import { photoNumber } from '../data/photos';
import { memory } from '../state/memory';
import { GlassButton } from '../ui/GlassButton';
import { SegToggle } from '../ui/SegToggle';
import { Newsletter } from '../ui/Newsletter';
import { useMediaQuery } from '../hooks/useMediaQuery';

export function HallPage() {
  const api = useRef<HallApi>(null);
  const [s, setS] = useState<HallState>({ cur: -1, focus: memory.hall?.focus ?? -1 });
  const [ready, setReady] = useState(memory.introPlayed);
  const touch = useMediaQuery('(hover: none)');

  // The hall owns the whole screen: no page scroll underneath it
  useEffect(() => {
    document.documentElement.classList.add('is-hall');
    return () => document.documentElement.classList.remove('is-hall');
  }, []);

  const i = s.focus >= 0 ? s.focus : s.cur;
  const h = i >= 0 ? HUNG[i] : null;
  const verb = touch ? 'Tap' : 'Click';

  let kicker = 'You are at the door';
  if (s.focus >= 0) kicker = 'You are standing in front of';
  else if (s.cur === -2) kicker = 'You reached the far wall';
  else if (h) kicker = 'You are walking past';

  return (
    <div className={'hall-page' + (ready ? ' is-ready' : '')}>
      <a className="skip" href="/gallery?view=list">Skip the walk: see every print as a list</a>
      <h1 className="sr-only">Niko, photographer. The long hall: {HUNG.length} prints you can walk past.</h1>

      <Hall ref={api} onState={setS} onIntroDone={() => setReady(true)} />

      <div className="hall-ui">
        <div className="hall-ui__where" data-stage="2" aria-live="polite">
          <p className="kicker" key={kicker}>{kicker}</p>
          {h ? (
            <>
              <h2 className="hall-ui__title" key={h.photo.file}>{h.photo.place}</h2>
              <p className="hall-ui__sub" key={'s' + h.photo.file}>
                <em>{h.photo.cat}, {h.photo.year}</em> · N° {photoNumber(h.photo.file)} of {String(HUNG.length).padStart(2, '0')}
              </p>
              <button type="button" className="link-arrow" onClick={() => api.current?.open(i)}>
                Open the print <span aria-hidden="true">→</span>
              </button>
            </>
          ) : s.cur === -2 ? (
            <>
              <h2 className="hall-ui__title">That's the roll</h2>
              <a className="link-arrow" href="/gallery">See them all in the index <span aria-hidden="true">→</span></a>
            </>
          ) : (
            <>
              <h2 className="hall-ui__title">Niko<br />photographs</h2>
              <p className="hall-ui__sub"><em>Rail, industry and the roads between, on film.</em></p>
              <button type="button" className="link-arrow" onClick={() => api.current?.goTo(0)}>
                Walk in <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>

        <div className="hall-ui__nav" data-stage="3">
          <GlassButton icon="left" aria-label="Previous print" onClick={() => api.current?.prev()} />
          <ol className="rail" aria-label="Prints along the hall">
            {HUNG.map((x, k) => (
              <li key={x.photo.file}>
                <button
                  type="button"
                  className={'rail__tick' + (k === i ? ' is-here' : '') + (x.side < 0 ? ' is-left' : '')}
                  style={{ '--k': k } as CSSProperties}
                  aria-label={`Walk to N° ${photoNumber(x.photo.file)}, ${x.photo.place}`}
                  aria-current={k === i ? 'location' : undefined}
                  data-tip={x.photo.place}
                  onClick={() => api.current?.goTo(k)}
                />
              </li>
            ))}
          </ol>
          <GlassButton icon="right" aria-label="Next print" onClick={() => api.current?.next()} />
        </div>

        <p className="hall-ui__hint kicker" data-stage="4" aria-hidden="true">
          {s.focus >= 0 ? (
            <><span>{verb} the print to open it</span><span>Esc or {verb.toLowerCase()} away to step back</span></>
          ) : (
            <><span>{touch ? 'Swipe' : 'Scroll or drag'} to walk</span><span>{verb} a print to look closer</span></>
          )}
        </p>

        <SegToggle
          className="hall-ui__view"
          label="How to see the prints"
          value="walk"
          options={[{ id: 'walk', label: 'Walk' }, { id: 'grid', label: 'Grid', href: '/gallery' }, { id: 'list', label: 'List', href: '/gallery?view=list' }]}
        />
      </div>

      <Newsletter ready={ready} hidden={s.focus >= 0} />
    </div>
  );
}
