// The daily kit card: once a day the player may enter a raid with a borrowed kit
// instead of the own one. It never reaches the stash before the raid. Whoever
// gets out with it keeps it, and the own kit waits in the base either way.
import { progress } from "./ranks.js";
import { turnOf } from "./missions.js";
import { equipGun, fresh, items, looseSupplies, packedGun, stackId, stackLimit } from "./rules.js";

// `gun` comes with its attachments. Magazines fill the pouch.
export const issues = [
  {
    id: "light", name: "Light", level: 1, gun: "badger", mods: {},
    worn: { helmet: "lightHelmet", vest: "basicVest", pouch: "lightPouch", pack: "scout" },
    mags: ["badgerMag", "badgerMag"], supplies: { med: 1, bandage: 2 },
  },
  {
    id: "assault", name: "Assault", level: 8, gun: "spark", mods: { optic: "reflex" },
    worn: { helmet: "helmet", vest: "lightVest", pouch: "lightPouch", pack: "scout" },
    mags: ["energy", "energy"], supplies: { med: 2, bandage: 2, armor: 1 },
  },
  {
    id: "heavy", name: "Heavy", level: 16, gun: "ak", mods: { optic: "reflex", grip: "angle" },
    worn: { helmet: "helmet", vest: "vest", pouch: "lightPouch", pack: "scout" },
    mags: ["energy", "energy"], supplies: { med: 2, bandage: 2, armor: 2 },
  },
];
// The profile keeps the day of the last card. All cards share it.
export const readIssued = (day) => (Number.isInteger(day) ? day : null);
export const issuedToday = (account, now = Date.now()) =>
  account.issued != null && account.issued === turnOf("daily", now);
// "open", "level" or "used" until local midnight.
export function issueState(account, id, now = Date.now()) {
  const card = issues.find((x) => x.id === id);
  if (!card) return null;
  if (progress(account.xp).level < card.level) return "level";
  return issuedToday(account, now) ? "used" : "open";
}
// The operator fields of a card, in the shape of a saved kit.
export function issueKit(id) {
  const { gun, mods, worn, mags, supplies } = issues.find((x) => x.id === id);
  const p = fresh();
  p.worn = { ...worn };
  equipGun(p, [packedGun(items[gun].gun, mods)], 0);
  p.mags = [...mags];
  return Object.assign(p, supplies);
}
export function issueText(id) {
  const { gun, mods, worn, mags, supplies } = issues.find((x) => x.id === id),
    name = (x) => items[x].name;
  const some = (x, n) => (n > 1 ? n + "× " : "") + name(x);
  return [
    [gun, ...Object.values(mods)].map(name).join(" + "),
    ...Object.values(worn).map(name),
    some(mags[0], mags.length),
    ...Object.entries(supplies).map(([x, n]) => some(x, n)),
  ].join(", ");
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
// The choice on the mission map. `chosen` is a card or null for the own kit.
export const issuePicker = (account, chosen, now = Date.now()) =>
  `<button data-issue="" aria-pressed="${!chosen}"><strong>My kit</strong></button>` +
  issues
    .map(({ id, name, level }) => {
      const state = issueState(account, id, now);
      const note = { open: "Daily card", level: "Level " + level, used: "Tomorrow" }[state];
      return (
        `<button data-issue="${id}" aria-pressed="${id === chosen}"${state === "open" ? "" : " disabled"}>` +
        `<strong>${name}</strong><small>${note}</small></button>`
      );
    })
    .join("");
