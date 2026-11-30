import { useEffect, useState } from 'react';
import { useLang } from '../lib/useLang';
import { ADDED_EVENT } from '../lib/addedFx';
import { isNativeApp, postToApp } from '../lib/nativeBridge';
import { pluralForm } from '../lib/plannerLogic';
import { AppShellPortal } from './ui';
import { PugLive } from './PugMascot';
import { Chunky } from './pugWorld/bits';

// "Added!" (option C, "Pulgo stamps it"): after something gets added.
// One thing: its card flips in, a green ADDED stamp slams onto it and
// Pulgo says he'll plan time for it. Several (AI Pulgo added them from
// one message): the cards land on a pile one by one, then one big
// "ADDED ×N" stamp. Colours match the + screen: purple task, orange
// exam, teal weekly activity.
const KIND = {
  task: { bg: '#7c5cff', edge: '#5b3ee0', text: '#fff', emoji: '📝' },
  todo: { bg: '#7c5cff', edge: '#5b3ee0', text: '#fff', emoji: '✅' },
  exam: { bg: '#f5a524', edge: '#c27d0e', text: '#2a1a00', emoji: '🎯' },
  week: { bg: '#1fc9aa', edge: '#13957e', text: '#04221d', emoji: '🗓️' },
};
const PURPLE = ['#a58cff', '#7c5cff', '#5b3ee0'];
const KEYFRAMES = `
@keyframes adIn{from{opacity:0}to{opacity:1}}
@keyframes adFlip{0%{opacity:0;transform:perspective(700px) translateY(-40px) rotateX(75deg) rotate(-2deg)}60%{opacity:1;transform:perspective(700px) translateY(6px) rotateX(-8deg) rotate(-2deg)}100%{opacity:1;transform:perspective(700px) rotate(-2deg)}}
@keyframes adDrop{0%{opacity:0;transform:translateY(-120px) rotate(var(--r0))}70%{opacity:1;transform:translateY(6px) rotate(var(--r))}100%{opacity:1;transform:rotate(var(--r))}}
@keyframes adStamp{0%{opacity:0;transform:scale(2.6) rotate(24deg)}60%{opacity:1;transform:scale(.92) rotate(12deg)}100%{opacity:1;transform:scale(1) rotate(14deg)}}
@keyframes adThud{0%,100%{transform:none}30%{transform:translateY(5px) scale(.985)}}
@keyframes adUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
`;
const MAX_PILE = 5;

// Listens for showAdded() and shows one stamp screen at a time.
export function AddedStampHost({ onSeeWeek }) {
  const [queue, setQueue] = useState([]);
  useEffect(() => {
    const on = (e) => setQueue((q) => q.concat({ ...e.detail, at: Date.now() + Math.random() }));
    window.addEventListener(ADDED_EVENT, on);
    return () => window.removeEventListener(ADDED_EVENT, on);
  }, []);
  const cur = queue[0];
  if (!cur) return null;
  const done = () => { setQueue((q) => q.slice(1)); cur.onDone?.(); };
  return <AddedStamp key={cur.at} items={cur.items} onDone={done} onSeeWeek={onSeeWeek ? () => { done(); onSeeWeek(); } : undefined} />;
}

