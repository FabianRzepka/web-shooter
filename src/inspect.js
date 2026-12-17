import { arms } from "./rules.js";
import { thumbnails } from "./thumbnails.js";
import { rifle } from "./models.js";
import { Group } from "three";

// Detached preview models keep loadout changes out of the game scene.
export function studio(renderer, actor) {
  const rig = new Group();
  return thumbnails(
    renderer,
    actor,
    arms.map((_, i) => rifle(rig, i)),
  );
}
