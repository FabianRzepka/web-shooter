import { $, icon } from "./hud.js";
import { arms, plateHP } from "./rules.js";

const arc = $("ammoArc"),
  digits = $("arcLabel"),
  banner = $("elimination");
let previous = "",
  experience = 0;
const rounds = $("rounds"),
  fill = $("loadFill");
function setCapacity(capacity) {
  arc.style.setProperty(
    "--round-size",
    capacity === 1 ? "5px" : capacity === 12 ? "2px" : "3px",
  );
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
    capacity > 20 ? "1.25px" : capacity > 1 ? "2px" : "5px",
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
  digits.hidden = reload > 0;
  digits.textContent = reload > 0 ? "" : n;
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
  el.style.color = own ? "#ff7765" : slot === "helmet" ? "#ffd14a" : "#67ebff";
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
  { damage, armorDamage },
  at,
  camera,
  player,
) {
  const color = kill ? "#ff5049" : head ? "#ffd044" : "#fff";
  $("hit").style.setProperty("--impact", color);
  const pos = at.clone().project(camera);
  const label = document.createElement("b");
  label.style.left = 50 + pos.x * 50 + "%";
  label.style.top = 50 - pos.y * 50 + "%";
  label.style.color = color;
  label.style.fontSize = head ? "32px" : "24px";
  if (damage) label.textContent = damage;
  if (armorDamage) {
    const armor = document.createElement("span");
    armor.innerHTML = icon(head ? "shield" : "plate");
    armor.append(String(head ? armorDamage : armorDamage / plateHP));
    label.append(armor);
  }
  // Move earlier hits up when automatic fire lands on the same target.
  const hits = $("hits");
  const x = pos.x > 0.65 ? "-110%" : "22px";
  let offset = 0;
  for (const prior of Array.from(hits.children).reverse()) {
    if (
      Math.abs(parseFloat(prior.style.left) - parseFloat(label.style.left)) >
        8 ||
      Math.abs(parseFloat(prior.style.top) - parseFloat(label.style.top)) > 10
    )
      continue;
    offset += 32;
    prior.style.translate = "0 -" + offset + "px";
  }
  hits.append(label);
  const anim = label.animate(
    [
      { transform: "translate(" + x + ",-25px) scale(.5)", opacity: 0 },
      {
        transform: "translate(" + x + ",-43px) scale(1.25)",
        offset: 0.16,
        opacity: 1,
      },
      { transform: "translate(" + x + ",-57px)", offset: 0.6, opacity: 1 },
      { transform: "translate(" + x + ",-82px)", opacity: 0 },
    ],
    { duration: 700, easing: "ease-out" },
  );
  anim.onfinish = () => label.remove();
  if (kill) {
    if (player) player.xp += 100;
    banner.innerHTML = icon("skull") + " ELIMINATED <b></b>";
    popup(banner, 1150);
  }
}
export function countXP(p, dt) {
  if (experience >= p.xp) return;
  experience = Math.min(p.xp, experience + dt * 225);
  banner.lastElementChild.textContent = "+" + Math.round(experience) + " XP";
}
