// The Missions tab: the story tree, the screen of a contact and the daily and
// weekly missions. The rules live in missions.js, pictures come from `paint`.
import { passText } from "./issue.js";
import {
  askedBy,
  blockedGoals,
  callsOf,
  collect,
  contacts,
  finished,
  freePlaces,
  goalText,
  goalTier,
  handIn,
  leaveMission,
  missionAt,
  offerOf,
  story,
  storyById,
  takeMission,
  takenLimit,
  takenNow,
  tasksOf,
  turnEnds,
} from "./missions.js";
import { swapItems, swaps, swapsAt, swapsLeft, swapState, takeSwap } from "./swaps.js";
import { allItems, held } from "./cases.js";
import { contactPerks } from "./skills.js";
import { waitText } from "./cards.js";
import { credits } from "./money.js";
import { baseId, count, items } from "./rules.js";
import { icon } from "./hud.js";
import { askText, difficulties, isOpen } from "./difficulty.js";
import { progress } from "./ranks.js";

const pictures = import.meta.glob("./assets/contacts/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const face = (id) => pictures["./assets/contacts/" + id + ".webp"];
const room = (id) => pictures["./assets/contacts/" + id + "-room.webp"];
const portrait = (id, extra = "") =>
  '<img class="face" src="' + face(id) + '" alt="" draggable="false" ' + extra + ">";
const n = (value) => value.toLocaleString("en-US");
const tone = (id) => "--tone:" + contacts[id].color;

// Places in the tree, in a field of 1528 × 480 that stretches with the window.
const W = 1528,
  H = 480;
const places = {
  radioCheck: [124, 240],
  clearSignal: [194, 240],
  wayOut: [264, 240],
  signal: [737, 240],
  blackBox: [1142, 240],
  lastBroadcast: [1444, 240],
};
const faces = {
  relay: [38, 240],
  stitch: [417, 105],
  broker: [417, 375],
  volt: [862, 105],
  barrel: [862, 375],
  hound: [1268, 240],
};
// The last mission of a contact comes last, side missions stand apart.
const missionsOf = (contact) => story.filter((m) => m.contact === contact && !m.side);
const allOf = (contact) => story.filter((m) => m.contact === contact);
for (const id of ["stitch", "broker", "volt", "barrel"]) {
  const [x, y] = faces[id];
  missionsOf(id).forEach((m, i) => {
    const [dx, dy] = [[69, 0], [119, 0], [173, -32], [173, 32], [227, 0]][i];
    places[m.id] = [x + dx, y + dy];
  });
}
const beside = (id, dy) => [places[id][0], places[id][1] + dy];
Object.assign(places, {
  hashPower: beside("spareParts", -45),
  nightShift: beside("spareParts", 45),
  wardRound: beside("cleanSupplies", -45),
  stocktaking: beside("goodHaul", 45),
  inspection: beside("testFire", 45),
});
missionsOf("hound").forEach((m, i) => {
  const [dx, dy] = [[62, 0], [98, -32], [98, 32], [134, 0]][i];
  places[m.id] = [faces.hound[0] + dx, faces.hound[1] + dy];
});
places.goingUnder = beside("freshTracks", 45);
const straight = ([x, y], [X, Y]) => `M${x} ${y}L${X} ${Y}`;
const curve = ([x, y], [X, Y]) =>
  `M${x} ${y}C${(x + X) / 2} ${y} ${(x + X) / 2} ${Y} ${X} ${Y}`;
const done = (account, id) => account.missions.done.includes(id);
function treeLines(account) {
  const line = (path, lit, near) =>
    '<path d="' +
    path +
    '" class="' +
    (lit ? "lit" : near ? "near" : "") +
    '" vector-effect="non-scaling-stroke"/>';
  const all = finished(account);
  const own = (contact) =>
    '<g style="' +
    tone(contact) +
    '">' +
    allOf(contact)
      .flatMap((m) =>
        (m.after.filter((x) => storyById.get(x).contact === contact).length
          ? m.after.filter((x) => storyById.get(x).contact === contact)
          : m.contacts
            ? []
            : [null]
        ).map((from) => {
          const open = missionAt(account, "story:" + m.id).state !== "locked";
          return line(
            straight(from ? places[from] : faces[contact], places[m.id]),
            open && (!from || done(account, from)),
          );
        }),
      )
      .join("") +
    "</g>";
  const from = (id, contact, lit) => line(curve(places[id], faces[contact]), lit);
  const into = (contact, hub, to) =>
    line(
      curve(places[missionsOf(contact).at(-1).id], places[hub]),
      all.includes(contact),
      to,
    );
  const signal = missionAt(account, "story:signal").state !== "locked",
    box = missionAt(account, "story:blackBox").state !== "locked";
  return (
    '<g style="' +
    tone("relay") +
    '">' +
    from("wayOut", "stitch", done(account, "wayOut")) +
    from("wayOut", "broker", done(account, "wayOut")) +
    from("signal", "volt", done(account, "signal")) +
    from("signal", "barrel", done(account, "signal")) +
    line(straight(places.blackBox, faces.hound), done(account, "blackBox")) +
    "</g>" +
    '<g style="--tone:var(--gold)">' +
    into("stitch", "signal", signal) +
    into("broker", "signal", signal) +
    into("volt", "blackBox", box) +
    into("barrel", "blackBox", box) +
    into("hound", "lastBroadcast") +
    "</g>" +
    Object.keys(contacts).map(own).join("")
  );
}
const at = ([x, y]) =>
  "left:" + ((100 * x) / W).toFixed(2) + "%;top:" + ((100 * y) / H).toFixed(2) + "%";
const stateText = {
  done: "Done",
  ready: "Reward ready",
  open: "In progress",
  free: "Available",
  locked: "Locked",
};
const share = (m) =>
  m.goals.reduce((sum, goal, i) => sum + m.n[i] / goal.n, 0) / m.goals.length;
const statusOf = (m) =>
  m.state === "free" && share(m) > 0 ? "Put aside" : stateText[m.state];
// What opens a locked mission.
function lockText(m) {
  if (m.hub) return m.hub;
  if (m.finale) return "Finish path A or B";
  return "Finish " + m.after.map((id) => storyById.get(id).title).join(" or ");
}
// Something to do here right now: a reward or items in the stash.
const calls = (account, m) =>
  m.state === "ready" || offerOf(account, m).some((x) => x > 0);

function node(account, m) {
  const state = missionAt(account, "story:" + m.id);
  return (
    '<button class="msNode ' +
    state.state +
    (m.hub ? " hub" : "") +
    (calls(account, state) ? " calls" : "") +
    '" style="' +
    at(places[m.id]) +
    ";" +
    tone(m.contact) +
    '" data-open="' +
    m.contact +
    '" data-mission="' +
    m.id +
    '" title="' +
    m.title +
    '" aria-label="' +
    m.title +
    ", " +
    statusOf(state) +
    '"><i></i>' +
    (calls(account, state) ? "<em>" + (state.state === "ready" ? "Collect" : "Hand in") + "</em>" : "") +
    "</button>" +
    (m.hub
      ? '<span class="msHub ' +
        state.state +
        '" style="' +
        at(places[m.id]) +
        '"><b>' +
        m.title +
        "</b><small>" +
        (state.state === "locked" ? m.hub : statusOf(state)) +
        "</small></span>"
      : "")
  );
}
function person(account, id) {
  const { name, job } = contacts[id],
    list = allOf(id).map((m) => missionAt(account, "story:" + m.id)),
    open = list.some((m) => m.state !== "locked"),
    count = list.filter((m) => m.state === "done").length;
  const [first] = missionsOf(id);
  return (
    '<button class="msFace' +
    (open ? "" : " locked") +
    '" style="' +
    at(faces[id]) +
    ";" +
    tone(id) +
    '" data-open="' +
    id +
    '">' +
    portrait(id) +
    "<span><b>" +
    name +
    "</b><small>" +
    (open || !first.after.length
      ? job + " · " + count + " of " + list.length
      : lockText(first)) +
    "</small></span></button>"
  );
}
function tree(account) {
  const acts = [
    ["Act 1", "First contact · Starts on Easy", 0, 46.5],
    ["Act 2", "The bunker network · " + askText("normal"), 47.2, 74],
    ["Act 3", "Last broadcast · " + askText("hard"), 74.7, 100],
  ];
  return (
    '<div class="msTree"><div class="msField"><header>' +
    acts
      .map(
        ([act, name, from, to]) =>
          '<h3 style="left:' +
          from +
          "%;width:" +
          (to - from) +
          '%">' +
          act +
          "<small>" +
          name +
          "</small></h3>",
      )
      .join("") +
    '</header><div class="msMap"><svg viewBox="0 0 ' +
    W +
    " " +
    H +
    '" preserveAspectRatio="none" aria-hidden="true">' +
    treeLines(account) +
    "</svg>" +
    Object.keys(contacts)
      .map((id) => person(account, id))
      .join("") +
    story.map((m) => node(account, m)).join("") +
    "</div></div></div>"
  );
}

const pay = (m) =>
  "+" + n(m.xp) + " XP · " + credits(m.credits) + (m.gives ?? []).map((id) => " · " + items[id].name).join("");
// The difficulty that a goal needs, with the level while it is still closed.
function tierChip(account, asked) {
  if (!asked) return "";
  const { level } = difficulties.find((d) => d.id === asked),
    open = isOpen({ level }, progress(account.xp).level);
  return (
    '<span class="msTier ' + asked + '">' + (open ? "" : icon("lock")) + askText(asked) +
    (open ? "" : " · Level " + level) + "</span>"
  );
}
// Goals of a mission. Items get a tile, the rest a line with a bar.
function goals(account, m) {
  const offer = offerOf(account, m),
    hands = m.goals.map((goal, i) => [goal, i]).filter(([goal]) => goal.on === "hand"),
    others = m.goals.map((goal, i) => [goal, i]).filter(([goal]) => goal.on !== "hand");
  return (
    (hands.length
      ? '<h4>Hand in from stash</h4><div class="msItems">' +
        hands
          .map(
            ([goal, i]) =>
              '<div class="' +
              items[goal.id].grade +
              (m.n[i] >= goal.n ? " full" : "") +
              '" data-product="' +
              goal.id +
              '"><i></i><b>' +
              items[goal.id].name +
              "</b><span>" +
              m.n[i] +
              " / " +
              goal.n +
              (offer[i] ? "<em>" + offer[i] + " in stash</em>" : "") +
              (m.n[i] < goal.n && goalTier(m, goal) ? tierChip(account, goalTier(m, goal)) : "") +
              "</span></div>",
          )
          .join("") +
        "</div>"
      : "") +
    (others.length
      ? "<h4>In raids" + (m.state === "done" ? "" : tierChip(account, m.tier)) + "</h4>" +
        others.map(([goal, i]) => progressLine(goalText(goal), m.n[i], goal)).join("")
      : "")
  );
}
const progressLine = (label, value, goal) =>
  '<div class="msGoal' +
  (value >= goal.n ? " full" : "") +
  '"><span>' +
  label +
  "<em>" +
  n(value) +
  " / " +
  n(goal.n) +
  '</em></span><span class="xpBar"><i style="transform:scaleX(' +
  value / goal.n +
  ')"></i></span></div>';
// The open missions beside the raid map. Items count from the backpack, the
// stash and what was handed in already.
// `difficulty` marks what a raid on it does not move on.
export function missionList(account, bag = [], difficulty = "hard") {
  const groups = [
    ["Story", story.map(({ id }) => missionAt(account, "story:" + id))],
    ["Daily", tasksOf(account, "daily")],
    ["Weekly", tasksOf(account, "weekly")],
  ];
  const have = ({ id }) =>
    [...bag, ...allItems(account)].reduce((sum, x) => sum + (baseId(x) === id ? count(x) : 0), 0);
  return groups
    .map(([name, list]) => [name, list.filter((m) => m.state === "open" || m.state === "ready")])
    .filter(([, list]) => list.length)
    .map(
      ([name, list]) =>
        "<h4>" +
        name +
        "</h4>" +
        list
          .map((m) => {
            const stuck = blockedGoals(m, difficulty);
            const lines = m.goals.map((goal, i) => {
              const hand = goal.on === "hand",
                value = Math.min(goal.n, m.n[i] + (hand ? have(goal) : 0));
              return (
                '<li class="' +
                (value >= goal.n ? "full" : stuck.includes(goal) ? "off" : "") +
                '"' +
                (hand ? ' data-product="' + goal.id + '"' : "") +
                ">" +
                (hand ? "<i></i>" : "") +
                "<span>" +
                goalText(goal) +
                "</span><em>" +
                n(value) +
                " / " +
                n(goal.n) +
                "</em></li>"
              );
            });
            return (
              '<article style="' +
              tone(m.contact) +
              '"><b>' +
              (m.kind === "story" ? m.title : contacts[m.contact].name) +
              (m.kind === "story" ? "<small>" + contacts[m.contact].name + "</small>" : "") +
              "</b><ul>" +
              lines.join("") +
              "</ul>" +
              (stuck.length ? tierChip(account, goalTier(m, stuck[0])) : "") +
              "</article>"
            );
          })
          .join(""),
    )
    .join("");
}
function actionOf(account, m, primary = "primary") {
  const total = offerOf(account, m).reduce((a, b) => a + b, 0);
  if (m.state === "ready")
    return '<button class="' + primary + '" data-collect="' + m.key + '">Collect reward</button>';
  if (total)
    return (
      '<button class="' +
      primary +
      '" data-hand="' +
      m.key +
      '">Hand in ' +
      total +
      (total === 1 ? " item" : " items") +
      "</button>"
    );
  return "";
}
// Take a story mission or put it aside.
function choice(account, m) {
  if (m.kind !== "story") return "";
  if (m.state === "open")
    return '<button class="msLeave" data-leave="' + m.id + '" title="Your progress stays">Put aside</button>';
  if (m.state !== "free") return "";
  return freePlaces(account)
    ? '<button class="primary" data-take="' + m.id + '">Take mission</button>'
    : '<p class="msNote">' +
        icon("lock") +
        "You have " +
        takenLimit +
        " missions already. Finish one or put it aside: " +
        takenNow(account).map((id) => storyById.get(id).title).join(", ") +
        ".</p>";
}
function detail(account, m) {
  const action = actionOf(account, m) + choice(account, m);
  const asks = m.goals.some((goal, i) => goal.on === "hand" && m.n[i] < goal.n);
  return (
    '<section class="msDetail" aria-live="polite"><h2>' +
    m.title +
    "</h2><p>“" +
    m.quote +
    "”</p>" +
    goals(account, m) +
    "<h4>Reward</h4><p class=\"msPay\">" +
    pay(m) +
    "</p>" +
    (m.finale || m.id === "lastBroadcast"
      ? '<p class="msBonus">' +
        contactPerks[m.contact][0] +
        ": " +
        contactPerks[m.contact][1].toLowerCase() +
        "</p>"
      : "") +
    (m.id === "masterpiece"
      ? '<p class="msBonus">Handguard modules: make them in the Workshop of the base</p>'
      : "") +
    (m.state === "free" || actionOf(account, m)
      ? action
      : '<p class="msNote ' +
        m.state +
        '">' +
        (m.state === "done"
          ? icon("check") + "Done"
          : m.state === "locked"
            ? icon("lock") + lockText(m)
            : asks
              ? m.goals.some((goal) => goal.on !== "hand")
                ? "Hand in the items and finish the goals in raids."
                : "Nothing to hand in yet. Look for these items in raids."
              : "Progress counts in raids and stays after death.") +
        "</p>" + action) +
    "</section>"
  );
}
// Cards of a contact. Columns and rows in percent of the middle part.
const boards = {
  relay: [[21, 14], [21, 47], [21, 80], [71, 14], [71, 47], [71, 80]],
  hound: [[16, 47], [50, 22], [50, 75], [84, 47]],
  sides: [[16, 80], [84, 80]],
  other: [[16, 16], [16, 47], [50, 25], [50, 74], [84, 47]],
};
function board(account, id, picked) {
  const list = allOf(id),
    spots = boards[id] ?? boards.other,
    // Side missions have places of their own.
    main = missionsOf(id),
    extra = list.filter((m) => m.side),
    spot = new Map([
      ...main.map((m, i) => [m.id, spots[i]]),
      ...extra.map((m, i) => [m.id, boards.sides[i]]),
    ]);
  const lines = list
    .flatMap((m) => {
      // Relay's later missions depend on other contacts, but follow one another.
      const before = m.contacts ? [main[main.indexOf(m) - 1].id] : m.after.filter((x) => spot.has(x));
      return before.map((x) => {
        const [ax, ay] = spot.get(x),
          [bx, by] = spot.get(m.id),
          middle = (ax + bx) / 2;
        return (
          '<path d="M' +
          (ax === bx
            ? `${ax} ${ay}V${by}`
            : `${ax} ${ay}H${middle}V${by}H${bx}`) +
          '" class="' +
          (done(account, x) &&
          missionAt(account, "story:" + m.id).state !== "locked"
            ? "lit"
            : "") +
          '" vector-effect="non-scaling-stroke"/>'
        );
      });
    })
    .join("");
  return (
    '<div class="msBoard"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    lines +
    "</svg>" +
    list
      .map((m) => {
        const now = missionAt(account, "story:" + m.id),
          [x, y] = spot.get(m.id);
        return (
          '<div class="msCard ' +
          now.state +
          (calls(account, now) ? " calls" : "") +
          '" style="left:' +
          x +
          "%;top:" +
          y +
          '%">' +
          "<small>" +
          [
            m.path ? "Path " + m.path + " · " + (m.path === "A" ? "Hand in" : "Raid") : m.side && "Side mission",
            now.state !== "done" && askedBy(m) && '<span class="msTier ' + askedBy(m) + '">' + askText(askedBy(m)) + "</span>",
          ]
            .filter(Boolean)
            .join("<br>") +
          "</small>" +
          '<button data-mission="' +
          m.id +
          '" aria-pressed="' +
          (m.id === picked) +
          '"><b>' +
          m.title +
          "</b><span>" +
          (now.state === "locked" ? icon("lock") + lockText(m) : statusOf(now)) +
          "</span></button></div>"
        );
      })
      .join("") +
    "</div>"
  );
}
function contactScreen(account, id, picked) {
  const { name, job } = contacts[id],
    list = allOf(id),
    count = list.filter((m) => done(account, m.id)).length,
    [perkName, perkText] = contactPerks[id],
    owned = finished(account).includes(id);
  return (
    '<div class="msContact" style="' +
    tone(id) +
    '"><img class="room" src="' +
    room(id) +
    '" alt=""><aside><button class="msBack" data-page="story">All missions</button>' +
    portrait(id) +
    "<h2>" +
    name +
    "</h2><small>" +
    job +
    '</small><div class="msCount"><span class="xpBar"><i style="transform:scaleX(' +
    count / list.length +
    ')"></i></span>' +
    count +
    " of " +
    list.length +
    ' missions</div><div class="msPerk' +
    (owned ? " owned" : "") +
    '"><b>' +
    icon(owned ? "check" : "lock") +
    perkName +
    "</b><p>" +
    perkText +
    ". " +
    (owned ? "" : "Finish " + (id === "relay" ? "Last broadcast" : name + "’s last mission") + " to get it.") +
    "</p></div></aside>" +
    board(account, id, picked) +
    detail(account, missionAt(account, "story:" + picked)) +
    "</div>"
  );
}
const wait = (kind, now) => {
  const ms = turnEnds(kind, now),
    hours = Math.ceil(ms / 36e5);
  return "New in " + (hours > 48 ? Math.floor(hours / 24) + " days" : hours > 1 ? hours + " h" : waitText(ms));
};
function dailies(account, now) {
  return (
    '<section class="msDaily"><header><h3>Daily missions</h3><small>' +
    passText(account, "daily") + " · " + wait("daily", now) +
    "</small></header><ul>" +
    tasksOf(account, "daily")
      .map(
        (m) =>
          '<li class="' +
          m.state +
          (calls(account, m) ? " calls" : "") +
          '" style="' +
          tone(m.contact) +
          '">' +
          portrait(m.contact) +
          "<span><b>" +
          m.title +
          "</b><small>" +
          contacts[m.contact].name +
          " · " +
          m.goals.map((goal, i) => n(m.n[i]) + " / " + n(goal.n)).join(", ") +
          "</small></span>" +
          (m.state === "done"
            ? '<em class="msOk">' + icon("check") + "Done</em>"
            : actionOf(account, m, "msQuick") || "<em>+" + m.xp + " XP</em>") +
          "</li>",
      )
      .join("") +
    "</ul></section>"
  );
}
function weeklies(account, now) {
  return (
    '<div class="msWeekly"><p>' +
    wait("weekly", now) +
    " · Progress counts in raids and stays after death. " + passText(account, "weekly") + ".</p>" +
    tasksOf(account, "weekly")
      .map(
        (m) =>
          '<article class="' +
          m.state +
          '" style="' +
          tone(m.contact) +
          '"><header>' +
          portrait(m.contact) +
          "<div><h3>" +
          m.title +
          "</h3><small>" +
          contacts[m.contact].name +
          "</small></div></header>" +
          goals(account, m) +
          '<footer><p class="msPay">' +
          pay(m) +
          "</p>" +
          (m.state === "done"
            ? '<p class="msNote done">' + icon("check") + "Done</p>"
            : actionOf(account, m)) +
          "</footer></article>",
      )
      .join("") +
    "</div>"
  );
}

// The strip above the pages: the story missions in progress, free places and
// everything else that pays or takes items right now.
function strip(account) {
  const taken = takenNow(account).map((id) => missionAt(account, "story:" + id)),
    others = callsOf(account).filter((m) => m.kind !== "daily" && !taken.some((x) => x.key === m.key)),
    row = (m) =>
      '<li class="' +
      (calls(account, m) ? "calls" : "") +
      '" style="' +
      tone(m.contact) +
      '"><button class="msGo" ' +
      (m.kind === "story" ? 'data-open="' + m.contact + '" data-mission="' + m.id + '"' : 'data-page="weekly"') +
      ">" +
      portrait(m.contact) +
      "<span><b>" +
      m.title +
      "</b><small>" +
      (m.state === "ready"
        ? "Reward ready"
        : (m.kind === "weekly" ? "Weekly · " : "") +
          m.goals.map((goal, i) => n(m.n[i]) + " / " + n(goal.n)).join(", ")) +
      "</small></span></button>" +
      actionOf(account, m, "msQuick") +
      "</li>";
  return (
    '<section class="msNow"><h3>In progress<small>' +
    taken.length +
    " of " +
    takenLimit +
    " story missions</small></h3><ul>" +
    [...others.filter((m) => m.state === "ready"), ...taken, ...others.filter((m) => m.state !== "ready")].map(row).join("") +
    '<li class="empty">Free place. Choose a mission below.</li>'.repeat(freePlaces(account)) +
    "</ul></section>"
  );
}
// Swaps of the contacts, see swaps.js.
function swapPage(account, now) {
  const have = (id) => held(account, id);
  const side = (list, own) =>
    '<div class="msItems">' +
    Object.entries(list)
      .map(
        ([id, amount]) =>
          '<div class="' +
          items[id].grade +
          (own && have(id) >= amount ? " full" : "") +
          '" data-product="' +
          id +
          '"><i></i><b>' +
          items[id].name +
          "</b><span>" +
          (own ? have(id) + " / " + amount : "× " + amount) +
          "</span></div>",
      )
      .join("") +
    "</div>";
  return (
    '<div class="msWeekly msSwaps"><p>New offers in ' +
    waitText(swapsLeft(now)) +
    " · Each swap works once.</p>" +
    swapsAt(account, now)
      .offers.map((id) => {
        const { contact, from, to } = swaps[id],
          state = swapState(account, id);
        return (
          '<article class="' +
          state +
          '" style="' +
          tone(contact) +
          '"><header>' +
          portrait(contact) +
          "<div><h3>" +
          contacts[contact].name +
          "</h3><small>" +
          contacts[contact].job +
          "</small></div></header><h4>Takes from stash</h4>" +
          side(from, true) +
          "<h4>Gives you</h4>" +
          side(to) +
          "<footer>" +
          (state === "done"
            ? '<p class="msNote done">' + icon("check") + "Done</p>"
            : '<button class="primary" data-swap="' +
              id +
              '"' +
              (state === "open" ? ">Swap" : " disabled>" + (state === "full" ? "Stash full" : "Not enough items")) +
              "</button>") +
          "</footer></article>"
        );
      })
      .join("") +
    "</div>"
  );
}

// The last page stays open between visits. `changed` runs after a hand-in or a
// reward and gets what was paid, null for a hand-in, and the items of a swap.
const seen = { page: "story", contact: null, mission: null };
export function showMissions(root, account, { paint, changed, reset = false }) {
  if (reset) Object.assign(seen, { page: "story", contact: null });
  const choose = (contact, id) => {
    const list = missionsOf(contact).map((m) => missionAt(account, "story:" + m.id));
    seen.page = "contact";
    seen.contact = contact;
    seen.mission =
      id ??
      (list.find((m) => calls(account, m)) ??
        list.find((m) => m.state === "open") ??
        list.find((m) => m.state === "free") ??
        list.find((m) => m.state === "locked") ??
        list.at(-1)
      ).id;
  };
  function draw() {
    const now = Date.now(),
      field = root.querySelector(".msTree"),
      left = field?.scrollLeft ?? 0;
    const tabs = [
      ["story", "Story"],
      ["weekly", "Weekly"],
      ["swaps", "Swaps"],
    ];
    const waits = {
      weekly: tasksOf(account, "weekly").filter((m) => calls(account, m)).length,
      swaps: swapsAt(account, now).offers.filter((id) => swapState(account, id) === "open").length,
    };
    root.innerHTML =
      '<div class="missions">' +
      (seen.page === "contact"
        ? contactScreen(account, seen.contact, seen.mission)
        : '<img class="room" src="' +
          room("relay") +
          '" alt=""><header class="msHead"><h2>Missions</h2><div>' +
          tabs
            .map(
              ([id, label]) =>
                '<button data-page="' +
                id +
                '" aria-pressed="' +
                (seen.page === id) +
                '">' +
                label +
                (waits[id] ? "<em>" + waits[id] + "</em>" : "") +
                "</button>",
            )
            .join("") +
          "</div></header>" +
          strip(account) +
          (seen.page === "weekly"
            ? weeklies(account, now)
            : seen.page === "swaps"
              ? swapPage(account, now)
              : tree(account)) +
          dailies(account, now)) +
      "</div>";
    if (left) root.querySelector(".msTree")?.scrollTo(left, 0);
    paint(root);
  }
  function act(button) {
    const { page, open, mission, hand, collect: pick, take, leave, swap } = button.dataset;
    if (page) seen.page = page;
    else if (open) choose(open, mission);
    else if (mission) seen.mission = mission;
    else if (hand) {
      if (!handIn(account, hand)) return;
      changed(null);
    } else if (take || leave) {
      if (!(take ? takeMission(account, take) : leaveMission(account, leave))) return;
      changed(null);
    } else if (swap) {
      const got = takeSwap(account, swap, Date.now());
      if (got) changed(null, swapItems(swaps[swap].to));
    } else if (pick) {
      const paid = collect(account, pick);
      if (!paid) return;
      // The next open mission of the contact takes the place of this one.
      if (seen.page === "contact") choose(seen.contact);
      draw();
      return changed(paid);
    } else return;
    draw();
    root
      .querySelector(
        mission && !open ? '[data-mission="' + mission + '"]' : ".primary, [aria-pressed=true]",
      )
      ?.focus({ preventScroll: true });
  }
  root.firstChild?.remove?.();
  draw();
  return {
    act,
    draw,
    // Escape leaves a contact first.
    back() {
      if (seen.page !== "contact") return false;
      seen.page = "story";
      draw();
      return true;
    },
  };
}

// The panel beside the character in the menu.
let dailyShown = "";
export function showDaily(account, panel, now = Date.now()) {
  const list = tasksOf(account, "daily");
  const html =
    "<header><h2>Daily missions</h2><small>" +
    wait("daily", now) +
    "</small></header>" +
    list
      .map((m) => {
        const goal = m.goals[0];
        return (
          '<button data-tab="missions" class="' +
          m.state +
          '"><span><b>' +
          m.title +
          "</b><em>" +
          (m.state === "done" ? "Done" : m.state === "ready" ? "Reward ready" : "+" + m.xp + " XP") +
          '</em></span><span class="xpBar"><i style="transform:scaleX(' +
          share(m) +
          ')"></i></span><small>' +
          n(m.n[0]) +
          "/" +
          n(goal.n) +
          "</small></button>"
        );
      })
      .join("");
  if (dailyShown !== html) panel.innerHTML = dailyShown = html;
}

// Missions that moved in a raid, for the end screens. `moved` holds their keys.
export function missionReport(account, moved) {
  if (!moved.size) return "";
  const list = [...moved]
    .map((key) => missionAt(account, key))
    .sort((a, b) => (b.state === "ready") - (a.state === "ready"));
  const shown = list.slice(0, 4);
  return (
    '<section class="msReport" aria-label="Missions">' +
    shown
      .map(
        (m) =>
          '<span class="' +
          m.state +
          '"><b>' +
          m.title +
          "</b><em>" +
          (m.state === "ready"
            ? icon("check") + "Reward ready"
            : m.goals
                .map((goal, i) => n(m.n[i]) + " / " + n(goal.n))
                .join(", ")) +
          "</em></span>",
      )
      .join("") +
    (list.length > shown.length
      ? "<small>+" + (list.length - shown.length) + " more</small>"
      : "") +
    "</section>"
  );
}
