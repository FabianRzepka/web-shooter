import { preferences, readSettings, saveSettings, settingsPanel } from "./settings.js";
import { beginSupply, tickSupply } from "./supplies.js";
import {
  cargoAction,
  minCells,
  reservedCells,
  releaseCells,
  pinCell,
} from "./profile.js";
import {
  posts,
  rivals,
  deployment,
  hostile,
  notice,
  resetMind,
  tactics,
  turnToward,
} from "./ai.js";
import { locationAt, locations } from "./locations.js";
import { createArena, teammateMark } from "./arena.js";
import {
  armorChoice,
  away,
  choicesOf,
  classes,
  classKit,
  createMatch,
  drawClasses,
  editLoadout,
  eliteAim,
  goals,
  home,
  kindChoice,
  loadoutChoice,
  newLoadout,
  arenaStep,
  highRoute,
  navWalls,
  pickLane,
  pickSpawn,
  respawnTime,
  roster,
  scoreKill,
  spawnYaw,
  tickMatch,
  tickRound,
  wornArmor,
  classMods,
} from "./tdm.js";
import {
  cardStatus,
  classPicker,
  clearMatch,
  loadoutEditor,
  matchReport,
  reportKill,
  showBoard,
  showMatch,
  showRespawn,
} from "./matchHud.js";
import { aimError, aimHeight, burstPause, burstSize, gauss } from "./botAim.js";
import {
  camperChance, drawCamp, drawRole, easyError, easyPause, focused, focusError, hearing, leadOf, roles,
} from "./roles.js";
import {
  askText, botCount, difficulties, difficultyChoice, difficultyPerks, difficultyPicker, drawGuards, plain, strength, thin,
} from "./difficulty.js";
import { cardsLeft, issues, menuCards } from "./issue.js";
import { checksOf, fetch as fetchItem, fill, fillPlan } from "./ready.js";
import { cardsPage, checkBar, choicePanel, fillLabel } from "./prepView.js";
import { campNest } from "./campNest.js";
import {
  rollSupply,
  stockPlace,
  dropsCard,
  dropPrize,
  patrolKit,
  supplyTypes,
  beginSearch,
  advanceSearch,
  rareGrades,
  resetSearch,
  searching,
  stocked,
  tagChance,
} from "./loot.js";
import {
  showMagazine,
  crack,
  reportHit,
  clearCombat,
  countXP,
} from "./combatHud.js";
import { nextMarker } from "./hitMarker.js";
import { traceBoards, testKits } from "./targets.js";
import { createRange, dummyCount, dummyTier, dummyX, dummyZ } from "./range.js";
import {
  fresh,
  spare,
  alertRadius,
  reloadMagazine,
  canReload,
  combineAll,
  carried,
  loadPace,
  canQuick,
  isLent,
  used,
  vaultTakes,
  pocketFits,
  partMags,
  pourable,
  addStack,
  baseId,
  quickTypes,
  inQuick,
  placeQuick,
  bindQuick,
  fragsAtHand,
  takeFrag,
  sprintPace,
  quickKey,
  assignQuick,
  quickMax,
  perk,
  quickRoom,
  magOf,
  magFits,
  gunMag,
  gunCap,
  slotMags,
  room,
  capacity,
  cargoLimit,
  loadGun,
  unloadGun,
  count,
  magazines,
  ammoPool,
  melee,
} from "./rules.js";
import { contactPass } from "./contact.js";
import { daylight } from "./daylight.js";
import { occlusion } from "./occlusion.js";
import { setMood } from "./mood.js";
import { operatorDetail, restHidden } from "./detail.js";
import { wallIndex, footprint, setWall, localRay, localPoint, pushOutside } from "./collision.js";
import { createFalls } from "./falls.js";
import {
  climb,
  elevation,
  slip,
  terrainDistance,
  terrainCollider,
  tooSteep,
} from "./terrain.js";
import { createBlood } from "./blood.js";
import {
  swapMod,
  equipGun,
  stowGun,
  gunSlot,
  toggleHands,
  FISTS,
} from "./rules.js";
import { aimedShot, advance, scopedShot, zoneDamage } from "./flight.js";
import {
  blastNoise,
  blastPower,
  committed,
  drawHand,
  emptyHand,
  fragLeft,
  fragPlace,
  fuse,
  lobFrag,
  newFrag,
  planLob,
  newHand,
  newPath,
  reach as blastReach,
  stepFrag,
  aiming,
  handShare,
  pressHand,
  releaseHand,
  stepHand,
  stowHand,
  switchHand,
  throwFrag,
  tracePath,
} from "./frag.js";
import { throwArc } from "./throwArc.js";
import { valuableModel } from "./valuables.js";
import { dropGuard, planDrop, dropSpots, tickDrop } from "./airdrop.js";
import { airdropScene } from "./airdropScene.js";
import { drawRegion } from "./region.js";
import {
  detachMods,
  rememberStorage,
  shiftItem,
  moveItem,
  starter,
  kitOf,
  operator,
  readProfile,
  deploy,
  fitQuick,
  saveText,
  pocketIn,
  vaultIn,
  turnItem,
  closeVault,
  pourMag,
  settle,
  profileKey,
  startingCredits,
} from "./profile.js";
import { credits } from "./money.js";
import { countKill, refill, settleMatch } from "./cards.js";
import { credit, progress } from "./ranks.js";
import {
  cheer,
  playXP,
  showCareer,
  showUnlocks,
  xpReport,
} from "./career.js";
import { baseNeeds } from "./production.js";
import { countEvent, countMatch, countRaid } from "./stats.js";
import { askedBy, blockedGoals, missionAt, needs, record, renew, spares, takenNow, waiting } from "./missions.js";
import { allItems, buyCase, caseLimit, caseTakes, cases, fillCase, kindOf, ownedOf, sortOut, store } from "./cases.js";
import { swapsAt } from "./swaps.js";
import { missionList, missionReport, showDaily, showMissions } from "./missionView.js";
import { contactPerks, freePoints, perksOf } from "./skills.js";
import { showSkills } from "./skillView.js";
import { showTimeline } from "./timeline.js";
import {
  raidStats,
  extractionReport,
  deathReport,
  countUp,
} from "./debrief.js";
import { confirmHit, createBotShotGain, feedbackGain, mixer } from "./sound.js";
import {
  newStance,
  newGait,
  advanceGait,
  updateCarry,
  updateAim,
  raiseTime,
  latchTime,
  boltPose,
  boltSounds,
  landingPose,
  spreadRadius,
  sampleDisk,
  updateStance,
  impulseState,
  impulse,
  recover,
  jumpState,
  vertical,
  edgeTurn,
  queueJump,
} from "./movement.js";
import { lobby } from "./lobby.js";
import { operatorViews, wardrobePanel } from "./wardrobe.js";
import { lookSwatch, sampleLook, wearBadges } from "./uniform.js";
import { loadPrints } from "./art.js";
import { lookPicture } from "./lookPictures.js";
import * as T from "three";
import { stairFlight, stairPace, trackStairs } from "./stairs.js";
import { V, flat, ball, glow, pi } from "./art.js";
import { hero, enemy } from "./hero.js";
import {
  alarmRoutes,
  withinSector,
  newSafe,
  turnKey,
  tickSafe,
  lockPuzzle,
  newCardLock,
  swipeCard,
  backupPosts,
} from "./sector.js";
import { createWorld, stepSound } from "./world.js";
import {
  spawnPoints,
  staminaStep,
  compatible,
  drawExit,
  arms,
  items,
  transfer,
  tick,
  equip,
  weapon,
  hurt,
  blast,
  value,
  takeOff,
  loadout,
  sellPrice,
  saleValue,
  killXP,
  extractionXP,
  xpRewards,
  mounts,
  lentAt,
  lentInHand,
} from "./rules.js";
import { lensState, stepLens, showLens, turnZoom } from "./lens.js";
import { boom, hipFov, lookState, stepLook, turnLook, viewFov } from "./view.js";
import { breathState, stepBreath } from "./breath.js";
import { $, gear, resizeHud, mapDraw, icon, useSlotArt, useSlotPaint } from "./hud.js";

