import { useEffect, useMemo, useRef, useState } from 'react';
import { NIKO_PHOTOS, photoNumber, photoSrc } from '../data/photos';
import { navigate } from '../hooks/useRoute';
import { closeSearch, toggleSearch, useSearchOpen } from './searchStore';

/** Ctrl/⌘ K: find a frame by place, series, year, film or number. */
export function Search() {
  const isOpen = useSearchOpen();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return isOpen ? <SearchDialog onClose={closeSearch} /> : null;
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return NIKO_PHOTOS.filter(p => {
      const hay = `${photoNumber(p.file)} ${p.place} ${p.cat} ${p.year} ${p.film} ${p.camera}`.toLowerCase();
      return words.every(w => hay.includes(w));
    });
  }, [q]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    input.current?.focus();
    document.documentElement.classList.add('is-locked');
    return () => {
      document.documentElement.classList.remove('is-locked');
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const go = (file: string) => {
    onClose();
    navigate(`/print/${photoNumber(file)}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setAt(a => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(a => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && results[at]) { e.preventDefault(); go(results[at].file); }
    else if (e.key === 'Tab') e.preventDefault();
  };

  return (
    <div className="search" onKeyDown={onKey}>
      <div className="search__veil" onClick={onClose} />
      <div className="search__box" role="dialog" aria-modal="true" aria-label="Find a frame">
        <div className="search__field">
          <span className="kicker">Find a frame</span>
          <input
            ref={input}
            value={q}
            onChange={e => { setQ(e.target.value); setAt(0); }}
            placeholder="Duisburg, rail, Portra, 07…"
            aria-label="Search the prints"
            aria-controls="search-results"
            aria-activedescendant={results[at] ? `sr-${results[at].file}` : undefined}
            role="combobox"
            aria-expanded="true"
          />
        </div>
        <ul id="search-results" className="search__list" role="listbox">
          {results.map((p, i) => (
            <li
              key={p.file}
              id={`sr-${p.file}`}
              role="option"
              aria-selected={i === at}
              className={'search__row' + (i === at ? ' is-at' : '')}
              onMouseEnter={() => setAt(i)}
              onClick={() => go(p.file)}
            >
              <img src={photoSrc(p)} alt="" loading="lazy" />
              <span className="search__name">{p.place}</span>
              <span className="search__meta">N° {photoNumber(p.file)} · {p.cat} · {p.year}</span>
              <span className="search__arrow" aria-hidden="true">→</span>
            </li>
          ))}
          {!results.length && (
            <li className="search__empty">
              <span className="kicker">Nothing hangs here</span>
              <span>No frame matches “{q}”. Try a city or a film stock.</span>
            </li>
          )}
        </ul>
        <p className="search__foot kicker">↑ ↓ to move · Enter to open · Esc to close</p>
      </div>
    </div>
  );
}
