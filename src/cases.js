// Cases for the stash. Each one takes a few of its cells and holds many more, but
// only one kind of things. Two cases of a kind work as one large case. The rest of
// the game asks here what the player owns, so nothing gets lost in a case.
// No DOM here. base.js holds the size of the stash itself.
import { addStack, area, baseId, cargoLimit, count, items, limitedCargo, quickTypes, removeUnit, room, setColumns, STASH_COLUMNS } from "./rules.js";
import { progress } from "./ranks.js";

export const caseLimit = 2;
export const cases = {
  parts: { name: "Parts case", text: "Parts, chips and other valuables", sign: "gear", level: 20, price: 250000, from: { gear: 5 }, cells: 27, takes: 4 },
  supplies: { name: "Supply case", text: "Magazines, medical supplies, plates and attachments", sign: "med", level: 28, price: 250000, from: { cpu: 5 }, cells: 27, takes: 4 },
  guns: { name: "Weapon case", text: "Guns, vests, helmets and packs", sign: "spark", level: 36, price: 500000, from: { weaponParts: 8 }, cells: 54, takes: 6 },
};
const worn = ["helmet", "vest", "pack", "pouch", "melee"];
// Every item belongs to one kind of case.
export function caseOf(id) {
  const { gun, slot, stackBase, magBase } = items[id];
  if (gun != null || worn.includes(slot)) return "guns";
  return slot || stackBase || magBase || id === "repair" || quickTypes.includes(baseId(id)) ? "supplies" : "parts";
}
export const newCases = () => Object.fromEntries(Object.keys(cases).map((kind) => [kind, { owned: 0, items: [] }]));
// Items in a case that nobody owns come back as `lost`, for the stash.
export function readCases(saved) {
  const result = newCases(),
    lost = [];
  for (const kind of Object.keys(cases)) {
    const { owned, items: list } = saved?.[kind] ?? {},
      known = (Array.isArray(list) ? list : []).filter((id) => typeof id === "string" && Object.hasOwn(items, id));
    if (Number.isInteger(owned)) result[kind].owned = Math.max(0, Math.min(caseLimit, owned));
    for (const id of known) (result[kind].owned && caseOf(id) === kind ? result[kind].items : lost).push(id);
  }
  sizeCases(result);
  return { cases: result, lost };
}
export function sizeCases(all) {
  for (const kind of Object.keys(cases))
    limitedCargo(setColumns(all[kind].items, STASH_COLUMNS), all[kind].owned * cases[kind].cells);
  return all;
}
// Cells of the stash that the cases take.
export const caseCells = (account) =>
  Object.keys(cases).reduce((sum, kind) => sum + (account.cases?.[kind].owned ?? 0) * cases[kind].takes, 0);

// The stash and every owned case.
export const listsOf = ({ stash, cases: all }) => [
  stash,
  ...Object.keys(cases).filter((kind) => all?.[kind].owned).map((kind) => all[kind].items),
];
export const allItems = (account) => listsOf(account).flat();
export const held = (account, id) =>
  allItems(account).reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
export const missing = (account, from) => Object.entries(from).some(([id, n]) => held(account, id) < n);
// Take one unit out, false when there is none.
export function takeUnit(account, id) {
  for (const list of listsOf(account)) {
    const i = list.findIndex((x) => baseId(x) === id);
    if (i < 0) continue;
    removeUnit(list, i);
    return true;
  }
  return false;
}
export function spend(account, from) {
  for (const [id, n] of Object.entries(from)) for (let i = 0; i < n; i++) takeUnit(account, id);
}
// Put an item into its case, otherwise into the stash. False when both are full.
export function store(account, id) {
  const own = account.cases?.[caseOf(id)];
  return (own?.owned > 0 && addStack(own.items, id)) || addStack(account.stash, id);
}
// The same lists without touching the account, to try something out.
export function trialOf(account) {
  const copy = (list) => limitedCargo(setColumns([...list], STASH_COLUMNS), cargoLimit(list));
  return {
    stash: copy(account.stash),
    cases:
      account.cases &&
      Object.fromEntries(
        Object.entries(account.cases).map(([kind, { owned, items: list }]) => [kind, { owned, items: copy(list) }]),
      ),
  };
}
// Move what lies in the stash into the cases, as far as they have room.
export function fillCases(account) {
  if (!listsOf(account)[1]) return 0;
  let moved = 0;
  for (const id of [...account.stash].sort((a, b) => area(b) - area(a))) {
    const own = account.cases[caseOf(id)];
    if (!own.owned || !addStack(own.items, id)) continue;
    account.stash.splice(account.stash.indexOf(id), 1);
    moved++;
  }
  return moved;
}
// A case gives back what does not belong in it, never at the cost of an item.
export function sortOut(account) {
  const out = [];
  for (const kind of Object.keys(cases)) {
    const own = account.cases?.[kind];
    for (let i = own?.items.length ?? 0; i--; )
      if (caseOf(own.items[i]) !== kind) out.push(...own.items.splice(i, 1));
  }
  for (const id of out) if (!store(account, id)) account.stash.push(id);
  return out;
}
// Bring chosen things from the cases to the stash, for the Weapons tab.
export function bring(account, wanted) {
  for (const list of listsOf(account).slice(1))
    for (let i = list.length; i--; ) if (wanted(list[i])) account.stash.push(...list.splice(i, 1));
}

// "owned" with both cases, "level", "items", "credits", "full" when the stash has no
// place for the case, also after it took in what belongs there, or "open".
export function caseOffer(account, kind) {
  const { level, price, from, takes, cells } = cases[kind],
    { owned } = account.cases[kind];
  const state = () => {
    if (owned >= caseLimit) return "owned";
    if (progress(account.xp).level < level) return "level";
    if (missing(account, from)) return "items";
    if (account.credits < price) return "credits";
    const trial = trialOf(account);
    spend(trial, from);
    trial.cases[kind].owned++;
    limitedCargo(trial.cases[kind].items, (owned + 1) * cells);
    fillCases(trial);
    return room(trial.stash, [], cargoLimit(account.stash) - takes) ? "open" : "full";
  };
  return { owned, level, price, from, state: state() };
}
export function buyCase(account, kind) {
  if (!Object.hasOwn(cases, kind) || account.inRaid || caseOffer(account, kind).state !== "open") return false;
  const { price, from, takes } = cases[kind];
  account.credits -= price;
  spend(account, from);
  account.cases[kind].owned++;
  sizeCases(account.cases);
  fillCases(account);
  limitedCargo(account.stash, cargoLimit(account.stash) - takes);
  return true;
}
