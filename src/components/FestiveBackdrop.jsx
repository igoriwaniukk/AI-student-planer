import { useEffect } from 'react';
import { localDateKey } from '../lib/plannerLogic';
import { activeEvent } from '../lib/pugWorld/logic';

// Christmas on every screen (while the Winter Festival is on, see EVENTS):
// the purple winter evening from the event page behind every screen, a
// moon, softly falling snow, a string of Christmas lights under the status
// bar and snowy pine trees above the tab bar. Cards marked data-snow get a
// little snow on top (index.css, .app-shell.festive). It sits under the
// screens (they're z-index 1) and never catches taps. With "reduce motion"
// on, the snow stands still.
const FLAKES = (() => {
  let v = 11;
  const r = () => (v = (v * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: 34 }, () => ({
    x: r() * 100, size: 2 + r() * 3, o: 0.35 + r() * 0.45,
    dur: 11 + r() * 10, delay: -r() * 20, dx: (r() - 0.5) * 40, y: r() * 100,
  }));
})();
const BULBS = ['#ff5a6e', '#ffd166', '#2ee6c5', '#8b9dff', '#ff9a3c'];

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
  const on = activeEvent(localDateKey())?.theme === 'xmas';
  useEffect(() => {
    const shell = document.querySelector('.app-shell');
    shell?.classList.toggle('festive', on);
    return () => shell?.classList.remove('festive');
  }, [on]);
  if (!on) return null;
  return (
    <>
      <div aria-hidden="true" className="festive-sky">
        <div style={{ position: 'absolute', right: 28, top: 'calc(var(--top-pad) + 74px)', width: 26, height: 26, borderRadius: '50%', background: '#fff4cf', opacity: 0.32, boxShadow: '0 0 26px rgba(255,244,207,.25)' }} />
        {FLAKES.map((f, i) => (
          <i key={i} className="festive-flake" style={{ left: f.x + '%', width: f.size, height: f.size, opacity: f.o, animationDuration: f.dur + 's', animationDelay: f.delay + 's', '--dx': f.dx + 'px', '--y': f.y + '%' }} />
        ))}
        <svg width="100%" height="120" viewBox="0 0 390 120" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', left: 0, bottom: tabBar ? 'calc(var(--tabbar-h) - 6px)' : 0 }}>
          <Pine x={24} y={40} s={0.9} /><Pine x={62} y={54} s={0.7} /><Pine x={330} y={46} s={0.85} /><Pine x={368} y={58} s={0.65} />
          <path d="M0 92 C80 76 160 86 230 90 C300 94 340 80 390 86 L390 120 L0 120Z" fill="#dfe9f6" opacity=".18" />
        </svg>
      </div>
      <svg aria-hidden="true" className="festive-lights" width="100%" height="28" viewBox="0 0 390 28" preserveAspectRatio="xMidYMin slice">
        <path d="M0 4 Q48 18 97 6 T195 6 T292 6 T390 4" fill="none" stroke="#2c3a2f" strokeWidth="2" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = 15 + i * 30;
          const y = 8 + 6 * Math.abs(Math.sin(((i + 0.5) * Math.PI) / 3.25));
          const c = BULBS[i % 5];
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
