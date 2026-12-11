import { useLayoutEffect, useRef, useState } from 'react';
import { useLang } from '../../lib/useLang';
import { localDateKey, pluralForm } from '../../lib/plannerLogic';
import { DOG_BY_ID, OUTFIT_BY_ID, RARITY_COLOR } from '../../lib/pugWorld/catalog.js';
import { activeEvent, eventDaysLeft, eventProgress, claimEventStep, EVENT_POINTS, toggleOutfit } from '../../lib/pugWorld/logic.js';
import { openPugWorld } from '../../lib/pugWorld/events';
import { AppShellPortal, BackButton } from '../ui';
import DogThumb from './DogThumb';
import Dog2D from './Dog2D';
import ChestIcon from './Chest';
import { CoinIcon, OutfitPic } from './icons';
import { dogName } from './names';
import { CALM_BTN } from './theme';
import { Chunky } from './bits';
import ChestOpen from './ChestOpen';

// Holiday events (EVENTS in logic.js): a path of prizes you walk by
// studying. Christmas: a purple winter evening with a moon and Santa's
// sleigh, snowy pine trees and little houses, a candy-cane path. New Year:
// a night of fireworks, a gold-and-purple ribbon path. The snow and
// fireworks stand still (no busy animation).
const THEME = {
  xmas: {
    title: 'pw.ev.xmas', path: 'pw.ev.xmasPath', how: 'pw.ev.xmasHow',
    bg: 'linear-gradient(180deg,#1b1640 0%,#241a3e 30%,#120f22 65%,#0c0a16 100%)',
    card: 'linear-gradient(160deg,#2a2052,#16122c)', border: '#3a2c63',
    stripeA: '#e0475b', stripeB: '#ffffff', glow: '#ffd27a', accent: '#e0475b', pill: '#d6ecff', pillBg: 'rgba(20,32,46,.85)', pillBorder: '#29435e',
    lantern: '#fff7e6', lanternEdge: '#ffd27a', lock: '#1e1838', lockEdge: '#3a2c63', gift: ['#2fa05a', '#e0475b'],
  },
  ny: {
    title: 'pw.ev.ny', path: 'pw.ev.nyPath', how: 'pw.ev.nyHow',
    bg: 'linear-gradient(180deg,#120e2e 0%,#1c1440 30%,#100c22 65%,#0a0816 100%)',
    card: 'linear-gradient(160deg,#2a1f55,#141030)', border: '#3f3170',
    stripeA: '#f5c451', stripeB: '#6d4dff', glow: '#f5c451', accent: '#c98a12', pill: '#ffd77a', pillBg: 'rgba(31,26,16,.85)', pillBorder: '#4a3a1a',
    lantern: '#fff7e6', lanternEdge: '#f5c451', lock: '#1e1838', lockEdge: '#3f3170', gift: ['#6d4dff', '#f5c451'],
  },
};

// ---------- small drawings ----------
export function Flake({ size = 14, color = '#d6ecff' }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" style={{ flex: 'none' }}><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" /></svg>;
}
export function Spark({ size = 14, color = '#f5c451' }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: 'none' }}><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z" fill={color} /></svg>;
}
const PointIcon = ({ theme, size, dim }) => (theme === 'xmas' ? <Flake size={size} color={dim ? '#7a8aa0' : '#d6ecff'} /> : <Spark size={size} color={dim ? '#7a7a8c' : '#f5c451'} />);

