// Kit cards: a borrowed kit for one raid. A blue card comes every day, finished
// daily missions earn a violet one and weekly missions a gold one. The gun, its
// parts and everything worn go back after the raid. Supplies and whatever the
// player found are kept. The own kit waits in the base meanwhile, so a card
// saves the risk but never replaces the shop.
import { turnOf } from "./missions.js";
import { equipGun, fresh, items, looseSupplies, packedGun, stackId, stackLimit } from "./rules.js";

// `gun` comes with its attachments. Magazines fill the pouch. `earn` names the
// missions that all have to be finished for one card, and `limit` how many wait.
export const issues = [
  {
    id: "blue", name: "Blue", gun: "badger", mods: { optic: "reflex" },
    worn: { helmet: "lightHelmet", vest: "lightVest", pouch: "lightPouch", pack: "scout" },
    mags: ["badgerMag", "badgerMag"], supplies: { med: 1, bandage: 2, armor: 1 },
  },
  {
    id: "violet", name: "Violet", earn: "daily", limit: 3, gun: "spark", mods: { optic: "reflex", grip: "grip" },
    worn: { helmet: "helmet", vest: "vest", pouch: "lightPouch", pack: "pack" },
    mags: ["energy", "energy"], supplies: { med: 2, bandage: 2, armor: 2 },
  },
  {
    id: "gold", name: "Gold", earn: "weekly", limit: 2, gun: "ak", mods: { optic: "greenDot", grip: "grip", muzzle: "silencer" },
    worn: { helmet: "heavyHelmet", vest: "vest", pouch: "chestRig", pack: "pack" },
    mags: ["bigMag", "bigMag", "bigMag"], supplies: { med: 2, bandage: 2, armor: 1 },
  },
];
const cardOf = (id) => issues.find((x) => x.id === id);

// `day` is the day of the last blue card, the others are counted.
export const newPasses = () => ({ day: null, violet: 0, gold: 0 });
export function readPasses(saved) {
  const passes = newPasses();
  if (!saved || typeof saved !== "object") return passes;
  if (Number.isInteger(saved.day)) passes.day = saved.day;
  for (const { id, limit } of issues)
    if (limit && Number.isInteger(saved[id])) passes[id] = Math.min(limit, Math.max(0, saved[id]));
  return passes;
}
export function cardsLeft({ passes }, id, now = Date.now()) {
  return cardOf(id).earn ? passes[id] : Number(passes.day !== turnOf("daily", now));
}
export function useCard(account, id, now = Date.now()) {
  if (!cardsLeft(account, id, now)) return false;
  if (cardOf(id).earn) account.passes[id]--;
  else account.passes.day = turnOf("daily", now);
  return true;
}
// All missions of a day or a week are done. Returns the card, or null when no
// more of them can wait.
export function earnCard(account, kind) {
  const card = issues.find((x) => x.earn === kind);
  if (!card || !account.passes || account.passes[card.id] >= card.limit) return null;
  account.passes[card.id]++;
  return card;
}

// The operator fields of a card, in the shape of a saved kit.
export function issueKit(id) {
  const { gun, mods, worn, mags, supplies } = cardOf(id);
  const p = fresh();
  p.worn = { ...worn };
  equipGun(p, [packedGun(items[gun].gun, mods)], 0);
  p.mags = [...mags];
  return Object.assign(p, supplies);
}
// Everything an operator wears and holds, without the safe case, as items.
export function gearOf(p) {
  const guns = [p.primary, p.sidearm].filter((gun) => gun != null);
  return [
    ...guns.map((gun) => packedGun(gun, p.mods[gun])),
    ...Object.values(p.worn).filter(Boolean),
    ...p.mags,
    ...["med", "bandage", "armor", "frag", ...looseSupplies].flatMap((id) => {
      const size = items[id].stackBase ? stackLimit : 1,
        n = p[id] ?? 0;
      return Array.from({ length: Math.ceil(n / size) }, (_, i) =>
        size > 1 ? stackId(id, Math.min(size, n - i * size)) : id,
      );
    }),
    ...p.bag,
    ...(p.pockets ?? []),
  ];
}
// What stays with the player after a raid with a card. Every borrowed piece goes
// back wherever it is now, also a sight on another gun. One that was left behind
// in the raid is gone, and nobody asks for it.
export function keptOf(p) {
  const { gun, mods, worn } = cardOf(p.card),
    list = gearOf(p),
    type = items[gun].gun;
  const at = list.findIndex((id) => items[id].gun === type);
  // Its parts come off first, because found ones are kept.
  if (at >= 0) list.push(...Object.values(items[list.splice(at, 1)[0]].mods ?? {}));
  for (const part of Object.values(mods)) {
    const loose = list.indexOf(part);
    if (loose >= 0) {
      list.splice(loose, 1);
      continue;
    }
    const on = list.findIndex((id) => Object.values(items[id].mods ?? {}).includes(part));
    if (on < 0) continue;
    const { gun: other, mods: fitted } = items[list[on]];
    list[on] = packedGun(other, Object.fromEntries(Object.entries(fitted).filter(([, id]) => id !== part)));
  }
  for (const id of Object.values(worn)) {
    const i = list.findIndex((x) => (items[x].base ?? x) === id);
    if (i >= 0) list.splice(i, 1);
  }
  return list;
}

