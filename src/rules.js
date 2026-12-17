export const exit = { x: 7, z: -36, r: 3.6 };
export const start = { x: -1, z: 32 };
const rad = Math.PI / 180;
function profile(
  name,
  kind,
  capacity,
  rpm,
  power,
  spread,
  bloom,
  max,
  kick,
  load,
  pace,
  climb,
  returnSpeed,
) {
  return {
    name,
    kind,
    capacity,
    rpm,
    power,
    delay: 60 / rpm,
    spread: spread * rad,
    bloom: bloom * rad,
    max: max * rad,
    kick: kick * rad,
    riseCap: climb * rad,
    returnSpeed,
    load,
    pace,
    bursts: 1,
    auto: kind === "Rifle",
  };
}
export const arms = [
  profile(
    "Spark AR",
    "Rifle",
    30,
    600,
    23,
    0.5,
    0.15,
    2.5,
    0.35,
    1.55,
    400,
    2.45,
    10,
  ),
  profile(
    "Kite P9",
    "Pistol",
    12,
    400,
    18,
    0.8,
    0.25,
    3.5,
    0.6,
    1.15,
    250,
    1.2,
    14,
  ),
  {
    ...profile(
      "Ridge S1",
      "Single-shot sniper",
      1,
      45,
      90,
      4,
      0,
      4,
      2.5,
      60 / 45,
      700,
      3.5,
      7,
    ),
    adsSpread: 0.05 * rad,
  },
  profile(
    "Ember K7",
    "Rifle",
    30,
    500,
    28,
    0.6,
    0.2,
    3,
    0.5,
    1.8,
    350,
    3.55,
    8,
  ),
];
export const FISTS = arms.length;
export const gunIds = ["spark", "kite", "summit", "ak"];
export const ammoPool = (i) => (arms[i]?.auto ? 0 : i);
export const gunSlot = (i) => (i === 1 ? "sidearm" : "primary");
export const items = {
  ak: {
    name: arms[3].name,
    icon: "gun3",
    grade: "blue",
    width: 3,
    gun: 3,
    effect: "Primary • 3 cells",
  },
  kite: {
    name: "Kite P9",
    gun: 1,
    icon: "gun1",
    grade: "green",
    effect: "Sidearm",
  },
  spark: {
    name: "Spark AR",
    icon: "gun0",
    grade: "blue",
    width: 3,
    gun: 0,
    effect: "Primary • 3 cells",
  },
  summit: {
    name: "Ridge S1",
    icon: "gun2",
    grade: "violet",
    width: 3,
    gun: 2,
    effect: "Primary • 3 cells",
  },
  core: { name: "Aurora core", value: 400, icon: "gem", grade: "violet" },
  gear: { name: "Microchip", value: 140, icon: "chip", grade: "blue" },
  coin: { name: "Gold token", value: 80, icon: "coin", grade: "gold" },
  med: { name: "Medkit", icon: "med", grade: "green" },
  armor: { name: "Shield cell", icon: "shield", grade: "blue" },
  energy: { name: "Rifle ammo", icon: "ammo", grade: "grey" },
  ridge: { name: "Sniper ammo", icon: "ammo", grade: "blue" },
  pulse: { name: "Pistol ammo", icon: "ammo", grade: "grey" },
  helmet: {
    name: "K-2 helmet",
    icon: "helmet",
    grade: "blue",
    slot: "helmet",
    effect: "Head • 50 HP",
    durability: 100,
  },
  vest: {
    durability: 100,
    name: "Vest",
    icon: "vest",
    grade: "green",
    slot: "vest",
    effect: "Body • 75 HP",
  },
  pack: {
    name: "Field pack",
    icon: "pack",
    grade: "gold",
    slot: "pack",
    effect: "+6 slots",
  },
  reflex: {
    name: "Reflex sight",
    icon: "optic",
    grade: "green",
    slot: "optic",
    effect: "Zoom ×1.8",
    bonus: { zoom: 1.8 },
  },
  scope: {
    name: "Scope ×2.0",
    icon: "scope",
    grade: "violet",
    slot: "optic",
    effect: "Zoom ×2.0",
    bonus: { zoom: 2.0 },
  },
  silencer: {
    name: "Echo suppressor",
    icon: "silencer",
    grade: "blue",
    slot: "muzzle",
    effect: "Noise −24%",
    bonus: { noise: 0.76 },
  },
  grip: {
    name: "Vertical grip",
    icon: "grip",
    grade: "gold",
    slot: "grip",
    effect: "Recoil −12%",
    bonus: { kick: 0.88 },
  },
  angle: {
    name: "Angled grip",
    icon: "angle",
    grade: "blue",
    slot: "grip",
    effect: "Spread −10%",
    bonus: { spread: 0.9 },
  },
};
// Separate item ids keep wear intact through bag and container transfers.
for (const durability of [75, 50, 25]) {
  items["helmet" + durability] = {
    ...items.helmet,
    durability,
    name: "K-2 • " + durability + "%",
  };
}
const plates = { helmet: 50, vest: 75 };
for (const [slot, max] of Object.entries(plates)) {
  for (let hp = 1; hp < max; hp++) {
    const durability = Math.round((100 * hp) / max);
    items[slot + "HP" + hp] = {
      ...items[slot],
      hp,
      durability,
      name: items[slot].name + " • " + durability + "%",
    };
  }
}
export function durability(p, slot = "helmet") {
  return items[p.worn[slot]]?.durability ?? 0;
}
export function compatible(index, id) {
  const slot = items[id]?.slot;
  if (index === FISTS && mounts.includes(slot)) return false;
  if (index === 1) return slot !== "grip" && id !== "scope";
  if (index === 2) return slot !== "optic";
  return true;
}
export const clothing = ["helmet", "vest", "pack"];
export const mounts = ["optic", "grip", "muzzle"];
export const slotNames = {
  helmet: "Helmet",
  vest: "Vest",
  pack: "Backpack",
  optic: "Sight",
  grip: "Grip",
  muzzle: "Suppressor",
};
export function weapon(i, mods) {
  if (i === FISTS)
    return { name: "Fists", load: 1, spread: 0, zoom: 1, delay: 0.45 };
  const stats = { ...arms[i], noise: 1, zoom: i === 2 ? 3.5 : 1.44 };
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
    shield: 0,
    ammo: arms.map(() => 0),
    issued: arms.map(() => false),
    primary: null,
    sidearm: null,
    stamina: 100,
    recovery: 0,
    exhausted: false,
    reserve: [0, 0, 0],
    med: 0,
    armor: 0,
    bag: [],
    worn: {},
    mods: arms.map(() => ({})),
    index: FISTS,
    kills: 0,
    xp: 0,
    time: 480,
    escape: 0,
  };
}
export const capacity = (p) => (p.worn.pack ? 12 : 6);
export const width = (id) => items[id]?.width || 1;
export const used = (bag) => bag.reduce((sum, id) => sum + width(id), 0);

