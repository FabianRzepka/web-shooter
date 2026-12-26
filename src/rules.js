// Tunnels in opposite corners. A random one is open in every raid.
export const exits = [
  { x: 133, z: -100, r: 3.6, name: "NORTH-EAST" },
  { x: -133, z: 95, r: 3.6, name: "SOUTH-WEST" },
];
export const exit = exits[0];
export const drawExit = (rng = Math.random) =>
  exits[Math.floor(rng() * exits.length)];
// Insertions along the edges. Yaw uses the player camera convention (zero is north).
export const spawnPoints = [
  { x: 12, z: 118, yaw: 0 },
  { x: -50, z: 118, yaw: 0 },
  { x: -113, z: -42, yaw: Math.PI / 2 },
  { x: -108, z: -108, yaw: Math.PI / 2 },
  { x: -10, z: -118, yaw: Math.PI },
  { x: 26, z: -118, yaw: Math.PI },
  { x: 61, z: -118, yaw: Math.PI },
  { x: 113, z: 38, yaw: -Math.PI / 2 },
];
export const raidTime = 720;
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
    auto: kind === "Rifle" || kind === "SMG",
    // Pause that restarts the recoil pattern. Rifles need a real break, so
    // quick bursts keep climbing instead of resetting to a perfect first shot.
    reset: kind === "Rifle" || kind === "SMG" ? 0.32 : 0.25,
    // How fast the spread of a single shot settles before that pause, per
    // second. Four calm shots a second stay accurate, see movement.js.
    settle: (kind === "Pistol" ? 3 : 2) * rad,
    // Distance with full damage before falloff, and the damage share left at
    // 60 m and from 100 m on.
    fullRange: 25,
    drop60: 0.7,
    drop100: 0.5,
    // Attachment multipliers: pattern climb, sideways drift, aim speed and
    // the raise from a sprint.
    lift: 1,
    drift: 1,
    adsSpeed: 1,
    raise: 1,
    // Spread penalty for firing on the move without aiming.
    hipMove: 1,
    // Spread penalty for walking, aimed or not.
    steady: 1,
  };
}
export const arms = [
  profile(
    "Spark AR",
    "Rifle",
    30,
    600,
    18,
    0.6,
    0.12,
    2.2,
    0.48,
    1.55,
    400,
    3.2,
    10,
  ),
  profile(
    "Kite P9",
    "Pistol",
    12,
    400,
    14,
    0.8,
    0.25,
    3.5,
    0.75,
    1.15,
    250,
    1.55,
    14,
  ),
  {
    ...profile(
      "SRR-200",
      "Bolt-action sniper",
      3,
      32,
      90,
      4,
      0,
      4,
      4.8,
      3.6,
      700,
      6.5,
      3.4,
    ),
    // Seconds to work the bolt. The reload time ends with one more cycle.
    bolt: 1.5,
    penetration: 70,
    adsSpread: 0.05 * rad,
  },
  profile(
    "Ember K7",
    "Rifle",
    30,
    500,
    23,
    0.66,
    0.18,
    2.6,
    0.62,
    1.8,
    350,
    4.4,
    8,
  ),
  {
    // Honey Badger: close-range SMG. Fast fire, own 35-round magazine and a
    // steep damage falloff past 15 m. Light: quick to aim, raise and hip-fire.
    ...profile(
      "Honey Badger",
      "SMG",
      35,
      750,
      15,
      0.7,
      0.22,
      3,
      0.58,
      1.5,
      330,
      4.4,
      12,
    ),
    fullRange: 15,
    drop60: 0.5,
    drop100: 0.35,
    adsSpeed: 1.15,
    raise: 1.15,
    hipMove: 0.75,
    // Extra random sideways kick: pulling down alone cannot hold the spray.
    shake: 0.5,
    pool: 3,
  },
];
// Rifles own the middle distance: a gentle falloff to 85% at 60 m and 65% from
// 100 m. The K7 hits harder for longer: full damage out to 40 m.
for (const i of [0, 3])
  Object.assign(arms[i], { fullRange: 35, drop60: 0.85, drop100: 0.65 });
arms[3].fullRange = 40;
// Fixed recoil patterns: [horizontal, vertical] per round of a series, as
// multiples of the weapon kick. Positive horizontal drifts right. Rounds past
// the end repeat the last entry. Ridge keeps its single-shot climb.
const repeat = (n, step) => Array.from({ length: n }, () => step);
const sway = (blocks, size, h, v) =>
  Array.from({ length: blocks }, (_, i) =>
    repeat(size, [i % 2 ? h : -h, v]),
  ).flat();
