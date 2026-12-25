import { restHiddenParts } from "./detail.js";
import { fieldCare } from "./fieldCare.js";
import { knifeModel } from "./knife.js";
import { fabricNormals, indexOperator } from "./operatorBuffers.js";
import { canvas, fleece, uniformDye } from "./uniform.js";
import { gloveGeometry, playerPart, patrolBody } from "./assets/operator.js";
import { equipment } from "./assets/props.js";
import { FISTS, arms as weapons, items } from "./rules.js";
import { bendWrist, fitHand, raisedArm, sleeveBones } from "./tailoring.js";
import {
  girth,
  grasp,
  handModel,
  magazineGrip,
  metres,
  showHand,
  slim,
  supportGrip,
  triggerGrip,
} from "./grasp.js";
import { helmetBadge, packBadge, shoulderBadge } from "./patches.js";
import { wornLens } from "./outfit.js";
import { valuableModel } from "./valuables.js";
import { fitPelvis, placeLeg, terrainDrop } from "./legIK.js";
import { bindSeat, bindWaist, camoPrint, collarRim, plates, pressedJacket, straps, wearOver } from "./waist.js";
import { leapPose } from "./leap.js";
import { lobPose, newLob } from "./lob.js";
import { stepOnStairs } from "./stairs.js";
import { footwork } from "./footwork.js";
import { magazineMotion } from "./magazine.js";
import {
  footCycle,
  carryWeight,
  newGait,
  reloadPose,
  boltPose,
  shotPose,
  stepLength,
  supportFraction,
} from "./movement.js";
import * as T from "three";
import { V, box, group, bake, pi, blob } from "./art.js";
import { jacketFabric, knitted } from "./art.js";
import { rifle } from "./models.js";
// Shoulder and joint lengths of an arm. The player's are in metres, those of the
// bots in chest space.
// free: how far the hand reaches before the shoulder follows it.
const playerArm = {
    socket: [0.16, 0.404, 0.028],
    bones: [0.2477, 0.3],
    free: 0.526,
    space: metres,
  },
  botArm = {
    socket: [0.224, 0.441, -0.017],
    bones: [0.307, 0.307],
    free: 0.59,
    space: new V(1, 1, 1),
  };
const sides = [-1, 1];
// The player's neck is shorter than that of the bots.
const playerHead = 0.65;

// The player's elbows stand 20 to 30 degrees off the ribs whenever a gun is in
// the hands. A forearm in line with the grip keeps the wrist straight. Shares
// of the stances: trigger and support elbow out, then both elbows forward.
const rifleElbows = {
  held: [0.62, 0.5, 0.1, 0.2],
  aim: [0.5, 1.25, 0.2, 0.2],
  sprint: [0.72, 1.17, 0.18, -0.18],
  walk: [0.08, 0.58, 0.16, 0.17],
  lowered: [0, 0.9, 0, 0],
  fire: [0.66, -0.35, 0.02, -0.15],
  rest: [0.65, 0.85, 0.05, 0.02],
};
const pistolElbows = {
  held: [0.62, 0.5, 0.1, 0.2],
  aim: [-0.4, -0.3, 0.2, 0.2],
  sprint: [0.5, 1.3, -0.1, -0.1],
  walk: [0.15, 1.2, 0, -0.15],
  lowered: [0.5, 0.9, 0, 0],
  fire: [0, 0, 0, 0],
  rest: [0.4, 0.4, 0, -0.05],
};
// Seconds until raised fists go down again.
const guardHold = 4;
// The knife in the frame of the fist glove, in metres: the handle runs through
// the hand and the blade leaves it on the side of the thumb.
const knifeGrip = {
  at: [0.008, -0.302, 0.026],
  turn: [Math.PI / 2, -0.55, -Math.PI / 2],
};
// The grenade in the same frame. The fuse and the ring stand out over the
// thumb, where the camera behind the player sees them.
const fragGrip = { at: [0.05, -0.345, 0.04], turn: [0.5, 0, -Math.PI / 2], size: 0.125 };
const elbows = [0, 0, 0, 0];
function settleElbows(table, stances) {
  elbows.fill(0);
  for (const name in stances)
    for (let i = 0; i < 4; i++) elbows[i] += table[name][i] * stances[name];
}
function headModel(parent, isBot) {
  const head = group(parent, 0, isBot ? 0.69 : playerHead, -0.045);
  if (isBot) head.scale.set(0.81, 0.727, 0.82);
  else head.scale.set(0.792, 0.667, 0.787);
  let fitHood;
  if (!isBot) {
    const face = group(head);
    playerPart(face, "face");
    const hood = playerPart(head, "mask");
    const geo = hood.geometry,
      pos = geo.attributes.position;
    hood.material = knitted(geo, 48);
    const bind = pos.clone(),
      neck = neckJoint(parent, head);
    // Only the neck bends. Its rings stay in the collar while the head turns and
    // leans. The jaw and everything above it are as rigid as a helmet.
    const weights = [1, 0.7, 0.35];
    fitHood = (rim) => {
      if (rim) neck.rim = rim;
      if (!neck.solve() && !rim) return;
      for (let i = 0; i < weights.length * 48; i++)
        neck.bend(i, bind, weights[Math.floor(i / 48)], pos);
      pos.needsUpdate = true;
      fabricNormals(geo);
    };
    fitHood.collar = neck.collar;
    fitHood();
  }
  const helmets = {
    lightHelmet: helmetModel(head, "lightHelmet", isBot),
    helmet: helmetModel(head, "helmet", isBot),
    heavyHelmet: helmetModel(head, "heavyHelmet", isBot),
  };
  return { head, helmets, fitHood };
}

