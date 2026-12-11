import { DOGS, DOG_BY_ID, BREED_IDS, RARITIES, OUTFITS, OUTFIT_BY_ID, OUTFIT_SETS, SET_DISCOUNT } from './catalog.js';

// Pug World's rules, pure and tested (logic.test.js). The whole game state
// is one object kept under KEYS.pugWorld (see hooks/usePugWorld.js):
//   dogs: { [dogId]: { copies, level } }   favorite, coins
//   chests: [{ id, type, from }]           outfits: { owned: [], worn: { [dogId]: { head, face, neck } } }
//   shop: { date, bought: [] }             sets: [breed]   rewarded: { streaks: [], days: [], plan }
//   earn: { date, got: [] }                homes: { [dogId]: [place] } | null (= never chosen)
//   events: { [eventId]: { pts, got: [step index] } }  (holiday events, see EVENTS)
// (Saved games may still hold `missions`, `calendar` and `monthly` from
// before Nov 30, 2026 — no longer used.)

export const EMPTY = {
  v: 1, dogs: {}, favorite: null, coins: 0, chests: [],
  outfits: { owned: [], worn: {} },
  shop: { date: null, bought: [] },
  sets: [], rewarded: { streaks: [], days: [], premium: null, plan: null },
  earn: { date: null, got: [] },
  homes: null,
  events: {},
};
export function normalize(s) {
  const x = s && typeof s === 'object' ? s : {};
  return {
    ...EMPTY, ...x,
    dogs: x.dogs && typeof x.dogs === 'object' ? x.dogs : {},
    chests: Array.isArray(x.chests) ? x.chests : [],
    coins: Number.isFinite(x.coins) ? Math.max(0, Math.floor(x.coins)) : 0,
    outfits: { owned: Array.isArray(x.outfits?.owned) ? x.outfits.owned : [], worn: x.outfits?.worn || {} },
    shop: { ...EMPTY.shop, ...(x.shop || {}) },
    sets: Array.isArray(x.sets) ? x.sets : [],
    rewarded: { ...EMPTY.rewarded, ...(x.rewarded || {}) },
    earn: { date: x.earn?.date || null, got: Array.isArray(x.earn?.got) ? x.earn.got : [] },
    homes: x.homes && typeof x.homes === 'object' && !Array.isArray(x.homes) ? x.homes : null,
    events: x.events && typeof x.events === 'object' && !Array.isArray(x.events) ? x.events : {},
  };
}

// ---------- chests ----------
// Which rarity a dog from a chest is, in percent; shown in the app.
export const CHEST_ODDS = {
  small: { common: 75, rare: 22, epic: 2.7, legendary: 0.3 },
  silver: { common: 60, rare: 32, epic: 7, legendary: 1 },
  gold: { common: 35, rare: 45, epic: 16, legendary: 4 },
  epic: { common: 0, rare: 50, epic: 40, legendary: 10 },
};
const CHEST_COINS = { small: [10, 20], silver: [30, 50], gold: [80, 120], epic: [150, 220] };
export const CHEST_PRICE = { small: 150, silver: 400 };

// Copies needed to reach each level (level 1 = owned). Max level 3.
export const LEVEL_COPIES = [0, 0, 2, 4];
export const MAX_LEVEL = 3;
const BASE_POWER = { common: 100, rare: 220, epic: 420, legendary: 900 };
const LEVEL_MULT = [0, 1, 1.3, 1.7];
const SPARE_COINS = { common: 30, rare: 80, epic: 200, legendary: 500 };
const PERK_PCT = { epic: 3, legendary: 5 };

let seq = 0;
export const chestId = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

export function rollRarity(type, rng = Math.random) {
  const odds = CHEST_ODDS[type] || CHEST_ODDS.small;
  let r = rng() * 100;
  for (const rar of ['legendary', 'epic', 'rare', 'common']) {
    if (odds[rar] <= 0) continue;
    if (r < odds[rar]) return rar;
    r -= odds[rar];
  }
  return Object.keys(odds).find((k) => odds[k] > 0) || 'common';
}
const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];
const between = ([a, b], rng) => a + Math.floor(rng() * (b - a + 1));