const recoil = [
  {
    // Spark: straight climb, gentle right drift, then a slow sway.
    pattern: [
      ...repeat(6, [0, 1]),
      ...repeat(6, [0.35, 0.75]),
      ...sway(5, 4, 0.45, 0.5),
    ],
    sideCap: 1.4,
  },
  {
    // Kite: vertical with a small alternating flick.
    pattern: sway(12, 1, 0.25, 1),
    sideCap: 0.8,
  },
  null,
  {
    // Ember: hard climb, sharp left, right, then a zigzag.
    pattern: [
      ...repeat(4, [0, 1.15]),
      ...repeat(3, [-0.95, 0.9]),
      ...repeat(6, [0.75, 0.7]),
      ...sway(6, 3, 0.65, 0.55),
    ],
    sideCap: 2.2,
  },
  {
    // Honey Badger: a hard climb, then a small sway, with a random sideways
    // kick on every round (shake).
    pattern: [...repeat(10, [0, 1.35]), ...sway(6, 3, 0.22, 1)],
    sideCap: 1.5,
  },
];
recoil.forEach((r, i) => {
  if (r)
    Object.assign(arms[i], { pattern: r.pattern, sideCap: r.sideCap * rad });
});
export const FISTS = arms.length;
export const gunIds = ["spark", "kite", "summit", "ak", "badger"];
// Magazine pool of a gun: rifles share 0, the Honey Badger has its own.
export const ammoPool = (i) => arms[i]?.pool ?? (arms[i]?.auto ? 0 : i);
export const gunSlot = (i) => (i === 1 ? "sidearm" : "primary");
// The hands key puts the gun away, then brings the same one back if the
// operator still carries it.
export function toggleHands(p, last = null) {
  if (p.index !== FISTS) return FISTS;
  if (last != null && p[gunSlot(last)] === last) return last;
  return p.primary ?? p.sidearm ?? FISTS;
}
// One plate stops two ordinary hits: each hit spends half a plate.
export const plateHP = 26;
export const plateHit = plateHP / 2;
// Share of an ordinary hit that still reaches the body through a plate.
export const blunt = 0.3;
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
    width: 2,
    height: 2,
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
    width: 2,
    height: 2,
    durability: 100,
    effect:
      "Head · " +
      reduction +
      "% headshot bonus reduction · " +
      hp +
      " HP" +
      (base === "heavyHelmet" ? " · Stops SRR-200 above 50%" : ""),
  };
}
export const items = {
  ak: {
    name: arms[3].name,
    icon: "gun3",
    grade: "blue",
    width: 3,
    height: 2,
    gun: 3,
    effect: "Primary • 3×2 cells",
  },
  kite: {
    name: "Kite P9",
    gun: 1,
    width: 2,
    icon: "gun1",
    grade: "green",
    effect: "Sidearm",
  },
  badger: {
    name: arms[4].name,
    icon: "gun4",
    grade: "blue",
    width: 2,
    height: 2,
    gun: 4,
    effect: "Primary • 2×2 cells",
  },
  spark: {
    name: "Spark AR",
    icon: "gun0",
    grade: "blue",
    width: 3,
    height: 2,
    gun: 0,
    effect: "Primary • 3×2 cells",
  },
  summit: {
    name: "SRR-200",
    icon: "gun2",
    grade: "violet",
    width: 4,
    height: 2,
    gun: 2,
    effect: "Primary • 4×2 cells",
  },
  core: { name: "Aurora core", value: 40000, icon: "gem", grade: "violet" },
  goldKey: {
    name: "Golden key",
    icon: "key",
    grade: "gold",
    effect: "Marks the barracks safe. Single use.",
  },
  bullion: {
    name: "Gold bar",
    value: 150000,
    icon: "bullion",
    grade: "gold",
    width: 2,
    exclusive: true,
  },
  gear: { name: "Microchip", value: 9000, icon: "chip", grade: "blue", exclusive: true },
  coin: { name: "Gold token", value: 5000, icon: "coin", grade: "gold" },
  // Found only in raids. Contacts ask for them, and they sell at full
  // value.
  wire: { name: "Copper wire", value: 2000, icon: "bolt", grade: "grey", exclusive: true },
  oil: { name: "Gun oil", value: 2500, icon: "repair", grade: "grey", exclusive: true },
  blood: { name: "Blood sample", value: 3000, icon: "med", grade: "green", exclusive: true },
  weaponParts: { name: "Weapon parts", value: 4000, icon: "boltPart", grade: "green", exclusive: true },
  // Contacts ask for them too, so taking them is a choice.
  antibiotics: {
    name: "Antibiotics",
    value: 5000,
    effect: "+35 health, stops bleeding · Right-click to use",
    heal: 35,
    icon: "med",
    grade: "green",
    exclusive: true,
  },
  tag: { name: "Operator tag", value: 6000, icon: "badge", grade: "blue", exclusive: true },
  cpu: { name: "CPU", value: 7000, icon: "chip", grade: "blue", exclusive: true },
  lens: { name: "Optical lens", value: 8000, icon: "scope", grade: "blue", exclusive: true },
  powerCell: { name: "Power cell", value: 9000, icon: "bolt", grade: "blue", width: 2, exclusive: true },
  watch: { name: "Old watch", value: 11000, icon: "clock", grade: "violet", exclusive: true },
  drive: { name: "Hard drive", value: 12000, icon: "chip", grade: "violet", exclusive: true },
  surgicalKit: {
    name: "Surgical kit",
    value: 14000,
    effect: "Full health, stops bleeding · Right-click to use",
    heal: 100,
    icon: "med",
    grade: "violet",
    width: 2,
    exclusive: true,
  },
  silverCase: { name: "Silver case", value: 16000, icon: "gem", grade: "violet", exclusive: true },
  documents: { name: "Secret documents", value: 20000, icon: "badge", grade: "gold", exclusive: true },
  // For the modules of the base.
  gpu: { name: "Graphics card", value: 30000, icon: "chip", grade: "violet", width: 2, exclusive: true, forBase: true },
  fuel: {
    name: "Fuel canister",
    value: 6000,
    icon: "crate",
    grade: "green",
    height: 2,
    effect: "One hour of power for the generator in the base",
    exclusive: true,
    forBase: true,
  },
  sealedCrate: { name: "Sealed crate", value: 5000, icon: "crate", grade: "green", width: 2, height: 2, exclusive: true, forBase: true },
  militaryCrate: { name: "Military crate", value: 20000, icon: "crate", grade: "violet", width: 2, height: 2, exclusive: true, forBase: true },
  // Only from missions and swaps, see missions.js and swaps.js.
  techCrate: { name: "Electronics crate", value: 28000, icon: "crate", grade: "violet", width: 2, height: 2, exclusive: true, forBase: true },
  gunCrate: { name: "Gunsmith crate", value: 14000, icon: "crate", grade: "violet", width: 2, height: 2, exclusive: true, forBase: true },
  rareCrate: { name: "Collector crate", value: 34000, icon: "crate", grade: "gold", width: 2, height: 2, exclusive: true, forBase: true },
  // Cases stand in the stash and hold other items, see cases.js. The second one of a
  // kind is an item of its own and looks the same.
  ...Object.fromEntries(
    [
      ["partsCase", "Parts case", "blue", 2],
      ["supplyCase", "Supply case", "green", 2],
      ["weaponCase", "Weapon case", "gold", 3],
    ].flatMap(([id, name, grade, width]) => {
      const data = { name, icon: "crate", grade, width, height: 2, exclusive: true, forBase: true, effect: "Click to open it, or drop items on it" };
      return [[id, data], [id + "2", { ...data, name: name + " 2", twin: id }]];
    }),
  ),
  // One swipe at the sealed room of the bunker. The bulk sale leaves it alone.
  keycard: {
    name: "Bunker keycard",
    value: 20000,
    icon: "badge",
    grade: "gold",
    effect: "Opens the sealed bunker room. Single use, also in a later raid.",
    exclusive: true,
    kept: true,
  },
  energyDrink: {
    name: "Energy drink",
    value: 1800,
    effect: "+40 stamina and faster recovery for 90 s · Right-click to use",
    icon: "can",
    grade: "green",
    exclusive: true,
  },
  frag: {
    name: "Frag grenade",
    effect: "Take out with G, throw with LMB · Deadly within 3 m, hurts up to 7 m, also you",
    icon: "frag",
    grade: "violet",
    exclusive: true,
  },
  bandage: {
    name: "Bandage",
    effect: "Stops bleeding and restores up to 20 health",
    heal: 20,
    icon: "bandage",
    grade: "green",
  },
  repair: {
    name: "Repair kit",
    effect: "Drag onto equipped helmet to repair · Right-click to use",
    icon: "repair",
    grade: "blue",
    width: 2,
  },
  med: {
    name: "Medkit",
    effect: "+50 health",
    heal: 50,
    width: 2,
    icon: "med",
    grade: "green",
  },
  armor: {
    name: "Plate",
    effect: "Blocks two regular torso hits · Requires a vest",
    icon: "plate",
    grade: "grey",
  },
  energy: {
    name: "Rifle mag",
    effect: "Spark AR · Ember K7",
    icon: "ammo",
    grade: "grey",
  },
  bigMag: {
    name: "Extended mag",
    effect: "Spark AR · Ember K7 · 45 rounds · Reload +20%, aim −10% while loaded",
    icon: "ammo",
    grade: "blue",
  },
  ridge: {
    name: "Sniper mag",
    effect: "SRR-200",
    icon: "ammo",
    grade: "blue",
  },
  pulse: { name: "Pistol mag", effect: "Kite P9", icon: "ammo", grade: "grey" },
  badgerMag: {
    name: "SMG mag",
    effect: "Honey Badger · 35 rounds",
    icon: "ammo",
    grade: "grey",
  },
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
    width: 2,
    height: 2,
    cells: 12,
    effect: "+6 slots · 12 total · 1 kg",
  },
  knife: {
    name: "Combat knife",
    icon: "knife",
    grade: "green",
    slot: "melee",
    melee: { power: 55, reach: 1.75, delay: 0.6 },
    effect: "Melee · 55 damage · Replaces the fists",
  },
  // Pouches only change how many magazines ride outside the backpack.
  lightPouch: {
    name: "Mag pouch",
    icon: "pouch",
    grade: "green",
    slot: "pouch",
    mags: 2,
    width: 2,
    effect: "2 magazine slots",
  },
  chestRig: {
    name: "Chest rig",
    icon: "pouch",
    grade: "gold",
    slot: "pouch",
    mags: 4,
    width: 2,
    effect: "4 magazine slots",
  },
  pack: {
    cells: 24,
    width: 2,
    height: 2,
    name: "Field pack",
    icon: "pack",
    grade: "violet",
    slot: "pack",
    effect: "+18 slots · 24 total · 2.5 kg",
  },
  militaryPack: {
    cells: 42,
    width: 2,
    height: 2,
    name: "Military pack",
    icon: "pack",
    grade: "gold",
    slot: "pack",
    effect: "+36 slots · 42 total · 4.5 kg",
  },
  // Attachments trade aim speed against recoil control, Tarkov style. The
  // strongest parts are violet or gold and usually cost some handling.
  reflex: {
    name: "Red dot",
    icon: "optic",
    grade: "green",
    slot: "optic",
    effect: "Zoom ×1.35 · Aim +15% · Sprint to fire +12%",
    bonus: { zoom: 1.35, adsSpeed: 1.15, raise: 1.12 },
  },
  greenDot: {
    name: "Green dot",
    icon: "optic",
    grade: "gold",
    slot: "optic",
    effect: "Zoom ×1.4 · Spread −6%",
    bonus: { zoom: 1.4, spread: 0.94 },
  },
  scope: {
    name: "Scope ×2.0",
    icon: "scope",
    grade: "violet",
    slot: "optic",
    effect: "Zoom ×2.0 · Aim −15% · Sprint to fire −10%",
    bonus: { zoom: 2.0, adsSpeed: 0.85, raise: 0.9 },
  },
  // Clips onto the scope the sniper already has. The wheel switches between
  // the two steps while aiming, `zoom` is the stronger one.
  zoomScope: {
    name: "Zoom optic ×6",
    icon: "zoomScope",
    grade: "violet",
    slot: "optic",
    effect: "SRR-200 · Zoom ×3.5 / ×6 · Aim −10%",
    steps: [3.5, 6],
    bonus: { zoom: 6, adsSpeed: 0.9 },
  },
  silencer: {
    name: "Echo suppressor",
    icon: "silencer",
    grade: "violet",
    slot: "muzzle",
    effect: "Noise −24% · Climb −5% · Aim −6%",
    bonus: { noise: 0.76, lift: 0.95, adsSpeed: 0.94 },
  },
  phantom: {
    name: "Phantom suppressor",
    icon: "phantom",
    grade: "gold",
    slot: "muzzle",
    effect: "Noise −44% · Climb −7% · Side drift −5% · Aim −10%",
    bonus: { noise: 0.56, lift: 0.93, drift: 0.95, adsSpeed: 0.9 },
  },
  comp: {
    name: "Muzzle brake",
    icon: "brake",
    grade: "blue",
    slot: "muzzle",
    effect: "Side drift −25% · Climb −8% · Noise +15%",
    bonus: { drift: 0.75, lift: 0.92, noise: 1.15 },
  },
  angle: {
    name: "Angled grip",
    icon: "angle",
    grade: "blue",
    slot: "grip",
    effect: "Side drift −15% · Aim +8%",
    bonus: { drift: 0.85, adsSpeed: 1.08 },
  },
  grip: {
    name: "Vertical grip",
    icon: "grip",
    grade: "violet",
    slot: "grip",
    effect: "Climb −15% · Recoil −4% · Aim −4%",
    bonus: { lift: 0.85, kick: 0.96, adsSpeed: 0.96 },
  },
  lightStock: {
    name: "Skeleton stock",
    icon: "stock",
    grade: "green",
    slot: "stock",
    effect: "Recovery +12% · Climb −5% · Aim +5%",
    bonus: { returnSpeed: 1.12, lift: 0.95, adsSpeed: 1.05 },
  },
  heavyStock: {
    name: "Tactical stock",
    icon: "stock",
    grade: "gold",
    slot: "stock",
    effect: "Recovery +30% · Climb −12% · Side drift −10% · Aim −5%",
    bonus: { returnSpeed: 1.3, lift: 0.88, drift: 0.9, adsSpeed: 0.95 },
  },
  // Handguard modules, made in the Workshop. `reach` stretches the distance
  // over which a bullet loses damage.
  rangeChip: {
    name: "Range chip",
    icon: "chip",
    grade: "blue",
    slot: "module",
    exclusive: true,
    effect: "Range +20% (SMG +10%) · Bullet speed +15% · Aim −25%",
    bonus: { reach: 1.2, pace: 1.15, adsSpeed: 0.75 },
    // The SMG stays a gun for short range.
    only: { 4: { reach: 1.1 } },
  },
  quickChip: {
    name: "Quick chip",
    icon: "chip",
    grade: "blue",
    slot: "module",
    exclusive: true,
    effect: "Aim +25% · Sprint to fire +15% · Range −20% · Recoil +8%",
    bonus: { adsSpeed: 1.25, raise: 1.15, reach: 0.8, kick: 1.08 },
  },
  stableChip: {
    name: "Stable chip",
    icon: "chip",
    grade: "blue",
    slot: "module",
    exclusive: true,
    effect: "Recoil −15% · Aim −20% · Spread on the move +25%",
    bonus: { kick: 0.85, adsSpeed: 0.8, steady: 1.25 },
  },
  quickBolt: {
    name: "Light bolt",
    icon: "boltPart",
    grade: "violet",
    slot: "bolt",
    effect: "SRR-200 · Fire rate +21% · Reload −9% · Scope sway +25%",
    bonus: { delay: 0.827, bolt: 0.79, load: 0.9125, sway: 1.25 },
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
    Math.min(items[base].hp, Math.ceil(hp / plateHit) * plateHit),
  );
  const id =
    base +
    (charge === items[base].hp ? "" : "HP" + charge) +
    (durability === 100 ? "" : "D" + durability);
  if (!items[id]) items[id] = { ...items[base], hp: charge, durability };
  return id;
}
for (const base of ["vest", "lightVest", "basicVest"]) {
  for (let hp = 0; hp < items[base].hp; hp += plateHit) vestId(base, hp);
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
  if (slot === "stock") return !!arms[index]?.auto;
  if (slot === "bolt") return index === 2;
  if (slot === "module") return index !== 1;
  if (id === "zoomScope") return index === 2;
  if (index === 1) return slot !== "grip" && id !== "scope" && id !== "comp";
  // The sniper keeps its own scope and stock, and takes no grip or brake.
  // Only the zoom optic fits on that scope.
  if (index === 2) return id === "silencer" || id === "phantom" || !mounts.includes(slot);
  return true;
}
// Mount slots a weapon offers: a slot shows only if some part fits it.
export function mountsFor(index) {
  return mounts.filter((slot) =>
    Object.keys(items).some(
      (id) => items[id].slot === slot && compatible(index, id),
    ),
  );
}
// What a mount without an attachment already holds.
export const builtIn = (index, slot) =>
  index === 2 && slot === "optic" ? "Built-in 3.5×" : null;
