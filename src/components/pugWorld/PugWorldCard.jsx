import { useEffect, useState } from 'react';
import { useLang } from '../../lib/useLang';
import { SESSION_COINS, EARN, earnedToday, dogsOn } from '../../lib/pugWorld/logic.js';
import { localDateKey } from '../../lib/plannerLogic';
import { openPugWorld, openMissions } from '../../lib/pugWorld/events';
import { AppShellPortal } from '../ui';
import Dog2D from './Dog2D';
import ChestIcon from './Chest';
import ChestOpen from './ChestOpen';
import { CoinIcon } from './icons';
import { CALM_PANEL } from './theme';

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

// Home, once you have a dog: "Earn chests today" — a checklist of the 4
// planning rewards (full sentence, the chest it gives on the right, a purple
// ✓ once got today) under a progress bar. Tap a row to do it (`onDo`), the
// title row to open the Earn chests page. Little dogs can stand on it
// (data-perch).
export function HomeEarn({ pw, onDo }) {
  const { t } = useLang();
  if (!pw?.enabled || !pw.started) return null;
  const got = earnedToday(pw.state, localDateKey());
  const n = EARN.filter((e) => got.includes(e.id)).length;
  return (
    <div data-perch="" data-snow="" style={{ marginTop: 18, padding: '15px 14px 8px', borderRadius: 22, background: CALM_PANEL, border: '1.5px solid #24232f' }}>
      <div onClick={() => openMissions()} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
        <div style={{ flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 900 }}>{t('earn.home')}</div>
        <span style={{ fontSize: 11.5, fontWeight: 850, color: '#c9baff', background: '#1d1830', borderRadius: 99, padding: '3px 9px', whiteSpace: 'nowrap' }}>{n} / {EARN.length}</span>
        <span style={{ fontSize: 12.5, fontWeight: 750, color: '#a58cff', whiteSpace: 'nowrap' }}>{t('pw.seeAll')} ›</span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: '#24232f', marginTop: 12, overflow: 'hidden' }}>
        <div style={{ width: (n / EARN.length) * 100 + '%', height: '100%', borderRadius: 99, background: 'linear-gradient(90deg,#a58cff,#6d4dff)', transition: 'width .4s ease' }} />
      </div>
      <div style={{ marginTop: 6 }}>
        {EARN.map((e, i) => {
          const done = got.includes(e.id);
          return (
            <div key={e.id} onClick={done ? undefined : () => (onDo ? onDo(e.id) : openMissions())} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 2px', borderTop: i ? '1px solid #1f1e28' : 'none', cursor: done ? 'default' : 'pointer' }}>
              <span style={{ width: 36, height: 36, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', background: done ? '#2a2147' : '#201f2a' }}>
                <EarnIcon id={e.id} color={done ? '#c9baff' : '#9a98ac'} />
              </span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 750, lineHeight: 1.25, color: done ? '#7a7a8c' : '#e6e6ef' }}>{t('earn.' + e.id)}</span>
              {done ? (
                <span aria-label={t('earn.got')} style={{ width: 24, height: 24, borderRadius: '50%', flex: 'none', display: 'grid', placeItems: 'center', background: '#8b6dff' }}>
                  <svg width="13" height="11" viewBox="0 0 13 11"><path d="M1 5.6L4.6 9.4 12 1.6" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              ) : (
                <span aria-label={t('earn.chest.' + e.chest)} style={{ flex: 'none', width: 34, display: 'grid', placeItems: 'center' }}><ChestIcon type={e.chest} size={30} glow={false} /></span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Calm line icons for the 4 planning rewards (Home's checklist).
const EARN_PATHS = {
  exam: (c) => <><circle cx="12" cy="12" r="8.5" stroke={c} /><circle cx="12" cy="12" r="4.6" stroke={c} /><circle cx="12" cy="12" r="1.2" fill={c} stroke="none" /></>,
  prep: (c) => <><rect x="5" y="4.5" width="14" height="16" rx="2.6" stroke={c} /><path d="M9 4.5V3.6h6v.9M8.5 10h7M8.5 13.5h7M8.5 17h4" stroke={c} strokeLinecap="round" /></>,
  plan: (c) => <><rect x="3.8" y="5" width="16.4" height="15" rx="3" stroke={c} /><path d="M3.8 9.4h16.4M8.4 3v3.4M15.6 3v3.4" stroke={c} strokeLinecap="round" /><path d="M9 14.6l2 2 4-4" stroke={c} strokeLinecap="round" strokeLinejoin="round" /></>,
  session: (c) => <><circle cx="12" cy="13.5" r="7.5" stroke={c} /><path d="M12 9.6v4l2.6 1.6M9.6 2.8h4.8M18.4 6.4l1.4-1.4" stroke={c} strokeLinecap="round" /></>,
};
function EarnIcon({ id, color }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.6">{EARN_PATHS[id](color)}</svg>;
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
const FROM_KEY = { exam: 'pw.from.exam', prep: 'pw.from.prep', plan: 'pw.from.plan', missions: 'pw.from.missions', calendar: 'pw.from.calendar', monthly: 'pw.from.monthly', day: 'pw.from.day', streak: 'pw.from.streak', premium: 'pw.from.premium', set: 'pw.from.set', shop: 'pw.from.shop', welcome: 'pw.from.welcome', event: 'pw.from.event' };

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