// Adds one copy of a dog: new dog, a step towards the next level, a level
// up, or (already max level) coins instead.
export function addDog(state, dogId) {
  const s = normalize(state);
  const dog = DOG_BY_ID[dogId];
  const cur = s.dogs[dogId];
  if (!cur) return { state: { ...s, dogs: { ...s.dogs, [dogId]: { copies: 0, level: 1 } }, favorite: s.favorite || dogId }, result: 'new' };
  if (cur.level >= MAX_LEVEL) return { state: { ...s, coins: s.coins + SPARE_COINS[dog.rarity] }, result: 'coins', coins: SPARE_COINS[dog.rarity] };
  const copies = cur.copies + 1;
  if (copies >= LEVEL_COPIES[cur.level + 1]) return { state: { ...s, dogs: { ...s.dogs, [dogId]: { copies: 0, level: cur.level + 1 } } }, result: 'levelUp', level: cur.level + 1 };
  return { state: { ...s, dogs: { ...s.dogs, [dogId]: { ...cur, copies } } }, result: 'copy' };
}

// Opens the first waiting chest of a type (or the given id).
// What a chest holds, in percent: a dog only sometimes (so dogs stay
// special), otherwise an outfit, a streak freeze or bonus coins. Some
// coins come with every chest. Shown in the app ("Chances").
export const CHEST_CONTENTS = {
  small: { dog: 10, outfit: 20, freeze: 10, coins: 60 },
  silver: { dog: 25, outfit: 30, freeze: 15, coins: 30 },
  gold: { dog: 60, outfit: 25, freeze: 15, coins: 0 },
  epic: { dog: 100, outfit: 0, freeze: 0, coins: 0 },
};
const BONUS_COINS_X = 3;

// Opens the first waiting chest of a type (or the given id). `freezeRoom`:
// whether a streak freeze can still be held (else coins come instead).
// The caller adds the freeze to the streak rewards when `freeze` is true.
export function openChest(state, chestIdOrType, rng = Math.random, { freezeRoom = true } = {}) {
  const s = normalize(state);
  const i = s.chests.findIndex((c) => c.id === chestIdOrType || c.type === chestIdOrType);
  if (i < 0) return null;
  const chest = s.chests[i];
  const odds = CHEST_CONTENTS[chest.type] || CHEST_CONTENTS.small;
  let roll = rng() * 100;
  let kind = 'coins';
  for (const k of ['dog', 'outfit', 'freeze', 'coins']) {
    if (odds[k] > 0 && roll < odds[k]) { kind = k; break; }
    roll -= odds[k];
  }
  const missing = OUTFITS.filter((o) => !o.event && !s.outfits.owned.includes(o.id));
  if (kind === 'outfit' && !missing.length) kind = 'coins';
  if (kind === 'freeze' && !freezeRoom) kind = 'coins';

  let next = { ...s, chests: s.chests.filter((_, j) => j !== i) };
  let dog = null, rarity = null, added = { result: null };
  if (kind === 'dog') {
    rarity = rollRarity(chest.type, rng);
    dog = pick(DOGS.filter((x) => x.rarity === rarity && !x.event), rng).id;
  }
  const base = between(CHEST_COINS[chest.type] || CHEST_COINS.small, rng) * (kind === 'coins' ? BONUS_COINS_X : 1);
  const coins = Math.round(base * (1 + coinBonus(s) / 100));
  next = { ...next, coins: next.coins + coins };
  if (dog) { added = addDog(next, dog); next = added.state; }
  let outfit = null;
  if (kind === 'outfit') {
    outfit = pick(missing, rng).id;
    next = { ...next, outfits: { ...next.outfits, owned: next.outfits.owned.concat(outfit) } };
  }
  const set = dog ? completedSets(next).find((b) => !next.sets.includes(b)) : null;
  if (set) next = { ...next, sets: next.sets.concat(set), chests: next.chests.concat({ id: chestId(), type: 'gold', from: 'set' }), coins: next.coins + 200 };
  return { state: next, chest, kind, dog, rarity, result: added.result, level: added.level, spareCoins: added.coins || 0, coins, outfit, freeze: kind === 'freeze', set: set || null };
}

