export const exit = { x: 7, z: -36, r: 3.6 };
export const start = { x: -1, z: 32 };
export const arms = [
  {
    name: "Iskra M-4",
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
  helmet: {
    name: "Hełm K-2",
    icon: "helmet",
    grade: "blue",
    slot: "helmet",
    effect: "Ochrona +10%",
  },
  vest: {
    name: "Kamizelka",
    icon: "vest",
    grade: "green",
    slot: "vest",
    effect: "Ochrona +20%",
  },
  pack: {
    name: "Plecak polowy",
    icon: "pack",
    grade: "gold",
    slot: "pack",
    effect: "+6 miejsc",
  },
  reflex: {
    name: "Kolimator",
    icon: "optic",
    grade: "green",
    slot: "optic",
    effect: "Zoom ×1,8",
    bonus: { zoom: 1.8 },
  },
  scope: {
    name: "Optyka ×2,5",
    icon: "scope",
    grade: "violet",
    slot: "optic",
    effect: "Zoom ×2,5",
    bonus: { zoom: 2.5 },
  },
  silencer: {
    name: "Tłumik Echo",
    icon: "silencer",
    grade: "blue",
    slot: "muzzle",
    effect: "Hałas −60%",
    bonus: { noise: 0.4 },
  },
  grip: {
    name: "Chwyt pionowy",
    icon: "grip",
    grade: "gold",
    slot: "grip",
    effect: "Odrzut −30%",
    bonus: { kick: 0.7 },
  },
  angle: {
    name: "Chwyt kątowy",
    icon: "angle",
    grade: "blue",
    slot: "grip",
    effect: "Rozrzut −25%",
    bonus: { spread: 0.75 },
  },
};
export const clothing = ["helmet", "vest", "pack"];
export const mounts = ["optic", "grip", "muzzle"];
export const slotNames = {
  helmet: "Hełm",
  vest: "Kamizelka",
  pack: "Plecak",
  optic: "Celownik",
  grip: "Chwyt",
  muzzle: "Tłumik",
};
export function weapon(i, mods) {
  const stats = { ...arms[i], noise: 1, zoom: 1.44 };
  for (const id of Object.values(mods[i])) {
    for (const [k, v] of Object.entries(items[id].bonus)) {
      if (k === "zoom") stats.zoom = v;
      else stats[k] *= v;
    }
  }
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
    worn: {},
    mods: [{}, {}],
    index: 0,
    kills: 0,
    time: 480,
    escape: 0,
  };
}
export const capacity = (p) => (p.worn.pack ? 12 : 6);
export function transfer(p, loot, i) {
  const id = loot[i],
    item = items[id];
  if (!item) return false;
  if (id === "energy") p.reserve[0] += 30;
  else if (id === "pulse") p.reserve[1] += 8;
  else if (id === "med" || id === "armor") p[id]++;
  else if (p.bag.length < capacity(p)) p.bag.push(id);
  else return false;
  loot.splice(i, 1);
  return true;
}
export function loadout(p, slot) {
  return clothing.includes(slot) ? p.worn : p.mods[p.index];
}
export function equip(p, i, source = p.bag) {
  const id = source[i],
    slot = items[id]?.slot;
  if (!slot) return false;
  const set = loadout(p, slot),
    previous = set[slot];
  set[slot] = id;
  source.splice(i, 1, ...(previous ? [previous] : []));
  return true;
}
export function takeOff(p, slot, destination = p.bag) {
  const set = loadout(p, slot);
  if (!set[slot]) return false;
  const limit = slot === "pack" ? 6 : capacity(p);
  if (p.bag.length + Number(destination === p.bag) > limit) return false;
  destination.push(set[slot]);
  delete set[slot];
  return true;
}
export function protection(p) {
  return (p.worn.helmet ? 10 : 0) + (p.worn.vest ? 20 : 0);
}
export function hurt(p, h) {
  const shield = Math.min(h, p.shield);
  p.shield -= shield;
  p.hp = Math.max(
    0,
    p.hp - Math.round((h - shield) * (1 - protection(p) / 100)),
  );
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
