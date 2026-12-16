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
    travelled:0,range:154,
  };
}
// Use the camera's aim point without moving the spawn point through nearby scenery.
// A partial arc correction keeps short and medium-range hits near the marker.
export function aimedShot(type,origin,point,power){
 const delta=point.clone().sub(origin);
 const {pace,fall}=profiles[type];
 const duration=Math.min(delta.length(),42)/pace;
 delta.y+=.5*fall*duration*duration;
 return projectile(type,origin,delta,power);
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
  shot.range -= event.dist;shot.travelled=(shot.travelled??0)+event.dist;
  return { ...event, done: event.contact || shot.range < 0.0001 };
}
export function zoneDamage(power, zone) {
  return Math.round(
    power * (zone === "helmet" ? 1.55 : zone === "vest" ? 0.92 : 0.8),
  );
}
