// End-of-raid screens: the extraction report and the death recap.
// Numbers count up once the panel has entered; reduced motion shows them final.

export function raidStats() {
  return {
    dealt: 0,
    taken: 0,
    blocked: 0,
    shots: 0,
    hits: 0,
    heads: 0,
    killer: null,
    // Experience by source, see credit() in ranks.js.
    earned: {},
    // Weapon skins opened by kills in this raid.
    skins: [],
    // Keys of the missions that moved in this raid.
    missions: new Set(),
  };
}

const clock = (s) => {
  const t = Math.max(0, Math.round(s));
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
};
const accuracy = (s) => (s.shots ? Math.round((100 * s.hits) / s.shots) : 0);

// format: "int" | "pct" | "time" | "cr"
function show(value, format) {
  const v = Math.round(value);
  if (format === "pct") return v + "%";
  if (format === "time") return clock(v);
  if (format === "cr") return v.toLocaleString("en-US") + " cr";
  return v.toLocaleString("en-US");
}
const num = (value, format) =>
  '<b data-count="' +
  value +
  '" data-format="' +
  format +
  '">' +
  show(0, format) +
  "</b>";

function tile(icon, label, value, format, tone = "") {
  return (
    '<div class="dTile ' +
    tone +
    '"><i>' +
    icon +
    "</i>" +
    num(value, format) +
    "<span>" +
    label +
    "</span></div>"
  );
}
function line(label, value, format, tone = "") {
  return (
    '<div class="dLine ' +
    tone +
    '"><span>' +
    label +
    "</span>" +
    num(value, format) +
    "</div>"
  );
}

export function extractionReport({
  stats,
  kills,
  experience,
  loot,
  balance,
  seconds,
  icon,
  saved,
}) {
  return (
    '<div class="debrief win">' +
    '<header class="dHead"><span class="dEyebrow"><i>' +
    icon("exit") +
    "</i>Outpost 07 · Raid " +
    clock(seconds) +
    "</span>" +
    "<h2>Extracted</h2>" +
    "<p>Supplies retained. Loot moved to your stash.</p></header>" +
    '<div class="dTiles">' +
    tile(icon("skull"), "Eliminations", kills, "int") +
    tile(icon("bolt"), "Damage dealt", stats.dealt, "int") +
    tile(icon("ammo"), "Accuracy", accuracy(stats), "pct") +
    tile(icon("clock"), "Time in raid", seconds, "time") +
    "</div>" +
    '<div class="dLedger">' +
    line("Headshots", stats.heads, "int") +
    line("Damage taken", stats.taken, "int") +
    '<div class="dTotal"><span>Loot value</span>' +
    num(loot, "cr") +
    "</div>" +
    '<div class="dBank"><span>Balance</span>' +
    (saved ? num(balance, "cr") : "<b>Storage unavailable</b>") +
    "</div></div>" +
    experience +
    "</div>"
  );
}

export function deathReport({
  stats,
  kills,
  seconds,
  lost,
  timeout,
  icon,
  experience,
  kept,
  secured,
}) {
  const k = stats.killer;
  const cause = timeout
    ? "Extraction window closed. You never made it out."
    : k
      ? "Killed by <em>" + k.who + "</em> · " + k.gun + " · " + k.zone
      : "Bled out";
  return (
    '<div class="debrief dead">' +
    '<header class="dHead"><span class="dEyebrow"><i>' +
    icon("skull") +
    "</i>Outpost 07 · " +
    clock(seconds) +
    "</span>" +
    "<h2>" +
    (timeout ? "Missing in action" : "Killed in action") +
    "</h2>" +
    "<p>" +
    cause +
    "</p></header>" +
    '<div class="dStrip">' +
    tile(icon("bolt"), "Damage dealt", stats.dealt, "int") +
    tile(icon("shield"), "Damage taken", stats.taken, "int", "hurt") +
    tile(icon("skull"), "Eliminations", kills, "int") +
    tile(icon("ammo"), "Accuracy", accuracy(stats), "pct") +
    "</div>" +
    '<div class="dLedger">' +
    line("Blocked by armor", stats.blocked, "int") +
    line("Survived", seconds, "time") +
    '<div class="dTotal lost"><span>Gear lost</span>' +
    num(lost, "cr") +
    "</div>" +
    (secured ? '<div class="dLine"><span>Safe case</span><b>' + secured + "</b></div>" : "") +
    (kept
      ? '<div class="dLine"><span>Safe pocket</span><b>' + kept + "</b></div>"
      : "") +
    "</div>" +
    experience +
    "</div>"
  );
}

// Counts every [data-count] in order, each starting as its row finishes entering.
export function countUp(root, { delay = 380, stagger = 110, onDone } = {}) {
  const els = [...root.querySelectorAll("[data-count]")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  let cancelled = false;
  els.forEach((el, i) => {
    const to = Number(el.dataset.count) || 0;
    const format = el.dataset.format;
    if (still || !to) {
      el.textContent = show(to, format);
      return;
    }
    const duration = Math.min(1400, 520 + Math.log10(to + 1) * 220);
    const begin = performance.now() + delay + i * stagger;
    const frame = (now) => {
      if (cancelled || !el.isConnected) return;
      const t = Math.min(1, Math.max(0, (now - begin) / duration));
      el.textContent = show(to * ease(t), format);
      if (t < 1) requestAnimationFrame(frame);
      else {
        el.classList.add("done");
        onDone?.(i, el);
      }
    };
    requestAnimationFrame(frame);
  });
  return () => (cancelled = true);
}
