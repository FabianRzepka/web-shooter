// The difficulty of a raid, chosen on the mission map. Higher ones open with the
// account level. No DOM here, so the rules can run in tests.
import { locationAt, locations } from "./locations.js";
import { items, packedGun } from "./rules.js";

// `level` opens the difficulty. `guards` is the share of guards, reinforcements
// included, and `rivals` the number of raiders. `ease` weakens the bots against
// the player, see roles.js. `camper` is the chance of a raider at the exit,
// `frags` scales the bots with a grenade and `focus` adds to the chance of a
// good burst. `missing` is the chance that a valuable is
// not there, `extra` that a container holds one more find. A `basic` raid has no
// violet or gold finds and nothing that leads to them: the safe, the sealed room,
// the supply drop and the gold zone. `bars` fills the two ratings of the map.
export const difficulties = [
  {
    id: "easy", name: "Easy", level: 1,
    guards: 0.65, rivals: 2, ease: 0.6, camper: 0, frags: 0, focus: 0,
    missing: 0.25, extra: 0, basic: true,
    danger: "Low", loot: "Poor", bars: [1, 2],
    note: "Fewer and weaker bots without grenades. Everyday loot for the first missions.",
  },
  {
    id: "normal", name: "Normal", level: 3,
    guards: 1, rivals: 3, ease: 0, camper: 0.25, frags: 1, focus: 0,
    missing: 0, extra: 0,
    danger: "Moderate", loot: "High", bars: [3, 4],
    note: "All bots at full strength. Now and then a raider waits near the exit.",
  },
  {
    id: "hard", name: "Hard", level: 12,
    guards: 1, rivals: 3, ease: 0, camper: 0.6, frags: 1.8, focus: 0.1,
    missing: 0, extra: 0.3,
    danger: "High", loot: "Very high", bars: [5, 5],
    note: "Better shots, more grenades and often a raider near the exit. Some containers hold one more find.",
  },
];
export const normal = difficulties[1];
// Without a choice of their own, new players start on Easy up to this level.
export const easyUntil = 5;
export const isOpen = (difficulty, level) => level >= difficulty.level;
// The difficulty for a saved id. One that is still closed never comes back.
export function difficultyChoice(id, level) {
  const saved = difficulties.find((d) => d.id === id);
  if (saved && isOpen(saved, level)) return saved;
  return difficulties[level <= easyUntil ? 0 : 1];
}

// How many of `n` bots of one place take part. Nobody leaves a place empty.
export const strength = (n, share) => Math.max(1, Math.round(n * share));
// Which posts have a guard in this raid, as indices into the list of all posts.
export function drawGuards({ guards }, posts, rng = Math.random) {
  const on = new Set();
  for (const l of locations) {
    const own = posts.flatMap(([x, z], i) => (locationAt(x, z) === l ? [i] : []));
    for (let left = strength(own.length, guards); left > 0 && own.length; left--)
      on.add(own.splice(Math.floor(rng() * own.length), 1)[0]);
  }
  return on;
}
export const botCount = ({ guards, rivals }) => {
  const patrol = locations.reduce((sum, l) => sum + strength(l.posts.length, guards), 0);
  return { patrol, rivals, all: patrol + rivals };
};

const rank = (id) => difficulties.findIndex((d) => d.id === id);
// Does a raid on `id` count for something that asks for `asked`?
export const reaches = (id, asked) => !asked || rank(id) >= rank(asked);
// "Normal or Hard", "Hard only".
export function askText(asked) {
  const names = difficulties.slice(rank(asked)).map((d) => d.name);
  return names.length > 1 ? names.join(" or ") : names[0] + " only";
}
// Violet and gold items. Gold tokens are small change, and the first missions
// ask for them.
export const isRare = (id) =>
  (items[id].base ?? items[id].stackBase ?? id) !== "coin" &&
  ["violet", "gold"].includes(items[id].grade);
// Takes the rare finds away in place, rare parts on a gun as well.
export function plain(list, { basic }) {
  if (basic)
    for (let i = list.length; i--; ) {
      if (isRare(list[i])) {
        list.splice(i, 1);
        continue;
      }
      const { gun, mods } = items[list[i]];
      if (mods && Object.values(mods).some(isRare))
        list[i] = packedGun(gun, Object.fromEntries(Object.entries(mods).filter(([, id]) => !isRare(id))));
    }
  return list;
}
// Takes the share away in place, because a trunk keeps its size with the list.
// A container is never empty.
export function thin(list, tier, rng = Math.random) {
  const { missing } = tier;
  if (!plain(list, tier).length) list.push("wire");
  if (missing)
    for (let i = list.length; i-- && list.length > 1; )
      if (items[list[i]].value && rng() < missing) list.splice(i, 1);
  return list;
}

// What a raid offers besides its bots, shown below the choice.
export const difficultyPerks = ({ basic }, icon) =>
  ["Violet, gold items", "Barracks safe", "Supply drop", "Sealed room"]
    .map((name) =>
      basic
        ? `<li class="off">${icon("lock")}<span>${name}</span></li>`
        : `<li>${icon("check")}<span>${name}</span></li>`,
    )
    .join("");
// The choice on the mission map.
export const difficultyPicker = (chosen, level) =>
  difficulties
    .map((d) => {
      const open = isOpen(d, level);
      return (
        `<button data-difficulty="${d.id}" aria-pressed="${d === chosen}"${open ? "" : " disabled"}>` +
        `<strong>${d.name}</strong>${open ? "" : `<small>Level ${d.level}</small>`}</button>`
      );
    })
    .join("");