function Pine({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="40" width="8" height="10" fill="#5a3a24" />
      <path d="M0 -6 L22 24 L12 24 L28 44 L-28 44 L-12 24 L-22 24 Z" fill="#1f5c3d" stroke="#2a7a52" strokeWidth="2" strokeLinejoin="round" />
      <path d="M0 -6 L9 6 C5 9 2 6 0 9 C-2 6 -5 9 -9 6 Z M-14 26 C-8 30 -4 26 0 30 C4 26 8 30 14 26 L12 24 L-12 24 Z" fill="#fff" opacity=".92" />
    </g>
  );
}
function House({ x, y, c }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="22" cy="30" r="26" fill="#ffd27a" opacity=".08" />
      <rect x="0" y="16" width="44" height="30" fill={c} stroke="#141019" strokeWidth="2" />
      <path d="M-6 18 L22 -4 L50 18 Z" fill="#3a2a3a" stroke="#141019" strokeWidth="2" />
      <path d="M-6 18 L22 -4 L50 18 L46 20 C38 14 30 16 22 12 C14 16 6 14 -2 20Z" fill="#fff" />
      <rect x="7" y="24" width="10" height="10" fill="#ffd27a" /><rect x="27" y="24" width="10" height="10" fill="#ffd27a" />
      <rect x="18" y="34" width="8" height="12" fill="#5a3a24" />
    </g>
  );
}
function Burst({ x, y, c, r = 14 }) {
  return (
    <g stroke={c} strokeWidth="2.4" strokeLinecap="round" opacity=".75">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => {
        const ca = Math.cos((a * Math.PI) / 180), sa = Math.sin((a * Math.PI) / 180);
        return <path key={a} d={`M${x + ca * r * 0.45} ${y + sa * r * 0.45}L${x + ca * r} ${y + sa * r}`} />;
      })}
    </g>
  );
}
function Gift({ c, rib, size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <rect x="7" y="18" width="34" height="24" rx="3" fill={c} stroke="#3a2a24" strokeWidth="2.4" />
      <rect x="5" y="12" width="38" height="9" rx="2.5" fill={c} stroke="#3a2a24" strokeWidth="2.4" />
      <rect x="21" y="12" width="6" height="30" fill={rib} />
      <path d="M24 12 C18 4 10 6 13 11 C15 13 20 12 24 12 C28 12 33 13 35 11 C38 6 30 4 24 12Z" fill={rib} stroke="#3a2a24" strokeWidth="2" />
    </svg>
  );
}
// Still snow (or stars at New Year): dots placed the same way every time.
function skyDots(n, seed) {
  let v = seed;
  const r = () => (v = (v * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: n }, () => ({ x: r() * 100, y: r() * 100, size: 1.6 + r() * 2.4, o: 0.25 + r() * 0.5 }));
}
function Sky({ n = 46, seed = 7 }) {
  const dots = skyDots(n, seed);
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {dots.map((d, i) => <span key={i} style={{ position: 'absolute', left: d.x + '%', top: d.y + '%', width: d.size, height: d.size, borderRadius: '50%', background: '#fff', opacity: d.o }} />)}
    </div>
  );
}

// What a step gives, as a small picture (for the path) and as words.
function PrizePic({ step, size = 40 }) {
  if (step.coins) return <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 12.5, fontWeight: 900, color: '#3a2a24' }}><CoinIcon size={17} />{step.coins}</span>;
  if (step.outfit) return <OutfitPic id={step.outfit} size={size} />;
  if (step.chest) return <ChestIcon type={step.chest} size={size - 4} glow={false} />;
  return <DogThumb dogId={step.dog} size={size + 16} />;
}
function prizeName(t, step) {
  if (step.coins) return step.coins + ' 🪙';
  if (step.outfit) return t('pw.outfit.' + step.outfit);
  if (step.chest) return t('pw.chest.' + step.chest);
  return dogName(t, step.dog);
}

function useEvent(pw) {
  const date = localDateKey();
  const ev = activeEvent(date);
  if (!ev || !pw?.enabled || !pw.started) return null;
  const prog = eventProgress(pw.state, ev.id);
  const next = ev.steps.findIndex((st, i) => !prog.got.includes(i) && prog.pts < st.at);
  const ready = ev.steps.findIndex((st, i) => !prog.got.includes(i) && prog.pts >= st.at);
  return { ev, date, prog, next, ready, theme: THEME[ev.theme], left: eventDaysLeft(ev, date) };
}
const daysLeftText = (t, n) => (n <= 0 ? t('pw.ev.lastDay') : t('pw.ev.left.' + pluralForm(n), { n }));
const finalDog = (ev) => [...ev.steps].reverse().find((st) => st.dog)?.dog;