export const clothing = ["helmet", "vest", "pack", "pouch", "melee"];
export const mounts = ["optic", "grip", "muzzle", "stock", "bolt", "module"];
export const slotNames = {
  helmet: "Helmet",
  vest: "Vest",
  pack: "Backpack",
  pouch: "Pouch",
  melee: "Knife",
  optic: "Sight",
  grip: "Grip",
  muzzle: "Muzzle",
  stock: "Stock",
  bolt: "Bolt",
  module: "Handguard",
};
export const alertRadius = (gun) => 32 * gun.noise;
// What an attack without a gun does. A worn knife replaces the fists.
export const fists = { power: 30, reach: 1.52, delay: 0.45 };
export const melee = (p) => items[p.worn.melee]?.melee ?? fists;
// `loaded` are the magazines in the guns, see gunMag.
export function weapon(i, mods, loaded = null) {
  if (i === FISTS)
    return { name: "Fists", load: 1, spread: 0, zoom: 1, delay: fists.delay };
  const stats = { ...arms[i], noise: 1, sway: 1, reach: 1, zoom: i === 2 ? 3.5 : 1.25 };
  for (const id of Object.values(mods[i])) {
    for (const [k, v] of Object.entries({ ...items[id].bonus, ...items[id].only?.[i] })) {
      if (k === "zoom") stats.zoom = v;
      else stats[k] *= v;
    }
  }
  const big = bigMags[loaded?.[i]];
  if (big) {
    stats.capacity = big.capacity;
    stats.load *= big.load;
    stats.adsSpeed *= big.adsSpeed;
  }
  return stats;
}
// What skills and finished contacts change. `p.perks` holds the differences and
// exists only in raids and in the menu, see skills.js.
const plainPerks = {
  care: 1,
  careWalk: 0.25,
  plate: 1,
  bandage: 20,
  med: 50,
  antibiotics: 35,
  surgicalKit: 100,
  bleed: 1,
  stopBleed: false,
  stamina: 100,
  recovery: 0.95,
  regen: 1,
  sprint: 1,
  restart: 30,
  swap: 1,
  load: 1,
  quick: 4,
  kg: 18,
  search: 1,
  bigSearch: 1,
  magazines: 1,
  extra: 0,
  keep: 0,
  buyback: 0.1,
  pockets: 3,
  crates: 1,
};
export const perk = (p, name) => p?.perks?.[name] ?? plainPerks[name];
export function fresh() {
  return {
    hp: 100,
    ammo: arms.map(() => 0),
    // The magazine in each gun when it is not the standard one.
    loaded: arms.map(() => null),
    issued: arms.map(() => false),
    primary: null,
    sidearm: null,
    stamina: 100,
    recovery: 0,
    exhausted: false,
    reserve: [0, 0, 0, 0],
    bandage: 0,
    mags: [],
    quickSlots: [...quickItems],
    recentHits: [],
    bleeding: false,
    bleedTime: 0,
    med: 0,
    armor: 0,
    frag: 0,
    // Only a quick slot of their own holds these, see `looseSupplies`.
    antibiotics: 0,
    surgicalKit: 0,
    energyDrink: 0,
    repair: 0,
    // Seconds left of an energy drink.
    boost: 0,
    bag: [],
    pockets: [],
    vault: [],
    vaultCells: 0,
    worn: {},
    mods: arms.map(() => ({})),
    index: FISTS,
    kills: 0,
    xp: 0,
    time: raidTime,
    escape: 0,
  };
}
export const capacity = (p) => items[p.worn.pack]?.cells ?? 6;
// The place of an item in a grid is written down as its id, with "^" in front when
// the item lies turned by a quarter. Only the layout knows such marks: lists of
// items, like the backpack, always hold plain ids.
export const bare = (mark) => (mark?.[0] === "^" ? mark.slice(1) : mark);
const isTurned = (mark) => mark?.[0] === "^";
export const width = (mark) => (isTurned(mark) ? items[bare(mark)]?.height : items[mark]?.width) || 1;
export const height = (mark) => (isTurned(mark) ? items[bare(mark)]?.width : items[mark]?.height) || 1;
export const canTurn = (id) => width(id) !== height(id);
export const markOf = (id, turned) => (turned && canTurn(id) ? "^" + id : id);
export const sameShape = (a, b) => width(a) === width(b) && height(a) === height(b);
// The way `id` has to lie to take over the place of `mark`.
export const markLike = (id, mark) => markOf(id, !sameShape(id, mark) && sameShape("^" + id, mark));
export const area = (id) => width(id) * height(id);
export const used = (bag) => bag.reduce((sum, id) => sum + area(id), 0);
// Storage is a grid six cells wide, filled row by row. An item sits at its
// top-left cell and covers width × height cells.
// The backpack and containers are six cells wide; the stash is wider. A grid's
// slot array carries its width in `slots.cols`.
export const COLUMNS = 6;
export const STASH_COLUMNS = 9;
const gridColumns = new WeakMap();
export const columnsOf = (list) => gridColumns.get(list) ?? COLUMNS;
export function setColumns(list, cols) {
  gridColumns.set(list, cols);
  return list;
}
export function footprint(cell, id, cols = COLUMNS) {
  const out = [];
  for (let r = 0; r < height(id); r++)
    for (let c = 0; c < width(id); c++) out.push(cell + r * cols + c);
  return out;
}
export function fitsAt(slots, cell, id, free = (v) => v === -1) {
  const cols = slots.cols ?? COLUMNS;
  if (cell < 0 || (cell % cols) + width(id) > cols) return false;
  return footprint(cell, id, cols).every(
    (k) => k < slots.length && free(slots[k]),
  );
}
// Bigger items first, so the same greedy order is used for room checks and repacking.
export const packOrder = (list) =>
  [...list.keys()].sort(
    (a, b) =>
      area(list[b]) - area(list[a]) ||
      height(list[b]) - height(list[a]) ||
      a - b,
  );
