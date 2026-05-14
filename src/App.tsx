import { useState, useEffect } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Cursor } from './components/Cursor';
import { Intro } from './components/Intro';
import { Nav } from './components/Nav';
import { ScrollCount } from './components/ScrollCount';
import { Hero } from './components/Hero';
import { Gallery } from './components/Gallery';
import { Marquee } from './components/Marquee';
import { About } from './components/About';
import { Contact } from './components/Contact';

type Theme = 'paper' | 'white' | 'dark';

const THEMES: Record<Theme, Record<string, string>> = {
  paper: {
    '--paper':    '#ecebe6',
    '--paper-2':  '#e3e1da',
    '--ink':      '#2a2826',
    '--ink-soft': '#4a4844',
    '--ink-mute': '#8a857c',
    '--line':     '#00000018',
  },
  white: {
    '--paper':    '#ffffff',
    '--paper-2':  '#f2f0eb',
    '--ink':      '#0a0a0a',
    '--ink-soft': '#2a2826',
    '--ink-mute': '#8a857c',
    '--line':     '#00000014',
  },
  dark: {
    '--paper':    '#15140f',
    '--paper-2':  '#1d1c17',
    '--ink':      '#ece9e0',
    '--ink-soft': '#bcb7a8',
    '--ink-mute': '#7d786c',
    '--line':     '#ffffff18',
  },
};

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [introDone, setIntroDone] = useState(false);
  const [cols, setCols] = useState(5);
  const [parallaxSpeed, setParallaxSpeed] = useState(1.0);
  const [cursor, setCursor] = useState(true);
  const [theme, setTheme] = useState<Theme>('paper');
  const [tweaksOpen, setTweaksOpen] = useState(false);

  useEffect(() => {
    const r = document.documentElement;
    Object.entries(THEMES[theme]).forEach(([k, v]) => r.style.setProperty(k, v));
  }, [theme]);

  return (
    <>
      {showIntro && !introDone && (
        <Intro onDone={() => setIntroDone(true)} />
      )}
      <Cursor enabled={cursor} />
      <Nav />
      <ScrollCount />

      <main>
        {/* Page 1 — Hero */}
        <Hero />

        {/* Page 2 — Gallery (tall, scroll-through) */}
        <section className="page-section page-section--gallery" id="work">
          <Gallery cols={cols} speedMul={parallaxSpeed} />
          <Marquee />
        </section>

        {/* Page 3 — About (tall sticky-scroll, self-snapping) */}
        <About />

        {/* Page 4 — Contact */}
        <section className="page-section" id="contact">
          <Contact />
        </section>
      </main>

      {/* Tweaks panel */}
      <div style={{
        position: 'fixed',
        right: 16,
        bottom: 16,
        zIndex: 2147483646,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 8,
      }}>
        {tweaksOpen && (
          <div style={{
            width: 260,
            background: 'rgba(250,249,247,.9)',
            backdropFilter: 'blur(20px)',
            border: '.5px solid rgba(255,255,255,.6)',
            borderRadius: 14,
            boxShadow: '0 12px 40px rgba(0,0,0,.18)',
            padding: '14px 16px',
            fontFamily: '"DM Mono", monospace',
            fontSize: 11,
            color: '#29261b',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}>
            <TweakSection label="Gallery">
              <TweakSlider label="Columns" value={cols} min={3} max={7} step={1} onChange={setCols} />
              <TweakSlider label="Parallax" value={parallaxSpeed} min={0} max={2.5} step={0.1} unit="x" onChange={setParallaxSpeed} />
            </TweakSection>
            <TweakSection label="Theme">
              <TweakRadio label="Palette" value={theme} options={['paper', 'white', 'dark'] as Theme[]} onChange={setTheme} />
            </TweakSection>
            <TweakSection label="Motion">
              <TweakToggle label="Custom cursor" value={cursor} onChange={setCursor} />
              <TweakToggle label="Intro animation" value={showIntro} onChange={v => { setShowIntro(v); if (!v) setIntroDone(true); }} />
            </TweakSection>
          </div>
        )}
        <button
          onClick={() => setTweaksOpen(v => !v)}
          style={{
            fontFamily: '"DM Mono", monospace',
            fontSize: 11,
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            background: 'rgba(250,249,247,.9)',
            backdropFilter: 'blur(20px)',
            border: '.5px solid rgba(255,255,255,.6)',
            borderRadius: 8,
            boxShadow: '0 4px 16px rgba(0,0,0,.14)',
            padding: '8px 14px',
            color: '#29261b',
            cursor: 'default',
          }}
        >
          {tweaksOpen ? 'Close' : 'Tweaks'}
        </button>
      </div>
    </>
  );
}

function TweakSection({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(41,38,27,.45)', marginBottom: 10 }}>
        {label}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
    </div>
  );
}

function TweakSlider({ label, value, min, max, step, unit = '', onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (v: number) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(41,38,27,.72)' }}>
        <span style={{ fontWeight: 500 }}>{label}</span>
        <span style={{ color: 'rgba(41,38,27,.5)' }}>{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: '100%', accentColor: '#29261b' }}
      />
    </div>
  );
}

function TweakRadio<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: T[]; onChange: (v: T) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ color: 'rgba(41,38,27,.72)', fontWeight: 500, marginBottom: 4 }}>{label}</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {options.map(opt => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            style={{
              flex: 1,
              padding: '5px 0',
              borderRadius: 6,
              border: '.5px solid rgba(0,0,0,.15)',
              background: value === opt ? '#29261b' : 'rgba(255,255,255,.6)',
              color: value === opt ? '#f0eee9' : '#29261b',
              fontFamily: '"DM Mono", monospace',
              fontSize: 10,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              cursor: 'default',
            } as CSSProperties}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function TweakToggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void; }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ color: 'rgba(41,38,27,.72)', fontWeight: 500 }}>{label}</span>
      <button
        onClick={() => onChange(!value)}
        data-on={value ? '1' : '0'}
        style={{
          position: 'relative',
          width: 32,
          height: 18,
          border: 0,
          borderRadius: 999,
          background: value ? '#34c759' : 'rgba(0,0,0,.15)',
          transition: 'background .15s',
          cursor: 'default',
          padding: 0,
          flexShrink: 0,
        } as CSSProperties}
      >
        <i style={{
          position: 'absolute',
          top: 2,
          left: 2,
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 2px rgba(0,0,0,.25)',
          transition: 'transform .15s',
          transform: value ? 'translateX(14px)' : 'translateX(0)',
          display: 'block',
        } as CSSProperties} />
      </button>
    </div>
  );
}
