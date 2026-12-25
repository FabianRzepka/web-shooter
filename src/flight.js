// Use Earth gravity for projectile arcs while keeping short-range sight compensation.
import { arms } from "./rules.js";
export const projectileRange = 170;
export const fullDamageRange = (type) =>
  type === 2 ? projectileRange : (arms[type]?.fullRange ?? 25);
const profiles = arms.map((g) => ({ pace: g.pace, fall: 9.81 }));
// `gun` carries what handguard modules change, see weapon() in rules.js.
export function projectile(type, position, direction, power, gun) {
  const { fall } = profiles[type],
    pace = gun?.pace ?? profiles[type].pace;
  return {
    type,
    position: position.clone(),
    velocity: direction.clone().normalize().multiplyScalar(pace),
    power,
    reach: gun?.reach ?? 1,
    fall,
    travelled: 0,
    range: projectileRange,
  };
}
// Use the camera's aim point without moving the spawn point through nearby scenery.
// A partial arc correction keeps short and medium-range hits near the marker.
export function aimedShot(type, origin, point, power, gun) {
  const delta = point.clone().sub(origin);
  const { fall } = profiles[type],
    pace = gun?.pace ?? profiles[type].pace;
  const duration = Math.min(delta.length(), 42) / pace;
  delta.y += 0.5 * fall * duration * duration;
  return projectile(type, origin, delta, power, gun);
}
// The camera stands beside the gun, so a round that meets the sight line only at
// the target can hit things next to it on the way. Through a scope the round
// joins the sight line this many metres past the muzzle and stays on it.
export const joinDistance = 6;
// `direction` is a unit vector from the eye, `range` the distance to what it
// meets. `clear(from, direction, length)` tells if the way to the line is free.
// Returns null when the target or cover is nearer, for a shot from the muzzle.
export function scopedShot(type, origin, eye, direction, range, power, gun, clear) {
  const along = origin.clone().sub(eye).dot(direction) + joinDistance;
  if (range <= along) return null;
  const start = eye.clone().addScaledVector(direction, along),
    way = start.clone().sub(origin),
    length = way.length();
  if (!clear(origin, way.normalize(), length)) return null;
  const point = eye.clone().addScaledVector(direction, range);
  const shot = aimedShot(type, start, point, power, gun);
  shot.travelled = length;
  shot.range -= length;
  return shot;
}
// Sweep the entire segment so thin objects are still hit between rendered frames.
export function advance(shot, dt, trace) {
  const delta = shot.velocity.clone().multiplyScalar(dt);
  delta.y -= shot.fall * dt * dt * 0.5;
  shot.velocity.y -= shot.fall * dt;
  const length = Math.min(delta.length(), shot.range);
  delta.normalize();
  const event = trace(shot.position, delta, length);
  shot.position.addScaledVector(delta, event.dist);
  shot.range -= event.dist;
  shot.travelled = (shot.travelled ?? 0) + event.dist;
  return { ...event, done: event.contact || shot.range < 0.0001 };
}
export function zoneDamage(power, zone, distance = 0, type = 0, reach = 1) {
  distance /= reach;
  const limit = fullDamageRange(type),
    { drop60 = 0.7, drop100 = 0.5 } = arms[type] ?? {};
  const drop =
    distance <= limit + 1e-6
      ? 1
      : // Only a sniper rifle with a shorter reach gets here.
        limit > 60
        ? Math.max(drop100, 1 - ((1 - drop100) * (distance - limit)) / 100)
        : distance <= 60
          ? 1 - ((1 - drop60) * (distance - limit)) / (60 - limit)
          : Math.max(
              drop100,
              drop60 - ((drop60 - drop100) * (distance - 60)) / 40,
            );
  const legMultiplier = arms[type]?.penetration
    ? 0.8
    : arms[type]?.auto
      ? 0.4
      : 0.5;
  return Math.round(power * drop * (zone === "legs" ? legMultiplier : 1));
}