// The first free place for an item as { cell, mark }, turned only when it does not
// fit the usual way, or null.
export function placeFor(slots, id) {
  for (const mark of canTurn(id) ? [id, "^" + id] : [id]) {
    const cell = slots.findIndex((_, k) => fitsAt(slots, k, mark));
    if (cell >= 0) return { cell, mark };
  }
  return null;
}
export function pack(list, count, slots = Array(count).fill(-1), cols = COLUMNS) {
  slots.cols ??= cols;
  for (const i of packOrder(list)) {
    const place = placeFor(slots, list[i]);
    if (!place) return null;
    for (const k of footprint(place.cell, place.mark, slots.cols)) slots[k] = i;
  }
  return slots;
}
// Whether `list` plus `extra` items can all be laid out in `limit` cells.
export function room(list, extra = [], limit = Infinity) {
  if (!Number.isFinite(limit)) return true;
  const all = [...list, ...extra];
  return used(all) <= limit && !!pack(all, limit, undefined, columnsOf(list));
}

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
// The gun of a kit card goes back as it is, so its attachments are locked. It is
// known by its parts: `p.lent` is the packed gun. `at` is a gun in a list, or
// { act: "gun", item } for one in the hands.
export const isLent = (p, id) => !!id && p.lent === id;
export const lentAt = (p, { act, item }) =>
  isLent(p, act === "gun" ? packedGun(items[item].gun, p.mods[items[item].gun]) : item);
export const lentInHand = (p, i = p.index) => !!p.lent && !!arms[i] && isLent(p, packedGun(i, p.mods[i]));
export function swapMod(p, from, to, slot) {
  if (lentInHand(p, from) || lentInHand(p, to)) return false;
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
    !room(
      list.filter((_, k) => k !== i),
      returned,
      capacity(p),
    )
  )
    return false;
  list.splice(i, 1, ...returned);
  if (old != null) p.mods[old] = {};
  p.mods[gun] = { ...incoming };
  p[slot] = p.index = gun;
  // One magazine with the first pickup, never refill by toggling slots.
  if (!p.issued[gun]) {
    p.ammo[gun] = arms[gun].capacity;
    if (p.loaded) p.loaded[gun] = null;
    p.issued[gun] = true;
  }
  return true;
}
// Container capacity follows the item array through drag, split and quick transfer.
const limits = new WeakMap();
export function limitedCargo(list, cells) {
  limits.set(list, cells);
  return list;
}
export const cargoLimit = (list) => limits.get(list) ?? Infinity;
export function stowGun(p, slot, dst) {
  const gun = p[slot];
  if (!dst || gun == null || !gunIds[gun]) return false;
  const returned = [packedGun(gun, p.mods[gun])];
  if (!room(dst, returned, dst === p.bag ? capacity(p) : cargoLimit(dst)))
    return false;
  dst.push(...returned);
  p.mods[gun] = {};
  p[slot] = null;
  if (p.index === gun) p.index = p.sidearm ?? p.primary ?? FISTS;
  return true;
}
export const magazines = ["energy", "pulse", "ridge", "badgerMag"];
// Larger magazines for the guns of a pool. They stack, empty and combine on
// their own, and the gun remembers that it holds one.
export const bigMags = {
  bigMag: { pool: 0, capacity: 45, load: 1.2, adsSpeed: 0.9 },
};
export const allMagazines = [...magazines, ...Object.keys(bigMags)];
export const stackLimit = 5;
// The quick slots of a new player. Each of them can hold any of `quickTypes`.
export const quickItems = ["med", "armor", "bandage", "frag"];
// Supplies without a slot at first. They are used from the backpack, a container
// or the quick slot that the player gives them. They do not stack.
export const looseSupplies = ["antibiotics", "surgicalKit", "energyDrink", "repair"];
export const quickTypes = [...quickItems, ...looseSupplies];
export const inQuick = (p, id) => (p.quickSlots ?? quickItems).includes(baseId(id));
// What bots pick up and use. They do not throw grenades.
export const treatments = ["med", "armor", "bandage"];
// Keys 1 and 2 hold the guns, 3 the hands. Quick use starts here.
export const quickKey = 4;
// Each quick-use slot holds at most this many units; spares ride in the backpack
// and have to be moved over by hand.
export const quickLimit = plainPerks.quick;
export const fragLimit = 2;
export const looseLimit = 2;
export const quickMax = (p, id = null) =>
  baseId(id) === "frag"
    ? fragLimit
    : looseSupplies.includes(id)
      ? looseLimit
      : perk(p, "quick");
