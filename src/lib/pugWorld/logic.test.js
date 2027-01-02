import { describe, it, expect } from 'vitest';
import { DOGS, STARTERS, RARITIES, BREED_IDS } from './catalog';
import {
  EMPTY, normalize, CHEST_ODDS, CHEST_CONTENTS, rollRarity, addDog, openChest, addChest, dogPower, collectionScore, coinBonus,
  ensureDay, shopOffers, buyOutfit, buyChest, toggleOutfit, onPlanning, earnedToday, EARN_REPEAT_COINS,
  onSession, onPlan, onDayFinished, dogsOn, placesOf, togglePlace, rollUpgrade, setChestType, buySet, setPrice, wearSet, fullSetOn, onStreak, onPremiumDay, chooseStarter, completedSets, breedDogs,
  EVENTS, activeEvent, eventDaysLeft, eventProgress, claimEventStep, albumDogs,
} from './logic';
import { OUTFIT_BY_ID } from './catalog';

const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

describe('catalog', () => {
  it('has 49 dogs (7 of them holiday dogs): 22 common, 14 rare, 9 epic, 4 legendary, unique ids', () => {
    expect(DOGS.length).toBe(49);
    expect(DOGS.filter((d) => d.event).length).toBe(7);
    const count = (r) => DOGS.filter((d) => d.rarity === r).length;
    expect(RARITIES.map(count)).toEqual([22, 14, 9, 4]);
    expect(new Set(DOGS.map((d) => d.id)).size).toBe(49);
    STARTERS.forEach((id) => expect(DOGS.find((d) => d.id === id)?.rarity).toBe('common'));
  });
  it('chest chances add up to 100%', () => {
    Object.values(CHEST_ODDS).forEach((o) => expect(Object.values(o).reduce((a, b) => a + b, 0)).toBeCloseTo(100));
  });
});

describe('chests and dogs', () => {
  it('rolls rarities by the chances', () => {
    expect(rollRarity('small', () => 0.001)).toBe('legendary');
    expect(rollRarity('small', () => 0.99)).toBe('common');
    expect(rollRarity('epic', () => 0.99)).toBe('rare');
  });
  it('copies level a dog up, then turn into coins at max level', () => {
    let s = addDog(EMPTY, 'pug-fawn');
    expect(s.result).toBe('new');
    s = addDog(s.state, 'pug-fawn'); expect(s.result).toBe('copy');
    s = addDog(s.state, 'pug-fawn'); expect(s.result).toBe('levelUp'); expect(s.level).toBe(2);
    for (let i = 0; i < 3; i++) s = addDog(s.state, 'pug-fawn');
    s = addDog(s.state, 'pug-fawn'); expect(s.level).toBe(3);
    s = addDog(s.state, 'pug-fawn'); expect(s.result).toBe('coins'); expect(s.coins).toBeGreaterThan(0);
  });
  it('opens a chest: coins always, and a dog / outfit / freeze / bonus coins; the chest is used up', () => {
    const s = addChest(EMPTY, 'gold', 'test');
    const r = openChest(s, 'gold', seq(0.5, 0.1, 0.5, 0.1, 0.2));
    expect(r.kind).toBe('dog');
    expect(r.state.chests).toHaveLength(0);
    expect(Object.keys(r.state.dogs)).toContain(r.dog);
    expect(r.coins).toBeGreaterThan(0);
    expect(openChest(EMPTY, 'gold')).toBeNull();
    // a small chest is mostly not a dog
    expect(openChest(addChest(EMPTY, 'small', 'x'), 'small', seq(0.95, 0.5)).kind).toBe('coins');
    expect(openChest(addChest(EMPTY, 'small', 'x'), 'small', seq(0.2, 0.5, 0.5)).kind).toBe('outfit');
    // epic is always a dog
    expect(openChest(addChest(EMPTY, 'epic', 'x'), 'epic', seq(0.99, 0.5, 0.5, 0.5)).kind).toBe('dog');
  });
  it('a freeze only when there is room for one, otherwise coins', () => {
    const s = addChest(EMPTY, 'small', 'x');
    expect(openChest(s, 'small', seq(0.35, 0.5)).freeze).toBe(true);
    const full = openChest(s, 'small', seq(0.35, 0.5), { freezeRoom: false });
    expect(full.freeze).toBe(false);
    expect(full.kind).toBe('coins');
  });
  it('a tap can upgrade a chest one step, epic is the top', () => {
    expect(rollUpgrade('small', () => 0.1)).toBe('silver');
    expect(rollUpgrade('small', () => 0.9)).toBe('small');
    expect(rollUpgrade('gold', () => 0.01)).toBe('epic');
    expect(rollUpgrade('epic', () => 0)).toBe('epic');
    const s = setChestType(addChest(EMPTY, 'small', 'session', 'c1'), 'c1', 'gold');
    expect(s.chests[0]).toMatchObject({ id: 'c1', type: 'gold' });
  });
  it('chest contents add up to 100%', () => {
    Object.values(CHEST_CONTENTS).forEach((o) => expect(Object.values(o).reduce((a, b) => a + b, 0)).toBe(100));
  });
  it('power grows with rarity and level; Epic/Legendary give a coin bonus', () => {
    expect(dogPower('corgi-golden', 1)).toBeGreaterThan(dogPower('pug-fawn', 3));
    const s = { ...EMPTY, dogs: { 'pug-fawn': { copies: 0, level: 1 }, 'corgi-golden': { copies: 0, level: 2 } } };
    expect(collectionScore(s)).toBe(dogPower('pug-fawn', 1) + dogPower('corgi-golden', 2));
    expect(coinBonus(s)).toBe(10);
  });
  it('completing a breed gives a set reward once', () => {
    const dogs = Object.fromEntries(breedDogs('pug').slice(0, -1).map((d) => [d.id, { copies: 0, level: 1 }]));
    const last = breedDogs('pug').at(-1);
    const s = addChest({ ...EMPTY, dogs }, 'small', 'x');
    const fromChests = DOGS.filter((d) => d.rarity === last.rarity && !d.event);
    const pugIndex = fromChests.indexOf(last);
    const rarityRoll = { common: 0.99, rare: 0.5, epic: 0.02, legendary: 0.001 }[last.rarity];
    const count = fromChests.length;
    const r = openChest(s, 'small', seq(0.01, rarityRoll, (pugIndex + 0.5) / count, 0.5, 0.99));
    expect(r.dog).toBe(last.id);
    expect(r.set).toBe('pug');
    expect(completedSets(r.state)).toContain('pug');
    expect(r.state.chests.some((c) => c.from === 'set')).toBe(true);
    expect(BREED_IDS.length).toBe(10);
    expect(breedDogs('pug').some((d) => d.event)).toBe(false);
  });
});