// Canonical variants survive JSON storage and duplicate models can carry different kits.
export function packedGun(i, mods) {
  return [gunIds[i], ...mounts.map((slot) => mods[slot]).filter(Boolean)].join(
    "+",
  );
}
for (const [i, base] of gunIds.entries()) {
  let variants = [{}];
  for (const slot of mounts) {
    const choices = Object.keys(items).filter(
      (id) => items[id].slot === slot && compatible(i, id),
    );
    variants = variants.flatMap((set) => [
      set,
      ...choices.map((id) => ({ ...set, [slot]: id })),
    ]);
  }
  for (const mods of variants.slice(1)) {
    const effect = Object.values(mods)
      .map((id) => items[id].name)
      .join(" · ");
    items[packedGun(i, mods)] = { ...items[base], base, mods, effect };
  }
}
export function swapMod(p, from, to, slot) {
  if (
    !mounts.includes(slot) ||
    from === to ||
    p[gunSlot(from)] !== from ||
    p[gunSlot(to)] !== to
  )
    return false;
  const a = p.mods[from][slot],
    b = p.mods[to][slot];
  if (!a || !compatible(to, a) || (b && !compatible(from, b))) return false;
  p.mods[to][slot] = a;
  if (b) p.mods[from][slot] = b;
  else delete p.mods[from][slot];
  return true;
}
export function equipGun(p, list, i) {
  const gun = items[list[i]]?.gun;
  if (gun == null) return false;
  const slot = gunSlot(gun),
    old = p[slot];
  const incoming = items[list[i]].mods;
  const returned = old == null ? [] : [packedGun(old, p.mods[old])];
  if (
    list === p.bag &&
    used(list) - width(list[i]) + used(returned) > capacity(p)
  )
    return false;
  list.splice(i, 1, ...returned);
  if (old != null) p.mods[old] = {};
  p.mods[gun] = { ...incoming };
  p[slot] = p.index = gun;
  // One magazine with the first pickup, never refill by toggling slots.
  if (!p.issued[gun]) {
    p.ammo[gun] = arms[gun].capacity;
    p.issued[gun] = true;
  }
  return true;
}
export function stowGun(p, slot, dst) {
  const gun = p[slot];
  if (!dst || gun == null || !gunIds[gun]) return false;
  const returned = [packedGun(gun, p.mods[gun])];
  if (dst === p.bag && used(dst) + used(returned) > capacity(p)) return false;
  dst.push(...returned);
  p.mods[gun] = {};
  p[slot] = null;
  if (p.index === gun) p.index = p.sidearm ?? p.primary ?? FISTS;
  return true;
}
export function transfer(p, loot, i) {
  const id = loot[i],
    item = items[id];
  if (!item) return false;
  if (id === "energy") p.reserve[0] += 30;
  else if (id === "pulse") p.reserve[1] += 12;
  else if (id === "ridge") p.reserve[2] += 4;
  else if (id === "med" || id === "armor") p[id]++;
  else if (used(p.bag) + width(id) <= capacity(p)) p.bag.push(id);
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
  if (!slot || !compatible(p.index, id)) return false;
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
  if (used(p.bag) + Number(destination === p.bag) > limit) return false;
  destination.push(set[slot]);
  delete set[slot];
  return true;
}
export function protection(p, zone = "body") {
  const slot = zone === "head" ? "helmet" : zone === "body" ? "vest" : null;
  return slot
    ? (items[p.worn[slot]]?.hp ??
        Math.round((durability(p, slot) * plates[slot]) / 100))
    : 0;
}
// The hit that breaks a plate is absorbed in full. Subsequent hits reach the shield.
export function hurt(p, h, zone = "body") {
  const before = protection(p, zone),
    damage = Math.round(h);
  if (before) {
    const slot = zone === "head" ? "helmet" : "vest";
    if (before <= damage) delete p.worn[slot];
    else p.worn[slot] = slot + "HP" + (before - damage);
    return { damage: Math.min(damage, before), broken: before <= damage, slot };
  }
  const shield = Math.min(damage, p.shield);
  p.shield -= shield;
  p.hp = Math.max(0, p.hp - (damage - shield));
  return { damage, broken: false };
}
export function staminaStep(p, dt, wantsSprint) {
  if (wantsSprint && !p.exhausted && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - 16 * dt);
    p.recovery = 0.95;
    p.exhausted = p.stamina === 0;
    return true;
  }
  const available = Math.max(0, dt - p.recovery);
  p.recovery = Math.max(0, p.recovery - dt);
  p.stamina = Math.min(100, p.stamina + 22 * available);
  if (p.stamina >= 30) p.exhausted = false;
  return false;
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

const kg = {
  spark: 3.2,
  ak: 3.6,
  summit: 4.7,
  kite: 0.91,
  med: 0.45,
  armor: 0.56,
  helmet: 1.2,
  vest: 3.4,
  pack: 1.1,
  core: 0.9,
  coin: 0.08,
  gear: 0.23,
  scope: 0.46,
  energy: 0.45,
  ridge: 0.12,
  pulse: 0.14,
};
export function weight(p) {
  const equipment = [
    ...p.bag.flatMap((id) =>
      items[id].mods
        ? [items[id].base, ...Object.values(items[id].mods)]
        : [id],
    ),
    ...Object.values(p.worn),
    ...p.mods.flatMap((m) => Object.values(m)),
    gunIds[p.primary],
    gunIds[p.sidearm],
  ];
  return (
    equipment
      .filter(Boolean)
      .reduce((sum, id) => sum + (kg[id] ?? kg[items[id].slot] ?? 0.22), 0) +
    p.med * kg.med +
    p.armor * kg.armor +
    p.ammo[3] * 0.015 +
    p.reserve.reduce(
      (sum, n, i) => sum + (n + p.ammo[i]) * [0.015, 0.012, 0.03][i],
      0,
    )
  );
}
