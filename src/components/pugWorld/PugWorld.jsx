import { useState } from 'react';
import { AppShellPortal, BackButton } from '../ui';
import { useLang } from '../../lib/useLang';
import { localDateKey, pluralForm } from '../../lib/plannerLogic';
import { DOGS, DOG_BY_ID, BREED_IDS, STARTERS, OUTFIT_BY_ID, OUTFIT_SETS, RARITIES, RARITY_COLOR } from '../../lib/pugWorld/catalog.js';
import {
  CHEST_PRICE, collectionScore, dogPower,
  shopOffers, buyOutfit, buyChest, breedDogs, chooseStarter, buySet, setPrice, wearSet, fullSetOn,
} from '../../lib/pugWorld/logic.js';
import Dog2D from './Dog2D';
import Wardrobe from './Wardrobe';
import { CoinIcon, OutfitPic } from './icons';
import DogThumb from './DogThumb';
import ChestIcon from './Chest';
import ChestOpen, { ChancesSheet } from './ChestOpen';
import { ThickBar } from './missionBits';
import ShopReveal from './ShopReveal';
import { hoursToMidnight } from './missionUtil';
import DogShowcase, { Places } from './DogShowcase';
import { dogName } from './names';
import { Card, Stars, Button, CoinPill, Stage, Chunky, GlowStage, DogTitle, Pills, LineTabs } from './bits';
import { CALM_BTN, CALM_PANEL, CALM_TILE } from './theme';

// The dog collection game. Studying earns chests, chests hold dogs (and
// coins, outfits, streak freezes).
const TABS = ['yard', 'album', 'shop', 'friends'];
const CHEST_ORDER = ['epic', 'gold', 'silver', 'small'];

// The My dogs page (opened by tapping a dog anywhere, or from the Missions
// page): Yard · Album · Shop · Friends as chips on top. `intent` = what was
// asked for (a tab, a chest to open right away, or a dog to show up close);
// `onStudy` goes back to studying, `onBack` to where you came from.
export default function PugWorld({ pw, intent, onStudy, onBack }) {
  const { t } = useLang();
  const { state, update } = pw;
  const first = intent?.tab === 'dogs' ? 'yard' : intent?.tab;
  const [tab, setTab] = useState(TABS.includes(first) ? first : 'yard');
  const [opening, setOpening] = useState(() => (intent?.chest && pw.state.chests.some((c) => c.id === intent.chest) ? intent.chest : null));
  const [showDog, setShowDog] = useState(() => (intent?.dog && pw.state.dogs[intent.dog] ? intent.dog : null));
  const [chances, setChances] = useState(false);
  const overlay = opening || showDog || chances;


  return (
    <div className="sc" style={{ height: '100%', overflowY: 'auto', padding: '20px 16px calc(var(--tabbar-h) + 28px)', position: 'relative', zIndex: 1 }}>
      {!pw.started ? (
        <>
          <BackButton onClick={onBack} />
          <Starter onPick={(id) => update((s) => chooseStarter(s, id))} />
        </>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BackButton onClick={onBack} />
            <div style={{ flex: 1, fontSize: 24, fontWeight: 800, letterSpacing: '-.02em' }}>{t('pw.title')}</div>
            <CoinPill n={state.coins} />
          </div>
          <TabBarPill tab={tab} onTab={setTab} />
          {tab === 'yard' && <MyDogs pw={pw} onOpenChest={setOpening} onChances={() => setChances(true)} onStudy={onStudy} onShop={() => setTab('shop')} onAlbum={() => setTab('album')} />}
          {tab === 'album' && <Album state={state} onShowDog={setShowDog} onChances={() => setChances(true)} />}
          {tab === 'shop' && <Shop pw={pw} />}
          {tab === 'friends' && <Friends state={state} />}
        </>
      )}
      {overlay && (
        <AppShellPortal>
          <div style={{ position: 'absolute', inset: 0, zIndex: 90 }}>
            {opening && <ChestOpen key={opening} pw={pw} chestId={opening} onNext={setOpening} onClose={() => setOpening(null)} />}
            {showDog && <DogShowcase pw={pw} dogId={showDog} onClose={() => setShowDog(null)} onShop={() => { setShowDog(null); setTab('shop'); }} />}
            {chances && <ChancesSheet onClose={() => setChances(false)} />}
          </div>
        </AppShellPortal>
      )}
    </div>
  );
}

