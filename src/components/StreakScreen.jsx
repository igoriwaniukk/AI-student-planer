import { useEffect, useState } from 'react';
import { useLang } from '../lib/useLang';
import { localeOf } from '../lib/i18n';
import { localDateKey, pluralForm } from '../lib/plannerLogic';
import { STREAK_CHESTS } from '../lib/pugWorld/logic.js';
import { AppShellPortal } from './ui';
import ChestIcon from './pugWorld/Chest';
import { OPEN_STREAK_EVENT } from '../lib/streakRewards';

// The streak screen (like Duolingo's): opened by tapping 🔥 on Home. The big
// number and flame, a line about today, study days and freezes used this
// month, the month calendar with the streak as one orange band (🧊 = a day
// saved by a freeze) and the streak goal with its chests.

const ORANGE = '#f5a524';

export function StreakScreenHost(props) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(OPEN_STREAK_EVENT, on);
    return () => window.removeEventListener(OPEN_STREAK_EVENT, on);
  }, []);
  return open ? <StreakScreen {...props} onClose={() => setOpen(false)} /> : null;
}

export default function StreakScreen({ studyHistory = {}, streak = 0, doneToday = false, onClose }) {
  const { t, lang } = useLang();
  const today = new Date();
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const keys = Object.keys(studyHistory).filter((k) => studyHistory[k]?.completed || studyHistory[k]?.frozen).sort();
  const first = keys[0] ? keys[0].split('-').map(Number) : null;
  const canBack = first && (month.y > first[0] || (month.y === first[0] && month.m > first[1] - 1));
  const canNext = month.y < today.getFullYear() || (month.y === today.getFullYear() && month.m < today.getMonth());
  const step = (d) => setMonth(({ y, m }) => { const x = new Date(y, m + d, 1); return { y: x.getFullYear(), m: x.getMonth() }; });

  const monthTitle = (() => { const s = new Date(month.y, month.m, 1).toLocaleDateString(localeOf(lang), { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1); })();
  const daysIn = new Date(month.y, month.m + 1, 0).getDate();
  const keyOf = (d) => localDateKey(new Date(month.y, month.m, d));
  let studied = 0, frozen = 0;
  for (let d = 1; d <= daysIn; d++) { const e = studyHistory[keyOf(d)]; if (e?.completed) studied++; else if (e?.frozen) frozen++; }

  const [pre, bold, post] = t(doneToday ? 'streak.msgDone' : streak > 0 ? 'streak.msg' : 'streak.msgStart').split('|');
  const lit = doneToday;
  return (
    <AppShellPortal>
      <div className="sc" style={{ position: 'absolute', inset: 0, zIndex: 112, background: '#08080c', overflowY: 'auto', padding: 'calc(var(--top-pad) + 14px) 18px calc(var(--safe-bottom) + 30px)', animation: 'quickAddIn .26s ease both' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div onClick={onClose} style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', display: 'grid', placeItems: 'center', color: '#c9c9d6', cursor: 'pointer' }}>✕</div>
          <div style={{ fontSize: 18, fontWeight: 900 }}>{t('streak.title')}</div>
          <div style={{ width: 40 }} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
          <div>
            <div style={{ fontSize: 72, fontWeight: 900, lineHeight: 1, letterSpacing: '-.03em', color: lit ? ORANGE : streak ? '#c98a2c' : '#6f6f80', fontVariantNumeric: 'tabular-nums' }}>{streak}</div>
            <div style={{ fontSize: 21, fontWeight: 900, marginTop: 4, color: lit ? ORANGE : streak ? '#c98a2c' : '#8a8a99' }}>{t('streak.days.' + pluralForm(streak))}</div>
          </div>
          <Flame lit={lit} dim={!lit && streak > 0} />
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 20, padding: '14px 16px', borderRadius: 20, border: '2px solid #2a2638', fontSize: 14.5, fontWeight: 700, lineHeight: 1.45, color: '#d9d9e6' }}>
          <span style={{ fontSize: 26, flex: 'none', filter: lit ? 'none' : 'grayscale(1)' }}>🔥</span>
          <div>{pre}<b style={{ color: ORANGE }}>{bold}</b>{post}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 26 }}>
          <div style={{ fontSize: 21, fontWeight: 900 }}>{monthTitle}</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <Arrow on={canBack} onClick={() => step(-1)}>‹</Arrow>
            <Arrow on={canNext} onClick={() => step(1)}>›</Arrow>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <Stat icon={<span style={{ width: 22, height: 22, borderRadius: '50%', background: ORANGE, color: '#2a1a00', display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 900 }}>✓</span>} n={studied} label={t('streak.studyDays')} />
          <Stat icon={<span style={{ fontSize: 20 }}>🧊</span>} n={frozen} label={t('streak.freezesUsed')} />
        </div>
        <Calendar y={month.y} m={month.m} history={studyHistory} lang={lang} todayKey={localDateKey(today)} />

        <div style={{ marginTop: 16 }}><StreakGoal streak={streak} /></div>
      </div>
    </AppShellPortal>
  );
}

