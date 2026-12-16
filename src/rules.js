export const exit = { x: 7, z: -36, r: 3.6 };
export const start = { x: -1, z: 32 };
export const arms = [
  {
    name: "Spark AR",
    kind: "Rifle",
    capacity: 30,
    delay: 0.116,
    power: 25,
    spread: 0.012,
    load: 1.55,
    kick: 0.016,
    bursts: 1,
  },
  {
    name: "Kite P9",
    kind: "Pistol",
    capacity: 12,
    delay: 0.22,
    power: 21,
    spread: 0.017,
    load: 1.15,
    kick: 0.018,
    bursts: 1,
  },
  {
    name: "Ridge S1",
    kind: "Single-shot sniper",
    capacity: 1,
    delay: 0.84,
    power: 110,
    spread: 0.003,
    load: 1.75,
    kick: 0.053,
    bursts: 1,
  },
];
export const FISTS = 3;
export const gunIds = ["spark", "kite", "summit"];
export const gunSlot = (i) => (i === 1 ? "sidearm" : "primary");
export const items = {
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
    effect: "Head −60%",
    durability: 100,
  },
  vest: {
    name: "Vest",
    icon: "vest",
    grade: "green",
    slot: "vest",
    effect: "Body −20%",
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
    effect: "Zoom ×1.65",
    bonus: { zoom: 1.65 },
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
export function durability(p) {
  return items[p.worn.helmet]?.durability ?? 0;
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
    ammo: [0, 0, 0],
    issued: [false, false, false],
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
    mods: [{}, {}, {}],
    index: FISTS,
    kills: 0,
    time: 480,
    escape: 0,
  };
}
export const capacity = (p) => (p.worn.pack ? 12 : 6);
export const width = (id) => items[id]?.width || 1;
export const used = (bag) => bag.reduce((sum, id) => sum + width(id), 0);

// Canonical variants survive JSON storage and duplicate models can carry different kits.
export function packedGun(i,mods){
 return [gunIds[i],...mounts.map(slot=>mods[slot]).filter(Boolean)].join("+");
}
for(const [i,base] of gunIds.entries()){
 let variants=[{}];
 for(const slot of mounts){
 const choices=Object.keys(items).filter(id=>items[id].slot===slot&&compatible(i,id));
 variants=variants.flatMap(set=>[set,...choices.map(id=>({...set,[slot]:id}))]);
 }
 for(const mods of variants.slice(1)){
   const effect=Object.values(mods).map(id=>items[id].name).join(" · ");
   items[packedGun(i,mods)]={...items[base],base,mods,effect};
 }
}
export function swapMod(p,from,to,slot){
 if(!mounts.includes(slot)||from===to||p[gunSlot(from)]!==from||p[gunSlot(to)]!==to)return false;
 const a=p.mods[from][slot],b=p.mods[to][slot];
 if(!a||!compatible(to,a)||(b&&!compatible(from,b)))return false;
 p.mods[to][slot]=a;
 if(b)p.mods[from][slot]=b;
 else delete p.mods[from][slot];
 return true;
}
export function equipGun(p, list, i) {
  const gun = items[list[i]]?.gun;
  if (gun == null) return false;
  const slot = gunSlot(gun),
    old = p[slot];
  const incoming=items[list[i]].mods;
  const returned=old==null?[]:[packedGun(old,p.mods[old])];
  if (
    list === p.bag &&
    used(list) - width(list[i]) + used(returned) > capacity(p)
  )
    return false;
  list.splice(i, 1, ...returned);
  if (old != null) p.mods[old] = {};
  p.mods[gun]={...incoming};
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
  const returned=[packedGun(gun,p.mods[gun])];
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
  return zone === "head" ? (durability(p) > 0 ? 60 : 0) : p.worn.vest ? 20 : 0;
}
export function hurt(p, h, zone = "body") {
  const before = durability(p);
  const damage = Math.round(h * (1 - protection(p, zone) / 100));
  if (before && zone === "head") {
    if (before <= 25) delete p.worn.helmet;
    else p.worn.helmet = "helmet" + (before - 25);
  }
  const shield = Math.min(damage, p.shield);
  p.shield -= shield;
  p.hp = Math.max(0, p.hp - (damage - shield));
  return { damage, broken: before > 0 && !durability(p) };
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
    ...p.bag.flatMap(id=>items[id].mods?[items[id].base,...Object.values(items[id].mods)]:[id]),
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
    p.reserve.reduce(
      (sum, n, i) => sum + (n + p.ammo[i]) * [0.015, 0.012, 0.03][i],
      0,
    )
  );
}
