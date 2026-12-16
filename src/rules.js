export const exit = { x: 7, z: -36, r: 3.6 };
export const start = { x: -1, z: 32 };
export const arms = [
  {
    name: "Iskra",
    kind: "Automat",
    capacity: 30,
    delay: 0.116,
    power: 25,
    spread: 0.012,
    load: 1.55,
    kick: 0.016,
    bursts: 1,
  },
  {
    name: "Puls",
    kind: "Rozpraszacz",
    capacity: 6,
    delay: 0.71,
    power: 16,
    spread: 0.1,
    load: 1.95,
    kick: 0.06,
    bursts: 8,
  },
];
export const items = {
  core: { name: "Rdzeń zorzy", value: 400, icon: "gem", grade: "violet" },
  gear: { name: "Mikroukład", value: 140, icon: "chip", grade: "blue" },
  coin: { name: "Złoty żeton", value: 80, icon: "coin", grade: "gold" },
  med: { name: "Apteczka", icon: "med", grade: "green" },
  armor: { name: "Ogniwo tarczy", icon: "shield", grade: "blue" },
  energy: { name: "Ładunki Iskry", icon: "ammo", grade: "grey" },
  pulse: { name: "Ładunki Pulsu", icon: "ammo", grade: "grey" },
  prism: {
    name: "Pryzmat",
    icon: "prism",
    grade: "violet",
    slot: "focus",
    bonus: { spread: 0.65 },
    effect: "Rozrzut −35%",
  },
  flux: {
    name: "Moduł strumienia",
    icon: "flux",
    grade: "gold",
    slot: "flow",
    bonus: { load: 0.8 },
    effect: "Czas ładowania −20%",
  },
};
export function weapon(i, mods) {
  const stats = { ...arms[i] };
  for (const id of Object.values(mods[i]))
    for (const [k, v] of Object.entries(items[id].bonus)) stats[k] *= v;
  return stats;
}
export function fresh() {
  return {
    hp: 100,
    shield: 50,
    ammo: [30, 6],
    reserve: [120, 30],
    med: 2,
    armor: 0,
    bag: [],
    mods: [{}, {}],
    index: 0,
    kills: 0,
    time: 480,
    escape: 0,
  };
}
export const capacity = 8;
export function transfer(p, loot, i) {
  const id = loot[i],
    item = items[id];
  if (!item) return false;
  if (id === "energy") p.reserve[0] += 30;
  else if (id === "pulse") p.reserve[1] += 8;
  else if (id === "med" || id === "armor") p[id]++;
  else if (p.bag.length < capacity) p.bag.push(id);
  else return false;
  loot.splice(i, 1);
  return true;
}
export function equip(p, i) {
  const id = p.bag[i],
    slot = items[id]?.slot;
  if (!slot) return false;
  const m = p.mods[p.index],
    old = m[slot];
  m[slot] = id;
  p.bag.splice(i, 1, ...(old ? [old] : []));
  return true;
}
export function hurt(p, h) {
  const shield = Math.min(h, p.shield);
  p.shield -= shield;
  p.hp = Math.max(0, p.hp - h + shield);
}
export function tick(p, dt, distance) {
  p.time = Math.max(0, p.time - dt);
  p.escape = distance <= exit.r ? p.escape + dt : 0;
  if (p.hp <= 0) return "lost";
  if (!p.time) return "timeout";
  if (p.escape >= 4) return "won";
  return "play";
}
export function use(p, id) {
  const k = id === "med" ? "hp" : "shield",
    max = k === "hp" ? 100 : 50;
  if (!p[id] || p[k] === max) return false;
  p[k] = Math.min(max, p[k] + 50);
  p[id]--;
  return true;
}
export function value(p) {
  return p.bag.reduce((sum, id) => sum + (items[id].value || 0), 0);
}
