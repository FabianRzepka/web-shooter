import { perk, supplyError, use } from "./rules.js";

// No inventory changes until the final simulation step. Dropping this action cancels it.
const paces = { med: "care", bandage: "care", antibiotics: "care", energyDrink: "care", surgicalKit: "care", armor: "plate" };
export function beginSupply(p, id, list = null, index = -1, container = null) {
  const error = supplyError(p, id, list, index);
  if (error) return { error };
  return {
    id,
    list,
    index,
    container,
    elapsed: 0,
    duration:
      { med: 3, armor: 2, bandage: 2, antibiotics: 2.5, surgicalKit: 5, energyDrink: 1.6, repair: 6 }[id] *
      (paces[id] ? perk(p, paces[id]) : 1),
  };
}

export function tickSupply(p, action, dt, near) {
  if (
    action.done ||
    action.error ||
    p.hp <= 0 ||
    (action.list &&
      (action.container
        ? action.list !== action.container.loot
        : ![p.bag, p.pockets].includes(action.list))) ||
    (action.container && action.container !== near)
  ) {
    action.done = true;
    return "cancelled";
  }
  action.elapsed = Math.min(action.duration, action.elapsed + dt);
  if (action.elapsed + 1e-8 < action.duration) return "active";
  action.done = true;
  return use(p, action.id, action.list, action.index)
    ? "complete"
    : "cancelled";
}
