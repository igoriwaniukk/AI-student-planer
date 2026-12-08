import { useState } from 'react';
import { useLang } from '../../lib/useLang';
import { OUTFITS, SLOTS } from '../../lib/pugWorld/catalog.js';
import { toggleOutfit, fullSetOn, SET_BONUS } from '../../lib/pugWorld/logic.js';
import { CoinIcon } from './icons';
import DogThumb from './DogThumb';
import { CheckBadge, Pills } from './bits';
import { CALM_ON, CALM_TILE } from './theme';

// Dress up: the 4 slots (Head / Face / Neck / Body) as pills, then every
// outfit of that slot in a grid of tiles, each showing the dog wearing it.
// Tap one you own to put it on (tap again, or "None", to take it off);
// grey ones aren't yours yet (price; tap to go to the Shop). `title`: show
// the "Outfits" heading (on a dog up close; My dog has it as a tab).
export default function Wardrobe({ state, dogId, update, onShop, title = false, style }) {
  const { t } = useLang();
  const [slot, setSlot] = useState('head');
  const worn = state.outfits.worn[dogId] || {};
  const wornCount = SLOTS.filter((s) => worn[s]).length;
  const fullSet = fullSetOn(state, dogId);
  const isFav = state.favorite === dogId;
  const list = OUTFITS.filter((o) => o.slot === slot);
  const badge = fullSet
    ? <span style={{ fontSize: 11.5, fontWeight: 800, color: '#7fe3ad' }}>✓ {t('pw.set.' + fullSet)}{isFav ? ' · +' + SET_BONUS + '%' : ''}</span>
    : wornCount > 0 && <span style={{ fontSize: 12, fontWeight: 800, color: '#a58cff' }}>{t('pw.wornCount', { n: wornCount })}</span>;
  const tile = { position: 'relative', height: 104, display: 'grid', placeItems: 'center', overflow: 'hidden', cursor: 'pointer', ...CALM_TILE };
  const name = (txt, dim) => <div style={{ fontSize: 12, fontWeight: 800, color: dim ? '#7a7a8c' : '#d9d9e6', marginTop: 7, textAlign: 'center', lineHeight: 1.2 }}>{txt}</div>;
  return (
    <div style={style}>
      {title ? (
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <div style={{ fontSize: 17, fontWeight: 900 }}>{t('pw.outfits')}</div>
          {badge}
        </div>
      ) : fullSet && <div style={{ textAlign: 'right', marginBottom: 8 }}>{badge}</div>}
      <Pills items={SLOTS.map((s) => [s, t('pw.slot.' + s)])} value={slot} onChange={setSlot} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 12 }}>
        <div>
          <div onClick={() => worn[slot] && update((s) => toggleOutfit(s, dogId, worn[slot]))} style={{ ...tile, ...(!worn[slot] ? CALM_ON : null) }}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#6f6f80" strokeWidth="1.6"><circle cx="12" cy="12" r="9" /><path d="M5.6 18.4L18.4 5.6" /></svg>
            {!worn[slot] && <CheckBadge />}
          </div>
          {name(t('pw.none'))}
        </div>
        {list.map((o) => {
          const own = state.outfits.owned.includes(o.id);
          const on = worn[slot] === o.id;
          return (
            <div key={o.id}>
              <div onClick={() => (own ? update((s) => toggleOutfit(s, dogId, o.id)) : onShop?.())} style={{ ...tile, ...(on ? CALM_ON : null) }}>
                <div style={own ? undefined : { filter: 'grayscale(1)', opacity: 0.4 }}><DogThumb dogId={dogId} worn={{ ...worn, [slot]: o.id }} size={90} /></div>
                {on && <CheckBadge />}
                {!own && <span style={{ position: 'absolute', bottom: 7, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 900, padding: '2px 8px', borderRadius: 99, background: '#26252f', color: '#ffd84d', whiteSpace: 'nowrap' }}><CoinIcon size={11} />{o.price}</span>}
              </div>
              {name(t('pw.outfit.' + o.id), !own)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