describe('daily', () => {
  it('a new day: a new shop; old missions are left alone', () => {
    const s = ensureDay({ ...EMPTY, shop: { date: '2026-11-29', bought: ['cap'] } }, '2026-11-30');
    expect(s.shop).toEqual({ date: '2026-11-30', bought: [] });
  });
  it('shop: 4 offers a day with one deal; buying needs coins', () => {
    const offers = shopOffers(EMPTY, '2026-11-13');
    expect(offers).toHaveLength(4);
    expect(offers.filter((o) => o.deal)).toHaveLength(1);
    expect(buyOutfit(EMPTY, '2026-11-13', offers[0].id)).toBeNull();
    const rich = { ...EMPTY, coins: 1000 };
    const after = buyOutfit(rich, '2026-11-13', offers[0].id);
    expect(after.outfits.owned).toContain(offers[0].id);
    expect(after.coins).toBe(1000 - offers[0].price);
    expect(buyChest(rich, 'small').chests).toHaveLength(1);
  });
  it('outfits: one per slot, tap again to take off', () => {
    let s = { ...EMPTY, dogs: { 'pug-fawn': { copies: 0, level: 1 } }, outfits: { owned: ['cap', 'beanie'], worn: {} } };
    s = toggleOutfit(s, 'pug-fawn', 'cap'); expect(s.outfits.worn['pug-fawn'].head).toBe('cap');
    s = toggleOutfit(s, 'pug-fawn', 'beanie'); expect(s.outfits.worn['pug-fawn'].head).toBe('beanie');
    s = toggleOutfit(s, 'pug-fawn', 'beanie'); expect(s.outfits.worn['pug-fawn'].head).toBeUndefined();
  });
});

