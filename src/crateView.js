// Opens a crate in front of the player: its items turn up one by one, the best
// one last. The first click shows everything, the next one closes the screen.
import { items } from "./rules.js";

const rarity = { grey: "Basic", green: "Common", blue: "Rare", violet: "Epic", gold: "Legendary" };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function openCrate(host, name, list, { paint, sound }) {
  const step = 420,
    first = 550;
  // The last item takes a breath longer when it is worth it.
  const when = list.map(
    (id, i) =>
      first +
      i * step +
      (i === list.length - 1 && ["violet", "gold"].includes(items[id].grade) ? 450 : 0),
  );
  const el = document.createElement("button");
  el.id = "crateOpen";
  el.setAttribute(
    "aria-label",
    name + ": " + list.map((id) => items[id].name).join(", ") + ". Continue",
  );
  el.innerHTML =
    "<h2>" +
    name +
    "</h2><p>Items sent to your stash</p><span class=\"finds\">" +
    list
      .map(
        (id, i) =>
          '<span class="find ' +
          items[id].grade +
          (i === list.length - 1 ? " last" : "") +
          '" style="--at:' +
          when[i] +
          'ms" data-product="' +
          id +
          '"><i></i><b>' +
          items[id].name +
          "</b><small>" +
          rarity[items[id].grade] +
          "</small></span>",
      )
      .join("") +
    '</span><span class="next">Click to continue</span>';
  host.append(el);
  paint(el);
  const timers = [];
  const settle = () => {
    timers.forEach(clearTimeout);
    el.classList.add("done");
  };
  if (calm()) {
    settle();
    sound.find(items[list.at(-1)].grade);
  } else {
    list.forEach((id, i) =>
      timers.push(setTimeout(() => sound.find(items[id].grade), when[i])),
    );
    timers.push(setTimeout(settle, when.at(-1) + 900));
  }
  const back = document.activeElement;
  el.focus({ preventScroll: true });
  el.onclick = () => {
    if (!el.classList.contains("done")) return settle();
    el.remove();
    back?.focus?.({ preventScroll: true });
  };
}
