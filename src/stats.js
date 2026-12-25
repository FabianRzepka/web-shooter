// Lifetime numbers of an operator for the computer in the base. Raids and
// finished team deathmatches count, the firing range does not. No DOM here.
const fields = [
  "raids",
  "extracted",
  "kills",
  "raiders",
  "heads",
  "searched",
  "shots",
  "hits",
  "hauled",
  "best",
  "seconds",
  "streak",
  "longest",
  "matches",
  "matchWins",
  "matchKills",
];
export const readStats = (saved) =>
  Object.fromEntries(
    fields.map((key) => {
      const n = Math.round(saved?.[key]);
      return [key, n > 0 && Number.isSafeInteger(n) ? n : 0];
    }),
  );
export const newStats = () => readStats();

// What happened during a raid. The mission system sends the same events.
export function countEvent({ stats }, { on, raider, head }) {
  if (on === "kill") {
    stats.kills++;
    stats.raiders += !!raider;
    stats.heads += !!head;
  } else if (on === "search") stats.searched++;
}
// `raid` holds the seconds, the shots and hits, and the worth of what came out.
export function countRaid({ stats }, won, { seconds = 0, shots = 0, hits = 0, worth = 0 } = {}) {
  stats.raids++;
  stats.seconds += Math.round(seconds);
  stats.shots += shots;
  stats.hits += hits;
  if (!won) {
    stats.streak = 0;
    return;
  }
  stats.extracted++;
  stats.streak++;
  stats.longest = Math.max(stats.longest, stats.streak);
  stats.hauled += Math.round(worth);
  stats.best = Math.max(stats.best, Math.round(worth));
}
export function countMatch({ stats }, won, kills) {
  stats.matches++;
  stats.matchWins += !!won;
  stats.matchKills += kills;
}
// 0 to 100, or null before there is anything to count.
export const share = (part, all) => (all ? Math.round((100 * part) / all) : null);