import { inventory, bindInventory, lentText, magLists } from "./inventory.js";
import { studio } from "./inspect.js";
import { prepareAtlas } from "./thumbnails.js";
import { loadWeapons } from "./assets/weapons.js";
import { loadPaint } from "./paintMaps.js";
import { loadProps } from "./assets/props.js";
import { loadOperator } from "./assets/operator.js";
import weaponAssets, { propAssets, thumbnailArt, operatorAsset } from "virtual:weapon-assets";
import vestHit from "./assets/hit-vest.wav?url";
import helmetHit from "./assets/hit-helmet.wav?url";
import fleshHit from "./assets/hit-flesh.wav?url";
import headHit from "./assets/hit-head.wav?url";
import killHit from "./assets/hit-kill.wav?url";
import boltOpen from "./assets/bolt-open.wav?url";
import boltClose from "./assets/bolt-close.wav?url";
import ridgeShot from "./assets/ridge-shot.wav?url";
import ridgeQuiet from "./assets/ridge-quiet.wav?url";
import { shotRecordings } from "./shotRecordings.js";
import { categories, shopView, trade } from "./shop.js";
import { deedsWon, openedBetween, skinWonText } from "./unlocks.js";
import { buyModule, finishBuilding, moduleLevel, modules, sizeStash, stashFits, storeAll } from "./base.js";
import { baseScene } from "./baseScene.js";
import { burn } from "./generator.js";
import { rentLeft, vaultCells, vaultTime } from "./vault.js";
import { basePicture } from "./basePictures.js";
import { showBase } from "./baseView.js";
import { boostOf, boostText, spendBoost } from "./training.js";
import { openCrate } from "./crateView.js";
import { readyModules } from "./production.js";
import {
  suppressionState,
  pressure,
  settle as settlePin,
  clearSuppression,
  look,
  woundDrain,
} from "./suppression.js";
const boot = $("boot");
const tips = [
  "Stored items are always safe. Everything you carry can be lost.",
  "Hold Shift while scoped in to steady your aim.",
  "Crouch with C to stay behind low cover.",
  "Only one tunnel is open in each raid. Press M to find it.",
  "The raid keeps running while your inventory is open.",
  "Press V to switch shoulders before leaning out of cover.",
];
function briefing(kicker, title) {
  boot.querySelector(".kicker").textContent = kicker;
  if (title) boot.querySelector("strong").textContent = title;
  boot.querySelector(".tip").textContent =
    tips[Math.floor(Math.random() * tips.length)];
}
briefing("Extraction shooter");
function loading(percent, label) {
  boot.querySelector("progress").value = percent;
  boot.querySelector(".track i").style.transform = `scaleX(${percent / 100})`;
  boot.querySelector(".load b").textContent = percent + "%";
  boot.querySelector("[role=status]").textContent = label;
  // Give the browser a paint before the next synchronous generation pass.
  return new Promise((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  );
}
// A new browser stalls for 0.1 to 0.3 s when it first draws the gradients of
// these marks. Draw faint copies behind the bar, not at the first hit.
function drawMarksOnce() {
  const copies = ["damageArc", "red", "pinned", "pinMarks"].map((id) => {
    const copy = $(id).cloneNode(true);
    copy.hidden = false;
    for (const node of [copy, ...copy.children])
      node.style.cssText = "display:block;opacity:0.01;transition:none;animation:none";
    copy.style.position = "fixed";
    return copy;
  });
  boot.append(...copies);
  return () => copies.forEach((copy) => copy.remove());
}
await loading(5, "Initializing graphics…");
let preview;
$("download").hidden = !location.hostname.endsWith(".chatgpt.site");
const canvas = $("game");
const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
if (!gl) {
  $("notice").textContent =
    "WebGL 2 required. Enable hardware acceleration in your browser.";
  throw Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({
  canvas,
  context: gl,
  alpha: true,
  antialias: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.045, 500);

const recordings = {
  boltOpen, boltClose, ridgeShot, ridgeQuiet,
  vest: vestHit, helmet: helmetHit, flesh: fleshHit, head: headHit, clear: killHit,
  ...shotRecordings,
};
async function loadRecordings() {
  await Promise.all(Object.entries(recordings).map(async ([name, url]) => {
    if (url.startsWith("data:")) return;
    const response = await fetch(url);
    if (!response.ok) throw new Error(url + " returned " + response.status);
    recordings[name] = new Uint8Array(await response.arrayBuffer());
  }));
}

await loading(10, "Preparing equipment…");
try {
  await Promise.all([loadWeapons(weaponAssets), loadProps(propAssets), loadOperator(operatorAsset), prepareAtlas(), loadPaint(), loadRecordings()]);
} catch (error) {
  boot.querySelector("[role=status]").textContent = error.message;
  throw error;
}
const menu = lobby(
  renderer,
  (kit) => {
    if (!sound) {
      notify("Turn on sound in the top right corner.");
      return;
    }
    enableAudio();
    playShot(kit.index, weapon(kit.index, kit.mods).noise);
  },
  (name) => {
    if (!sound) {
      notify("Turn on sound in the top right corner.");
      return;
    }
    enableAudio();
    soundEffect(name, name === "hurt" ? 0.29 : feedbackGain[name]);
  },
);
await loading(20, "Generating terrain…");
const raid = await createWorld(scene, loading);
await loading(70, "Preparing training range…");
const flight = stairFlight(raid.walls);
const scenery = scene.children.filter(
  (n) => !n.isLight && n !== raid.sky && n.visible,
);
const rangeRoom = createRange(scene);
const arena = createArena(scene);
const arenaFlights = [-1, 1].flatMap((side) =>
  [-1, 1].map((end) => stairFlight(arena.walls.filter(
    (w) => w.stair && w.x * side > 0 && w.z * end > 0,
  ))),
);
function flightAt(v) {
  return match ? arenaFlights[(v.x > 0 ? 2 : 0) + (v.z > 0 ? 1 : 0)] : flight;
}
const raidWalls = wallIndex(raid.walls),
  arenaWalls = wallIndex(arena.walls);
// Team deathmatch state, or null outside that mode.
const armorKey = "outpost-tdm-armor",
  kindKey = "outpost-tdm-mode",
  loadoutKey = "outpost-tdm-loadouts";
let match = null,
  classIndex = 0,
  armor = armorChoice(),
  matchKind = kindChoice(),
  loadouts = loadoutChoice(),
  // The loadout open in the editor, or null.
  editing = null;
try {
  loadouts = loadoutChoice(JSON.parse(localStorage.getItem(loadoutKey)));
} catch {}
try {
  matchKind = kindChoice(localStorage.getItem(kindKey));
  armor = armorChoice(JSON.parse(localStorage.getItem(armorKey)));
} catch {}
function nearby(point, reach) {
  if (match) return arenaWalls(point, reach);
  return practice ? rangeRoom.walls : raidWalls(point, reach);
}
let world = raid,
  practice = false;
const actor = hero(scene),
  drawMap = mapDraw(world.trees);

await loading(76, "Initializing physics…");
const raidFalls = await createFalls(world.walls, terrainCollider),
  arenaFalls = await createFalls(arena.walls);
let falls = raidFalls;
raid.bunker.doors.watch(raidFalls.refresh);
await loading(80, "Loading operators…");
const patrolCount = posts.length + rivals;
const alarmCount = patrolCount + alarmRoutes.length;
const backupCount = alarmCount + backupPosts.length;
let safe, puzzle, cardLock;
// Posts, rivals, the alarm team of the safe, the backup of the bunker and the
// raider who waits near the exit in some raids.
const guards = Array.from(
  { length: backupCount + 1 },
  (_, i) => {
    const route = alarmRoutes[i - patrolCount],
      start = backupPosts[i - alarmCount];
    const camper = i === backupCount,
      raider = camper || (i >= posts.length && i < patrolCount);
    const [x, z] = route?.[0] ?? start ?? posts[i] ?? [0, 0];
    // Close quarters: every second guard of the bunker carries the SMG.
    const look = locationAt(x, z)?.id === "bunker" && i % 2 ? { guns: [4] } : {};
    if (camper) look.guns = [2];
    return { ...enemy(scene, i, raider, look), x, z, i, route, raider, start, camper };
  },
);
let bots = guards;
// Allies and opponents for team deathmatch. They join the scene
// only during a match, so raids do not pay for them.
const squad = roster.map(({ name, team }, i) => {
  const b = enemy(scene, i, true, {
    guns: classes.map((c) => c.gun),
    variant: team === home ? 4 : 5,
  });
  if (team === home) b.mark = teammateMark(b.root);
  return Object.assign(b, { i, name, team, raider: true, x: 0, z: 0, hp: 0 });
});
// Where the player and the rivals enter, and the only open exit.
let entry = Math.random,
  exitDraw = Math.random,
  zoneDraw,
  insertion = spawnPoints[0],
  way = drawExit();
for (const b of [...guards, ...squad]) {
  b.detail = operatorDetail(b.root);
  // Build the distant shapes now. Otherwise the first fighters that walk away
  // stall the match for 10 to 20 ms each.
  for (const far of [30, 60, 0]) b.detail(far * far, 1);
  b.loose = new T.Group();
  b.loose.visible = false;
  scene.add(b.loose);
  b.toss = new V();
  b.nodes = [b.root, b.shadow, b.loose];
  if (b.team) continue;
  b.cache = b.pack.clone();
  b.cache.visible = false;
  b.cache.scale.setScalar(1.25);
  scene.add(b.cache);
}
const sunlight = daylight(scene, world.sun, renderer);
// Raids play at dusk. The range and the TDM hall keep their neutral light.
const relight = (name) => sunlight.aim(setMood(name, scene, raid.lights));
relight("dusk");
// The raid's wide sun map is static. The arena is small enough to keep
// characters in it (see daylight.js).
const raidMovers = [actor.root, ...guards.flatMap((b) => [b.root, b.loose, b.cache])];
const shadowMovers = () => (match ? null : raidMovers);
// The range and the TDM hall are small enough for the ordinary sun maps.
const castFar = (all) =>
  sunlight.cast(!match && !practice && prefs.farShadows === "Far" ? raidMovers : null, pos, all, camera);
for (const b of squad) scene.remove(...b.nodes);
const renderWorld = contactPass(renderer, scene, camera);
// Raids leave out people who stand behind walls.
const cover = occlusion(scene, camera);
let lastShadow = -Infinity;
const keys = new Set(),
  clamp = T.MathUtils.clamp;
let stance = newStance(),
  fx = impulseState(),
  shotQueued = 0;
let jump = jumpState(),
  turnX = 0,
  turnY = 0,
  edgeX = 0,
  edgeY = 0,
  gait = newGait(),
  running = 0;
let p,
  mode = "menu",
  // The briefing before a raid: { tab, asked, pick }, or null.
  prep = null,
  yaw = 0,
  gaze = lookState(),
  pitch = -0.115,
  vy = 0,
  time = 0,
  frame = 0,
  last = 0,
  near = null,
  loot = null;
let supply = null;
let reload = 0,
  cool = 0,
  ads = 0,
  lens = lensState(),
  lensFixed = true,
  lensSteps = null,
  // Chosen step of the zoom optic and the magnification on its way there.
  zoomStep = 0,
  magnified = 0,
  breath = breathState(),
  // Time left on the bolt, and whether a round is ready to fire.
  bolt = 0,
  chambered = true,
  sighting = false,
  trigger = false,
  aim = false,
  hit = 0,
  red = 0,
  feedback = 0;
const prefs = readSettings();
let { soundCheck: sound, quality, sensitivity, fpsCheck: showFps } = prefs;
const shadowLevels = { Low: 0.65, High: 1, Ultra: 1.25 };
const shadowScale = () => shadowLevels[prefs.shadows] ?? quality;
const effectScale = () => prefs.effects === "Auto" ? quality : Number(prefs.effects === "On");
const velocity = new V(),
  front = new V(),
  right = new V(),
  ray = new T.Ray(),
  point = new V(),
  pos = actor.root.position;
const playerTarget = {
  player: true,
  get team() {
    return match ? home : undefined;
  },
  root: actor.root,
  get duck() {
    return stance.crouch;
  },
  get hp() {
    return p.hp;
  },
};
const ai = tactics(
  raid.walls,
  guards,
  raid.containers,
  playerTarget,
  clearSight,
  move,
  Math.random,
  [],
  () => way,
  tooSteep,
  botFrag,
);
raid.bunker.doors.watch(ai.nav.refresh);
const teamAI = tactics(
  navWalls,
  squad,
  [],
  playerTarget,
  clearSight,
  move,
  Math.random,
  goals,
);
const raiderAim = {
  error: aimError,
  burst: burstSize,
  pause: burstPause,
  height: aimHeight,
  reaction: () => 0.28 + Math.random() * 0.32,
};
// The light in the scope of a marksman who aims at the player.
const glints = Array.from({ length: 4 }, () => {
  const m = glow(scene, 0, 0, 0, 1, 0xeaf6ff, 0);
  m.visible = false;
  return m;
});
// What the camper leaves around his nest: casings, a can and a mat.
const nest = campNest(scene);
let campDraw = Math.random,
  // Tests may send him to an easy raid too.
  campForced = false;
// The difficulty of this raid and the one that tests ask for.
const difficultyKey = "outpost-raid-difficulty";
let tier = difficulties[1],
  tierForced = null;
function chosenTier() {
  let saved = null;
  try {
    saved = localStorage.getItem(difficultyKey);
  } catch {}
  return tierForced ?? difficultyChoice(saved, progress(account.xp).level);
}
const flashLight = new T.PointLight(0xffa646, 0, 3.8, 1.7);
scene.add(flashLight);
let flashPending = false;
const smoke = Array.from({ length: 6 }, () => {
  const puff = glow(scene, 0, 0, 0, 0.1, 0xccc6ba, 0);
  puff.visible = false;
  return { puff, age: 1 };
});
let nextPuff = 0;
const star = new T.Group();
actor.tip.add(star);
const hot = new T.MeshBasicMaterial({
  color: 0xfff9c5,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const flame = new T.OctahedronGeometry(1);
for (let j = 0; j < 7; j++) {
  const shard = new T.Mesh(flame, hot);
  const a = j * 2.399;
  shard.position.set(0.055 * Math.sin(a), 0.055 * Math.cos(a), -0.13);
  shard.scale.set(0.031, 0.035, 0.13 + 0.06 * (j % 3));
  shard.rotation.set(0.58 * Math.cos(a), -0.58 * Math.sin(a), a);
  star.add(shard);
}
const flash = glow(actor.tip, 0, 0, 0, 0.72, 0xffcb50, 1);
let audio,
  sfx,
  volume = prefs.loudness / 100;
const pin = suppressionState();
let pinShown = "";
// Vignette, corner blur, faint fringe, side smear and muffled hearing while
// pinned; the colour drain follows low health instead.
// Touches the DOM and audio only when the rounded values change.
function paintPin() {
  const v = look(pin);
  const drain = mode === "play" || mode === "bag" ? woundDrain(p?.hp ?? 100) : 0;
  renderWorld.suppress(v.fringe, v.smear, v.dx, v.dy, drain, v.chroma);
  const key = Math.round(v.vignette * 40) + ":" + Math.round(v.muffle * 20);
  if (key === pinShown) return;
  pinShown = key;
  $("pinned").style.opacity = v.vignette;
  $("pinned").hidden = v.vignette <= 0;
  sfx?.muffle?.(v.muffle);
}
// A short streak at the screen edge on the side a round passed or struck.
let streakNext = 0;
function pinStreak(offset) {
  const local = offset.clone().applyQuaternion(camera.quaternion.clone().invert());
  const angle = Math.atan2(-local.y, local.x);
  const marks = $("pinMarks").children;
  const mark = marks[streakNext++ % marks.length];
  mark.style.transform =
    "translate(-50%,-50%) rotate(" + angle + "rad) translateX(34vmin)";
  mark.animate(
    [
      { opacity: 0, scale: "0.6 1" },
      { opacity: 0.9, scale: "1 1", offset: 0.15 },
      { opacity: 0, scale: "1.3 0.8" },
    ],
    { duration: 650, easing: "ease-out" },
  );
  return local;
}
function soundEffect(name, gain = 1, pan = 0, rate = 1) {
  if (sound) sfx?.play(name, gain, pan, rate);
}
function updateVolume() {
  if (sfx)
    sfx.master.gain.setTargetAtTime(
      sound ? volume : 0,
      audio.currentTime,
      0.015,
    );
}

function beep(
  hz,
  duration = 0.08,
  volume = 0.05,
  type = "sine",
  end = hz * 0.63,
) {
  if (!audio || !sound) return;
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  o.type = type;
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(gain);
  gain.connect(sfx.master);
  o.start();
  o.stop(t + duration);
}
function resize() {
  resizeHud();
  menu.invalidate();
  const scale =
    quality >= 1 ? Math.max(quality, Math.min(devicePixelRatio, 1.5)) : quality;
  renderer.setPixelRatio(Math.min(scale, (2240 / innerWidth) * quality));
  renderer.setSize(innerWidth, innerHeight, false);
  sunlight.quality(shadowScale());
  renderWorld.look(prefs);
  renderer.shadowMap.needsUpdate = true;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
window.onresize = () => {
  placeClose();
  placeCase();
  resize();
  if (mode === "base") page.resize();
};
resize();
let account = starter(startingCredits),
  saveEnabled = true;
function save() {
  if (!saveEnabled) return false;
  try {
    rememberStorage(account);
    localStorage.setItem(profileKey, saveText(account));
    return true;
  } catch {
    saveEnabled = false;
    notify("Local storage unavailable • Session only");
    return false;
  }
}
function showCards() {
  const text = cardStatus(account.cards);
  if ($("tdmCards").innerHTML !== text) $("tdmCards").innerHTML = text;
}
// Cards return while the menu is open. Older profiles may start a timer here.
setInterval(() => {
  if (mode === "menu") {
    showCards();
    showAgenda();
    showMenuKits();
  }
}, 15000);
// Daily and weekly missions change by the clock, but never during a raid.
function showAgenda() {
  const paid = renew(account);
  if (paid.xp) {
    save();
    notify("Finished missions paid out • +" + paid.xp.toLocaleString("en-US") + " XP");
    showCareer(account.xp, $("career"), $("points"), freePoints(account));
    $("balance").textContent = credits(account.credits, true);
  }
  showDaily(account, $("daily"));
  const ready = waiting(account);
  $("missionCount").hidden = !ready;
  $("missionCount").textContent = ready;
  showBaseCount();
}
// Modules with finished work, on the Base tab.
function showBaseCount() {
  const { length } = readyModules(account, Date.now());
  $("baseCount").hidden = !length;
  $("baseCount").textContent = length;
}
setInterval(() => {
  if (!account.inRaid) showBaseCount();
}, 5000);
// Fuel burns only while the game is open, raids included. A long gap means that
// the computer slept, so it does not count.
let burnt = Date.now(),
  burning = 0;
setInterval(() => {
  const now = Date.now(),
    passed = now - burnt;
  burnt = now;
  const built = finishBuilding(account, now);
  if (built.length) {
    save();
    for (const id of built)
      notify(id === "stash" ? "Base • Level " + account.base.stash + " ready" : (modules[id]?.name ?? "Drone") + " • Level " + moduleLevel(account, id) + " ready");
  }
  if (passed < 9e4 && burn(account, passed, now) && ++burning % 30 === 0 && !account.inRaid) save();
}, 1000);
// The location around something, for missions that belong to one.
const siteAt = ({ x, z }) => locationAt(x, z)?.id;
// Tell open missions what happened. Practice and team deathmatch do not count.
function missionEvent(event) {
  if (practice || match) return;
  event.tier = tier.id;
  countEvent(account, event);
  const won = deedsWon(account, event);
  let ready = won.length > 0;
  for (const look of won) {
    stats.skins.push(look);
    notify("Unlocked • " + look.name);
  }
  for (const m of record(account, event)) {
    stats.missions.add(m.key);
    if (m.state !== "ready") continue;
    ready = true;
    notify("Mission ready • " + m.title);
  }
  if (ready) save();
}
// Skills or contacts changed while the operator stands in the menu.
function refreshPerks() {
  p.perks = perksOf(account);
  p.vaultCells = vaultCells(account);
  sizeStash(account);
  p.stamina = perk(p, "stamina");
  fitQuick(p, account.stash, p.perks);
  account.kit = kitOf(p);
}
// The rent of the safe case may have run out since the last look.
function refreshCase() {
  if (account.inRaid || practice || match) return;
  p.vaultCells = vaultCells(account);
  account.kit = kitOf(p);
  if (!closeVault(account)) return;
  p.vault = [];
  save();
  notify("Safe case expired • Its things are in the stash");
}
// The Missions tab and the skill tree fill the screen under the top bar.
let page = null;
function openMissions(reset) {
  state("missions");
  renew(account);
  const { slot } = account.swaps ?? {};
  // The offers are drawn once, so a new visit does not roll others.
  if (swapsAt(account, Date.now()).slot !== slot) save();
  page = showMissions(modal, account, {
    paint: paintItems,
    reset,
    changed(paid, got) {
      if (got) notify("Swapped • " + [...new Set(got)].map((id) => items[id].name).join(", ") + " in your stash");
      if (paid) {
        refreshPerks();
        const before = account.xp - paid.xp;
        const party = cheer(
          $("veil"),
          before,
          paid.xp,
          openedBetween(
            account,
            progress(before).level,
            progress(account.xp).level,
          ),
          { paint: paintItems, sound: levelSounds },
        );
        if (party) stopCount = party;
        else levelSounds.prize();
        notify(
          (paid.contact
            ? contactPerks[paid.contact][0] + " unlocked • "
            : "") +
            "+" +
            paid.xp.toLocaleString("en-US") +
            " XP • +" +
            credits(paid.credits) +
            (paid.card ? " • " + paid.card.name + " kit card" : ""),
        );
      } else beep(660, 0.09, 0.05, "triangle", 880);
      save();
      displayKit();
    },
  });
}
// The bunker is only built when somebody looks at it.
let bunker;
function openBase() {
  state("base");
  page = showBase(modal, account, {
    scene: (bunker ??= baseScene(renderer)),
    openStash: () => openTab("stash"),
    openShop(id) {
      shopCategory = "Base";
      openTab("shop");
      modal.querySelector('[data-look="module:' + id + '"]')?.scrollIntoView({ block: "center" });
    },
    paint: paintItems,
    sound: levelSounds,
    reveal: (name, list) =>
      openCrate($("veil"), name, list, { paint: paintItems, sound: levelSounds }),
    changed(what, text) {
      if (what === "full") {
        notify("Not enough space in the stash");
        return beep(150, 0.16, 0.05, "triangle", 110);
      }
      if (what === "case" || what === "boost") refreshPerks();
      save();
      displayKit();
      if (["buy", "case", "boost"].includes(what)) levelSounds.prize();
      else if (what === "take" || what === "cash") {
        notify((what === "cash" ? "+" + text : text + " • In your stash"));
        beep(660, 0.09, 0.05, "triangle", 880);
      } else beep(300, 0.14, 0.07, "triangle", 190);
    },
  });
}
function openSkills() {
  wardrobe.show(null);
  state("skills");
  page = showSkills(modal, account, {
    tabs: operatorViews,
    changed(what) {
      refreshPerks();
      save();
      displayKit();
      if (what === "learn") beep(620, 0.16, 0.06, "triangle", 1240);
      else beep(420, 0.16, 0.05, "triangle", 260);
    },
  });
}
// Fill every [data-product] holder inside `root` with its render.
function paintItems(root) {
  preview ??= studio(renderer, actor);
  // The large picture of a skin is rendered live.
  for (const { dataset } of root.querySelectorAll('[data-large][data-look^="skin:"]')) {
    dataset.product = "spark";
    dataset.skin = dataset.look.slice(5);
    delete dataset.look;
  }
  preview(p, account.skins, root);
  for (const holder of root.querySelectorAll("[data-look] > i")) {
    const { look, worn, large } = holder.parentElement.dataset;
    const [kind, name] = look.split(":");
    if (["room", "stash", "module", "decor"].includes(kind)) {
      holder.innerHTML = basePicture(kind, name);
      continue;
    }
    // Prints and outfits are always worn, patches only in the timeline.
    if (kind !== "patch" || worn !== undefined)
      drawLook(holder, kind, name, large !== undefined);
    else lookSwatch(holder, kind, name);
  }
}
const lookPictures = new Map();
// The operator has no pose before the first picture of the lobby.
let lobbyReady;
const lobbyDrawn = new Promise((done) => (lobbyReady = done));
// `own` is one of the player's outfits, which can change under its name.
async function drawLook(holder, kind, name, large, own) {
  const key =
    kind + ":" + (own ? JSON.stringify(own) : name) + (large ? ":large" : "");
  const ready = !own && !large && (await lookPicture(kind + ":" + name));
  if (ready) lookPictures.set(key, ready);
  if (!lookPictures.has(key)) {
    await Promise.all([loadPrints(), lobbyDrawn]);
    if (!lookPictures.has(key)) {
      const { look, view } = sampleLook(kind, name, own);
      menu.dye(look);
      wearBadges(look);
      lookPictures.set(key, large ? menu.snapshot(view, 900, 560) : menu.snapshot(view, 300, 190));
      wardrobe?.rewear();
    }
  }
  const img = new Image();
  img.alt = "";
  img.draggable = false;
  img.src = lookPictures.get(key);
  holder.replaceChildren(img);
}
// The button of the timeline leads to the place of an unlock.
function showUnlock({ kind, id }) {
  if (kind === "item") {
    shopCategory = Object.keys(categories).find((name) =>
      categories[name].includes(id),
    );
    openTab("shop");
    modal
      .querySelector('[data-product="' + id + '"]')
      ?.scrollIntoView({ block: "center" });
    return;
  }
  if (["room", "stash", "decor"].includes(kind)) return openTab("base");
  openTab(kind === "skin" ? "weapons" : "operator");
  wardrobe.point({ kind, id });
}
function displayKit() {
  $("balance").textContent = credits(account.credits, true);
  $("balance").title = credits(account.credits);
  showCareer(account.xp, $("career"), $("points"), freePoints(account));
  showUnlocks(account, $("unlocks"), paintItems);
  showMenuKits();
  showCards();
  showAgenda();
  menu.equip(p);
}
// `card` is the kit card of the next raid, or null for the own kit.
function reset(card = null) {
  cancelSupply();
  falls?.clear();
  clearCombat();
  hitstop = comboWait = 0;
  flashPending = false;
  for (const wisp of smoke) wisp.age = 1;
  shots.length = 0;
  clearFrags();
  for (const c of world.containers) if (c.ground || c === airdrop?.crate) scene.remove(c.fx);
  const { start, rivals: insertions } = deployment(entry);
  insertion = start;
  way = drawExit(exitDraw);
  tier = chosenTier();
  airdrop = tier.basic ? null : planDrop(dropDraw);
  dropView.hide();
  const onDuty = drawGuards(tier, posts);
  raid.arrange(start, way, undefined, tier.basic ? null : zoneDraw);
  ai.nav.refresh();
  ai.calm();
  const camp = drawCamp(ai.nav, clearSight, way, start, campDraw, campForced ? camperChance : tier.camper);
  nest.visible = !!camp;
  if (camp) {
    nest.position.set(camp.x, elevation(camp.x, camp.z), camp.z);
    nest.rotation.y = Math.atan2(camp.x - camp.view.x, camp.z - camp.view.z);
  }
  raidFalls.refresh();
  sunlight.refresh();
  p = operator(account, card);
  stats = raidStats();
  stats.brought = carried(p);
  raidStart = p.time;
  lastHit = null;
  safe = newSafe();
  puzzle = null;
  cardLock = newCardLock();
  raid.vault.door.rotation.y = 0;
  raid.vault.bars.visible = false;
  // No power in an easy raid.
  raid.vault.lamp.material.color.setHex(tier.basic ? 0x3a4145 : 0xffcb49);
  displayKit();
  jump = jumpState();
  stance = newStance();
  fx = impulseState();
  shotQueued = 0;
  aimDepth = 0;
  gait = newGait();
  running = 0;
  gaze = lookState();
  pos.set(start.x, 0, start.z);
  velocity.set(0, 0, 0);
  yaw = lastYaw = start.yaw;
  vy = reload = cool = ads = hit = red = feedback = 0;
  clearSuppression(pin);
  paintPin();
  resetSight();
  pitch = lastPitch = -0.115;
  turnRate = 0;
  for (const b of bots) {
    const entry = b.raider ? insertions[b.i - posts.length] : null;
    if (entry) {
      b.x = entry.x;
      b.z = entry.z;
    }
    // Whoever guarded the last supply drop is back at the own post.
    if (b.post) [b.x, b.z] = b.post;
    b.post = null;
    if (b.start) {
      [b.x, b.z] = b.start;
      b.route = null;
    }
    if (b.camper) {
      b.camp = camp;
      if (camp) ({ x: b.x, z: b.z } = camp);
    }
    b.role = drawRole(b, Math.random, tier.ease);
    b.ease = tier.ease;
    b.frags = Number(Math.random() < roles[b.role].frag * tier.frags);
    // Easy raids leave some guards, raiders and reinforcements out.
    b.absent =
      b.i < posts.length
        ? !onDuty.has(b.i)
        : b.i < patrolCount
          ? b.i - posts.length >= tier.rivals
          : b.i < alarmCount
            ? b.i - patrolCount >= strength(alarmRoutes.length, tier.guards)
            : b.i < backupCount
              ? b.i - alarmCount >= strength(backupPosts.length, tier.guards)
              : !camp;
    const waiting = b.route || b.start || b.absent;
    b.root.visible = b.shadow.visible = !waiting;
    b.routeIndex = 1;
    b.root.position.set(b.x, world === raid ? elevation(b.x, b.z) : 0, b.z);
    b.root.rotation.y = entry ? -entry.yaw : pi + 0.12;
    resetMind(b);
    Object.assign(b, {
      hp: waiting ? 0 : 100,
      flinch: 0,
      sideKick: 0,
      duckTime: 0,
      duck: 0,
      engaged: 0,
    });
    b.loose.visible = false;
    b.worn = {};
    if (b.raider || b.i % 2)
      b.worn.helmet = b.raider
        ? "heavyHelmet"
        : b.i % 4 === 1
          ? "helmet"
          : "lightHelmet";
    if (b.raider || b.i % 4 >= 2)
      b.worn.vest = b.raider
        ? "vest"
        : b.i % 4 === 2
          ? "basicVest"
          : "lightVest";
    if (b.raider) b.worn.pack = "pack";
    const kit = patrolKit(b.weaponIndex, b.raider, Math.random, b.role);
    b.kit = {
      worn: b.worn,
      mods: { [b.weaponIndex]: kit.mods },
      index: b.weaponIndex,
    };
    b.carried = kit.carried;
    b.dress(b.kit);
    b.cache.visible = false;
    b.pack.visible = b.raider;
    b.root.rotation.order = "YXZ";
    b.wait = 0.4 + Math.random() * 0.4;
    b.round = 0;
    b.gait = newGait(b.i);
    b.alert = false;
    b.stagger = 0;
    b.resetShot();

    b.root.rotation.x = 0;
  }
  for (const c of world.containers) {
    c.fx.visible = true;
    resetSearch(c);
    c.loot = stockPlace(c.place, raid.golden, Math.random, tier);
  }
  near = loot = null;
  for (const s of sparks) {
    s.life = 0;
    s.m.visible = false;
  }
  blood.clear();
  for (const s of streaks) {
    s.life = 0;
    s.mesh.visible = false;
  }
  wearKit();
  actor.resetShot();
  actor.animate(0, gait, { pitch });
  $("feedback").textContent = $("action").textContent = "";
  gear(p, supply, fragOut());
}
function angle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
const turnedRay = new T.Ray(), localHit = new V();
function groundAt(v) {
  return world === raid ? elevation(v.x, v.z) : 0;
}
const slope = new V(), shadowAxis = new V(0, 0, 1);
function placeShadow(shadow, v, airborne = false) {
  const y = groundAt(v);
  shadow.position.set(v.x, (airborne ? y : v.y) + 0.017, v.z);
  slope.set(0, 1, 0);
  if (world === raid && (airborne || v.y === y)) {
    slope.x = elevation(v.x - 0.5, v.z) - elevation(v.x + 0.5, v.z);
    slope.z = elevation(v.x, v.z - 0.5) - elevation(v.x, v.z + 0.5);
  }
  shadow.quaternion.setFromUnitVectors(shadowAxis, slope.normalize());
  // In the shade of the dusk this is all that ties a person to the ground.
  const outdoors = world === raid;
  shadow.material.opacity = outdoors ? 0.82 : 0.6;
  shadow.scale.setScalar(outdoors ? 1.2 : 1);
  return slope;
}
function wallDistance(a, d, max, pad = 0) {
  ray.set(a, d);
  if (world === raid) max = terrainDistance(a, d, max, pad || 0.015);
  for (const w of nearby(a, max + pad)) {
    if (
      Math.abs(w.x - a.x) > max + (w.rx ?? w.w / 2) + pad ||
      Math.abs(w.z - a.z) > max + (w.rz ?? w.d / 2) + pad
    )
      continue;
    if (pad) w.bounds.expandByScalar(pad);
    const test = w.angle ? localRay(w, a, d, turnedRay) : ray;
    if (w.bounds.containsPoint(test.origin)) max = 0;
    else if (test.intersectBox(w.bounds, point))
      max = Math.min(max, point.distanceTo(test.origin));
    if (pad) w.bounds.expandByScalar(-pad);
  }
  return max;
}
const footing = { x: 0, z: 0 };
function move(v, dx, dz, r) {
  const previousGround = groundAt(v),
    startX = v.x,
    startZ = v.z;
  if (practice) {
    v.x = clamp(v.x + dx, -8, 8);
    v.z = clamp(v.z + dz, 17.8, 24);
  } else {
    if (world === raid) ({ x: dx, z: dz } = climb(v, dx, dz, footing));
    withinSector(v, dx, dz, r);
    if (match && (v !== pos || jump.grounded)) {
      v.y = arenaStep(v, r, nearby(v));
    }
    // Walk up one riser at a time, keeping both NPCs and players on the same treads.
    if (
      !match &&
      flight &&
      Math.abs(v.x - flight.x) < flight.width / 2 + 0.42 &&
      v.z <= flight.start + 0.5 &&
      v.z >= flight.end - 0.5 &&
      (v !== pos || jump.grounded)
    ) {
      let top = 0;
      for (const w of nearby(v)) {
        if (
          w.stair &&
          Math.abs(v.x - w.x) < w.w / 2 &&
          Math.abs(v.z - w.z) < w.d / 2 + r
        )
          top = Math.max(top, w.h);
      }
      if (v.z <= flight.end) top = flight.ramp(flight.end);
      if (Math.abs(top - v.y) < 0.21 && (top || v.z >= flight.start)) v.y = top;
    }
  }
  for (const w of nearby(v)) {
    if (v.y < w.h && v.y + 1.91 >= w.y) pushOutside(w, v, r);
  }
  // Follow the surface after horizontal collision resolution. Keep stair,
  // crate and airborne heights independent of the slope underneath.
  if (world === raid) {
    let y = groundAt(v);
    // A wall beside a steep face must not push anybody up the face.
    if (y > Math.max(v.y, previousGround) + 0.001 && tooSteep(v.x, v.z)) {
      v.x = startX;
      v.z = startZ;
      y = previousGround;
    }
    // The ground drops to the floor right behind the edge of the bunker roof.
    if (y < v.y - 0.02)
      for (const w of nearby(v))
        if (Math.abs(w.h - v.y) < 0.02 && footprint(w, v.x, v.z)) y = w.h;
    if (v.y < y || ((v !== pos || jump.grounded) && v.y === previousGround))
      v.y = y;
  }
}
function resetSight() {
  zoomStep = magnified = 0;
  lens = lensState();
  breath = breathState();
  bolt = 0;
  chambered = true;
}
// Progress of the bolt, after a shot or at the end of a reload.
function boltProgress() {
  const time = arms[p.index]?.bolt && weapon(p.index, p.mods, p.loaded).bolt;
  if (!time) return 0;
  const left = reload > 0 ? reload : bolt;
  return left > 0 && left < time ? 1 - left / time : 0;
}
function magazineProgress() {
  const gun = weapon(p.index, p.mods, p.loaded),
    tail = gun.bolt ?? 0;
  return reload > tail ? 1 - (reload - tail) / (gun.load - tail) : 0;
}
function hasLens() {
  return p.index === 2 || p.mods[p.index]?.optic === "scope";
}
function zoomSteps() {
  return items[p.mods[p.index]?.optic]?.steps ?? null;
}
// Magnification of the sight right now. Only the zoom optic changes it.
function sightZoom() {
  const steps = zoomSteps();
  if (steps) return magnified || steps[zoomStep];
  return weapon(p.index, p.mods, p.loaded).zoom;
}
function zoomBy(delta) {
  const steps = zoomSteps();
  if (!steps || !usingLens()) return;
  const next = turnZoom(steps, zoomStep, delta);
  if (next === zoomStep) return;
  zoomStep = next;
  soundEffect("latch", 0.22, 0, 1.7);
}
function usingLens() {
  return ads > 0.69 && hasLens();
}
// The sight starts rising before the camera reaches the eyepiece, which
// hides the moment the operator leaves the picture.
function lensStep(dt) {
  const steps = zoomSteps();
  magnified = steps ? T.MathUtils.damp(sightZoom(), steps[zoomStep], 16, dt) : 0;
  stepLens(lens, dt, {
    wanted: hasLens() && ads > (sighting ? 0.3 : 0.8),
    yaw: -camera.rotation.y,
    pitch: camera.rotation.x,
    zoom: sightZoom(),
  });
}
// Camera, muzzle convergence and obstruction checks use one centred sight line.
function sightRay(v, x = 0, y = 0) {
  return v.set(x, y, -1).normalize().applyQuaternion(camera.quaternion);
}
function cameraStep() {
  const heading = yaw + gaze.yaw;
  front.set(Math.sin(heading), 0, -Math.cos(heading));
  right.set(-front.z, 0, front.x);
  actor.root.rotation.y = -yaw - gaze.turn;
  const focus = pos.clone();
  focus.y +=
    1.61 + gait.elevation - 0.36 * stance.crouch - 0.045 * jump.landing;
  focus.y -= jump.cameraLag * (1 - ads);
  camera.rotation.set(
    pitch + fx.recoil + red * 0.009 + breath.y,
    -heading + fx.yaw - fx.side + breath.x,
    fx.yaw * 0.21 + red * 0.012 * Math.sin(time * 34),
    "YXZ",
  );
  const dir = camera.getWorldDirection(new V());
  const steep = T.MathUtils.smoothstep(-pitch, 0.19, 1.04);
  const arm = boom(ads, steep, camera.aspect);
  const back = dir
    .multiplyScalar(-arm.back)
    .addScaledVector(right, arm.side * stance.shoulder);
  const len = back.length();
  back.normalize();
  const distance = wallDistance(focus, back, len, 0.18);
  camera.position
    .copy(focus)
    .addScaledVector(back, Math.max(0.09, distance - 0.04));
  camera.position.y = Math.max(groundAt(camera.position) + 0.24, camera.position.y);
  actor.body.visible = distance > 0.98 && !usingLens();
  camera.fov = viewFov({
    setting: prefs.fov,
    running,
    ads,
    zoom: sightZoom(),
    lens: hasLens(),
  });
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  world.sky.position.copy(camera.position);
}
let aimDepth = 0;
const focusPoint = new V(),
  aimDirection = new V(),
  targetBox = new T.Box3();
const shots = [],
  obstructionPath = new V(),
  origin = new V(),
  shoulderPoint = new V();
const zones = [
  // The head is a sphere fitted to the operator skull and helmet, not a box.
  ["head", 1.52, 1.77, 0.125],
  ["body", 0.84, 1.477, 0.28],
  ["legs", 0.02, 0.84, 0.195],
];
function zoneHeight(y, duck) {
  return y - duck * Math.min(y * 0.36, 0.36);
}
const headSphere = new T.Sphere();
// Sets point on a hit. Body and legs are boxes, the head is a sphere.
function zoneHit(name, y0, y1, r, x, y, z, duck) {
  if (name === "head") {
    headSphere.center.set(x, y + zoneHeight((y0 + y1) / 2, duck), z);
    headSphere.radius = r;
    return ray.intersectSphere(headSphere, point);
  }
  targetBox.min.set(x - r, y + zoneHeight(y0, duck), z - r);
  targetBox.max.set(x + r, y + zoneHeight(y1, duck), z + r);
  return ray.intersectBox(targetBox, point);
}
function playerTrace(a, dir, length, shooter) {
  let dist = wallDistance(a, dir, length),
    zone;
  const exposed = p.hp > 0 && (!shooter || hostile(shooter, playerTarget));
  for (const [name, y0, y1, r] of zones) {
    if (
      exposed &&
      zoneHit(name, y0, y1, r, pos.x, pos.y, pos.z, stance.crouch) &&
      a.distanceTo(point) < dist
    ) {
      dist = a.distanceTo(point);
      zone = name;
    }
  }
  if (shooter) {
    const intercepted = trace(a, dir, dist, shooter);
    if (intercepted.bot || intercepted.dist < dist) return intercepted;
  }
  return { dist, zone, contact: dist < length };
}
function trace(a, vec, limit = 150, shooter = null) {
  const ground =
    vec.y < -0.001 ? Math.max(0, (a.y - 0.015) / -vec.y) : Infinity;
  let dist = wallDistance(a, vec, Math.min(limit, ground)),
    bot = null,
    zone = null;

  for (const b of bots) {
    // Shots pass through teammates instead of hurting them.
    if (b.hp <= 0 || !hostile(shooter ?? playerTarget, b)) continue;
    const q = b.root.position;
    if (Math.abs(q.x - a.x) > dist + 0.45 || Math.abs(q.z - a.z) > dist + 0.45)
      continue;
    for (const [name, y0, y1, r] of zones) {
      const duck = b.duck;
      // The head sits slightly ahead of the root in the aiming pose.
      const lead =
        name === "head"
          ? 0.05 + 0.19 * duck
          : name === "body"
            ? 0.06 * duck
            : 0;
      const x = q.x - Math.sin(b.root.rotation.y) * lead,
        z = q.z - Math.cos(b.root.rotation.y) * lead;
      if (
        zoneHit(name, y0, y1, r, x, q.y, z, duck) &&
        a.distanceTo(point) < dist
      ) {
        dist = a.distanceTo(point);
        bot = b;
        zone = name;
      }
    }
  }
  if (practice) {
    const board = traceBoards(a, vec, dist, limit, ground);
    if (board.board || !bot) return board;
  }
  return { dist, bot, zone, contact: dist < limit || ground <= limit };
}
function obstructed() {
  if (p.index === FISTS || fragOut()) return false;
  actor.tip.getWorldPosition(origin);
  shoulderPoint.copy(pos);
  shoulderPoint.y += 1.325 - 0.38 * stance.crouch;
  obstructionPath.subVectors(origin, shoulderPoint);
  const length = obstructionPath.length();
  if (
    origin.y < groundAt(origin) + 0.03 ||
    wallDistance(shoulderPoint, obstructionPath.normalize(), length + 0.045) <
      length + 0.04
  )
    return true;
  // Projectile collision handles distant cover independently of the reticle.
  sightRay(aimDirection);
  return wallDistance(origin, aimDirection, 0.22) < 0.22;
}
// View rotation speed in rad/s, smoothed, for the hip fire penalty.
let turnRate = 0,
  lastYaw = 0,
  lastPitch = 0;
function radius(gun) {
  return spreadRadius(
    gun,
    fx,
    velocity.length(),
    ads,
    stance.crouch,
    !jump.grounded,
    turnRate,
  );
}
function safeMarked() {
  return (
    !practice &&
    !tier.basic &&
    (safe.phase === "locked"
      ? carried(p).includes("goldKey")
      : safe.phase === "opening" || stocked(safe))
  );
}
// Neither opens in an easy raid, and nothing is taken for trying.
const closedHere = (place) =>
  (place.reader ? "Sealed room" : "Barracks safe") + " · Closed on " + tier.name + " · " + askText("normal") + " opens it";
const doorMarked = () =>
  !practice &&
  !match &&
  !tier.basic &&
  cardLock.phase === "locked" &&
  carried(p).includes("keycard");
function markerLeft(angle) {
  return (
    50 +
    clamp(
      (Math.tan(clamp(angle, -1.49, 1.49)) * 50) /
        (Math.tan((camera.fov * pi) / 360) * camera.aspect),
      -44,
      44,
    ) +
    "%"
  );
}
function hud() {
  const exit = way,
    heading = yaw + gaze.yaw;
  const dist = Math.hypot(exit.x - pos.x, exit.z - pos.z);
  $("ruler").style.transform =
    "translateX(" + (-54 * 30 - 15 - ((angle(heading) * 180) / pi) * 6) + "px)";
  const az = angle(Math.atan2(exit.x - pos.x, pos.z - exit.z) - heading);
  const waypoint = $("waypoint");
  waypoint.hidden = dist <= exit.r || mode === "bag";
  waypoint.style.left = markerLeft(az);
  waypoint.style.top = (Math.abs(az) > 0.75 ? 38 : 27) + "%";
  $("distance").textContent =
    (az < -0.8 ? "‹ " : "") +
    exit.name +
    " · " +
    Math.ceil(dist) +
    " m" +
    (az > 0.8 ? " ›" : "");
  const scoped = usingLens();
  const { reader } = raid.bunker;
  for (const [id, goal, text, shown] of [
    ["safeMarker", safe, "SAFE  2F · ", safeMarked()],
    ["doorMarker", reader, "SEALED ROOM · ", doorMarked()],
  ]) {
    const marker = $(id);
    marker.hidden = !shown || scoped || near === goal;
    if (marker.hidden) continue;
    const dx = goal.x - pos.x,
      dz = goal.z - pos.z;
    const bearing = angle(Math.atan2(dx, -dz) - heading);
    marker.style.left = markerLeft(bearing);
    marker.style.top = bearing > 0.64 ? "24%" : "18%";
    marker.lastElementChild.textContent =
      (bearing < -0.8 ? "‹ " : "") +
      text +
      Math.ceil(Math.hypot(dx, dz)) +
      " m" +
      (bearing > 0.8 ? " ›" : "");
  }
  const opening = [cardLock, safe].find((lock) => lock.phase === "opening");
  $("alarm").hidden = practice || !!match || !opening;
  if (!$("alarm").hidden)
    $("alarm").textContent =
      "ALARM   /   " +
      (opening === safe ? "SAFE" : "DOOR " + raid.bunker.sealed) +
      " OPENS IN " +
      Math.ceil(opening.remaining) +
      " s";
  const blocked = !supply && reload <= 0 && fx.swap <= 0 && obstructed();
  $("blocked").hidden = !blocked;
  showMagazine(p, reload, fragOut());
  // Keep the last sight while it lowers, also after a weapon swap.
  if (hasLens()) {
    lensFixed = p.index === 2;
    lensSteps = zoomSteps();
  }
  showLens($("lens"), lens, {
    fixed: lensFixed,
    flat: quality < 0.9,
    breath,
    steps: lensSteps,
    step: zoomStep,
  });
  $("reticle").hidden = prefs.cross === "Off" || scoped || blocked || !!supply;
  if (supply) {
    $("supplyFill").style.transform =
      "scaleX(" + supply.elapsed / supply.duration + ")";
    $("supplyTime").textContent =
      (supply.duration - supply.elapsed).toFixed(1) + " s";
  }
  $("waypoint").hidden ||= scoped;
  $("hud").classList.toggle("scoped", scoped);
  $("hud").classList.toggle("lobbing", fragOut());
  $("reticle").className =
    p.index === FISTS || fragOut() ? "hands" : ads > 0.7 ? "aimed" : "";
  const projection =
    innerHeight /
    (2 *
      Math.tan((camera.fov * pi) / 360) *
      parseFloat(document.documentElement.style.getPropertyValue("--s")));
  $("reticle").style.setProperty(
    "--gap",
    Math.max(3, radius(weapon(p.index, p.mods, p.loaded)) * projection) + "px",
  );
  $("stance").hidden = !stance.low;
  $("stance").textContent = stance.low ? "CROUCHED" : "";
  if (hit > 0) {
    const pulse = reducedMotion.matches ? 0 : 0.1 * (hit / markerDuration) ** 2;
    hitMarker.style.transform = "translate(-50%,-50%) scale(" + (1 + pulse) + ")";
  }
  hitMarker.style.opacity = Math.max(0, Math.min(1, hit / 0.08));
  $("red").style.opacity = red;
  paintPin();
  if (match) {
    showMatch(match, livingCount(), watching()?.name);
    if (frame % 3 === 0) {
      const dots = squad.filter(
        (b) => b.hp > 0 && (b.team === home || b.revealed > 0),
      );
      arena.drawMap(
        $("map"),
        pos,
        yaw,
        dots.map(({ team, root: { position } }) => ({
          team,
          x: position.x,
          z: position.z,
        })),
      );
    }
  } else if (!practice && (frame % 3 === 0 || frame === 1))
    drawMap(pos.x, pos.z, yaw, way, raid.golden, safeMarked(), null, dropMarked());
  if (mode !== "play") return;
  let prompt = "";
  if (p.escape > 0)
    prompt =
      "EXTRACTING • " +
      Math.max(0, 4 - p.escape).toFixed(1) +
      " s<br>Stay by the flare";
  else if (supply || reload > 0 || scoped) prompt = "";
  else if (fragOut())
    prompt = !aiming(grip)
      ? ""
      : "<b>" + (grip.near ? "NEAR" : "FAR") + " THROW</b> · <kbd>LMB</kbd> " +
        (grip.phase === "pull" && grip.pressed ? "Let go" : "Hold, let go") +
        " · <kbd>RMB</kbd> " + (grip.near ? "Far" : "Near") + " · <kbd>G</kbd> Put away";
  else if (tier.basic && (near === safe || near?.reader)) prompt = closedHere(near);
  else if (near === safe && safe.phase !== "open")
    prompt =
      safe.phase === "opening"
        ? ""
        : carried(p).includes("goldKey")
          ? "<kbd>E</kbd> Fit golden key"
          : "Safe locked · Golden key required";
  else if (near?.reader)
    prompt = carried(p).includes("keycard")
      ? "<kbd>E</kbd> Use keycard · Sets off the alarm"
      : "Sealed door · Keycard required";
  else if (near === safe)
    prompt =
      "<kbd>E</kbd> " + (stocked(safe) ? "Search barracks safe" : "Empty safe");
  else if (near)
    prompt =
      "<kbd>E</kbd> " +
      (stocked(near)
        ? "Search " +
          (near.drop ? "field pack" : supplyTypes[near.type][0].toLowerCase())
        : "Empty " +
          (near.type === "trunk"
            ? "trunk"
            : near.drop
              ? "field pack"
              : near.locker
                ? "locker"
                : "chest"));
  else if (p.index === FISTS)
    prompt =
      p.primary == null && p.sidearm == null
        ? "Unarmed · Search a chest with <kbd>E</kbd>"
        : "";
  else if (!p.ammo[p.index])
    prompt = spare(p) ? "<kbd>R</kbd>" : "Out of ammo • Switch weapon or <kbd>3</kbd> Fists";
  if ($("action").innerHTML !== prompt) $("action").innerHTML = prompt;
  if (frame % 4 === 0) gear(p, supply, fragOut());
}
function animate(ms) {
  if (mode === "menu" || mode === "base") {
    if (mode === "base") page.draw(ms);
    else menu.draw(ms);
    last = ms;
    requestAnimationFrame(animate);
    return;
  }
  const dt = Math.min(0.1, (ms - last) / 1000 || 0.016);
  last = ms;
  if (mode === "dead") {
    deathStep(dt);
    if (ms - lastShadow >= (shadowScale() < 0.9 ? 60 : 0)) {
      renderer.shadowMap.needsUpdate = true;
      sunlight.update(pos, ms, shadowMovers());
      castFar();
      lastShadow = ms;
    }
    renderWorld(effectScale());
    sunlight.restore();
    requestAnimationFrame(animate);
    return;
  }
  const live = worldLive();
  if (live && hitstop > 0) {
    hitstop = Math.max(0, hitstop - dt);
    requestAnimationFrame(animate);
    return;
  }
  frame++;
  if (mode === "bag") searchStep(dt);
  if (live) {
    const steps = Math.ceil(dt * 60);
    for (let i = 0; i < steps && hitstop <= 0; i++) step(dt / steps);
  }
  if (live) {
    time += dt;
    countXP(dt);
    if (match?.downed) matchCamera(dt);
    else cameraStep();
    previewThrow();
    lensStep(dt);
    sightRay(aimDirection);
    // Ease visual aim across abrupt depth changes at doorways. Projectiles
    // and the reticle still use the instantaneous sight ray.
    const depth = Math.max(
      boom(ads, 0, 1).back + 0.22,
      trace(camera.position, aimDirection).dist,
    );
    aimDepth = aimDepth
      ? T.MathUtils.damp(aimDepth, 1 / depth, 18, dt)
      : 1 / depth;
    focusPoint
      .copy(camera.position)
      .addScaledVector(aimDirection, 1 / aimDepth);
    const playerSlope = placeShadow(actor.shadow, pos, !jump.grounded);
    if (!match?.downed)
      actor.animate(time, gait, {
        slope: playerSlope,
        air: !jump.grounded,
        flight: jump.flight,
        reload: magazineProgress(),
        bolt: boltProgress(),
        pitch: pitch + fx.recoil,
        gaze: gaze.yaw - gaze.turn,
        ads,
        run: running,
        landing: jump.grounded ? landingPose(jump.sinceImpact, jump.impact) : 0,
        vy,
        dt,
        crouch: stance.crouch,
        side: stance.shoulder,
        swap: gunDip(),
        aimPoint: focusPoint,
        supply,
        grenade: fragOut() ? grip : null,
      });
    // The detail distances were tuned at a vertical angle of 56 degrees.
    const zoom = Math.max(1, 56 / camera.fov);
    (practice ? rangeRoom : match ? arena : world).updateDetail(camera, zoom);
    for (const b of bots) {
      const v = b.root.position;
      const distanceSq = v.distanceToSquared(pos);
      if (b.root.visible) b.detail(v.distanceToSquared(camera.position), zoom);
      if (b.loose.visible && b.looseDetail)
        b.looseDetail(
          b.loose.position.distanceToSquared(camera.position),
          zoom,
        );
      const botSlope = placeShadow(b.shadow, v);
      if (b.hp > 0 && distanceSq < (55 * zoom) ** 2) {
        b.animate(time + b.i, b.gait, {
          slope: botSlope,
          ads: practice ? 0 : b.aim,
          dt,
          crouch: b.duck,
          stagger: b.stagger,
        });
        b.rig.head.rotation.x += b.flinch * 0.35;
        b.rig.chest.rotation.z += b.stagger * b.sideKick * 0.21;
      }
    }
    if (!practice && !match) world.animateFlares(time, pos);
    for (const c of world.containers) {
      if (c.drop) {
        if (c.fx.visible) {
          c.detail ??= operatorDetail(c.fx);
          c.detail(c.fx.position.distanceToSquared(camera.position), zoom);
        }
        continue;
      }
      const distanceSq = (pos.x - c.x) ** 2 + (pos.z - c.z) ** 2;
      c.fx.visible = stocked(c) && distanceSq < 24 * 24;
      if (!c.fx.visible) continue;
      if (distanceSq > 100) {
        for (const s of c.sparkles) s.visible = false;
        continue;
      }
      c.sparkles.forEach((s, i) => {
        const a = (time * 0.69 + i * 0.16) % 1;
        s.visible = true;
        s.position.y = c.h + a * 0.86;
        s.scale.setScalar(0.039 * Math.sin(a * pi));
        s.rotation.z = 0.785;
      });
    }
    for (const wisp of smoke) {
      if (!wisp.puff.visible && wisp.age >= 0.38) continue;
      wisp.age += dt;
      const t = wisp.age / 0.38;
      wisp.puff.visible = t < 1;
      wisp.puff.position.y += dt * 0.68;
      wisp.puff.position.x += dt * 0.17;
      wisp.puff.scale.setScalar(0.14 + 0.53 * t);
      wisp.puff.material.opacity = 0.19 * (1 - t);
    }
    if (flashPending) {
      fx.flash = Math.max(0.052, fx.flash);
      flashPending = false;
    }
    const light =
      Math.min(1, fx.flash * 23) * (p.mods[p.index]?.muzzle ? 0.24 : 1);
    star.visible = flash.visible = light > 0;
    star.scale.setScalar(light * (p.index === 1 ? 0.7 : 1.04));
    hot.opacity = light;
    actor.tip.getWorldPosition(flashLight.position);
    flashLight.intensity = light * 4.8;
    flash.scale.setScalar(
      (p.mods[p.index]?.muzzle
        ? 0.28
        : ([0.83, 0.56, 1.24, 0.92, 0.78][p.index] ?? 0)) *
        (0.52 + fx.flash * 9),
    );
    flash.material.opacity = Math.min(1, fx.flash * 30);
    hud();
    if (ms - lastShadow >= (shadowScale() < 0.9 ? 60 : 0)) {
      renderer.shadowMap.needsUpdate = true;
      sunlight.update(pos, ms, shadowMovers());
      castFar();
      lastShadow = ms;
    }
    renderWorld(effectScale());
    sunlight.restore();
  }
  requestAnimationFrame(animate);
}

const blood = createBlood(scene);
const sparks = Array.from({ length: 86 }, () => {
  const m = ball(scene, flat(0xffde6a), 0, 0, 0, 0.033);
  m.castShadow = m.visible = false;
  return { m, v: new V(), life: 0 };
});
// Short-lived arcade trails are recycled even during continuous fire.
const streaks = Array.from({ length: 40 }, () => {
  const mesh = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  scene.add(mesh);
  mesh.visible = false;
  return { mesh, life: 0, span: 1 };
});
let streakIndex = 0;
function trail(from, to, color, width = 0.014, span = 0.074) {
  const s = streaks[streakIndex++ % streaks.length];
  s.mesh.position.lerpVectors(from, to, 0.5);
  s.mesh.lookAt(to);
  s.mesh.scale.set(width, width, from.distanceTo(to));
  s.mesh.material.color.set(color);
  s.mesh.visible = true;
  s.mesh.material.opacity = 0.8;
  s.life = s.span = span;
}
let sparkIndex = 0;
function burst(at, color, n = 6, dir = null, kind = "spark") {
  for (let i = 0; i < n; i++) {
    const s = sparks[sparkIndex++ % sparks.length];
    s.kind = kind;
    s.life = 0.19 + Math.random() * 0.17;
    s.m.visible = true;
    s.m.material.color.set(color);
    s.m.position.copy(at);
    s.v.set(
      (Math.random() - 0.5) * 4,
      Math.random() * 3,
      (Math.random() - 0.5) * 4,
    );
    if (dir) s.v.addScaledVector(dir, 0.6);
  }
}
function message(text, duration = 1.5) {
  $("feedback").style.color = "";
  $("feedback").textContent = text;
  feedback = duration;
}
// The gun the hands key returns to.
let lastGun = null;
function changeGun(i) {
  if (throwing()) return;
  if (i == null) {
    stowFrag();
    return notify("Primary slot empty");
  }
  if (p.index === i) return stowFrag();
  if (p.index !== FISTS) lastGun = p.index;
  if (fragOut()) return stowFrag(i);
  p.index = i;
  weaponChanged();
}
function weaponChanged() {
  dropHand();
  if (practice) showRangeGun(p.index);
  aim = false;
  fx.lag = fx.recoil = fx.rise = fx.tap = fx.yaw = fx.hold = 0;
  fx.bloom = fx.series = fx.wait = fx.side = fx.step = 0;
  fx.since = Infinity;
  fx.flash = 0;
  flashPending = false;
  reload = 0;
  const swap = perk(p, "swap");
  // Putting the rifle away does not chamber the next round.
  bolt =
    arms[p.index]?.bolt && !chambered && p.ammo[p.index] > 0
      ? weapon(p.index, p.mods, p.loaded).bolt + 0.29 * swap
      : 0;
  cool = 0.21 * swap;
  fx.swap = 0.29 * swap;
  shotQueued = 0;
  trigger = false;
  wearKit();
  soundEffect("latch", 0.32, 0, 0.84);
  gear(p, supply, fragOut());
}
// Grenades in the air and the blasts that fade out.
const frags = [];
// The hand with a grenade that is not thrown yet, the gun that comes after it
// and the preview of its way.
const grip = newHand();
let nextGun = null,
  // The gun rises from below after a grenade instead of dipping first.
  rising = false;
const fragOut = () => grip.phase !== "";
const throwing = () => committed(grip);
const throwPath = newPath();
const arc = throwArc(scene, throwPath);
const wearKit = () => actor.dress(p, fragOut() && grip.phase !== "away");
// How far the gun is down.
function gunDip() {
  if (grip.phase === "away") return Math.sin((pi / 2) * handShare(grip));
  const left = fx.swap / (0.29 * perk(p, "swap"));
  if (left <= 0) rising = false;
  return Math.sin(rising ? (pi / 2) * left : pi * left);
}
// Hidden in the scene from the start, so that its shader is ready before the
// first throw.
const flyingFrag = valuableModel("frag");
flyingFrag.scale.setScalar(0.125);
flyingFrag.visible = false;
scene.add(flyingFrag);
function fragModel() {
  const model = flyingFrag.clone();
  model.visible = true;
  scene.add(model);
  return model;
}
const blastLook = new T.MeshBasicMaterial({
  color: 0xffc46b,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
});
const fireball = new T.Mesh(new T.SphereGeometry(1, 20, 14), blastLook);
const dust = glow(scene, 0, 0, 0, 1, 0xb5a68c, 0);
fireball.visible = dust.visible = false;
fireball.castShadow = false;
scene.add(fireball);
let blastAge = 9;
function clearFrags() {
  for (const f of frags.splice(0)) scene.remove(f.model);
  dropHand();
  blastAge = 9;
  fireball.visible = dust.visible = false;
}
// Take the grenade out. The same key puts it back.
function readyFrag() {
  if (match || mode !== "play" || throwing() || p.hp <= 0) return;
  if (fragOut()) return stowFrag();
  if (!practice && !fragsAtHand(p)) return message("No grenades", 0.9);
  if (supply) return notify("Finish the treatment first");
  if (reload > 0) return notify("Finish reloading first");
  nextGun = p.index;
  drawHand(grip, perk(p, "swap"), p.index === FISTS);
  // A bolt that was not worked yet waits until the gun is back.
  aim = trigger = flashPending = false;
  bolt = shotQueued = fx.flash = 0;
  wearKit();
  soundEffect("latch", 0.3, 0, 1.7);
  gear(p, supply, true);
}
// Back to a gun without using the grenade up.
function stowFrag(i = nextGun) {
  if (!fragOut() || throwing()) return;
  nextGun = i;
  arc.hide();
  // The gun has not left the hands yet.
  if (grip.phase === "away") gunBack();
  else if (stowHand(grip)) soundEffect("latch", 0.2, 0, 1.5);
}
function gunBack() {
  p.index = nextGun;
  if (practice && arms[nextGun]) p[gunSlot(nextGun)] = nextGun;
  weaponChanged();
  rising = true;
}
function dropHand() {
  emptyHand(grip);
  arc.hide();
}
const freeWay = (at, way, length) =>
  Math.min(
    wallDistance(at, way, length),
    way.y < 0 ? Math.max(0, at.y - groundAt(at)) : Infinity,
  );
// The throw and its preview start here, so both take the same way.
const throwBase = new V(),
  throwSide = new V(),
  throwWay = new V(),
  throwPush = new V(),
  sketch = newFrag();
function launch(frag) {
  const { near, point: from } = grip;
  throwBase.copy(pos);
  throwBase.y += near ? 0.98 - 0.24 * stance.crouch : 1.6 - 0.4 * stance.crouch;
  // The hand at arm's length, or closer before a wall.
  throwSide.copy(front).multiplyScalar(0.44).addScaledVector(right, 0.2 * (Math.sign(stance.side) || 1));
  const length = throwSide.length(),
    room = wallDistance(throwBase, throwSide.divideScalar(length), length + 0.12);
  from.copy(throwBase).addScaledVector(throwSide, Math.max(0, Math.min(length, room - 0.12)));
  return throwFrag(from, sightRay(throwWay), throwPush.copy(velocity).multiplyScalar(0.5), frag, near);
}
function previewThrow() {
  // The arm follows through from the place of the release.
  if (grip.phase === "follow") launch(sketch);
  if (!aiming(grip) && grip.phase !== "swing") return arc.hide();
  tracePath(throwPath, launch(sketch), freeWay);
  arc.show(camera.position);
}
function releaseFrag() {
  // It may have left the backpack since it was drawn.
  if (!practice && !takeFrag(p)) return;
  cameraStep();
  const f = launch(newFrag());
  f.model = fragModel();
  actor.frag.getWorldQuaternion(f.model.quaternion);
  f.model.position.copy(f.position);
  frags.push(f);
  arc.hide();
  soundEffect("whiz", 0.2, 0, 0.6);
  gear(p, supply, true);
}
function stepFrags(dt) {
  const event = stepHand(grip, dt);
  if (event === "drawn") wearKit();
  if (event === "pin") soundEffect("latch", 0.16, 0, 2.4);
  if (event === "release") releaseFrag();
  if (event === "empty") gunBack();
  for (let i = frags.length; i--; ) {
    const f = frags[i];
    const done = stepFrag(f, dt, freeWay);
    fragPlace(f, f.model.position);
    f.model.rotation.x += dt * f.velocity.length();
    f.model.rotation.z += dt * f.velocity.length() * 0.6;
    if (f.bounce > 1.5) {
      const gap = f.position.distanceTo(pos);
      soundEffect("latch", Math.min(0.4, f.bounce * 0.05) / (1 + gap * 0.1), 0, 1.9);
    }
    // Whoever sees it land beside them runs, after a moment to react.
    if (!practice && fragLeft(f) < fuse - 0.7)
      for (const b of bots) {
        if (b.hp <= 0 || f.seen?.has(b)) continue;
        if (b.root.position.distanceTo(f.position) > blastReach) continue;
        (f.seen ??= new Set()).add(b);
        if (!f.by) notice(b, playerTarget);
        if (b !== f.by && Math.random() < (b.raider ? 0.85 : 0.6)) ai.flee(b, f.position);
      }
    if (!done) continue;
    frags.splice(i, 1);
    scene.remove(f.model);
    explode(f.position, f.by);
  }
  if (blastAge < 1) {
    blastAge += dt * 1.4;
    const flash = Math.min(1, blastAge * 6);
    fireball.visible = flash < 1;
    fireball.scale.setScalar(0.4 + 2.4 * flash);
    blastLook.opacity = 1 - flash;
    dust.visible = blastAge < 1;
    dust.scale.setScalar(2 + 5 * Math.sqrt(blastAge));
    dust.position.y += dt * 0.7;
    dust.material.opacity = 0.62 * (1 - blastAge) ** 1.5;
  }
}
// A bot throws at the place where it last saw somebody.
const lobFrom = new V(),
  lobTest = newFrag(),
  lobPath = newPath();
function botFrag(b, at) {
  const q = b.root.position;
  lobFrom.set(q.x, q.y + 1.6, q.z);
  const to = { x: at.x, y: at.y ?? groundAt(at), z: at.z };
  const chest = new V(to.x, to.y + 0.7, to.z);
  // A blast behind the wall would do nothing.
  const hits = (end) => blastReaches(end.clone().setY(end.y + 0.25), chest);
  const short = planLob(lobFrom, to, freeWay, hits, 3, lobPath, lobTest);
  if (short == null) return false;
  const f = lobFrag(lobFrom, to, short);
  f.by = b;
  f.model = fragModel();
  f.model.position.copy(f.position);
  // Seen through walls, so that nobody dies to a grenade they missed.
  f.mark = glow(f.model, 0, 0, 0, 0.9 / f.model.scale.x, 0xff4a2a, 0.95);
  f.mark.material.depthTest = false;
  scene.add(f.model);
  frags.push(f);
  const way = q.clone().sub(pos),
    far = way.length();
  soundEffect("latch", 0.7 / (1 + far * 0.03), right.dot(way.normalize()), 2.4);
  if (Math.hypot(at.x - pos.x, at.z - pos.z) < 12) message("Grenade! Move", 2);
  return true;
}
function explode(at, by = null) {
  const from = at.clone();
  from.y += 0.25;
  const away = pos.distanceTo(at);
  soundEffect(
    "blast",
    1.5 / (1 + away * 0.045),
    away > 1 ? 0.6 * from.clone().sub(pos).normalize().dot(right) : 0,
  );
  blastAge = 0;
  fireball.position.copy(from);
  dust.position.copy(from);
  burst(from, 0xffd27a, 26, null, "spark");
  burst(from, 0x8a7b61, 30, null, "shard");
  for (const s of sparks) if (s.life > 0 && s.m.position.equals(from)) {
    s.v.multiplyScalar(3.2);
    s.life *= 1.9;
  }
  for (const b of bots) {
    if (b.hp <= 0) continue;
    const gap = b.root.position.distanceTo(at);
    if (!practice && !match && !by) {
      if (gap < blastNoise) notice(b, playerTarget);
      else if (gap < blastNoise * 2) ai.hear(b, at);
    }
    // Allies of the thrower take no harm, as with bullets.
    if (gap >= blastReach || (by && !hostile(by, b))) continue;
    const chest = b.root.position.clone();
    chest.y += 1.05 - 0.3 * b.duck;
    if (!blastReaches(from, chest)) continue;
    const push = chest.clone().sub(from).normalize();
    damageBot(b, "body", chest, blastPower(gap), push.multiplyScalar(20), 0, 0, by, true);
  }
  const chest = pos.clone();
  chest.y += 1.05 - 0.3 * stance.crouch;
  if (away < blastReach && !practice && p.hp > 0 && blastReaches(from, chest))
    hurtPlayer("blast", chest.clone().sub(from).normalize(), 0, by, 0, null, blastPower(away));
  if (away < 20) pressure(pin, 0, 1, 1 - away / 20);
}
function blastReaches(from, to) {
  const way = to.clone().sub(from),
    length = way.length();
  return wallDistance(from, way.normalize(), length) > length - 0.3;
}
// The supply drop of this raid, if there is one.
let airdrop = null;
let dropDraw = Math.random;
const dropView = airdropScene(scene);
const dropMarked = () =>
  airdrop?.spot != null && !(airdrop.crate?.searched && !stocked(airdrop.crate)) ? airdrop : null;
function stepAirdrop(dt) {
  const news = tickDrop(airdrop, p.time, dt, pos);
  if (news === "called") {
    [airdrop.x, airdrop.z] = dropSpots[airdrop.spot];
    soundEffect("plane", 0.6);
    const dx = airdrop.x - pos.x,
      dz = airdrop.z - pos.z,
      side = ["NORTH", "NORTH-EAST", "EAST", "SOUTH-EAST", "SOUTH", "SOUTH-WEST", "WEST", "NORTH-WEST"][
        (Math.round(Math.atan2(dx, -dz) / (pi / 4)) + 8) % 8
      ];
    // A guard leaves the post and waits for the crate there.
    const guard = dropGuard(bots, airdrop, (b) => locationAt(b.x, b.z)?.id !== "bunker");
    if (guard) {
      const spots = [[0, 3], [3, 0], [-3, 0], [0, -3]].map(([x, z]) => [airdrop.x + x, airdrop.z + z]);
      guard.post = [guard.x, guard.z];
      [guard.x, guard.z] = spots.find(([x, z]) => ai.nav.open(x, z)) ?? spots[0];
      guard.path = [];
      guard.pauseTime = 0;
    }
    message("Supply drop • " + side + " · " + Math.round(Math.hypot(dx, dz)) + " m", 6);
  }
  if (news === "landed") {
    const { x, z } = airdrop;
    setWall(raid.landings[airdrop.spot], true);
    ai.nav.refresh();
    raidFalls.refresh();
    // Nobody ends up inside the crate.
    for (const q of [pos, ...bots.filter((b) => b.hp > 0).map((b) => b.root.position)])
      if (Math.abs(q.x - x) < 1.25 && Math.abs(q.z - z) < 1) q.z = z + 1.05;
    const fx = new T.Group();
    scene.add(fx);
    const crate = {
      x,
      z,
      y: groundAt({ x, z }),
      h: 1.05,
      type: "airdrop",
      // Rivals come for it like for the gold zone.
      golden: true,
      sparkles: [],
      fx,
      loot: thin(rollSupply("airdrop"), tier),
    };
    resetSearch(crate);
    airdrop.crate = crate;
    world.containers.push(crate);
    soundEffect("thud", 0.9 / (1 + Math.hypot(pos.x - x, pos.z - z) * 0.04), 0, 0.6);
  }
  if (airdrop?.spot != null) dropView.show(airdrop, raidStart - p.time, !!dropMarked());
}
// Items left at the player's feet join the nearest ground pile.
function dropOnGround(dropped) {
  let pile = world.containers.find(
    (c) =>
      c.ground &&
      Math.abs(c.y - pos.y) < 0.5 &&
      Math.hypot(c.x - pos.x, c.z - pos.z) < 0.85,
  );
  if (!pile) {
    const fx = guards[0].cache.clone();
    fx.position.set(pos.x, pos.y + 0.02, pos.z);
    scene.add(fx);
    pile = {
      ground: true,
      y: pos.y,
      drop: true,
      h: 0.6,
      x: pos.x,
      z: pos.z,
      loot: [],
      fx,
    };
    world.containers.push(pile);
  }
  pile.fx.visible = true;
  for (const id of dropped) addStack(pile.loot, id);
}
function recharge() {
  if (p.index === FISTS) return;
  if (reload > 0 || fragOut() || !canReload(p)) return;
  reload = weapon(p.index, p.mods, p.loaded).load;
  bolt = 0;
  for (const b of bots)
    if (b.hp > 0 && b.root.position.distanceToSquared(pos) <= 225)
      notice(b, playerTarget);
  soundEffect("latch", 0.49, 0, 0.79);
}
function attack() {
  if (match?.downed || match?.phase === "intro") return;
  const gun = weapon(p.index, p.mods, p.loaded);
  if (supply || fragOut() || cool > 0 || reload > 0 || bolt > 0) return;
  if (p.index !== FISTS && gait.carry > 0) return;
  if (p.index === FISTS) {
    const blow = melee(p);
    shotQueued = 0;
    cool = blow.delay;
    actor.punch();
    if (!practice) stats.shots++;
    beep(125, 0.09, 0.04, "triangle", 46);
    const start = pos.clone().add(new V(0, 1.22 - 0.38 * stance.crouch, 0));
    const direction = new V(Math.sin(yaw), 0, -Math.cos(yaw));
    const event = trace(start, direction, blow.reach);
    if (event.bot)
      damageBot(
        event.bot,
        event.zone,
        start.addScaledVector(direction, event.dist),
        blow.power,
        direction,
        0,
        FISTS,
      );
    return;
  }
  if (p.ammo[p.index] === 0) {
    soundEffect("empty", 0.4);
    cool = 0.26;
    shotQueued = 0;
    recharge();
    return;
  }
  cameraStep();
  if (obstructed()) {
    shotQueued = 0;
    return;
  }
  p.ammo[p.index]--;
  if (practice) rangeRoom.fired();
  cool = gun.delay + Math.min(0, cool);
  if (gun.bolt) {
    chambered = false;
    if (p.ammo[p.index]) bolt = gun.bolt + 0.24;
    else recharge();
  }
  shotQueued = 0;
  const cone = radius(gun);
  flashPending = true;
  const wisp = smoke[nextPuff++ % smoke.length];
  wisp.age = 0;
  wisp.puff.position.copy(origin);
  star.rotation.z = Math.random() * pi;
  const [sx, sy] = sampleDisk(cone);
  const direction = sightRay(new V(), sx, sy);
  impulse(fx, gun.kick, ads, stance.crouch, Math.random(), gun, Math.random());
  actor.fireShot(gun.kick);
  fx.flash = 0.082;
  playShot(p.index, gun.noise, stance.side * 0.065);
  for (const b of bots) {
    if (b.hp <= 0) continue;
    const away = b.root.position.distanceTo(pos);
    if (away < alertRadius(gun)) notice(b, playerTarget);
    // Further away they only know the direction and come to look.
    else if (!match && !practice && away < alertRadius(gun) * hearing(tier.ease)) ai.hear(b, pos);
  }

  // Converge on the reticle plane. Close cover still intercepts the real projectile.
  const range = trace(camera.position, direction).dist;
  const scoped =
    usingLens() &&
    scopedShot(
      p.index,
      origin,
      camera.position,
      direction,
      range,
      gun.power,
      gun,
      (from, way, length) => !trace(from, way, length).contact,
    );
  const destination = direction
    .multiplyScalar(
      Math.max(
        range,
        origin.clone().sub(camera.position).dot(direction) + 0.05,
      ),
    )
    .add(camera.position);
  shots.push(
    scoped || aimedShot(p.index, origin, destination, gun.power, gun),
  );
  if (!practice) stats.shots++;
  gear(p, supply, fragOut());
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i],
      prev = shot.position.clone();
    const { done, contact, bot, zone, board } = advance(
      shot,
      dt,
      shot.enemy ? (a, d, len) => playerTrace(a, d, len, shot.by) : trace,
    );
    const at = shot.position;
    // Only the luminous tail is drawn. The sweep still covers every segment.
    const length = prev.distanceTo(at);
    const glow =
      shot.by?.team === home ? 0x9fd2ff : shot.enemy ? 0xff9465 : 0xffe8b5;
    if (shot.travelled >= 1.6 && length > 0.01) {
      const tail = shot.type === 2 ? 4 : 1.4;
      trail(
        prev
          .clone()
          .lerp(at, Math.max(shot.type === 2 ? 0 : 0.45, 1 - tail / length)),
        at,
        glow,
        shot.type === 2 ? 0.05 : undefined,
      );
      // Ridge leaves its whole path hanging in the air for a moment. Skip the
      // first metres, which would fill the shooter's own scope.
      const skip = !shot.enemy && usingLens() ? 12 : 2;
      const start = Math.max(0, length - (shot.travelled - skip));
      if (shot.type === 2 && start < length)
        trail(prev.clone().lerp(at, start / length), at, glow, 0.026, 0.7);
    }
    const hostile = shot.enemy && !(match && shot.by?.team === home);
    if (hostile && !shot.heard && !zone) {
      const head = pos.clone().add(new V(0, 1.6 - 0.36 * stance.crouch, 0));
      const near = new T.Line3(prev, at).closestPointToPoint(
        head,
        true,
        new V(),
      );
      // Judge the miss once the round is past its closest point (or stopped),
      // so a long step doesn't register it early from far away.
      const passed = done || near.distanceToSquared(at) > 1e-6;
      const miss = near.distanceTo(head);
      near.sub(head);
      if (passed && miss < 2.6) {
        shot.heard = true;
        const close = 1 - miss / 2.6;
        const side = pinStreak(near);
        pressure(pin, miss, 2.6, 1, side.x, side.y);
        if (miss < 1.6)
          soundEffect("whiz", 0.22 + 0.3 * close, near.dot(right) / (miss || 1));
        if (miss < 1.1)
          soundEffect("snap", 0.16 + 0.3 * close, near.dot(right) / (miss || 1));
      }
    }
    if (!shot.enemy) {
      const path = new T.Line3(prev, at);
      for (const b of bots)
        if (b.hp > 0 && !b.alert) {
          const center = b.root.position.clone();
          center.y += 1.2;
          if (
            path
              .closestPointToPoint(center, true, new V())
              .distanceToSquared(center) < 6.25
          )
            notice(b, playerTarget);
        }
    }
    if (!done) continue;
    shots.splice(i, 1);
    if (board) {
      rangeRoom.record(board, at);
      markImpact(null, board.bull, false, false);
      soundEffect("hit", 0.3, 0, board.bull ? 1.26 : 1);
      burst(at, 0xffbb4a, 4);
      continue;
    }
    if (!bot) {
      if (shot.enemy && zone)
        hurtPlayer(zone, shot.velocity, shot.type, shot.by, shot.travelled, at);
      else if (contact) {
        if (hostile) {
          const chest = pos.clone();
          chest.y += 1.2 - 0.3 * stance.crouch;
          const gap = at.distanceTo(chest);
          if (gap < 2.4) {
            if (!shot.heard) {
              const side = pinStreak(at.clone().sub(chest));
              pressure(pin, gap, 2.4, 0.8, side.x, side.y);
            }
            shot.heard = true;
            soundEffect(
              "thud",
              0.2 + 0.25 * (1 - gap / 2.4),
              at.clone().sub(pos).normalize().dot(right),
            );
          }
        }
        const surface =
          at.y < groundAt(at) + 0.04
            ? "soil"
            : nearby(at).find((w) => w.bounds.distanceToPoint(w.angle ? localPoint(w, at, localHit) : at) < 0.015)
                ?.surface;
        burst(
          at,
          surface === "soil"
            ? 0xbe9565
            : surface === "wood"
              ? 0xdfa76a
              : 0xffbb4a,
          8,
          null,
          surface ?? "spark",
        );
      }
      continue;
    }
    damageBot(
      bot,
      zone,
      at,
      shot.power,
      shot.velocity,
      // A module on the handguard stretches or shortens the range.
      shot.travelled / (shot.reach ?? 1),
      shot.type,
      shot.by,
    );
  }
  gear(p, supply, fragOut());
}
const hitMarker = $("hit");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let lastMarker = null, markerDuration = 0;
function markImpact(target, head, kill, armorDamage, damage) {
  lastMarker = nextMarker(comboWait > 0 ? lastMarker : null, target, head, kill, armorDamage, damage);
  hitMarker.dataset.kind = lastMarker.kind;
  hitMarker.classList.toggle("head", lastMarker.head);
  hitMarker.style.setProperty("--length", (kill ? 13 : 8 + lastMarker.level) + "px");
  hit = markerDuration = kill ? 0.25 : target ? 0.13 : 0.15;
}
let hitstop = 0,
  comboWait = 0;
// Raid tallies for the end screens. lastHit is the incoming bullet direction.
let stats = raidStats(),
  raidStart = 0,
  lastHit = null,
  // Where the killing bullet struck. Null after bleeding out.
  fatalZone = null,
  deathTime = 0,
  deathYaw = 0,
  deathReady = null,
  stopCount = null;
function hurtPlayer(zone, dir, type, by, distance = 0, at = null, power = null) {
  if (match && match.phase !== "live") return;
  const head = zone === "head";
  const before = p.hp;
  const result =
    power != null
      ? blast(p, power)
      : hurt(
          p,
          zoneDamage(arms[type]?.power ?? 8, zone, distance, type),
          zone,
          type,
        );
  const guarded = result.slot;
  if (at && (!guarded || p.hp <= 0))
    blood.spray(at, dir.clone().normalize(), head ? 1.8 : 1);
  if (match && by) match.attacker = { by, type, zone };
  stats.taken += before - p.hp;
  stats.blocked += result.armorDamage ?? 0;
  lastHit = dir.clone();
  fatalZone = p.hp <= 0 ? zone : null;
  if (before > 0 && p.hp <= 0 && by)
    stats.killer = {
      who: by.camper ? "Raider at the exit" : by.raider ? "Rival operator" : "Mercenary",
      gun: power != null ? "Frag grenade" : (arms[by.weaponIndex]?.name ?? "Rifle"),
      zone: { head: "Head", body: "Thorax", legs: "Legs" }[zone] ?? zone,
    };
  if (before > 0 && p.hp <= 0 && power != null && !by)
    stats.killer = { who: "Your own grenade", gun: "Frag grenade", zone: "Blast" };
  const hue = guarded ? (head ? "#ffd14a" : "#89e3ff") : "#ff6046";
  $("damageArc").style.setProperty("--danger", hue);
  $("damageArc").style.transform =
    "translate(-50%,-50%) rotate(" +
    (Math.atan2(-dir.x, dir.z) - yaw - gaze.yaw) +
    "rad)";
  $("damageArc").animate(
    [{ opacity: 1 }, { opacity: 0.9, offset: 0.36 }, { opacity: 0 }],
    { duration: 790 },
  );
  $("red").style.setProperty(
    "--wound",
    guarded ? (head ? "#ffbe3f8f" : "#55bde489") : "#d82412b0",
  );
  if (result.broken) {
    wearKit();
    crack(result.slot, true);
    soundEffect("ownBreak", 1.04, 0, result.slot === "helmet" ? 1 : 0.8);
  } else if (guarded) soundEffect("ping", 0.29, 0, head ? 1.1 : 0.8);
  else soundEffect("hurt", 0.29);
  red = guarded ? 0.63 : 0.9;
  pressure(pin, 0, 1, 0.7);
  gear(p, supply, fragOut());
}
function damageBot(
  bot,
  zone,
  at,
  power,
  velocity,
  distance = 0,
  type = 0,
  shooter = null,
  // A grenade: `power` is what reaches the bot, and no gun gets the kill.
  thrown = false,
) {
  if (match && match.phase !== "live") return;
  const head = zone === "head";
  const amount = zoneDamage(power, zone, distance, type);
  const helmetId = items[bot.worn.helmet]?.base;
  const before = bot.hp;
  const event = thrown ? blast(bot, power) : hurt(bot, amount, zone, type);
  if (!practice && !shooter) {
    stats.hits += !thrown;
    stats.heads += head;
    stats.dealt += before - bot.hp;
  }
  const dir = velocity.clone().normalize();
  if (!practice) notice(bot, shooter ?? playerTarget, true);
  bot.stagger = 1;
  bot.flinch = head ? 1 : 0;
  bot.sideKick =
    Math.sin(bot.root.rotation.y) * dir.z -
    Math.cos(bot.root.rotation.y) * dir.x;
  const credited = !shooter;
  const kill = bot.hp <= 0;
  if (event.slot) {
    burst(at, 0xffac39, 6 + Math.floor(Math.random() * 5), dir, "spark");
    if (event.broken) {
      if (head) {
        const hat = bot.gearModels[helmetId];
        bot.loose.clear().add(hat.clone());
        bot.looseDetail = operatorDetail(bot.loose);
        hat.getWorldPosition(bot.loose.position);
        hat.getWorldQuaternion(bot.loose.quaternion);
        hat.getWorldScale(bot.loose.scale);
        bot.loose.visible = true;
        bot.toss.copy(dir).multiplyScalar(2.3);
        bot.toss.y = 2.4;
      }
      bot.dress(bot.kit);
      burst(at, head ? 0x747a51 : 0x416275, 10, dir, "shard");
      if (credited) crack(event.slot);
    }
  }
  // Armor that stops the bullet only throws sparks, unless the hit kills.
  if (!event.slot || kill)
    blood.spray(at, dir, (head ? 2 : 1) + (kill ? 0.5 : 0));
  else if (head && event.damage >= 10) blood.spray(at, dir, 1);
  if (credited) {
    markImpact(bot, head, kill, event.armorDamage, before - bot.hp);
    comboWait = 0.45;
    if (sound && sfx) confirmHit(sfx.play, event, head, kill);
    reportHit(
      head,
      kill,
      lastMarker,
      practice || match ? null : p,
      killXP(bot.raider, head),
    );
    if (kill && match) {
      match.guns.push(type);
      match.heads.push(head);
    }
    if (kill && !practice && !match) {
      for (const won of thrown ? [] : countKill(account, type, { head, raider: bot.raider })) {
        stats.skins.push(won);
        notify("Skin unlocked • " + skinWonText(won));
      }
      credit(stats.earned, "kills", killXP(bot.raider, false));
      if (head) credit(stats.earned, "heads", xpRewards.headshot);
      missionEvent({ on: "kill", raider: bot.raider, head, at: siteAt(bot) });
    }
  }
  if (practice) {
    rangeRoom.hitDummy(bot, rangeClock);
    if (kill) {
      bot.root.visible = bot.shadow.visible = false;
      bot.respawn = 2.5;
    }
    return;
  }
  if (kill) {
    if (credited) hitstop = 0.04;
    falls.drop(bot, velocity, false, zone);
    if (match) {
      bot.respawn = respawnTime;
      if (bot.mark) bot.mark.visible = false;
      if (credited) p.kills++;
      const killer = shooter ? shooter.line : match.player;
      scoreKill(match, killer, bot.line);
      reportKill(killer, bot.line, type, zone);
      return;
    }
    bot.pack.visible = false;
    const { x, y, z } = bot.root.position;
    bot.cache.position.set(x, y, z);
    bot.cache.rotation.y = bot.root.rotation.y;
    bot.cache.visible = true;
    if (bot.raider && (bot.camper || Math.random() < tagChance)) bot.carried.push("tag");
    const prize = dropPrize(
      bot.camper ? "camper" : bot.raider ? "raider" : "guard",
      needs(account),
    );
    if (prize) bot.carried.push(prize);
    if (bot.i < posts.length && dropsCard(locationAt(bot.x, bot.z)?.id, raid.golden))
      bot.carried.push("keycard");
    plain(bot.carried, tier);
    world.containers.push({
      x,
      z,
      h: 0.6,
      drop: true,
      y,
      fx: bot.cache,
      loot: bot.carried,
    });
    if (credited) p.kills++;
  }
  gear(p, supply, fragOut());
}
function botEffects(b, dt) {
  if (b.loose.visible && b.loose.position.y > groundAt(b.loose.position) + 0.085) {
    b.toss.y -= 12 * dt;
    b.loose.position.addScaledVector(b.toss, dt);
    b.loose.position.y = Math.max(groundAt(b.loose.position) + 0.085, b.loose.position.y);
    b.loose.rotateX(dt * 7);
    b.loose.rotateZ(dt * 3);
  }
}
function rushSafe(b, dt) {
  const q = b.root.position,
    [x, z] = b.route[b.routeIndex];
  const dx = x - q.x,
    dz = z - q.z,
    d = Math.hypot(dx, dz);
  if (d < 0.16) {
    b.routeIndex++;
    // The backup of the bunker guards the corridor from here on.
    if (b.start && b.routeIndex === b.route.length) {
      b.route = null;
      b.x = q.x;
      b.z = q.z;
    }
    return;
  }
  if (!b.engaged) b.heading = Math.atan2(-dx, -dz);
  const step = Math.min(1, (4.45 * dt) / d);
  move(q, dx * step, dz * step, 0.41);
}
const botDirection = new V(),
  botSight = new V(),
  botEye = new V();
function clearSight(a, h, b, k, tolerance = 0.02) {
  botEye.set(a.x, (a.y ?? groundAt(a)) + h, a.z);
  botSight.set(b.x, (b.y ?? groundAt(b)) + k, b.z).sub(botEye);
  const length = botSight.length();
  return (
    wallDistance(botEye, botSight.normalize(), length) >= length - tolerance
  );
}
const botShotGain = createBotShotGain();
// Shows the scopes that are on the player just before they fire.
function showGlints() {
  let used = 0;
  if (!practice && !match && mode !== "dead")
    for (const b of bots) {
      if (used === glints.length) break;
      if (b.hp <= 0 || !b.visible || b.target !== playerTarget || b.wait > 1.4 || !leadOf(b)) continue;
      const m = glints[used++],
        q = b.root.position,
        far = q.distanceTo(pos);
      m.position.set(
        q.x - Math.sin(b.root.rotation.y) * 0.5,
        q.y + 1.5 - 0.42 * b.duck,
        q.z - Math.cos(b.root.rotation.y) * 0.5,
      );
      m.scale.setScalar(0.5 + far * 0.025);
      m.material.opacity = 0.75 + 0.25 * Math.sin(time * 17 + b.i);
      m.visible = true;
    }
  for (; used < glints.length; used++) glints[used].visible = false;
}
function botStep(b, dt) {
  botEffects(b, dt);
  if (practice) {
    b.stagger *= Math.exp(-14 * dt);
    b.flinch *= Math.exp(-14 * dt);
    if (b.hp <= 0 && (b.respawn -= dt) <= 0) resetDummy(b);
    return;
  }
  if (b.hp <= 0) return;
  b.duckTime = Math.max(0, b.duckTime - dt);
  b.duck = T.MathUtils.damp(b.duck, b.duckTime > 0 ? 1 : 0, 11, dt);
  b.flinch *= Math.exp(-14 * dt);
  const rushing = b.route && b.routeIndex < b.route.length;
  b.stagger *= Math.exp(-14 * dt);
  b.revealed -= dt;
  const mind = b.team ? teamAI : ai,
    skill = b.team ? eliteAim : raiderAim;
  const target = mind.update(b, dt);
  if (b.escaped) return;
  if (rushing) rushSafe(b, dt);
  const q = b.root.position;
  // Fire at the place where the opponent went out of sight, while an ally goes
  // around. The rounds hit what stands there, not whoever hides behind it.
  const blind =
    !target && b.role && b.holding > 0 && b.target && b.focusTime > -2.5 ? b.lastSeen : null;
  const focus =
    target?.root.position ?? blind ?? (b.target && b.focusTime > 0 ? b.lastSeen : null);
  if (focus && (focus.x - q.x) ** 2 + (focus.z - q.z) ** 2 > 0.09)
    b.heading = Math.atan2(q.x - focus.x, q.z - focus.z);
  b.root.rotation.y = turnToward(b, dt, !!focus);
  const mark = target?.root.position ?? blind;
  if (mark) {
    // The scope shows itself before the first shot.
    if (target?.player && !b.engaged && leadOf(b)) {
      b.wait = Math.max(b.wait, leadOf(b));
      const way = q.clone().sub(pos),
        far = way.length();
      soundEffect("latch", 0.5 / (1 + far * 0.03), right.dot(way.normalize()), 1.25);
    }
    const dir = botDirection.subVectors(mark, q);
    const dist = dir.length();
    b.engaged += dt;
    b.wait -= dt;
    if (
      b.wait <= 0 &&
      dist > 0.3 &&
      Math.abs(angle(Math.atan2(-dir.x, -dir.z) - b.root.rotation.y)) < 0.13 &&
      (target ? mind.sees(b, target) : clearSight(q, 1.35, blind, 1.35, dist * 0.3))
    ) {
      const sniper = b.weaponIndex === 2,
        gun = arms[b.weaponIndex];
      // Fire in bursts at the weapon's rate, then pause.
      if (!b.round) {
        b.burstLength = skill.burst(b.raider, gun, Math.random, b.role);
        b.sharp = !b.ease && focused(b, Math.random, match ? 0 : tier.focus);
      }
      const round = b.round ?? 0;
      b.round = round + 1;
      if (b.round < b.burstLength) b.wait = gun.delay;
      else {
        b.round = 0;
        b.wait = skill.pause(b.raider, sniper) * (target?.player ? easyPause(b.ease ?? 0) : 1);
      }
      b.revealed = 1.8;
      burst(
        q
          .clone()
          .add(new V(0, 1.26, 0))
          .addScaledVector(dir.clone().normalize(), 0.92),
        0xffcf35,
      );
      b.fireShot(arms[b.weaponIndex].kick);
      const listener = q.clone().sub(pos);
      soundEffect(
        "bot",
        botShotGain(listener.length(), audio?.currentTime ?? 0, b.line, match?.player),
        right.dot(listener.normalize()),
        0.77,
      );
      // Aim at the chest (raiders sometimes the head) with a human-like
      // error: it settles over the fight, grows in a burst and when hit.
      const from = q.clone().add(new V(0, 1.35 - 0.36 * b.duck, 0));
      const aimAt = new V()
        .copy(mark)
        .add(
          new V(
            0,
            skill.height(b.raider, sniper) - 0.36 * ((target ?? blind).duck ?? 0),
            0,
          ),
        );
      const line = aimAt.sub(from);
      const reach = line.length();
      const error =
        skill.error(b.raider, b.engaged, round, gun, b.role) *
        (1 + 1.5 * b.stagger) *
        (b.sharp && target ? focusError : 1) *
        (target?.player ? easyError(b.ease ?? 0) : 1);
      const side = new V(-line.z, 0, line.x).normalize();
      const endpoint = from
        .clone()
        .add(line)
        .addScaledVector(side, Math.tan(error * gauss()) * reach)
        .add(new V(0, Math.tan(error * gauss()) * reach, 0));
      shots.push({
        ...aimedShot(b.weaponIndex, from, endpoint, gun.power),
        enemy: true,
        by: b,
      });
    }
  } else {
    if (b.engaged > 0) b.wait = Math.max(b.wait, skill.reaction());
    b.engaged = 0;
    b.round = 0;
  }
}
// The raid never pauses behind the inventory: enemies keep moving and
// shooting while you sort gear or search a container. Only the lobby stash
// is a safe screen.
function worldLive() {
  return mode === "play" || (mode === "bag" && !loot?.global);
}
function searchStep(dt) {
  if (!searching(loot)) return;
  // Hold the search while an item is dragged or a menu is open, so a reveal
  // never redraws the grid under the cursor.
  if (modal.classList.contains("dragging") || $("partsMenu")) return;
  const held = reservedCells(loot.loot);
  const count = advanceSearch(loot, dt, p);
  if (!count) return;
  // Land the found item exactly where its search tile was.
  const found = loot.loot[loot.loot.length - count];
  if (held && found === held.id) {
    releaseCells(loot.loot);
    pinCell(loot.loot, held.cell, found);
    loot.found = held.cell;
    if (rareGrades.includes(items[found].grade))
      loot.shine = { cell: held.cell, id: found, start: performance.now() };
  }
  if (rareGrades.includes(items[found].grade)) levelSounds.find(items[found].grade);
  else beep(searching(loot) ? 880 : 1040, 0.05, 0.03, "triangle", 1200);
  if (loot.fx) loot.fx.visible = stocked(loot);
  renderBag();
}
// Whether the last step on a steep face went anywhere, see slip().
let slipped = true;
const pressed = keys,
  noKeys = new Set();
function step(dt) {
  if (!worldLive()) return;
  // The match goes on while the player waits for a respawn.
  const keys = match?.downed || match?.phase === "intro" ? noKeys : pressed;
  if (practice) rangeClock += dt;
  if (dt > 0) {
    const turned = Math.hypot(angle(yaw - lastYaw), pitch - lastPitch);
    turnRate = T.MathUtils.damp(turnRate, Math.min(30, turned / dt), 12, dt);
  }
  lastYaw = yaw;
  lastPitch = pitch;
  if (fallback) {
    const rate = dt * mouseSpeed() * (1 - ads * 0.47);
    edgeX = T.MathUtils.damp(edgeX, turnX, 14, dt);
    edgeY = T.MathUtils.damp(edgeY, turnY, 14, dt);
    turnView(edgeX * rate * 2.15);
    pitch = clamp(pitch - edgeY * rate * (prefs.invert ? -1.55 : 1.55), -1.05, 0.894);
  }
  if (keys.has("ArrowLeft")) turnView(-dt * 1.8);
  if (keys.has("ArrowRight")) turnView(dt * 1.8);
  if (keys.has("ArrowUp")) pitch = clamp(pitch + dt, -1.05, 0.894);
  if (keys.has("ArrowDown")) pitch = clamp(pitch - dt, -1.05, 0.894);
  updateStance(stance, dt, jump.grounded);
  const engaging = aim || trigger || shotQueued > 0 || fx.ready > 0 || throwing() || grip.phase === "pull";
  const handed = p.index === FISTS || fragOut();
  const wantsSprint =
    jump.grounded &&
    !stance.low &&
    (keys.has("ShiftLeft") || keys.has("ShiftRight")) &&
    !engaging;
  const dx = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
    dz = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  // Sprinting needs forward input. Sideways and backwards stay at a jog.
  const sprint = staminaStep(p, dt, wantsSprint && dz > 0);
  const turned = stepLook(gaze, dt, {
    held: keys.has("AltLeft"),
    engaging,
  });
  yaw += turned;
  // The body catches up with the camera, so the aim itself has not moved.
  lastYaw += turned;
  const held = weapon(p.index, p.mods, p.loaded);
  updateCarry(
    gait,
    dt,
    sprint && gait.speed > 2.8,
    engaging && !handed,
    held.raise ?? 1,
  );
  // Changing the magazine of a bolt rifle takes the eye off the scope.
  sighting = aim && !(held.bolt && reload > held.bolt);
  ads = updateAim(gait, dt, sighting, held.adsSpeed ?? 1);
  stepBreath(breath, dt, {
    ads: p.index === 2 ? ads : 0,
    hold: sighting && (keys.has("ShiftLeft") || keys.has("ShiftRight")),
    pace: velocity.length(),
    crouch: stance.crouch,
    pull: boltPose(boltProgress()).pull,
    sway: held.sway,
  });
  if (sprint && supply) cancelSupply();
  // Steer with the remaining takeoff momentum, even below walking speed.
  const speed = !jump.grounded
    ? Math.min(jump.takeoffSpeed, velocity.length())
    : stance.low
      ? aim
        ? 1.65
        : 2.4
      : aim
        ? 2.77
        : sprint
          ? 6.45 * (fragOut() ? 1 : sprintPace(p))
          : engaging && !handed
            ? 3.25
            : 4.13;
  const target = new V(
    Math.cos(yaw) * dx + Math.sin(yaw) * dz,
    0,
    Math.sin(yaw) * dx - Math.cos(yaw) * dz,
  )
    .normalize()
    .multiplyScalar(speed * (supply ? perk(p, "careWalk") : 1) * (account.inRaid ? loadPace(p) : 1));
  if (jump.grounded && gait.stairs)
    target.multiplyScalar(stairPace(gait, target));
  velocity.lerp(
    target,
    1 -
      Math.exp(
        -(jump.grounded
          ? !dx && !dz
            ? 18
            : velocity.dot(target) < 0
              ? 14
              : sprint
                ? 10
                : 16
          : dx || dz
            ? 3.5
            : 0.65) * dt,
      ),
  );
  if (jump.grounded)
    running = T.MathUtils.damp(running, sprint && (dz || dx) ? 1 : 0, 11, dt);
  const oldY = pos.y;
  const slide =
    world === raid && !practice && jump.grounded
      ? slip(pos, dt, { x: 0, z: 0 })
      : null;
  // No chain of jumps up a face. Wedged against a wall the operator can jump.
  if (slide && slipped) jump.pending = 0;
  if (jump.grounded) jump.takeoffSpeed = velocity.length();
  let floor = groundAt(pos),
    support = null;
  const localWalls = nearby(pos);
  for (const w of localWalls)
    if (
      w.h > floor &&
      oldY >= w.h - 0.001 &&
      footprint(w, pos.x, pos.z, 0.24, w.stair ? 0.328 : 0.24)
    ) {
      floor = w.h;
      support = w;
    }
  const nextHeight = vertical(
    jump,
    pos.y,
    vy,
    dt,
    floor,
    sprint,
    gait.speed > 1.2 || !!(dx || dz),
    keys.has("Space") || keys.has("KeyQ") || keys.has("MouseMiddle"),
  );
  pos.y = nextHeight.y;
  vy = nextHeight.v;
  if (vy > 0)
    for (const w of localWalls) {
      if (
        w.y >= oldY + 1.91 &&
        w.y < pos.y + 1.91 &&
        footprint(w, pos.x, pos.z, 0.328)
      ) {
        pos.y = w.y - 1.911;
        vy = jump.liftTime = 0;
      }
    }
  const oldX = pos.x,
    oldZ = pos.z;
  if (slide && jump.grounded) {
    move(pos, velocity.x * dt + slide.x, velocity.z * dt + slide.z, 0.328);
    slipped = Math.hypot(pos.x - oldX, pos.z - oldZ) > 0.01 * dt * 60;
  } else {
    move(pos, velocity.x * dt, velocity.z * dt, 0.328);
    slipped = true;
  }
  trackStairs(gait, flightAt(pos), pos, jump.grounded, dt);
  const stepped = advanceGait(
    gait,
    pos.x - oldX,
    pos.z - oldZ,
    -yaw - gaze.turn,
    dt,
    running,
    stance.crouch,
    jump.grounded,
  );
  if (stepped)
    soundEffect(
      stepSound(pos.x, pos.z, support, practice || !!match),
      stance.low ? 0.051 : 0.134,
      Math.cos(gait.phase) * 0.16,
      1 + 0.13 * running - 0.1 * stance.crouch,
    );
  cool = cool > 0 ? cool - dt : 0;
  recover(fx, dt);
  comboWait -= dt;
  hit -= dt;
  red = Math.max(0, red - dt * 1.94);
  settlePin(pin, dt);
  feedback -= dt;
  if (feedback <= 0 && $("feedback").textContent)
    $("feedback").textContent = "";
  const cycled = boltProgress();
  if (bolt > 0) {
    bolt = Math.max(0, bolt - dt);
    if (!bolt) chambered = true;
  }
  if (reload > 0) {
    const { load, bolt: tail = 0 } = weapon(p.index, p.mods, p.loaded);
    const notch = tail + (load - tail) * (1 - latchTime),
      pace = dt / perk(p, "load");
    if (reload > notch && reload - pace <= notch)
      soundEffect("latch", 0.36, 0, 0.95);
    reload = Math.max(0, reload - pace);
    if (!reload) {
      const dropped = [];
      reloadMagazine(p, dropped);
      wearKit();
      if (dropped.length && !practice) {
        dropOnGround(dropped);
        notify("Backpack full · magazine dropped");
      }
      chambered = true;
      if (!arms[p.index]?.bolt) soundEffect("latch", 0.48, 0, 1.31);
    }
  }
  const cycling = boltProgress();
  for (const [name, at] of Object.entries(boltSounds))
    if (cycled < at && cycling >= at) soundEffect(name, 0.46);
  if ((trigger && arms[p.index]?.auto) || shotQueued > 0) attack();
  shotQueued = Math.max(0, shotQueued - dt);
  updateShots(dt);
  stepFrags(dt);
  ai.tick(dt);
  showGlints();
  falls.step(dt);
  for (const b of bots) {
    const { x, z } = b.root.position;
    // Everybody holds between rounds.
    if (!match || match.phase === "live") botStep(b, dt);
    if (b.hp > 0) trackStairs(b.gait, flightAt(b.root.position), b.root.position, true, dt);
    if (b.hp > 0)
      advanceGait(
        b.gait,
        b.root.position.x - x,
        b.root.position.z - z,
        b.root.rotation.y,
        dt,
        0,
        b.duck,
      );
  }
  moveEffects(dt);
  near = null;
  let closest = 2.67;
  for (const c of world.containers) {
    if ((c.ground && !c.loot.length) || Math.abs(pos.y - (c.y ?? 0)) > 1.8)
      continue;
    const distanceSq = (pos.x - c.x) ** 2 + (pos.z - c.z) ** 2;
    if (distanceSq >= closest * closest) continue;
    const d = Math.sqrt(distanceSq);
    const a = pos.clone().add(new V(0, 1.1, 0)),
      dir = new V(c.x, (c.y ?? 0) + c.h * 0.7, c.z).sub(a);
    const len = dir.length();
    if (wallDistance(a, dir.normalize(), len) < len - (c.locker ? 0.64 : 1.04))
      continue;
    near = c;
    closest = d;
  }
  if (
    !practice &&
    !(near?.ground && closest < 0.8) &&
    Math.abs(pos.y - safe.y) < 0.6 &&
    pos.z > safe.z + 0.56 &&
    Math.hypot(pos.x - safe.x, pos.z - safe.z) < 2.65
  )
    near = safe;
  const { reader } = raid.bunker;
  if (
    !near &&
    world === raid &&
    cardLock.phase === "locked" &&
    pos.y < 1 &&
    Math.hypot(pos.x - reader.x, pos.z - reader.z) < 1.8
  )
    near = reader;
  if (supply) {
    const { id } = supply,
      result = tickSupply(p, supply, dt, near);
    if (result !== "active") {
      const c = supply.container;
      if (c?.fx) c.fx.visible = stocked(c);
      cancelSupply();
      if (result === "complete") {
        wearKit();
        beep(542, 0.16, 0.069, "sine", 900);
        gear(p, supply, fragOut());
        if (items[id].heal) missionEvent({ on: "heal" });
      }
    }
  }
  if (practice) return;
  if (match) return matchStep(dt);
  if (cardLock.phase === "opening") {
    const before = cardLock.remaining;
    const open = tickSafe(cardLock, dt);
    // The siren carries through the bunker and its yard.
    if (
      Math.ceil(before / 1.25) !== Math.ceil(cardLock.remaining / 1.25) &&
      Math.hypot(pos.x - reader.x, pos.z - reader.z) < 70
    )
      beep(740, 0.6, 0.05, "sawtooth", 420);
    if (open) {
      for (const c of raid.openRoom()) {
        c.loot = stockPlace(c.place, raid.golden, Math.random, tier);
        resetSearch(c);
      }
      message("Door " + raid.bunker.sealed + " open", 3);
      soundEffect("latch", 0.8);
    }
  }
  if (tickSafe(safe, dt)) {
    safe.loot = thin(rollSupply("safe"), tier);
    resetSearch(safe);
    raid.vault.lamp.material.color.setHex(0x5effc8);
    message("Safe open • Search upstairs", 3);
    soundEffect("latch", 0.6);
  }
  if (safe.phase === "open") {
    const { door, bars } = raid.vault;
    door.rotation.y = Math.max(-1.85, door.rotation.y - 2.8 * dt);
    const count = safe.loot.filter((id) => id === "bullion").length;
    bars.visible = count > 0;
    bars.children[1].visible = count > 1;
  }
  stepAirdrop(dt);
  const next = tick(p, dt, Math.hypot(pos.x - way.x, pos.z - way.z));
  if (next !== "play") finish(next);
}
let menuOrigin = "menu",
  fallback = false,
  noticeTimer;
const modal = $("modal");
function notify(text) {
  clearTimeout(noticeTimer);
  $("notice").textContent = text;
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 2400);
}
function state(next) {
  if (next !== "play") {
    cancelSupply();
    // Pausing, the inventory or death: the grenade goes back unused.
    if (fragOut()) {
      if (next === "dead") dropHand();
      else gunBack();
    }
  }
  if (mode === "bag" && next !== "bag") {
    modal.ondragend?.();
    modal.replaceChildren();
  }
  if (mode === "dead" && next !== "dead") camera.clearViewOffset();
  if (next === "dead" || next === "menu") {
    clearSuppression(pin);
    paintPin();
  }
  if (next !== "bag") prep = null;
  mode = next;
  edgeX = edgeY = turnX = turnY = jump.pending = 0;
  fallback = false;
  keys.clear();
  trigger = aim = false;
  shotQueued = 0;
  $("deployment").hidden = next !== "map";
  const inLobby =
    next === "map" ||
    next === "shop" ||
    ["ranks", "missions", "skills", "base"].includes(next) ||
    (next === "classes" && !match) ||
    (next === "bag" && loot?.global) ||
    next === "menu" ||
    (["guide", "options"].includes(next) && menuOrigin === "menu");
  document.body.classList.toggle("lobby", inLobby);
  document.body.classList.toggle(
    "hub",
    inLobby && next !== "map" && next !== "classes" && !prep,
  );
  document.body.classList.toggle("prepping", !!prep);
  $("prepTop").hidden = $("prepFoot").hidden = !prep;
  modal.classList.toggle("cardsOn", prep?.tab === "cards");
  markTab();
  $("hud").hidden = inLobby || next === "dead";
  document.body.classList.toggle("fallen", next === "dead");
  stopCount?.();
  stopCount = deathReady = null;
  if (inLobby) menu.invalidate();
  $("hints").hidden = next !== "play" || !prefs.tips;
  modal.classList.toggle("settings", next === "options");
  $("veil").hidden = ["play", "menu", "map", "dead"].includes(next);
  $("veil").classList.toggle("clear", next === "dead");
  modal.classList.toggle("report", next === "end" || next === "dead");
  $("action").textContent = "";
  modal.classList.toggle("wide", next === "bag");
  modal.classList.toggle("store", next === "shop");
  modal.classList.toggle("ranks", next === "ranks");
  modal.classList.toggle(
    "fullPage",
    ["missions", "skills", "base"].includes(next),
  );
  modal.classList.toggle("bunker", next === "base");
  if (!["missions", "skills", "base"].includes(next)) page = null;
  modal.scrollTop = 0;
  modal.classList.toggle("tactical", next === "tactical");
  modal.classList.toggle("classScreen", next === "classes");
  if (next !== "play") showBoard(match, false);
  if (next !== "play" && document.pointerLockElement)
    document.exitPointerLock();
  if (next !== "play") document.body.style.cursor = "";
}
// The tabs of the main menu. Stash and shop are dialogs over the lobby, weapons
// and operator are panels beside the 3D view.
let wardrobe;
function markTab() {
  const panel = wardrobe?.view ?? null;
  $("startbar").hidden = $("agenda").hidden = !!panel;
  const tab =
    mode === "bag"
      ? "stash"
      : mode === "shop"
        ? "shop"
        : mode === "missions" || mode === "base"
          ? mode
          : mode === "skills"
            ? "operator"
        : mode === "menu"
          ? (panel ?? "play")
          : null;
  for (const button of document.querySelectorAll("#topbar [data-tab]"))
    if (button.dataset.tab === tab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  queueMicrotask(track);
}
// The windows of the menu that led to the current one. Going back shows them
// again one by one. Raids have no trail: every window there leads to the raid.
const visited = [];
let screen = "play";
const menuScreen = () =>
  mode === "menu"
    ? (wardrobe?.view ?? "play")
    : mode === "bag"
      ? loot?.global && (prep ? "map" : "stash")
      : mode === "options" || mode === "guide"
        ? menuOrigin === "menu" && "options"
        : mode === "classes"
          ? !match && mode
          : ["map", "shop", "ranks", "missions", "skills", "base"].includes(mode) && mode;
function track() {
  placeClose();
  const now = menuScreen();
  if (now === screen) return;
  const seen = visited.indexOf(now);
  if (!now || now === "play") visited.length = 0;
  else if (seen >= 0) visited.length = seen;
  else if (screen && screen !== "play") visited.push(screen);
  screen = now;
}
function stepBack() {
  if (page?.back?.()) return;
  const to = visited.at(-1);
  if (mode === "bag") leaveBag();
  if (to === "options") return settings();
  if (to === "skills") return openSkills();
  if (to === "ranks") return openRanks();
  if (to === "missions") return openMissions();
  if (to) return openTab(to);
  wardrobe.show(null);
  state("menu");
}
// Closes the top window. Escape and the cross do the same thing.
function closeWindow(escape = false) {
  if ($("partsMenu")) return $("partsMenu").remove();
  if (mode === "bag" && openCase && !invTask) return inventoryAction("closeCase");
  if (mode === "menu" && menu.debug) return menu.close();
  if ($("levelUp")) return $("levelUp").click();
  if ($("crateOpen")) return $("crateOpen").click();
  if (mode === "guide" || mode === "options") return back();
  if (mode === "lock" || mode === "tactical") return play();
  if (prep) return $("prepPick").hidden ? leavePrep() : closePick();
  if (mode === "classes" && editing !== null) return chooseClass();
  if (menuScreen()) return screen !== "play" && stepBack();
  if (mode === "classes") return match.winner ? leaveMatch() : pause();
  if (mode === "play" || mode === "quit") return pause();
  if (mode === "bag") leaveBag(escape);
}
// The cross stands on the corner of a dialog, or in the top bar for a page that
// fills the screen.
function placeClose() {
  const button = $("closeWindow"),
    dialog = !$("veil").hidden && !modal.matches(".fullPage, .ranks"),
    shown =
      dialog || (mode === "menu" ? !!wardrobe?.view && !menu.debug : mode !== "map" && !!menuScreen());
  // The raid inventory and map carry a button of their own.
  button.hidden =
    !shown ||
    !!prep ||
    ["end", "dead", "pause", "tactical"].includes(mode) ||
    (mode === "bag" && !loot?.global);
  document.body.classList.toggle("closable", !button.hidden && !dialog);
  if (button.hidden || !dialog) return button.removeAttribute("style");
  const box = modal.getBoundingClientRect(),
    size = button.offsetWidth,
    top = document.body.classList.contains("hub") ? $("topbar").offsetHeight : 0;
  const above = box.top - top >= size + 2;
  const beside = !above && innerWidth - box.right >= size + 2;
  button.style.left = box.right - (beside ? -2 : size) + "px";
  button.style.top = (above ? box.top - size - 2 : box.top) + "px";
}
new ResizeObserver(placeClose).observe(modal);
function openTab(tab) {
  if (boot.open || !document.body.classList.contains("hub")) return;
  if (mode === "bag") {
    if (tab === "stash") return;
    leaveBag();
  }
  wardrobe.show(tab === "weapons" || tab === "operator" ? tab : null);
  if (tab === "stash") return bag({ global: true, loot: account.stash });
  if (tab === "missions") return openMissions(true);
  if (tab === "base") return openBase();
  state(tab === "shop" ? "shop" : "menu");
  if (tab === "shop") renderShop();
}
function enableAudio() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext({ latencyHint: "interactive" });
    sfx = mixer(audio, recordings);
    updateVolume();
  }
  audio?.resume();
}
function playShot(index, noise, pan = 0) {
  const quiet = noise < 1;
  const gain = Math.min(1, noise / items.silencer.bonus.noise);
  if (index === 2) {
    if (!quiet) return soundEffect("ridgeShot", 0.85, pan);
    // The suppressor leaves a short, dull thump under the hiss.
    soundEffect("ridgeQuiet", 0.22 * gain, pan);
    return soundEffect("quiet", 0.4 * gain, pan, 0.79);
  }
  const rifle = { 0: "spark", 3: "ak", 4: "badger" }[index];
  if (rifle && quiet) return soundEffect(rifle + "Quiet", 0.45 * gain, pan);
  if (rifle) return soundEffect(rifle + "Shot", 0.87, pan);
  soundEffect(quiet ? "quiet" : "pistol", quiet ? 0.55 * gain : 0.87, pan, 1.22);
}
// Closing the inventory with Escape must not fall through to Pause: the lock
// is retried once the key is released, and a lock lost meanwhile only frees
// the cursor (click to lock again).
let escapeGrace = 0;
async function play(escape = false) {
  enableAudio();
  state("play");
  beep(540, 0.075);
  document.activeElement?.blur();
  if (escape) {
    escapeGrace = performance.now() + 900;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => mode === "play" && lockCursor(), 160);
    return;
  }
  lockCursor();
}
let lockTimer;
function lockCursor() {
  clearTimeout(lockTimer);
  if (document.pointerLockElement === canvas) return;
  try {
    if (!canvas.requestPointerLock) return freeMouse();
    lockTimer = setTimeout(() => {
      if (!document.pointerLockElement) freeMouse();
    }, 420);
    canvas.requestPointerLock()?.catch(freeMouse);
  } catch {
    freeMouse();
  }
}
function freeMouse() {
  if (mode !== "play" || fallback || document.pointerLockElement === canvas)
    return;
  fallback = true;
  notify("Free cursor • Move to an edge to rotate. Click to lock the cursor.");
}
document.onpointerlockerror = freeMouse;
document.onpointerlockchange = () => {
  if (document.pointerLockElement === canvas) {
    clearTimeout(lockTimer);
    fallback = false;
    edgeX = edgeY = turnX = turnY = 0;
    if (mode !== "play") document.exitPointerLock();
  } else if (mode === "play" && !fallback) {
    if (performance.now() < escapeGrace) freeMouse();
    else pause();
  }
};
function ui(title, content, foot) {
  modal.innerHTML =
    "<h2>" + title + "</h2>" + content + "<footer>" + foot + "</footer>";
}
const btn = (a, t, primary = false) =>
  '<button data-act="' +
  a +
  '" class="' +
  (primary ? "primary" : "") +
  '">' +
  t +
  "</button>";
const row = (a, b) =>
  '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
// How far the alarms of the safe and the sealed room draw raiders.
const alarmNoise = 110;
function tacticalMap() {
  state("tactical");
  modal.innerHTML =
    '<header><h2>OUTPOST 07</h2><button data-act="play"><kbd>M</kbd> Close</button></header>' +
    '<div class="mapBody"><canvas id="chart" width="1600" height="1360" aria-label="Raid map"></canvas>' +
    '<aside class="mapMissions" aria-label="Missions"><h3>Missions</h3><div>' +
    missionList(account, carried(p), tier.id) +
    "</div></aside></div>" +
    '<div class="mapLegend"><span>▲ You</span><span>◇ Open exit · 4 s</span>' +
    (raid.golden ? "<span>■ Gold zone · Richer loot</span>" : "") +
    (dropMarked() ? "<span>◓ Supply drop</span>" : "") +
    (safeMarked() ? "<span>● Barracks safe · 2F</span>" : "") +
    (doorMarked() ? "<span>● Sealed room · Bunker</span>" : "") +
    "</div>";
  paintItems(modal);
  drawMap(pos.x, pos.z, yaw, way, raid.golden, safeMarked(), $("chart"), dropMarked());
}
// The guards who are left come to the door, and three more run in from outside.
function bunkerAlarm() {
  const { reader } = raid.bunker;
  for (const b of bots) {
    if (b.start) {
      if (b.absent) continue;
      const path = ai.nav.route(b.root.position, {
        x: reader.x + (b.i % 3) - 1,
        z: reader.z - 1.4 - (b.i % 2) * 1.1,
      });
      if (!path) continue;
      b.route = [b.start, ...path.map(({ x, z }) => [x, z])];
      b.routeIndex = 1;
      b.root.visible = b.shadow.visible = b.alert = true;
      b.hp = 100;
    } else if (
      b.hp > 0 &&
      !b.raider &&
      !b.route &&
      Math.hypot(b.x - reader.x, b.z - reader.z) < 40
    )
      notice(b, playerTarget);
    else if (b.root.position.distanceTo(pos) < alarmNoise) ai.hear(b, reader);
  }
  beep(900, 0.3, 0.07, "square", 900);
  message("Alarm • Backup inbound", 3);
}
// The saved profile follows the safe case during a raid, so that a closed tab
// neither loses what lies in it nor brings back a used key.
function keepVault() {
  if (!account.inRaid) return;
  const { vault, vaultMarks } = kitOf(p);
  Object.assign(account.kit, { vault, vaultMarks });
  save();
}
function interact() {
  if (tier.basic && (near.reader || near === safe)) {
    beep(180, 0.16, 0.05, "square");
    return message(closedHere(near));
  }
  if (near.reader) {
    if ([p.bag, p.pockets, p.vault].some((list) => swipeCard(cardLock, list, perk(p, "keep")))) {
      keepVault();
      return bunkerAlarm();
    }
    beep(180, 0.16, 0.05, "square");
    return message("Keycard required");
  }
  if (near !== safe || safe.phase === "open") return bag(near);
  if (safe.phase === "opening") return;
  if (!carried(p).includes("goldKey")) return message("Golden key required");
  state("lock");
  puzzle ??= lockPuzzle();
  showLock();
}
function showLock(error = false) {
  const { target, teeth, selected } = puzzle;
  ui(
    "Barracks safe",
    "<p>Match the gold teeth to the white marks. Turn the key to start a 30 s alarm and consume one key.</p>" +
      '<div class="keyRack">' +
      teeth
        .map(
          (n, i) =>
            '<button data-tooth="' +
            i +
            '" aria-pressed="' +
            (i === selected) +
            '" aria-label="Tooth ' +
            (i + 1) +
            ", height " +
            (n + 1) +
            ", target " +
            (target[i] + 1) +
            '" style="--height:' +
            (n + 1) +
            ";--target:" +
            (target[i] + 1) +
            '"><b>' +
            (i + 1) +
            "</b><i></i><span>" +
            (n === target[i] ? "✓" : n + 1) +
            "</span></button>",
        )
        .join("") +
      "</div>" +
      '<div class="keyTools"><button data-act="down">− Lower</button><button data-act="up">+ Raise</button></div>' +
      '<p role="status">' +
      (error
        ? "Key does not fit. Adjust the remaining teeth."
        : "← → Select　 ↑ ↓ Adjust　 Enter Turn") +
      "</p>",
    btn("turn", "Turn key", true) + btn("play", "Cancel"),
  );
}
function adjustKey(action) {
  const n = puzzle.selected;
  if (action === "turn") {
    const from = [p.bag, p.pockets, p.vault].find((list) => list.includes("goldKey"));
    if (!turnKey(safe, puzzle, from, perk(p, "keep"))) return showLock(true);
    keepVault();
    for (const b of bots)
      if (b.route && !b.start) {
        if (b.absent) continue;
        b.root.visible = b.shadow.visible = b.alert = true;
        b.hp = 100;
      } else if (b.root.position.distanceTo(pos) < alarmNoise) ai.hear(b, safe);
    raid.vault.lamp.material.color.setHex(0xff5533);
    play();
    beep(830, 0.64, 0.09, "sawtooth", 390);
    const coming = strength(alarmRoutes.length, tier.guards);
    message("Alarm • " + coming + (coming > 1 ? " reinforcements" : " reinforcement") + " inbound", 3);
    return;
  }
  if (action === "left" || action === "right")
    puzzle.selected = (n + (action === "left" ? 3 : 1)) % 4;
  else if (action === "up" || action === "down")
    puzzle.teeth[n] = (puzzle.teeth[n] + (action === "up" ? 1 : 4)) % 5;
  else puzzle.selected = Number(action);
  soundEffect("latch", 0.26);
  showLock();
}
function pause() {
  state("pause");
  if (match)
    return ui(
      "Team deathmatch",
      row("Blue", match.score.blue) + row("Red", match.score.red),
      btn("play", "Resume", true) +
        btn("matchClass", "Change class") +
        btn("options", "Settings") +
        btn("leaveMatch", "Main menu"),
    );
  if (practice)
    return ui(
      "Firing range",
      "<p>" + $("score").textContent + "</p>",
      btn("play", "Resume", true) + btn("options", "Settings") + btn("leaveRange", "Main menu"),
    );
  ui(
    "Pause",
    "<p>Search containers and reach the green marker. Stay by the flare for 4 seconds before time runs out.</p>" +
      row("Loot value", credits(saleValue(carried(p)))) +
      row("Time remaining", $("timer").textContent),
    btn("play", "Resume", true) +
      btn("guide", "Controls") +
      btn("options", "Settings") +
      btn("quit", "Leave raid"),
  );
}
function turnView(by) {
  if (gaze.active) turnLook(gaze, by);
  else yaw += by;
}
function mouseSpeed() {
  return sensitivity * (1 + ads * (prefs.adsSpeed - 1));
}
function syncPreferences() {
  sound = prefs.soundCheck;
  volume = prefs.loudness / 100;
  sensitivity = prefs.sensitivity;
  showFps = prefs.fpsCheck;
  if (!showFps) $("fps").textContent = "";
  updateVolume();
  $("sound").innerHTML = icon(sound ? "volume" : "mute");
  $("sound").title = sound ? "Mute" : "Unmute";
  $("sound").setAttribute("aria-label", $("sound").title);
  const colors = { Mint: "var(--mint)", Gold: "var(--gold)", Pink: "#ff71c4" };
  $("reticle").style.setProperty("--sight", colors[prefs.cross] ?? "white");
}
function applyPreference(id) {
  syncPreferences();
  if (["quality", "shadows", "farShadows", "effects", "film", "glow", "rays", "brightness", "defaults"].includes(id)) {
    quality = prefs.quality;
    resize();
    renderWorld.warm(effectScale());
    if (menuOrigin === "menu") menu.draw(performance.now());
    else renderWorld(effectScale());
  }
  if (["fov", "defaults"].includes(id) && menuOrigin !== "menu" && !match?.downed)
    cameraStep();
  if (!saveSettings(prefs)) notify("Settings available for this session only");
}
function settings() {
  state("options");
  ui(
    "Settings",
    "",
    btn("defaults", "Restore defaults") +
      (menuOrigin === "menu"
        ? btn("guide", "Controls") + btn("debug", "Debug")
        : "") +
      btn("back", "Done", true),
  );
  modal.querySelector("footer").before(settingsPanel(prefs, applyPreference));
}
function toggleSound() {
  prefs.soundCheck = !sound;
  applyPreference("soundCheck");
}
function guide() {
  state("guide");
  ui(
    "Controls",
    "<p>Collect loot and follow the green marker. Stay by either tunnel flare for 4 seconds to escape.</p>" +
      [
        ["Move · sprint · jump", "WASD · Shift · Space / Q"],
        ["Running hop / full jump", "Tap / hold Space, Q or middle mouse"],
        ["Camera", "Mouse or arrow keys"],
        ["Look around freely", "Hold left Alt"],
        ["Crouch · switch shoulder", "C · V"],
        ["Fire · aim", "LMB · RMB"],
        ["Zoom optic of the SRR-200", "Mouse wheel while aiming"],

        ["Primary · pistol · reload", "1 · 2 · R"],
        ["Fists or knife / back to weapon", "3"],
        ["Search · inventory · map", "E · Tab · M"],
        ["Quick use · choose in the inventory", "4 · 5 · 6 · 7"],
        ["Take out a grenade · put it away", "G"],
        ["Throw it: draw back · throw", "Hold LMB · let go"],
        ["Far or near throw", "RMB"],
        ["Cancel treatment", "X"],
        ["Pause · back", "Esc"],
      ]
        .map(([a, b]) => row(a, "<kbd>" + b + "</kbd>"))
        .join("") +
      '<p class="note">Click or drag gear to equip it. Drag any supplies onto a quick slot or right-click the slot to choose what it holds. Drag a repair kit onto your helmet or right-click it. Opening your inventory pauses the raid.</p>',
    btn("back", "Back", true),
  );
}
function back() {
  if (menuOrigin === "pause") pause();
  else if (mode === "guide") settings();
  else stepBack();
}

let shopCategory = "Weapons";
function renderShop(message = "") {
  const scroll = modal.querySelector(".stockGrid")?.scrollTop ?? 0;
  const tabs = modal.querySelector("nav")?.scrollLeft ?? 0;
  modal.innerHTML = shopView(account, shopCategory, icon, message);
  modal.querySelector("nav").scrollLeft = tabs;
  paintItems(modal);
  if (message) modal.querySelector(".stockGrid").scrollTop = scroll;
}
function bag(c) {
  // The first look into each raid container is worth a little experience.
  // Unseen contents are then uncovered one by one while the raid keeps running.
  if (!practice && c && !c.global && !c.ground && !c.searched) {
    p.xp += xpRewards.search;
    credit(stats.earned, "search", xpRewards.search);
    missionEvent({ on: "search", box: c.drop ? null : c.type, at: siteAt(c) });
    beginSearch(c, p, Math.random, tier);
  }
  loot = c;
  openCase = null;
  state("bag");
  renderBag();
}
// Thumbnails of modded or painted guns are rendered on first sight. Draw the
// loadout's ones while deploying so the first Tab does not stall the raid.
function warmBag() {
  preview ??= studio(renderer, actor);
  const shelf = document.createElement("div");
  shelf.innerHTML = inventory(p, null, account.credits, {});
  preview(p, account.skins, shelf);
}
// Slow inventory handling (combining magazines, loading or unloading a gun)
// runs for a few seconds with a bar. Closing the inventory cancels it.
let invTask = null;
function startInvTask(label, seconds, done, magazines = true) {
  if (invTask) return notify("Finish the current action first");
  if (magazines) seconds *= perk(p, "magazines");
  const task = { label, seconds, start: performance.now() };
  const finish = () => {
    if (invTask !== task) return;
    // A redraw would take the dragged tile away and leave the drag hanging.
    if (modal.classList.contains("dragging")) {
      task.timer = setTimeout(finish, 100);
      return;
    }
    invTask = null;
    if (mode !== "bag") return;
    done();
    if (loot?.fx) loot.fx.visible = stocked(loot);
    renderBag();
  };
  task.timer = setTimeout(finish, seconds * 1000);
  invTask = task;
  renderBag();
}
function cancelInvTask() {
  if (invTask) clearTimeout(invTask.timer);
  invTask = null;
}
// The open case of the stash, an item id like "partsCase", and where the player
// dragged its window. `shelf` is the kind of things that the stash shows, "" for all.
let shelf = "",
  openCase = null,
  casePlace = null;
const anyCaseLeft = () =>
  !prep && Object.entries(cases).some(([kind, { level }]) => ownedOf(account, kind) < caseLimit && progress(account.xp).level >= level);
// The window of a case opens right beside the stash. The player can move it away.
function placeCase() {
  const el = modal.querySelector(".caseWindow");
  if (!el) return;
  const stash = modal.querySelector(".cargo").getBoundingClientRect(),
    { width, height } = el.getBoundingClientRect(),
    at = casePlace ?? { x: stash.left - width - 6, y: stash.top },
    // The inventory is zoomed on small screens, and so is what CSS calls a pixel.
    zoom = width / el.offsetWidth;
  el.style.left = Math.max(8, Math.min(at.x, innerWidth - width - 8)) / zoom + "px";
  el.style.top = Math.max(8, Math.min(at.y, innerHeight - height - 8)) / zoom + "px";
}
modal.addEventListener("pointerdown", (e) => {
  const head = e.target.closest(".caseWindow header");
  if (!head || e.target.closest("button")) return;
  const box = head.parentElement.getBoundingClientRect(),
    dx = e.clientX - box.left,
    dy = e.clientY - box.top;
  const move = (e) => {
    casePlace = { x: e.clientX - dx, y: e.clientY - dy };
    placeCase();
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", () => removeEventListener("pointermove", move), { once: true });
});
const shortName = (id) => items[id].name.split(" •")[0];
// Everything that concerns the cases of the stash. True when it is done here.
function caseAction(a, i, slot, owner) {
  const { stash } = account,
    boxOf = (act) => (act === "case" ? account.cases[openCase] : act === "take" ? stash : null);
  const done = () => {
    beep(724, 0.061, 0.04, "triangle", 355);
    renderBag();
    return true;
  };
  const say = (text) => (notify(text), true);
  if (a === "shelf") {
    shelf = shelf === i ? "" : i;
    modal.querySelector(".lootList").scrollTop = 0;
    return done();
  }
  if (a === "openCase") {
    openCase = account.cases[i] ? i : null;
    return done();
  }
  if (a === "closeCase") {
    openCase = null;
    return done();
  }
  if (a === "toShelves") {
    shopCategory = "Base";
    openTab("shop");
    return true;
  }
  if (a === "take" && kindOf(stash[i])) return caseAction("openCase", stash[i]);
  if (kindOf(i?.item)) {
    if (a === "turn" || (a === "drag" && slot.drop === "loot")) return false;
    return say("Cases stay in the stash");
  }
  if (a === "fillCase") {
    const moved = fillCase(account, openCase);
    if (!moved) return say("Nothing in the stash belongs here, or the case is full");
    return done();
  }
  // Ctrl + click moves things between the open case and the rest.
  if (a === "quickMove") {
    if (i.act === "case") {
      if (!shiftItem(boxOf("case"), +i.i, stash)) return say("Stash full");
      return done();
    }
    if (openCase && caseTakes(openCase, i.item)) return caseAction("intoCase", i, openCase);
    itemAction("fast", i);
    return true;
  }
  // Runs an action of the inventory on the case in place of the stash.
  const inside = (...args) => {
    const main = loot;
    loot = { global: true, inside: true, loot: account.cases[args[0]] };
    try {
      itemAction(...args.slice(1));
    } finally {
      loot = main;
    }
    renderBag();
    return true;
  };
  const asTake = (x) => (x?.act === "case" ? { ...x, act: "take" } : x);
  if (a === "drag" && slot.drop === "case") return caseAction("intoCase", i, openCase, slot.cell);
  if (a === "intoCase") {
    const box = account.cases[slot],
      from = boxOf(i.act);
    if (!caseTakes(slot, i.item))
      return say(shortName(i.item) + " does not belong here • " + cases[kindOf(slot)].text + " only");
    if (from === box) return owner == null ? true : inside(slot, "drag", asTake(i), { drop: "loot", cell: owner });
    if (from) {
      if (from[+i.i] !== i.item) return true;
      if (!shiftItem(from, +i.i, box, owner == null ? undefined : +owner, i.turned)) return say(items[slot].name + " is full");
      return done();
    }
    if (!room(box, [i.item], cargoLimit(box))) return say(items[slot].name + " is full");
    return inside(slot, "drag", i, { drop: "loot", cell: owner });
  }
  if (a === "case") return inside(openCase, "take", i, slot, owner);
  if (a === "sort" && i === "case") return inside(openCase, "sort", "loot");
  const from = i?.act,
    to = slot?.act;
  if (from !== "case" && to !== "case") return false;
  // Between the stash and a case.
  if ((from === "take" && to === "case") || (from === "case" && (to === "take" || (a === "drag" && slot.drop === "loot")))) {
    const source = boxOf(from),
      target = boxOf(to ?? "take"),
      id = i.item;
    if (source[+i.i] !== id) return true;
    if (a !== "install") {
      if (!shiftItem(source, +i.i, target, slot.cell == null ? undefined : +slot.cell, i.turned)) return say(target === stash ? "Stash full" : "The case is full");
      return done();
    }
    // Fitting a part needs both in one list for a moment.
    source.splice(+i.i, 1);
    target.push(id);
    const part = { ...i, act: "take", i: target.length - 1 };
    if (!cargoAction(p, { global: true, loot: target }, "install", part, { ...slot, act: "take" })) {
      target.pop();
      source.splice(+i.i, 0, id);
      return say("Check free space and compatible slots");
    }
    sortOut(account);
    return done();
  }
  return inside(openCase, a, asTake(i), asTake(slot), owner);
}
function renderBag() {
  if (loot?.inside) return;
  if (!loot?.global || !account.cases[openCase]) openCase = null;
  const inCase = modal.querySelector(".caseGrid")?.scrollTop || 0;
  const scroll = modal.scrollTop;
  const offset = modal.querySelector(".lootList")?.scrollTop || 0;
  const raiding = !practice && !match;
  refreshCase();
  if (prep) showPrep();
  if (prep?.tab === "cards") {
    modal.innerHTML = cardsPage(account, kitCard, prep.asked);
    return paintItems(modal);
  }
  modal.innerHTML = inventory(p, loot, account.credits, {
    raid: account.inRaid && raiding,
    rent: { left: rentLeft(account), state: account.inRaid ? "raid" : raiding && !prep ? "menu" : "off" },
    needs: raiding ? needs(account) : {},
    shelf: loot?.global ? shelf : "",
    cases: loot?.global ? { lists: account.cases, open: openCase, more: anyCaseLeft() } : null,
    spare: loot?.global
      ? spares(account, baseNeeds(account)).reduce((sum, { id }) => sum + sellPrice(id), 0)
      : 0,
  });
  if (invTask) {
    const bar = document.createElement("div");
    bar.id = "invTask";
    const elapsed = (performance.now() - invTask.start) / 1000;
    bar.innerHTML =
      '<span></span><b style="animation-duration:' +
      invTask.seconds +
      "s;animation-delay:-" +
      elapsed.toFixed(2) +
      's"></b>';
    bar.firstChild.textContent = invTask.label;
    modal.append(bar);
  }
  if (loot?.global) {
    account.kit = kitOf(p);
    save();
  }
  modal.scrollTop = scroll;
  if (modal.querySelector(".lootList"))
    modal.querySelector(".lootList").scrollTop = offset;
  if (openCase) modal.querySelector(".caseGrid").scrollTop = inCase;
  placeCase();
  wearKit();
  gear(p, supply, fragOut());
  preview ??= studio(renderer, actor);
  preview(p, account.skins);
}
function inventoryAction(a, i, slot, owner) {
  if (mode !== "bag") return;
  if (loot?.global && !loot.inside && caseAction(a, i, slot, owner)) return;
  itemAction(a, i, slot, owner);
}
function itemAction(a, i, slot, owner) {
  const previous = p.index;
  const target = owner ?? (a === "drag" ? i.owner : undefined);
  const view = target == null ? p : { ...p, index: Number(target) };
  if (
    (a === "take" || a === "bagItem") &&
    !compatible(view.index, (a === "take" ? loot.loot : p.bag)[i])
  )
    return notify(
      "Incompatible with " +
        (arms[view.index]?.name ?? "fists") +
        " • Switch weapon or right-click to move",
    );
  const source = a === "take" ? loot?.loot : a === "bagItem" ? p.bag : null;
  const gun = items[source?.[i]]?.gun;
  // The list that a dragged or clicked item lies in.
  const listOf = (act) =>
    ({ mag: p.mags, pocket: p.pockets, take: loot?.loot, bagItem: p.bag, vault: p.vault })[act];
  // Where the supplies of a slot go when another type takes it over.
  const quickOuts = () =>
    loot?.global ? [account.stash, p.bag] : loot ? [p.bag, loot.loot] : [p.bag];
  // The gun of a kit card goes back as it is.
  const part = mounts.includes(items[source?.[i]]?.slot) || mounts.includes(items[i?.item]?.slot) || mounts.includes(slot);
  if (
    ((a === "take" || a === "bagItem" || a === "remove") && part && lentInHand(p, view.index)) ||
    (a === "drag" && i.act === "remove" && part && lentInHand(p, view.index)) ||
    (a === "detach" && lentAt(p, i)) ||
    (a === "install" && (lentAt(p, slot) || (i.owner != null && lentInHand(p, +i.owner)))) ||
    (a === "swapMod" && (lentInHand(p, i) || lentInHand(p, owner))) ||
    (a === "fast" && i.act === "remove" && part && lentInHand(p, +(i.owner ?? p.index)))
  )
    return notify(lentText);
  if (a === "toCase") {
    openTab("base");
    return page.open("vault");
  }
  if (a === "vaultIn") {
    if (!p.vaultCells) return notify("Rent the safe case at the computer of the base");
    if (["gun", "remove"].includes(i.act)) return notify("Put it in the backpack first");
    if (!vaultTakes(p, i.item))
      return notify(shortName(i.item) + (isLent(p, i.item) || p.lentGear.includes(items[i.item].base ?? i.item) ? " goes back after the raid, so it stays out of the safe case" : " is too big for the safe case"));
    const put = () => {
      if (!vaultIn(p, loot?.loot, i, slot ?? undefined)) return notify("No free place for it in the safe case");
      if (loot?.fx) loot.fx.visible = stocked(loot);
      keepVault();
      beep(430, 0.1, 0.05, "triangle", 260);
    };
    if (i.act === "vault") {
      put();
      return renderBag();
    }
    if (account.inRaid) return startInvTask("Locking the safe case", vaultTime, put, false);
    put();
    return renderBag();
  }
  if (a === "turn") {
    if (!turnItem(p, loot?.loot, i)) return notify("No room to rotate it here");
    if (i.act === "vault") keepVault();
    beep(560, 0.05, 0.03, "triangle", 420);
    return renderBag();
  }
  // Things in the case stay at hand: a click takes them out.
  if (a === "vault") {
    const id = p.vault[i];
    if (!id) return notify("Drag anything here that has to survive");
    if (!cargoAction(p, loot, "fast", { act: "vault", i, item: id })) return notify("Inventory full");
    if (loot?.fx) loot.fx.visible = stocked(loot);
    keepVault();
    return renderBag();
  }
  if (a === "pocketIn") {
    if (!pocketFits(i.item)) return notify("Only small items fit in a pocket");
    if (!pocketIn(p, loot?.loot, i, slot)) return notify("Pockets full");
    if (loot?.fx) loot.fx.visible = stocked(loot);
    return renderBag();
  }
  // A click takes an item out: supplies to their quick slot, the rest to the open
  // container or the backpack.
  if (a === "pocket") {
    const id = p.pockets?.[i];
    if (!id) return notify("Drag a small item here");
    if (canQuick(p, id) && !loot && transfer(p, p.pockets, i)) return renderBag();
    if (!cargoAction(p, loot, "fast", { act: "pocket", i, item: id })) return notify("Inventory full");
    if (loot?.fx) loot.fx.visible = stocked(loot);
    return renderBag();
  }
  // Wear an item from a pocket: the backpack is on the way.
  if (a === "pocketWear") {
    if (!room(p.bag, [i.item], capacity(p))) return notify("Free space in the backpack first");
    p.pockets.splice(+i.i, 1);
    p.bag.push(i.item);
    return inventoryAction("bagItem", p.bag.length - 1, undefined, owner);
  }
  // Magazine slots beside the pouch: drop a magazine in, click one to put it away.
  if (a === "magIn") {
    const list = i.act === "mag" ? null : listOf(i.act);
    if (!list || list[+i.i] !== i.item) return;
    if (!magOf(i.item)) return notify("Only magazines fit here");
    if (!slotMags(p, list, +i.i)) return notify("Magazine slots full");
    if (loot?.fx) loot.fx.visible = stocked(loot);
    return renderBag();
  }
  if (a === "mag") {
    const id = p.mags?.[i];
    if (!id) return notify("Drag a magazine here");
    if (loot?.global) {
      if (!store(account, id)) return notify("Stash full");
      p.mags.splice(i, 1);
      return renderBag();
    }
    const dest = p.bag;
    const limit = capacity(p);
    if (items[id].stackBase) {
      if (!addStack(dest, id, limit)) return notify("Inventory full");
    } else if (room(dest, [id], limit)) dest.push(id);
    else return notify("Inventory full");
    p.mags.splice(i, 1);
    return renderBag();
  }
  if (a === "assignQuick") {
    const list = listOf(i.act);
    if (!i.quick && list?.[+i.i] !== i.item) return;
    if (i.quick) {
      if (!assignQuick(p, i.item, slot)) return;
    } else {
      if (!quickRoom(p, i.item))
        return notify("Quick slot full · max " + quickMax(p, i.item));
      if (!placeQuick(p, list, +i.i, slot, quickOuts()))
        return notify("No room for what is in this slot");
    }
    if (loot?.fx) loot.fx.visible = stocked(loot);
    return renderBag();
  }
  if (a === "bindQuick") {
    if (!bindQuick(p, i, slot, quickOuts(), loot?.global ? [loot.loot] : [])) return notify("No room for what is in this slot");
    if (loot?.fx) loot.fx.visible = stocked(loot);
    return renderBag();
  }
  if (a === "combine") {
    const mag = items[i.item]?.magBase,
      lists = i.act === "take" ? [loot?.loot] : [p.mags ?? [], p.pockets ?? [], p.bag];
    if (!mag || !lists[0] || partMags(lists, mag) < 2) return;
    return startInvTask("Combining magazines", 2.5, () => combineAll(lists, mag));
  }
  if (a === "combineMags") {
    const lists = magLists(p, loot),
      types = pourable(lists);
    if (!types.length) return;
    const pour = () => types.forEach((mag) => combineAll(lists, mag));
    if (loot?.global) {
      pour();
      return renderBag();
    }
    return startInvTask("Combining magazines", 2.5 * types.length, pour);
  }
  // Dropping a partial magazine on another pours its rounds over, slowly. The
  // raid goes on meanwhile, so both are looked up again at the end.
  if (a === "mergeMag") {
    const from = listOf(i.act),
      to = listOf(slot.act);
    if (!from || !to) return;
    return startInvTask("Combining magazines", 2.5, () => {
      if (!pourMag(p, from, i, to, slot)) notify("The magazine is not there any more");
    });
  }
  if (a === "unloadGun" || a === "loadGun") {
    const g = items[i.item]?.gun;
    if (g == null || p[gunSlot(g)] !== g)
      return notify("Equip the weapon first");
    if (a === "unloadGun") {
      if (!(p.ammo[g] > 0)) return notify("Weapon is empty");
      return startInvTask("Unloading " + arms[g].name, 1.5, () => {
        if (!unloadGun(p, g)) return notify("No room for the magazine");
        wearKit();
      });
    }
    // `slot` is the magazine dragged onto the weapon, if any.
    const from = slot;
    const list = from ? listOf(from.act) : null;
    if (from && !magFits(from.item, g))
      return notify("Wrong magazine for " + arms[g].name);
    if (from ? magOf(from.item) === gunMag(p, g) && p.ammo[g] >= gunCap(p, g) : !canReload(p, g))
      return notify(p.ammo[g] >= gunCap(p, g) ? "Weapon is already loaded" : "No magazine to load");
    return startInvTask("Loading " + arms[g].name, 1.5, () => {
      const j = list ? list.indexOf(from.item) : -1;
      const dropped = [];
      if (!loadGun(p, g, list && j >= 0 ? list : null, j, dropped))
        return notify("No magazine to load");
      wearKit();
      if (dropped.length && !practice) dropOnGround(dropped);
    });
  }
  if (a === "useOne") {
    if (loot?.global) return;
    const container = i.act === "take" ? loot : null;
    return consume(
      baseId(i.item),
      i.quick ? null : (container?.loot ?? listOf(i.act)),
      +i.i,
      container,
    );
  }
  if (["fast", "sort", "install", "split", "ground"].includes(a)) {
    if (a === "ground" && (loot?.global || practice)) return;
    const dropped = [];
    if (!cargoAction(p, loot, a, i, slot, dropped))
      return notify("Check free space and compatible slots");
    if (dropped.length) dropOnGround(dropped);
    if (i.act === "vault") keepVault();
  } else if (a === "detach") {
    if (!detachMods(p, loot?.loot, i, slot))
      return notify("No room for attachments");
  } else if (a === "swapMod") {
    if (!swapMod(p, i, owner, slot)) return notify("Incompatible attachment");
  } else if (a === "unstrap") {
    const name = slot;
    const dest = p.bag;
    if (!stowGun(p, name, dest)) return notify("Make room for the weapon");
  } else if (gun != null) {
    if (!equipGun(p, source, i)) return notify("Make room for the weapon");
  } else if (a === "sellOne" && loot?.global && i.act === "take") {
    const id = loot.loot[+i.i];
    if (!id) return;
    const paid = sellPrice(id, perk(p, "buyback"));
    account.credits += paid;
    loot.loot.splice(+i.i, 1);
    notify(items[id].name.split(" •")[0] + " sold · " + credits(paid));
  } else if (a === "sell" && loot?.global) {
    // Items that missions still ask for stay in the stash.
    for (const { id, i, list } of spares(account, baseNeeds(account)).reverse()) {
      account.credits += sellPrice(id);
      list.splice(i, 1);
    }
  } else if (a === "unload" && loot?.global) {
    p.bag.splice(0, p.bag.length, ...storeAll(account, p.bag));
    p.pockets.splice(0, p.pockets.length, ...storeAll(account, p.pockets));
    if (p.bag.length || p.pockets.length) notify("Stash full • The rest stays with you");
  } else if (a === "drag") {
    if (
      !moveItem(view, loot?.loot, i, {
        ...slot,
        minimum: loot && minCells(loot),
      })
    )
      return notify("Choose a free slot or open a container");
    if (view !== p) p.cells = view.cells;
    if (i.act === "vault") keepVault();
  } else if (a === "gun") {
    if (i < 0) return notify("Drag a rifle or sniper here");
    p.index = i;
  } else if (quickTypes.includes(a)) {
    if (!p[a]) return notify("Empty quick slot • Drag a supply here");
    if (loot?.global) {
      if (!store(account, a)) return notify("Stash full");
      p[a]--;
    } else return consume(a);
  } else if (a === "remove") {
    if (!loadout(view, slot)?.[slot]) return notify("Drag an item here");
    if (!takeOff(view, slot) && !(loot && takeOff(view, slot, loot.loot)))
      return notify(
        slot === "pack" ? "Free up pocket space first" : "Inventory full",
      );
  } else if (a === "bagItem" && canQuick(p, p.bag[i])) {
    if (!transfer(p, p.bag, i))
      return notify("Quick slot full · max " + quickMax(p, p.bag[i]));
  } else if (a === "bagItem" && items[p.bag[i]]?.slot) {
    if (!equip(view, i)) return notify("Free space before switching packs");
  } else if (a === "bagItem" && !loot && magOf(p.bag[i])) {
    if (!slotMags(p, p.bag, i)) return notify("Magazine slots full");
  } else if (a === "deposit" || a === "bagItem") {
    if (!loot) return notify("Open a container to store items");
    if (loot.global ? !store(account, p.bag[i]) : !addStack(loot.loot, p.bag[i]))
      return notify(loot.global ? "Stash full" : "Container full");
    p.bag.splice(i, 1);
  } else if (loot) {
    const list = loot.loot;
    if (a === "all") {
      for (let j = 0; j < list.length;) {
        const g = items[list[j]].gun;
        if (g == null || p[gunSlot(g)] != null) j++;
        else equipGun(p, list, j);
      }
      p.index =
        previous !== FISTS ? previous : (p.primary ?? p.sidearm ?? FISTS);
      for (let j = 0; j < list.length;) {
        const slot = items[list[j]].slot;
        if (
          slot &&
          compatible(p.index, list[j]) &&
          (!loadout(p, slot)[slot] ||
            items[list[j]].cells > items[loadout(p, slot)[slot]].cells ||
            (slot === "vest"
              ? items[list[j]].hp > items[p.worn.vest].hp
              : items[list[j]].durability >
                items[loadout(p, slot)[slot]].durability))
        )
          equip(p, j, list) ||
            j++;
        else j++;
      }
      for (let j = 0; j < list.length;) if (!transfer(p, list, j)) j++;
      if (list.length) notify("No room for remaining items");
    } else if (a === "take" && items[list[i]].slot) {
      if (!equip(view, i, list))
        return notify("Free space before switching packs");
    } else if (!transfer(p, list, i)) return notify("Inventory full");
  }
  if (previous !== p.index) weaponChanged();
  if (loot?.fx) loot.fx.visible = stocked(loot);
  if (loot?.global) {
    const [strange] = sortOut(account);
    if (strange) notify(shortName(strange) + " does not belong in this case • It is in the stash");
  }
  beep(724, 0.061, 0.04, "triangle", 355);
  renderBag();
}
bindInventory(
  modal,
  () => ({ p, loot, openCase, box: account.cases[openCase] }),
  inventoryAction,
  notify,
  (menu) => preview(p, account.skins, menu),
);
function cancelSupply() {
  supply = null;
  $("supply").hidden = true;
  $("lifePreview").style.width = "0%";
  $("hud").classList.remove("treating");
}
function consume(id, list = null, index = -1, container = null) {
  if (id === "frag") return notify("Take a grenade out with G, hold the left mouse button and let go to throw");
  const next = beginSupply(p, id, list, index, container);
  if (next.error) return notify(next.error);
  if (reload > 0) return notify("Finish reloading first");
  if (throwing()) return;
  if (fragOut()) gunBack();
  if (mode === "bag") play();
  supply = next;
  gear(p, supply, fragOut());
  shotQueued = 0;
  trigger = aim = false;
  const med = !!items[id].heal;
  $("supply").hidden = false;
  $("hud").classList.add("treating");
  $("supplyName").textContent = {
    med: "Using medkit",
    armor: "Inserting plate",
    bandage: "Bandaging wound",
    antibiotics: "Taking antibiotics",
    surgicalKit: "Treating wounds",
    energyDrink: "Drinking",
    repair: "Repairing helmet",
  }[id];
  $("supplyIcon").innerHTML = icon(items[id].icon);
  $("supplyFill").style.transform = "scaleX(0)";
  $("supplyTime").textContent = next.duration.toFixed(1) + " s";
  $("supply").classList.toggle("healing", med);
  soundEffect("latch", 0.23, 0, med ? 1.4 : 0.75);
}
function finish(result) {
  const win = result === "won";
  const worth = saleValue(carried(p));
  gear(p, supply, fragOut());
  if (p.card)
    notify(
      win
        ? "Kit card • The gear went back, your loot is in the stash"
        : "Kit card • Your own kit is safe in the base",
    );
  if (win) {
    const reward = extractionXP(p);
    p.xp += reward;
    credit(stats.earned, "extract", xpRewards.extract);
    credit(stats.earned, "loot", reward - xpRewards.extract);
    const brought = [...stats.brought];
    const found = carried(p).filter((id) => {
      const i = brought.indexOf(id);
      if (i >= 0) brought.splice(i, 1);
      return i < 0;
    });
    missionEvent({ on: "extract", value: worth, found });
  }
  const before = account.xp ?? 0,
    gained = p.xp,
    secured = [...p.vault];
  countRaid(account, win, { ...stats, seconds: raidStart - p.time, worth });
  stats.skins.push(...deedsWon(account));
  settle(account, p, win);
  const bank = account.credits,
    saved = save();
  const report = {
    stats,
    kills: p.kills,
    seconds: raidStart - p.time,
    icon,
    before,
    gained,
    experience:
      xpReport(stats.earned, before, gained) +
      missionReport(account, stats.missions),
  };
  if (!win)
    return fallen(result, {
      ...report,
      lost: worth - saleValue(secured),
      secured: secured.map((id) => items[id].name).join(", "),
      timeout: result === "timeout",
    });
  state("end");
  beep(487, 0.73, 0.079, "triangle", 960);
  modal.innerHTML =
    extractionReport({
      ...report,
      loot: worth,
      balance: bank,
      saved,
    }) +
    "<footer>" +
    btn("sortLoot", "Sort loot", true) +
    btn("retry", "New raid") +
    btn("home", "Menu") +
    "</footer>";
  countReport({ onDone: tally }, before, gained, 1300, stats.skins);
}
function showSkinsWon(skins, after) {
  if (!skins.length) return;
  const line = document.createElement("p");
  line.className = "skinsWon";
  line.textContent = "Unlocked: " + skins.map(skinWonText).join(", ");
  modal.querySelector(after).after(line);
}
// Runs the counters and the experience bar. Leaving the screen stops both.
function countReport(options, before, gained, delay, skins = []) {
  showSkinsWon(skins, ".xpReport");
  const stopNumbers = countUp(modal, options);
  const stopXP = playXP(modal, before, gained, {
    host: $("veil"),
    delay,
    sound: levelSounds,
    paint: paintItems,
    opened: openedBetween(
      account,
      progress(before).level,
      progress(before + gained).level,
    ),
  });
  stopCount = () => {
    stopNumbers();
    stopXP();
  };
}
const chord = (notes, gap, length, volume) =>
  notes.forEach((hz, i) =>
    setTimeout(() => beep(hz, length, volume, "triangle", hz), i * gap),
  );
const levelSounds = {
  tick: (share) => beep(420 + 520 * share, 0.04, 0.018, "triangle", 520 + 620 * share),
  pass: () => beep(740, 0.28, 0.05, "triangle", 1480),
  hit: () => beep(120, 0.4, 0.2, "sine", 38),
  // The drone in the base: the rotors spin up, then the sound leaves with it.
  rotors() {
    beep(48, 0.9, 0.03, "sawtooth", 150);
    setTimeout(() => beep(150, 1.3, 0.04, "sawtooth", 205), 600);
    setTimeout(() => beep(205, 1.6, 0.035, "sawtooth", 120), 1600);
  },
  // A repetition in the gym: the plates clank, and the tone climbs through the set.
  rep(share) {
    beep(190, 0.09, 0.05, "square", 90);
    beep(1900, 0.05, 0.018, "square", 1300);
    beep(523 * 2 ** share, 0.26, 0.055, "triangle", 784 * 2 ** share);
  },
  slam() {
    beep(82, 0.55, 0.22, "sine", 32);
    beep(660, 0.45, 0.05, "triangle", 990);
  },
  card() {
    beep(1500, 0.035, 0.03, "square", 700);
    beep(880, 0.16, 0.035, "triangle", 1320);
  },
  prize: () => chord([523, 659, 784, 1047], 75, 0.55, 0.055),
  // An item from a crate: a click, a short chime for violet, the full one for gold.
  find(grade) {
    if (grade === "gold") return levelSounds.prize();
    levelSounds.card();
    if (grade === "violet") chord([784, 1175], 70, 0.4, 0.045);
  },
  fanfare: () => chord([392, 523, 659, 784, 1047], 130, 0.8, 0.055),
};
// Each finished counter ticks once, rising in pitch down the report.
function tally(i) {
  beep(620 + i * 55, 0.05, 0.035, "triangle", 1100 + i * 60);
}
// The raid freezes, the body falls, and the camera drifts up and around it.
function fallen(result, report) {
  state("dead");
  deathTime = 0;
  deathYaw = yaw + gaze.yaw;
  actor.body.visible = true;
  if (result === "lost")
    falls.drop(
      actor,
      lastHit ?? new V(Math.sin(yaw), 0, -Math.cos(yaw)),
      true,
      fatalZone ?? "none",
    );
  beep(180, 0.73, 0.079, "triangle", 54);
  soundEffect("hurt", 0.4, 0, 0.6);
  deathReady = () => {
    $("veil").hidden = false;
    modal.innerHTML =
      deathReport({ ...report, icon }) +
      "<footer>" +
      btn("home", "Return to menu", true) +
      btn("retry", "New raid") +
      "</footer>";
    modal.querySelector(".primary")?.focus({ preventScroll: true });
    countReport({ delay: 520 }, report.before, report.gained, 1300, stats.skins);
  };
}
const deathFocus = new V(),
  deathOffset = new V(),
  deathEye = new V();
// Orbit the fallen operator. The lift leaves room for the report panel.
function deathCamera(dt, lift) {
  deathTime += dt;
  actor.rig.pelvis.getWorldPosition(deathFocus);
  deathFocus.y = Math.max(0.35, deathFocus.y);
  const t = T.MathUtils.smootherstep(deathTime, 0, 2.6);
  const angle = deathYaw + 0.75 * t + deathTime * 0.05;
  deathOffset
    .set(-Math.sin(angle), 0.5 + 0.45 * t, Math.cos(angle))
    .normalize();
  const reach = 3.4 + 1.6 * t;
  const room = wallDistance(deathFocus, deathOffset, reach, 0.2);
  deathEye
    .copy(deathFocus)
    .addScaledVector(deathOffset, Math.max(0.6, room - 0.1));
  camera.position.lerp(deathEye, 1 - Math.exp(-4 * dt));
  camera.lookAt(deathFocus);
  camera.fov += (50 - camera.fov) * (1 - Math.exp(-3 * dt));
  // Lift the body into the upper half, clear of the report panel.
  const h = innerHeight;
  if (lift) camera.setViewOffset(innerWidth, h, 0, h * lift * t, innerWidth, h);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  world.sky.position.copy(camera.position);
}
// Tracers, sparks and blood finish their flight on the death screen too.
function moveEffects(dt) {
  for (const s of streaks)
    if (s.life > 0) {
      s.life -= dt;
      s.mesh.visible = s.life > 0;
      s.mesh.material.opacity = Math.max(0, (0.8 * s.life) / s.span);
    }
  for (const s of sparks)
    if (s.life > 0) {
      s.life -= dt;
      s.v.y -= dt * 8;
      s.m.position.addScaledVector(s.v, dt);
      s.m.visible = s.life > 0;
      const size = (s.kind === "shard" ? 0.061 : 0.027) * (s.life * 3 + 0.19);
      s.m.scale.set(
        size,
        s.kind === "wood" || s.kind === "spark" ? size * 2.7 : size,
        size,
      );
      s.m.rotation.z += dt * 8;
    }
  blood.step(dt);
}
function deathStep(dt) {
  falls.step(dt);
  moveEffects(dt);
  deathCamera(dt, 0.3);
  if (deathReady && deathTime > 1.5) {
    const show = deathReady;
    deathReady = null;
    show();
  }
}
function missionMap() {
  state("map");
  kitCard = null;
  showDifficulty();
}
// The missions beside the map, marked for the chosen difficulty.
function showMapMissions() {
  $("mapMissions").lastElementChild.innerHTML = missionList(account, [], chosenTier().id);
  paintItems($("mapMissions"));
}
function leaveBag(escape = false) {
  cancelInvTask();
  if (!loot?.global) return play(escape);
  loot = null;
  displayKit();
  state("menu");
}
const rangeGuns = [0, 3, 1, 2, 4];
function practiceGun(i) {
  p.index = i;
  p[gunSlot(i)] = i;
  weaponChanged();
}
function showRangeGun(i) {
  $("weaponKeys").innerHTML = [...rangeGuns, FISTS]
    .map(
      (g, n) =>
        '<span class="' +
        (g === i ? "current" : "") +
        '"><kbd>' +
        (n + 1) +
        "</kbd> " +
        (arms[g]?.name ?? "Fists") +
        "</span>",
    )
    .join("");
}
let rangeClock = 0;
function resetDummy(b) {
  b.resetShot();
  b.worn = { ...testKits[dummyTier(b.i)] };
  b.kit.worn = b.worn;
  b.dress(b.kit);
  b.root.position.set(dummyX(b.i), 0, dummyZ(b.i));
  b.root.rotation.set(0, pi, 0);
  b.root.visible = b.shadow.visible = true;
  b.loose.visible = false;
  Object.assign(b, {
    hp: 100,
    firstHit: null,
    hitCount: 0,
    stagger: 0,
    flinch: 0,
    duck: 0,
    alert: false,
  });
}
function resetPractice() {
  clearCombat();
  clearFrags();
  lastMarker = null;
  rangeClock = 0;
  bots.forEach(resetDummy);
  if (p.index === FISTS) p.index = 0;
  rangeRoom.reset();
  actor.resetShot();
  gait = newGait();
  running = 0;
  p.ammo = arms.map((g) => g.capacity);
  shots.length = 0;
  jump = jumpState();
  stance = newStance();
  fx = impulseState();
  velocity.set(0, 0, 0);
  yaw = pitch = vy = turnX = turnY = ads = hit = 0;
  gaze = lookState();
  resetSight();
  pos.set(0, 0, 20);
  practiceGun(p.index);
  cameraStep();
}
function setPractice(on) {
  cover.stop();
  practice = rangeRoom.root.visible = on;
  document.body.classList.toggle("practice", on);
  for (const n of scenery) n.visible = !on;
  for (const b of guards) b.root.visible = b.shadow.visible = !on;
  bots = on ? guards.slice(0, dummyCount) : guards;
  world = on
    ? { ...raid, walls: rangeRoom.walls, containers: [rangeRoom.chest] }
    : raid;
  relight(on ? "day" : "dusk");
}
function setMatch(next) {
  cover.stop();
  const on = !!next;
  if (on !== !!match) {
    falls.clear();
    match = next;
    falls = on ? arenaFalls : raidFalls;
    arena.root.visible = on;
    document.body.classList.toggle("match", on);
    for (const n of scenery) n.visible = !on;
    for (const b of guards) {
      if (on) scene.remove(...b.nodes, b.cache);
      else scene.add(...b.nodes, b.cache);
    }
    for (const b of squad) {
      if (on) scene.add(...b.nodes);
      else scene.remove(...b.nodes);
    }
    bots = on ? squad : guards;
    world = on ? { ...raid, walls: arena.walls, containers: [] } : raid;
    // The arena is small: spend the whole shadow map on it.
    relight(on ? "day" : "dusk");
    if (on) {
      const { camera } = raid.sun.shadow;
      Object.assign(camera, { left: -56, right: 56, top: 56, bottom: -56 });
      camera.updateProjectionMatrix();
    }
  }
  match = next;
  document.body.classList.remove("downed");
  clearMatch();
}
const alive = () => [
  ...squad
    .filter((b) => b.hp > 0)
    .map(({ team, root: { position } }) => ({
      team,
      x: position.x,
      y: position.y,
      z: position.z,
    })),
  ...(match.downed ? [] : [{ team: home, x: pos.x, y: pos.y, z: pos.z }]),
];
function spawnFighter(b, fighters = alive()) {
  falls.recall(b);
  const spot = pickSpawn(b.team, fighters, clearSight);
  b.resetShot();
  b.root.rotation.order = "YXZ";
  b.root.position.set(spot.x, 0, spot.z);
  b.root.rotation.set(0, -spawnYaw(spot), 0);
  resetMind(b);
  b.lane = pickLane(
    squad.filter((x) => x !== b && x.hp > 0 && x.team === b.team),
  );
  const slot = roster.slice(0, b.i).filter((entry) => entry.team === b.team).length;
  if (slot < 2) {
    b.lane = slot ? "east" : "west";
    b.crossing = highRoute(teamAI.nav, spot, b.lane, Math.random() < 0.5);
  }
  b.worn = wornArmor(armor);
  b.kit = {
    worn: b.worn,
    mods: {
      [b.weaponIndex]: classMods(b.kind),
    },
    index: b.weaponIndex,
  };
  b.dress(b.kit);
  b.pack.visible = b.loose.visible = false;
  b.root.visible = b.shadow.visible = true;
  if (b.mark) b.mark.visible = true;
  Object.assign(b, {
    x: spot.x,
    z: spot.z,
    hp: 100,
    flinch: 0,
    sideKick: 0,
    stagger: 0,
    duckTime: 0,
    duck: 0,
    engaged: 0,
    round: 0,
    revealed: 0,
    wait: 0.4,
    gait: newGait(b.i),
    carried: ["bandage"],
  });
}
const chosenClass = (i) => choicesOf(loadouts)[i] ?? classes[0];
function spawnPlayer(fighters = alive()) {
  const kills = p?.kills ?? 0;
  falls.recall(actor);
  cancelSupply();
  match.downed = false;
  match.attacker = null;
  document.body.classList.remove("downed");
  showRespawn(match, loadouts);
  const spot = pickSpawn(home, fighters, clearSight);
  p = classKit(chosenClass(match.classIndex), armor);
  p.kills = kills;
  p.time = match.time;
  jump = jumpState();
  stance = newStance();
  fx = impulseState();
  gait = newGait();
  velocity.set(0, 0, 0);
  running = vy = ads = hit = red = turnX = turnY = aimDepth = 0;
  resetSight();
  pos.set(spot.x, 0, spot.z);
  yaw = lastYaw = spawnYaw(spot);
  gaze = lookState();
  pitch = lastPitch = -0.06;
  actor.resetShot();
  weaponChanged();
  cameraStep();
}
// Fill the bases one by one, so nobody shares a spawn point.
function fillBases() {
  shots.length = 0;
  falls.clear();
  for (const b of squad) b.hp = 0;
  spawnPlayer([]);
  for (const b of squad) spawnFighter(b);
}
const livingCount = () => {
  const n = { [home]: 0, [away]: 0 };
  for (const f of alive()) n[f.team]++;
  return n;
};
// After a short look at the body, an eliminated player follows a teammate.
const watchDelay = 2.6;
let watchIndex = 0,
  watchYaw = null;
function watching() {
  if (!match?.rounds || !match.downed || deathTime < watchDelay) return null;
  const mates = squad.filter((b) => b.team === home && b.hp > 0);
  return (
    mates.find((b) => b.i === watchIndex) ??
    mates.find((b) => b.i > watchIndex) ??
    mates[0] ??
    null
  );
}
function watchNext() {
  const now = watching();
  if (!now) return;
  watchIndex = now.i + 1;
  watchYaw = null;
}
function matchCamera(dt) {
  const b = watching();
  if (!b) return deathCamera(dt, 0);
  deathTime += dt;
  const cut = watchYaw === null || watchIndex !== b.i;
  watchIndex = b.i;
  const turn = b.root.rotation.y;
  watchYaw = cut
    ? turn
    : watchYaw + angle(turn - watchYaw) * (1 - Math.exp(-6 * dt));
  deathFocus.copy(b.root.position);
  deathFocus.y += 1.6 - b.duck * 0.4;
  deathOffset.set(Math.sin(watchYaw), 0.24, Math.cos(watchYaw)).normalize();
  const room = wallDistance(deathFocus, deathOffset, 3.4, 0.2);
  deathEye
    .copy(deathFocus)
    .addScaledVector(deathOffset, Math.max(0.5, room - 0.1));
  if (cut) camera.position.copy(deathEye);
  else camera.position.lerp(deathEye, 1 - Math.exp(-14 * dt));
  camera.lookAt(deathFocus);
  camera.fov = hipFov(prefs.fov);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  world.sky.position.copy(camera.position);
}
function startMatch(index, kind) {
  prepareMatch(index, kind);
  play();
}
function prepareMatch(index, kind = matchKind) {
  classIndex = index;
  if (!match) reset();
  clearCombat();
  hitstop = comboWait = 0;
  setMatch(createMatch(index, kind));
  p.kills = 0;
  const drawn = drawClasses();
  squad.forEach((b, i) => {
    b.line = match.lines[i];
    b.kind = drawn[i];
    b.weaponIndex = b.kind.gun;
  });
  fillBases();
}
function matchStep(dt) {
  if (!match.rounds) tickMatch(match, dt);
  if (!match.downed) {
    tick(p, dt, Infinity);
    if (p.hp <= 0) {
      const { by, type, zone } = match.attacker ?? {};
      cancelSupply();
      reload = deathTime = 0;
      deathYaw = yaw + gaze.yaw;
      match.downed = true;
      match.wait = respawnTime;
      watchYaw = null;
      document.body.classList.add("downed");
      actor.body.visible = true;
      falls.drop(
        actor,
        lastHit ?? new V(Math.sin(yaw), 0, -Math.cos(yaw)),
        true,
        fatalZone ?? "none",
      );
      soundEffect("hurt", 0.4, 0, 0.6);
      scoreKill(match, by?.line, match.player);
      reportKill(by?.line, match.player, type, zone);
      showRespawn(match, loadouts, by?.name);
    }
  } else if (!match.rounds && (match.wait -= dt) <= 0) spawnPlayer();
  p.time = match.time;
  if (match.rounds) {
    const before = match.phase;
    if (tickRound(match, dt, livingCount())) fillBases();
    if (match.phase !== before) {
      const won = match.roundWinner === home;
      if (match.phase === "live") beep(880, 0.2, 0.06, "triangle", 1200);
      if (match.phase === "over")
        beep(won ? 487 : 220, 0.4, 0.06, "triangle", won ? 800 : 120);
    }
  } else
    for (const b of squad)
      if (b.hp <= 0 && (b.respawn -= dt) <= 0) spawnFighter(b);
  if (!match.winner) return;
  showMatch(match, livingCount());
  state("end");
  beep(
    match.winner === home ? 487 : 180,
    0.73,
    0.079,
    "triangle",
    match.winner === home ? 960 : 54,
  );
  const before = account.xp ?? 0,
    result = settleMatch(account, match.guns, match.winner === home, Date.now(), match.heads);
  countMatch(account, match.winner === home, match.guns.length);
  save();
  modal.innerHTML = matchReport(
    match,
    result.earned && xpReport(result.earned, before, result.gained),
    cardStatus(account.cards),
  );
  if (result.earned)
    countReport({}, before, result.gained, 700, result.skins);
  else showSkinsWon(result.skins, ".noCard");
}
function chooseClass() {
  editing = null;
  state("classes");
  modal.innerHTML = classPicker(
    match?.classIndex ?? classIndex,
    !!match && !match.winner,
    armor,
    match && !match.winner ? match.kind : matchKind,
    refill(account.cards),
    loadouts,
  );
}
function saveLoadout(i, loadout) {
  loadouts[i] = loadout;
  try {
    localStorage.setItem(loadoutKey, JSON.stringify(loadouts));
  } catch {}
}
function openLoadout(i) {
  if (!loadouts[i]) saveLoadout(i, newLoadout());
  editing = i;
  modal.innerHTML = loadoutEditor(i, loadouts[i]);
}
// Redraw after a change, but keep the scroll position and the focus.
function setLoadout({ gun, slot, id, side }) {
  const change = slot ? { slot, id, side } : { gun: +gun };
  saveLoadout(editing, editLoadout(loadouts[editing], change));
  const at = [...modal.querySelectorAll("button")].indexOf(
      document.activeElement,
    ),
    top = modal.scrollTop;
  openLoadout(editing);
  // Another gun has other rows, but its own button stays in place.
  modal.querySelectorAll("button")[at]?.focus();
  modal.scrollTop = top;
}
function pickKind(id) {
  matchKind = kindChoice(id);
  try {
    localStorage.setItem(kindKey, matchKind);
  } catch {}
  chooseClass();
}
function pickArmor(slot, id) {
  armor = armorChoice({ ...armor, [slot]: id || null });
  try {
    localStorage.setItem(armorKey, JSON.stringify(armor));
  } catch {}
  chooseClass();
}
function pickClass(i) {
  if (!choicesOf(loadouts)[i]) return;
  if (boot.open) return;
  if (!match) return enterMode("Team deathmatch", () => prepareMatch(i));
  if (match.winner) return startMatch(i);
  classIndex = match.classIndex = i;
  play();
}
function leaveMatch() {
  setMatch(null);
  reset();
  state("menu");
}
$("tdm").onclick = chooseClass;
// The first frame of a place uploads its models and textures to the graphics
// card. Draw it behind the loading screen.
function drawFirstFrame() {
  cameraStep();
  world.updateDetail(camera, 1);
  renderer.shadowMap.needsUpdate = true;
  castFar(true);
  castFar();
  sunlight.update(pos, performance.now(), shadowMovers());
  renderWorld(effectScale());
  sunlight.restore();
}
// Team deathmatch and the range stop for a moment on their first visit only.
const entered = new Set();
async function enterMode(title, prepare) {
  if (!entered.has(title)) {
    briefing("Extraction shooter", title);
    boot.querySelector(".track i").style.transform = "scaleX(0)";
    boot.showModal();
    try {
      await loading(20, "Preparing equipment…");
      prepare();
      await loading(70, "Preparing first frame…");
      drawFirstFrame();
      await loading(100, "Ready");
      entered.add(title);
    } catch (error) {
      console.error(error);
      if (match) setMatch(null);
      if (practice) setPractice(false);
      reset();
      state("menu");
      return notify("Loading failed. Please try again.");
    } finally {
      boot.close();
    }
  } else prepare();
  play();
}
$("training").onclick = () => {
  if (mode === "menu" && !boot.open) enterMode("Firing range", prepareRange);
};
function prepareRange() {
  reset();
  setPractice(true);
  p = fresh();
  p.reserve.fill(Infinity);
  for (const i of rangeGuns) {
    if (compatible(i, "phantom")) p.mods[i].muzzle = "phantom";
  }
  p.index = 0;
  resetPractice();
}
$("start").onclick = missionMap;
for (const button of document.querySelectorAll("#topbar [data-tab]"))
  button.onclick = () => openTab(button.dataset.tab);
$("daily").onclick = (e) => e.target.closest("button") && openTab("missions");
$("points").onclick = () => {
  if (mode === "bag") leaveBag();
  openSkills();
};
$("leaveMap").onclick = () => state("menu");
// The kit for the next raid: a card or null for the own one.
let kitCard = null;
const nameOfCard = (id) => issues.find((x) => x.id === id).name + " kit card";
// The cards of the main menu lead to the map with the card in hand.
let menuKits = "";
function showMenuKits() {
  $("startNote").textContent = "Extraction · 12 min · " + botCount(chosenTier()).all + " bots";
  const html = menuCards(account);
  if (html !== menuKits) $("menuKits").lastElementChild.innerHTML = menuKits = html;
}
$("menuKits").onclick = (e) => {
  const id = e.target.closest("[data-lend]")?.dataset.lend;
  if (!id) return;
  missionMap();
  wantedCard = id;
  if (cardsLeft(account, id)) kitCard = id;
  showDifficulty();
};
// The briefing between the map and the raid: the stash with the own kit, or the
// kit cards. The open tab is what the player goes with.
let wantedCard = null;
function openPrep() {
  prep = { tab: "own", asked: null, pick: null };
  if (wantedCard) pickTab("cards", wantedCard);
  wantedCard = null;
  bag({ global: true, loot: account.stash });
}
function leavePrep() {
  cancelInvTask();
  loot = null;
  wantedCard = prep.tab === "cards" ? (kitCard ?? prep.asked) : null;
  displayKit();
  state("map");
  showDifficulty();
}
function pickTab(tab, id = null) {
  prep.tab = tab;
  prep.pick = null;
  const ready = (x) => cardsLeft(account, x);
  prep.asked = id && !ready(id) ? id : null;
  kitCard = tab === "cards" ? (id && ready(id) ? id : (issues.find((x) => ready(x.id))?.id ?? null)) : null;
}
function showPrep() {
  const tier = chosenTier(),
    own = prep.tab === "own",
    ready = issues.filter(({ id }) => cardsLeft(account, id)).length,
    kit = kitCard ? operator(account, kitCard) : p;
  modal.classList.toggle("cardsOn", !own);
  for (const b of $("prepTabs").children) b.setAttribute("aria-pressed", b.dataset.kit === prep.tab);
  $("prepCards").textContent = ready ? ready + " ready" : "None ready";
  $("prepRaid").textContent = "Outpost · " + tier.name + " · " + botCount(tier).all + " bots";
  const boost = boostOf(account),
    { raids } = account.base.gym;
  $("prepBoost").hidden = !boost;
  if (boost) {
    $("prepBoost").innerHTML = icon("gym") + raids;
    $("prepBoost").title = "Gym boost · " + boostText(boost) + " · " + raids + (raids === 1 ? " raid" : " raids");
    $("prepBoost").ariaLabel = $("prepBoost").title;
  }
  $("prepFunds").textContent = credits(account.credits);
  $("prepChecks").innerHTML = checkBar(kit, icon, prep.pick, !!kitCard);
  const label = kitCard ? "" : fillLabel(fillPlan(account, p));
  $("prepFill").hidden = !label;
  $("prepFill").innerHTML = label;
  $("deployNote").textContent = kitCard ? nameOfCard(kitCard) : "My gear";
  const pick = $("prepPick");
  pick.hidden = !prep.pick;
  if (!prep.pick) return pick.replaceChildren();
  const scroll = pick.querySelector("div")?.scrollTop ?? 0;
  pick.innerHTML = choicePanel(account, p, prep.pick);
  paintItems(pick);
  if (pick.querySelector("div")) pick.querySelector("div").scrollTop = scroll;
  const at = $("prepChecks").querySelector(`[data-check="${prep.pick}"]`).getBoundingClientRect();
  pick.style.left = Math.max(12, Math.min(at.left, innerWidth - pick.offsetWidth - 12)) + "px";
}
function closePick() {
  const last = prep.pick;
  prep.pick = null;
  showPrep();
  $("prepChecks").querySelector(`[data-check="${last}"]`)?.focus();
}
$("toPrep").onclick = openPrep;
$("leavePrep").onclick = leavePrep;
$("prepTabs").onclick = (e) => {
  const tab = e.target.closest("button")?.dataset.kit;
  if (!prep || !tab || tab === prep.tab) return;
  cancelInvTask();
  pickTab(tab);
  renderBag();
};
$("prepChecks").onclick = (e) => {
  const id = e.target.closest("button")?.dataset.check;
  if (!id) return;
  prep.pick = prep.pick === id ? null : id;
  showPrep();
};
$("prepPick").onclick = (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  if ("shut" in button.dataset) return closePick();
  if (invTask) return notify("Finish the current action first");
  const { take, from } = button.dataset;
  if (!fetchItem(account, p, { item: take, from })) return notify("No room on you or in the stash for this");
  // One gap at a time: the panel closes once this one is filled.
  const id = prep.pick;
  if ($("prepChecks").querySelector(`[data-check="${id}"]`).className !== "ok" && checksOf(p).find((c) => c.id === id).state === "ok")
    prep.pick = null;
  supplied();
};
$("prepFill").onclick = () => {
  if (invTask) return notify("Finish the current action first");
  const { taken, bought, cost } = fill(account, p);
  prep.pick = null;
  supplied();
  notify([taken && taken + " from the stash", bought && bought + " bought for " + credits(cost)].filter(Boolean).join(" • "));
};
function supplied() {
  beep(724, 0.061, 0.04, "triangle", 355);
  weaponChanged();
  renderBag();
  displayKit();
}
document.addEventListener("pointerdown", (e) => {
  if (prep?.pick && !e.target.closest("#prepPick, #prepChecks")) {
    prep.pick = null;
    showPrep();
  }
});
// What the chosen difficulty means, beside the map.
function showDifficulty() {
  const level = progress(account.xp).level,
    chosen = chosenTier(),
    { patrol, rivals: raiders, all } = botCount(chosen);
  $("difficulty").innerHTML = difficultyPicker(chosen, level);
  $("difficultyNote").textContent = chosen.note;
  $("difficultyPerks").innerHTML = difficultyPerks(chosen, icon);
  const stuck = takenNow(account)
    .map((id) => missionAt(account, "story:" + id))
    .filter((m) => blockedGoals(m, chosen.id).length);
  $("difficultyMissions").hidden = !stuck.length;
  $("difficultyMissions").innerHTML = [...new Set(stuck.map(askedBy))]
    .map((asked) =>
      "<b>" + askText(asked) + "</b> for " + stuck.filter((m) => askedBy(m) === asked).map((m) => m.title).join(", "))
    .join("<br>");
  showMapMissions();
  $("raidIntro").textContent =
    patrol + " guards at five locations and " + raiders +
    (raiders > 1 ? " rival raiders" : " rival raider") +
    ". You enter at a random edge, and only one of two tunnels is open.";
  [["danger", chosen.danger], ["lootLevel", chosen.loot]].forEach(([id, text], i) => {
    $(id).querySelector("b").textContent = text;
    $(id).style.setProperty("--n", chosen.bars[i]);
  });
  $("raidBots").textContent = all + " bots";
  $("toPrepNote").textContent = kitCard ? nameOfCard(kitCard) : "Gear and supplies";
}
$("difficulty").onclick = (e) => {
  const id = e.target.closest("button")?.dataset.difficulty;
  if (!id) return;
  try {
    localStorage.setItem(difficultyKey, id);
  } catch {}
  tierForced = null;
  showDifficulty();
  $("difficulty").querySelector('[aria-pressed="true"]')?.focus();
};
$("outpost").onclick = () => showDifficulty();
$("deploy").onclick = async () => {
  if (boot.open || !prep) return;
  const card = kitCard;
  // A card may be used in another tab. Never risk the own kit instead of it.
  if (card && !cardsLeft(account, card)) {
    kitCard = null;
    notify("This card is not there any more");
    return renderBag();
  }
  cancelInvTask();
  loot = null;
  state("map");
  kitCard = null;
  const next = chosenTier();
  briefing("Extraction / " + next.name + " / " + botCount(next).all + " bots", "Outpost");
  boot.querySelector(".track i").style.transform = "scaleX(0)";
  boot.showModal();
  try {
    await loading(10, "Preparing patrols and supplies…");
    // From here on `p` wears the borrowed kit, so the own one is saved first.
    if (card) refreshCase();
    cover.stop();
    reset(card);
    await loading(40, "Preparing loadout…");
    warmBag();
    await loading(65, "Compiling shaders…");
    await renderWorld.warm(effectScale());
    await loading(90, "Rendering drop zone…");
    drawFirstFrame();
    cover.watch(raid.walls, guards);
    await loading(100, "Ready");
    // Only put the kit at risk once the raid is ready to start.
    if (!card) refreshCase();
    deploy(account, card);
    save();
    boot.close();
    await play();
    const zone = locations.find((l) => l.id === raid.golden);
    if (zone) message("Gold zone • " + zone.name, 5);
  } catch (error) {
    console.error(error);
    boot.close();
    // Never leave the lobby with a borrowed kit on the operator.
    if (card && !account.inRaid) {
      p = operator(account);
      displayKit();
    }
    notify("Raid preparation failed. Please try again.");
  }
};
$("options").onclick = () => {
  menuOrigin = "menu";
  settings();
};
function openRanks() {
  if (mode === "bag") leaveBag();
  state("ranks");
  showTimeline(modal, account, { go: showUnlock, paint: paintItems });
}
$("career").onclick = openRanks;
$("closeWindow").onclick = () => closeWindow();
syncPreferences();
$("sound").onclick = toggleSound;
modal.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset.act,
    i = +b.dataset.i;
  if (mode === "options" && a === "defaults") {
    Object.assign(prefs, preferences());
    applyPreference("defaults");
    return settings();
  }
  if (mode === "missions" || mode === "base") return page.act(b);
  if (mode === "skills") {
    if (!b.value || b.value === "skills") return page.act(b);
    openTab("operator");
    return wardrobe.openView(b.value);
  }
  if (mode === "lock" && a !== "play") return adjustKey(b.dataset.tooth ?? a);
  if (mode === "shop") {
    const { category, id } = b.dataset,
      qty = Number(b.dataset.qty) || 1;
    if (category) {
      shopCategory = category;
      return renderShop();
    }
    if (e.detail > 1) return;
    const { build, site } = b.dataset;
    if (site) {
      openTab("base");
      if (!account.base.modules.includes(site) && account.base.rooms > 1) page.offer(site);
      return;
    }
    if (b.dataset.case) {
      const kind = b.dataset.case;
      if (!buyCase(account, kind)) return;
      const saved = save();
      displayKit();
      levelSounds.prize();
      return renderShop(cases[kind].name + " bought. It lies in your stash. Click it there to open it." + (saved ? "" : " Session only — storage unavailable."));
    }
    if (build) {
      if (!buyModule(account, build)) return;
      const saved = save();
      displayKit();
      levelSounds.prize();
      return renderShop(
        modules[build].name +
          " bought. Place it in a room of your base." +
          (saved ? "" : " Session only — storage unavailable."),
      );
    }
    if (trade(account, id, qty)) {
      const saved = save();
      displayKit();
      renderShop(
        (qty > 1 ? qty + "× " : "") +
          items[id].name +
          " added to your stash." +
          (saved ? "" : " Session only — storage unavailable."),
      );
    }
    return;
  }
  if (prep && b.dataset.issue) {
    pickTab("cards", b.dataset.issue);
    renderBag();
    return modal.querySelector(`[data-issue="${b.dataset.issue}"]`).focus();
  }
  if (mode === "bag" && a === "sort") return inventoryAction(a, b.dataset.dest);
  if (mode === "bag" && a === "shelf") return inventoryAction(a, b.dataset.i);
  if (mode === "bag" && e.ctrlKey && b.dataset.item)
    return inventoryAction(loot?.global ? "quickMove" : "fast", { ...b.dataset });
  if (mode === "bag" && a === "unloadGun")
    return inventoryAction(a, { item: b.dataset.gun });
  if (a === "play") return loot?.global && mode === "bag" ? stepBack() : mode === "bag" ? leaveBag() : play();
  if (a === "leaveRange" && practice) {
    setPractice(false);
    reset();
    return state("menu");
  }
  if (a === "pickClass") return pickClass(i);
  if (a === "editLoadout") return openLoadout(i);
  if (a === "setLoadout") return setLoadout(b.dataset);
  if (a === "playLoadout") return pickClass(classes.length + editing);
  if (a === "pickKind") return pickKind(b.dataset.id);
  if (a === "pickArmor") return pickArmor(b.dataset.slot, b.dataset.id);
  if (a === "matchClass") return chooseClass();
  if (a === "matchAgain") return startMatch(match.classIndex);
  if (a === "leaveMatch") return leaveMatch();
  if (a === "closeClasses")
    return !match ? state("menu") : match.winner ? leaveMatch() : pause();
  if (a === "home" || a === "retry" || a === "sortLoot") {
    if (mode === "quit") {
      countRaid(account, false, { ...stats, seconds: raidStart - p.time });
      settle(account, p, false);
      save();
    }
    reset();
    if (a === "retry") missionMap();
    else state("menu");
    if (a === "sortLoot") openTab("stash");
    return;
  }
  if (a === "back") return back();
  if (a === "menu") return state("menu");
  if (a === "cancel") return pause();
  if (a === "quit") {
    state("quit");
    return ui(
      "Leave raid?",
      "<p>All carried gear and loot will be lost. Stored gear is safe.</p>",
      btn("cancel", "Back", true) + btn("home", "Leave raid"),
    );
  }
  if (a === "debug") {
    openTab("play");
    return menu.inspect();
  }
  if (a === "guide" && mode === "options") return guide();
  if (a === "guide" || a === "options") {
    menuOrigin = "pause";
    return a === "guide" ? guide() : settings();
  }
  inventoryAction(a, i, b.dataset.slot, b.dataset.owner);
};
window.onkeydown = (e) => {
  if (boot.open) return;
  const k = e.code;
  const quick = /^Digit[4-7]$/.test(k) && p?.quickSlots[+k.at(-1) - quickKey];
  if (
    mode === "menu" &&
    !menu.debug &&
    !wardrobe.view &&
    k === "Enter" &&
    document.activeElement === document.body
  )
    return missionMap();
  if (mode === "play" || mode === "bag") e.preventDefault();
  if (e.repeat) return;
  if (mode === "lock" || mode === "tactical") {
    if (k === "Escape" || (mode === "tactical" && k === "KeyM")) return play();
    if (mode === "lock") {
      const action = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        Enter: "turn",
      }[k];
      if (action) {
        e.preventDefault();
        return adjustKey(action);
      }
    }
    return;
  }
  if (k === "Escape") {
    closeWindow(true);
    return;
  }
  if (mode === "bag") {
    if (k === "Tab" || k === "KeyE") return loot?.global ? stepBack() : leaveBag();
    if (practice) return;
    if (k === "Digit1" || k === "Digit2") {
      changeGun(k === "Digit1" ? p.primary : (p.sidearm ?? FISTS));
      renderBag();
    }
    if (k === "Digit3") {
      changeGun(toggleHands(p, lastGun));
      renderBag();
    }
    if (quick) {
      inventoryAction(quick);
    }
    return;
  }
  if (mode === "classes" && editing === null && /^Digit[1-9]$/.test(k))
    return pickClass(+k.at(-1) - 1);
  if (mode !== "play") return;
  keys.add(k);
  if (match) {
    if (k === "Tab") return showBoard(match, true);
    if (match.downed) {
      const pick = /^Digit[1-9]$/.test(k) ? +k.at(-1) - 1 : -1;
      if (choicesOf(loadouts)[pick]) {
        classIndex = match.classIndex = pick;
        showRespawn(match, loadouts, match.attacker?.by?.name);
      }
      return;
    }
  }
  if (supply) {
    if (k === "KeyX" || quick === supply.id) return cancelSupply();
    if (
      [
        "Digit1",
        "Digit2",
        "Digit3",
        "Digit4",
        "Digit5",
        "Digit6",
        "Digit7",
        "KeyR",
      ].includes(k) &&
      quick !== "frag"
    )
      cancelSupply();
  }
  if (practice) {
    if (k === "Tab") return bag(null);
    if (k === "KeyE" && near) return bag(near);
    if (/^Digit[1-5]$/.test(k)) return fragOut()
      ? stowFrag(rangeGuns[+k.at(-1) - 1])
      : practiceGun(rangeGuns[+k.at(-1) - 1]);
    if (k === "Digit6") return changeGun(toggleHands(p, lastGun));
    if (k === "KeyX") return resetPractice();
    if (k === "KeyT" && p.index !== FISTS && !fragOut()) {
      // Cycle iron sights, red dot, green dot and, where it fits, the scope.
      const mod = p.mods[p.index];
      const sights = [undefined, "reflex", "greenDot", "scope", "zoomScope"].filter(
        (id) => !id || compatible(p.index, id),
      );
      const next = sights[(sights.indexOf(mod.optic) + 1) % sights.length];
      if (next) mod.optic = next;
      else delete mod.optic;
      wearKit();
      return message(
        (next ? items[next].name : p.index === 2 ? "Built-in scope" : "Iron sights") +
          " · " +
          weapon(p.index, p.mods, p.loaded).zoom +
          "×",
        0.8,
      );
    }
  }
  if (k === "Space" || k === "KeyQ") requestJump();
  if (k === "KeyC") stance.low = !stance.low;
  // Shift steadies the sniper scope, so keep the crouch while aiming it.
  const steadies = aim && arms[p.index]?.bolt;
  if (jump.grounded && !steadies && (k === "ShiftLeft" || k === "ShiftRight"))
    stance.low = false;
  if (k === "KeyV") stance.side *= -1;
  if (k === "Tab") bag(null);
  if (!practice && !match && k === "KeyM") return tacticalMap();
  if (k === "KeyE" && near) interact();
  if (k === "KeyR") recharge();
  if (k === "Digit3") changeGun(toggleHands(p, lastGun));
  if (k === "Digit1" || k === "Digit2")
    changeGun(k === "Digit1" ? p.primary : (p.sidearm ?? FISTS));
  if (k === "KeyG" || quick === "frag") return readyFrag();
  if (quick) consume(quick);
};
function requestJump() {
  if (!queueJump(jump)) return;
  if (supply) cancelSupply();
  stance.low = false;
}
window.onkeyup = (e) => {
  // A released Alt would move the focus to the browser's menu.
  if (mode === "play" && e.code === "AltLeft") e.preventDefault();
  keys.delete(e.code);
  if (match && e.code === "Tab") showBoard(match, false);
};
window.onblur = () => {
  if (mode === "play") pause();
};
window.onmousemove = (e) => {
  if (mode !== "play" || (!fallback && document.pointerLockElement !== canvas))
    return;
  if (fallback) {
    turnX = edgeTurn(e.clientX, innerWidth);
    turnY = edgeTurn(e.clientY, innerHeight);
  }
  const factor =
    (0.00235 * mouseSpeed()) / (1 + ads * (sightZoom() - 1));
  // Pointer recentering can deliver a full-window delta after locking.
  if (
    Math.abs(e.movementX) > innerWidth * 0.4 ||
    Math.abs(e.movementY) > innerHeight * 0.4
  )
    return;
  turnView(clamp(e.movementX, -120, 120) * factor);
  pitch = clamp(pitch - clamp(e.movementY, -105, 105) * factor * (prefs.invert ? -1 : 1), -1.05, 0.894);
};
window.addEventListener("wheel", (e) => {
  if (mode === "play") zoomBy(e.deltaY);
}, { passive: true });
canvas.onmousedown = (e) => {
  if (mode !== "play") return;
  if (e.button === 1) {
    e.preventDefault();
    keys.add("MouseMiddle");
    requestJump();
    return;
  }
  if (fallback) lockCursor();
  if (match?.downed) return e.button === 0 ? watchNext() : undefined;
  if (supply && (e.button === 0 || e.button === 2)) cancelSupply();
  // The buttons belong to the grenade until the gun is back.
  if (fragOut()) {
    if (e.button === 0) pressHand(grip);
    if (e.button === 2 && switchHand(grip)) soundEffect("latch", 0.12, 0, 2);
    return;
  }
  if (e.button === 0) {
    trigger = true;
    shotQueued =
      0.092 +
      (p.index === FISTS
        ? 0
        : (gait.carry * raiseTime) / (weapon(p.index, p.mods, p.loaded).raise ?? 1));
    attack();
  }
  if (e.button === 2 && p.index !== FISTS) aim = true;
};
window.onmouseup = (e) => {
  if (e.button === 1) keys.delete("MouseMiddle");
  if (e.button === 0) {
    trigger = false;
    releaseHand(grip);
  }
  if (e.button === 2) aim = false;
};
window.oncontextmenu = (e) => e.preventDefault();
let prevFrame = 0;
setInterval(() => {
  if (showFps) $("fps").textContent = frame - prevFrame + " FPS";
  prevFrame = frame;
}, 1000);
try {
  account = readProfile(localStorage);
  if (account.inRaid) {
    countRaid(account, false);
    spendBoost(account);
    account.inRaid = false;
    save();
    notify("Previous raid interrupted • Stored items are safe");
  }
} catch {
  saveEnabled = false;
  notify("Local storage unavailable • Session only");
}
wardrobe = wardrobePanel({
  account,
  dress(look) {
    actor.dye(look);
    menu.dye(look);
    menu.invalidate();
  },
  setSkins(skins) {
    skins.forEach((skin, i) => {
      actor.guns[i].setSkin(skin);
      menu.setSkin(i, skin);
    });
  },
  inspectGun: menu.inspectGun,
  closeUp: menu.closeUp,
  kit: () => ({ p, stash: allItems(account) }),
  changed: save,
  refit() {
    account.kit = kitOf(p);
    save();
    displayKit();
    beep(440, 0.06, 0.05);
  },
  skills: openSkills,
  paint: paintItems,
  picture: (holder, name, own) => drawLook(holder, "outfit", name, false, own),
  deny: () =>
    notify(
      stashFits(account, "reflex")
        ? "Buy this part in the shop or find it in a raid"
        : "Stash full • Sell something or make it bigger in the base",
    ),
});
useSlotArt(thumbnailArt.hud);
useSlotPaint(paintItems);
reset();
await loading(88, "Compiling shaders…");
cameraStep();
raid.updateDetail(camera, 1);
// Team deathmatch fighters only join the scene in a match. Compile their
// dyed gear now too.
for (const b of squad) scene.add(...b.nodes);
scene.children.forEach(restHidden);
const shadersReady = renderWorld.warm(effectScale());
// Generate the chart while the driver compiles the shaders.
drawRegion($("region"), world.trees);
await shadersReady;
for (const b of squad) scene.remove(...b.nodes);
const eraseMarks = drawMarksOnce();
await loading(90, "Preparing first frame…");
renderWorld(effectScale());
await loading(97, "Loading lobby…");
menu.draw(performance.now());
lobbyReady();
await loading(100, "Ready");
eraseMarks();
boot.close();
$("deploy").disabled = false;
requestAnimationFrame(animate);
if (__DEV__)
  window.debugGame = {
    // Source of the atlas in src/assets/looks. A gun gives a large picture.
    async lookPicture(kind, name, gun) {
      if (kind === "skin") {
        const root = document.createElement("div");
        root.innerHTML = `<span data-product="${gun ?? "spark"}" data-skin="${name}"${gun ? " data-large" : ""}><i></i></span>`;
        paintItems(root);
        return root.querySelector("img")?.src;
      }
      await loadPrints();
      const { look, view } = sampleLook(kind, name);
      menu.dye(look);
      wearBadges(look);
      const picture = menu.snapshot(view, 300, 190);
      wardrobe.rewear();
      return picture;
    },
    basePicture: (...args) => (bunker ??= baseScene(renderer)).picture(...args),
    get state() {
      return {
        p,
        stats,
        account,
        practice,
        match,
        mode,
        pos,
        near,
        yaw,
        gaze,
        pitch,
        frame,
        bots,
        insertion,
        way,
        safe,
        puzzle,
        cardLock,
        world,
        actor,
        jump,
        running,
        ads,
        breath,
        bolt,
        gait,
        velocity,
        stance,
        fx,
        camera,
        audio,
        fallback,
        shots,
        frags,
        grip,
        throwPath,
        arc,
        flashing: star.visible,
        reload,
        supply,
        blocked: obstructed(),
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    },
    step,
    startMatch,
    // Bring the supply drop of this raid forward, for tests.
    airdrop() {
      airdrop = { phase: "waiting", at: Infinity, spot: null, fall: 0 };
      return () => airdrop;
    },
    // Send the raider to the exit in the next raids, or never, for tests.
    camp(on) {
      let first = true;
      campForced = on;
      // Only the first draw decides whether he comes. The rest pick a nest.
      campDraw = () => {
        const roll = first ? (on ? 0 : 0.999) : Math.random();
        first = !on || !first;
        return roll;
      };
    },
    // Fix the difficulty of the next raids whatever the level, for tests.
    difficulty(id) {
      tierForced = difficulties.find((d) => d.id === id) ?? null;
    },
    // Fix the insertion of the next raids, for tests. `zone` is the id of the
    // gold zone or null for none, and undefined draws it as usual.
    enter(index, exit, zone) {
      zoneDraw = zone;
      entry = () => (index + 0.5) / spawnPoints.length;
      if (exit != null) exitDraw = () => (exit + 0.5) / 2;
    },
    cover,
    look(a, b) {
      yaw = a;
      pitch = b;
      cameraStep();
    },
  };
