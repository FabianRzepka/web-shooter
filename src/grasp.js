import { Matrix4, Quaternion, Vector3 as V } from "three";

// Hand shapes modelled in weapon units. "wrist" is where the forearm meets the
// hand, relative to the anchor the shape is held at. "side" is the hand the
// mesh was modelled for: the other one draws it mirrored.
export const shapes = {
  trigger: { side: 1, wrist: new V(0.0348, -0.1259, 0.1301) },
  cup: { side: -1, wrist: new V(-0.0828, -0.142, 0.0968) },
  guard: { side: -1, wrist: new V(-0.0679, -0.0593, 0.0847) },
  wrap: { side: -1, wrist: new V(-0.0497, -0.0346, 0.115) },
};
// Gloves look a little larger than the bare hand they were fitted for.
export const bulk = 1.05;
// The glove cuff ends this far before the end of the lower arm.
const cuff = 0.085;

// Distance from the support socket down to the handguard's lower face, and its
// width compared with the modelled hand. The bolt-action has a wider forend.
const forends = { 2: { drop: 0.022, width: 1.16 } };
const forend = { drop: 0.036, width: 1 };

export function showHand({ forms }, name) {
  for (const id in forms) forms[id].visible = id === name;
}

// Where the support hand holds the weapon, in weapon units.
export function supportGrip(sockets, index, pistol, mount, out) {
  if (pistol) {
    out.set(0, 0, 0);
    return "cup";
  }
  if (mount === "grip") {
    out.copy(sockets.Grip);
    out.y -= 0.066;
    out.z -= 0.003;
    return "wrap";
  }
  out.copy(sockets.LeftHand);
  out.y += (forends[index] ?? forend).drop;
  return "guard";
}

const wrist = new V(),
  along = new V(),
  inverse = new Matrix4(),
  place = new Matrix4(),
  offset = new V(),
  size = new V(),
  still = new Quaternion();

// Solve the arm so that the cuff ends at the wrist of a hand fixed to the gun,
// then pin the hand to the weapon instead of the forearm.
export function grasp(limb, side, name, anchor, hold, index, solve) {
  const shape = shapes[name];
  const mirror = side === shape.side ? 1 : -1;
  const width = name === "guard" ? (forends[index] ?? forend).width : 1;
  showHand(limb.hand, name);
  wrist.copy(shape.wrist);
  wrist.x *= mirror;
  wrist
    .multiplyScalar(bulk)
    .add(anchor)
    .multiplyScalar(hold.scale.x)
    .applyQuaternion(hold.quaternion)
    .add(hold.position);
  // The elbow moves very little between passes, two are enough.
  along.copy(wrist).sub(limb.upper.position).normalize();
  for (let pass = 0; pass < 2; pass++) {
    solve(offset.copy(wrist).addScaledVector(along, cuff), pass === 1);
    along.copy(wrist).sub(limb.lower.position).normalize();
  }
  limb.lower.updateMatrix();
  hold.updateMatrix();
  inverse.copy(limb.lower.matrix).invert();
  place.compose(anchor, still, size.set(mirror * width * bulk, bulk, bulk));
  const form = limb.hand.forms[name];
  form.matrixAutoUpdate = false;
  form.matrix.copy(inverse).multiply(hold.matrix).multiply(place);
  form.matrixWorldNeedsUpdate = true;
}
