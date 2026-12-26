// One set at the bar of the base: the camera goes to the bench, clicks and the
// space bar lift the bar and a strip below shows how high it is. The rules are in
// training.js, baseScene.js moves the bar and the man under it.
import { boostOf, boostRaids, boostText, conditionOf, conditions, maxDrops, newSet, push, setGain, setsOf, setWait, sink } from "./training.js";

const travel = 0.7;
const ease = (t) => t * t * (3 - 2 * t);
// `clock` writes a time, `finish` pays for the set, `leave` runs once the camera is back.
export function training(root, { account, scene, step, calm, sound, clock, finish, leave }) {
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
    punch = 0,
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
  const at = (point) => {
    const [u, v] = scene.project(...point),
      box = root.getBoundingClientRect();
    return [u * innerWidth - box.left, v * innerHeight - box.top];
  };
  // Elements of an effect take themselves away.
  function fly(name, [x, y], frames, options, text = "") {
    const node = document.createElement("span");
    node.className = name;
    node.textContent = text;
    node.style.left = x + "px";
    node.style.top = y + "px";
    node.setAttribute("aria-hidden", "true");
    layer.append(node);
    node.animate(frames, { fill: "both", ...options }).onfinish = () => node.remove();
  }
  // The number of the repetition jumps out over the bar and sparks leave the plates.
  function celebrate(final) {
    const ends = scene.plates.map(at),
      middle = [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2 - 70];
    fly(
      "gymPop" + (final ? " final" : ""),
      middle,
      calm
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { transform: "translate(-50%, -50%) scale(0.4)", opacity: 0 },
            { transform: "translate(-50%, -50%) scale(1.25)", opacity: 1, offset: 0.16 },
            { transform: "translate(-50%, -50%) scale(1)", opacity: 1, offset: 0.32 },
            { transform: "translate(-50%, -120%) scale(0.95)", opacity: 0 },
          ],
      { duration: final ? 1200 : 750, easing: "ease-out" },
      set.done + "/" + set.reps,
    );
    if (calm) return;
    punch = 1;
    for (const end of ends) {
      fly("gymRing", end, [{ transform: "translate(-50%, -50%) scale(0.3)", opacity: 0.9 }, { transform: "translate(-50%, -50%) scale(" + (final ? 2.6 : 1.7) + ")", opacity: 0 }], {
        duration: 420,
        easing: "ease-out",
      });
      for (let i = 0; i < (final ? 22 : 10); i++) {
        const angle = Math.random() * Math.PI * 2,
          far = (final ? 90 : 55) + Math.random() * (final ? 130 : 70),
          x = Math.cos(angle) * far,
          y = Math.sin(angle) * far - 30,
          turn = "rotate(" + angle + "rad)";
        fly("gymSpark", end, [
          { transform: "translate(0, 0) " + turn, opacity: 1 },
          { transform: "translate(" + x + "px, " + y + "px) " + turn, opacity: 1, offset: 0.6 },
          { transform: "translate(" + x * 1.15 + "px, " + (y + 60) + "px) " + turn + " scale(0.3)", opacity: 0 },
        ], { duration: 450 + Math.random() * 350, easing: "cubic-bezier(0.15, 0.7, 0.4, 1)" });
      }
    }
  }
  // What the set brought, in place of the strip.
  function result() {
    const { gym } = account.base,
      { counts, boost } = setGain(account),
      before = setsOf(gym, Date.now());
    finish();
    const after = gym.sets,
      better = conditionOf(account),
      goal = conditions.find((c) => c.sets > before),
      closed = goal && after >= goal.sets && better <= conditions.indexOf(goal);
    const text = !goal
      ? "Top condition kept"
      : !counts
        ? (boost ? "No progress" : "No reward") + " · next set counts in " + clock(setWait(account))
        : closed
          ? "Upgrade the gym for condition " + (conditions.indexOf(goal) + 1)
          : after < goal.sets
            ? goal.sets - after + (goal.sets - after === 1 ? " set" : " sets") + " to condition " + (conditions.indexOf(goal) + 1)
            : "Heavier bar, better boost";
    part("gymHud").innerHTML =
      '<strong class="gymTitle">' + (better > step ? "Condition " + better + "!" : counts ? "+1 set" : boost ? "Boost renewed" : "Good form!") + "</strong>" +
      "<p>" + boostText(boostOf(account)) + " for " + boostRaids + " raids</p>" +
      (goal && counts
        ? '<div class="gymLift"><i></i></div>'
        : "") +
      '<p class="gymNote" aria-live="polite">' + text + "</p>";
    layer.classList.add("won");
    layer.classList.toggle("better", better > step);
    // The bar fills from the old count to the new one.
    const bar = layer.querySelector(".gymLift i");
    bar?.animate([{ transform: "scaleX(" + before / goal.sets + ")" }, { transform: "scaleX(" + after / goal.sets + ")" }], {
      duration: calm ? 1 : 600,
      delay: calm ? 0 : 250,
      easing: "ease-out",
      fill: "both",
    });
    wait = 2.8;
  }
  function hit() {
    // A look at the result can be cut short, but not by the last pushes of the set.
    if (set.state === "won" && wait < 1.6) return stop();
    // Pushes only count once the camera stands still.
    if (out || zoom < 1) return;
    const got = push(set);
    if (!got) return;
    strain = 1;
    if (got === "push") return sound.tick(set.y);
    count();
    sound.rep(set.done / set.reps);
    celebrate(got === "won");
    if (got === "won") return result();
    say(set.done === set.reps - 1 ? "Last one!" : "");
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
      punch = Math.max(0, punch - dt * 3.2);
      scene.train({ zoom: ease(zoom), lift: shown, shake: calm ? 0 : strain * Math.sin(ms * 0.03), punch: punch * punch });
      if (out) return;
      if (set.state !== "won") part("gymLift").style.setProperty("--lift", set.y);
      // The kick of the camera leaves the strip where it is.
      const hud = part("gymHud");
      if (!punch) {
        const [x, y] = at(scene.bench);
        hud.style.left = x + "px";
        hud.style.top = y + "px";
      }
      hud.style.opacity = ease(zoom);
    },
  };
}
