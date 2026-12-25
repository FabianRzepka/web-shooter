// Decorations that the computer sells once the rooms are bought. They stand in
// the hall, see baseScene.js. Only the gym also helps in raids: perksOf in
// skills.js adds its `bonus`. No DOM here.
import { progress } from "./ranks.js";
import { missing, spend } from "./vault.js";

export const decor = {
  neon: { name: "Neon sign", text: "Outpost 07 in lights on the back wall", level: 35, price: 300000, from: { powerCell: 3, wire: 4 } },
  gym: {
    name: "Gym corner",
    text: "+2 kg without slowdown and +5 stamina",
    level: 38,
    price: 400000,
    from: { weaponParts: 6 },
    bonus: { kg: 2, stamina: 5 },
  },
  bike: { name: "Motorcycle", text: "A road bike on its own stand", level: 41, price: 550000, from: { weaponParts: 8, oil: 6 } },
  statue: { name: "Golden operator", text: "You, twice as shiny", level: 50, price: 1500000, from: { bullion: 3 } },
};
export const readDecor = (saved) =>
  Object.keys(decor).filter((id) => Array.isArray(saved) && saved.includes(id));
// "owned", "level", "items", "credits" or "open".
export function decorState({ base, xp, credits, stash }, id) {
  const { level, price, from } = decor[id];
  return base.decor.includes(id)
    ? "owned"
    : progress(xp).level < level
      ? "level"
      : missing(stash, from)
        ? "items"
        : credits < price
          ? "credits"
          : "open";
}
export function buyDecor(account, id) {
  if (!Object.hasOwn(decor, id) || account.inRaid || decorState(account, id) !== "open")
    return false;
  account.credits -= decor[id].price;
  spend(account.stash, decor[id].from);
  account.base.decor.push(id);
  return true;
}