// After a study session the chest can be tapped 3 times; each tap may
// upgrade it one step (chances in percent, shown in the app).
export const UPGRADE_TAPS = 3;
export const UPGRADE_CHANCE = { small: 25, silver: 15, gold: 8 };
const NEXT_CHEST = { small: 'silver', silver: 'gold', gold: 'epic' };
export function rollUpgrade(type, rng = Math.random) {
  const chance = UPGRADE_CHANCE[type];
  return chance && rng() * 100 < chance ? NEXT_CHEST[type] : type;
}
// Changes a waiting chest's kind (after upgrades).
export function setChestType(state, id, type) {
  const s = normalize(state);
  return { ...s, chests: s.chests.map((c) => (c.id === id ? { ...c, type } : c)) };
}

export function addChest(state, type, from, id = chestId()) {
  const s = normalize(state);
  return { ...s, chests: s.chests.concat({ id, type, from }) };
}
export function addCoins(state, amount) {
  const s = normalize(state);
  return { ...s, coins: s.coins + Math.round(amount * (1 + coinBonus(s) / 100)) };
}

// ---------- power, score, perks ----------
export function dogPower(dogId, level = 1) {
  const dog = DOG_BY_ID[dogId];
  return dog ? Math.round(BASE_POWER[dog.rarity] * LEVEL_MULT[Math.min(MAX_LEVEL, Math.max(1, level))]) : 0;
}
export function collectionScore(state) {
  return Object.entries(normalize(state).dogs).reduce((a, [id, x]) => a + dogPower(id, x.level), 0);
}
export function dogPerk(dogId, level = 1) {
  const dog = DOG_BY_ID[dogId];
  return dog && PERK_PCT[dog.rarity] ? PERK_PCT[dog.rarity] * level : 0;
}
// Extra % coins from every Epic and Legendary dog owned (capped at 30%).
// Plus 5% while the favourite dog wears a complete outfit set.
export const SET_BONUS = 5;
export function coinBonus(state) {
  const s = normalize(state);
  const dogs = Math.min(30, Object.entries(s.dogs).reduce((a, [id, x]) => a + dogPerk(id, x.level), 0));
  return dogs + (fullSetOn(s, s.favorite) ? SET_BONUS : 0);
}

// ---------- sets ----------
// A breed's set: its dogs from chests (holiday dogs don't count).
export function breedDogs(breed) { return DOGS.filter((x) => x.breed === breed && !x.event); }
export function completedSets(state) {
  const s = normalize(state);
  return BREED_IDS.filter((b) => breedDogs(b).every((x) => s.dogs[x.id]));
}

// ---------- daily: shop ----------
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
export function ensureDay(state, date) {
  const s = normalize(state);
  return s.shop.date !== date ? { ...s, shop: { date, bought: [] } } : s;
}

// Today's shop: 4 outfits (not owned yet when possible), one at half price.
export function shopOffers(state, date) {
  const s = normalize(state);
  const rng = seeded('s' + date);
  const sold = OUTFITS.filter((o) => !o.event);
  const notOwned = sold.filter((o) => !s.outfits.owned.includes(o.id));
  const list = (notOwned.length >= 4 ? notOwned : sold).slice().sort(() => rng() - 0.5).slice(0, 4);
  const deal = Math.floor(rng() * list.length);
  return list.map((o, i) => ({ id: o.id, price: i === deal ? Math.round(o.price / 2) : o.price, deal: i === deal }));
}
export function buyOutfit(state, date, outfitId) {
  const s = normalize(state);
  const offer = shopOffers(s, date).find((o) => o.id === outfitId);
  const price = offer ? offer.price : OUTFIT_BY_ID[outfitId]?.price;
  if (!price || s.coins < price || s.outfits.owned.includes(outfitId)) return null;
  return { ...s, coins: s.coins - price, outfits: { ...s.outfits, owned: s.outfits.owned.concat(outfitId) }, shop: { ...s.shop, bought: s.shop.bought.concat(outfitId) } };
}
export function buyChest(state, type) {
  const s = normalize(state);
  const price = CHEST_PRICE[type];
  if (!price || s.coins < price) return null;
  return addChest({ ...s, coins: s.coins - price }, type, 'shop');
}

