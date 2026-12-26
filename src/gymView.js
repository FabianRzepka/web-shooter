// One set at the bar of the base: the camera goes to the bench, clicks and the
// space bar lift the bar and a strip below shows how high it is. The rules are in
// training.js, baseScene.js moves the bar and the man under it.
import { boostOf, boostText, conditionOf, boostRaids, maxDrops, newSet, push, sink } from "./training.js";

const travel = 0.7;
const ease = (t) => t * t * (3 - 2 * t);
// `finish` pays for the set, `leave` runs once the camera is back.
export function training(root, { account, scene, step, calm, sound, finish, leave }) {
  const layer = document.createElement("div");
  layer.className = "gymSet";
  root.append(layer);
  root.classList.add("training");
  let set = newSet(step),
    zoom = 0,
    out = false,
    wait = 0,
    shown = 0,
    strain = 0,
    last = null;
  const part = (name) => layer.querySelector("." + name);
  function fresh(note) {
    layer.innerHTML =
      '<div class="gymHud"><div class="gymReps" role="img"></div><div class="gymLift"><i></i></div><p aria-live="polite"></p></div>';
    say(note);
    count();
  }
  const say = (text) => (part("gymHud").querySelector("p").textContent = text);
  function count() {
    const reps = part("gymReps");
    reps.setAttribute("aria-label", set.done + " of " + set.reps + " repetitions");
    reps.innerHTML =
      Array.from({ length: set.reps }, (_, i) => "<i" + (i < set.done ? ' class="on"' : "") + "></i>").join("") +
      '<span class="gymDrops" aria-hidden="true">' + "×".repeat(set.drops) + "</span>";
  }
  function stop() {
    if (out) return;
    out = true;
    removeEventListener("keydown", key, true);
    layer.innerHTML = "";
  }
  function hit() {
    // Pushes only count once the camera stands still.
    if (out || zoom < 1) return;
    const got = push(set);
    if (!got) return;
    strain = 1;
    if (got === "push") return sound.tick(set.y);
    count();
    if (got === "rep") return sound.pass();
    finish();
    const boost = boostOf(account);
    const better = conditionOf(account);
    say((better > step ? "Condition " + better + " · " : "") + "Boost for " + boostRaids + " raids · " + boostText(boost));
    layer.classList.add("won");
    wait = 1.8;
  }
  function key(e) {
    if (!layer.isConnected) return removeEventListener("keydown", key, true);
    if (e.code !== "Space") return;
    // A focused button keeps its own space bar.
    if (e.target.closest?.("button")) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) hit();
  }
  addEventListener("keydown", key, true);
  layer.onpointerdown = (e) => {
    if (e.button || e.target.closest("button")) return;
    e.preventDefault();
    hit();
  };
  layer.onclick = (e) => {
    const { gym } = e.target.closest("button")?.dataset ?? {};
    e.stopPropagation();
    if (gym === "leave") stop();
    if (gym !== "again") return;
    set = newSet(step);
    fresh("Click or press Space, fast");
  };
  fresh("Click or press Space, fast");
  return {
    stop,
    draw(ms) {
      const dt = Math.min(0.05, last === null ? 0 : (ms - last) / 1000);
      last = ms;
      zoom = Math.max(0, Math.min(1, calm ? +!out : zoom + ((out ? -1 : 1) * dt) / travel));
      if (out && !zoom) {
        layer.remove();
        root.classList.remove("training");
        return leave();
      }
      const fell = zoom === 1 ? sink(set, dt) : null;
      if (fell) {
        sound.hit();
        count();
        if (fell === "drop") say(maxDrops - set.drops + (maxDrops - set.drops === 1 ? " try left" : " tries left"));
        else {
          say("The bar won this time");
          part("gymHud").insertAdjacentHTML(
            "beforeend",
            '<div class="gymEnd"><button class="primary" data-gym="again">Again</button><button data-gym="leave">Leave</button></div>',
          );
          layer.querySelector("button").focus({ preventScroll: true });
        }
      }
      if (set.state === "won" && !out && (wait -= dt) <= 0) stop();
      // The bar follows the rule smoothly instead of jumping with every push.
      shown += (set.y - shown) * Math.min(1, dt * 18);
      strain = Math.max(0, strain - dt * 3);
      scene.train({ zoom: ease(zoom), lift: shown, shake: calm ? 0 : strain * Math.sin(ms * 0.03) });
      if (out) return;
      part("gymLift").style.setProperty("--lift", set.y);
      const hud = part("gymHud"),
        [u, v] = scene.project(...scene.bench);
      hud.style.left = u * innerWidth - root.getBoundingClientRect().left + "px";
      hud.style.top = v * innerHeight - root.getBoundingClientRect().top + "px";
      hud.style.opacity = ease(zoom);
    },
  };
}
