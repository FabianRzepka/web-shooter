// Decorations that the computer sells once the rooms are bought. They stand in
// the hall and change nothing but the picture, see baseScene.js. No DOM here.
import { progress } from "./ranks.js";
import { missing, spend } from "./vault.js";

export const decor = {
  gym: { name: "Gym corner", text: "A punching bag, a bench and weights", level: 38, price: 400000, from: { weaponParts: 6 } },
  bike: { name: "Motorcycle", text: "A road bike on its own stand", level: 41, price: 550000, from: { weaponParts: 8, oil: 6 } },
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