// ---------- outfit sets ----------
// The set a dog is wearing completely, or null.
export function fullSetOn(state, dogId) {
  const worn = normalize(state).outfits.worn[dogId] || {};
  const on = Object.values(worn);
  return OUTFIT_SETS.find((set) => set.parts.every((p) => on.includes(p)))?.id || null;
}
// Price of the parts still missing, 25% off when bought as a set.
export function setPrice(state, setId) {
  const s = normalize(state);
  const set = OUTFIT_SETS.find((x) => x.id === setId);
  if (!set) return 0;
  const missing = set.parts.filter((p) => !s.outfits.owned.includes(p));
  return Math.round(missing.reduce((a, p) => a + OUTFIT_BY_ID[p].price, 0) * (1 - SET_DISCOUNT));
}
export function buySet(state, setId) {
  const s = normalize(state);
  const set = OUTFIT_SETS.find((x) => x.id === setId);
  const price = setPrice(s, setId);
  if (!set || !price || s.coins < price) return null;
  const owned = [...new Set(s.outfits.owned.concat(set.parts))];
  return { ...s, coins: s.coins - price, outfits: { ...s.outfits, owned } };
}
// Puts every part of an owned set on a dog.
export function wearSet(state, dogId, setId) {
  const s = normalize(state);
  const set = OUTFIT_SETS.find((x) => x.id === setId);
  if (!set || !s.dogs[dogId] || !set.parts.every((p) => s.outfits.owned.includes(p))) return s;
  const worn = { ...(s.outfits.worn[dogId] || {}) };
  set.parts.forEach((p) => { worn[OUTFIT_BY_ID[p].slot] = p; });
  return { ...s, outfits: { ...s.outfits, worn: { ...s.outfits.worn, [dogId]: worn } } };
}

// Puts an outfit on a dog (or takes it off when it's already worn).
export function toggleOutfit(state, dogId, outfitId) {
  const s = normalize(state);
  const o = OUTFIT_BY_ID[outfitId];
  if (!o || !s.outfits.owned.includes(outfitId) || !s.dogs[dogId]) return s;
  const worn = { ...(s.outfits.worn[dogId] || {}) };
  if (worn[o.slot] === outfitId) delete worn[o.slot]; else worn[o.slot] = outfitId;
  return { ...s, outfits: { ...s.outfits, worn: { ...s.outfits.worn, [dogId]: worn } } };
}

// ---------- rewards from studying and planning ----------
export const SESSION_COINS = 20;
export const DAY_COINS = 30;
export const STREAK_CHESTS = [3, 7, 14, 30, 50, 100];

// "Earn chests today" (the Earn chests page): planning gives chests.
// Each kind once a day — a second exam the same day gives a few coins
// instead, so adding fake exams can't farm chests. An exam counts only when
// it's at least a day away. A prep plan (which adds its exam) gives the
// silver chest and ticks both. A study session always gives its own chest.
export const EARN = [
  { id: 'exam', chest: 'small' },
  { id: 'prep', chest: 'silver' },
  { id: 'plan', chest: 'small' },
  { id: 'session', chest: 'small' },
];
export const EARN_REPEAT_COINS = 10;
export function earnedToday(state, date) {
  const e = normalize(state).earn;
  return e.date === date ? e.got : [];
}
function markEarned(s, date, ids) {
  const got = earnedToday(s, date);
  return { ...s, earn: { date, got: [...new Set(got.concat(ids))] } };
}
// Adding an exam ('exam') or making a prep plan ('prep'). Returns the new
// state and what it gave: { chest: type, id } / { coins } / null.
export function onPlanning(state, date, kind, daysUntil, id = chestId()) {
  const s = normalize(state);
  const rule = EARN.find((x) => x.id === kind);
  if (!rule || !(daysUntil >= 1)) return { state: s, reward: null };
  if (earnedToday(s, date).includes(kind)) {
    const next = addCoins(s, EARN_REPEAT_COINS);
    return { state: next, reward: { coins: next.coins - s.coins } };
  }
  const next = markEarned(addChest(s, rule.chest, kind, id), date, kind === 'prep' ? ['prep', 'exam'] : [kind]);
  return { state: next, reward: { chest: rule.chest, id } };
}

