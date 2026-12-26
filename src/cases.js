// Cases for the stash. A case is an item that lies in the stash, takes a few of its
// cells and holds many more, but only one kind of things. The player puts things in
// and takes them out. The rest of the game asks here what the player owns, so a
// mission or an upgrade also finds what lies in a case.
// No DOM here. base.js holds the size of the stash itself.
import { addStack, area, baseId, cargoLimit, count, items, limitedCargo, quickTypes, removeUnit, setColumns, STASH_COLUMNS } from "./rules.js";
import { progress } from "./ranks.js";

export const caseLimit = 2;
// Cells of a case stand in rows of six, so its window fits beside the stash.
export const CASE_COLUMNS = 6;
export const cases = {
  parts: { item: "partsCase", name: "Parts case", text: "Parts, chips and other valuables", level: 20, price: 250000, from: { gear: 5 }, cells: 30 },
  supplies: { item: "supplyCase", name: "Supply case", text: "Magazines, medical supplies, plates and attachments", level: 28, price: 250000, from: { cpu: 5 }, cells: 30 },
  guns: { item: "weaponCase", name: "Weapon case", text: "Guns, vests, helmets and packs", level: 36, price: 500000, from: { weaponParts: 8 }, cells: 54 },
};
// The second case of a kind is an item of its own, so each keeps its own contents.
const idsOf = (kind) => [cases[kind].item, cases[kind].item + "2"];
const kinds = Object.fromEntries(Object.keys(cases).flatMap((kind) => idsOf(kind).map((id) => [id, kind])));
// "parts", "supplies" or "guns" for a case, undefined for any other item.
export const kindOf = (id) => (Object.hasOwn(kinds, id) ? kinds[id] : undefined);
const worn = ["helmet", "vest", "pack", "pouch", "melee"];
// Every item belongs to one kind of case.
export function caseOf(id) {
  const { gun, slot, stackBase, magBase } = items[id];
  if (gun != null || worn.includes(slot)) return "guns";
  return slot || stackBase || magBase || id === "repair" || quickTypes.includes(baseId(id)) ? "supplies" : "parts";
}
// The kind of a thing for the icons above the stash. Cases have none, they are
// always at hand in the whole view.
export function groupOf(id) {
  const { gun, slot, stackBase, magBase } = items[id];
  if (kindOf(id)) return "case";
  if (gun != null) return "guns";
  if (worn.includes(slot)) return "gear";
  if (slot) return "parts";
  return stackBase || magBase || quickTypes.includes(baseId(id)) ? "supplies" : "loot";
}
// Whether an item may lie in this case.
export const caseTakes = (box, id) => !!items[id] && !kindOf(id) && caseOf(id) === kindOf(box);
export const ownedOf = (account, kind) => idsOf(kind).filter((id) => account.cases?.[id]).length;
export const caseBox = (list = [], kind) => limitedCargo(setColumns(list, CASE_COLUMNS), cases[kind].cells);

// The cases of a saved profile, { id: [items] }. Every case has its item in the
// stash and the other way round. What does not belong in one comes back as `lost`.
export function readCases(saved, stash) {
  const result = {},
    lost = [],
    lists = {};
  for (const [kind, { cells }] of Object.entries(cases)) {
    const [first, second] = idsOf(kind),
      old = saved?.[kind];
    for (const id of [first, second])
      if (Array.isArray(saved?.[id])) lists[id] = [...saved[id]];
      else if (stash.includes(id)) lists[id] = [];
    // For a day the cases were tabs beside the stash, two of a kind with one list.
    if (Array.isArray(old?.items)) {
      if (old.owned > 0) lists[first] ??= [];
      if (old.owned > 1) lists[second] ??= [];
      const boxes = [first, second].filter((id) => lists[id]).map((id) => (lists[id] = caseBox(lists[id], kind)));
      for (const id of old.items)
        if (!Object.hasOwn(items, id) || !boxes.some((box) => addStack(box, id, cells))) lost.push(id);
    }
  }
  for (const [id, list] of Object.entries(lists)) {
    result[id] = caseBox([], kindOf(id));
    for (const x of list) (caseTakes(id, x) ? result[id] : lost).push(x);
  }
  for (let i = stash.length; i--; ) if (kindOf(stash[i]) && stash.indexOf(stash[i]) !== i) stash.splice(i, 1);
  for (const id of Object.keys(result)) if (!stash.includes(id)) stash.push(id);
  return { cases: result, lost: lost.filter((id) => typeof id === "string" && Object.hasOwn(items, id) && !kindOf(id)) };
}

// The stash and what lies in the cases.
export const listsOf = ({ stash, cases: all }) => [stash, ...Object.values(all ?? {})];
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
// Everything new lands in the stash itself. The player sorts it into the cases.
export const store = (account, id) => addStack(account.stash, id);
// The same lists without touching the account, to try something out.
export function trialOf(account) {
  const { stash, cases: all = {} } = account;
  return {
    stash: limitedCargo(setColumns([...stash], STASH_COLUMNS), cargoLimit(stash)),
    cases: Object.fromEntries(Object.entries(all).map(([id, list]) => [id, caseBox([...list], kindOf(id))])),
  };
}
// Move everything from the stash that belongs in this case, as far as it has room.
export function fillCase(account, box) {
  let moved = 0;
  for (const id of [...account.stash].sort((a, b) => area(b) - area(a))) {
    if (!caseTakes(box, id) || !addStack(account.cases[box], id)) continue;
    account.stash.splice(account.stash.indexOf(id), 1);
    moved++;
  }
  return moved;
}
// An exchange can leave something in a case that does not belong there. It goes to
// the stash, even a full one.
export function sortOut(account) {
  const out = [];
  for (const [box, list] of Object.entries(account.cases ?? {}))
    for (let i = list.length; i--; ) if (!caseTakes(box, list[i])) out.push(...list.splice(i, 1));
  for (const id of out) if (!store(account, id)) account.stash.push(id);
  return out;
}
// Bring chosen things from the cases to the stash, for the Weapons tab, and put
// what is left of them back afterwards. A gun may carry other parts by then.
export function bring(account, wanted) {
  const taken = [];
  for (const [box, list] of Object.entries(account.cases ?? {}))
    for (let i = list.length; i--; )
      if (wanted(list[i])) {
        taken.push([box, list[i]]);
        account.stash.push(...list.splice(i, 1));
      }
  return () => {
    for (const [box, id] of taken) {
      const { gun } = items[id],
        i = account.stash.findLastIndex((x) => x === id || (gun != null && items[x].gun === gun));
      if (i >= 0 && addStack(account.cases[box], account.stash[i])) account.stash.splice(i, 1);
    }
  };
}

// "owned" with both cases, "level", "items", "credits", "full" when the stash has no
// place for the case, or "open".
export function caseOffer(account, kind) {
  const { level, price, from, item } = cases[kind],
    owned = ownedOf(account, kind);
  const state = () => {
    if (owned >= caseLimit) return "owned";
    if (progress(account.xp).level < level) return "level";
    if (missing(account, from)) return "items";
    if (account.credits < price) return "credits";
    const trial = trialOf(account);
    spend(trial, from);
    return store(trial, item) ? "open" : "full";
  };
  return { owned, level, price, from, state: state() };
}
export function buyCase(account, kind) {
  if (!Object.hasOwn(cases, kind) || account.inRaid || caseOffer(account, kind).state !== "open") return false;
  const { price, from } = cases[kind],
    id = idsOf(kind).find((x) => !account.cases[x]);
  account.credits -= price;
  spend(account, from);
  account.cases[id] = caseBox([], kind);
  account.stash.push(id);
  return true;
}