// The page's parts as one bar: the open one is a white pill with its icon
// (in its colour) and name; the others are just icons, so it always fits.
const TAB_ICON = {
  yard: (c) => <><path d="M5 5c-1.6 0-2.6 2-2.4 4.2.2 1.7 1.2 2.6 2.1 2.4L6 9.5C6.4 7.6 6 5 5 5zm14 0c1.6 0 2.6 2 2.4 4.2-.2 1.7-1.2 2.6-2.1 2.4L18 9.5C17.6 7.6 18 5 19 5z" fill={c} opacity=".75" /><path d="M12 5.5c-3.6 0-6 2.6-6 6.4 0 3.9 2.6 6.6 6 6.6s6-2.7 6-6.6c0-3.8-2.4-6.4-6-6.4z" fill={c} /><circle cx="9.6" cy="11" r="1.1" fill="#1b1530" /><circle cx="14.4" cy="11" r="1.1" fill="#1b1530" /><ellipse cx="12" cy="14.2" rx="1.6" ry="1.1" fill="#1b1530" /></>,
  album: (c) => <><rect x="4" y="3" width="16" height="18" rx="3" fill={c} /><rect x="7" y="6" width="4.5" height="5" rx="1.2" fill="#1b1530" opacity=".55" /><rect x="12.5" y="6" width="4.5" height="5" rx="1.2" fill="#1b1530" opacity=".55" /><rect x="7" y="12.5" width="4.5" height="5" rx="1.2" fill="#1b1530" opacity=".55" /><rect x="12.5" y="12.5" width="4.5" height="5" rx="1.2" fill="#fff" opacity=".7" /></>,
  shop: (c) => <><path d="M3.5 9.5h17l-1.4 9.2a2 2 0 0 1-2 1.8H6.9a2 2 0 0 1-2-1.8z" fill={c} /><path d="M8 9.5V8a4 4 0 0 1 8 0v1.5" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" /><circle cx="12" cy="14.5" r="2.2" fill="#1b1530" opacity=".5" /></>,
  friends: (c) => <><circle cx="8.5" cy="8.5" r="3.3" fill={c} /><circle cx="16" cy="9.5" r="2.8" fill={c} opacity=".75" /><path d="M2.5 19c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4z" fill={c} /><path d="M13.6 14.3c.7-.4 1.5-.6 2.4-.6 2.6 0 4.6 1.8 5.1 4.9h-5.6c-.3-1.7-1-3.1-1.9-4.3z" fill={c} opacity=".75" /></>,
};
const TAB_COLOR = { yard: '#58cc02', album: '#ce82ff', shop: '#ff9600', friends: '#1cb0f6' };
function TabBarPill({ tab, onTab }) {
  const { t } = useLang();
  return (
    <div style={{ display: 'flex', gap: 6, marginTop: 14, padding: 5, borderRadius: 18, background: '#141219', border: '1.5px solid #24232f' }}>
      {TABS.map((id) => {
        const on = id === tab;
        return (
          <div key={id} onClick={() => onTab(id)} aria-label={t(id === 'yard' ? 'pw.tab.dog' : 'pw.tab.' + id)} role="button" style={{ flex: on ? 1 : 'none', width: on ? 'auto' : 50, minWidth: 0, height: 42, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, cursor: 'pointer', background: on ? '#fff' : 'transparent', boxShadow: on ? '0 3px 0 rgba(0,0,0,.25)' : 'none', fontSize: 14, fontWeight: 900, color: '#2a2440' }}>
            <svg width="21" height="21" viewBox="0 0 24 24" style={{ flex: 'none' }}>{TAB_ICON[id](on ? TAB_COLOR[id] : '#7a7a8c')}</svg>
            {on && <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t(id === 'yard' ? 'pw.tab.dog' : 'pw.tab.' + id)}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ---------- first visit: pick a starter ----------
function Starter({ onPick }) {
  const { t } = useLang();
  const [pick, setPick] = useState(STARTERS[0]);
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
        <div style={{ textAlign: 'center', marginTop: 4 }}>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-.02em' }}>{t('pw.start.title')}</div>
          <div style={{ fontSize: 13.5, color: '#a3a3b3', marginTop: 6, lineHeight: 1.45 }}>{t('pw.start.sub')}</div>
        </div>
        <Stage height={270}><Dog2D dogId={pick} /></Stage>
        <div style={{ textAlign: 'center', fontSize: 18, fontWeight: 750 }}>{dogName(t, pick)}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginTop: 16 }}>
          {STARTERS.map((id) => (
            <div key={id} onClick={() => setPick(id)} style={{ borderRadius: 18, padding: '8px 4px 10px', cursor: 'pointer', background: pick === id ? 'rgba(139,109,255,.14)' : 'rgba(255,255,255,.035)', border: pick === id ? '2px solid #8b6dff' : '1px solid rgba(255,255,255,.08)', margin: pick === id ? 0 : 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <DogThumb dogId={id} size={84} />
              <div style={{ fontSize: 12, fontWeight: 700, textAlign: 'center', marginTop: 2 }}>{t('pw.breed.' + DOG_BY_ID[id].breed)}</div>
            </div>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 20 }} />
        <Button onClick={() => onPick(pick)} style={{ height: 52, fontSize: 16 }}>{t('pw.start.button', { name: dogName(t, pick) })}</Button>
        <div style={{ fontSize: 11.5, color: '#77778a', textAlign: 'center', marginTop: 10 }}>{t('pw.start.note')}</div>
      </div>
    </>
  );
}

// ---------- My dog: your favourite, big and alive, its outfits and chests ----------
// The dog on a calm dark stage with a soft glow (tap it to jump, ✦ for a
// trick), its name, stars, power and rarity; all your dogs in a row (tap
// one to make it your favourite); then one dark panel with three tabs:
// Outfits · Chests · Lives in.
function MyDogs({ pw, onOpenChest, onChances, onStudy, onShop, onAlbum }) {
  const { t } = useLang();
  const { state, update } = pw;
  const fav = state.favorite && state.dogs[state.favorite] ? state.favorite : Object.keys(state.dogs)[0];
  const level = state.dogs[fav]?.level || 1;
  const [trick, setTrick] = useState(0);
  const [jump, setJump] = useState(0);
  const [part, setPart] = useState('outfits');
  const n = state.chests.length;
  return (
    <>
      <GlowStage height={232} style={{ marginTop: 10 }} onTap={() => setJump((k) => k + 1)} onTrick={() => setTrick((k) => k + 1)}>
        <Dog2D dogId={fav} worn={state.outfits.worn[fav]} trickKey={trick} happyKey={jump} />
      </GlowStage>
      <DogTitle name={dogName(t, fav)} level={level} power={dogPower(fav, level)} rarity={DOG_BY_ID[fav].rarity} />
      <div style={{ margin: '50px -16px calc(-1 * (var(--tabbar-h) + 28px))', padding: '0 16px calc(var(--tabbar-h) + 40px)', minHeight: '62vh', background: CALM_PANEL, borderTop: '1px solid #262533', borderRadius: '26px 26px 0 0' }}>
        <DogRow state={state} current={fav} onPick={(id) => update((s) => ({ ...s, favorite: id }))} onAlbum={onAlbum} />
        <div style={{ marginTop: 14 }}>
          <LineTabs items={[['outfits', t('pw.outfits')], ['chests', t('pw.chests') + (n ? ' · ' + n : '')], ['lives', t('pw.tab.lives')]]} value={part} onChange={setPart} />
        </div>
        <div style={{ marginTop: 14 }}>
          {part === 'outfits' && <Wardrobe state={state} dogId={fav} update={update} onShop={onShop} />}
          {part === 'chests' && <Chests state={state} onOpenChest={onOpenChest} onChances={onChances} onStudy={onStudy} />}
          {part === 'lives' && <Places state={state} dogId={fav} update={update} title={false} />}
        </div>
      </div>
    </>
  );
}

// All your dogs in a row of square tiles on the panel's top edge (swipe
// when there are many): tap one to make it your favourite; the last tile
// opens the Album.
function DogRow({ state, current, onPick, onAlbum }) {
  const { t } = useLang();
  const mine = DOGS.filter((d) => state.dogs[d.id]).map((d) => d.id);
  const box = { flex: 'none', width: 60, height: 60, borderRadius: 17, display: 'grid', placeItems: 'center', overflow: 'hidden', cursor: 'pointer', boxSizing: 'border-box' };
  return (
    <div style={{ display: 'flex', gap: 9, overflowX: 'auto', margin: '-31px -16px 0', padding: '0 16px 2px', position: 'relative' }}>
      {mine.map((id) => (
        <div key={id} onClick={() => onPick(id)} aria-label={dogName(t, id)} role="button" style={{ ...box, background: id === current ? '#241e38' : '#1a1824', border: `3px solid ${id === current ? '#8b6dff' : '#0b0a10'}` }}>
          <DogThumb dogId={id} worn={state.outfits.worn[id]} size={52} />
        </div>
      ))}
      <div onClick={onAlbum} aria-label={t('pw.tab.album')} role="button" style={{ ...box, background: '#1a1824', border: '3px solid #0b0a10', color: '#a58cff', fontSize: 26, fontWeight: 900 }}>›</div>
    </div>
  );
}

// Chests: one tile per kind you have (×n when more), tap to open. None at
// all: how to win one.
function Chests({ state, onOpenChest, onChances, onStudy }) {
  const { t } = useLang();
  const count = (type) => state.chests.filter((c) => c.type === type).length;
  const openType = (ty) => { const c = state.chests.find((x) => x.type === ty); if (c) onOpenChest(c.id); };
  const kinds = CHEST_ORDER.slice().reverse().filter((ty) => count(ty) > 0);
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}>
        <span onClick={onChances} style={{ fontSize: 12.5, fontWeight: 750, color: '#a58cff', cursor: 'pointer' }}>{t('pw.chances')}</span>
      </div>
      {kinds.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {kinds.map((ty) => {
            const k = count(ty);
            return (
              <div key={ty} onClick={() => openType(ty)} style={{ cursor: 'pointer' }}>
                <div style={{ position: 'relative', height: 104, display: 'grid', placeItems: 'center', ...CALM_TILE }}>
                  <ChestIcon type={ty} size={70} glow={false} />
                  {k > 1 && <span style={{ position: 'absolute', top: 6, right: 7, fontSize: 11.5, fontWeight: 900, padding: '1px 7px', borderRadius: 99, background: '#26252f', color: '#fff' }}>×{k}</span>}
                </div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#d9d9e6', marginTop: 7, textAlign: 'center', lineHeight: 1.2 }}>{t('pw.chest.' + ty)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div style={{ fontSize: 13, color: '#b9b9c8', textAlign: 'center', margin: '4px 10px 14px', lineHeight: 1.45 }}>{t('pw.noChests')}</div>
          <Chunky pal={CALM_BTN} onClick={onStudy}>{t('pw.startSession')}</Chunky>
        </>
      )}
    </>
  );
}

// ---------- Album: every dog, "?" for the missing ones, breed sets ----------
// Your pack on top (a group photo on a soft glow, how many you have, how
// many are still hiding, your score); breeds as pills; every dog as a
// calm dark tile with its name under it.
function PackPhoto({ state, owned }) {
  const { t } = useLang();
  const fav = state.favorite && state.dogs[state.favorite] ? state.favorite : Object.keys(state.dogs)[0];
  const rest = Object.keys(state.dogs).filter((id) => id !== fav && DOG_BY_ID[id])
    .sort((a, b) => RARITIES.indexOf(DOG_BY_ID[b].rarity) - RARITIES.indexOf(DOG_BY_ID[a].rarity)).slice(0, 8);
  // favourite in the middle, the others alternating right and left of it
  const left = rest.filter((_, i) => i % 2 === 1).reverse();
  const right = rest.filter((_, i) => i % 2 === 0);
  const row = [...left, fav, ...right].filter(Boolean);
  const hiding = DOGS.length - owned;
  const plural = (base, n) => t(base + '.' + pluralForm(n), { n });
  return (
    <div style={{ position: 'relative', marginTop: 14, borderRadius: 24, overflow: 'hidden', background: '#141219', border: '1.5px solid #24232f' }}>
      <div style={{ position: 'absolute', left: '50%', top: 40, width: 320, height: 220, marginLeft: -160, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(110,80,220,.38) 0, rgba(80,58,170,.14) 45%, transparent 70%)' }} />
      <div style={{ position: 'relative', padding: '14px 16px 0' }}>
        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '.1em', color: '#8a8a99' }}>{t('pw.pack.label').toUpperCase()}</div>
        <div style={{ fontSize: 20, fontWeight: 900, lineHeight: 1.25, marginTop: 2 }}>{plural('pw.pack.title', owned)}</div>
      </div>
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', height: 112, marginTop: 4 }}>
        {row.map((id, i) => {
          const isFav = id === fav;
          const size = isFav ? 100 : 66 + (i % 2) * 4;
          return (
            <div key={id} style={{ marginLeft: i ? -22 : 0, zIndex: isFav ? 20 : 10 - Math.abs(i - left.length), flex: 'none' }}>
              <DogThumb dogId={id} worn={state.outfits.worn[id]} size={size} />
            </div>
          );
        })}
      </div>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px 14px', borderTop: '1px solid #24232f' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <ThickBar pct={(owned / DOGS.length) * 100} height={10} />
          <div style={{ fontSize: 12, fontWeight: 800, marginTop: 6, color: '#a3a3b3', lineHeight: 1.3 }}>{hiding > 0 ? plural('pw.pack.hiding', hiding) : t('pw.pack.all')}</div>
        </div>
        <div style={{ flex: 'none', textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 900, color: '#ffd84d' }}>⭐ {collectionScore(state)}</div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#8a8a99' }}>{t('pw.score')}</div>
        </div>
      </div>
    </div>
  );
}
function Album({ state, onShowDog, onChances }) {
  const { t } = useLang();
  const [breed, setBreed] = useState('all');
  const list = DOGS.filter((d) => breed === 'all' || d.breed === breed);
  const owned = Object.keys(state.dogs).length;
  const name = (txt, dim) => <div style={{ fontSize: 11.5, fontWeight: 800, color: dim ? '#5f5f72' : '#d9d9e6', marginTop: 7, textAlign: 'center', lineHeight: 1.2 }}>{txt}</div>;
  return (
    <>
      <PackPhoto state={state} owned={owned} />
      <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '12px 2px 8px' }}>
        <span onClick={onChances} style={{ fontSize: 12.5, fontWeight: 750, color: '#a58cff', cursor: 'pointer' }}>{t('pw.chances')}</span>
      </div>
      <Pills items={[['all', t('pw.all')], ...BREED_IDS.map((b) => [b, t('pw.breed.' + b)])]} value={breed} onChange={setBreed} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginTop: 14 }}>
        {list.map((d) => {
          const have = state.dogs[d.id];
          return have ? (
            <div key={d.id} onClick={() => onShowDog(d.id)} style={{ cursor: 'pointer' }}>
              <div style={{ position: 'relative', height: 104, display: 'grid', placeItems: 'center', overflow: 'hidden', ...CALM_TILE }}>
                <DogThumb dogId={d.id} worn={state.outfits.worn[d.id]} size={90} />
                {state.favorite === d.id && <span style={{ position: 'absolute', top: 5, right: 8, fontSize: 13, color: '#ffd84d' }}>★</span>}
              </div>
              {name(dogName(t, d.id))}
              <div style={{ textAlign: 'center', marginTop: 1 }}><Stars level={have.level} size={10} dim="#3a3a4a" /></div>
            </div>
          ) : (
            <div key={d.id}>
              <div style={{ position: 'relative', height: 104, display: 'grid', placeItems: 'center', overflow: 'hidden', ...CALM_TILE, background: '#121118' }}>
                <div style={{ opacity: 0.85 }}><DogThumb dogId={d.id} silhouette size={84} /></div>
                <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 24, fontWeight: 900, color: '#6f6f80' }}>?</span>
                <span style={{ position: 'absolute', left: 9, bottom: 8, width: 7, height: 7, borderRadius: '50%', background: RARITY_COLOR[d.rarity] }} />
              </div>
              {name('???', true)}
            </div>
          );
        })}
      </div>
      <Card title={t('pw.sets')} style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12.5, color: '#a3a3b3', marginTop: -6, marginBottom: 6 }}>{t('pw.setsSub')}</div>
        {BREED_IDS.map((b, i) => {
          const all = breedDogs(b);
          const have = all.filter((d) => state.dogs[d.id]).length;
          const done = state.sets.includes(b);
          return (
            <div key={b} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: i ? '1px solid rgba(255,255,255,.06)' : 'none' }}>
              <DogThumb dogId={all[0].id} silhouette={!have} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800 }}>{t('pw.breed.' + b)} <span style={{ color: '#8a8a99', fontWeight: 700 }}>{have}/{all.length}</span></div>
                <div style={{ marginTop: 6 }}><ThickBar pct={(have / all.length) * 100} done={done} height={8} /></div>
              </div>
              {done ? <span style={{ fontSize: 13, fontWeight: 900, color: '#35d07f' }}>✓</span> : <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, fontWeight: 800, color: '#ffd84d' }}><ChestIcon type="gold" size={24} glow={false} />+200</span>}
            </div>
          );
        })}
      </Card>
    </>
  );
}