// Neck of the player. The head pivots on it instead of sliding off the collar,
// and the collar leans part of the way along. All of it is solved in metres, as
// a turned head would be skewed by the uneven scale of the body.
function neckJoint(chest, head) {
  const root = new V(0, 0.5, 0.002),
    place = head.position.clone().multiply(metres),
    size = head.scale.clone().multiply(metres);
  const collar = new T.Bone();
  collar.matrixAutoUpdate = false;
  chest.add(collar);
  head.matrixAutoUpdate = false;
  const still = new T.Quaternion(),
    turn = new T.Quaternion(),
    half = new T.Quaternion(),
    lean = new T.Quaternion(),
    part = new T.Quaternion(),
    frame = new T.Matrix4(),
    spin = new T.Matrix4(),
    back = new T.Matrix4(),
    inverse = new T.Matrix4(),
    last = new T.Matrix4(),
    at = new V(),
    nape = new V(),
    point = new V(),
    low = new V(),
    unit = new V(1, 1, 1);
  // The knit gives way where it meets the edge of the collar.
  function tuck(at, rim) {
    at.applyMatrix4(back);
    const side = Math.atan2(at.x, -at.z) / rim.step,
      i = Math.floor(side),
      n = rim.height.length,
      a = (i + n) % n,
      b = (a + 1) % n;
    const over = at.y - T.MathUtils.lerp(rim.height[a], rim.height[b], side - i),
      room =
        T.MathUtils.lerp(rim.radius[a], rim.radius[b], side - i) -
        0.005 +
        // The jaw rests on the edge. Deeper rings keep well clear of the cloth.
        1.8 * Math.max(0, over - 0.004) -
        0.4 * T.MathUtils.clamp(-over, 0, 0.02),
      away = Math.hypot(at.x, at.z);
    if (away > room) {
      at.x *= room / away;
      at.z *= room / away;
    }
    at.applyMatrix4(spin);
  }
  return {
    collar,
    rim: null,
    solve() {
      // Rotation of the head as the body sees it, without the chest's skew.
      frame.makeRotationFromQuaternion(chest.quaternion);
      spin.copy(girth).multiply(frame).multiply(slim).invert();
      turn.copy(chest.quaternion).multiply(head.quaternion);
      half.slerpQuaternions(still, head.quaternion, 0.55);
      // head.position only holds what the head moves on top of the neck's lean.
      at.copy(head.position).multiply(metres).sub(root).applyQuaternion(half).add(root);
      frame.makeRotationFromQuaternion(turn);
      frame.premultiply(spin).setPosition(at);
      if (last.equals(frame)) return false;
      last.copy(frame);
      head.matrix.copy(slim).multiply(frame).scale(size);
      head.matrixWorldNeedsUpdate = true;
      lean.slerpQuaternions(still, head.quaternion, 0.36);
      nape.copy(at).sub(place).multiplyScalar(0.3).setY(0);
      spin.compose(point.copy(root).negate().applyQuaternion(lean).add(root).add(nape), lean, unit);
      collar.matrix.copy(slim).multiply(spin).multiply(girth);
      collar.matrixWorldNeedsUpdate = true;
      back.copy(spin).invert();
      inverse.copy(head.matrix).invert();
      return true;
    },
    // Rings of the mask between the collar and the head keep their shape.
    bend(i, bind, share, out) {
      point.fromBufferAttribute(bind, i);
      low.copy(point).multiply(size);
      if (share) {
        low.add(place);
        const height = low.y;
        nape.set(0, height, 0.02);
        low.sub(nape);
        part.slerpQuaternions(head.quaternion, lean, share);
        low.applyQuaternion(part);
        // Rings below the collar stay on the chest like the jacket around them.
        point
          .copy(nape)
          .applyMatrix4(spin)
          .lerp(nape, 1 - T.MathUtils.smoothstep(height, 0.48, 0.545));
        nape.sub(place).applyMatrix4(last).lerp(point, share).add(low);
      } else nape.copy(low).applyMatrix4(last);
      if (this.rim) tuck(nape, this.rim);
      nape.divide(metres).applyMatrix4(inverse);
      out.setXYZ(i, nape.x, nape.y, nape.z);
    },
  };
}
function helmetModel(head, tier, isBot) {
  const helmet = equipment(head, tier);
  if (!isBot) {
    helmetBadge(helmet);
    wornLens(helmet, tier);
  }
  helmet.visible = false;
  return helmet;
}
function supplyModels(chest) {
  const armor = group(chest),
    med = group(chest);
  // A beveled insert with clipped corners and a woven pull tab.
  const shape = new T.Shape();
  shape.moveTo(-0.122, -0.145);
  shape.lineTo(0.122, -0.145);
  shape.lineTo(0.122, 0.09);
  shape.lineTo(0.074, 0.15);
  shape.lineTo(-0.074, 0.15);
  shape.lineTo(-0.122, 0.09);
  shape.closePath();
  const slab = new T.ExtrudeGeometry(shape, {
    depth: 0.021,
    bevelSize: 0.007,
    bevelThickness: 0.006,
    bevelSegments: 2,
  });
  const shell = new T.Mesh(
    slab,
    new T.MeshStandardMaterial({ color: 0x414951, roughness: 0.73 }),
  );
  shell.position.z = -0.01;
  armor.add(shell);
  for (const s of sides) {
    box(armor, 0x1d242b, 0, 0.062, s * 0.018, 0.192, 0.054, 0.007, 0.003);
    box(armor, 0xe6b45e, 0, 0.062, s * 0.023, 0.113, 0.011, 0.005);
    box(armor, 0x89918c, 0, -0.099, s * 0.018, 0.19, 0.012, 0.005);
    box(armor, 0x232934, s * 0.094, -0.021, 0.018, 0.012, 0.085, 0.006);
  }
  box(armor, 0x2d302c, 0, 0.149, 0, 0.082, 0.041, 0.016, 0.005);
  box(armor, 0x97805b, 0, 0.156, 0, 0.06, 0.008, 0.018);
  box(med, 0x282d37, 0, 0.08, 0, 0.084, 0.036, 0.024, 0.004);
  box(med, 0xbf333e, 0, 0, 0, 0.23, 0.156, 0.092, 0.012);
  box(med, 0xea4e42, 0, 0.044, 0, 0.236, 0.054, 0.096, 0.008);
  for (const s of sides) {
    box(med, 0x212735, s * 0.08, 0, 0, 0.018, 0.16, 0.1);
    box(med, 0xffeed9, 0, 0, s * 0.05, 0.026, 0.086, 0.009);
    box(med, 0xffeed9, 0, 0, s * 0.05, 0.086, 0.026, 0.009);
  }
  bake(med);
  bake(armor);
  const antibiotics = group(chest),
    bottle = valuableModel("antibiotics");
  bottle.scale.setScalar(0.17);
  antibiotics.add(bottle);
  const energyDrink = group(chest),
    can = valuableModel("energyDrink");
  can.scale.setScalar(0.15);
  energyDrink.add(can);
  armor.visible = med.visible = antibiotics.visible = energyDrink.visible = false;
  // The surgical kit is packed like the medkit.
  return { armor, med, antibiotics, energyDrink, surgicalKit: med };
}
// joints: the hanging arm of the jacket and the patch on it, from the asset.
function armModel(parent, s, isBot, joints) {
  const upper = group(parent),
    lower = group(parent);
  if (isBot) return { upper, lower, ...botArm, sleeve: null, hand: null };
  lower.scale.set(0.91, 1, 0.94);
  const sleeve = sleeveBones(parent, s, joints.arm);
  shoulderBadge(sleeve.badge, s, joints.patch);
  const hand = handModel(parent, lower, s, gloveGeometry, jacketFabric);
  return { upper, lower, ...playerArm, sleeve, hand };
}
function legModel(root, s) {
  const hip = group(root, s * 0.11, 0, 0);
  const prefix = s < 0 ? "leg0_" : "leg1_";
  const knee = group(hip, 0, -0.428, 0);
  if (!root.userData.simple) playerPart(knee, prefix + "knee", "fabric");
  const foot = group(knee, 0, -0.4, 0);
  if (!root.userData.simple) playerPart(foot, prefix + "foot");
  return { hip, knee, foot, target: new V(), yaw: 0, toe: 0 };
}
// Bend both arm segments towards the moving hand target in chest space.
const down = new V(0, -1, 0),
  dir = new V(),
  bend = new V(),
  hand = new V(),
  shoulder = new V(),
  pole = new V(),
  goal = new V(),
  elbow = new V();
