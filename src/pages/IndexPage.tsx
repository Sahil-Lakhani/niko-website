import { useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { NIKO_CATEGORIES, NIKO_PHOTOS, photoNumber, photoSrc } from '../data/photos';
import type { Photo } from '../data/photos';
import { liftStyle } from '../state/memory';
import { liftTo } from '../state/lift';
import { navigate } from '../hooks/useRoute';
import { useReveal } from '../hooks/useReveal';
import { SegToggle } from '../ui/SegToggle';
import { ChipGroup } from '../ui/Chip';
import { SelectButton } from '../components/SelectButton';
import { isSelected, useSelection } from '../order/selection';

type Filter = (typeof NIKO_CATEGORIES)[number];
type View = 'grid' | 'list';
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
let lastFilter: Filter = 'All';

export function IndexPage({ search }: { search: string }) {
  const view: View = new URLSearchParams(search).get('view') === 'list' ? 'list' : 'grid';
  const [filter, setFilterState] = useState<Filter>(lastFilter);
  const setFilter = (f: Filter) => { lastFilter = f; setFilterState(f); };
  const root = useRef<HTMLDivElement>(null);
  const selection = useSelection();

  const shown = useMemo(() => NIKO_PHOTOS.filter(p => filter === 'All' || p.cat === filter), [filter]);
  const count = (c: Filter) => (c === 'All' ? NIKO_PHOTOS.length : NIKO_PHOTOS.filter(p => p.cat === c).length);
  useReveal(root, [view, filter]);

  return (
    <div className="page index" ref={root}>
      <header className="page-hero">
        <p className="kicker" data-reveal>The index</p>
        <h1 className="page-hero__title" data-reveal style={{ '--reveal-delay': '80ms' } as CSSProperties}>
          {WORDS[NIKO_PHOTOS.length] ?? NIKO_PHOTOS.length} frames,<br />off the wall
        </h1>
        <p className="page-hero__lede" data-reveal style={{ '--reveal-delay': '160ms' } as CSSProperties}>
          <em>Every print from the hall, laid flat on the table.</em> Pick a few for your selection and Niko will print them by hand.
        </p>
        <a className="link-arrow" href="/" data-reveal style={{ '--reveal-delay': '220ms' } as CSSProperties}>
          Walk the hall instead <span aria-hidden="true">→</span>
        </a>
      </header>

      <div className="index__bar">
        <ChipGroup
          name="series"
          label="Series"
          value={filter}
          options={NIKO_CATEGORIES.map(c => ({ id: c, label: c }))}
          onChange={setFilter}
          count={count}
        />
        <SegToggle
          label="Layout"
          value={view}
          options={[{ id: 'grid', label: 'Grid' }, { id: 'list', label: 'List' }]}
          onSelect={v => navigate(v === 'list' ? '/gallery?view=list' : '/gallery', { replace: true })}
        />
      </div>
      <div className="rule" data-reveal />

      {view === 'grid' ? (
        <ul className="grid" key={'g' + filter}>
          {shown.map((p, k) => <Card key={p.file} p={p} k={k} selected={isSelected(selection, p.file)} />)}
        </ul>
      ) : (
        <ul className="rows" key={'l' + filter}>
          {shown.map((p, k) => <Row key={p.file} p={p} k={k} selected={isSelected(selection, p.file)} />)}
        </ul>
      )}
    </div>
  );
}

function Card({ p, k, selected }: { p: Photo; k: number; selected: boolean }) {
  const n = photoNumber(p.file);
  return (
    <li className="card" data-reveal data-selected={selected || undefined} style={{ '--reveal-delay': `${(k % 3) * 90}ms` } as CSSProperties}>
      <a className="card__link" href={`/print/${n}`} onClick={e => liftTo(e, p.file)} data-tip="Open the print">
        <span className="card__media" style={{ aspectRatio: '4 / 5' }}>
          <img data-lift src={photoSrc(p)} alt={`${p.place}, ${p.year}`} loading="lazy" decoding="async" style={{ objectPosition: p.pos, ...liftStyle(p.file) }} />
        </span>
        <span className="card__text">
          <span className="card__title">{p.place}</span>
          <span className="card__meta">N° {n} · {p.cat} · {p.year}</span>
        </span>
      </a>
      <SelectButton file={p.file} className="card__select" />
    </li>
  );
}

function Row({ p, k, selected }: { p: Photo; k: number; selected: boolean }) {
  const n = photoNumber(p.file);
  return (
    <li className="row" data-reveal data-selected={selected || undefined} style={{ '--reveal-delay': `${(k % 6) * 50}ms` } as CSSProperties}>
      <a className="row__link" href={`/print/${n}`} onClick={e => liftTo(e, p.file)} data-tip="Open the print">
        <span className="row__no">N° {n}</span>
        <span className="row__media">
          <img data-lift src={photoSrc(p)} alt="" loading="lazy" decoding="async" style={{ objectPosition: p.pos, ...liftStyle(p.file) }} />
        </span>
        <span className="row__text">
          <span className="row__title">{p.place}</span>
          <span className="row__meta">{p.cat} · {p.year}</span>
        </span>
        <span className="row__spec">{p.camera}<br /><em>{p.film}</em></span>
        <span className="row__arrow" aria-hidden="true">→</span>
      </a>
      <SelectButton file={p.file} className="row__select" />
    </li>
  );
}
