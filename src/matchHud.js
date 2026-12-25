// Score bar, kill feed, scoreboard and menus for team deathmatch.
import { $, icon, weaponArt } from "./hud.js";
import { FISTS, arms, gunIds, items, slotNames, weapon } from "./rules.js";
import { stats } from "./inventory.js";
import { cardLimit, cardXP, nextCard, waitText } from "./cards.js";
import {
  armorChoices,
  away,
  choicesOf,
  classes,
  classItem,
  classMods,
  home,
  kinds,
  loadoutGuns,
  loadoutMounts,
  loadoutParts,
  respawnTime,
  roundLimit,
  scoreLimit,
  standings,
  teamSize,
} from "./tdm.js";

const root = document.createElement("section");
root.id = "matchHud";
root.innerHTML =
  '<div id="matchScore"><b class="blue"></b><div><strong></strong><small></small></div><b class="red"></b></div>' +
  '<div id="matchAlive" hidden><span class="blue"></span><span class="red"></span></div>' +
  '<div id="roundBanner" hidden><h2></h2><p></p></div>' +
  '<div id="killFeed"></div>' +
  '<div id="respawn" hidden><h2></h2><p></p><div class="track"><i></i></div><div class="picks"></div></div>' +
  '<div id="matchBoard" hidden></div>' +
  '<div id="matchHelp"><kbd>Tab</kbd> Scores　<kbd>3</kbd> Fists　<kbd>4–6</kbd> Supplies　<kbd>Esc</kbd> Class</div>';
$("hud").append(root);
const [blue, red] = root.querySelectorAll("#matchScore > b");
const clock = root.querySelector("#matchScore strong"),
  goal = root.querySelector("#matchScore small"),
  alive = root.querySelector("#matchAlive"),
  banner = root.querySelector("#roundBanner");
const feed = root.querySelector("#killFeed"),
  respawn = root.querySelector("#respawn"),
  board = root.querySelector("#matchBoard");

