// The skill tree in the Operator tab. The rules live in skills.js.
import { progress, pointEvery, maxLevel } from "./ranks.js";
import {
  branches,
  freePoints,
  learn,
  resetPrice,
  resetSkills,
  skills,
  skillState,
  spent,
} from "./skills.js";
import { skillIcon } from "./skillIcons.js";
import { credits } from "./money.js";
import { icon } from "./hud.js";

const points = (count) => count + (count === 1 ? " point" : " points");

// Exact numbers for the bar at the bottom.
const facts = {
  "Calm hands": "A medkit takes 2.7 s instead of 3, a bandage 1.8 s instead of 2.",
  "Field walk": "You keep 40% of your speed while healing instead of 25%.",
  "Thick skin": "Bleeding takes 1 health every 1.5 s instead of every second.",
  "Plate carrier": "A plate takes 1.36 s instead of 1.6.",
  "Deep pouch": "Medkits, plates and bandages hold 5 per slot instead of 4.",
  "Field kit": "A medkit closes the wound, also at full health.",
  "Deep breath": "Stamina starts to return after 0.75 s instead of 0.95.",
  "Second lung": "Stamina returns 10% faster.",
  "Quick draw": "Changing a weapon takes 10% less time.",
  Runner: "Sprinting uses 8% less stamina.",
  Mule: "You move at full speed up to 22 kg instead of 18. Every kilogram above costs 1.2% speed, at most 20%.",
  "Second wind": "After running out you can sprint again at 15 stamina instead of 30.",
  Scrounger: "One container in ten holds an additional find, usually parts or valuables.",
  "Light fingers": "Vests, helmets and packs take 30% less time to uncover.",
  "Mag work": "Combining magazines in the inventory takes 1.25 s instead of 2.5, loading or unloading a gun there 0.75 s instead of 1.5.",
  "Big pockets": "6 pockets under the backpack instead of 3. Each holds one small item or a stack.",
  "Extra shelf": "18 more cells in the stash, on top of its level.",
  Locksmith:
    "One golden key or bunker keycard in four stays with you after it opened the safe or the sealed room.",
};
const requirement = ({ branch, step }, state, account) => {
  if (state === "learned") return icon("check") + "Learned";
  if (state === "closed") return "You picked the other side";
  if (state === "points") {
    const { level } = progress(account.xp),
      next = (Math.floor(level / pointEvery) + 1) * pointEvery;
    return next > maxLevel ? "No free points" : "Next point at level " + next;
  }
  const missing = [0, 1, 2, 4][step] - spent(account, branch);
  return icon("lock") + "Learn " + missing + " more in " + branches[branch];
};
const lines =
  '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
  ["M50 7V27", "M24 27H76", "M24 27V38M76 27V38", "M24 38V48H76V38", "M50 48V54", "M24 65V54H76V65", "M24 65V78H76V65", "M50 78V92"]
    .map((d) => '<path d="' + d + '" vector-effect="non-scaling-stroke"/>')
    .join("") +
  "</svg>";

let picked = "Calm hands";
export function showSkills(root, account, { changed, tabs }) {
  let asking = false;
  function draw() {
    const free = freePoints(account),
      { level } = progress(account.xp),
      next = (Math.floor(level / pointEvery) + 1) * pointEvery,
      chosen = skills.find(({ id }) => id === picked),
      state = skillState(account, picked);
    root.innerHTML =
      '<div class="skills"><header class="msHead"><h2>Skills</h2><div>' +
      tabs
        .map(
          ([value, label]) =>
            '<button value="' +
            value +
            '" aria-pressed="' +
            (value === "skills") +
            '">' +
            label +
            "</button>",
        )
        .join("") +
      '</div><p><b>' +
      icon("point") +
      points(free) +
      "</b>" +
      (next > maxLevel ? "" : "Next at level " + next) +
      '</p><button class="skReset" data-reset ' +
      (account.skills.length && account.credits >= resetPrice ? "" : "disabled") +
      ">" +
      (asking ? "Confirm reset" : "Reset") +
      " · " +
      credits(resetPrice) +
      '</button></header><div class="skTree">' +
      branches
        .map(
          (name, branch) =>
            '<section class="branch' +
            branch +
            '"><header><h3>' +
            name +
            "</h3><small>" +
            spent(account, branch) +
            ' of 5</small></header><div class="skField">' +
            lines +
            skills
              .filter((skill) => skill.branch === branch)
              .map((skill, i) => {
                const now = skillState(account, skill.id);
                return (
                  '<button data-skill="' +
                  skill.id +
                  '" class="step' +
                  skill.step +
                  (skill.step === 1 || skill.step === 2 ? (i % 2 ? " west" : " east") : "") +
                  " " +
                  now +
                  '" aria-pressed="' +
                  (skill.id === picked) +
                  '"><i>' +
                  skillIcon(skill.id) +
                  "</i><span><b>" +
                  skill.name +
                  "</b><small>" +
                  skill.text +
                  "</small></span></button>"
                );
              })
              .join("") +
            '<em class="skPick">Pick 1</em></div></section>',
        )
        .join("") +
      '</div><footer class="skBar"><i>' +
      skillIcon(picked) +
      "</i><div><h3>" +
      chosen.name +
      "</h3><p>" +
      facts[picked] +
      "</p></div>" +
      (state === "open"
        ? '<button class="primary" data-learn>Learn · 1 point</button>'
        : '<p class="msNote ' + (state === "learned" ? "done" : "") + '">' + requirement(chosen, state, account) + "</p>") +
      '</footer><p class="skHint">You get one point every ' +
      pointEvery +
      " levels. Skills work in raids, not in TDM or on the firing range.</p></div>";
  }
  draw();
  return {
    act(button) {
      const { skill, learn: take, reset } = button.dataset;
      const twice = skill === picked;
      if (skill) picked = skill;
      if (take !== undefined) {
        if (!learn(account, picked)) return;
        changed("learn");
      } else if (reset !== undefined) {
        if (!asking) asking = true;
        else {
          asking = false;
          if (resetSkills(account)) changed("reset");
        }
        return draw();
      } else if (!skill) return;
      asking = false;
      if (twice) return;
      draw();
      root
        .querySelector('[data-skill="' + picked + '"]')
        ?.focus({ preventScroll: true });
    },
  };
}