export const quickRoom = (p, id) =>
  Math.max(0, quickMax(p, id) - (p[baseId(id)] ?? 0));
export const baseId = (id) => items[id]?.stackBase ?? id;
export const count = (id) => items[id]?.count ?? 1;
export const stackId = (id, n) => (n === 1 ? baseId(id) : baseId(id) + "~" + n);
for (const id of [...allMagazines, ...quickItems]) {
  items[id].stackBase = id;
  for (let n = 2; n <= stackLimit; n++)
    items[stackId(id, n)] = { ...items[id], count: n };
}
// Partly spent magazines come back from a reload as "energy@17" (17 rounds).
// They never stack; drag one onto another or use "Combine magazines".
export const partialId = (mag, n) => mag + "@" + n;
export const magCap = (mag) =>
  bigMags[mag]?.capacity ??
  arms.find((_, i) => ammoPool(i) === magazines.indexOf(mag))?.capacity ?? 1;
export const magOf = (id) =>
  items[id]?.magBase ?? (allMagazines.includes(baseId(id)) ? baseId(id) : null);
export const magPool = (mag) => bigMags[mag]?.pool ?? magazines.indexOf(mag);
// Whether a magazine, full or not, goes into gun `i`.
export const magFits = (id, i) => !!arms[i] && !!magOf(id) && magPool(magOf(id)) === ammoPool(i);
// The magazine that sits in gun `i` and how many rounds it takes.
export const gunMag = (p, i) => p.loaded?.[i] ?? magazines[ammoPool(i)];
export const gunCap = (p, i) => bigMags[p.loaded?.[i]]?.capacity ?? arms[i]?.capacity ?? 0;
export const roundsIn = (id) =>
  items[id]?.rounds ?? (magOf(id) ? count(id) * magCap(magOf(id)) : 0);
for (const mag of allMagazines) {
  const cap = magCap(mag);
  for (let n = 1; n < cap; n++)
    items[partialId(mag, n)] = {
      ...items[mag],
      stackBase: undefined,
      magBase: mag,
      rounds: n,
      name: items[mag].name + " • " + n + "/" + cap,
      effect: n + "/" + cap + " rounds · " + items[mag].effect,
    };
}
// Pour the rounds of magazine `from` into `to` (same type). Returns the new
// [to, from] ids, with null for an emptied magazine, or null if nothing moves.
export function mergeMags(to, from) {
  const mag = items[to]?.magBase;
  if (!mag || items[from]?.magBase !== mag) return null;
  const cap = magCap(mag),
    total = items[to].rounds + items[from].rounds,
    full = Math.min(cap, total),
    left = total - full;
  return [
    full === cap ? mag : partialId(mag, full),
    left ? partialId(mag, left) : null,
  ];
}
// Repack every partial magazine in a list into as many full ones as possible.
export function combineMags(list, mag = null) {
  let changed = false;
  for (const type of mag ? [mag] : allMagazines) {
    const parts = list.filter((x) => items[x]?.magBase === type);
    if (parts.length < 2) continue;
    const cap = magCap(type),
      total = parts.reduce((n, x) => n + items[x].rounds, 0);
    for (let i = list.length; i--;)
      if (items[list[i]]?.magBase === type) list.splice(i, 1);
    for (let n = Math.floor(total / cap); n--;) addStack(list, type);
    if (total % cap) list.push(partialId(type, total % cap));
    changed = true;
  }
  return changed;
}
// Rounds in every magazine for gun `i` outside of it, the fullest first.
export const magRounds = (p, i = p.index) =>
  [...(p.mags ?? []), ...atHand(p)]
    .filter((x) => magFits(x, i))
    .flatMap((x) => Array(count(x)).fill(roundsIn(x)))
    .sort((a, b) => b - a);
// The magazine types with at least two partial ones to pour together.
export const pourable = (lists) => allMagazines.filter((mag) => partMags(lists, mag) > 1);
export const partMags = (lists, mag) =>
  lists.flat().filter((x) => items[x]?.magBase === mag).length;
// The same over several lists, such as the magazine slots and the backpack. Full
// ones go to the first list, which gets back at most as many as it gave.
export function combineAll(lists, mag) {
  const taken = lists.map((list) => list.filter((x) => items[x]?.magBase === mag)),
    all = taken.flat();
  if (!combineMags(all, mag)) return false;
  const loose = all
    .flatMap((x) => (items[x].stackBase ? Array(count(x)).fill(baseId(x)) : [x]))
    .sort((a, b) => roundsIn(b) - roundsIn(a));
  lists.forEach((list, k) => {
    for (let i = list.length; i--; )
      if (items[list[i]]?.magBase === mag) list.splice(i, 1);
    const last = k === lists.length - 1;
    for (const id of loose.splice(0, last ? loose.length : taken[k].length))
      if (!last || !items[id].stackBase || !addStack(list, id)) list.push(id);
  });
  return true;
}
export function addStack(list, id, limit = Infinity) {
  limit = Math.min(limit, cargoLimit(list));
  const base = baseId(id);
  let left = count(id);
  if (items[id].stackBase) {
    const space = list.reduce(
      (n, x) => n + (baseId(x) === base ? stackLimit - count(x) : 0),
      0,
    );
    if (space < left && !room(list, [base], limit)) return false;
    for (let i = 0; i < list.length && left; i++) {
      if (baseId(list[i]) !== base) continue;
      const n = Math.min(left, stackLimit - count(list[i]));
      list[i] = stackId(id, count(list[i]) + n);
      left -= n;
    }
  }
  if (!left) return true;
  if (!room(list, [stackId(id, left)], limit)) return false;
  list.push(stackId(id, left));
  return true;
}
// Pockets sit under the backpack. Each one holds a single-cell item or a stack.
export const pocketSlots = (p) => perk(p, "pockets");
export const pocketFits = (id) => !!items[id] && area(id) === 1 && items[id].gun == null;
// The safe case is a grid of its own, two cells wide. It takes everything that fits
// in its cells. What a kit card lends stays out, because it goes back after the raid.
export const VAULT_COLUMNS = 2;
export const vaultList = (p) => limitedCargo(setColumns((p.vault ??= []), VAULT_COLUMNS), p.vaultCells ?? 0);
export const vaultTakes = (p, id) =>
  !!items[id] && !isLent(p, id) && !p.lentGear?.includes(items[id].base ?? id) && room(setColumns([id], VAULT_COLUMNS), [], p.vaultCells ?? 0);