function reach(
  limb,
  s,
  target,
  impact = 0,
  flare = 0,
  shrug = 0,
  extend = 0,
  swing = 0,
  draw = true,
  back = 0,
) {
  const { sleeve, socket, bones, free, space } = limb;
  const [near, far] = bones;
  shoulder.set(
    socket[0] * s,
    socket[1] + impact * 0.12 + shrug,
    socket[2] + impact * 0.29 * space.z + back,
  );
  goal.copy(target).multiply(space);
  // The supporting shoulder rolls forward before the arm reaches full extension.
  // The player turns the whole body instead, so that the back keeps its width.
  const roll =
    Math.min(sleeve ? 0.02 : 0.088, Math.max(0, shoulder.distanceTo(goal) - free)) * extend;
  shoulder.z -= roll;
  shoulder.x -= s * 0.29 * roll;
  // swing carries the elbow from behind the ribs out under the gun.
  const solve = () => {
    dir.subVectors(goal, shoulder);
    let length = dir.length();
    dir.normalize();
    if (sleeve && length > 0.995 * (near + far)) {
      // Never stretch the bones towards a target out of reach.
      length = 0.995 * (near + far);
      target.copy(shoulder).addScaledVector(dir, length).divide(space);
    }
    bend.set(s * (0.46 + flare), -1, 0.49 - swing).multiply(space);
    if (limb.late) bend.normalize().lerp(pole.copy(limb.pole).multiply(space).sub(shoulder).normalize(), limb.late);
    bend.addScaledVector(dir, -bend.dot(dir)).normalize();
    const along = (near ** 2 - far ** 2 + length ** 2) / (2 * length);
    elbow
      .copy(shoulder)
      .addScaledVector(dir, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, near ** 2 - along ** 2)));
  };
  solve();
  if (sleeve) {
    // The shoulder blade slides around the ribs as the arm comes up in front.
    const raised = raisedArm((shoulder.z - elbow.z) / near);
    shoulder.x -= s * 0.005 * raised;
    shoulder.y += 0.003 * raised;
    shoulder.z -= 0.01 * raised;
    if (raised) solve();
  }
  elbow.divide(space);
  placeArm(limb, s, target, draw);
}
// Both segments between the shoulder, the elbow and the hand.
function placeArm(limb, s, target, draw = true) {
  const { upper, lower, sleeve, space } = limb;
  upper.position.copy(shoulder).divide(space);
  if (draw) sleeve?.(upper.position, elbow, target);
  for (const [joint, a, b] of [
    [upper, upper.position, elbow],
    [lower, elbow, target],
  ]) {
    joint.position.copy(a);
    dir.subVectors(b, a);
    joint.scale.y = dir.length() / 0.305;
    joint.quaternion.setFromUnitVectors(down, dir.normalize());
  }
  limb.at?.copy(target);
  if (sleeve && draw) fitHand(limb, s);
}
// An empty arm swings from the shoulder and carries its forearm along. Angles
// are in radians: pitch forwards from the hanging arm, spread away from the
// ribs, flex of the elbow and how far the hand turns in towards the middle.
// The pose replaces a share of the one that reach has just solved.
function swingArm(limb, s, target, share, pitch, spread, flex, turn) {
  const { bones, space } = limb;
  const [near, far] = bones;
  elbow.multiply(space);
  goal.copy(target).multiply(space).sub(elbow).normalize();
  dir.subVectors(elbow, shoulder).normalize();
  const segment = (angle, side) =>
    bend.set(s * Math.sin(side), -Math.cos(side) * Math.cos(angle), -Math.cos(side) * Math.sin(angle));
  dir.lerp(segment(pitch, spread), share).normalize();
  goal.lerp(segment(pitch + flex, spread - turn), share).normalize();
  elbow.copy(shoulder).addScaledVector(dir, near);
  target.copy(elbow).addScaledVector(goal, far).divide(space);
  elbow.divide(space);
  placeArm(limb, s, target);
}
// A bot carries only the guns it may use, and starts with the first one.
export function hero(world, isBot = false, botGuns = [0]) {
  let weaponIndex = botGuns[0];
  const root = group(world);
  root.userData.simple = isBot;
  root.userData.tailored = !isBot;
  const body = group(root),
    pelvis = group(body),
    chest = group(body);
  const shadow = blob(world, 0, 0, 1.35, 0.95, 0.6);
  body.scale.set(0.746, 1, 0.816);
  const { head, helmets, fitHood } = headModel(chest, isBot);
  const coat = isBot ? null : playerPart(chest, "chest", "jacket");
  const harness = isBot ? group(chest) : equipment(chest, "harness");
  const vest = equipment(chest, "vest");
  const basicVest = equipment(chest, "basicVest");
  const lightVest = equipment(chest, "lightVest");
  const pack = equipment(chest, "pack");
  pack.scale.set(0.97, 0.94, 0.93);
  const packs = {
    pack,
    scout: equipment(chest, "scout"),
    militaryPack: equipment(chest, "militaryPack"),
  };
  if (!isBot) for (const id of ["pack", "militaryPack"]) packBadge(packs[id], id);
  let bag = pack;
  const supplies = isBot ? null : supplyModels(chest);
  const legs = sides.map((s) => legModel(pelvis, s)),
    arms = sides.map((s) => armModel(chest, s, isBot, coat?.geometry.userData));
  let torso, jacket, pressed;
  if (!isBot) {
    torso = bindWaist(
      coat,
      pelvis,
      chest,
      fitHood.collar,
      arms.map(({ sleeve }) => sleeve),
      legs.map(({ hip }) => hip),
    );
    jacket = torso.geometry;
    fitHood(collarRim(jacket));
    camoPrint(jacket);
    pressed = pressedJacket(jacket, arms.map(({ sleeve }) => sleeve));
    for (const carrier of [vest, basicVest, lightVest])
      wearOver(carrier, torso, pressed, plates);
    wearOver(harness, torso, jacket, straps);
  }
  const trousers = !isBot && bindSeat(playerPart(pelvis, "pelvis", "jacket"), pelvis, legs);
  // Where each hand is, and where it was when a grenade came out.
  if (!isBot)
    for (const limb of arms) {
      limb.at = new V();
      // Where the hand comes from, and how much of the way there is left.
      limb.start = new V();
      limb.from = new V();
      limb.elbow = new V();
      limb.pole = new V();
      limb.late = 0;
    }
  // The knife belongs to the right hand, whichever shoulder holds a gun.
  const knife = isBot ? null : knifeModel();
  const frag = isBot ? null : valuableModel("frag");
  if (frag) {
    frag.scale.setScalar(fragGrip.size);
    frag.position.set(...fragGrip.at);
    frag.rotation.set(...fragGrip.turn);
    frag.visible = false;
    arms[1].hand.palm.add(frag);
  }
  if (knife) {
    knife.position.set(...knifeGrip.at);
    knife.rotation.set(...knifeGrip.turn);
    arms[1].hand.palm.add(knife);
  }
  const care = isBot ? null : fieldCare(chest, head, arms, reach, jacket.attributes.position);
  const adjustFeet = footwork(legs, body.scale);
  const dye = isBot ? null : uniformDye(body);
  if (isBot) torso = patrolBody(body, pelvis, chest, head, arms, legs);
  const hold = group(chest),
    guns = isBot ? [] : weapons.map((_, i) => rifle(hold, i));
  if (isBot)
    for (const i of botGuns) {
      guns[i] = rifle(hold, i);
      // A fighter carries the guns of every class with all their parts, but
      // shows one. The others must not cost anything in a match.
      restHiddenParts(guns[i].root);
    }
  let pistol = false,
    activeGun = null,
    unarmed = false,
    punchTime = 0,
    punchSide = 1,
    armed = false,
    // A grenade is in the hand instead of a gun.
    lobbing = false,
    // From the last pose of the hands to the first one with it.
    lobTime = 1,
    stowing = false,
    // The fists come up when they are drawn and after every punch.
    guardTime = 0,
    guard = 0;
  // Seconds of one punch, or of one cut or stab with the knife.
  const strike = () => (armed ? 0.46 : 0.36);
  function punch() {
    punchTime = strike();
    punchSide *= -1;
    guardTime = guardHold;
  }
  hold.scale.setScalar(0.81);
  const tip = group(hold);
  const magazine = !isBot && magazineMotion(chest, hold);
  const shots = [];
  function resetShot() {
    shots.length = 0;
  }
  function fireShot(kick) {
    const power = Math.min(0.225, 0.047 + kick * 5.7);
    shots.push({ age: 0, power, bias: Math.random() * 0.46 - 0.23 });
  }
  let hipDrop = 0,
    hipSink = 0,
    course = 0;
  let airBlend = 0,
    flown = 0,
    airTime = 0,
    // The gun, the pack and the arms trail the rise and the fall of the body.
    drift = 0,
    lead = 1,
    gripped = false,
    // Room that the front plate takes behind the stock, on top of 2 cm.
    plated = 0,
    mount = null;
  // Between the gun and a grenade the torso, the head and the hands start from
  // where they were. The hands are kept in metres of the body, as the torso turns.
  const chestFrom = new T.Quaternion(),
    headFrom = new T.Quaternion(),
    posed = new T.Quaternion(),
    back = new T.Matrix4();
  function changeHands() {
    if (isBot) return;
    lobTime = 0;
    chest.updateMatrix();
    for (const limb of arms) {
      limb.start.copy(limb.at).applyMatrix4(chest.matrix);
      limb.elbow.copy(limb.lower.position).applyMatrix4(chest.matrix);
    }
    chestFrom.copy(chest.quaternion);
    headFrom.copy(head.quaternion);
  }
  function keepHands(share) {
    chest.quaternion.slerpQuaternions(chestFrom, posed.copy(chest.quaternion), share);
    head.quaternion.slerpQuaternions(headFrom, posed.copy(head.quaternion), share);
    chest.updateMatrix();
    back.copy(chest.matrix).invert();
    for (const limb of arms) {
      limb.from.copy(limb.start).applyMatrix4(back);
      limb.pole.copy(limb.elbow).applyMatrix4(back);
      limb.late = 1 - share;
    }
  }
  // With a grenade in the hand the gun is away.
  function dress(p, grenade = false) {
    const kit = p.worn,
      index = grenade ? FISTS : p.index;
    pistol = index === 1;
    if (index === FISTS && (!unarmed || lobbing) && !grenade) guardTime = guardHold;
    if (grenade) guardTime = 0;
    unarmed = index === FISTS;
    if (grenade !== lobbing) changeHands();
    lobbing = grenade;
    armed = !!knife && !!kit.melee && !grenade;
    if (activeGun !== guns[index]) resetShot();
    activeGun = guns[index];
    weaponIndex = index;
    if (unarmed) {
      gripped = false;
      mount = null;
      punchTime = 0;
    }
    const tier = items[kit.helmet]?.base ?? (kit.helmet && "helmet");
    for (const id in helmets) helmets[id].visible = id === tier;
    lightVest.visible = String(kit.vest).startsWith("lightVest");
    basicVest.visible = items[kit.vest]?.base === "basicVest";
    vest.visible = !!kit.vest && !lightVest.visible && !basicVest.visible;
    bag = packs[kit.pack] ?? pack;
    for (const id in packs) packs[id].visible = !!kit.pack && packs[id] === bag;
    bag.position.z = kit.vest ? 0.036 : 0;
    harness.visible = !!kit.pack && !kit.vest;
    if (pressed) torso.geometry = kit.vest ? pressed : jacket;
    plated = isBot || !kit.vest ? 0 : vest.visible ? 0.02 : 0.005;
    guns.forEach((g, i) => {
      g.root.visible = i === index;
      g.update(p.mods[i]);
      g.extend(!!p.loaded?.[i]);
    });
    if (unarmed) return;
    const mods = p.mods[index];
    gripped = !!mods.grip;
    mount = mods.grip;
    tip.position.copy(activeGun.sockets.Muzzle);
    if (mods.muzzle === "phantom") {
      tip.position.y = activeGun.parts.phantom.position.y;
      tip.position.z -= 0.28;
    } else tip.position.z -= mods.muzzle ? 0.19 : 0.005;
  }
  const targetLocal = new V();
  // A point in metres before the player, however far the chest has turned.
  function inFront(x, y, z, limb) {
    const c = Math.cos(chest.rotation.y),
      s = Math.sin(chest.rotation.y);
    return targetLocal.set(x * c - z * s, y, x * s + z * c).divide(limb.space);
  }
  const lobState = newLob(),
    release = new V(),
    held = new V(),
    slack = new V();
  // The arm with the grenade. Around the release it brings the grenade itself
  // to the start of the flight.
  function throwArm(limb, sign, point) {
    const { swing, flare, roll, bend, held: near } = lobState;
    const solve = () => {
      reach(limb, sign, hand, 0, swing, 0, 0, flare);
      bendWrist(limb.hand, roll, bend);
    };
    solve();
    if (!near) return;
    chest.updateWorldMatrix(true, false);
    chest.worldToLocal(release.copy(point));
    const path = slack.copy(hand);
    for (let pass = 0; pass < 4; pass++) {
      limb.lower.updateMatrix();
      held.copy(frag.position)
        .applyMatrix4(limb.hand.palm.matrix)
        .applyMatrix4(limb.lower.matrix);
      hand.add(held.subVectors(release, held));
      if (pass === 3) hand.lerpVectors(path, hand, near);
      solve();
    }
  }
  const carryAngles = new T.Euler(0, 0, 0, "YXZ");
  const carryRotation = new T.Quaternion();
  const carryPosition = new V();
  const counter = new T.Quaternion(),
    upright = new V();
  function animate(
    t,
    gait,
    {
      air = false,
      slope = null,
      flight = 0,
      reload = 0,
      bolt = 0,
      pitch = 0,
      gaze = 0,
      ads = 0,
      run = 0,
      landing = 0,
      vy = 0,
      dt = 0.016,
      crouch = 0,
      side = 1,
      rest = 0,
      swap = 0,
      stagger = 0,
      aimPoint = null,
      supply = null,
      grenade = null,
    } = {},
  ) {
    const { phase, speed, stairs } = gait;
    const lobShare = lobbing && grenade ? Math.min(1, grenade.clock / grenade.span) : 0;
    const lob = lobbing && grenade ? lobPose(grenade.phase, lobShare, grenade.low, lobState) : null;
    if (grenade?.phase === "stow" && !stowing) changeHands();
    stowing = grenade?.phase === "stow";
    lobTime = Math.min(1, lobTime + dt / (stowing ? 0.17 : 0.22));
    torso.apron?.settle(dt);
    body.position.y = gait.elevation;
    const climb =
      stairs * (gait.flight?.sign ?? 1) *
      Math.tanh(
        (gait.forward * Math.cos(gait.facing) +
          gait.lateral * Math.sin(gait.facing)) /
          1.8,
      );
    const forward = gait.forward / Math.max(0.1, speed);
    const lateral = gait.lateral / Math.max(0.1, speed);
    const pace = T.MathUtils.smoothstep(speed, 1.2, 4.2);
    const travel = T.MathUtils.smoothstep(speed, 0.06, 1.53);
    const { brake, cut } = gait;
    const compression = brake * (1 - 0.55 * crouch);
    if (!air && airBlend < 0.01) lead = Math.cos(phase) > 0 ? -1 : 1;
    airBlend = T.MathUtils.damp(airBlend, air ? 1 : 0, air ? 24 : 32, dt);
    if (air) {
      flown = flight;
      airTime += dt;
    } else airTime = 0;
    drift = T.MathUtils.damp(
      drift,
      air ? T.MathUtils.clamp(-vy / 7, -1, 1) : 0,
      air ? 13 : 10,
      dt,
    );
    // The knees take up the landing visibly from the camera behind the player.
    landing *= 1.25;
    const weight = travel * (1 - airBlend);
    const sprint = T.MathUtils.smoothstep(run, 0, 1) * pace * travel;
    const carry = carryWeight(gait);
    const ready = gait.brace * (1 - carry);
    const plant = ready * (1 - airBlend);
    // Draw the stock in before lifting it to the cheek.
    const draw = 4 * carry * (1 - carry) * gait.brace;
    const strafe = lateral * weight;
    const aloft = airBlend * travel;
    // Sideways and backwards the legs stay closer together.
    const leap = leapPose(
      flown,
      T.MathUtils.smoothstep(speed, 0.6, 4.6) *
        (0.35 + 0.65 * Math.max(0, forward) ** 2),
      Math.max(0, airTime - 0.8),
    );
    // Lead a diagonal with the outside hip, reversing the turn when backing up.
    const diagonal = 2 * strafe * forward;
    let hipTurn = 0.38 * strafe + 0.19 * diagonal;
    // Direction of travel seen from the hips.
    let ahead = forward,
      aside = lateral;
    if (!isBot) {
      // The player runs along the path with the hips turned towards it.
      // Backing up reverses the turn, so the heels lead.
      const target = T.MathUtils.lerp(
        Math.atan2(-lateral, -forward),
        Math.atan2(lateral, forward),
        T.MathUtils.smoothstep(forward, -0.5, -0.08),
      );
      course = T.MathUtils.damp(course, target * weight, 11, dt);
      // Sidestepping towards the support hand, the hips turn less. The torso
      // stays on the target and could not twist that far.
      hipTurn =
        (0.54 - ads * T.MathUtils.lerp(0.1, 0.26, Math.max(0, -side * Math.sin(course)))) *
        course;
      const c = Math.cos(hipTurn),
        s = Math.sin(hipTurn);
      ahead = forward * c + lateral * s;
      aside = lateral * c - forward * s;
    }
    const drive = T.MathUtils.clamp((gait.forward - gait.drive) / 2.4, -1, 1);
    // At walking speed a small sidestep already has a full lateral direction.
    // Scale the lean separately so the feet still follow the actual path.
    const balance = (0.32 + 0.68 * pace) * (1 - 0.56 * stairs);
    const bank =
      T.MathUtils.clamp((gait.lateral - gait.bank) / 2.4, -1, 1) * balance;
    const length = stepLength(run, crouch, speed, lateral, gait.brace, stairs);
    const grade = !air && slope ? Math.hypot(slope.x, slope.z) / slope.y : 0;
    const hill = T.MathUtils.smoothstep(grade, 0, 0.7);
    const contact =
      supportFraction(length, run, aside, pace) * (1 - 0.24 * stairs - 0.28 * hill);
    const support = phase - pi * contact;
    const stride =
      pace *
      weight *
      Math.max(0, forward) ** 2 *
      (1 - crouch) *
      (1 - stairs) *
      (1 - 0.75 * plant);
    const forwardLean = stride * (0.46 + 0.54 * sprint);
    const breathing = t * 2.27 + 0.34 * Math.sin(t * 0.83);
    const breath = Math.sin(breathing) + 0.19 * Math.sin(2 * breathing - 0.7);
    // The advancing leg brings its hip forward. The opposite shoulder
    // follows a little later while the planted boot stays in world space.
    const twist = -Math.cos(phase + 0.22) * weight * ahead;
    const shoulders =
      -Math.cos(phase - 0.24 + 0.07 * breath) * weight * ahead;
    const bounce =
      -Math.cos(support * 2 - (isBot ? 0 : 0.5 * sprint)) *
      (isBot ? 1 : 0.7) *
      weight *
      (1 - 0.53 * plant) *
      (1 - 0.7 * stairs);
    const low = crouch * (1 - airBlend);
    const handed = side >= 0 ? 1 : -1;
    const cross = 1 - Math.abs(side);
    const brace = (1 - weight) * (1 - airBlend);
    const pivotWeight =
      (1 - T.MathUtils.smoothstep(speed, 0.06, 0.96)) * (1 - airBlend);
    const turn = gait.turn * pivotWeight;
    // Load the supporting leg before the other boot clears the floor.
    const transfer =
      (gait.first ? -1 : 1) * Math.sin(pi * gait.pivot) * pivotWeight;
    const lag = turn * (1 - T.MathUtils.smoothstep(gait.pivot, 0.08, 1.91));
    const shift =
      brace *
      (0.021 * Math.sin(0.94 * t) + 0.009 * Math.sin(1.77 * t) + 0.024 * rest);
    const pose = reloadPose(reload);
    const cycle = boltPose(bolt);
    const { roll: load, grip, seat } = pose;
    const align = grip * Math.sin(pi * pose.lift);
    const shot = shotPose(shots, dt);
    const damp = (1 - 0.38 * ads) * (1 - 0.19 * low);
    const recoil = shot.recoil * damp;
    const impact = shot.shoulder * damp;
    const swayGun = shot.yaw * damp;
    const action = load + swap * 0.82;
    const downward = T.MathUtils.smoothstep(-pitch, 0.13, 1.04);
    // Let the cheek settle only once the sight reaches eye level.
    const sight = T.MathUtils.smoothstep(ads * ads, 0, 1);
    const shouldering =
      unarmed || supply
        ? 0
        : (1 - carry) * (1 - load) * (1 - swap) * (1 - rest);
    const liftGun = sight * shouldering;
    const arc = 4 * liftGun * (1 - sight);
    const cheek =
      T.MathUtils.smoothstep(sight, 0.35, 1) * shouldering * (1 - downward);
    // A standing player who neither aims nor fires faces almost forward.
    const easy = isBot ? 0 : shouldering * (1 - sight) * (1 - gait.brace) * (1 - weight - aloft);
    // The player's hips stay low enough for a stretched leg to reach the
    // ground. Otherwise fitPelvis would pull them down once in every step and
    // let them jump up again.
    const stance =
      0.905 -
      (0.041 + 0.019 * pace - 0.016 * stride) * weight -
      0.049 * plant * (1 - low);
    let sink = 0;
    if (!isBot && !air) {
      const span =
        weight * contact * length * (1.2 - 0.2 * pace * Math.max(0, ahead) ** 2);
      const along = (span * forward) / body.scale.z,
        across = (span * Math.abs(lateral)) / body.scale.x + 0.04;
      const level = 0.093 + Math.sqrt(0.823 ** 2 - along ** 2 - across ** 2);
      sink =
        0.01 * pace * weight +
        0.01 * sprint +
        Math.max(0, stance - level + 0.008) * weight * (1 - low) * (1 - sprint);
    }
    // The first and the last steps are too short for this depth. Ease into it, so
    // the player does not squat at every start and stop.
    if (!isBot)
      sink = hipSink = T.MathUtils.damp(hipSink, sink, sink > hipSink ? 5 : 14, dt);
    const height =
      stance -
      sink -
      0.075 * hill * (1 - low) +
      (0.016 + 0.015 * pace - 0.009 * stride + 0.004 * sprint) *
        bounce *
        (1 - 0.64 * low) -
      (0.055 + 0.035 * weight) * stairs * (1 - 0.75 * low) -
      0.136 * landing +
      leap.height * airBlend -
      (0.33 - 0.05 * weight) * low -
      0.011 * rest -
      0.025 * Math.abs(drive) -
      0.079 * compression -
      0.029 * Math.abs(cut) -
      0.029 * Math.sin(pi * gait.pivot * 0.5) * pivotWeight;
    const sway =
      -Math.cos(support) *
      weight *
      (1 - 0.42 * plant) *
      (0.42 + 0.58 * balance);
    // At rest the player's weight settles on one leg: hips and shoulders tilt
    // against each other.
    const settled = isBot ? 0 : rest * (1 - weight) * (1 - low);
    pelvis.position.set(
      (0.051 - 0.022 * stride - 0.009 * sprint + 0.009 * Math.abs(diagonal)) *
        sway + shift - 0.033 * bank + 0.043 * transfer -
        side * 0.022 * settled,
      height,
      0.086 * low +
        0.042 * landing -
        0.068 * drive * brake +
        0.029 * plant -
        0.013 * sprint * forward -
        0.019 * forwardLean -
        // Aiming puts the player's weight on the front foot.
        (isBot || unarmed ? 0 : 0.045) * ads * brace,
    );
    chest.position.set(
      0.76 * pelvis.position.x + 0.024 * strafe * balance + 0.031 * bank,
      height +
        0.006 * breath * brace +
        0.004 * Math.sin(2 * support) * weight -
        0.006 * stride * bounce,
      pelvis.position.z + impact * 0.17 - 0.018 * drive - 0.034 * plant,
    );
    const lean =
      -0.054 -
      0.083 * weight * forward -
      0.065 * forwardLean -
      0.07 * sprint -
      0.049 * sprint * Math.max(0, forward) * (1 - stairs) * (1 - airBlend) -
      0.092 * climb * forward +
      airBlend * leap.lean * (1 - 0.6 * ads) -
      0.147 * landing -
      0.119 * drive * (1 - 0.76 * gait.brace) -
      0.095 * compression +
      0.012 * breath -
      0.24 * low -
      (isBot ? 0.06 : 0.03) * ads -
      0.055 * plant +
      pitch * (0.36 - 0.16 * low) +
      (isBot ? 0 : 0.026 * weight * forward + 0.085 * sprint + 0.06 * plant + 0.054 * settled);
    // A throw loads the back foot and goes over to the front one.
    if (lob) {
      const plant = (0.35 + 0.65 * brace) * (1 - airBlend);
      pelvis.position.y -= lob.drop * plant;
      pelvis.position.z += lob.shift * plant;
      chest.position.y -= lob.drop * plant;
      chest.position.z += lob.shift * plant;
    }
    // Aiming turns the whole player sideways, from the feet to the shoulders. On
    // the move the hips turn less, as they already follow a sidestep.
    const aiming = isBot ? 0 : side * ads * (pistol || unarmed ? 0.5 : 1),
      planted = 0.35 * brace * aiming,
      bladed =
        (0.42 * brace +
          0.25 * weight * (1 - T.MathUtils.clamp(1.5 * side * hipTurn, 0, 1))) *
        aiming;
    pelvis.rotation.y =
      (0.112 + 0.053 * sprint) * twist * (1 - 0.46 * plant) -
      hipTurn -
      side * brace * (0.08 + (isBot ? 0.1 : 0) * ads) -
      bladed +
      0.81 * lag +
      gait.hipLag * weight +
      0.14 * cut +
      0.13 * airBlend * lead * leap.split +
      (lob ? handed * lob.hips * (0.3 + 0.7 * brace) : 0);
    pelvis.rotation.z =
      (0.043 - 0.019 * stride) * sway + 0.009 * twist + 0.036 * transfer +
      side * 0.024 * settled;
    chest.rotation.set(
      lean + impact * 0.42 + stagger * 0.12 - 0.087 * grip + 0.047 * seat,
      side *
        (-0.315 +
          0.125 * ads +
          0.197 * rest +
          0.105 * downward +
          0.12 * forwardLean +
          (isBot
            ? 0
            : 0.13 * weight * (1 - ads) + 0.14 * settled + 0.13 * easy)) -
        (isBot ? 0 : (0.2 - 0.12 * ads) * hipTurn) -
        // The shoulders counter the legs of a leap.
        0.17 * airBlend * lead * leap.split * (1 - 0.7 * ads) -
        // With both hands on a gun the shoulders swing in place of the arms.
        (0.078 +
          0.038 * stride +
          0.026 * sprint +
          (isBot || unarmed ? 0 : 0.05 * carry)) *
          shoulders *
          (1 - 0.65 * ready) +
        side * (0.155 * grip - 0.39 * impact) +
        0.24 * lag +
        0.33 * gait.hipLag * weight -
        0.067 * cut,
      -0.091 * strafe * balance -
        0.131 * bank -
        (0.042 * balance - 0.052 * stride) * sway -
        shift * 0.78 +
        stagger * 0.12 +
        side * (0.067 * action - (isBot ? 0 : 0.04 * settled - 0.03 * ads)),
      "YXZ",
    );
    head.position.set(
      isBot ? side * (pistol ? 0.015 : 0.052) * cheek : 0,
      isBot ? 0.69 - 0.035 * cheek : playerHead - 0.012 * cheek,
      -0.045 - 0.018 * cheek,
    );
    head.rotation.set(
      // The player's head leads the neck and nods slightly.
      (isBot ? 0 : -0.02) * (1 - cheek) * (1 - settled) +
      pitch * 0.86 -
        chest.rotation.x * 0.76 -
        (0.32 - 0.17 * pose.lift) * grip -
        0.088 * landing -
        0.18 * shot.settle,
      -chest.rotation.y -
        side * 0.115 * grip -
        // Running with free look, the head follows the camera part of the way.
        T.MathUtils.clamp(0.75 * gaze, -1.05, 1.05) +
        (0.04 * Math.sin(t * 1.7) + 0.09 * rest * Math.sin(t * 0.81)) * brace,
      -(isBot ? 0.033 * ads + 0.055 * cheek : 0.03 * cheek) * side -
        side * 0.043 * ready +
        0.032 * rest * Math.sin(t * 1.6) -
        0.56 * chest.rotation.z,
    );
    // The straps constrain the pack, with a small delayed rise on each step.
    bag.position.y =
      -0.015 * weight * Math.cos(2 * support - 0.91) +
      0.023 * landing +
      0.023 * compression +
      0.03 * drift;
    bag.rotation.z = 0.039 * shoulders + 0.035 * bank + side * 0.13 * impact;

    const shuffle = Math.abs(aside) * weight;
    const retreat = Math.max(0, -ahead) * weight;
    const compact = (0.5 * shuffle ** 2 + 0.37 * retreat ** 2) *
      (1 - stairs) * (1 - hill) * (1 - 0.5 * sprint);
    legs.forEach((limb, i) => {
      const s = sides[i];
      const step = footCycle(
        phase + i * pi,
        sprint,
        contact,
        low,
        pace,
        ahead * (1 - stairs) * (1 - 0.55 * hill),
      );
      const swing = step.reach * weight * contact * length;
      const airborne = s === lead ? leap.lead : leap.trail;
      const width =
        (isBot ? 0.153 : 0.166) +
        0.075 * low +
        0.026 * rest +
        0.014 * settled +
        0.055 * plant +
        (isBot ? 0.155 : 0.02) * shuffle -
        0.044 * weight -
        0.02 * stride;
      const stance =
        -s *
        side *
        ((isBot
          ? 0.077 + 0.096 * low + 0.028 * rest
          : // A long stagger would drop one knee pad visibly below the other.
            0.022 + 0.034 * rest + 0.151 * low + 0.06 * ads * (1 - low)) *
          brace +
          0.068 * plant * (1 - 0.75 * weight));
      limb.toe =
        -step.toe * weight * ahead * (1 - compact) * (1 - 0.32 * plant) +
        airBlend * airborne.toe;
      limb.yaw =
        -s *
          (0.103 -
            0.087 * stride +
            0.19 * low +
            0.12 * plant +
            // Standing easy, the foot on the support side turns out further.
            (s === -side ? 0.36 : 0.14) * settled) -
        (isBot
          ? (0.31 + 0.13 * s * strafe) * strafe + 0.16 * diagonal
          : hipTurn + 0.4 * (course - hipTurn) + 0.8 * planted);
      limb.target.set(
        s * width * (isBot ? 1 : Math.cos(hipTurn + planted)) +
          (lateral * swing) / body.scale.x,
        0.093 +
          step.lift * weight * (1 - compact) * (1 - 0.32 * plant) * (1 - 0.48 * stairs) +
          airBlend * airborne.lift,
        (-forward * swing) / body.scale.z -
          stance +
          0.024 * low +
          s *
            (isBot
              ? 0.055 * strafe + 0.06 * diagonal
              : (width * Math.sin(hipTurn + planted) * body.scale.x) / body.scale.z) +
          // A jump backwards reaches behind, one on the spot faces forward.
          (airBlend * airborne.reach * (2 * T.MathUtils.smoothstep(-forward, 0.15, 0.6) - 1)) /
            body.scale.z,
      );
      if (turn || gait.pivot) {
        const progress = T.MathUtils.smoothstep(
          gait.pivot - (i === gait.first ? 0 : 1),
          0,
          1,
        );
        const offset = turn * (1 - progress);
        const x = limb.target.x * body.scale.x,
          z = limb.target.z * body.scale.z;
        limb.target.x =
          (x * Math.cos(offset) + z * Math.sin(offset)) / body.scale.x;
        limb.target.z =
          (z * Math.cos(offset) - x * Math.sin(offset)) / body.scale.z;
        limb.target.y += 0.067 * pivotWeight * Math.sin(pi * progress);
        limb.yaw += offset;
      }
    });
    const stopLoad = adjustFeet(gait, weight, air, dt, stride, course);
    pelvis.position.x += 0.042 * stopLoad;
    chest.position.x += 0.031 * stopLoad;
    pelvis.rotation.z += 0.026 * stopLoad;
    if (stairs) for (const leg of legs) stepOnStairs(gait, leg, body.scale);
    // Project the stance onto the local hillside before solving both knees.
    if (!air && slope && slope.y < 1) {
      const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y);
      const right = (s * slope.z - c * slope.x) / slope.y;
      const back = -(s * slope.x + c * slope.z) / slope.y;
      for (const leg of legs) {
        leg.target.y += right * leg.target.x * body.scale.x +
          back * leg.target.z * body.scale.z;
        leg.toe -= Math.atan(back * body.scale.z);
      }
    }
    // Keep a little knee flex in reserve while the hips follow uneven ground.
    const reserve = 0.026 * Math.max(hill, stairs) * weight;
    for (const leg of legs) fitPelvis(leg, pelvis, reserve);
    const uneven = !air && (stairs || (slope && slope.y < 1));
    const required = height - pelvis.position.y;
    if (uneven || (!air && hipDrop > required + 0.001)) {
      hipDrop = terrainDrop(hipDrop, required, dt);
      pelvis.position.y = height - hipDrop;
    } else {
      hipDrop = 0;
    }
    chest.position.y += pelvis.position.y - height;
    for (const leg of legs) placeLeg(leg, pelvis);
    if (trousers) trousers.userData.tense();
    const pump = isBot ? Math.sin(phase - 0.65) * weight : 0;
    hold.position.set(
      side * (0.156 + 0.038 * ads - (pistol ? 0.112 : 0.046) * rest) +
        side * (0.023 * arc - (pistol ? 0.092 : 0.054) * liftGun) +
        twist * 0.019 * (1 - ready) +
        side * 0.038 * draw -
        0.036 * cut +
        swayGun * 0.54 -
        side * 0.088 * load,
      0.393 +
        ((pistol ? 0.134 : 0.089) -
          (isBot ? 0 : pistol ? 0.024 : 0.046)) *
          liftGun *
          (1 - 0.79 * downward) +
        0.043 * liftGun * T.MathUtils.smoothstep(pitch, 0.12, 0.82) -
        0.049 * (shouldering - liftGun) +
        0.061 * ads +
        0.031 * ready -
        0.036 * downward -
        0.022 * draw -
        0.014 * bounce -
        0.04 * landing -
        0.041 * compression +
        0.039 * seat +
        0.064 * load +
        recoil * 0.115 +
        0.005 * breath -
        0.089 * cross -
        0.11 * swap -
        (pistol ? 0.06 : 0.029) * rest,
      (pistol ? -0.485 - 0.035 * rest : -0.311) +
        (pistol ? -0.018 : -0.032) * shouldering +
        (pistol ? 0 : 0.012) * liftGun -
        0.019 * arc -
        0.052 * downward * liftGun +
        0.018 * draw +
        recoil * 0.54 -
        0.051 * load +
        0.047 * align +
        0.062 * swap +
        0.032 * low,
    );
    if (!isBot && !pistol) {
      // Hold rifles closer in combat, so the supporting elbow stays bent. At
      // rest the gun hangs clear of the stomach and points further forward,
      // otherwise the supporting wrist folds back over the ribs.
      hold.position.x -= side * (0.122 * rest + 0.02 * liftGun + 0.025 * (shouldering - liftGun));
      // Low and forward enough that neither wrist has to fold back.
      hold.position.y -= (mount === "grip" ? 0.05 : 0.1) * rest + 0.03 * (1 - rest);
      hold.position.z +=
        // The stock stays in front of the shoulder, not inside of it.
        0.05 * shouldering -
        0.05 * liftGun +
        (mount === "grip" ? 0.05 - 0.05 * liftGun : -0.033 * rest);
    } else if (!isBot) {
      // Aim with both arms almost straight, the sights below the eye and the
      // elbows down. Further out the trigger arm bows sideways.
      hold.position.x -= side * (0.058 * liftGun + 0.085 * (shouldering - liftGun));
      hold.position.y += 0.01 * rest + 0.037 * liftGun;
      hold.position.z += 0.13 * rest + 0.09 * (shouldering - liftGun) - 0.088 * liftGun;
    }
    hold.rotation.set(
      pitch * 0.88 -
        0.158 * (1 - ads) +
        recoil -
        0.42 * swap +
        0.33 * load +
        0.04 * twist -
        lean -
        (pistol ? 0.4 : isBot ? 0.29 : 0.2) * rest -
        0.27 * cross,
      side * (0.049 + 0.149 * ads + (isBot ? (pistol ? 0.24 : 0.89) : pistol ? 0.36 : 0.65) * rest + 0.16 * action) +
        0.038 * twist,
      side * (0.052 - 0.73 * load + 0.18 * swap),
      "YXZ",
    );
    const tuckGun = carry * (1 - load) * (1 - swap);
    if (aimPoint && tuckGun < 1) {
      // Convert the camera target to joint space, including nonuniform body scale.
      chest.worldToLocal(targetLocal.copy(aimPoint)).sub(hold.position);
      // Keep the roll stable when the camera is high above the shoulder.
      const yawLocal = T.MathUtils.clamp(
        Math.atan2(-targetLocal.x, Math.max(0.06, -targetLocal.z)),
        -0.62,
        0.62,
      );
      const pitchLocal = T.MathUtils.clamp(
        Math.atan2(targetLocal.y, Math.hypot(targetLocal.x, targetLocal.z)),
        -0.93,
        0.98,
      );
      hold.rotation.set(pitchLocal, yawLocal, 0, "YXZ");
      const tilt = 0.013 * twist * (1 - ready);

      hold.rotateX(
        recoil * 0.67 +
          tilt -
          0.36 * swap +
          0.34 * load -
          0.14 * cross -
          0.11 * airBlend * (1 - ads),
      );
      hold.rotateY(side * 0.12 * action);
      hold.rotateZ(side * (0.035 - 0.73 * load + 0.22 * swap));
    }
    // Walking without aiming: muzzle low and angled across the body instead
    // of tracking the crosshair. Aiming or firing restores it at once.
    const patrol =
      shouldering * (1 - gait.brace) * (1 - sight) * (weight + aloft) * (1 - tuckGun);
    // The gun follows the player's shoulders a little later. One elbow drives
    // back while the other one comes forward.
    const haul =
      isBot || unarmed
        ? 0
        : -Math.cos(phase - 0.62) *
          weight *
          ahead *
          (tuckGun + 0.55 * pace * patrol);
    // Let the stock leave the shoulder and carry the gun diagonally across
    // the ribs. At full sprint the hands follow the chest, independent of aim.
    if (tuckGun > 0) {
      const follow = isBot ? Math.sin(phase - 1.08) * weight : 0;
      const lift = Math.sin(2 * support - 0.85) * weight;
      carryPosition.set(
        side * (pistol ? 0.1 : isBot ? 0.135 : 0.021) + 0.038 * pump - 0.025 * cut,
        (pistol ? 0.276 : isBot ? 0.334 : 0.358) +
          0.016 * lift +
          0.021 * side * pump -
          0.04 * landing,
        (pistol ? (isBot ? -0.365 : -0.43) : isBot ? -0.322 : -0.27) + 0.035 * side * follow,
      );
      carryAngles.set(
        (pistol ? -0.78 : -0.47) + 0.052 * side * follow + 0.029 * lift,
        side * (pistol ? (isBot ? 0.78 : 0.3) : isBot ? 1.3 : 1.05) + 0.097 * pump,
        side * (pistol ? 0.14 : isBot ? 0.32 : -0.07) + 0.062 * follow,
      );
      hold.position.lerp(carryPosition, tuckGun);
      hold.quaternion.slerp(carryRotation.setFromEuler(carryAngles), tuckGun);
    }
    if (patrol > 0) {
      hold.position.x -= side * 0.03 * patrol;
      hold.position.y -= 0.035 * patrol;
      hold.rotateY(side * 0.3 * patrol);
      hold.rotateX(-0.42 * patrol);
      hold.rotateZ(side * 0.12 * patrol);
      if (!isBot) {
        // Across the chest, so both elbows stay bent and clear of the ribs.
        hold.position.x -= side * (pistol ? 0.045 : 0.069) * patrol;
        hold.position.y += 0.07 * patrol;
        hold.position.z += (pistol ? 0.01 : 0.005) * patrol;
        hold.rotateY(side * (pistol ? 0.3 : 0.51) * patrol);
        if (!pistol) {
          hold.rotateX(-0.05 * patrol);
          hold.rotateZ(-side * 0.2 * patrol);
        }
      }
    }
    if (haul) {
      hold.position.x += 0.012 * haul;
      hold.position.y += side * 0.014 * haul;
      hold.position.z += side * 0.015 * haul;
      hold.rotation.y -= 0.15 * haul;
      hold.rotation.x -= side * 0.05 * haul;
    }
    // A gun that is not on the sights: at the shoulder while the player fires,
    // else lowered as soon as they stand.
    const offSights = isBot ? 0 : shouldering * (1 - sight) * (1 - tuckGun);
    const hipGun = pistol ? 0 : offSights * gait.brace,
      lowGun = offSights * (1 - gait.brace) * (1 - weight - aloft);
    if (hipGun > 0) {
      hold.position.x -= side * 0.06 * hipGun;
      hold.position.y += 0.08 * hipGun;
      hold.position.z -= 0.1 * hipGun;
    }
    // Standing easy, a rifle hangs across the chest with the muzzle down and
    // the support elbow back past the ribs. A pistol is held low in both hands.
    const eased = isBot
      ? 0
      : Math.max(rest, lowGun) * (1 - load) * (1 - swap) * (1 - ads);
    if (eased > 0) {
      const grip = mount === "grip";
      if (pistol) {
        carryPosition.set(side * 0.02, 0.17 + 0.005 * breath, -0.41);
        carryAngles.set(-0.72, side * 0.2, 0);
      } else {
        carryPosition.set(side * 0.028, 0.248 + 0.005 * breath, -0.28);
        carryAngles.set(-0.47, side * 1.17, -side * (grip ? 0.35 : 0.53));
      }
      hold.position.lerp(carryPosition, eased);
      hold.quaternion.slerp(carryRotation.setFromEuler(carryAngles), eased);
    }
    // Weight of the gun: it lags behind the push, floats over the top of the
    // jump and dips on the landing. The sights stay steadier.
    if (drift) {
      const loose = drift * (1 - 0.8 * ads);
      hold.position.y += 0.05 * loose;
      hold.position.z -= 0.015 * Math.abs(loose);
      hold.rotateX(0.1 * loose);
    }
    hold.rotateY(swayGun + side * 0.09 * shot.settle);
    hold.rotateZ(side * (0.23 * recoil - 0.07 * seat - 0.17 * align) + swayGun);
    hold.rotateX(0.064 * seat - 0.105 * align + (pistol ? 0.37 * recoil : 0));
    hold.rotateZ(-side * 0.13 * cycle.reach);
    hold.rotateX(0.05 * cycle.lift + 0.035 * cycle.pull);
    const magHand =
      !isBot &&
      magazine(
        activeGun,
        weaponIndex,
        reload,
        pose,
        side,
        weapons[weaponIndex]?.load - (weapons[weaponIndex]?.bolt ?? 0),
      );
    punchTime = Math.max(0, punchTime - dt);
    const struck = 1 - punchTime / strike();
    const jab = armed ? 0 : Math.sin(Math.PI * Math.pow(struck, 0.62));
    // A cut and a stab in turns: the hand draws back, goes through and returns.
    const drawn = armed ? T.MathUtils.smoothstep(struck, 0, 0.24) * (1 - T.MathUtils.smoothstep(struck, 0.24, 0.46)) : 0,
      through = armed ? T.MathUtils.smoothstep(struck, 0.24, 0.46) * (1 - T.MathUtils.smoothstep(struck, 0.6, 1)) : 0,
      stab = punchSide > 0;
    guardTime = Math.max(0, guardTime - dt);
    guard = T.MathUtils.damp(
      guard,
      unarmed && guardTime && !supply ? (1 - rest) * (1 - sprint) * (1 - airBlend) : 0,
      punchTime ? 24 : 9,
      dt,
    );
    if (frag) {
      const palm = arms[handed > 0 ? 1 : 0].hand.palm;
      if (frag.parent !== palm) palm.add(frag);
      // It comes out of the pouch with the hand.
      frag.visible =
        !!lob && !supply && (grenade.phase === "draw" ? lobShare > 0.36 : grenade.phase !== "follow");
    }
    if (unarmed) {
      chest.rotation.y =
        -shoulders * 0.18 * (1 - 0.6 * guard) +
        punchSide * jab * 0.41 +
        0.42 * through -
        (stab ? 0.12 : 0.34) * drawn -
        0.12 * rest -
        0.14 * low -
        (armed ? 0.12 : handed * 0.3) * guard;
      chest.rotation.x -= 0.07 * guard;
      head.rotation.x += 0.05 * guard;
      if (lob) {
        // The torso turns under a level head.
        chest.rotation.y += handed * lob.turn;
        chest.rotation.x += lob.lean;
        head.rotation.x -= lob.lean;
      }
      head.rotation.y =
        -chest.rotation.y * (lob ? 1 : 0.8) + 0.06 * Math.sin(t * 1.1) * rest;
    }
    const phaseUse = supply ? supply.elapsed / supply.duration : 0;
    const treating = !!supply && !!supplies;
    const plate = supply?.id === "armor";
    const prop = treating ? supplies[supply.id] : null;
    if (supplies) {
      hold.visible = !treating;
      for (const model of Object.values(supplies))
        model.visible = model === prop;
    }
    if (treating || unarmed || (supply && care)) {
      // Relaxed fingers, unless they hold a dressing or are about to hit.
      const relaxed = !supply && punchTime === 0 && guard < 0.3;
      arms.forEach(({ hand }, i) => {
        if (hand) showHand(hand, relaxed && !(armed && i) && !(frag?.visible && (sides[i] === handed || (lob.stage > 1.5 && lob.stage < 3))) ? "open" : "fist");
      });
    }
    if (knife) knife.visible = armed && unarmed && !supply;
    if (care?.(supply?.id, phaseUse, handed)) {
      fitHood?.();
      return;
    }
    if (treating) {
      const lift = T.MathUtils.smoothstep(phaseUse, 0, 0.39);
      const seat = T.MathUtils.smoothstep(phaseUse, 0.54, 0.93);
      const leanIn = Math.sin(Math.PI * phaseUse);
      const wrap = Math.sin(phaseUse * 6 * pi);
      head.rotation.x -= 0.4 * leanIn;
      chest.rotation.x -= 0.1 * leanIn;
      prop.position.set(
        handed *
          (plate ? 0.18 * (1 - lift) : (0.18 + 0.012 * wrap) * (1 - seat)),
        -0.033 + lift * (plate ? 0.59 : 0.42) - seat * (plate ? 0.29 : 0.32),
        -0.25 - 0.128 * lift + (plate ? 0.202 : 0.11) * seat,
      );
      prop.rotation.set(
        plate ? -0.38 * (1 - seat) : 0.31 + 0.16 * wrap,
        0,
        0.48 * (1 - lift) + (plate ? 0 : 0.1 * wrap),
      );
    }
    if (!isBot && liftGun) {
      // Lean into the gun a little. The head and the gun stay level. A deeper
      // lean hides the turn of the body from behind and looks like a hunch.
      const into = 0.03 * liftGun * (1 - 0.6 * low);
      upright.set(1, 0, 0);
      counter.setFromAxisAngle(upright, into);
      hold.position.applyQuaternion(counter);
      for (const part of [head, hold]) part.quaternion.premultiply(counter);
      chest.rotation.x -= into;
      if (!pistol) hold.position.z -= 0.35 * into;
    }
    // Aiming is bladed: the shoulder with the stock goes back and the support
    // shoulder forward. The torso turns under the head and the gun, which keep
    // their place on the sight line.
    const lowered = (shouldering - liftGun) * (1 - patrol) * (1 - tuckGun);
    if (!isBot && (liftGun || lowered)) {
      // Sidestepping towards the support hand turns the hips the other way, so
      // the waist twists less.
      const apart = T.MathUtils.clamp(-side * hipTurn, 0, 0.7);
      const turned =
        side *
        ((pistol ? 0.1 : 0.42) * liftGun + (pistol ? 0.06 : 0.17 - 0.12 * easy) * lowered) *
        (1 - 1.2 * apart);
      upright
        .set(0, 1, 0)
        .applyQuaternion(counter.copy(chest.quaternion).invert());
      counter.setFromAxisAngle(upright, turned);
      hold.position.applyQuaternion(counter);
      for (const part of [head, hold]) part.quaternion.premultiply(counter);
      chest.rotation.y -= turned;
      if (pistol) hold.translateX(-side * 0.05 * liftGun);
      else {
        // The butt meets the shoulder instead of the ribs.
        hold.translateX(-side * 0.055 * liftGun);
        hold.translateZ(-(0.01 + 0.035 * low) * liftGun);
      }
    }
    // A stock rests on the vest, not inside of it, and swings clear of the pouches.
    if (plated && !pistol) {
      hold.translateZ(-0.02 - plated * liftGun);
      hold.position.z -= (0.015 + plated) * (tuckGun + pace * patrol);
    }
    if (!isBot) {
      if (lobTime < 1) keepHands(T.MathUtils.smoothstep(lobTime, 0, 1));
      else for (const limb of arms) limb.late = 0;
    }
    fitHood?.();
    if (!isBot)
      settleElbows(pistol ? pistolElbows : rifleElbows, {
        held: 1,
        aim: liftGun,
        sprint: tuckGun,
        walk: patrol,
        lowered: lowered - Math.min(lowered, lowGun),
        fire: hipGun,
        rest: Math.max(rest, lowGun),
      });
    arms.forEach((limb, i) => {
      if (treating) {
        const s = sides[i],
          wind = phaseUse * 6 * pi;
        hand.set(s * 0.139, plate ? 0.075 : s * 0.035, -0.026);
        if (!plate && s === handed) {
          hand.x -= handed * (0.08 + 0.066 * Math.sin(wind));
          hand.y += 0.057 * Math.cos(wind);
          hand.z -= 0.067;
        }
        hand.applyQuaternion(prop.quaternion).add(prop.position);
        hand.lerp(
          targetLocal.set(0.235 * s, 0.063, -0.2),
          T.MathUtils.smoothstep(phaseUse, 0.87, 1),
        );
        reach(limb, s, hand);
        return;
      }
      if (unarmed) {
        const sign = sides[i],
          extend = sign === punchSide ? jab : 0;
        const sway = sign * twist;
        hand.set(
          sign * (0.375 + 0.0656 * settled - 0.1 * low),
          -0.137 +
            0.03 * settled +
            0.09 * weight +
            0.14 * sprint +
            0.21 * low +
            0.052 * Math.abs(sway) +
            0.012 * breath * (1 - 0.8 * settled) +
            sign * 0.004 * rest,
          -0.109 +
            0.0285 * settled +
            sign * 0.012 * rest -
            0.17 * low +
            0.31 * sway -
            0.15 * sprint,
        );
        // Both fists in front of the chin, the support side leading.
        const front = sign === handed ? 0 : 1;
        hand.lerp(
          targetLocal.set(
            sign * (0.17 - 0.03 * front),
            0.52 - 0.03 * front + 0.01 * breath + 0.012 * bounce,
            -0.33 - 0.13 * front + 0.03 * sway,
          ),
          armed ? 0 : guard,
        );
        if (armed) {
          // The knife beside the ribs, where the camera behind the player sees it,
          // the free hand before the chest.
          const blade = sign > 0;
          hand.lerp(
            inFront(blade ? 0.36 : -0.09, (blade ? 0.33 : 0.4) + 0.01 * breath + 0.012 * bounce, blade ? -0.32 : -0.27, limb),
            guard,
          );
          if (blade) {
            hand.lerp(stab ? inFront(0.2, 0.25, -0.2, limb) : inFront(0.36, 0.42, -0.24, limb), drawn);
            hand.lerp(stab ? inFront(0.02, 0.4, -0.56, limb) : inFront(-0.16, 0.3, -0.42, limb), through);
          }
        }
        // A punch lands straight ahead, however far the chest has turned.
        hand.lerp(inFront(sign * 0.03, 0.46, -0.57, limb), extend);
        // The grenade has poses of its own. They start where the hands were.
        const throws = sign === handed;
        let lift = 0;
        if (lob) {
          lift = 1 - (throws ? 0.45 : 0.85) * sprint * (1 - T.MathUtils.smoothstep(lob.stage, 1, 2));
          const bob = 0.01 * breath + 0.012 * bounce;
          hand.lerp(
            throws
              ? inFront(sign * lob.x, lob.y + bob, lob.z, limb)
              : inFront(sign * lob.ox, lob.oy + bob, lob.oz, limb),
            lift,
          );
        }
        if (limb.late) hand.lerp(limb.from, limb.late);
        if (lob && throws) return throwArm(limb, sign, grenade.point);
        // Resting arms hang with the elbow behind the line of the arm.
        const free = Math.max(weight, airBlend) * (1 - guard) * (1 - extend) * (1 - lift) * (1 - (limb.late ?? 0));
        reach(
          limb,
          sign,
          hand,
          0,
          0.15 * settled - 0.12 * guard + (lob ? 0.1 * lift : 0),
          0,
          extend,
          -0.42 * settled,
          !free,
        );
        if (free) {
          // Loose at a walk, folded and driving from the shoulder at a run.
          const back = Math.max(0, sway),
            front = Math.max(0, -sway),
            fold = pace * (1 - low);
          const pitchArm =
            0.07 * fold + 0.3 * low + 0.26 * airBlend -
            0.6 * chest.rotation.x +
            (0.3 + 0.12 * fold + 0.26 * sprint - 0.08 * low) * front -
            (0.5 + 0.2 * fold + 0.18 * sprint - 0.28 * low) * back;
          swingArm(
            limb,
            sign,
            hand,
            free,
            pitchArm,
            0.16 + 0.05 * fold + 0.07 * low + 0.3 * airBlend + 0.05 * back,
            0.24 + 0.98 * fold + 0.2 * sprint + 0.5 * low + 0.45 * airBlend +
              (0.16 + 0.1 * fold) * front,
            0.08 + 0.22 * fold + 0.14 * low + (0.1 + 0.14 * fold) * front,
          );
        }
        // The thumb turns up and the blade follows the forearm.
        if (armed && sign > 0)
          bendWrist(
            limb.hand,
            1.8 - 0.6 * guard - (stab ? 0.2 : 0.7) * through,
            -0.25 - (stab ? 0.35 : 0.2) * through,
          );
        return;
      }
      // Transfer the grip continuously as the weapon crosses the chest.
      const supportHand =
        1 - T.MathUtils.smoothstep(sides[i] * side, -0.36, 0.36);
      const sockets = (activeGun ?? guns[weaponIndex]).sockets;
      const solve = (target, draw) =>
        reach(
          limb,
          sides[i],
          target,
          impact * (1 - 0.6 * supportHand),
          impact +
            supportHand * (0.34 * grip + 0.12 * pose.release) +
            tuckGun * (-0.035 + 0.108 * sides[i] * pump) +
            0.032 * breath +
            (0.081 + 0.065 * stride) * shoulders * sides[i] * (isBot ? 1 : 1 - tuckGun) +
            (isBot
              ? 0.62 +
                0.09 * arc +
                (pistol ? 1.35 * rest - 0.45 * liftGun * (1 - supportHand) : 0.12 * rest)
              : T.MathUtils.lerp(elbows[0], elbows[1], supportHand)),
          // The player's shoulders keep their height while the gun comes up.
          (isBot ? (pistol ? 0.024 : 0.055) * (1 - supportHand) : 0.004) *
            liftGun -
            0.012 * stride * sides[i] * shoulders,
          supportHand * shouldering,
          isBot
            ? 0.15 + (0.12 + (pistol ? 0.2 : 0.6) * liftGun) * (1 - supportHand)
            : T.MathUtils.lerp(elbows[2], elbows[3], supportHand) -
                0.9 * sides[i] * haul,
          draw,
          // The shoulder blade behind the stock is drawn back.
          isBot || pistol ? 0 : 0.02 * (1 - supportHand) * liftGun,
        );
      if (limb.hand) {
        // Player hands are fitted to the weapon. The arm follows the wrist.
        const supporting = supportHand > 0.5;
        let shape = supporting
          ? supportGrip(sockets, weaponIndex, pistol, mount, hand)
          : triggerGrip(weaponIndex);
        if (!supporting) {
          hand.set(
            side * (0.052 + 0.022 * cycle.lift) * cycle.reach,
            (0.098 + 0.03 * cycle.lift) * cycle.reach,
            (0.115 * cycle.pull - 0.055) * cycle.reach,
          );
        } else if (magHand) {
          targetLocal.copy(magHand);
          targetLocal.x += side * 0.034;
          hand.lerp(targetLocal, grip);
          hand.x -= side * 0.11 * Math.sin(pi * grip);
          if (grip > 0.35) shape = magazineGrip(weaponIndex);
        }
        hand.x += sides[i] * cross * 0.082;
        grasp(limb, sides[i], shape, hand, hold, solve);
        return;
      }
      hand.copy(sockets.RightHand);
      hand.x += side * (0.052 + 0.022 * cycle.lift) * cycle.reach;
      hand.y += (0.098 + 0.03 * cycle.lift) * cycle.reach;
      hand.z += (0.115 * cycle.pull - 0.055) * cycle.reach;
      targetLocal.copy(sockets.LeftHand);
      if (pistol) targetLocal.x *= side;
      if (gripped) targetLocal.y -= 0.036;
      hand.lerp(targetLocal, supportHand);
      hand.x += sides[i] * cross * 0.082;
      hand
        .multiplyScalar(hold.scale.x)
        .applyQuaternion(hold.quaternion)
        .add(hold.position);
      solve(hand, true);
    });
  }
  if (isBot) {
    dress({
      worn: { helmet: true, vest: true },
      mods: { [weaponIndex]: {} },
      index: weaponIndex,
    });
    animate(0, newGait());
  }
  return {
    gearModels: {
      ...helmets,
      vest,
      basicVest,
      lightVest,
      ...packs,
      ...supplies,
    },
    rig: { pelvis, chest, torso, head, arms, legs },
    punch,
    fireShot,
    resetShot,
    root,
    body,
    pack,
    shadow,
    tip,
    hold,
    guns,
    dress,
    dye,
    animate,
    frag,
  };
}
// Patrols use the same local meshes. Only the joint transforms vary per bot.
// Jacket, armbands with patches, trousers. The cloth stays muted and only leans
// towards the color of the team. The armbands carry it.
const uniforms = [
  [0x5b5850, 0x6d4438, 0x6c624e],
  [0x59626a, 0x475c72, 0x565855],
  [0x66634e, 0x7a663e, 0x434c51],
  [0x58614f, 0x44614e, 0x5f5446],
  // Team deathmatch: blue and red.
  [0x46586f, 0x366db3, 0x374250],
  [0x67463f, 0xa83d2d, 0x463b38],
];
const armband = 0x72392f;
const sharedBotMeshes = {};
export function enemy(world, index = 0, raider = false, look = {}) {
  const guns = look.guns ?? [
    index === 8 ? 2 : index % 3 === 2 || index === 9 ? 3 : 0,
  ];
  const bot = hero(world, true, guns);
  bot.weaponIndex = guns[0];
  const meshes = [];
  bot.root.traverse((node) => {
    if (node.isMesh) meshes.push(node);
  });
  const variant = look.variant ?? (raider ? 3 : index % 3);
  const key = variant + ":" + guns;
  if (!sharedBotMeshes[key]) {
    const palette = uniforms[variant];
    const colors = new Map([
      [fleece.base, palette[0]],
      [fleece.shadow, palette[1]],
      [armband, palette[1]],
      [canvas.base, palette[2]],
    ]);
    for (const m of meshes) {
      // Compact only the template retained by this team and set of weapons.
      if (m.geometry.userData.operator || m.geometry.userData.equipment)
        indexOperator(m.geometry);
      const attribute = m.geometry.attributes.color;
      if (!attribute) continue;
      const sample = new T.Color();
      for (let k = 0; k < attribute.count; k++) {
        const tint = colors.get(
          sample.fromBufferAttribute(attribute, k).getHex(),
        );
        if (tint) sample.setHex(tint).toArray(attribute.array, k * 3);
      }
    }
    sharedBotMeshes[key] = meshes.map((node) => node.geometry);
  } else
    meshes.forEach((node, i) => {
      node.geometry = sharedBotMeshes[key][i];
    });
  return bot;
}