describe('earn chests by planning', () => {
  const D = '2026-11-30';
  it('an exam gives a small chest once a day, then coins; it must be at least a day away', () => {
    expect(onPlanning(EMPTY, D, 'exam', 0).reward).toBeNull();
    let r = onPlanning(EMPTY, D, 'exam', 3, 'e1');
    expect(r.reward).toEqual({ chest: 'small', id: 'e1' });
    expect(r.state.chests).toEqual([{ id: 'e1', type: 'small', from: 'exam' }]);
    expect(earnedToday(r.state, D)).toEqual(['exam']);
    r = onPlanning(r.state, D, 'exam', 5);
    expect(r.reward).toEqual({ coins: EARN_REPEAT_COINS });
    expect(r.state.chests).toHaveLength(1);
    expect(earnedToday(r.state, '2026-12-01')).toEqual([]);
    expect(onPlanning(r.state, '2026-12-01', 'exam', 2).reward.chest).toBe('small');
  });
  it('a prep plan gives a silver chest and ticks the exam too', () => {
    const r = onPlanning(EMPTY, D, 'prep', 6);
    expect(r.reward.chest).toBe('silver');
    expect(earnedToday(r.state, D).sort()).toEqual(['exam', 'prep']);
    expect(onPlanning(r.state, D, 'exam', 2).reward).toEqual({ coins: EARN_REPEAT_COINS });
  });
  it('approving a plan and a session tick their rows', () => {
    let s = onPlan(EMPTY, D);
    s = onSession(s, 's1', D);
    expect(earnedToday(s, D).sort()).toEqual(['plan', 'session']);
  });
});

describe('outfit sets', () => {
  it('a set costs 25% less than its missing parts, and only those', () => {
    const rich = { ...EMPTY, coins: 2000, dogs: { 'pug-fawn': { copies: 0, level: 1 } }, favorite: 'pug-fawn' };
    expect(setPrice(rich, 'wizard')).toBe(Math.round((300 + 250 + 350) * 0.75));
    const withHat = { ...rich, outfits: { owned: ['wizardhat'], worn: {} } };
    expect(setPrice(withHat, 'wizard')).toBe(Math.round((250 + 350) * 0.75));
    const after = buySet(withHat, 'wizard');
    expect(after.outfits.owned).toEqual(expect.arrayContaining(['wizardhat', 'starglasses', 'wizardcape']));
    expect(after.coins).toBe(2000 - Math.round(600 * 0.75));
    expect(buySet({ ...EMPTY, coins: 10 }, 'wizard')).toBeNull();
  });
  it('wearing a full set on the favourite gives +5% coins', () => {
    let s = buySet({ ...EMPTY, coins: 2000, dogs: { 'pug-fawn': { copies: 0, level: 1 } }, favorite: 'pug-fawn' }, 'pirate');
    expect(coinBonus(s)).toBe(0);
    s = wearSet(s, 'pug-fawn', 'pirate');
    expect(fullSetOn(s, 'pug-fawn')).toBe('pirate');
    expect(coinBonus(s)).toBe(5);
    s = toggleOutfit(s, 'pug-fawn', 'eyepatch');
    expect(coinBonus(s)).toBe(0);
  });
});

describe('rewards from studying', () => {
  it('a session gives a chest and coins; a day and streak milestones only once', () => {
    let s = onSession(EMPTY);
    expect(s.chests).toHaveLength(1); expect(s.coins).toBe(20);
    s = onDayFinished(onDayFinished(s, '2026-11-13'), '2026-11-13');
    expect(s.chests.filter((c) => c.type === 'silver')).toHaveLength(1);
    s = onStreak(onStreak(s, 7), 7);
    expect(s.chests.filter((c) => c.type === 'gold')).toHaveLength(2);
    s = onPlan(onPlan(s, '2026-11-13'), '2026-11-13');
    expect(s.chests.filter((c) => c.from === 'plan')).toHaveLength(1);
    s = onPremiumDay(onPremiumDay(s, '2026-11-13'), '2026-11-13');
    expect(s.chests.filter((c) => c.from === 'premium')).toHaveLength(1);
  });
  it('the starter dog comes with a welcome chest, only for a new player', () => {
    const s = chooseStarter(EMPTY, 'corgi-red');
    expect(s.favorite).toBe('corgi-red');
    expect(s.chests).toHaveLength(1);
    expect(chooseStarter(s, 'pug-fawn')).toEqual(normalize(s));
  });
});

