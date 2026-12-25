import { setWall } from "./collision.js";

// Doors that are either a wall or an open way. Movement, bullets, sight and
// the camera read the wall itself. Bot routes and ragdolls keep copies of the
// walls, so they are told through watch() when a door moves during a raid.
export function doorSet(entries) {
  const doors = new Map(),
    watchers = [];
  for (const { id, wall, show } of entries)
    doors.set(id, { wall, show, shut: true });
  function place(id, shut) {
    const door = doors.get(id);
    door.shut = shut;
    setWall(door.wall, shut);
    door.show?.(shut);
  }
  return {
    isShut: (id) => doors.get(id).shut,
    // Before a raid: shut one door and open the others. The caller refreshes
    // routes and ragdolls once for all changes of the new raid.
    seal(sealed) {
      for (const id of doors.keys()) place(id, id === sealed);
    },
    // During a raid.
    set(id, shut) {
      if (doors.get(id).shut === shut) return;
      place(id, shut);
      for (const refresh of watchers) refresh();
    },
    watch: (refresh) => watchers.push(refresh),
  };
}