// Where a reload looks for magazines. The safe case is locked away.
const atHand = (p) => [...p.bag, ...(p.pockets ?? [])];
// Keys stay in the case after a raid. The rest makes room for the next one.
export const carried = (p) => [...p.bag, ...(p.pockets ?? []), ...(p.vault ?? [])];
export function pocketAdd(p, id) {
  if (!pocketFits(id)) return false;
  p.pockets ??= [];
  const base = baseId(id),
    space = items[id].stackBase
      ? p.pockets.reduce((n, x) => n + (baseId(x) === base ? stackLimit - count(x) : 0), 0)
      : 0;
  if (space < count(id) && p.pockets.length >= pocketSlots(p)) return false;
  return addStack(p.pockets, id);
}
export function removeUnit(list, i) {
  const id = list[i];
  if (count(id) > 1) list[i] = stackId(id, count(id) - 1);
  else list.splice(i, 1);
}
export function spare(p, i = p.index) {
  return (
    p.reserve[ammoPool(i)] +
    [...(p.mags ?? []), ...atHand(p)].reduce(
      (n, x) => n + (magFits(x, i) ? roundsIn(x) : 0),
      0,
    )
  );
}
// Magazine slots next to the quick-use bar: one without a pouch, more with one.
// Each slot holds a single magazine, full or partial, and only magazines.
export const magSlots = (p) => items[p.worn?.pouch]?.mags ?? 1;
export const isMag = (id) =>
  !!items[id]?.magBase || (allMagazines.includes(baseId(id)) && count(id) === 1);
// Put single magazines from `list[i]` into free slots. Returns how many moved.
export function slotMags(p, list, i) {
  const id = list[i];
  if (!magOf(id)) return 0;
  p.mags ??= [];
  const n = items[id].magBase
    ? Number(p.mags.length < magSlots(p))
    : Math.min(count(id), magSlots(p) - p.mags.length);
  if (n <= 0) return 0;
  if (items[id].magBase) {
    p.mags.push(id);
    list.splice(i, 1);
    return 1;
  }
  for (let k = 0; k < n; k++) p.mags.push(baseId(id));
  if (n === count(id)) list.splice(i, 1);
  else list[i] = stackId(id, count(id) - n);
  return n;
}
// Magazines beyond the slot count (after a smaller pouch) go to the backpack.
function spillMags(p) {
  const extra = (p.mags ?? []).slice(magSlots(p));
  if (!extra.length) return true;
  const bag = [...p.bag];
  for (const id of extra)
    if (!(items[id].stackBase ? addStack(bag, id, capacity(p)) : room(bag, [id], capacity(p)) && bag.push(id)))
      return false;
  p.bag.splice(0, p.bag.length, ...bag);
  p.mags.length = magSlots(p);
  return true;
}
// The magazine a reload would take: the one with the most rounds, slots before
// the backpack. null when none holds more than the gun.
function nextMag(p, i) {
  const sources = [p.mags ?? [], p.pockets ?? [], p.bag];
  let best = p.ammo[i],
    pick = null;
  for (const list of sources)
    list.forEach((x, j) => {
      if (!magFits(x, i)) return;
      const rounds = roundsIn(x) / count(x);
      if (rounds > best) {
        best = rounds;
        pick = { list, j };
      }
    });
  return pick;
}
export function canReload(p, i = p.index) {
  if (!arms[i]) return false;
  if (p.reserve[ammoPool(i)] > 0 && p.ammo[i] < gunCap(p, i)) return true;
  return !!nextMag(p, i);
}
// Swap the magazine. The old one goes back to the backpack with whatever it
// still holds; if there is no room it lands in `dropped` (the ground).
export function reloadMagazine(p, dropped = null) {
  const i = p.index,
    pool = ammoPool(i),
    cap = gunCap(p, i),
    have = p.ammo[i];
  // Range ammo is free: top up without touching the backpack.
  if (p.reserve[pool] === Infinity) {
    if (have >= cap) return false;
    p.ammo[i] = cap;
    return true;
  }
  if (nextMag(p, i)) return loadGun(p, i, null, -1, dropped);
  // Leftover rounds from pre-magazine saves.
  const n = Math.max(0, Math.min(cap - have, p.reserve[pool]));
  p.ammo[i] += n;
  p.reserve[pool] -= n;
  return n > 0;
}
// Put a magazine into gun `g`: the one at list[j] when given, otherwise the one
// a reload would pick. The magazine that was in the gun goes back to a free
// slot, else the backpack, else `dropped`.
export function loadGun(p, g, list = null, j = -1, dropped = null) {
  if (!arms[g]) return false;
  const have = p.ammo[g],
    old = gunMag(p, g),
    pick = list && j >= 0 ? { list, j } : nextMag(p, g);
  if (!pick || !magFits(pick.list[pick.j], g)) return false;
  const id = pick.list[pick.j],
    mag = magOf(id),
    rounds = items[id].rounds ?? magCap(mag);
  // A magazine of the other size may go in with fewer rounds, on purpose.
  if (rounds <= have && mag === old) return false;
  if (items[id].magBase) pick.list.splice(pick.j, 1);
  else removeUnit(pick.list, pick.j);
  p.ammo[g] = rounds;
  (p.loaded ??= [])[g] = bigMags[mag] ? mag : null;
  if (have > 0) stowMag(p, have >= magCap(old) ? old : partialId(old, have), dropped);
  return true;
}
function stowMag(p, id, dropped = null) {
  p.mags ??= [];
  if (p.mags.length < magSlots(p)) p.mags.push(id);
  else if (items[id].stackBase && addStack(p.bag, id, capacity(p))) return true;
  else if (!items[id].stackBase && room(p.bag, [id], capacity(p))) p.bag.push(id);
  else if (pocketAdd(p, id)) return true;
  else if (dropped) dropped.push(id);
  else return false;
  return true;
}
// Take the magazine out of gun `g`, keeping its rounds. Fails without room.
export function unloadGun(p, g) {
  const n = p.ammo[g];
  if (!arms[g] || !(n > 0)) return false;
  const mag = gunMag(p, g);
  if (!stowMag(p, n >= magCap(mag) ? mag : partialId(mag, n))) return false;
  p.ammo[g] = 0;
  if (p.loaded) p.loaded[g] = null;
  return true;
}
export function assignQuick(p, id, target, outs = [p.bag]) {
  const slots = p.quickSlots,
    from = slots.indexOf(baseId(id)),
    to = slots.indexOf(target);
  if (!quickTypes.includes(baseId(id)) || to < 0) return false;
  if (from >= 0) {
    [slots[from], slots[to]] = [slots[to], slots[from]];
    return true;
  }
  // Another type takes the slot over. What was in it goes to the first of `outs`
  // with room for all of it.
  if (p[target] > 0) {
    const units = items[target].stackBase
        ? [stackId(target, p[target])]
        : Array(p[target]).fill(target),
      fits = (list) =>
        units.length > 1
          ? room(list, units, list === p.bag ? capacity(p) : cargoLimit(list))
          : true;
    const put = outs.some(
      (list) =>
        fits(list) &&
        units.every((unit) => addStack(list, unit, list === p.bag ? capacity(p) : Infinity)),
    );
    if (!put) return false;
    p[target] = 0;
  }
  slots[to] = baseId(id);
  return true;
}
// Drop the item `list[i]` on the slot of `target`.
export function placeQuick(p, list, i, target, outs = [p.bag]) {
  const id = list[i];
  if (!quickTypes.includes(baseId(id))) return false;
  if (inQuick(p, id)) {
    if (!quickRoom(p, id) || !assignQuick(p, id, target)) return false;
    return transfer(p, list, i);
  }
  // An item that goes in whole leaves its place to what comes out.
  const whole = count(id) <= quickMax(p, id);
  if (whole) list.splice(i, 1);
  const done = assignQuick(p, id, target, outs);
  if (!whole) return done && transfer(p, list, i);
  if (done) p[baseId(id)] = count(id);
  else list.splice(i, 0, id);
  return done;
}
// Pick a type for the slot of `target` and fill it with what is at hand. `more`
// are further lists to take from, like the stash.
export function bindQuick(p, id, target, outs = [p.bag], more = []) {
  if (!assignQuick(p, id, target, outs)) return false;
  for (const list of [p.bag, p.pockets ?? [], ...more])
    for (let i; quickRoom(p, id) > 0 && (i = list.findIndex((x) => baseId(x) === id)) >= 0; ) {
      p[id]++;
      removeUnit(list, i);
    }
  return true;
}
// Grenades within reach of G: those in their slot, or in the backpack and the
// pockets when no slot is theirs.
export const fragsAtHand = (p) =>
  inQuick(p, "frag")
    ? p.frag
    : [...p.bag, ...(p.pockets ?? [])].reduce(
        (n, id) => n + (baseId(id) === "frag" ? count(id) : 0),
        0,
      );