// ---------- Home card ----------
// At the top of Home while an event is on: how far you are, the next prize
// (or that one is ready to open). Tap: the event page.
export function FestiveBanner({ pw }) {
  const { t } = useLang();
  const e = useEvent(pw);
  if (!e) return null;
  const { ev, prog, next, ready, theme, left } = e;
  const prev = next > 0 ? ev.steps[next - 1].at : 0;
  const target = next >= 0 ? ev.steps[next].at : prog.pts;
  const pct = next >= 0 ? Math.min(100, ((prog.pts - prev) / Math.max(1, target - prev)) * 100) : 100;
  const sub = ready >= 0 ? t('pw.ev.ready') : next >= 0 ? t('pw.ev.next', { prize: prizeName(t, ev.steps[next]) }) : t('pw.ev.allDone');
  return (
    <div role="button" onClick={() => openPugWorld({ page: 'event' })} style={{ position: 'relative', marginTop: 14, height: 146, borderRadius: 22, overflow: 'hidden', cursor: 'pointer', background: theme.card, border: '1.5px solid ' + theme.border, padding: '14px 16px 0' }}>
      <Sky n={14} seed={ev.theme === 'xmas' ? 5 : 9} />
      {ev.theme === 'xmas'
        ? <svg aria-hidden="true" width="100%" height="22" viewBox="0 0 390 22" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0 }}><path d="M0 12 C70 4 140 8 200 12 C270 18 330 6 390 10 L390 22 L0 22Z" fill="#eef6ff" opacity=".9" /></svg>
        : <svg aria-hidden="true" width="150" height="70" viewBox="0 0 150 70" style={{ position: 'absolute', right: 4, top: 2, opacity: 0.7 }}><Burst x={30} y={26} c="#f5c451" r={14} /><Burst x={92} y={18} c="#ff7bac" r={10} /><Burst x={130} y={40} c="#7de8ff" r={11} /></svg>}
      <div style={{ position: 'relative', fontSize: 17, fontWeight: 900, maxWidth: '62%' }}>{t(theme.title)} {ev.theme === 'xmas' ? '🎄' : '✨'}</div>
      <div style={{ position: 'relative', fontSize: 12, color: '#d0dceb', marginTop: 4, fontWeight: 700, maxWidth: '62%', lineHeight: 1.35 }}>
        {daysLeftText(t, left)} · {ready >= 0 ? <span style={{ color: '#ffd27a' }}>{sub}</span> : sub}
      </div>
      <div style={{ position: 'relative', width: '58%', height: 7, borderRadius: 99, background: 'rgba(255,255,255,.14)', marginTop: 12, overflow: 'hidden' }}>
        <div style={{ width: pct + '%', height: '100%', borderRadius: 99, background: ev.theme === 'xmas' ? 'linear-gradient(90deg,#ff8a9a,#e0475b)' : 'linear-gradient(90deg,#ffe9a0,#f5c451)' }} />
      </div>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 900, marginTop: 6, color: theme.pill }}>
        <PointIcon theme={ev.theme} size={13} /> {prog.pts}{next >= 0 ? ' / ' + target : ''}
      </div>
      <div style={{ position: 'absolute', right: 6, bottom: ev.theme === 'xmas' ? 6 : -4 }}><DogThumb dogId={finalDog(ev)} size={104} /></div>
    </div>
  );
}

