import { useEffect } from 'react';
import { localDateKey } from '../lib/plannerLogic';
import { activeEvent } from '../lib/pugWorld/logic';

// The holidays on every screen (while an event is on, see EVENTS).
// Christmas: the purple winter evening from the event page, a moon, softly
// falling snow, a string of Christmas lights under the status bar and snowy
// pine trees above the tab bar; cards marked data-snow get a little snow on
// top. New Year: a night sky with gold fireworks, slowly falling golden
// confetti, gold lights and a city skyline with lit windows; cards get a
// row of gold sparkles. (Styles: .app-shell.festive-* in index.css.) It sits
// under the screens (they're z-index 1) and never catches taps. With
// "reduce motion" on, nothing falls.
const FLAKES = (() => {
  let v = 11;
  const r = () => (v = (v * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: 34 }, () => ({
    x: r() * 100, size: 2 + r() * 3, o: 0.35 + r() * 0.45,
    dur: 11 + r() * 10, delay: -r() * 20, dx: (r() - 0.5) * 40, y: r() * 100,
  }));
})();
const BULBS = { xmas: ['#ff5a6e', '#ffd166', '#2ee6c5', '#8b9dff', '#ff9a3c'], ny: ['#f5c451', '#ffe9a0', '#b9a2ff', '#f5c451', '#ff9ad0'] };
const CONFETTI = ['#f5c451', '#ffe9a0', '#ff9ad0', '#7de8ff', '#ffffff'];
function Burst({ x, y, c, r }) {
  return (
    <g stroke={c} strokeWidth="2.2" strokeLinecap="round" opacity=".3">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => {
        const ca = Math.cos((a * Math.PI) / 180), sa = Math.sin((a * Math.PI) / 180);
        return <path key={a} d={`M${x + ca * r * 0.45} ${y + sa * r * 0.45}L${x + ca * r} ${y + sa * r}`} />;
      })}
    </g>
  );
}
// A row of buildings with warm lit windows (same every time).
const CITY = (() => {
  let v = 5;
  const r = () => (v = (v * 9301 + 49297) % 233280) / 233280;
  const out = [];
  for (let x = 0; x < 390;) {
    const w = 22 + Math.round(r() * 26), h = 30 + Math.round(r() * 58);
    const lit = [];
    for (let wy = 120 - h + 8; wy < 112; wy += 10) for (let wx = x + 5; wx < x + w - 5; wx += 8) if (r() < 0.32) lit.push([wx, wy]);
    out.push({ x, w, h, lit });
    x += w + 2;
  }
  return out;
})();

function Pine({ x, y, s }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity=".9">
      <rect x="-4" y="40" width="8" height="10" fill="#4a3020" />
      <path d="M0 -6 L22 24 L12 24 L28 44 L-28 44 L-12 24 L-22 24 Z" fill="#1c4a34" />
      <path d="M0 -6 L9 6 C5 9 2 6 0 9 C-2 6 -5 9 -9 6 Z M-14 26 C-8 30 -4 26 0 30 C4 26 8 30 14 26 L12 24 L-12 24 Z" fill="#e8f0fa" opacity=".85" />
    </g>
  );
}

export default function FestiveBackdrop({ tabBar }) {
  const theme = activeEvent(localDateKey())?.theme || null;
  useEffect(() => {
    const shell = document.querySelector('.app-shell');
    if (!shell) return undefined;
    shell.classList.toggle('festive', !!theme);
    shell.classList.toggle('festive-xmas', theme === 'xmas');
    shell.classList.toggle('festive-ny', theme === 'ny');
    return () => shell.classList.remove('festive', 'festive-xmas', 'festive-ny');
  }, [theme]);
  if (!theme) return null;
  const xmas = theme === 'xmas';
  const bottom = tabBar ? 'calc(var(--tabbar-h) - 6px)' : 0;
  return (
    <>
      <div aria-hidden="true" className="festive-sky">
        {xmas
          ? <div style={{ position: 'absolute', right: 28, top: 'calc(var(--top-pad) + 74px)', width: 26, height: 26, borderRadius: '50%', background: '#fff4cf', opacity: 0.32, boxShadow: '0 0 26px rgba(255,244,207,.25)' }} />
          : <svg width="100%" height="200" viewBox="0 0 390 200" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute', left: 0, top: 'calc(var(--top-pad) + 40px)' }}><Burst x={334} y={36} c="#f5c451" r={20} /><Burst x={372} y={84} c="#ff9ad0" r={12} /></svg>}
        {FLAKES.map((f, i) => (
          <i key={i} className="festive-flake" style={{ left: f.x + '%', width: f.size, height: f.size, opacity: f.o, animationDuration: f.dur + 's', animationDelay: f.delay + 's', '--dx': f.dx + 'px', '--y': f.y + '%', ...(xmas ? null : { background: CONFETTI[i % CONFETTI.length], borderRadius: i % 3 ? '50%' : 1.5 }) }} />
        ))}
        {xmas ? (
          <svg width="100%" height="120" viewBox="0 0 390 120" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, bottom }}>
            <Pine x={24} y={40} s={0.9} /><Pine x={62} y={54} s={0.7} /><Pine x={330} y={46} s={0.85} /><Pine x={368} y={58} s={0.65} />
            <path d="M0 92 C80 76 160 86 230 90 C300 94 340 80 390 86 L390 120 L0 120Z" fill="#dfe9f6" opacity=".18" />
          </svg>
        ) : (
          <svg width="100%" height="120" viewBox="0 0 390 120" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, bottom }}>
            {CITY.map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={120 - b.h} width={b.w} height={b.h} fill="#17123a" opacity=".92" />
                {b.lit.map(([wx, wy], j) => <rect key={j} x={wx} y={wy} width="3.5" height="4.5" fill="#ffd27a" opacity=".7" />)}
              </g>
            ))}
          </svg>
        )}
      </div>
      <svg aria-hidden="true" className="festive-lights" width="100%" height="28" viewBox="0 0 390 28" preserveAspectRatio="xMidYMin slice">
        <path d="M0 4 Q48 18 97 6 T195 6 T292 6 T390 4" fill="none" stroke="#2c3a2f" strokeWidth="2" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = 15 + i * 30;
          const y = 8 + 6 * Math.abs(Math.sin(((i + 0.5) * Math.PI) / 3.25));
          const c = BULBS[theme][i % 5];
          return (
            <g key={i}>
              <circle cx={x} cy={y + 6} r="8" fill={c} opacity=".16" />
              <rect x={x - 3} y={y - 1} width="6" height="3" fill="#3a4a3f" />
              <ellipse cx={x} cy={y + 6} rx="3.8" ry="5.2" fill={c} />
            </g>
          );
        })}
      </svg>
    </>
  );
}