export function takeFrag(p) {
  if (!(fragsAtHand(p) > 0)) return false;
  if (inQuick(p, "frag")) p.frag--;
  else {
    const list = [p.bag, p.pockets ?? []].find((x) => x.some((id) => baseId(id) === "frag"));
    removeUnit(list, list.findIndex((id) => baseId(id) === "frag"));
  }
  return true;
}
// The quick slot that a type without one takes over when it is picked up: an empty
// one, the last first, because the player reaches for the first ones most often.
// Null when all of them are in use.
export const freeQuick = (p) => p.quickSlots?.findLast((id) => !(p[id] > 0)) ?? null;
export const canQuick = (p, id) => quickTypes.includes(baseId(id)) && (inQuick(p, id) || !!freeQuick(p));
export function transfer(p, loot, i) {
  const id = loot[i],
    base = baseId(id);
  if (!items[id]) return false;
  if (!inQuick(p, base) && canQuick(p, base)) p.quickSlots[p.quickSlots.indexOf(freeQuick(p))] = base;
  if (inQuick(p, base)) {
    // Fill the quick slot up to its limit; the rest goes to the backpack.
    const n = Math.min(count(id), quickRoom(p, base)),
      left = count(id) - n;
    p[base] += n;
    if (!left) {
      loot.splice(i, 1);
      return true;
    }
    loot[i] = stackId(base, left);
    if ([p.bag, p.pockets].includes(loot) || !addStack(p.bag, loot[i], capacity(p))) return n > 0;
  } else if (loot !== p.bag && magOf(id)) {
    // Picked-up magazines fill free slots first; the rest goes to the backpack.
    const n = slotMags(p, loot, i);
    if (n === count(id)) return true;
    if (!addStack(p.bag, loot[i], capacity(p))) return n > 0;
  } else if (!addStack(p.bag, id, capacity(p)) && (loot === p.pockets || !pocketAdd(p, id)))
    return false;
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
  if (mounts.includes(slot) && lentInHand(p)) return false;
  const set = loadout(p, slot),
    previous = set[slot];
  // The source must still fit once the old piece takes the new one's place.
  const rest = source.filter((_, k) => k !== i);
  if (previous) rest.push(previous);
  const bag = source === p.bag ? rest : p.bag;
  if (slot === "pack" && !room(bag, [], items[id].cells)) return false;
  if (source === p.bag && slot !== "pack" && !room(rest, [], capacity(p)))
    return false;
  // A stash over its limit still hands things out and takes them in exchange.
  if (
    source !== p.bag &&
    !room(setColumns(rest, columnsOf(source)), [], cargoLimit(source)) &&
    room(source, [], cargoLimit(source))
  )
    return false;
  set[slot] = id;
  source.splice(i, 1, ...(previous ? [previous] : []));
  if (slot === "pouch" && !spillMags(p)) {
    source.splice(i, previous ? 1 : 0, id);
    if (previous) set[slot] = previous;
    else delete set[slot];
    return false;
  }
  return true;
}
export function takeOff(p, slot, destination = p.bag) {
  const set = loadout(p, slot);
  if (!set[slot] || (mounts.includes(slot) && lentInHand(p))) return false;
  const limit = slot === "pack" ? 6 : capacity(p);
  const item = set[slot];
  if (!room(p.bag, destination === p.bag ? [item] : [], limit)) return false;
  if (destination !== p.bag && !room(destination, [item], cargoLimit(destination)))
    return false;
  destination.push(item);
  delete set[slot];
  if (slot === "pouch" && !spillMags(p)) {
    set[slot] = item;
    destination.pop();
    return false;
  }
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
      : power - Math.round(power * blunt);
    damage -= absorbed;
    const hp = penetration ? 0 : Math.max(0, vest.hp - plateHit);
    armorDamage = vest.hp - hp;
    const condition = vest.durability - Math.ceil(armorDamage / 5);
    broken = !hp || condition <= 0;
    if (condition <= 0) delete p.worn.vest;
    else p.worn.vest = vestId(vest.base, hp, condition);
  }
  p.hp = Math.max(0, p.hp - damage);
  // Blunt trauma through an intact plate never starts bleeding.
  const stopped = slot === "vest" && !penetration;
  if (
    p.recentHits &&
    !p.bleeding &&
    !stopped &&
    p.hp > 0 &&
    damage > 0 &&
    arms[type]
  ) {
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
// A grenade throws fragments at the whole body. Plates take two fifths of them
// and lose half a plate, or a whole one close to the blast.
export function blast(p, h) {
  const power = Math.round(h),
    guarded = protection(p) > 0,
    damage = Math.round(power * (guarded ? 0.6 : 1));
  let armorDamage = 0,
    broken = false;
  if (guarded) {
    const vest = items[p.worn.vest],
      hp = Math.max(0, vest.hp - plateHit * (power >= 60 ? 2 : 1));
    armorDamage = vest.hp - hp;
    const condition = vest.durability - Math.ceil(armorDamage / 5);
    broken = !hp || condition <= 0;
    if (condition <= 0) delete p.worn.vest;
    else p.worn.vest = vestId(vest.base, hp, condition);
  }
  p.hp = Math.max(0, p.hp - damage);
  if (p.recentHits && p.hp > 0 && damage >= 30) {
    p.bleeding = true;
    p.recentHits = [];
  }
  return guarded
    ? { damage, armorDamage, broken, slot: "vest" }
    : { damage, broken };
}
// The energy drink lifts the limit and the recovery while it lasts.
export const drinkTime = 90;
const drinkStamina = 40,
  drinkRegen = 1.5;
export const staminaMax = (p) =>
  perk(p, "stamina") + (p.boost > 0 ? drinkStamina : 0);
export function staminaStep(p, dt, wantsSprint) {
  if (wantsSprint && !p.exhausted && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - 16 * perk(p, "sprint") * dt);
    p.recovery = perk(p, "recovery");
    p.exhausted = p.stamina === 0;
    return true;
  }
  const available = Math.max(0, dt - p.recovery);
  p.recovery = Math.max(0, p.recovery - dt);
  p.stamina = Math.min(
    staminaMax(p),
    p.stamina + 22 * perk(p, "regen") * (p.boost > 0 ? drinkRegen : 1) * available,
  );
  if (p.stamina >= perk(p, "restart")) p.exhausted = false;
  return false;
}
export function tick(p, dt, distance) {
  if (p.bleeding) {
    p.bleedTime += dt / perk(p, "bleed");
    const seconds = Math.floor(p.bleedTime + 1e-8);
    p.bleedTime -= seconds;
    p.hp = Math.max(0, p.hp - seconds);
  }
  p.boost = Math.max(0, (p.boost ?? 0) - dt);
  p.time = Math.max(0, p.time - dt);
  p.escape = distance <= exit.r ? p.escape + dt : 0;
  if (p.hp <= 0) return "lost";
  if (!p.time) return "timeout";
  if (p.escape >= 4) return "won";
  return "play";
}
const stopsBleeding = (p, id) =>
  id === "bandage" ||
  id === "antibiotics" ||
  id === "surgicalKit" ||
  (id === "med" && perk(p, "stopBleed"));
