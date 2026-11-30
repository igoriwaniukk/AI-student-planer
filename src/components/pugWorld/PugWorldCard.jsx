import { useEffect, useState } from 'react';
import { useLang } from '../../lib/useLang';
import { SESSION_COINS, EARN, earnedToday, dogsOn } from '../../lib/pugWorld/logic.js';
import { localDateKey } from '../../lib/plannerLogic';
import { openPugWorld, openMissions } from '../../lib/pugWorld/events';
import { EARN_ICON } from './missionUtil';
import { AppShellPortal } from '../ui';
import Dog2D from './Dog2D';
import ChestIcon from './Chest';
import ChestOpen from './ChestOpen';
import { CoinIcon } from './icons';

// Home, before you have a dog: your dog-to-be, chests waiting and how to
// start; tap to open the Pets page.
export default function PugWorldCard({ pw }) {
  const { t } = useLang();
  const [jump, setJump] = useState(0);
  // Once you have dogs: the "Earn chests today" card (HomeEarn) and the
  // little dogs on the cards (ScreenPets) instead.
  if (!pw?.enabled || pw.started) return null;
  const { state } = pw;
  const chests = state.chests.length;
  return (
    <div onClick={() => { setJump((k) => k + 1); setTimeout(() => openPugWorld(), 350); }} style={{ marginTop: 12, padding: '12px 14px', borderRadius: 20, cursor: 'pointer', background: 'linear-gradient(160deg,rgba(139,109,255,.14),rgba(139,109,255,.03))', border: '1px solid rgba(139,109,255,.35)', display: 'flex', gap: 12, alignItems: 'center' }}>
      <div style={{ width: 76, height: 76, borderRadius: 18, background: '#c9d8f5', display: 'grid', placeItems: 'center', flex: 'none', overflow: 'hidden' }}>
        <div style={{ width: 90, height: 90, flex: 'none' }}><Dog2D dogId={pw.started ? state.favorite : 'pug-fawn'} worn={pw.started ? state.outfits.worn[state.favorite] : undefined} happyKey={jump} /></div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 15, fontWeight: 800 }}>{t('pw.title')}</span>
          {chests > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 800, padding: '1px 8px 1px 3px', borderRadius: 99, background: '#ff5f6d' }}>
              <ChestIcon type="small" size={18} glow={false} />{chests}
            </span>
          )}
          <span style={{ marginLeft: 'auto', color: '#7a7a8c', fontSize: 18 }}>›</span>
        </div>
        <div style={{ fontSize: 12.5, color: '#b9b9c8', marginTop: 4, lineHeight: 1.4 }}>{t('pw.home.start')}</div>
      </div>
    </div>
  );
}

// Home, once you have a dog: "Earn chests today" — the 4 planning rewards
// as tiles (green ✓ once got today); tap to open the Earn chests page.
// Little dogs can stand on it (data-perch).
export function HomeEarn({ pw }) {
  const { t } = useLang();
  if (!pw?.enabled || !pw.started) return null;
  const got = earnedToday(pw.state, localDateKey());
  return (
    <div data-perch="" onClick={() => openMissions()} style={{ marginTop: 18, padding: '13px 13px 14px', borderRadius: 20, cursor: 'pointer', background: '#141219', border: '1.5px solid #24232f' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 900 }}>{t('earn.home')}</div>
        <span style={{ fontSize: 12.5, fontWeight: 750, color: '#a58cff', whiteSpace: 'nowrap' }}>{t('pw.seeAll')} ›</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginTop: 12 }}>
        {EARN.map((e) => {
          const done = got.includes(e.id);
          return (
            <div key={e.id} style={{ borderRadius: 14, padding: '10px 4px 9px', textAlign: 'center', background: done ? 'rgba(53,208,127,.12)' : '#1d1a27' }}>
              <div style={{ fontSize: 22, lineHeight: 1.1 }}>{EARN_ICON[e.id]}</div>
              <div style={{ fontSize: 11, fontWeight: 800, marginTop: 5, lineHeight: 1.2, color: done ? '#35d07f' : '#d9d9e6' }}>{t('earn.short.' + e.id)}{done ? ' ✓' : ''}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The study timer: your dog studies with you (the one that lives on the
// study timer, else the favourite).
export function StudyBuddy({ pw }) {
  const { t } = useLang();
  if (!pw?.enabled || !pw.started) return null;
  const fav = dogsOn(pw.state, 'focus')[0] || pw.state.favorite;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, marginTop: 22, alignSelf: 'stretch', maxWidth: 360 }}>
      <div style={{ width: 96, height: 96, flex: 'none' }}><Dog2D dogId={fav} worn={pw.state.outfits.worn[fav]} book /></div>
      <SpeechBubble>
        {t('pw.focus.bubble')}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 11.5, color: '#a58cff', fontWeight: 700 }}>
          <ChestIcon type="small" size={18} glow={false} />{t('pw.focus.chest')}
        </div>
      </SpeechBubble>
    </div>
  );
}

