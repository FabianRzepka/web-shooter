import { $, icon } from "./hud.js";
import { arms, gunCap, plateHP, weapon } from "./rules.js";

const arc = $("ammoArc"),
  digits = $("arcLabel"),
  banner = $("elimination");
let previous = "",
  experience = 0,
  killReward = 0;
const rounds = $("rounds"),
  fill = $("loadFill");
function setCapacity(capacity) {
  arc.style.setProperty(
    "--round-size",
    capacity <= 3 ? "5px" : capacity === 12 ? "2px" : "3px",
  );
  const ticks = Array.from({ length: capacity }, (_, i) => {
    const tick = document.createElement("i");
    // Reserve half a step on each end so even a one-shot weapon is centred.
    const sweep = capacity <= 3 ? capacity * 10 : Math.min(96, capacity * 6);
    tick.style.transform =
      "rotate(" +
      (45 + sweep * (0.5 - (i + 0.5) / capacity)) +
      "deg) translateX(40px)";
    return tick;
  });
  rounds.style.setProperty(
    "--stroke",
    capacity > 20 ? "1.25px" : capacity > 3 ? "2px" : "5px",
  );
  rounds.replaceChildren(...ticks);
}
export function showMagazine(p, reload, away = false) {
  const g = !away && arms[p.index];
  arc.hidden = !g;
  if (!g) {
    previous = "";
    return;
  }
  const n = p.ammo[p.index],
    size = gunCap(p, p.index);
  if (reload > 0)
    fill.style.strokeDashoffset = String(Math.min(1, reload / weapon(p.index, p.mods, p.loaded).load));
  const key = [p.index, n, size, reload > 0].join();
  if (previous === key) return;
  previous = key;
  if (rounds.childElementCount !== size) setCapacity(size);
  arc.className = reload > 0 ? "loading" : n <= size * 0.2 ? "low" : "";
  for (let i = 0; i < size; i++)
    rounds.children[i].classList.toggle("lit", i < n);
  digits.hidden = reload > 0;
  digits.textContent = reload > 0 ? "" : n;
}
export function clearCombat() {
  experience = killReward = 0;
  $("hits").replaceChildren();
  for (const node of [banner, $("cracked")]) {
    node.getAnimations().forEach((a) => a.cancel());
    node.style.opacity = 0;
  }
}
function popup(node, ms) {
  node.getAnimations().forEach((a) => a.cancel());
  node.animate(
    [
      { opacity: 0, transform: "translate(-50%,8px) scale(.8)" },
      { opacity: 1, transform: "translate(-50%,0) scale(1.05)", offset: 0.12 },
      { opacity: 1, transform: "translate(-50%,0) scale(1)", offset: 0.72 },
      { opacity: 0, transform: "translate(-50%,-10px)" },
    ],
    { duration: ms },
  );
}
export function crack(slot, own = false) {
  const el = $("cracked");
  el.style.color = own ? "#ff7765" : "#67ebff";
  el.dataset.slot = slot;
  el.setAttribute(
    "aria-label",
    (own ? "Your " : "Enemy ") +
      (slot === "helmet" ? "helmet" : "armor") +
      " broken",
  );
  el.innerHTML = "<i>" + icon(slot === "helmet" ? "helmet" : "plate") + "</i>";
  popup(el, 870);
}
export function reportHit(
  head,
  kill,
  { damage, helmet, vest },
  player,
  reward = 0,
) {
  // Keep the burst total still and restart only its fade on each hit.
  const hits = $("hits");
  const label = hits.firstElementChild ?? document.createElement("b");
  if (!label.parentNode) hits.append(label);
  label.textContent = damage ? String(damage) : "";
  // Test: a small skull marks a headshot without a second colour.
  if (head && damage) {
    const mark = document.createElement("i");
    mark.className = "headshot";
    mark.innerHTML = icon("skull");
    label.prepend(mark);
  }
  for (const [part, amount] of [["helmet", helmet], ["plate", vest / plateHP]]) {
    if (!amount) continue;
    const armor = document.createElement("span");
    armor.innerHTML = icon(part);
    armor.append(String(amount));
    label.append(armor);
  }
  label.getAnimations().forEach((a) => a.cancel());
  label.animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }],
    { duration: 600, fill: "forwards" },
  );
  if (kill) {
    if (player) player.xp += reward;
    experience = 0;
    killReward = player ? reward : 0;
    banner.innerHTML = icon("skull") + (head ? " HEADSHOT" : " ELIMINATED") + " <b></b>";
    popup(banner, 1150);
  }
}
export function countXP(dt) {
  if (experience >= killReward) return;
  experience = Math.min(killReward, experience + dt * 225);
  banner.lastElementChild.textContent = "+" + Math.round(experience) + " XP";
}
