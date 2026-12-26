// Bots aim like players: an aim error that settles the longer a fight lasts,
// the weapon's own spread, and climb that grows through a burst. Angles are
// one standard deviation in radians.
const rad = Math.PI / 180;
export function aimError(raider, engaged, round, gun, role) {
  const settle = Math.exp(-engaged / (raider ? 2 : 2.8));
  const scoped = role === "marksman";
  const steady = raider ? 0.45 : 0.7,
    opening = (raider ? 1.5 : 2.3) * (scoped ? 0.6 : 1);
  const climb = round * (gun.auto ? 0.24 : 0.14);
  // The spread of the bolt-action rifle belongs to a shot from the hip.
  const cone = scoped && gun.bolt ? 0.12 : 0.55;
  return (steady + opening * settle + climb) * rad + gun.spread * cone;
}
// Rifles fire short bursts; raiders hold the trigger a little longer.
export function burstSize(raider, gun, random = Math.random, role) {
  if (!gun.auto) return 1;
  if (role === "marksman") return random() < 0.4 ? 2 : 1;
  return raider ? 3 + Math.floor(random() * 3) : 2 + Math.floor(random() * 2);
}
export function burstPause(raider, sniper, random = Math.random) {
  if (sniper) return 3.5;
  return raider ? 0.55 + random() * 0.45 : 0.8 + random() * 0.6;
}
export function gauss(random = Math.random) {
  return (
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  );
}
// Where a bot aims on its target: raiders go for the head one time in five.
export function aimHeight(raider, sniper, random = Math.random) {
  if (sniper) return 1.16;
  return raider && random() < 0.2 ? 1.645 : 1.16;
}
