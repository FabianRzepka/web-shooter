// Store a press across the landing frame and briefly allow jumping off ledges.
export function jumpState() {
  return { grounded: true, grace: 0.105, pending: 0, landing: 0 };
}
export function queueJump(j) {
  j.pending = 0.155;
}
export function vertical(j, y, v, dt, floor) {
  if (j.pending > 0 && (j.grounded || j.grace > 0)) {
    v = 7.13;
    j.grace = j.pending = 0;
    j.grounded = false;
  }
  j.grace = Math.max(0, j.grace - dt);
  j.pending = Math.max(0, j.pending - dt);
  j.landing = Math.max(0, j.landing - dt * 5);
  v -= 18 * dt;
  y += v * dt;
  if (v <= 0 && y <= floor) {
    if (!j.grounded) j.landing = Math.min(1, -v / 6);
    y = floor;
    v = 0;
    j.grace = 0.105;
    j.grounded = true;
  } else j.grounded = false;
  return { y, v };
}
export function edgeTurn(pixel, extent) {
  const width = Math.min(34, extent * 0.045);
  const distance = Math.min(pixel, extent - 1 - pixel);
  const amount = Math.max(0, Math.min(1, 1 - distance / width));
  return Math.sign(pixel - extent * 0.5) * amount * amount;
}
