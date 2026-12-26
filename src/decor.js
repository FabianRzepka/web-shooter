// Decorations that the computer sells once the rooms are bought. They stand in
// the hall, see baseScene.js. Each one has a small `bonus`: market.js reads `offers`
// and `marketMinutes`, missions.js `taskPay`. Only the gym helps in raids, perksOf
// in skills.js adds its values and never those of the others. A set at its bar adds
// more for a while, see training.js. No DOM here.
import { progress } from "./ranks.js";
import { missing, spend } from "./cases.js";

export const decor = {
  neon: {
    name: "Neon sign",
    text: "A fifth offer on the black market",
    level: 35,
    price: 300000,
    from: { powerCell: 3, wire: 4, gear: 5 },
    bonus: { offers: 1 },
  },
  gym: {
    name: "Gym corner",
    text: "+1 kg without slowdown and +3 stamina, more after a set",
    level: 20,
    price: 150000,
    from: { weaponParts: 3 },
    bonus: { kg: 1, stamina: 3 },
  },
  bike: {
    name: "Motorcycle",
    text: "The black market changes 30 minutes sooner",
    level: 41,
    price: 550000,
    from: { weaponParts: 8, oil: 6, cpu: 5 },
    bonus: { marketMinutes: 30 },
  },
  statue: {
    name: "Golden operator",
    text: "+10% credits from daily and weekly missions",
    level: 50,
    price: 1500000,
    from: { bullion: 3 },
    bonus: { taskPay: 0.1 },
  },
};
// Sum of one bonus over the decorations of this base.
export const decorBonus = ({ base }, name) =>
  (base?.decor ?? []).reduce((sum, id) => sum + (decor[id].bonus[name] ?? 0), 0);
export const readDecor = (saved) =>
  Object.keys(decor).filter((id) => Array.isArray(saved) && saved.includes(id));
// "owned", "level", "items", "credits" or "open".
export function decorState(account, id) {
  const { base, xp, credits } = account;
  const { level, price, from } = decor[id];
  return base.decor.includes(id)
    ? "owned"
    : progress(xp).level < level
      ? "level"
      : missing(account, from)
        ? "items"
        : credits < price
          ? "credits"
          : "open";
}
export function buyDecor(account, id) {
  if (!Object.hasOwn(decor, id) || account.inRaid || decorState(account, id) !== "open")
    return false;
  account.credits -= decor[id].price;
  spend(account, decor[id].from);
  account.base.decor.push(id);
  return true;
}
