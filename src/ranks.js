// Account levels, ranks and level points. Everything here follows from the
// total experience in the profile, so saves need no extra fields.

export const maxLevel = 50;
export const rankEvery = 5;
export const pointEvery = 5;
const stepBase = 300,
  stepGrowth = 55;
// Experience needed to go from `level` to the next one.
export const levelStep = (level) => stepBase + stepGrowth * (level - 1);

export const ranks = [
  "Recruit",
  "Private",
  "Corporal",
  "Sergeant",
  "Staff Sergeant",
  "Master Sergeant",
  "Lieutenant",
  "Captain",
  "Major",
  "Colonel",
  "Commander",
];
export const rankOf = (level) => Math.floor(level / rankEvery);
export const rankLevel = (rank) => Math.max(1, rank * rankEvery);
export const pointsAt = (level) => Math.floor(level / pointEvery);

// Total experience at which a level begins.
export function levelStart(level) {
  const done = level - 1;
  return stepBase * done + (stepGrowth * done * (done - 1)) / 2;
}
export function progress(xp) {
  const total = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  while (level < maxLevel && total >= levelStart(level + 1)) level++;
  const full = level === maxLevel;
  const into = total - levelStart(level),
    step = full ? 0 : levelStep(level);
  return {
    total,
    level,
    into,
    step,
    full,
    share: full ? 1 : into / step,
    rank: rankOf(level),
    points: pointsAt(level),
  };
}

// Where the experience of a raid or a TDM match came from, for the end screens.
export const xpSources = {
  kills: "Eliminations",
  heads: "Headshot kills",
  search: "Searches",
  extract: "Extraction",
  loot: "Loot value",
  win: "Victory",
  match: "Match finished",
};
export function credit(earned, source, amount) {
  if (!amount) return;
  const entry = (earned[source] ??= { count: 0, xp: 0 });
  entry.count++;
  entry.xp += amount;
}

const metals = [
  ["#aab4b8", "#59646a"],
  ["#e09a5f", "#7a4322"],
  ["#e6eef0", "#7f929a"],
  ["#ffdb57", "#b27a10"],
];
export const rankMetal = (rank) => Math.min(3, Math.floor(rank / 3));
function star(x, y, r) {
  let path = "";
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      q = i % 2 ? r * 0.42 : r;
    path +=
      (i ? "L" : "M") +
      (x + q * Math.cos(a)).toFixed(2) +
      " " +
      (y + q * Math.sin(a)).toFixed(2);
  }
  return '<path d="' + path + 'Z"/>';
}
const chevron = (y) =>
  `<path d="M18 ${y + 7}L32 ${y}L46 ${y + 7}V${y + 12}L32 ${y + 5}L18 ${y + 12}Z"/>`;
function emblem(rank) {
  if (rank < 6) {
    const n = (rank % 3) + 1,
      top = (rank < 3 ? 33 : 32) - n * 4.5;
    return (
      Array.from({ length: n }, (_, i) => chevron(top + i * 9)).join("") +
      (rank < 3 ? "" : star(32, 17.5, 6))
    );
  }
  if (rank === 6) return star(32, 32, 13);
  if (rank === 7) return star(23.5, 32, 8.5) + star(40.5, 32, 8.5);
  if (rank === 8) return star(32, 22, 8) + star(23, 38, 8) + star(41, 38, 8);
  if (rank === 9) return star(32, 29, 14);
  return star(32, 34, 12) + '<path d="M20 21l2-9 5 5 5-7 5 7 5-5 2 9Z"/>';
}
const wings = [0, 1, 2]
  .map(
    (i) =>
      `<path d="M11 ${24 + i * 8}L${3 * i - 6} ${17 + i * 8}L${3 * i - 1} ${27 + i * 8}L11 ${31 + i * 8}Z"/>` +
      `<path d="M53 ${24 + i * 8}L${70 - 3 * i} ${17 + i * 8}L${65 - 3 * i} ${27 + i * 8}L53 ${31 + i * 8}Z"/>`,
  )
  .join("");
// Every icon gets its own gradient id. A shared one would stop painting as
// soon as the copy that defines it is hidden.
let serial = 0;
export function rankIcon(rank) {
  const metal = rankMetal(rank),
    [light, dark] = metals[metal],
    id = "rankMetal" + serial++;
  return (
    `<svg class="rankIcon" viewBox="-8 0 80 64" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="62"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>` +
    `<g fill="url(#${id})">${metal === 3 ? wings : ""}<path d="M32 2L54 9V36C54 48 44 57 32 62C20 57 10 48 10 36V9Z" fill="#11171a" stroke="url(#${id})" stroke-width="3.5"/>${emblem(rank)}</g></svg>`
  );
}
