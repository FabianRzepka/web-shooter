// Use Earth gravity for projectile arcs while keeping short-range sight compensation.
import { arms } from "./rules.js";
const profiles = arms.map((g) => ({ pace: g.pace, fall: 9.81 }));
export function projectile(type, position, direction, power) {
  const { pace, fall } = profiles[type];
  return {
    type,
    position: position.clone(),
    velocity: direction.clone().normalize().multiplyScalar(pace),
    power,
    fall,
    travelled: 0,
    range: 170,
  };
}
// Use the camera's aim point without moving the spawn point through nearby scenery.
// A partial arc correction keeps short and medium-range hits near the marker.
export function aimedShot(type, origin, point, power) {
  const delta = point.clone().sub(origin);
  const { pace, fall } = profiles[type];
  const duration = Math.min(delta.length(), 42) / pace;
  delta.y += 0.5 * fall * duration * duration;
  return projectile(type, origin, delta, power);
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
export function zoneDamage(power, zone, distance = 0, type = 0) {
  const drop =
    type === 2 || distance <= 25
      ? 1
      : distance <= 60
        ? 1 - (0.3 * (distance - 25)) / 35
        : Math.max(0.5, 0.7 - (0.2 * (distance - 60)) / 40);
  const legMultiplier = arms[type]?.penetration
    ? 0.8
    : arms[type]?.auto
      ? 0.5
      : 0.6;
  return Math.round(power * drop * (zone === "legs" ? legMultiplier : 1));
}
