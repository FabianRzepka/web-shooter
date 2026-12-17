import { $, icon } from "./hud.js";
import { arms } from "./rules.js";

const arc = $("ammoArc"),
  digits = $("arcLabel"),
  banner = $("elimination");
let previous = "",
  experience = 0;
const rounds = $("rounds"),
  fill = $("loadFill");
function setCapacity(capacity) {
  const ticks = Array.from({ length: capacity }, (_, i) => {
    const tick = document.createElement("i");
    // Reserve half a step on each end so even a one-shot weapon is centred.
    const sweep = capacity === 1 ? 10 : Math.min(96, capacity * 6);
    tick.style.transform =
      "rotate(" +
      (45 + sweep * (0.5 - (i + 0.5) / capacity)) +
      "deg) translateX(40px)";
    return tick;
  });
  rounds.style.setProperty(
    "--stroke",
    capacity > 20 ? "1.4px" : capacity > 1 ? "2px" : "4px",
  );
  rounds.replaceChildren(...ticks);
}
export function showMagazine(p, reload) {
  const g = arms[p.index];
  arc.hidden = !g;
  if (!g) {
    previous = "";
    return;
  }
  const n = p.ammo[p.index];
  if (reload > 0)
    fill.style.strokeDashoffset = String(Math.min(1, reload / g.load));
  const key = [p.index, n, reload > 0].join();
  if (previous === key) return;
  previous = key;
  if (rounds.childElementCount !== g.capacity) setCapacity(g.capacity);
  arc.className = reload > 0 ? "loading" : n <= g.capacity * 0.2 ? "low" : "";
  for (let i = 0; i < g.capacity; i++)
    rounds.children[i].classList.toggle("lit", i < n);
  digits.textContent = reload > 0 ? "RELOAD" : n;
}
export function clearCombat() {
  experience = 0;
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
  el.style.color = slot === "helmet" ? "#ffd14a" : "#67ebff";
  el.innerHTML =
    "<i>" +
    icon(slot) +
    "</i>" +
    (own ? "YOUR " : "") +
    slot.toUpperCase() +
    " BROKEN";
  popup(el, 1200);
}
export function reportHit(head, kill, amount, at, camera, player) {
  const color = kill ? "#ff5049" : head ? "#ffd044" : "#fff";
  $("hit").style.setProperty("--impact", color);
  const pos = at.clone().project(camera);
  const label = document.createElement("b");
  label.style.left = 50 + pos.x * 50 + "%";
  label.style.top = 50 - pos.y * 50 + "%";
  label.style.color = color;
  label.style.fontSize = head ? "32px" : "24px";
  label.textContent = amount;
  $("hits").append(label);
  const x = Math.random() * 26 - 52;
  const anim = label.animate(
    [
      { transform: "translate(" + x + "px,-25px) scale(.5)", opacity: 0 },
      {
        transform: "translate(" + x + "px,-43px) scale(1.25)",
        offset: 0.16,
        opacity: 1,
      },
      { transform: "translate(" + x + "px,-57px)", offset: 0.6, opacity: 1 },
      { transform: "translate(" + x + "px,-82px)", opacity: 0 },
    ],
    { duration: 700, easing: "ease-out" },
  );
  anim.onfinish = () => label.remove();
  if (kill) {
    player.xp += 100;
    banner.innerHTML = icon("skull") + " ELIMINATED <b></b>";
    popup(banner, 1150);
  }
}
export function countXP(p, dt) {
  if (experience >= p.xp) return;
  experience = Math.min(p.xp, experience + dt * 225);
  banner.lastElementChild.textContent = "+" + Math.round(experience) + " XP";
}