function SpeechBubble({ children }) {
  return (
    <div style={{ marginBottom: 14, padding: '10px 12px', borderRadius: '16px 16px 16px 4px', background: '#1c1830', border: '1px solid rgba(139,109,255,.4)', fontSize: 13, lineHeight: 1.4, color: '#ececf3' }}>
      {children}
    </div>
  );
}

// After a finished session: the chest it earned opens by itself, right
// here (shake → burst → what's inside), not inside the collection. Before
// the game is started: a small "+1 chest" message at the top instead.
export function SessionReward({ pw, ready }) {
  const { t } = useLang();
  if (!pw?.enabled || !pw.toast || !ready || pw.hold) return null;
  // The chest this session added (remembered in the toast, so it stays put
  // while it opens and leaves the list).
  const chestId = pw.toast.chest;
  if (!pw.started || !chestId) return <PugWorldToast pw={pw} />;
  const banner = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 900, letterSpacing: '.12em', color: '#fff', padding: '6px 12px', borderRadius: 99, background: 'rgba(0,0,0,.16)' }}>
      {t('pw.done.title').toUpperCase()} · <CoinIcon size={13} /> +{SESSION_COINS}
    </div>
  );
  return (
    <AppShellPortal>
      <div style={{ position: 'absolute', inset: 0, zIndex: 120 }}>
        <ChestOpen key={chestId} pw={pw} chestId={chestId} auto banner={banner} track={false} onClose={pw.clearToast} />
      </div>
    </AppShellPortal>
  );
}

// Every other chest you earn (planning, streaks, a finished day, the
// shop…) opens right away too, one after another, with where it
// came from on top. Waits while another chest is being opened.
export function EarnedChest({ pw, ready }) {
  const exists = (id) => pw?.state.chests.some((c) => c.id === id);
  // (and after a coin animation that's playing, so they don't overlap)
  const id = pw?.showingChest || (pw?.enabled && pw.started && ready && !pw.toast && !pw.busy && !pw.fx && !pw.hold ? pw.queue.find(exists) : null);
  if (!id) return null;
  return <EarnedChestOpen key={id} pw={pw} id={id} />;
}
function EarnedChestOpen({ pw, id }) {
  const { t } = useLang();
  const [from] = useState(() => pw.state.chests.find((c) => c.id === id)?.from);
  useEffect(() => {
    pw.setShowingChest(id);
    return () => pw.setShowingChest(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  // Done / ✕: off the queue and off the screen (showingChest keeps it up
  // while it opens, so it has to be cleared here too, or it stays).
  const close = () => { pw.dequeue(id); pw.setShowingChest(null); };
  const banner = FROM_KEY[from] ? (
    <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '.12em', color: '#fff', padding: '6px 12px', borderRadius: 99, background: 'rgba(0,0,0,.16)' }}>{t(FROM_KEY[from]).toUpperCase()}</div>
  ) : null;
  return (
    <AppShellPortal>
      <div style={{ position: 'absolute', inset: 0, zIndex: 120 }}>
        <ChestOpen pw={pw} chestId={id} banner={banner} track={false} onClose={close} />
      </div>
    </AppShellPortal>
  );
}
const FROM_KEY = { exam: 'pw.from.exam', prep: 'pw.from.prep', plan: 'pw.from.plan', missions: 'pw.from.missions', calendar: 'pw.from.calendar', monthly: 'pw.from.monthly', day: 'pw.from.day', streak: 'pw.from.streak', premium: 'pw.from.premium', set: 'pw.from.set', shop: 'pw.from.shop', welcome: 'pw.from.welcome' };

// Small "+1 chest" message at the top, tap to open the game.
export function PugWorldToast({ pw }) {
  const { t } = useLang();
  if (!pw?.enabled || !pw.toast) return null;
  return (
    <AppShellPortal>
      <div
        onClick={() => { pw.clearToast(); openPugWorld(); }}
        style={{ position: 'absolute', left: 16, right: 16, top: 'calc(var(--top-pad) + 8px)', zIndex: 120, padding: '10px 14px', borderRadius: 18, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: '#17132a', border: '1px solid rgba(139,109,255,.55)', boxShadow: '0 16px 40px rgba(0,0,0,.55)', animation: 'fadeUp .3s ease both' }}
      >
        <ChestIcon type="small" size={40} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 750 }}>{t('pw.toast.title')}</div>
          <div style={{ fontSize: 12, color: '#a3a3b3', marginTop: 2 }}>{t('pw.toast.sub')}</div>
        </div>
        <span style={{ fontSize: 13, fontWeight: 750, color: '#c9baff' }}>{t('pw.open')}</span>
      </div>
    </AppShellPortal>
  );
}