export default function AddedStamp({ items, onDone, onSeeWeek }) {
  const { t } = useLang();
  const many = items.length > 1;
  const shown = items.slice(0, MAX_PILE);
  const stampAt = many ? 250 + shown.length * 380 + 150 : 650;
  const after = stampAt + 350;
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    const id = setTimeout(() => postToApp('haptic', { kind: 'success' }), stampAt + 200);
    return () => clearTimeout(id);
  }, [stampAt]);

  const stamp = (label, size) => (
    <div style={{ position: 'absolute', right: -12, top: -18, zIndex: 2, border: '4px solid #35d07f', color: '#35d07f', background: '#0b1f14', fontWeight: 900, fontSize: size, letterSpacing: '.08em', padding: '5px 12px', borderRadius: 12, whiteSpace: 'nowrap', animation: `adStamp .4s ${stampAt}ms cubic-bezier(.3,1.4,.5,1) both` }}>
      {label}
    </div>
  );
  const say = !many && items[0]?.kind === 'week' ? t('added.sayWeek') : t('added.say');

  return (
    <AppShellPortal>
      <div style={{ position: 'absolute', inset: 0, zIndex: 125, background: '#08080c', display: 'flex', flexDirection: 'column', padding: 'calc(var(--top-pad) + 30px) 24px calc(var(--safe-bottom) + 22px)', overflowY: 'auto', animation: 'adIn .25s ease both' }}>
        <style>{KEYFRAMES}</style>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% ${many ? 32 : 36}%, rgba(124,92,255,.32), transparent 62%)`, pointerEvents: 'none' }} />

        {many ? (
          <>
            <div style={{ position: 'relative', textAlign: 'center', fontSize: 27, fontWeight: 900, letterSpacing: '-.02em', lineHeight: 1.2, animation: 'adUp .4s .05s ease-out both' }}>
              {t('added.many.' + pluralForm(items.length), { n: items.length })}
            </div>
            <Pile items={shown} stamp={stamp(t("added.stamp") + " ×" + items.length, 16)} />
            {items.length > MAX_PILE && <div style={{ position: 'relative', textAlign: 'center', fontSize: 14, fontWeight: 800, color: '#a3a3b3', marginTop: 12 }}>{t('added.more', { n: items.length - MAX_PILE })}</div>}
          </>
        ) : (
          <div style={{ position: 'relative', marginTop: 60, display: 'flex', justifyContent: 'center' }}>
            <div style={{ animation: `adThud .3s ${stampAt + 120}ms ease-out both`, width: '84%' }}>
              <BigCard item={items[0]} stamp={stamp(t('added.stamp'), 18)} />
            </div>
          </div>
        )}

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: many ? 26 : 40, animation: `adUp .45s ${after}ms ease-out both` }}>
          <PugLive size={many ? 76 : 92} style={{ boxShadow: '0 0 0 3px #8b6dff' }} />
          <div style={{ marginTop: 14, fontSize: 16, fontWeight: 800, color: '#c9baff', textAlign: 'center', lineHeight: 1.35 }}>{many ? t('added.sayMany') : say}</div>
        </div>

        <div style={{ flex: 1, minHeight: 24 }} />
        <div style={{ position: 'relative', animation: `adUp .4s ${after + 150}ms ease-out both` }}>
          {many && onSeeWeek ? (
            <>
              <Chunky pal={PURPLE} style={{ height: 54 }} onClick={onSeeWeek}>{t('added.seeWeek')}</Chunky>
              <div onClick={onDone} style={{ textAlign: 'center', fontSize: 14.5, fontWeight: 800, color: '#a3a3b3', padding: '14px 0 2px', cursor: 'pointer' }}>{t('added.continue')}</div>
            </>
          ) : (
            <Chunky pal={PURPLE} style={{ height: 54 }} onClick={onDone}>{t('added.continue')}</Chunky>
          )}
        </div>
      </div>
    </AppShellPortal>
  );
}

function BigCard({ item, stamp }) {
  const k = KIND[item.kind] || KIND.task;
  return (
    <div style={{ position: 'relative', borderRadius: 26, padding: '24px 18px 22px', textAlign: 'center', background: k.bg, color: k.text, boxShadow: `0 6px 0 ${k.edge}`, animation: 'adFlip .55s .1s cubic-bezier(.3,.9,.4,1) both' }}>
      {stamp}
      <div style={{ fontSize: 54, lineHeight: 1.1 }}>{k.emoji}</div>
      <div style={{ fontSize: 23, fontWeight: 900, marginTop: 8, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{item.title}</div>
      {item.sub && <div style={{ fontSize: 13.5, fontWeight: 700, opacity: 0.9, marginTop: 5, lineHeight: 1.35 }}>{item.sub}</div>}
    </div>
  );
}

// The cards land one by one on a pile, each a bit lower and tilted; the
// newest (and the stamp) ends on top.
function Pile({ items, stamp }) {
  const n = items.length;
  const offset = n > 1 ? Math.max(62, Math.min(86, 250 / (n - 1))) : 0;
  const tilt = [-4, 3, -2, 4, -3];
  return (
    <div style={{ position: 'relative', margin: '26px 10px 0', height: 112 + offset * (n - 1) }}>
      {items.map((it, i) => {
        const k = KIND[it.kind] || KIND.task;
        const last = i === n - 1;
        return (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: i * offset, '--r': (last ? 0 : tilt[i % 5]) + 'deg', '--r0': (i % 2 ? 14 : -14) + 'deg', animation: `adDrop .45s ${250 + i * 380}ms cubic-bezier(.3,.9,.4,1) both` }}>
            <div style={{ position: 'relative', borderRadius: 22, padding: '14px 16px 16px', background: k.bg, color: k.text, boxShadow: `0 5px 0 ${k.edge}, 0 -6px 18px rgba(0,0,0,.35)`, minHeight: 82 }}>
              {last && stamp}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 30, lineHeight: 1, flex: 'none' }}>{k.emoji}</span>
                <span style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.2, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</span>
              </div>
              {it.sub && <div style={{ fontSize: 12.5, fontWeight: 700, opacity: 0.9, marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.sub}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