function text(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function showRound(match, living, watched) {
  const { phase, roundWinner } = match;
  for (const node of alive.children)
    text(node, living[node.className] + " alive");
  banner.hidden = phase === "live";
  banner.className = phase === "over" ? roundWinner : "";
  if (phase === "intro") {
    text(banner.firstChild, "Round " + match.round);
    text(
      banner.lastChild,
      "Starts in " + Math.max(1, Math.ceil(match.phaseTime)),
    );
  } else if (phase === "over") {
    text(
      banner.firstChild,
      roundWinner === home
        ? "Round won"
        : roundWinner === away
          ? "Round lost"
          : "Round drawn",
    );
    text(
      banner.lastChild,
      living[home] && living[away]
        ? "Time is up: " + living[home] + " vs " + living[away] + " alive"
        : "Team eliminated",
    );
  }
  if (match.downed)
    text(
      respawn.querySelector("p"),
      (watched ? "Watching " + watched + ". Click to switch. " : "") +
        "Pick a class for the next round.",
    );
}
export function showMatch(match, living, watched) {
  text(
    goal,
    match.rounds
      ? "ROUND " + match.round + " · TO " + roundLimit
      : "FIRST TO " + scoreLimit,
  );
  alive.hidden = !match.rounds;
  text(blue, String(match.score[home]));
  text(red, String(match.score[away]));
  const left = Math.ceil(match.time);
  text(clock, Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"));
  if (match.rounds) return showRound(match, living, watched);
  if (!match.downed) return;
  const wait = Math.max(0, match.wait);
  respawn.querySelector(".track i").style.transform =
    "scaleX(" + (1 - wait / respawnTime) + ")";
  text(
    respawn.querySelector("p"),
    "Respawn in " + wait.toFixed(1) + " s. Press a key to switch class.",
  );
}
export function clearMatch() {
  feed.replaceChildren();
  respawn.hidden = board.hidden = banner.hidden = alive.hidden = true;
}
const zoneNames = { head: "Head", body: "Chest", legs: "Legs" };
// Who, with which weapon, where the last bullet landed, and whom.
export function reportKill(killer, victim, gun, zone) {
  const line = document.createElement("div");
  const who = (x) => {
    const b = document.createElement("b");
    b.className = x.team;
    b.textContent = x.name;
    return b;
  };
  const weapon = document.createElement("i");
  weapon.innerHTML = arms[gun]
    ? icon("gun" + gun) + "<span>" + arms[gun].name + "</span>"
    : gun === FISTS
      ? icon("fist") + "<span>Fists</span>"
      : icon("skull");
  if (zoneNames[zone]) {
    const part = document.createElement("em");
    part.className = zone;
    part.innerHTML = (zone === "head" ? icon("skull") : "") + zoneNames[zone];
    weapon.append(part);
  }
  if (killer) line.append(who(killer));
  line.append(weapon, who(victim));
  line.classList.toggle("mine", killer?.name === "You" || victim.name === "You");
  feed.prepend(line);
  while (feed.childElementCount > 6) feed.lastElementChild.remove();
  setTimeout(() => line.remove(), 7000);
}
const classWeapon = (c) =>
  `<i class="weaponArt">${weaponArt(c.gun, classMods(c))}</i>`;
export function showRespawn(match, loadouts, killer) {
  respawn.hidden = !match.downed;
  if (!match.downed) return;
  respawn.querySelector(".track").hidden = match.rounds;
  respawn.querySelector("h2").textContent = killer
    ? "Eliminated by " + killer
    : "Eliminated";
  respawn.querySelector(".picks").innerHTML = choicesOf(loadouts)
    .map(
      (c, i) =>
        c &&
        '<span class="' +
        (i === match.classIndex ? "current" : "") +
        '"><kbd>' +
        (i + 1) +
        "</kbd>" +
        classWeapon(c) +
        c.name +
        "</span>",
    )
    .filter(Boolean)
    .join("");
}
function table(match) {
  return (
    '<div class="teams">' +
    [home, away]
      .map(
        (team) =>
          '<table class="' +
          team +
          '"><thead><tr><th>' +
          (team === home ? "Blue" : "Red") +
          " · " +
          match.score[team] +
          "</th><th>K</th><th>D</th></tr></thead><tbody>" +
          standings(match, team)
            .map(
              (x) =>
                "<tr" +
                (x === match.player ? ' class="you"' : "") +
                "><td>" +
                x.name +
                "</td><td>" +
                x.kills +
                "</td><td>" +
                x.deaths +
                "</td></tr>",
            )
            .join("") +
          "</tbody></table>",
      )
      .join("") +
    "</div>"
  );
}
export function showBoard(match, on) {
  board.hidden = !on;
  if (on) board.innerHTML = table(match);
}
// How many kills each gun gained towards its skins. Fists have no skins.
function skinKills(guns) {
  const count = new Map();
  for (const gun of guns)
    if (gunIds[gun]) count.set(gun, (count.get(gun) ?? 0) + 1);
  if (!count.size) return "";
  return (
    '<p class="skinKills">Weapon skins: ' +
    [...count].map(([gun, n]) => "+" + n + " " + arms[gun].name).join(" · ") +
    "</p>"
  );
}
// `experience` is the finished XP report, or empty when no card was left.
export function matchReport(match, experience, cards) {
  const title =
    match.winner === home
      ? "Victory"
      : match.winner === away
        ? "Defeat"
        : "Draw";
  return (
    '<div class="matchEnd ' +
    match.winner +
    '"><h2>' +
    title +
    "</h2><p>" +
    match.score[home] +
    " : " +
    match.score[away] +
    "</p>" +
    table(match) +
    (experience || '<p class="noCard">No card, no XP</p>') +
    skinKills(match.guns) +
    '<div class="cardLine">' +
    cards +
    "</div>" +
    '</div><footer><button data-act="matchAgain" class="primary">Play again</button>' +
    '<button data-act="matchClass">Change class</button>' +
    '<button data-act="leaveMatch">Main menu</button></footer>'
  );
}
const part = (id) =>
  "<li>" + icon(items[id].icon) + items[id].name.split(" •")[0] + "</li>";
const armorRow = (slot, title, chosen) =>
  '<div class="armorRow"><b>' +
  title +
  "</b>" +
  armorChoices[slot]
    .map(
      (id) =>
        '<button data-act="pickArmor" data-slot="' +
        slot +
        '" data-id="' +
        (id ?? "") +
        '" aria-pressed="' +
        (id === chosen) +
        '">' +
        (id ? icon(items[id].icon) + items[id].name : "None") +
        (id
          ? "<small>" +
            (items[id].plates
              ? items[id].plates + (items[id].plates > 1 ? " plates" : " plate")
              : items[id].hp + " HP") +
            "</small>"
          : "") +
        "</button>",
    )
    .join("") +
  "</div>";
const kindRow = (kind) =>
  '<div class="armorRow kindRow"><b>Mode</b>' +
  kinds
    .map(
      ({ id, name, note }) =>
        '<button data-act="pickKind" data-id="' +
        id +
        '" aria-pressed="' +
        (id === kind) +
        '">' +
        name +
        "<small>" +
        note +
        "</small></button>",
    )
    .join("") +
  "</div>";
// Three card shapes and the time to the next one.
export function cardStatus(cards) {
  const wait = nextCard(cards),
    { count } = cards;
  return (
    '<span class="cardText">' +
    (count ? count + (count === 1 ? " card" : " cards") : "No cards") +
    (wait ? " · Next in " + waitText(wait) : "") +
    '</span><span class="cards" aria-hidden="true">' +
    Array.from({ length: cardLimit }, (_, i) =>
      i < count ? '<i class="ready"></i>' : "<i></i>",
    ).join("") +
    "</span>"
  );
}
// The own loadouts under the classes. An empty slot leads to the editor.
const loadoutRow = (loadouts, selected) =>
  '<div class="loadouts">' +
  choicesOf(loadouts)
    .slice(classes.length)
    .map((c, n) => {
      const i = classes.length + n,
        name = "Loadout " + (n + 1);
      if (!c)
        return (
          '<div><button class="pick empty" data-act="editLoadout" data-i="' +
          n +
          '"><strong>' +
          name +
          "</strong><small>Empty. Build your own.</small></button></div>"
        );
      return (
        '<div><button class="pick" data-act="pickClass" data-i="' +
        i +
        '" aria-pressed="' +
        (i === selected) +
        '"><strong><kbd>' +
        (i + 1) +
        "</kbd>" +
        name +
        "</strong>" +
        classWeapon(c) +
        "<em>" +
        items[classItem(c)].name +
        '</em></button><button data-act="editLoadout" data-i="' +
        n +
        '" aria-label="Edit ' +
        name +
        '">Edit</button></div>'
      );
    })
    .join("") +
  "</div>";
const optionRow = (title, options) =>
  '<div class="armorRow"><b>' +
  title +
  "</b>" +
  options
    .map(
      ({ data, on, html }) =>
        '<button data-act="setLoadout" ' +
        data +
        ' aria-pressed="' +
        on +
        '">' +
        html +
        "</button>",
    )
    .join("") +
  "</div>";
const partRows = (gun, mods, side) =>
  loadoutMounts(gun)
    .map((slot) =>
      optionRow(
        slotNames[slot],
        [null, ...loadoutParts(gun, slot)].map((id) => ({
          data: `data-slot="${slot}" data-id="${id ?? ""}" data-side="${side}"`,
          on: (mods[slot] ?? null) === id,
          html: id ? icon(items[id].icon) + items[id].name : "None",
        })),
      ),
    )
    .join("");
export function loadoutEditor(index, loadout) {
  const { gun, mods, side } = loadout;
  return (
    '<div class="classPick loadoutEdit"><h2>Loadout ' +
    (index + 1) +
    "</h2><p>Every weapon and part is free in this mode. Changes are saved at once.</p>" +
    '<div class="loadoutBody"><div>' +
    optionRow(
      "Weapon",
      loadoutGuns.map((i) => ({
        data: 'data-gun="' + i + '"',
        on: i === gun,
        html: icon("gun" + i) + arms[i].name,
      })),
    ) +
    partRows(gun, mods, "") +
    "<h3>Sidearm · " +
    arms[1].name +
    "</h3>" +
    partRows(1, side, "1") +
    '</div><div class="loadoutStats">' +
    classWeapon(loadout) +
    stats(gun, weapon(gun, { [gun]: mods })) +
    classWeapon({ gun: 1, mods: side }) +
    "</div></div></div>" +
    '<footer><button data-act="playLoadout" class="primary">Use this loadout</button>' +
    '<button data-act="matchClass">Back</button></footer>'
  );
}
export function classPicker(selected, running, armor, kind, cards, loadouts) {
  return (
    '<div class="classPick"><h2>Team deathmatch</h2><p>' +
    (running
      ? "Your new class is ready " +
        (kind === "rounds" ? "in the next round." : "at the next respawn.") +
        " Armor applies to everyone, bots included, as they respawn."
      : teamSize +
        " vs " +
        teamSize +
        ". " +
        (kind === "rounds"
          ? "No respawns. Eliminate the other team to win a round; first to " +
            roundLimit +
            " rounds wins."
          : "First team to " + scoreLimit + " eliminations wins.") +
        " Helmet and armor apply to everyone, bots included. Unlimited ammo, no backpacks.") +
    "</p>" +
    '<div class="cardLine"><div>' +
    cardStatus(cards) +
    "</div><small>" +
    (cards.count
      ? "A finished match uses one card: up to " +
        (cardXP.kill * cardXP.kills + cardXP.win) +
        " XP. "
      : "Without a card a match gives no XP. ") +
    "Every kill of a finished match counts towards weapon skins." +
    "</small></div>" +
    (running ? "" : kindRow(kind)) +
    armorRow("helmet", "Helmet", armor.helmet) +
    armorRow("vest", "Body armor", armor.vest) +
    '<div class="classes">' +
    classes
      .map(
        (c, i) =>
          '<button data-act="pickClass" data-i="' +
          i +
          '" aria-pressed="' +
          (i === selected) +
          '"><kbd>' +
          (i + 1) +
          "</kbd><strong>" +
          c.name +
          "</strong>" +
          classWeapon(c) +
          "<em>" +
          items[classItem(c)].name +
          "</em><small>" +
          c.note +
          "</small><ul>" +
          Object.values(classMods(c)).map(part).join("") +
          "</ul></button>",
      )
      .join("") +
    "</div>" +
    loadoutRow(loadouts, selected) +
    '</div><footer><button data-act="closeClasses">Back</button></footer>'
  );
}
