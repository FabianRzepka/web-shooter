// TDM cards. A card makes one finished match count towards the level. Kills
// count towards the weapon skins with or without one. No DOM here, and callers pass the time, so tests set the clock.
import { gunIds } from "./rules.js";
import { credit } from "./ranks.js";
import { openSkins } from "./unlocks.js";

export const cardLimit = 3;
export const cardTime = 4 * 60 * 60 * 1000;
export const cardXP = { kill: 5, kills: 20, win: 50, other: 25 };

// `since` is when the current card started to return. It is null at the limit.
export const newCards = () => ({ count: cardLimit, since: null });
export function readCards(saved) {
  const count = saved?.count;
  if (!Number.isInteger(count) || count < 0) return newCards();
  return {
    count: Math.min(cardLimit, count),
    since: Number.isFinite(saved.since) ? saved.since : null,
  };
}
// Add the cards that came back, also while the game was closed.
export function refill(cards, now = Date.now()) {
  if (cards.count < cardLimit) {
    // A clock moved back restarts the wait instead of prolonging it.
    if (cards.since === null || cards.since > now) cards.since = now;
    const back = Math.floor((now - cards.since) / cardTime);
    cards.count = Math.min(cardLimit, cards.count + back);
    cards.since += back * cardTime;
  }
  if (cards.count >= cardLimit) cards.since = null;
  return cards;
}
export function nextCard(cards, now = Date.now()) {
  return refill(cards, now).since === null
    ? 0
    : cards.since + cardTime - now;
}
export function waitText(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000)),
    h = Math.floor(minutes / 60),
    m = minutes % 60;
  return [h && h + " h", m && m + " min"].filter(Boolean).join(" ");
}

// How the kills were made, per gun. The later skins ask for these.
export const newFeats = () => ({ heads: {}, raiders: {} });
export const readFeats = (saved) =>
  Object.fromEntries(
    Object.keys(newFeats()).map((on) => [on, readCounts(saved?.[on])]),
  );
// A counter per gun without anything a damaged save may hold.
export const readCounts = (saved) =>
  Object.fromEntries(
    gunIds
      .map((id) => [id, saved?.[id]])
      .filter(([, n]) => Number.isInteger(n) && n > 0),
  );

// Count a kill for the skins of the gun. Returns the skins it opened.
export function countKill(account, gun, { head, raider } = {}) {
  const id = gunIds[gun];
  if (!id) return [];
  const before = openSkins(account, gun);
  const add = (list) => (list[id] = (list[id] ?? 0) + 1);
  add(account.kills);
  if (head) add(account.feats.heads);
  if (raider) add(account.feats.raiders);
  return openSkins(account, gun)
    .filter((name) => !before.includes(name))
    .map((name) => ({ name, gun }));
}

// Settle a finished match. `guns` lists the weapon of each kill in order and
// `heads` whether it was a headshot.
// Every kill counts towards the skins. Without a card there is no experience
// and `earned` is null.
export function settleMatch(account, guns, won, now = Date.now(), heads = []) {
  const skins = guns.flatMap((gun, i) => countKill(account, gun, { head: heads[i] })),
    cards = refill(account.cards, now);
  if (!cards.count) return { earned: null, gained: 0, skins };
  if (cards.count-- === cardLimit) cards.since = now;
  const earned = {};
  for (let i = 0; i < Math.min(guns.length, cardXP.kills); i++)
    credit(earned, "kills", cardXP.kill);
  credit(earned, won ? "win" : "match", won ? cardXP.win : cardXP.other);
  const gained = Object.values(earned).reduce((n, { xp }) => n + xp, 0);
  account.xp = (account.xp ?? 0) + gained;
  return { earned, gained, skins };
}