// `id`: the new chest's id, so the app can open exactly that one. During a
// holiday event a session also gives event points.
export function onSession(state, id, date) {
  const s = addCoins(addChest(state, 'small', 'session', id), SESSION_COINS);
  return date ? addEventPoints(markEarned(s, date, ['session']), date, EVENT_POINTS.session) : s;
}
// Approving a plan: a small chest once a day (re-approving can't farm it),
// and event points during an event.
export function onPlan(state, date) {
  const s = normalize(state);
  if (s.rewarded.plan === date) return s;
  return addEventPoints(markEarned(addChest({ ...s, rewarded: { ...s.rewarded, plan: date } }, 'small', 'plan'), date, ['plan']), date, EVENT_POINTS.plan);
}
// A finished day gives a silver chest once per date.
export function onDayFinished(state, date) {
  const s = normalize(state);
  if (s.rewarded.days.includes(date)) return s;
  return addCoins(addChest({ ...s, rewarded: { ...s.rewarded, days: s.rewarded.days.concat(date).slice(-40) } }, 'silver', 'day'), DAY_COINS);
}
// A gold chest the first time the streak reaches each milestone.
export function onStreak(state, streak) {
  let s = normalize(state);
  for (const m of STREAK_CHESTS) {
    if (streak >= m && !s.rewarded.streaks.includes(m)) s = addChest({ ...s, rewarded: { ...s.rewarded, streaks: s.rewarded.streaks.concat(m) } }, 'gold', 'streak');
  }
  return s;
}
// Premium: one bonus chest a day.
export function onPremiumDay(state, date) {
  const s = normalize(state);
  if (s.rewarded.premium === date) return s;
  return addChest({ ...s, rewarded: { ...s.rewarded, premium: date } }, 'small', 'premium');
}

export function chooseStarter(state, dogId) {
  const s = normalize(state);
  if (Object.keys(s.dogs).length) return s;
  return { ...s, dogs: { [dogId]: { copies: 0, level: 1 } }, favorite: dogId, chests: s.chests.concat({ id: chestId(), type: 'small', from: 'welcome' }) };
}

// ---------- where dogs live ----------
// Each dog can live on up to DOG_MAX_PLACES screens; a screen can have as
// many dogs as you like. The favourite always lives on Home (on top of its
// other places). Until you choose (homes = null): Home shows the favourite
// and your 2 rarest dogs, the study timer the favourite.
export const PLACES = ['home', 'calendar', 'tasks', 'planner', 'focus'];
export const DOG_MAX_PLACES = 2;
const DEFAULT_HOME_DOGS = 2;
function rarest(s) {
  return Object.keys(s.dogs).filter((id) => DOG_BY_ID[id] && id !== s.favorite)
    .sort((a, b) => RARITIES.indexOf(DOG_BY_ID[b].rarity) - RARITIES.indexOf(DOG_BY_ID[a].rarity));
}
function homesOf(s) {
  if (s.homes) return s.homes;
  const out = {};
  rarest(s).slice(0, DEFAULT_HOME_DOGS).forEach((id) => { out[id] = ['home']; });
  return out;
}
export function dogsOn(state, place) {
  const s = normalize(state);
  const homes = homesOf(s);
  let list = Object.keys(homes).filter((id) => s.dogs[id] && DOG_BY_ID[id] && (homes[id] || []).includes(place));
  if (place === 'home' && s.favorite) list = [s.favorite, ...list.filter((id) => id !== s.favorite)];
  if (place === 'focus' && !list.length && s.favorite) list = [s.favorite];
  return list;
}
// The screens a dog chose (the favourite's Home is not counted).
export function placesOf(state, dogId) {
  const s = normalize(state);
  return (homesOf(s)[dogId] || []).filter((p) => PLACES.includes(p) && !(p === 'home' && dogId === s.favorite));
}
// Turn a screen on/off for a dog (unchanged when it isn't allowed).
// `place` null = "Nowhere": the dog leaves every screen.
export function togglePlace(state, dogId, place) {
  const s = normalize(state);
  if (!s.dogs[dogId]) return s;
  const homes = { ...homesOf(s) };
  const cur = placesOf(s, dogId);
  let next;
  if (place == null) next = [];
  else if (cur.includes(place)) next = cur.filter((p) => p !== place);
  else {
    if (place === 'home' && dogId === s.favorite) return s;
    if (cur.length >= DOG_MAX_PLACES) return s;
    next = [...cur, place];
  }
  if (next.length) homes[dogId] = next; else delete homes[dogId];
  return { ...s, homes };
}

