// Run with node scripts/balance.mjs to print the current balance tables.
import { arms, fresh, hurt, items, itemInfo } from "../src/rules.js";
import { zoneDamage } from "../src/flight.js";
import { testKits } from "../src/targets.js";

const line = console.log;
function table(header, rows) {
  for (const cells of [header, header.map(() => "---"), ...rows])
    line("| " + cells.join(" | ") + " |");
  line("");
}
const kits = [{}, ...testKits];
function target(kit) {
  return { ...fresh(), worn: { ...kit } };
}
function series(i, zone, kit, distance = 10) {
  const gun = arms[i],
    p = target(kit);
  let hits = 0,
    seconds = 0;
  while (p.hp > 0) {
    if (hits)
      seconds +=
        hits % gun.capacity === 0 ? Math.max(gun.load, gun.delay) : gun.delay;
    hurt(p, zoneDamage(gun.power, zone, distance, i), zone, i);
    hits++;
  }
  return hits + " / " + Math.round(seconds * 1000);
}
line("# Balans walki\n");
line(
  "Cel ma 100 HP i pełny zestaw danego poziomu. W tabelach TTK każda para oznacza liczbę trafień i czas w ms od pierwszego trafienia. Zakładam maksymalne tempo ognia, natychmiastowe przeładowanie po opróżnieniu magazynka i brak pudeł. Wyniki w grze zależą też od celności, ruchu i kroku symulacji.\n",
);
table(
  [
    "Broń",
    "Obrażenia do 25 m",
    "Strz./min",
    "Rozrzut początkowy / przyrost / limit (°)",
    "Magazynek",
    "Przeładowanie (s)",
    "Pocisk (m/s)",
    "Tułów 60 / 100 m",
  ],
  arms.map((g, i) => [
    g.name,
    g.power,
    g.rpm,
    [g.spread, g.bloom, g.max]
      .map((a) => +((a * 180) / Math.PI).toFixed(2))
      .join(" / "),
    g.capacity,
    +g.load.toFixed(2),
    g.pace,
    [60, 100].map((d) => zoneDamage(g.power, "body", d, i)).join(" / "),
  ]),
);
table(
  [
    "Hełm",
    "HP",
    "Redukcja bonusu",
    "Cena (cr)",
    "Kamizelka",
    "Płyty",
    "Cena (cr)",
  ],
  testKits.map(({ helmet, vest }) => [
    items[helmet].name,
    items[helmet].hp,
    items[helmet].reduction + "%",
    itemInfo(helmet).price,
    items[vest].name,
    items[vest].plates,
    itemInfo(vest).price,
  ]),
);
line(
  "Jedna płyta pochłania jedno zwykłe trafienie w tułów. Kamizelka traci 5 punktów procentowych za każdą zużytą płytę. Ridge niszczy wszystkie płyty i zadaje 65 obrażeń przez jedną albo 63 przez dwie lub trzy. Strzał Ridge w głowę przeżyje przy 100 HP jedynie cel w K-3 powyżej 50% stanu.\n",
);
for (const zone of ["body", "head", "legs"]) {
  line("## " + { body: "Tułów", head: "Głowa", legs: "Nogi" }[zone] + "\n");
  table(
    ["Broń", "Dystans", "Bez ochrony", "Poziom 1", "Poziom 2", "Poziom 3"],
    arms.flatMap((g, i) =>
      [10, 60, 100].map((d) => [
        g.name,
        d + " m",
        ...kits.map((k) => series(i, zone, k, d)),
      ]),
    ),
  );
}

// Scenario estimate mirroring botStep and hurtPlayer, not live telemetry.
let seed = 47;
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function botTrial(n, kit) {
  const p = target(kit);
  const next = Array.from({ length: n }, () => 0.4 + random() * 0.4);
  let first, t;
  while (p.hp > 0) {
    t = Math.min(...next);
    next[next.indexOf(t)] += 1.17 + random() * 0.68;
    if (random() >= Math.min(0.8, 0.24 + 0.055 * t)) continue;
    first ??= t;
    const zone = random() < 0.22 ? "head" : "body";
    hurt(p, 7 + Math.floor(4 * random()), zone);
  }
  return t - first;
}
line("## Czas na reakcję\n");
line(
  "Na 10 m karabiny przy pełnej ciężkiej kamizelce dzieli tylko 20 ms. Dla przykładowego opóźnienia reakcji 250 ms po pierwszym trafieniu zostaje 450 ms (Spark) lub 470 ms (Ember). Z miejsca przy natychmiastowym sprincie po tej reakcji to około 2,3–2,5 m na płaskim terenie. Założenie 250 ms służy wyłącznie do porównania. Płyta wymaga 1,6 s, apteczka 3 s. Najpierw trzeba schować się za osłoną.\n",
);
line(
  "Karabiny zadają 50% obrażeń w nogi, Kite 60%, a Ridge 80%. Na 10 m trafienia w nogi wymagają 9 strzałów ze Sparka i 7 z Embera. W tułów z trzema płytami potrzeba odpowiednio 8 i 7. Od 0 do 100 m w teście co 10 cm serie w nogi nie zabijają szybciej niż serie w ciężką kamizelkę.\n",
);
line(
  "Do 25 m Spark wymaga kolejno 3, 4 i 5 trafień w K-1, K-2 i K-3, a Ember 2, 3 i 4. K-1 zmniejsza obrażenia, lecz na tym dystansie nie wydłuża idealnej serii względem odkrytej głowy. Po spadku obrażeń progi mogą się pokrywać. Na przykład na 35 m Ember wymaga 3 trafień zarówno w K-1, jak i K-2. Przy strzelaniu seriami Ember traci celność szybciej, zwłaszcza po trzecim pocisku.\n",
);
line("## Ostrzał botów w rajdzie\n");
line(
  "Mediana TTK w sekundach dla 10 000 prób na wariant. Model zakłada ciągły ostrzał z 15 m, wspólny początek walki, nieruchomy cel, brak osłon, leczenia i odpowiedzi ogniem. Używa rozkładów celności, obrażeń i odstępów między strzałami AI. Pomija fizykę pocisków i ruch botów. To symulacja, bez pomiarów graczy.\n",
);
table(
  ["Boty", "Bez ochrony", "Poziom 1", "Poziom 2", "Poziom 3"],
  [1, 3, 6].map((n) => [
    n,
    ...kits.map((k) =>
      Array.from({ length: 10000 }, () => botTrial(n, k))
        .sort((a, b) => a - b)[5000]
        .toFixed(2),
    ),
  ]),
);