// ---------- Shop: today's outfits and chests, for coins only ----------
function Shop({ pw }) {
  const { t } = useLang();
  const { state, update } = pw;
  const today = localDateKey();
  const offers = shopOffers(state, today);
  const fav = state.favorite && state.dogs[state.favorite] ? state.favorite : Object.keys(state.dogs)[0];
  const [msg, setMsg] = useState(null);
  const [reveal, setReveal] = useState(null); // what was just bought (ShopReveal); chests open by themselves
  const buy = (fn, text, item) => {
    const next = fn(state);
    if (!next) { setMsg(t('pw.shop.notEnough')); return; }
    update(() => next);
    setMsg(item ? null : text);
    if (item) setReveal(item);
  };
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginTop: 8 }}>
        <div style={{ fontSize: 17, fontWeight: 900 }}>{t('pw.shop.title')}</div>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#8a8a99', whiteSpace: 'nowrap' }}>⏱ {t('pw.resetsIn', { n: hoursToMidnight() })}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginTop: 12 }}>
        {offers.map((o) => {
          const own = state.outfits.owned.includes(o.id);
          const full = OUTFIT_BY_ID[o.id].price;
          const slot = OUTFIT_BY_ID[o.id].slot;
          return (
            <div key={o.id} style={{ position: 'relative', padding: '12px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', ...CALM_TILE }}>
              {o.deal && <span style={{ position: 'absolute', top: 8, right: 8, fontSize: 11, fontWeight: 900, padding: '2px 7px', borderRadius: 8, background: 'rgba(255,75,75,.14)', border: '1px solid rgba(255,75,75,.45)', color: '#ff8a8a' }}>−50%</span>}
              <div style={{ width: 92, height: 92, display: 'grid', placeItems: 'center' }}><DogThumb dogId={fav} worn={{ ...(state.outfits.worn[fav] || {}), [slot]: o.id }} size={92} /></div>
              <div style={{ fontSize: 13.5, fontWeight: 900, marginTop: 4, textAlign: 'center' }}>{t('pw.outfit.' + o.id)}</div>
              <div style={{ fontSize: 11, color: '#8a8a99', marginTop: 1 }}>{t('pw.slot.' + slot)}</div>
              <div style={{ alignSelf: 'stretch', marginTop: 10 }}>
                {own
                  ? <div style={{ height: 40, borderRadius: 14, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 900, color: '#35d07f', background: 'rgba(53,208,127,.08)' }}>✓ {t('pw.owned')}</div>
                  : <Chunky pal={CALM_BTN} disabled={state.coins < o.price} style={{ height: 40, fontSize: 14, padding: 0, gap: 5 }} onClick={() => buy((s) => buyOutfit(s, today, o.id), t('pw.shop.got', { name: t('pw.outfit.' + o.id) }), { kind: 'outfit', id: o.id })}>{o.deal && <s style={{ opacity: 0.7 }}>{full}</s>}<CoinIcon size={15} />{o.price}</Chunky>}
              </div>
            </div>
          );
        })}
      </div>
      <OutfitSets state={state} today={today} buy={buy} update={update} />
      <div style={{ fontSize: 17, fontWeight: 900, marginTop: 22 }}>{t('pw.chests')}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 10 }}>
        {['small', 'silver'].map((type) => (
          <div key={type} style={{ padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', ...CALM_TILE }}>
            <ChestIcon type={type} size={80} glow={false} />
            <div style={{ fontSize: 13.5, fontWeight: 900, marginTop: 4 }}>{t('pw.chest.' + type)}</div>
            <div style={{ alignSelf: 'stretch', marginTop: 10 }}>
              <Chunky pal={CALM_BTN} disabled={state.coins < CHEST_PRICE[type]} style={{ height: 40, fontSize: 14, padding: 0, gap: 5 }} onClick={() => buy((s) => buyChest(s, type), t('pw.shop.gotChest'))}><CoinIcon size={15} />{CHEST_PRICE[type]}</Chunky>
            </div>
          </div>
        ))}
      </div>
      {msg && <div style={{ marginTop: 12, fontSize: 13, fontWeight: 700, color: '#c9baff', textAlign: 'center' }}>{msg}</div>}
      <div style={{ fontSize: 11.5, color: '#77778a', textAlign: 'center', marginTop: 16, lineHeight: 1.45 }}>{t('pw.shop.note')}</div>
      {reveal && <ShopReveal key={reveal.kind + reveal.id} pw={pw} item={reveal} onClose={() => setReveal(null)} />}
    </>
  );
}

