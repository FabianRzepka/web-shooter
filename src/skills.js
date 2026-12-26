// The skill tree and the perks of the contacts. Both end up as numbers in
// `p.perks`, which the rules read in raids. TDM and the firing range use an
// operator without perks. No DOM here.
import { progress } from "./ranks.js";
import { finished } from "./missions.js";
import { perk } from "./rules.js";
import { decor } from "./decor.js";
import { boostOf } from "./training.js";

export const resetPrice = 50000;
export const branches = ["Survival", "Mobility", "Scavenger"];
// Steps: 0 opens the branch, 1 needs it, 2 is a fork after two skills and 3
// closes the branch after four.
const needed = [0, 1, 2, 4];
const skill = (branch, step, name, text, perks) => ({
  id: name,
  branch,
  step,
  name,
  text,
  perks,
});
export const skills = [
  skill(0, 0, "Calm hands", "Heal 10% faster", { care: 0.9 }),
  skill(0, 1, "Field walk", "Walk faster while healing", { careWalk: 0.4 }),
  skill(0, 1, "Thick skin", "Bleeding drains slower", { bleed: 1.5 }),
  skill(0, 2, "Plate carrier", "Plates go in 15% faster", { plate: 0.85 }),
  skill(0, 2, "Deep pouch", "5 supplies per quick slot", { quick: 5 }),
  skill(0, 3, "Field kit", "Medkits also stop bleeding", { stopBleed: true }),
  skill(1, 0, "Deep breath", "Stamina returns sooner", { recovery: 0.75 }),
  skill(1, 1, "Second lung", "Stamina returns 10% faster", { regen: 1.1 }),
  skill(1, 1, "Quick draw", "Swap weapons 10% faster", { swap: 0.9 }),
  skill(1, 2, "Runner", "Sprinting costs 8% less", { sprint: 0.92 }),
  skill(1, 2, "Mule", "Carry 4 kg more at full speed", { kg: 22 }),
  skill(1, 3, "Second wind", "Sprint again at half the wait", { restart: 15 }),
  skill(2, 0, "Scrounger", "Some containers hold one more item", { extra: 0.1 }),
  skill(2, 1, "Light fingers", "Search big gear faster", { bigSearch: 0.7 }),
  skill(2, 1, "Mag work", "Handle magazines twice as fast", { magazines: 0.5 }),
  skill(2, 2, "Big pockets", "3 more pockets", { pockets: 6 }),
  skill(2, 2, "Extra shelf", "18 more stash cells", {}),
  skill(2, 3, "Locksmith", "Some keys and cards are not used up", { keep: 0.25 }),
];
const byId = new Map(skills.map((s) => [s.id, s]));
export const contactPerks = {
  relay: ["Good ears", "Search containers in 85% of the time", { search: 0.85 }],
  stitch: ["Field medicine", "Bandages heal 24, medkits heal 60", { bandage: 24, med: 60 }],
  broker: ["Better prices", "Gear sells for 12% of its price instead of 10%", { buyback: 0.12 }],
  volt: ["Fast locks", "Raid crates in the base open in 8 and 12 minutes", { crates: 0.8 }],
  barrel: ["Oiled action", "Reload in 94% of the time", { load: 0.94 }],
  hound: ["Long legs", "115 stamina instead of 100", { stamina: 115 }],
};

const learned = (account) => account.skills ?? [];
export const spent = (account, branch) =>
  learned(account).filter((id) => branch == null || byId.get(id).branch === branch)
    .length;
export const freePoints = (account) =>
  progress(account.xp).points - spent(account);
// "learned", "open", "points" when only a free point is missing, "closed" for
// the other side of a fork, or "locked".
export function skillState(account, id) {
  const { branch, step } = byId.get(id),
    mine = learned(account);
  if (mine.includes(id)) return "learned";
  if (
    step === 2 &&
    skills.some((s) => s.branch === branch && s.step === 2 && mine.includes(s.id))
  )
    return "closed";
  if (spent(account, branch) < needed[step]) return "locked";
  return freePoints(account) > 0 ? "open" : "points";
}
export function learn(account, id) {
  if (!byId.has(id) || skillState(account, id) !== "open") return false;
  account.skills.push(id);
  return true;
}
export function resetSkills(account) {
  if (!learned(account).length || account.credits < resetPrice) return false;
  account.credits -= resetPrice;
  account.skills = [];
  return true;
}
// Skills that got another name keep their place in a saved tree.
const renamed = {
  "Mission sense": "Scrounger",
  Appraiser: "Mag work",
  "Night shift": "Big pockets",
  "Safe pocket": "Locksmith",
};
// Replay the saved list, so a changed tree never leaves an impossible set.
export function readSkills(saved, xp) {
  const trial = { xp, skills: [] };
  if (Array.isArray(saved)) for (const id of saved) learn(trial, renamed[id] ?? id);
  return trial.skills;
}
export function perksOf(account) {
  const perks = Object.assign(
    {},
    ...learned(account).map((id) => byId.get(id).perks),
    ...finished(account).map((id) => contactPerks[id][2]),
  );
  // The gym and the last set in it add to what skills and contacts give.
  if (account.base?.decor?.includes("gym"))
    for (const bonus of [decor.gym.bonus, boostOf(account) ?? {}])
      for (const [name, more] of Object.entries(bonus)) perks[name] = perk({ perks }, name) + more;
  return perks;
}
