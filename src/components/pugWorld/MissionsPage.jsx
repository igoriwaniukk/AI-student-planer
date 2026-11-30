import { useLang } from '../../lib/useLang';
import { localDateKey } from '../../lib/plannerLogic';
import { DOG_BY_ID, RARITIES } from '../../lib/pugWorld/catalog.js';
import { EARN, earnedToday } from '../../lib/pugWorld/logic.js';
import { openPugWorld } from '../../lib/pugWorld/events';
import { BackButton } from '../ui';
import DogThumb from './DogThumb';
import ChestIcon from './Chest';
import { CoinPill } from './bits';
import { RARITY_BRIGHT } from './theme';
import { dogName } from './names';
import { EARN_ICON, hoursToMidnight } from './missionUtil';
import { StreakGoal } from '../StreakScreen';

// The "Earn chests" page (screen 'missions'), opened from the card on Home:
// planning gives chests — add an exam, make a prep plan, approve today's
// plan, finish a study session — each once a day (tap a row to do it), the
// streak goal (tap: the streak screen) and a row of your dogs.
export default function MissionsPage({ pw, onBack, streak = 0, onDo, onStreak }) {
  const { t } = useLang();
  const { state } = pw;
  const got = earnedToday(state, localDateKey());
  const dogs = [state.favorite, ...Object.keys(state.dogs).filter((id) => id !== state.favorite && DOG_BY_ID[id])
    .sort((a, b) => RARITIES.indexOf(DOG_BY_ID[b].rarity) - RARITIES.indexOf(DOG_BY_ID[a].rarity))].filter((id) => id && DOG_BY_ID[id]);
  return (
    <div className="sc" style={{ height: '100%', overflowY: 'auto', padding: '20px 16px calc(var(--tabbar-h) + 28px)', position: 'relative', zIndex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <BackButton onClick={onBack} />
        <CoinPill n={state.coins} />
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-.02em', marginTop: 16 }}>{t('earn.title')}</div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#a3a3b3', marginTop: 4 }}>{t('earn.sub')}</div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '22px 2px 10px' }}>
        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '.1em', color: '#8a8a99' }}>{t('earn.today').toUpperCase()}</div>
        <div style={{ fontSize: 12, fontWeight: 800, color: '#f5a524' }}>⏱ {t('pw.resetsIn', { n: hoursToMidnight() })}</div>
      </div>
      {EARN.map((e) => {
        const done = got.includes(e.id);
        return (
          <div key={e.id} onClick={() => !done && onDo?.(e.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', borderRadius: 18, marginBottom: 12, cursor: done ? 'default' : 'pointer', background: '#17141f', border: '2px solid #2a2638', boxShadow: '0 4px 0 #0f0e17', opacity: done ? 0.6 : 1 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: done ? 'rgba(53,208,127,.14)' : '#221e2e', display: 'grid', placeItems: 'center', fontSize: 23, flex: 'none' }}>{EARN_ICON[e.id]}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 15.5, fontWeight: 900 }}>{t('earn.' + e.id)}</div>
              <div style={{ fontSize: 12, fontWeight: 750, marginTop: 2, color: done ? '#35d07f' : '#a3a3b3' }}>{done ? '✓ ' + t('earn.got') : t('earn.chest.' + e.chest)}</div>
            </div>
            <ChestIcon type={e.chest} size={40} open={done} glow={false} />
          </div>
        );
      })}
      <div style={{ fontSize: 12, fontWeight: 700, color: '#8a8a99', textAlign: 'center', marginTop: 2 }}>{t('earn.note')}</div>

      <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '.1em', color: '#8a8a99', margin: '24px 2px 10px' }}>{t('streak.title').toUpperCase()}</div>
      <div onClick={onStreak} style={{ cursor: 'pointer' }}><StreakGoal streak={streak} /></div>

      {dogs.length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '24px 2px 10px' }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.1em', color: '#8a8a99' }}>{t('pw.title').toUpperCase()} · {dogs.length}</div>
            <span onClick={() => openPugWorld()} style={{ fontSize: 12.5, fontWeight: 750, color: '#a58cff', cursor: 'pointer' }}>{t('pw.collection')} ›</span>
          </div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', margin: '0 -16px', padding: '4px 16px 6px' }}>
            {dogs.map((id) => {
              const [light, base, shade] = RARITY_BRIGHT[DOG_BY_ID[id].rarity];
              return (
                <div key={id} onClick={() => openPugWorld({ dog: id })} style={{ flex: 'none', width: 80, textAlign: 'center', cursor: 'pointer' }}>
                  <div style={{ width: 80, height: 80, borderRadius: 20, background: `linear-gradient(160deg, ${light}, ${base})`, boxShadow: `0 4px 0 ${shade}${id === state.favorite ? ', 0 0 0 3px #08080c, 0 0 0 5.5px #ffc800' : ''}`, display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                    <DogThumb dogId={id} worn={state.outfits.worn[id]} size={76} />
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 800, marginTop: 8, lineHeight: 1.2, color: '#d9d9e6' }}>{dogName(t, id)}</div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