// Full outfit sets, each on a calm dark card: the favourite dog wearing it,
// its parts (buy one by one) and the whole set for 25% less; once owned,
// put it all on at once.
function OutfitSets({ state, today, buy, update }) {
  const { t } = useLang();
  const fav = state.favorite && state.dogs[state.favorite] ? state.favorite : Object.keys(state.dogs)[0];
  const wearingSet = fullSetOn(state, fav);
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 24 }}>
        <span style={{ fontSize: 17, fontWeight: 900 }}>{t('pw.outfitSets')}</span>
        <span style={{ fontSize: 11, fontWeight: 900, padding: '2px 7px', borderRadius: 7, background: '#1d1830', border: '1px solid #8b6dff', color: '#c9baff' }}>−25%</span>
      </div>
      <div style={{ fontSize: 12.5, color: '#a3a3b3', marginTop: 4, lineHeight: 1.45 }}>{t('pw.outfitSetsSub')}</div>
      {OUTFIT_SETS.map((set) => {
        const owned = set.parts.filter((p) => state.outfits.owned.includes(p));
        const all = owned.length === set.parts.length;
        const price = setPrice(state, set.id);
        const full = set.parts.filter((p) => !owned.includes(p)).reduce((a, p) => a + OUTFIT_BY_ID[p].price, 0);
        const worn = Object.fromEntries(set.parts.map((p) => [OUTFIT_BY_ID[p].slot, p]));
        return (
          <div key={set.id} style={{ marginTop: 12, padding: 12, display: 'flex', gap: 12, alignItems: 'center', ...CALM_TILE }}>
            <div style={{ width: 96, height: 96, borderRadius: 16, background: 'radial-gradient(circle, rgba(110,80,220,.35), rgba(110,80,220,.06) 70%)', display: 'grid', placeItems: 'center', flex: 'none' }}>
              <DogThumb dogId={fav} worn={worn} size={92} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15.5, fontWeight: 900 }}>{t('pw.set.' + set.id)}</div>
              <div style={{ display: 'flex', gap: 6, marginTop: 7 }}>
                {set.parts.map((p) => {
                  const own = owned.includes(p);
                  return (
                    <div key={p} onClick={own ? undefined : () => buy((s) => buyOutfit(s, today, p), t('pw.shop.got', { name: t('pw.outfit.' + p) }), { kind: 'outfit', id: p })} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, cursor: own ? 'default' : 'pointer' }}>
                      <div style={{ width: '100%', height: 40, borderRadius: 11, background: own ? '#e9e6f5' : '#2a2836', display: 'grid', placeItems: 'center' }}>
                        <OutfitPic id={p} size={32} style={own ? undefined : { opacity: 0.75 }} />
                      </div>
                      {own
                        ? <span style={{ fontSize: 10.5, fontWeight: 900, color: '#35d07f' }}>✓</span>
                        : <span style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 900, color: '#d9d9e6' }}><CoinIcon size={11} />{OUTFIT_BY_ID[p].price}</span>}
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop: 8 }}>
                {!all && (
                  <Chunky pal={CALM_BTN} disabled={state.coins < price} style={{ height: 38, fontSize: 12.5, padding: '0 8px', gap: 5, letterSpacing: '.03em' }} onClick={() => buy((s) => buySet(s, set.id), t('pw.shop.got', { name: t('pw.set.' + set.id) }), { kind: 'set', id: set.id })}>
                    {t('pw.buySet')} · <s style={{ opacity: 0.6 }}>{full}</s> <CoinIcon size={14} /> {price}
                  </Chunky>
                )}
                {all && (wearingSet === set.id
                  ? <div style={{ height: 38, borderRadius: 14, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 900, color: '#c9baff', background: '#1d1830' }}>✓ {t('pw.wearing')}</div>
                  : <Chunky pal={CALM_BTN} style={{ height: 38, fontSize: 13 }} onClick={() => update((s) => wearSet(s, fav, set.id))}>{t('pw.wearSet')}</Chunky>)}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------- Friends: coming soon ----------
