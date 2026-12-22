import { group } from "./art.js";
import { placeProp } from "./assets/props.js";

export function placeFreight(
  parent,
  { model, x, y, z, length, alongZ, reverse, color, width, angle = 0 },
) {
  const node = group(parent, x, y, z);
  if (alongZ) node.rotation.y = Math.PI / 2;
  if (reverse) node.rotation.y = Math.PI;
  node.rotation.y += angle;
  if (model === "woodCrate") return placeProp(node, model);
  if (model === "Gangway") node.scale.z = length / 4;
  else if (model === "Sandbags") node.scale.x = width / 2.16;
  else if (length) node.scale.x = length / 8;
  return placeProp(node, "freight", model, color);
}
