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
    penetration: 70,
    adsSpread: 0.05 * rad,
  },
  profile(
    "Ember K7",
    "Rifle",
    30,
    500,
    30,
    0.72,
    0.31,
    3.8,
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
export const plateHP = 25;
function carrier(base, name, plates, grade) {
  const hp = plates * plateHP;
  return {
    base,
    name,
    plates,
    hp,
    durability: 100,
    icon: "vest",
    slot: "vest",
    grade,
    effect: "Torso · " + plates + (plates === 1 ? " plate" : " plates"),
  };
}
function helmet(base, name, hp, reduction, grade) {
  return {
    base,
    name,
    hp,
    reduction,
    grade,
    icon: "helmet",
    slot: "helmet",
    durability: 100,
    effect:
      "Head · " +
      reduction +
      "% headshot bonus reduction · " +
      hp +
      " HP" +
      (base === "heavyHelmet" ? " · Stops Ridge above 50%" : ""),
  };
}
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
  bandage: {
    name: "Bandage",
    effect: "Stops bleeding",
    icon: "bandage",
    grade: "green",
  },
  repair: {
    name: "Repair kit",
    effect: "Fully repairs equipped helmet · Right-click to use",
    icon: "repair",
    grade: "blue",
    width: 2,
  },
  med: { name: "Medkit", effect: "+50 health", icon: "med", grade: "green" },
  armor: {
    name: "Plate",
    effect: "Blocks one regular torso hit · Requires a vest",
    icon: "plate",
    grade: "grey",
  },
  energy: {
    name: "Rifle mag",
    effect: "Spark AR · Ember K7",
    icon: "ammo",
    grade: "grey",
  },
  ridge: {
    name: "Sniper mag",
    effect: "Ridge S1",
    icon: "ammo",
    grade: "blue",
  },
  pulse: { name: "Pistol mag", effect: "Kite P9", icon: "ammo", grade: "grey" },
  lightHelmet: helmet("lightHelmet", "K-1 helmet", 50, 30, "green"),
  helmet: helmet("helmet", "K-2 helmet", 75, 65, "blue"),
  heavyHelmet: helmet("heavyHelmet", "K-3 helmet", 100, 95, "violet"),
  vest: carrier("vest", "Heavy vest", 3, "blue"),
  basicVest: carrier("basicVest", "Basic vest", 1, "grey"),
  lightVest: carrier("lightVest", "Light vest", 2, "green"),
  scout: {
    name: "Scout pack",
    icon: "pack",
    grade: "green",
    slot: "pack",
    cells: 12,
    effect: "+6 slots · 12 total",
  },
  pack: {
    cells: 24,
    name: "Field pack",
    icon: "pack",
    grade: "gold",
    slot: "pack",
    effect: "+18 slots · 24 total",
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
// Keep ids self-contained so equipment retains wear through transfers and saves.
for (const base of ["lightHelmet", "helmet", "heavyHelmet"]) {
  const data = items[base];
  for (let hp = 1; hp < data.hp; hp++) {
    const durability = Math.round((100 * hp) / data.hp);
    items[base + "HP" + hp] = {
      ...data,
      hp,
      durability,
      name: data.name + " • " + durability + "%",
    };
  }
}
for (const durability of [75, 50, 25]) {
  items["helmet" + durability] = {
    ...items.helmet,
    hp: Math.round((items.helmet.hp * durability) / 100),
    durability,
  };
}
export function vestId(base, hp, durability = 100) {
  const charge = Math.max(
    0,
    Math.min(items[base].hp, Math.ceil(hp / plateHP) * plateHP),
  );
  const id =
    base +
    (charge === items[base].hp ? "" : "HP" + charge) +
    (durability === 100 ? "" : "D" + durability);
  if (!items[id]) items[id] = { ...items[base], hp: charge, durability };
  return id;
}
for (const base of ["vest", "lightVest", "basicVest"]) {
  for (let hp = 0; hp < items[base].hp; hp += plateHP) vestId(base, hp);
}
// Recreate only the worn carriers present in the save.
export function restoreVest(id) {
  const match =
    /^(vest|lightVest|basicVest)(?:HP(\d{1,2}))?(?:D([1-9]\d?))?$/.exec(id);
  if (!match) return id;
  return vestId(
    match[1],
    Number(match[2] ?? items[match[1]].hp),
    Number(match[3] ?? 100),
  );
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
    ammo: arms.map(() => 0),
    issued: arms.map(() => false),
    primary: null,
    sidearm: null,
    stamina: 100,
    recovery: 0,
    exhausted: false,
    reserve: [0, 0, 0],
    bandage: 0,
    quickSlots: [...quickItems],
    recentHits: [],
    bleeding: false,
    bleedTime: 0,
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
export const capacity = (p) => items[p.worn.pack]?.cells ?? 6;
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
export const magazines = ["energy", "pulse", "ridge"];
export const stackLimit = 5;
export const quickItems = ["med", "armor", "bandage"];
export const baseId = (id) => items[id]?.stackBase ?? id;
export const count = (id) => items[id]?.count ?? 1;
export const stackId = (id, n) => (n === 1 ? baseId(id) : baseId(id) + "~" + n);
for (const id of [...magazines, ...quickItems]) {
  items[id].stackBase = id;
  for (let n = 2; n <= stackLimit; n++)
    items[stackId(id, n)] = { ...items[id], count: n };
}
export function addStack(list, id, limit = Infinity) {
  const base = baseId(id);
  let left = count(id);
  if (items[id].stackBase) {
    const room = list.reduce(
      (n, x) => n + (baseId(x) === base ? stackLimit - count(x) : 0),
      0,
    );
    if (room < left && used(list) >= limit) return false;
    for (let i = 0; i < list.length && left; i++) {
      if (baseId(list[i]) !== base) continue;
      const n = Math.min(left, stackLimit - count(list[i]));
      list[i] = stackId(id, count(list[i]) + n);
      left -= n;
    }
  }
  if (!left) return true;
  if (used(list) + width(id) > limit) return false;
  list.push(stackId(id, left));
  return true;
}
export function removeUnit(list, i) {
  const id = list[i];
  if (count(id) > 1) list[i] = stackId(id, count(id) - 1);
  else list.splice(i, 1);
}
export function spare(p, i = p.index) {
  const pool = ammoPool(i),
    id = magazines[pool];
  return (
    p.reserve[pool] +
    p.bag.reduce(
      (n, x) => n + (baseId(x) === id ? count(x) * arms[i].capacity : 0),
      0,
    )
  );
}
export function reloadMagazine(p) {
  const i = p.index,
    pool = ammoPool(i),
    cap = arms[i].capacity;
  if (p.ammo[i] >= cap) return false;
  const j = p.bag.findIndex((x) => baseId(x) === magazines[pool]);
  if (j >= 0) {
    removeUnit(p.bag, j);
    p.ammo[i] = cap;
    return true;
  }
  // Range and leftover rounds from pre-magazine saves.
  const n = Math.min(cap - p.ammo[i], p.reserve[pool]);
  p.ammo[i] += n;
  p.reserve[pool] -= n;
  return n > 0;
}
export function assignQuick(p, id, target) {
  const slots = p.quickSlots,
    from = slots.indexOf(baseId(id)),
    to = slots.indexOf(target);
  if (from < 0 || to < 0) return false;
  [slots[from], slots[to]] = [slots[to], slots[from]];
  return true;
}
export function transfer(p, loot, i) {
  const id = loot[i],
    base = baseId(id);
  if (!items[id]) return false;
  if (quickItems.includes(base)) p[base] += count(id);
  else if (!addStack(p.bag, id, capacity(p))) return false;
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
  if (slot === "pack" && used(p.bag) > items[id].cells) return false;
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
  return slot ? (items[p.worn[slot]]?.hp ?? 0) : 0;
}
// Incoming damage already includes distance and leg modifiers. Helmets reduce only the extra headshot damage.
export function hurt(p, h, zone = "body", type = 0) {
  const power = Math.round(h),
    penetration = arms[type]?.penetration ?? 0;
  let armorDamage = 0,
    damage = power,
    broken = false,
    slot;
  if (zone === "head") {
    const hat = items[p.worn.helmet];
    if (!hat) damage = power * 2;
    else {
      slot = "helmet";

      if (penetration) {
        const stops = hat.base === "heavyHelmet" && hat.durability > 50;
        damage = stops ? Math.round((power * penetration) / 100) : power * 2;
        armorDamage = hat.hp;
      } else {
        const bonus = Math.round((power * (100 - hat.reduction)) / 100);
        damage = power * 2 - Math.min(hat.hp, power - bonus);
        // Impact wear is independent of the amount of damage prevented.
        armorDamage = Math.min(hat.hp, Math.round(power * 1.1));
      }
      broken = armorDamage === hat.hp;
      if (broken) delete p.worn.helmet;
      else if (armorDamage)
        p.worn.helmet = hat.base + "HP" + (hat.hp - armorDamage);
    }
  } else if (zone === "body" && protection(p)) {
    slot = "vest";
    const vest = items[p.worn.vest];
    const absorbed = penetration
      ? Math.min(vest.hp, Math.round((power * (100 - penetration)) / 100))
      : power;
    damage -= absorbed;
    const hp = penetration ? 0 : vest.hp - plateHP;
    armorDamage = vest.hp - hp;
    const condition = vest.durability - Math.ceil(armorDamage / 5);
    broken = !hp || condition <= 0;
    if (condition <= 0) delete p.worn.vest;
    else p.worn.vest = vestId(vest.base, hp, condition);
  }
  p.hp = Math.max(0, p.hp - damage);
  if (p.recentHits && !p.bleeding && p.hp > 0 && damage > 0 && arms[type]) {
    p.recentHits = p.recentHits.filter((hit) => hit.time - p.time <= 4);
    p.recentHits.push({ time: p.time, damage });
    const burst =
      p.recentHits.length >= 3 &&
      p.recentHits.reduce((sum, hit) => sum + hit.damage, 0) >= 20;
    if (burst || (penetration && (zone === "body" || zone === "legs"))) {
      p.bleeding = true;
      p.recentHits = [];
    }
  }
  return slot ? { damage, armorDamage, broken, slot } : { damage, broken };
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
  if (p.bleeding) {
    p.bleedTime += dt;
    const seconds = Math.floor(p.bleedTime + 1e-8);
    p.bleedTime -= seconds;
    p.hp = Math.max(0, p.hp - seconds);
  }
  p.time = Math.max(0, p.time - dt);
  p.escape = distance <= exit.r ? p.escape + dt : 0;
  if (p.hp <= 0) return "lost";
  if (!p.time) return "timeout";
  if (p.escape >= 4) return "won";
  return "play";
}
export function supplyError(p, id, list, index) {
  if (id === "repair") {
    if (list?.[index] !== id) return "No repair kit";
    const hat = items[p.worn.helmet];
    if (!hat) return "Equip a helmet first";
    return hat.durability === 100 ? "Helmet already repaired" : "";
  }
  if (!quickItems.includes(id) || (list ? baseId(list[index]) !== id : !p[id]))
    return "No supplies left";
  if (id === "bandage") return p.bleeding ? "" : "No bleeding";
  if (id === "med") return p.hp >= 100 ? "Health full" : "";
  const vest = items[p.worn.vest];
  if (!vest) return "Equip a vest first";
  return vest.hp >= items[vest.base].hp ? "Armor full" : "";
}
export function use(p, id, list, index) {
  if (supplyError(p, id, list, index)) return false;
  if (id === "med") p.hp = Math.min(100, p.hp + 50);
  else if (id === "repair") p.worn.helmet = items[p.worn.helmet].base;
  else if (id === "bandage") {
    p.bleeding = false;
    p.bleedTime = 0;
  } else {
    const vest = items[p.worn.vest];
    p.worn.vest = vestId(vest.base, vest.hp + plateHP, vest.durability);
  }
  if (list) removeUnit(list, index);
  else p[id]--;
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
  bandage: 0.08,
  repair: 0.8,
  med: 0.45,
  armor: 0.56,
  lightHelmet: 0.9,
  heavyHelmet: 1.6,
  helmet: 1.2,
  basicVest: 1.3,
  lightVest: 2.1,
  vest: 3.4,
  scout: 0.55,
  pack: 1.1,
  core: 0.9,
  coin: 0.08,
  gear: 0.23,
  scope: 0.46,
  energy: 0.45,
  ridge: 0.15,
  pulse: 0.14,
};
export const weightLimit = 35;
const prices = {
  spark: 640,
  ak: 780,
  summit: 1100,
  kite: 210,
  bandage: 30,
  repair: 120,
  med: 65,
  armor: 85,
  lightHelmet: 160,
  heavyHelmet: 480,
  helmet: 280,
  basicVest: 135,
  lightVest: 235,
  vest: 390,
  scout: 150,
  pack: 320,
  reflex: 165,
  grip: 90,
  angle: 95,
  scope: 230,
  silencer: 195,
  energy: 75,
  pulse: 30,
  ridge: 20,
};
export function itemInfo(id) {
  const data = items[id],
    base = data.base ?? data.stackBase ?? (data.durability ? data.slot : id);
  let mass = (kg[base] ?? 0.22) * count(id);
  let price =
    ((data.value ?? prices[base] ?? 0) * count(id) * (data.durability ?? 100)) /
    100;
  if (data.plates) {
    const missing = data.plates - Math.ceil(data.hp / plateHP);
    mass -= missing * kg.armor;
    price =
      ((prices[base] - data.plates * prices.armor) * data.durability) / 100 +
      (data.plates - missing) * prices.armor;
  }
  for (const part of Object.values(data.mods ?? {})) {
    const x = itemInfo(part);
    mass += x.mass;
    price += x.price;
  }
  return { mass, price: Math.round(price) };
}
export function weight(p) {
  const ids = [
    ...p.bag,
    ...Object.values(p.worn),
    ...p.mods.flatMap((m) => Object.values(m)),
    gunIds[p.primary],
    gunIds[p.sidearm],
  ];
  return (
    ids.filter(Boolean).reduce((n, id) => n + itemInfo(id).mass, 0) +
    p.bandage * kg.bandage +
    p.med * kg.med +
    p.armor * kg.armor +
    p.ammo[3] * 0.015 +
    p.reserve.reduce(
      (sum, n, i) => sum + (n + p.ammo[i]) * [0.015, 0.012, 0.03][i],
      0,
    )
  );
}