export function supplyError(p, id, list, index) {
  if (id === "repair") {
    if (list ? list[index] !== id : !p.repair) return "No repair kit";
    const hat = items[p.worn.helmet];
    if (!hat) return "Equip a helmet first";
    return hat.durability === 100 ? "Helmet already repaired" : "";
  }
  if (
    ![...treatments, ...looseSupplies].includes(id) ||
    (list ? baseId(list[index]) !== id : !p[id])
  )
    return "No supplies left";
  if (id === "energyDrink") return p.boost > 0 ? "Still energized" : "";
  if (p.bleeding && stopsBleeding(p, id)) return "";
  if (items[id].heal) return p.hp >= 100 ? "Health full" : "";
  const vest = items[p.worn.vest];
  if (!vest) return "Equip a vest first";
  return vest.hp >= items[vest.base].hp ? "Armor full" : "";
}
// What to press against bleeding: the first quick slot that stops it, or null.
export const bleedCure = (p) =>
  ["bandage", "antibiotics", "med", "surgicalKit"].find(
    (id) => inQuick(p, id) && p[id] > 0 && stopsBleeding(p, id),
  ) ?? null;
export function use(p, id, list, index) {
  if (supplyError(p, id, list, index)) return false;
  if (items[id].heal) p.hp = Math.min(100, p.hp + perk(p, id));
  if (id === "energyDrink") {
    p.boost = drinkTime;
    p.stamina = staminaMax(p);
    p.exhausted = false;
  } else if (id === "repair") p.worn.helmet = items[p.worn.helmet].base;
  else if (stopsBleeding(p, id)) {
    p.bleeding = false;
    p.bleedTime = 0;
  } else if (id === "armor") {
    const vest = items[p.worn.vest];
    p.worn.vest = vestId(vest.base, vest.hp + plateHP, vest.durability);
  }
  if (list) removeUnit(list, index);
  else p[id]--;
  return true;
}
export function value(p) {
  return carried(p).reduce((sum, id) => sum + (items[id].value || 0), 0);
}
// Valuables sell at full value. Anything the shop stocks sells at a small fraction of
// its worn price, so found weapons and ammo never outearn the valuables.
export const buyback = plainPerks.buyback;
export function sellPrice(id, rate = buyback) {
  const { price } = itemInfo(id);
  return items[id].value ? price : Math.round(price * rate);
}
export const saleValue = (list) =>
  list.reduce((sum, id) => sum + sellPrice(id), 0);
export const xpRewards = {
  patrol: 15,
  raider: 40,
  headshot: 10,
  search: 5,
  extract: 250,
  // One point for each full step of extracted sale value.
  lootStep: 1000,
};
export const killXP = (raider, head) =>
  (raider ? xpRewards.raider : xpRewards.patrol) +
  (head ? xpRewards.headshot : 0);
export const extractionXP = (p) =>
  xpRewards.extract + Math.floor(saleValue(carried(p)) / xpRewards.lootStep);

const kg = {
  goldKey: 0.06,
  bullion: 1,
  spark: 3.2,
  ak: 3.6,
  badger: 2.6,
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
  scout: 1,
  pack: 2.5,
  militaryPack: 4.5,
  lightPouch: 0.25,
  chestRig: 0.6,
  knife: 0.32,
  core: 0.9,
  coin: 0.08,
  gear: 0.23,
  wire: 0.35,
  oil: 0.2,
  blood: 0.05,
  weaponParts: 0.6,
  antibiotics: 0.1,
  energyDrink: 0.3,
  frag: 0.4,
  tag: 0.03,
  cpu: 0.06,
  lens: 0.12,
  powerCell: 1.4,
  watch: 0.09,
  drive: 0.4,
  surgicalKit: 0.9,
  silverCase: 0.3,
  documents: 0.25,
  gpu: 1.2,
  sealedCrate: 4,
  militaryCrate: 6,
  techCrate: 5,
  gunCrate: 6,
  rareCrate: 5,
  fuel: 3.5,
  keycard: 0.02,
  scope: 0.46,
  zoomScope: 0.38,
  lightStock: 0.35,
  heavyStock: 0.62,
  quickBolt: 0.3,
  rangeChip: 0.1,
  quickChip: 0.1,
  stableChip: 0.3,
  energy: 0.45,
  ridge: 0.15,
  pulse: 0.14,
  badgerMag: 0.4,
  bigMag: 0.7,
};
// Up to here an operator moves at full speed. Every kilogram above takes its
// share, down to the slowest pace.
export const weightLimit = (p) => perk(p, "kg");
// A sprint with the knife in hand is this much faster. Fists give nothing.
export const knifePace = 1.08;
export const sprintPace = (p) =>
  p.index === FISTS && items[p.worn?.melee]?.melee ? knifePace : 1;
export const loadPace = (p) =>
  Math.max(0.8, 1 - 0.012 * Math.max(0, weight(p) - weightLimit(p)));
// Shop prices in credits. See docs/ECONOMY.md for the scale and rationale.
const prices = {
  goldKey: 200000,
  spark: 52000,
  ak: 64000,
  badger: 42000,
  summit: 95000,
  kite: 18000,
  bandage: 1800,
  repair: 14000,
  med: 6500,
  armor: 6500,
  // Not for sale either. The price sets what a found one sells for.
  frag: 9000,
  lightHelmet: 14000,
  heavyHelmet: 68000,
  helmet: 32000,
  basicVest: 12000,
  lightVest: 28000,
  vest: 58000,
  scout: 9000,
  pack: 34000,
  militaryPack: 85000,
  lightPouch: 6000,
  chestRig: 28000,
  knife: 9000,
  // Attachments are priced by grade: strong recoil parts cost a gun or more.
  reflex: 12000,
  greenDot: 45000,
  comp: 18000,
  // Not for sale. The price sets what a found one sells for.
  rangeChip: 70000,
  quickChip: 70000,
  stableChip: 70000,
  lightStock: 12000,
  heavyStock: 40000,
  quickBolt: 40000,
  grip: 24000,
  angle: 14000,
  scope: 28000,
  zoomScope: 36000,
  silencer: 34000,
  phantom: 62000,
  energy: 4500,
  pulse: 1800,
  ridge: 2400,
  badgerMag: 4000,
  bigMag: 9000,
};
export function itemInfo(id) {
  const data = items[id],
    base =
      data.base ??
      data.stackBase ??
      data.magBase ??
      (data.durability ? data.slot : id);
  // A partial magazine weighs its empty shell plus the rounds left in it.
  const fill = data.magBase ? data.rounds / magCap(base) : 1;
  let mass =
    (kg[base] ?? 0.22) * count(id) * (data.magBase ? 0.3 + 0.7 * fill : 1);
  let price =
    ((data.value ?? prices[base] ?? 0) *
      count(id) *
      fill *
      (data.durability ?? 100)) /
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
// Mass of one round per magazine pool.
const roundKg = [0.015, 0.012, 0.03, 0.009];
// What the operator wears and holds is worth in the shop, by its condition and
// rounds. The backpack, the pockets and the safe case count as loot.
export function gearValue(p) {
  const ids = [
    ...(p.mags ?? []),
    ...Object.values(p.worn),
    ...p.mods.flatMap((m) => Object.values(m)),
    gunIds[p.primary],
    gunIds[p.sidearm],
  ].filter(Boolean);
  return Math.round(
    ids.reduce((sum, id) => sum + itemInfo(id).price, 0) +
      quickTypes.reduce((sum, id) => sum + (p[id] ?? 0) * itemInfo(id).price, 0),
  );
}
export function weight(p) {
  const ids = [
    ...carried(p),
    ...(p.mags ?? []),
    ...Object.values(p.worn),
    ...p.mods.flatMap((m) => Object.values(m)),
    gunIds[p.primary],
    gunIds[p.sidearm],
  ];
  return (
    ids.filter(Boolean).reduce((n, id) => n + itemInfo(id).mass, 0) +
    quickTypes.reduce((sum, id) => sum + (p[id] ?? 0) * kg[id], 0) +
    p.ammo.reduce((sum, n, i) => sum + n * roundKg[ammoPool(i)], 0) +
    p.reserve.reduce((sum, n, i) => sum + n * roundKg[i], 0)
  );
}