describe('where dogs live', () => {
  const owned = (ids) => Object.fromEntries(ids.map((id) => [id, { copies: 0, level: 1 }]));
  const ids = DOGS.slice(0, 6).map((d) => d.id);
  const base = { ...EMPTY, dogs: owned(ids), favorite: ids[0] };
  it('before choosing: Home = favourite + 2 more, study timer = favourite, other screens empty', () => {
    expect(dogsOn(base, 'home')).toHaveLength(3);
    expect(dogsOn(base, 'home')[0]).toBe(ids[0]);
    expect(dogsOn(base, 'focus')).toEqual([ids[0]]);
    expect(dogsOn(base, 'calendar')).toEqual([]);
  });
  it('a dog lives on up to 2 screens, a screen holds any number of dogs, the favourite always on Home', () => {
    let s = togglePlace(base, ids[5], 'calendar');
    s = togglePlace(s, ids[5], 'tasks');
    expect(placesOf(s, ids[5])).toEqual(['calendar', 'tasks']);
    expect(togglePlace(s, ids[5], 'planner')).toEqual(s); // a 3rd screen: no
    for (const id of ids.slice(1, 5)) s = togglePlace(s, id, 'calendar');
    expect(dogsOn(s, 'calendar')).toHaveLength(5); // no limit per screen
    expect(togglePlace(s, ids[0], 'home')).toEqual(s); // can't take the favourite off Home
    expect(dogsOn(s, 'home')[0]).toBe(ids[0]);
    s = togglePlace(s, ids[5], null); // Nowhere
    expect(placesOf(s, ids[5])).toEqual([]);
    expect(dogsOn(s, 'calendar')).toHaveLength(4);
  });
  it('choosing once keeps the default Home dogs where they were', () => {
    const before = dogsOn(base, 'home');
    const s = togglePlace(base, ids[5], 'calendar');
    expect(dogsOn(s, 'home')).toEqual(before.includes(ids[5]) ? dogsOn(s, 'home') : before);
  });
});

describe('holiday events', () => {
  it('runs Christmas, then New Year, and nothing outside them', () => {
    expect(activeEvent('2026-12-10')).toBe(null);
    expect(activeEvent('2026-12-11').id).toBe('xmas2026');
    expect(activeEvent('2026-12-26').id).toBe('xmas2026');
    expect(activeEvent('2026-12-27').id).toBe('ny2027');
    expect(activeEvent('2027-01-01').id).toBe('ny2027');
    expect(activeEvent('2027-01-02')).toBe(null);
    expect(eventDaysLeft(EVENTS[0], '2026-12-24')).toBe(2);
  });
  it('sessions and a plan give points during an event, not outside it', () => {
    let s = onSession(EMPTY, 'c1', '2026-12-15');
    s = onPlan(s, '2026-12-15');
    s = onPlan(s, '2026-12-15');
    expect(eventProgress(s, 'xmas2026').pts).toBe(30);
    expect(eventProgress(onSession(EMPTY, 'c2', '2026-12-01'), 'xmas2026').pts).toBe(0);
  });
  it('a step is claimed once it is unlocked, only once', () => {
    const s = { ...EMPTY, dogs: { 'pug-fawn': { copies: 0, level: 1 } }, events: { xmas2026: { pts: 150, got: [] } } };
    expect(claimEventStep(s, 'xmas2026', 5)).toBe(null);
    const dogStep = EVENTS[0].steps.findIndex((x) => x.dog === 'pug-santa');
    const r = claimEventStep(s, 'xmas2026', dogStep);
    expect(r.state.dogs['pug-santa']).toBeTruthy();
    expect(claimEventStep(r.state, 'xmas2026', dogStep)).toBe(null);
    const outfit = claimEventStep(s, 'xmas2026', 1);
    expect(outfit.state.outfits.owned).toContain('jinglebell');
    const coins = claimEventStep(s, 'xmas2026', 0);
    expect(coins.state.coins).toBe(50);
  });
  it('the Album shows holiday dogs only while their event is on, or once owned', () => {
    expect(albumDogs(EMPTY, '2026-12-01').length).toBe(42);
    expect(albumDogs(EMPTY, '2026-12-20').some((d) => d.id === 'pug-santa')).toBe(true);
    expect(albumDogs(EMPTY, '2026-12-20').some((d) => d.id === 'shiba-firework')).toBe(false);
    expect(albumDogs({ ...EMPTY, dogs: { 'pug-santa': { copies: 0, level: 1 } } }, '2027-02-01').length).toBe(43);
  });
  it('holiday dogs and outfits never come from chests or the shop', () => {
    for (let i = 0; i < 200; i++) {
      const r = openChest(addChest(EMPTY, 'epic', 'x'), 'epic');
      expect(DOGS.find((d) => d.id === r.dog)?.event).toBeFalsy();
    }
    for (let d = 1; d <= 28; d++) shopOffers(EMPTY, '2026-12-' + String(d).padStart(2, '0')).forEach((o) => expect(OUTFIT_BY_ID[o.id].event).toBeFalsy());
  });
});
