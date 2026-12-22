// Visual emphasis and damage totals belong to one target.
// Colours follow the Warzone scheme: white hit, blue armour, red kill.
// A headshot never changes the colour; it adds the outer echo ticks instead.
export function nextMarker(previous, target, head, kill, armorDamage = 0, damage = 0) {
  const continuing = target && previous?.target === target;
  const level = continuing
    ? Math.min(3, previous.level + 1)
    : 0;
  const kind = kill ? "kill" : armorDamage ? "armor" : "body";
  return {
    target: kill ? null : target,
    level,
    kind,
    head: Boolean(head),
    damage: (continuing ? previous.damage : 0) + damage,
    helmet: (continuing ? previous.helmet : 0) + (head ? armorDamage : 0),
    vest: (continuing ? previous.vest : 0) + (head ? 0 : armorDamage),
  };
}