const nameOf = (x) => items[x].name;
export function issueText(id) {
  const { gun, mods, worn, mags, supplies } = cardOf(id);
  const some = (x, n) => (n > 1 ? n + "× " : "") + nameOf(x);
  return [
    [gun, ...Object.values(mods)].map(nameOf).join(" + "),
    ...Object.values(worn).map(nameOf),
    some(mags[0], mags.length),
    ...Object.entries(supplies).map(([x, n]) => some(x, n)),
  ].join(", ");
}
// Where the next card comes from.
export function sourceText(id) {
  const { name, earn, limit } = cardOf(id);
  return earn
    ? `Finish all three ${earn} missions to earn a ${name} card. Up to ${limit} of them can wait.`
    : "A new Blue card comes every day at midnight.";
}
// The line under the daily and weekly missions.
export function passText(account, kind) {
  const { id, name, limit } = issues.find((x) => x.earn === kind);
  return `All three: ${name} kit card · You have ${account.passes[id]} of ${limit}`;
}
// What a kit shows on its card, always in the same eight places: [item, amount].
const shown = (p) => [
  ...["helmet", "vest", "pouch", "pack"].map((slot) => p.worn[slot] && [items[p.worn[slot]].base ?? p.worn[slot], 1]),
  p.mags.length && [items[p.mags[0]].stackBase ?? items[p.mags[0]].magBase ?? p.mags[0], p.mags.length],
  ...["med", "bandage", "armor"].map((id) => p[id] && [id, p[id]]),
];
function face(p) {
  const gun = p.primary ?? p.sidearm;
  if (gun == null) return '<span class="kitGun"></span><b>No gun</b>';
  const id = packedGun(gun, p.mods[gun]),
    parts = Object.values(p.mods[gun] ?? {}).filter(Boolean).map(nameOf).join(", ");
  return (
    `<span class="kitGun" data-product="${id}"><i></i></span>` +
    `<b>${nameOf(packedGun(gun, {}))}<small>${parts}</small></b>`
  );
}
const tiles = (p) =>
  '<span class="kitItems">' +
  shown(p)
    .map((tile) =>
      tile
        ? `<span class="${items[tile[0]].grade}" data-product="${tile[0]}" title="${nameOf(tile[0])}"><i></i>` +
          (tile[1] > 1 ? `<em>${tile[1]}</em>` : "") + "</span>"
        : "<span></span>",
    )
    .join("") +
  "</span>";
// One card of the menu or the map. A card that is not there can still be
// pressed and tells where it comes from.
function kitCard(account, { id, name, earn }, attributes, now) {
  const left = cardsLeft(account, id, now),
    note = earn ? (left ? "× " + left : `3 ${earn} missions`) : left ? "Free today" : "Tomorrow",
    p = issueKit(id);
  return (
    `<button class="kitCard ${id}" ${attributes}${left ? "" : " data-none"} aria-label="${name} kit card, ${note}: ${issueText(id)}">` +
    `<span class="kitTop"><strong>${name}</strong><small>${note}</small></span>${face(p)}${tiles(p)}</button>`
  );
}
// The cards of the main menu.
export const menuCards = (account, now = Date.now()) =>
  issues.map((card) => kitCard(account, card, `data-lend="${card.id}"`, now)).join("");
// The choice below the mission map. `own` is the operator with the own kit and
// `chosen` a card, or null for the own kit.
export const issuePicker = (account, chosen, own, now = Date.now()) =>
  `<button class="kitCard" data-issue="" aria-pressed="${!chosen}">` +
  `<span class="kitTop"><strong>My kit</strong><small>Lost if you die</small></span>${face(own)}${tiles(own)}</button>` +
  issues
    .map((card) => kitCard(account, card, `data-issue="${card.id}" aria-pressed="${card.id === chosen}"`, now))
    .join("");