function Friends({ state }) {
  const { t } = useLang();
  const fav = state.favorite && state.dogs[state.favorite] ? state.favorite : 'pug-fawn';
  const others = Object.keys(state.dogs).filter((id) => id !== fav && DOG_BY_ID[id]);
  const left = others[0] || 'corgi-red';
  const right = others[1] || 'husky-grey';
  const rows = [['🤝', 'pw.friends.f1'], ['🏆', 'pw.friends.f2'], ['🖐️', 'pw.friends.f3']];
  return (
    <>
      <div style={{ position: 'relative', height: 210, marginTop: 10 }}>
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: 340, height: 260, marginLeft: -170, marginTop: -140, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(110,80,220,.4) 0, rgba(80,58,170,.15) 45%, transparent 70%)' }} />
        <div style={{ position: 'absolute', left: 6, bottom: 4 }}><DogThumb dogId={left} worn={state.outfits.worn[left]} size={108} /></div>
        <div style={{ position: 'absolute', left: '50%', bottom: 8, marginLeft: -74 }}><DogThumb dogId={fav} worn={state.outfits.worn[fav]} size={148} /></div>
        <div style={{ position: 'absolute', right: 6, bottom: 4 }}><DogThumb dogId={right} worn={state.outfits.worn[right]} size={108} /></div>
      </div>
      <div style={{ textAlign: 'center', marginTop: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 900 }}>{t('pw.friends.head')}</div>
        <div style={{ display: 'inline-block', marginTop: 8, fontSize: 11, fontWeight: 900, letterSpacing: '.1em', color: '#c9baff', padding: '4px 11px', borderRadius: 99, background: '#1d1830', border: '1px solid #8b6dff' }}>{t('pw.soon').toUpperCase()}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
        {rows.map(([e, k]) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', ...CALM_TILE, borderRadius: 18 }}>
            <div style={{ width: 40, height: 40, borderRadius: 13, flex: 'none', display: 'grid', placeItems: 'center', fontSize: 20, background: '#1f1d29' }}>{e}</div>
            <div style={{ fontSize: 14.5, fontWeight: 800 }}>{t(k)}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 12.5, color: '#8a8a99', textAlign: 'center', marginTop: 12, lineHeight: 1.5 }}>{t('pw.friends.sub')}</div>
    </>
  );
}