// ---------- holiday events ----------
// A path of prizes: studying gives event points (snowflakes at Christmas,
// sparks at New Year); each step unlocks at `at` points and is claimed with
// a tap. Dates are local dates, both days included. Holiday dogs and
// outfits come only from here.
export const EVENT_POINTS = { session: 20, plan: 10 };
export const EVENTS = [
  {
    id: 'xmas2026', theme: 'xmas', start: '2026-12-11', end: '2026-12-26',
    steps: [
      { at: 20, coins: 50 }, { at: 40, outfit: 'jinglebell' }, { at: 70, chest: 'small' }, { at: 100, outfit: 'santahat' },
      { at: 140, dog: 'pug-santa' }, { at: 180, chest: 'silver' }, { at: 220, outfit: 'xsweater' }, { at: 260, dog: 'corgi-reindeer' },
      { at: 300, outfit: 'antlers' }, { at: 340, chest: 'gold' }, { at: 380, dog: 'dachshund-ginger' }, { at: 440, dog: 'samoyed-snowflake' },
    ],
  },
  {
    id: 'ny2027', theme: 'ny', start: '2026-12-27', end: '2027-01-06',
    steps: [
      { at: 20, coins: 80 }, { at: 40, outfit: 'goldbow' }, { at: 70, chest: 'small' }, { at: 100, outfit: 'partyglasses' },
      { at: 140, dog: 'frenchie-party' }, { at: 180, chest: 'silver' }, { at: 220, outfit: 'tophat' }, { at: 260, dog: 'shiba-firework' },
      { at: 300, chest: 'gold' }, { at: 340, dog: 'golden-sparkle' },
    ],
  },
];
// The event running on a date ('YYYY-MM-DD'), or null.
export function activeEvent(date) {
  return EVENTS.find((e) => date >= e.start && date <= e.end) || null;
}
// Whole days left after today (0 on the last day).
export function eventDaysLeft(ev, date) {
  return Math.max(0, Math.round((Date.parse(ev.end) - Date.parse(date)) / 86400000));
}
export function eventProgress(state, eventId) {
  const e = normalize(state).events[eventId];
  return { pts: Number.isFinite(e?.pts) ? e.pts : 0, got: Array.isArray(e?.got) ? e.got : [] };
}
export function addEventPoints(state, date, pts) {
  const s = normalize(state);
  const ev = activeEvent(date);
  if (!ev || !(pts > 0)) return s;
  const cur = eventProgress(s, ev.id);
  return { ...s, events: { ...s.events, [ev.id]: { ...cur, pts: cur.pts + pts } } };
}
// Takes step `i`'s prize once it's unlocked. Returns { state, step, added }
// (added = addDog's result for a dog), or null when it can't be taken.
export function claimEventStep(state, eventId, i) {
  const s = normalize(state);
  const ev = EVENTS.find((e) => e.id === eventId);
  const step = ev?.steps[i];
  const cur = eventProgress(s, eventId);
  if (!step || cur.pts < step.at || cur.got.includes(i)) return null;
  let next = { ...s, events: { ...s.events, [eventId]: { ...cur, got: cur.got.concat(i) } } };
  let added = null;
  if (step.coins) next = addCoins(next, step.coins);
  if (step.outfit && !next.outfits.owned.includes(step.outfit)) next = { ...next, outfits: { ...next.outfits, owned: next.outfits.owned.concat(step.outfit) } };
  if (step.chest) next = addChest(next, step.chest, 'event');
  if (step.dog) { added = addDog(next, step.dog); next = added.state; }
  return { state: next, step, added };
}
// The dogs the Album shows: every chest dog, plus holiday dogs you own or
// whose event is on now (a missed holiday dog isn't left as a "?").
export function albumDogs(state, date) {
  const s = normalize(state);
  const live = activeEvent(date)?.theme;
  return DOGS.filter((d) => !d.event || s.dogs[d.id] || d.event === live);
}
