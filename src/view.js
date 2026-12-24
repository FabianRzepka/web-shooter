import { MathUtils } from "three";

const { degToRad, radToDeg, clamp, damp } = MathUtils;

// The setting is the horizontal angle on a 16:9 screen. The vertical angle
// stays the same on other screens, so a wider one only adds to the sides.
export function hipFov(setting) {
  return radToDeg(2 * Math.atan((Math.tan(degToRad(setting) / 2) * 9) / 16));
}
// Vertical angles before the sight's own zoom. They do not follow the setting,
// so a sight magnifies the same for every player.
const sightFov = 46;
const lensFov = 56;
export function viewFov({ setting, running, ads, zoom, lens }) {
  const wide = hipFov(setting) + running * 3.1;
  const near = (lens ? lensFov : sightFov) / zoom;
  return wide / (1 + ads * (wide / near - 1));
}

// Distance behind the player and offset to the side, in metres. Aiming brings
// the camera nearer and further out to the side, so that the turned body and the
// gun show. The magnification of the world does not depend on it.
export function boom(ads, steep, aspect) {
  return {
    back: 2.9 - 1.1 * ads,
    side: Math.min(0.5, aspect * 0.34) * (1 + 0.28 * ads) * (1 - 0.29 * steep),
  };
}

// Free look. The player keeps the direction while the camera turns.
const reach = degToRad(100);
export const lookState = () => ({ yaw: 0, turn: 0, active: false });
export function turnLook(look, by) {
  look.yaw = clamp(look.yaw + by, -reach, reach);
}
// Returns the angle to add to the player's heading. Aiming and firing turn the
// player to the camera, letting go of the key brings the camera back.
export function stepLook(look, dt, { held, engaging }) {
  look.turn = damp(look.turn, 0, 18, dt);
  if (engaging) {
    const by = look.yaw;
    look.active = false;
    look.yaw = 0;
    // The body follows within a few frames while the weapon comes up.
    look.turn -= by;
    return by;
  }
  look.active = held;
  if (!look.active) {
    look.yaw = damp(look.yaw, 0, 12, dt);
    if (Math.abs(look.yaw) < 0.001) look.yaw = 0;
  }
  return 0;
}