function Arrow({ on, onClick, children }) {
  return <div onClick={on ? onClick : undefined} style={{ width: 36, height: 36, borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: 24, fontWeight: 800, color: on ? '#d9d9e6' : '#3a3846', cursor: on ? 'pointer' : 'default' }}>{children}</div>;
}

function Stat({ icon, n, label }) {
  return (
    <div style={{ flex: 1, padding: '11px 14px', borderRadius: 18, border: '2px solid #2a2638' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 20, fontWeight: 900 }}>{icon}{n}</div>
      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#8a8a99', marginTop: 3 }}>{label}</div>
    </div>
  );
}

function Flame({ lit, dim }) {
  const id = lit ? 'fl-on' : dim ? 'fl-dim' : 'fl-off';
  const stops = lit ? ['#ffe08a', '#ffb23f', '#ff6a3d'] : dim ? ['#d9b98a', '#b98a4a', '#8f5a3a'] : ['#6a6878', '#4a4858', '#3a3846'];
  return (
    <svg width="104" height="124" viewBox="0 0 104 124" style={{ flex: 'none', filter: lit ? 'drop-shadow(0 10px 26px rgba(255,140,60,.45))' : 'none' }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={stops[0]} /><stop offset=".55" stopColor={stops[1]} /><stop offset="1" stopColor={stops[2]} />
        </linearGradient>
      </defs>
      <ellipse cx="52" cy="116" rx="30" ry="6" fill="rgba(0,0,0,.35)" />
      <path d="M52 4 C66 28 98 44 98 76 C98 101 77 116 52 116 C27 116 6 101 6 76 C6 54 20 44 28 28 C32 42 39 47 43 47 C41 30 45 15 52 4Z" fill={`url(#${id})`} stroke={lit ? '#ffe7b0' : 'rgba(255,255,255,.12)'} strokeWidth="5" strokeLinejoin="round" />
      <path d="M52 58 C61 70 72 77 72 90 C72 102 63 108 52 108 C41 108 32 102 32 90 C32 79 43 70 52 58Z" fill={lit ? '#fff6dd' : 'rgba(255,255,255,.18)'} />
    </svg>
  );
}

// Monday first; each week row draws one band under each run of studied /
// frozen days, so the streak reads as a single orange strip.
function Calendar({ y, m, history, lang, todayKey }) {
  const daysIn = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells = Array.from({ length: lead }, () => null).concat(Array.from({ length: daysIn }, (_, i) => i + 1));
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const loc = localeOf(lang);
  const names = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 2 + i).toLocaleDateString(loc, { weekday: 'short' }).replace('.', ''));
  const keyOf = (d) => localDateKey(new Date(y, m, d));
  const on = (d) => d && (history[keyOf(d)]?.completed || history[keyOf(d)]?.frozen);
  return (
    <div style={{ marginTop: 12, padding: '12px 8px 8px', borderRadius: 20, border: '2px solid #2a2638' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', textAlign: 'center', marginBottom: 6 }}>
        {names.map((n) => <span key={n} style={{ fontSize: 12, fontWeight: 800, color: '#6f6f80', textTransform: 'capitalize' }}>{n}</span>)}
      </div>
      {rows.map((r, ri) => {
        const runs = [];
        r.forEach((d, i) => { if (on(d)) { const last = runs[runs.length - 1]; if (last && last.end === i - 1) last.end = i; else runs.push({ start: i, end: i }); } });
        return (
          <div key={ri} style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', height: 42, alignItems: 'center', textAlign: 'center' }}>
            {runs.map((x) => (
              <div key={x.start} style={{ position: 'absolute', top: 5, bottom: 5, left: `calc(${x.start} * 100% / 7 + 2px)`, width: `calc(${x.end - x.start + 1} * 100% / 7 - 4px)`, borderRadius: 99, background: 'linear-gradient(90deg,#ffb23f,#ff7a3d)', boxShadow: '0 0 0 3px #4a3410' }} />
            ))}
            {r.map((d, i) => {
              const k = d ? keyOf(d) : null;
              const isOn = on(d);
              const isToday = k === todayKey;
              return (
                <span key={i} style={{ position: 'relative', zIndex: 1, fontSize: 14.5, fontWeight: 800, color: isOn ? '#2a1a00' : isToday ? '#f4f4f7' : '#6f6f80' }}>
                  {isToday && <span style={{ position: 'absolute', left: '50%', top: '50%', width: 30, height: 30, margin: '-15px 0 0 -15px', borderRadius: '50%', background: isOn ? '#fff3d6' : 'transparent', border: isOn ? 'none' : '2px solid #6f6f80', zIndex: -1 }} />}
                  {d || ''}
                  {history[k]?.frozen && !history[k]?.completed && <span style={{ position: 'absolute', top: -9, right: -4, fontSize: 10 }}>🧊</span>}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// The next streak milestone (STREAK_CHESTS: a gold chest each) and the bar
// to it, with the ones on the way marked. Also on the Earn chests page.
export function StreakGoal({ streak = 0 }) {
  const { t } = useLang();
  const goal = STREAK_CHESTS.find((x) => x > streak);
  if (!goal) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 20, background: 'linear-gradient(160deg,rgba(245,165,36,.16),rgba(245,165,36,.04))', border: '2px solid rgba(245,165,36,.35)' }}>
        <ChestIcon type="gold" size={40} open glow={false} />
        <div style={{ fontSize: 15, fontWeight: 900 }}>{t('streak.allDone')}</div>
      </div>
    );
  }
  const marks = STREAK_CHESTS.filter((x) => x < goal);
  return (
    <div style={{ padding: '14px 16px 12px', borderRadius: 20, background: 'linear-gradient(160deg,rgba(245,165,36,.16),rgba(245,165,36,.04))', border: '2px solid rgba(245,165,36,.35)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15.5, fontWeight: 900 }}>{t('streak.goal', { n: goal })}</div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#a3a3b3', marginTop: 3 }}>{t('streak.next.' + pluralForm(goal - streak), { n: goal - streak })}</div>
        </div>
        <div style={{ fontSize: 14.5, fontWeight: 900, color: ORANGE, whiteSpace: 'nowrap' }}>{streak} / {goal}</div>
        <ChestIcon type="gold" size={40} glow={false} />
      </div>
      <div style={{ position: 'relative', height: 12, borderRadius: 99, background: '#2a2430', margin: '14px 0 18px' }}>
        <div style={{ width: Math.min(100, (streak / goal) * 100) + '%', height: '100%', borderRadius: 99, background: 'linear-gradient(90deg,#ffb23f,#ff7a3d)' }} />
        {marks.map((x) => (
          <span key={x} style={{ position: 'absolute', top: 16, left: (x / goal) * 100 + '%', transform: 'translateX(-50%)', fontSize: 10.5, fontWeight: 900, color: streak >= x ? ORANGE : '#8a8a99' }}>{streak >= x ? '✓' : ''}{x}</span>
        ))}
      </div>
    </div>
  );
}