// ---------- the event page ----------
const NODE = 72;
const GAP = 122;
const SIDES = [0, 1, 2, 1];
export default function FestivePage({ pw, onBack }) {
  const { t } = useLang();
  const e = useEvent(pw);
  const box = useRef(null);
  const [w, setW] = useState(358);
  const [prize, setPrize] = useState(null);
  const [reveal, setReveal] = useState(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => setW(el.clientWidth || 358);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  if (!e) return null;
  const { ev, prog, next, theme, left } = e;
  const xs = [w * 0.18, w * 0.5, w * 0.82];
  const pts = ev.steps.map((_, i) => [xs[SIDES[i % 4]], 56 + i * GAP]);
  const height = 56 + (ev.steps.length - 1) * GAP + 90;
  const curve = pts.map(([x, y], i) => (i ? `C${pts[i - 1][0]} ${pts[i - 1][1] + GAP / 2} ${x} ${y - GAP / 2} ${x} ${y}` : `M${x} ${y}`)).join(' ');
  const xmas = ev.theme === 'xmas';

  function claim(i) {
    const r = claimEventStep(pw.state, ev.id, i);
    if (!r) return;
    pw.update((s) => claimEventStep(s, ev.id, i)?.state || s);
    if (r.step.dog) setReveal({ key: i, prize: dogPrize(r, i) });
    else if (r.step.outfit) setPrize(r.step);
  }

  return (
    <div className="sc" style={{ height: '100%', overflowY: 'auto', overflowX: 'hidden', overscrollBehaviorX: 'none', touchAction: 'pan-y', padding: '20px 16px calc(var(--tabbar-h) + 28px)', position: 'relative', zIndex: 1, background: theme.bg }}>
      <div style={{ position: 'relative' }}>
        <Sky n={70} seed={xmas ? 3 : 11} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
          <BackButton onClick={onBack} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-.02em' }}>{t(theme.title)}</div>
            <div style={{ fontSize: 12, color: '#a9b4c8', marginTop: 2, fontWeight: 700 }}>{daysLeftText(t, left)}</div>
          </div>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 99, background: theme.pillBg, border: '1.5px solid ' + theme.pillBorder, fontWeight: 900, color: theme.pill, fontSize: 14.5 }}>
            <PointIcon theme={ev.theme} size={15} /> {prog.pts}
          </span>
        </div>

        {/* the card: a little winter village (or fireworks), the big prize */}
        <div style={{ position: 'relative', marginTop: 16, height: 150, borderRadius: 24, overflow: 'hidden', background: theme.card, border: '1.5px solid ' + theme.border }}>
          <svg aria-hidden="true" width="100%" height="150" viewBox="0 0 358 150" preserveAspectRatio="xMaxYMax slice" style={{ position: 'absolute', inset: 0 }}>
            {xmas ? (
              <>
                <circle cx="330" cy="28" r="16" fill="#fff4cf" opacity=".85" />
                <House x={250} y={74} c="#7a3a3a" /><House x={300} y={88} c="#3a4a6a" /><Pine x={338} y={92} s={0.6} />
                <path d="M0 132 C80 118 160 126 230 128 C290 130 330 120 358 124 L358 150 L0 150Z" fill="#eef6ff" />
              </>
            ) : (
              <><Burst x={250} y={30} c="#f5c451" r={16} /><Burst x={310} y={20} c="#ff7bac" r={11} /><Burst x={340} y={58} c="#7de8ff" r={13} /></>
            )}
          </svg>
          <div style={{ position: 'absolute', left: 18, top: 24, right: xmas ? 196 : 130 }}>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{t(theme.path)}</div>
            <div style={{ fontSize: 12.5, color: '#d0dceb', marginTop: 5, lineHeight: 1.45, fontWeight: 650 }}>{t(theme.how, { s: EVENT_POINTS.session, p: EVENT_POINTS.plan })}</div>
          </div>
          <div style={{ position: 'absolute', right: xmas ? 112 : 10, bottom: 8 }}><DogThumb dogId={finalDog(ev)} size={xmas ? 86 : 104} /></div>
        </div>

        {/* the path */}
        <div ref={box} style={{ position: 'relative', height, marginTop: 22 }}>
          <svg aria-hidden="true" width={w} height={height} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
            <defs>
              <pattern id="fest-stripe" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="22" height="22" fill={theme.stripeB} /><rect width="11" height="22" fill={theme.stripeA} />
              </pattern>
            </defs>
            {xmas
              ? pts.slice(1).map(([, y], i) => <Pine key={i} x={i % 4 < 1 || i % 4 > 2 ? w - 24 : 24} y={y - GAP / 2 - 22} s={0.72} />)
              : pts.slice(1).map(([, y], i) => <Burst key={i} x={i % 4 < 1 || i % 4 > 2 ? w - 26 : 26} y={y - GAP / 2} c={['#f5c451', '#ff7bac', '#7de8ff'][i % 3]} r={13} />)}
            <path d={curve} fill="none" stroke="#3a2a24" strokeWidth="22" strokeLinecap="round" />
            <path d={curve} fill="none" stroke="url(#fest-stripe)" strokeWidth="16" strokeLinecap="round" />
          </svg>
          {ev.steps.map((st, i) => {
            const [x, y] = pts[i];
            const got = prog.got.includes(i);
            const open = !got && prog.pts >= st.at;
            const isNext = i === next;
            const isDog = !!st.dog;
            const size = isDog ? NODE + 12 : NODE;
            const labelLeft = x > w * 0.6;
            let face;
            if (got) face = <PrizePic step={st} size={34} />;
            else if (open || isNext) face = <PrizePic step={st} />;
            else if (isDog) face = <span style={{ filter: 'brightness(0) invert(.55)', opacity: 0.8, display: 'grid' }}><DogThumb dogId={st.dog} size={60} /></span>;
            else face = <Gift c={theme.gift[0]} rib={theme.gift[1]} />;
            const lit = got || open || isNext;
            return (
              <div key={i} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size }}>
                <div
                  role={open ? 'button' : undefined}
                  aria-label={open ? t('pw.ev.open') + ': ' + prizeName(t, st) : prizeName(t, st)}
                  onClick={open ? () => claim(i) : undefined}
                  style={{
                    width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', overflow: 'hidden', cursor: open ? 'pointer' : 'default',
                    background: lit ? theme.lantern : theme.lock,
                    border: (open || isNext ? 4 : 3) + 'px ' + (isDog && !lit ? 'dashed ' : 'solid ') + (lit ? theme.lanternEdge : theme.lockEdge),
                    boxShadow: open ? `0 0 0 8px ${theme.glow}44, 0 0 28px ${theme.glow}88` : isNext ? `0 0 0 8px ${theme.glow}33` : got ? `0 0 16px ${theme.glow}44` : 'none',
                  }}
                >
                  {face}
                </div>
                {got && <span style={{ position: 'absolute', top: -2, right: -2, width: 22, height: 22, borderRadius: '50%', background: '#2fa05a', border: '2.5px solid #120f22', display: 'grid', placeItems: 'center' }}><svg width="12" height="10" viewBox="0 0 13 11"><path d="M1 5.6L4.6 9.4 12 1.6" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
                {isNext && <span style={{ position: 'absolute', top: -26, left: '50%', transform: 'translateX(-50%)', fontSize: 11.5, fontWeight: 900, background: theme.accent, borderRadius: 99, padding: '2px 9px', whiteSpace: 'nowrap' }}>{prog.pts} / {st.at}</span>}
                {open ? (
                  <span onClick={() => claim(i)} style={{ position: 'absolute', bottom: -26, left: '50%', transform: 'translateX(-50%)', fontSize: 12, fontWeight: 900, background: theme.accent, color: '#fff', borderRadius: 99, padding: '3px 12px', whiteSpace: 'nowrap', cursor: 'pointer' }}>{t('pw.ev.open')}</span>
                ) : (
                  <span style={{ position: 'absolute', bottom: -21, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 3, fontSize: 11.5, fontWeight: 900, color: got || isNext ? theme.pill : '#8a8aa0', whiteSpace: 'nowrap', textShadow: '0 1px 3px #000' }}>
                    <PointIcon theme={ev.theme} size={11} dim={!got && !isNext} /> {st.at}
                  </span>
                )}
                {isDog && (
                  <span style={{ position: 'absolute', top: size / 2 - 18, [labelLeft ? 'right' : 'left']: size + 12, width: Math.max(80, labelLeft ? x - size / 2 - 12 : w - x - size / 2 - 12), textAlign: labelLeft ? 'right' : 'left', fontSize: 14, fontWeight: 900, lineHeight: 1.2, textShadow: '0 1px 3px #000' }}>
                    {dogName(t, st.dog)}
                    <em style={{ display: 'block', fontStyle: 'normal', fontSize: 11.5, color: RARITY_COLOR[DOG_BY_ID[st.dog].rarity], marginTop: 2 }}>{t('pw.rarity.' + DOG_BY_ID[st.dog].rarity)}</em>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {prize && <PrizeSheet pw={pw} step={prize} onClose={() => setPrize(null)} />}
      {reveal && (
        <AppShellPortal>
          <div style={{ position: 'absolute', inset: 0, zIndex: 120 }}>
            <ChestOpen
              key={reveal.key}
              pw={pw}
              prize={reveal.prize}
              track={false}
              banner={<div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '.12em', color: '#fff', padding: '6px 12px', borderRadius: 99, background: 'rgba(0,0,0,.16)' }}>{t(theme.title).toUpperCase()}</div>}
              onClose={() => setReveal(null)}
            />
          </div>
        </AppShellPortal>
      )}
    </div>
  );
}

// A holiday dog from the path opens like a chest (gold for epic dogs, the
// purple epic chest for a legendary one). The dog is already saved by
// claimEventStep; this only describes it the way ChestOpen shows a result.
function dogPrize(r, i) {
  const rarity = DOG_BY_ID[r.step.dog].rarity;
  const type = rarity === 'legendary' ? 'epic' : 'gold';
  return {
    type,
    res: {
      state: r.state, chest: { id: 'event-' + i, type }, kind: 'dog', dog: r.step.dog, rarity,
      result: r.added.result, level: r.added.level, spareCoins: r.added.coins || 0, coins: 0, outfit: null, freeze: false, set: null,
    },
  };
}

// A dog or an outfit from the path: shown big, with "See your dog" /
// "Put it on" (on your favourite).
function PrizeSheet({ pw, step, onClose }) {
  const { t } = useLang();
  const fav = pw.state.favorite;
  const worn = step.outfit ? { ...(pw.state.outfits.worn[fav] || {}), [OUTFIT_BY_ID[step.outfit].slot]: step.outfit } : undefined;
  return (
    <AppShellPortal>
      <div style={{ position: 'absolute', inset: 0, zIndex: 95 }}>
        <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(4,4,8,.7)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }} />
        <div style={{ position: 'absolute', left: 16, right: 16, top: '50%', transform: 'translateY(-50%)', borderRadius: 28, background: '#16122c', border: '1.5px solid #3a2c63', padding: '18px 18px 20px', textAlign: 'center', animation: 'fadeUp .25s ease both' }}>
          <div style={{ position: 'relative', height: 200 }}>
            <div style={{ position: 'absolute', left: '50%', top: '50%', width: 240, height: 240, transform: 'translate(-50%,-50%)', background: 'radial-gradient(circle,rgba(255,210,122,.35),transparent 65%)' }} />
            <div style={{ position: 'relative', height: '100%' }}>{step.dog ? <Dog2D dogId={step.dog} /> : <Dog2D dogId={fav} worn={worn} />}</div>
          </div>
          <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '.1em', color: '#ffd27a', marginTop: 4 }}>{(step.dog ? t('pw.ev.holiday') + ' · ' + t('pw.rarity.' + DOG_BY_ID[step.dog].rarity) : t('pw.ev.newOutfit')).toUpperCase()}</div>
          <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{step.dog ? t('pw.ev.yours', { name: dogName(t, step.dog) }) : t('pw.outfit.' + step.outfit)}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <div role="button" onClick={onClose} style={{ flex: 1, height: 50, borderRadius: 16, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', fontWeight: 800, cursor: 'pointer' }}>{t('pw.ev.great')}</div>
            <div style={{ flex: 1.3 }}>
              <Chunky pal={CALM_BTN} onClick={() => {
                if (step.dog) { onClose(); openPugWorld({ dog: step.dog }); return; }
                const slot = OUTFIT_BY_ID[step.outfit].slot;
                if (fav) pw.update((s) => ((s.outfits.worn[fav] || {})[slot] === step.outfit ? s : toggleOutfit(s, fav, step.outfit)));
                onClose();
              }}>{step.dog ? t('pw.ev.seeDog') : t('pw.ev.wear')}</Chunky>
            </div>
          </div>
        </div>
      </div>
    </AppShellPortal>
  );
}
