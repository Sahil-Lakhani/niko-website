import { useEffect, useState } from 'react';
import { subscribe } from '../order/sendOrder';

const KEY = 'niko-letters-dismissed';
const dismissed = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

/** Late, dismissible card in the hall. Shows once per browser until dismissed. */
export function Newsletter({ ready, hidden = false }: { ready: boolean; hidden?: boolean }) {
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  useEffect(() => {
    if (!ready || dismissed()) return;
    const t = setTimeout(() => setShow(true), 4200);
    return () => clearTimeout(t);
  }, [ready]);

  const close = () => {
    setShow(false);
    try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setState('error'); return; }
    setState('sending');
    const r = await subscribe(email.trim());
    if (r.ok === 'mailto') { window.location.href = r.href; setState('done'); }
    else setState(r.ok ? 'done' : 'error');
    if (r.ok) setTimeout(close, 2400);
  };

  return (
    <aside className={'letters' + (show && !hidden ? ' is-in' : '')} aria-label="Newsletter" inert={!show || hidden} aria-hidden={!show || hidden}>
      <button type="button" className="letters__close" onClick={close} aria-label="No thanks">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" strokeLinecap="round" /></svg>
      </button>
      <p className="kicker">Letters from the road</p>
      <p className="letters__title">When a new roll comes back</p>
      <p className="letters__lede">A few times a year, with the best frames first. Nothing else.</p>
      {state === 'done' ? (
        <p className="letters__done">You're on the list. See you after the next roll.</p>
      ) : (
        <form className="letters__form" onSubmit={submit} noValidate>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="your@email"
            aria-label="Your email"
            value={email}
            onChange={e => { setEmail(e.target.value); if (state === 'error') setState('idle'); }}
            aria-invalid={state === 'error' || undefined}
          />
          <button type="submit" className="letters__go" aria-label="Sign me up" disabled={state === 'sending'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </form>
      )}
      {state === 'error' && <p className="letters__err" role="alert">That address doesn't look right yet.</p>}
    </aside>
  );
}
