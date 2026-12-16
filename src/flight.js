// Abstract units for the three fictional game profiles.
const profiles = [
  { pace: 166, fall: 12 },
  { pace: 98, fall: 16 },
  { pace: 212, fall: 11 },
];
export function projectile(type, position, direction, power) {
  const { pace, fall } = profiles[type];
  return {
    position: position.clone(),
    velocity: direction.clone().normalize().multiplyScalar(pace),
    power,
    fall,
    range: 114,
  };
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
  return { ...event, done: event.contact || shot.range < 0.0001 };
}
export function zoneDamage(power, zone) {
  return Math.round(
    power * (zone === "helmet" ? 1.55 : zone === "vest" ? 0.92 : 0.8),
  );
}
