// Pug World's shared look.
export const CARD = { padding: 15, borderRadius: 20, background: '#141219', border: '1.5px solid #24232f' };
export const PURPLE = 'linear-gradient(160deg,#8b6dff,#6d4dff)';

// The calm look (My dogs, Album, Shop, Friends, a dog up close): dark tiles
// with a thin edge; the chosen one gets a purple edge and a purple check.
export const CALM_TILE = { background: '#17161f', border: '2px solid #26252f', borderRadius: 20 };
export const CALM_ON = { background: '#1d1830', border: '2px solid #8b6dff' };
export const CALM_PANEL = '#121118';
export const CALM_BTN = ['#a58cff', '#8b6dff', '#6d4dff'];

// The chests: small (wood), silver, gold, epic (purple).
export const CHEST_COLORS = {
  small: { lid: '#d39456', body: '#b97a3f', band: '#7a4c22', glow: 'rgba(211,148,86,.35)' },
  silver: { lid: '#e9edf5', body: '#c3cad8', band: '#7d8698', glow: 'rgba(201,214,238,.4)' },
  gold: { lid: '#ffd86e', body: '#f2b93b', band: '#a8731a', glow: 'rgba(245,196,81,.5)' },
  epic: { lid: '#c3a2ff', body: '#9a6dff', band: '#5a34b8', glow: 'rgba(176,109,255,.55)' },
};

// Bright, Duolingo-like colours [light, base, shade]: chest tiles and the
// chest-opening screen (by chest), the big dog's stage and the reveal (by
// rarity, or by what came out of the chest). `shade` is the pressed-down
// edge under chunky buttons and tiles.
// Chests: in their own material — wood, silver, gold, purple.
export const CHEST_BRIGHT = {
  small: ['#eab27c', '#c47a3a', '#8f5020'],
  silver: ['#eef3f9', '#a3b4c8', '#74879f'],
  gold: ['#fff0a0', '#f2bb1d', '#c08608'],
  epic: ['#e6c4ff', '#a66cff', '#7438d6'],
};
export const RARITY_BRIGHT = {
  common: ['#9be35a', '#58cc02', '#46a302'],
  rare: ['#7fd6ff', '#1cb0f6', '#1899d6'],
  epic: ['#e6bcff', '#ce82ff', '#a568cc'],
  legendary: ['#ffe680', '#ffc800', '#e5a900'],
};
export const KIND_BRIGHT = {
  outfit: ['#8ff5e0', '#1fd1ae', '#14a88b'],
  freeze: ['#bfe6ff', '#49b8ff', '#1f8fd6'],
  coins: ['#ffe680', '#ffc800', '#e5a900'],
};
export const GREEN = ['#89e219', '#58cc02', '#46a302'];

// When the flying coins of a reward reach the coin counter (RewardFx); the
// counter (CoinPill) counts up then.
export const COIN_ARRIVE_MS = 1900;
