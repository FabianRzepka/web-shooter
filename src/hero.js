import { fieldCare } from "./fieldCare.js";
import { fabricNormals, indexOperator } from "./operatorBuffers.js";
import { uniformDye } from "./uniform.js";
import { gloveGeometry, playerPart, patrolBody, patrolHair } from "./assets/operator.js";
import { equipment } from "./assets/props.js";
import { FISTS, arms as weapons, items } from "./rules.js";
import { fitHand, sleeveMesh } from "./tailoring.js";
import {
  grasp,
  handModel,
  magazineGrip,
  showHand,
  supportGrip,
  triggerGrip,
} from "./grasp.js";
import { helmetBadge } from "./patches.js";
import { fitPelvis, placeLeg, terrainDrop } from "./legIK.js";
import { bindSeat, bindWaist, pressedJacket } from "./waist.js";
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
import { fabric, knitted } from "./art.js";
import { rifle } from "./models.js";
// Joint length of the player's arms. A weapon needs the longer reach because
// the body scale shortens it. Empty hands hang at their natural length.
const armReach = 0.322,
  freeReach = 0.292;
const sides = [-1, 1],
  pants = 0x786952;
// The player's neck is shorter than that of the bots.
const playerHead = 0.65;
function headModel(parent, isBot) {
  const head = group(parent, 0, isBot ? 0.69 : playerHead, -0.045);
  if (isBot) head.scale.set(0.81, 0.727, 0.82);
  else head.scale.set(0.792, 0.667, 0.787);
  let fitHood;
  const cut = group(head);
  if (isBot) patrolHair(cut);
  else {
    const face = group(head);
    playerPart(face, "face");
    const hood = playerPart(head, "mask");
    const geo = hood.geometry,
      pos = geo.attributes.position;
    hood.material = knitted(geo, 48);
    const bind = pos.clone(),
      inv = new T.Matrix4(),
      point = new V(),
      anchor = new V();
    const previous = new T.Matrix4();
    // The lower rings stay in the collar while the cheek moves to the stock.
    const neck = head.position.clone();
    const offsets = [0.023, 0.024, 0.021, 0.013];
    const weights = [1, 0.84, 0.6, 0.2];
    fitHood = () => {
      head.updateMatrix();
      if (previous.equals(head.matrix)) return;
      previous.copy(head.matrix);
      inv.copy(head.matrix).invert();
      for (let i = 0; i < 4 * 48; i++) {
        const row = Math.floor(i / 48);
        point.fromBufferAttribute(bind, i);
        anchor.copy(point).multiply(head.scale).add(neck);
        anchor.z += offsets[row];
        point.lerp(anchor.applyMatrix4(inv), weights[row]);
        pos.setXYZ(i, point.x, point.y, point.z);
      }
      pos.needsUpdate = true;
      fabricNormals(geo);
    };
    fitHood();
  }
  const helmets = {
    lightHelmet: helmetModel(head, "lightHelmet", isBot),
    helmet: helmetModel(head, "helmet", isBot),
    heavyHelmet: helmetModel(head, "heavyHelmet", isBot),
  };
  return { head, cut, helmets, fitHood };
}

function helmetModel(head, tier, isBot) {
  const helmet = equipment(head, tier);
  if (!isBot) helmetBadge(helmet);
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
  armor.visible = med.visible = false;
  return { armor, med };
}
function armModel(parent, s, isBot) {
  const upper = group(parent),
    lower = group(parent);
  if (!isBot) lower.scale.set(0.91, 1, 0.94);
  return {
    upper,
    lower,
    bone: isBot ? 0.307 : armReach,
    height: isBot ? 0.441 : 0.453,
    sleeve: isBot ? null : sleeveMesh(parent, s),
    hand: isBot ? null : handModel(parent, lower, s, gloveGeometry, fabric),
  };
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
) {
  const { upper, lower, sleeve, bone, height } = limb;
  upper.position.set(
    0.224 * s,
    height + impact * 0.12 + shrug,
    -0.017 + impact * 0.29,
  );
  // The supporting shoulder rolls forward before the arm reaches full extension.
  const roll =
    Math.min(0.088, Math.max(0, upper.position.distanceTo(target) - 0.59)) *
    extend;
  upper.position.z -= roll;
  upper.position.x -= s * 0.29 * roll;
  dir.subVectors(target, upper.position);
  let length = dir.length();
  dir.normalize();
  if (sleeve && length > 1.99 * bone) {
    // Never stretch the bones towards a target out of reach.
    length = 1.99 * bone;
    target.copy(upper.position).addScaledVector(dir, length);
  }
  // swing carries the elbow from behind the ribs out under the gun.
  bend.set(s * (0.46 + flare), -1, 0.49 - swing);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  elbow
    .copy(upper.position)
    .addScaledVector(dir, length * 0.5)
    .addScaledVector(
      bend,
      Math.sqrt(Math.max(0, bone ** 2 - length ** 2 * 0.25)),
    );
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
  if (sleeve && draw) fitHand(limb, s);
}
export function hero(world, isBot = false, weaponIndex = 0) {
  const root = group(world);
  root.userData.simple = isBot;
  root.userData.tailored = !isBot;
  const body = group(root),
    pelvis = group(body),
    chest = group(body);
  const shadow = blob(world, 0, 0, 1.35, 0.95, 0.6);
  body.scale.set(0.746, 1, 0.816);
  let torso, jacket, pressed;
  if (!isBot) {
    torso = bindWaist(playerPart(chest, "chest", "jacket"), pelvis, chest);
    jacket = torso.geometry;
    pressed = pressedJacket(jacket);
  }
  const harness = isBot ? group(chest) : equipment(chest, "harness");
  const { head, cut, helmets, fitHood } = headModel(chest, isBot);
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
  let bag = pack;
  const supplies = isBot ? null : supplyModels(chest);
  const legs = sides.map((s) => legModel(pelvis, s)),
    arms = sides.map((s) => armModel(chest, s, isBot));
  if (!isBot) bindSeat(playerPart(pelvis, "pelvis", "fabric"), pelvis, legs);
  // The holster on the right thigh is only full while the pistol is stowed.
  let holstered = null;
  if (!isBot) {
    holstered = group(legs[1].hip);
    holstered.scale.set(0.91, 1, 0.95);
    playerPart(holstered, "sidearm", "fabric");
    holstered.visible = false;
  }
  const care = isBot ? null : fieldCare(chest, head, arms, reach);
  const adjustFeet = footwork(legs, body.scale);
  const dye = isBot ? null : uniformDye(body);
  if (isBot) torso = patrolBody(body, pelvis, chest, head, arms, legs);
  const hold = group(chest),
    guns = isBot ? [] : weapons.map((_, i) => rifle(hold, i));
  if (isBot) guns[weaponIndex] = rifle(hold, weaponIndex);
  let pistol = false,
    activeGun = null,
    unarmed = false,
    punchTime = 0,
    punchSide = 1;
  function punch() {
    punchTime = 0.36;
    punchSide *= -1;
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
    course = 0;
  let airBlend = 0,
    lead = 1,
    gripped = false,
    mount = null;
  function dress(p) {
    const kit = p.worn;
    pistol = p.index === 1;
    unarmed = p.index === FISTS;
    if (!isBot) for (const limb of arms) limb.bone = unarmed ? freeReach : armReach;
    if (activeGun !== guns[p.index]) resetShot();
    activeGun = guns[p.index];
    weaponIndex = p.index;
    if (unarmed) {
      gripped = false;
      mount = null;
      punchTime = 0;
    }
    cut.visible = isBot && !kit.helmet;
    const tier = items[kit.helmet]?.base ?? (kit.helmet && "helmet");
    for (const id in helmets) helmets[id].visible = id === tier;
    lightVest.visible = String(kit.vest).startsWith("lightVest");
    basicVest.visible = items[kit.vest]?.base === "basicVest";
    vest.visible = !!kit.vest && !lightVest.visible && !basicVest.visible;
    bag = packs[kit.pack] ?? pack;
    for (const id in packs) packs[id].visible = !!kit.pack && packs[id] === bag;
    bag.position.z = kit.vest ? (isBot ? 0.056 : 0.036) : 0;
    harness.visible = !!kit.pack && !kit.vest;
    if (pressed) torso.geometry = kit.vest ? pressed : jacket;
    guns.forEach((g, i) => {
      g.root.visible = i === p.index;
      g.update(p.mods[i]);
    });
    if (holstered) holstered.visible = p.sidearm === 1 && !pistol;
    if (unarmed) return;
    const mods = p.mods[p.index];
    gripped = !!mods.grip;
    mount = mods.grip;
    tip.position.copy(activeGun.sockets.Muzzle);
    if (mods.muzzle === "phantom") {
      tip.position.y = activeGun.parts.phantom.position.y;
      tip.position.z -= 0.28;
    } else tip.position.z -= mods.muzzle ? 0.19 : 0.005;
  }
  const targetLocal = new V();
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
      runningJump = false,
      reload = 0,
      bolt = 0,
      pitch = 0,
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
    } = {},
  ) {
    const { phase, speed, stairs } = gait;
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
    airBlend = T.MathUtils.damp(airBlend, air ? 1 : 0, air ? 15 : 32, dt);
    const weight = travel * (1 - airBlend);
    const sprint = T.MathUtils.smoothstep(run, 0, 1) * pace * travel;
    const carry = carryWeight(gait);
    const ready = gait.brace * (1 - carry);
    const plant = ready * (1 - airBlend);
    // Draw the stock in before lifting it to the cheek.
    const draw = 4 * carry * (1 - carry) * gait.brace;
    const strafe = lateral * weight;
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
      hipTurn = (0.54 - 0.1 * ads) * course;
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
      -Math.cos(support * 2) * weight * (1 - 0.53 * plant) * (1 - 0.7 * stairs);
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
    const height =
      0.905 -
      0.075 * hill * (1 - low) -
      (0.041 + 0.019 * pace - 0.016 * stride) * weight +
      (0.016 + 0.015 * pace - 0.009 * stride + 0.004 * sprint) *
        bounce *
        (1 - 0.64 * low) -
      (0.055 + 0.035 * weight) * stairs * (1 - 0.75 * low) -
      0.136 * landing -
      0.047 * airBlend -
      (0.33 - 0.05 * weight) * low -
      0.011 * rest -
      0.025 * Math.abs(drive) -
      0.079 * compression -
      0.029 * Math.abs(cut) -
      0.049 * plant * (1 - low) -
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
        0.019 * forwardLean,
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
      0.092 * climb * forward -
      0.147 * landing -
      0.119 * drive * (1 - 0.76 * gait.brace) -
      0.095 * compression +
      0.012 * breath -
      0.24 * low -
      0.06 * ads -
      0.055 * plant +
      pitch * (0.36 - 0.16 * low) +
      (isBot ? 0 : 0.026 * weight * forward + 0.085 * sprint + 0.06 * plant);
    pelvis.rotation.y =
      (0.112 + 0.053 * sprint) * twist * (1 - 0.46 * plant) -
      hipTurn -
      side * brace * (0.08 + (isBot ? 0.1 : 0.3) * ads) +
      0.81 * lag +
      gait.hipLag * weight +
      0.14 * cut;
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
          (isBot ? 0 : 0.13 * weight * (1 - ads) + 0.14 * settled)) -
        (isBot ? 0 : (0.2 - 0.12 * ads) * hipTurn) -
        (0.078 + 0.038 * stride + 0.026 * sprint) *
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
        side * (0.067 * action - 0.07 * settled),
      "YXZ",
    );
    head.position.set(
      side * (pistol ? 0.015 : isBot ? 0.052 : 0.042) * cheek,
      isBot ? 0.69 - 0.035 * cheek : playerHead - (pistol ? 0.032 : 0.042) * cheek,
      -0.045 - (isBot ? 0.018 * cheek : 0.022 + 0.014 * cheek),
    );
    head.rotation.set(
      // The player's head leads the neck and nods slightly.
      (isBot ? 0 : -0.07) * (1 - cheek) +
      pitch * 0.86 -
        chest.rotation.x * 0.76 -
        (0.32 - 0.17 * pose.lift) * grip -
        0.088 * landing -
        // The head comes down to the sight, not the gun up to the eye.
        (isBot ? 0 : pistol ? 0.1 : 0.17) * cheek +
        0.18 * shot.settle,
      -chest.rotation.y -
        side * 0.115 * grip +
        (0.04 * Math.sin(t * 1.7) + 0.09 * rest * Math.sin(t * 0.81)) * brace,
      -0.033 * ads * side -
        (isBot ? 0.055 : 0.075) * side * cheek -
        side * 0.043 * ready +
        0.032 * rest * Math.sin(t * 1.6) -
        0.56 * chest.rotation.z,
    );
    // The straps constrain the pack, with a small delayed rise on each step.
    bag.position.y =
      -0.015 * weight * Math.cos(2 * support - 0.91) +
      0.023 * landing +
      0.023 * compression;
    bag.rotation.z = 0.039 * shoulders + 0.035 * bank + side * 0.13 * impact;

    const tuck = runningJump
      ? 0.57 * T.MathUtils.smoothstep(vy, -3.8, 0.4)
      : T.MathUtils.smoothstep(vy, -6.4, -0.2);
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
      const leading = s === lead;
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
        -step.toe * weight * ahead * (1 - compact) * (1 - 0.32 * plant) -
        airBlend * ((leading ? 0.09 : 0.51) * tuck + 0.095);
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
          : hipTurn + 0.4 * (course - hipTurn));
      limb.target.set(
        s * width * (isBot ? 1 : Math.cos(hipTurn)) +
          (lateral * swing) / body.scale.x,
        0.093 +
          step.lift * weight * (1 - compact) * (1 - 0.32 * plant) * (1 - 0.48 * stairs) +
          airBlend * (0.045 + (leading ? 0.305 : 0.13) * tuck),
        (-forward * swing) / body.scale.z -
          stance +
          0.024 * low +
          s *
            (isBot
              ? 0.055 * strafe + 0.06 * diagonal
              : (width * Math.sin(hipTurn) * body.scale.x) / body.scale.z) +
          airBlend * (leading ? -0.12 - 0.18 * tuck : 0.09 + 0.14 * tuck),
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
    const pump = Math.sin(phase - 0.65) * weight;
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
      hold.position.x -= side * (0.122 * rest + 0.02 * liftGun);
      // Low and forward enough that neither wrist has to fold back.
      hold.position.y -= (mount === "grip" ? 0.05 : 0.1) * rest + 0.03 * (1 - rest);
      hold.position.z +=
        0.03 * shouldering -
        0.03 * liftGun +
        (mount === "grip" ? 0.05 - 0.05 * liftGun : -0.033 * rest);
    } else if (!isBot) {
      // Aim with both arms almost straight.
      hold.position.x += side * 0.03 * liftGun;
      hold.position.y -= 0.06 * rest;
      hold.position.z -= 0.03 * rest + 0.06 * liftGun;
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
    // Let the stock leave the shoulder and carry the gun diagonally across
    // the ribs. At full sprint the hands follow the chest, independent of aim.
    if (tuckGun > 0) {
      const follow = Math.sin(phase - 1.08) * weight;
      const lift = Math.sin(2 * support - 0.85) * weight;
      carryPosition.set(
        side * (pistol ? 0.1 : isBot ? 0.135 : 0.07) + 0.038 * pump - 0.025 * cut,
        (pistol ? 0.276 : 0.334) +
          0.016 * lift +
          0.021 * side * pump -
          0.04 * landing,
        (pistol ? (isBot ? -0.365 : -0.43) : isBot ? -0.322 : -0.36) + 0.035 * side * follow,
      );
      carryAngles.set(
        (pistol ? -0.78 : -0.47) + 0.052 * side * follow + 0.029 * lift,
        side * (pistol ? (isBot ? 0.78 : 0.3) : isBot ? 1.3 : 0.8) + 0.097 * pump,
        side * (pistol ? 0.14 : 0.32) + 0.062 * follow,
      );
      hold.position.lerp(carryPosition, tuckGun);
      hold.quaternion.slerp(carryRotation.setFromEuler(carryAngles), tuckGun);
    }
    // Walking without aiming: muzzle low and angled across the body instead
    // of tracking the crosshair. Aiming or firing restores it at once.
    const patrol =
      shouldering * (1 - gait.brace) * (1 - sight) * weight * (1 - tuckGun);
    if (patrol > 0) {
      hold.position.x -= side * 0.03 * patrol;
      hold.position.y -= 0.035 * patrol;
      hold.rotateY(side * 0.3 * patrol);
      hold.rotateX(-0.42 * patrol);
      hold.rotateZ(side * 0.12 * patrol);
      if (!isBot) {
        // Keep the supporting elbow bent and clear of the ribs.
        hold.position.x -= side * 0.035 * patrol;
        hold.position.y += 0.045 * patrol;
        hold.position.z -= 0.012 * patrol;
      }
    }
    // Standing easy, a rifle hangs across the chest with the muzzle down.
    // The trigger elbow stands out, the support elbow goes back past the ribs.
    const slung = isBot || pistol ? 0 : rest * (1 - load) * (1 - swap) * (1 - ads);
    if (slung > 0) {
      carryPosition.set(side * 0.045, 0.23 + 0.005 * breath, -0.3);
      carryAngles.set(-0.45, side * 1.18, -side * (mount === "grip" ? 0.42 : 0.24));
      hold.position.lerp(carryPosition, slung);
      hold.quaternion.slerp(carryRotation.setFromEuler(carryAngles), slung);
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
    const jab = Math.sin(Math.PI * Math.pow(1 - punchTime / 0.36, 0.62));
    if (unarmed) {
      chest.rotation.y =
        -shoulders * 0.18 + punchSide * jab * 0.41 - 0.12 * rest - 0.14 * low;
      head.rotation.y =
        -chest.rotation.y * 0.8 + 0.06 * Math.sin(t * 1.1) * rest;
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
      const relaxed = !supply && punchTime === 0 && ads < 0.3;
      for (const { hand } of arms) if (hand) showHand(hand, relaxed ? "open" : "fist");
    }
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
      // Straighten the back behind the gun. The head and the gun keep their
      // place, so the chest opens and the arms gain room.
      const open = (pistol ? 0.045 : 0.075) * liftGun * (1 - 0.6 * low);
      upright.set(1, 0, 0);
      counter.setFromAxisAngle(upright, -open);
      for (const part of [head, hold]) {
        part.position.applyQuaternion(counter);
        part.quaternion.premultiply(counter);
      }
      chest.rotation.x += open;
      // The neck and the stock follow the shoulders part of the way back.
      head.position.z += 0.3 * open;
      if (!pistol) hold.position.z += 0.35 * open;
    }
    // Aiming is bladed: the shoulder with the stock goes back and the support
    // shoulder forward. The torso turns under the head and the gun, which keep
    // their place on the sight line.
    if (!isBot && liftGun) {
      // Sidestepping towards the support hand turns the hips the other way, so
      // the waist twists less.
      const apart = T.MathUtils.clamp(-side * hipTurn, 0, 0.7);
      const turned = side * (pistol ? 0.19 : 0.27) * liftGun * (1 - 0.5 * apart);
      upright
        .set(0, 1, 0)
        .applyQuaternion(counter.copy(chest.quaternion).invert());
      counter.setFromAxisAngle(upright, turned);
      for (const part of [head, hold]) {
        part.position.applyQuaternion(counter);
        part.quaternion.premultiply(counter);
      }
      chest.rotation.y -= turned;
      if (!pistol) {
        // The stock follows the shoulder back and the cheek follows the stock.
        hold.translateX(side * 0.033 * liftGun);
        hold.translateZ(0.045 * liftGun);
        head.position.x += side * 0.018 * liftGun;
      }
    }
    fitHood?.();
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
          sign * (0.282 + 0.15 * settled - 0.14 * extend - 0.065 * low),
          -0.137 +
            0.065 * settled +
            0.09 * weight +
            0.14 * sprint +
            0.33 * ads +
            0.21 * low +
            0.48 * extend +
            0.052 * Math.abs(sway) +
            0.012 * breath +
            sign * 0.012 * rest,
          -0.109 +
            sign * 0.044 * rest -
            0.17 * low +
            0.31 * sway -
            0.15 * sprint -
            0.21 * ads -
            0.44 * extend,
        );
        reach(limb, sign, hand);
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
            0.09 * arc +
            // Keep both elbows clear of the torso and vest in every armed pose.
            0.62 +
            (isBot
              ? 0
              : supportHand * (1.55 - (pistol ? 0.6 : 1.4) * liftGun -
                  (mount === "grip" ? 0.7 : 0) * (1 - slung) -
                  1.85 * slung)) -
            // A forearm in line with the grip keeps the firing wrist straight.
            (isBot ? 0 : (pistol ? 0.25 : 0.72 - 0.3 * Math.max(rest, liftGun)) * (1 - supportHand)) +
            // Open the rifle-side elbow as the stock seats against the shoulder.
            // At rest it stands off the ribs, so the arm reads apart from the body.
            (isBot || pistol
              ? 0
              : (0.88 * liftGun + (mount === "grip" ? 0.6 : 1.4) * rest * (1 - liftGun)) *
                (1 - supportHand)) +
            (pistol ? 1.35 : 0.12) * rest -
            (pistol ? 0.45 : 0) * liftGun * (1 - supportHand) +
            0.032 * breath +
            (0.081 + 0.065 * stride) * shoulders * sides[i],
          // The player's shoulders stay down while the gun comes up.
          (isBot ? (pistol ? 0.024 : 0.055) * (1 - supportHand) : -0.012) *
            liftGun -
            0.012 * stride * sides[i] * shoulders,
          supportHand * shouldering,
          0.15 -
            0.35 * slung * supportHand +
            (0.12 + (pistol ? 0.2 : isBot ? 0.6 : -0.32) * liftGun) *
              (1 - supportHand),
          draw,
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
  };
}
// Patrols use the same local meshes. Only the joint transforms vary per bot.
const uniforms = [
  [0x9f4338, 0x744235, 0x786952],
  [0x475c72, 0x354558, 0x595b58],
  [0x82734b, 0x6d5f3d, 0x434c51],
  [0x456255, 0x31493e, 0x645648],
  // Team deathmatch: blue and red.
  [0x2c66b4, 0x224c86, 0x3d4856],
  [0xb8382a, 0x8a2a20, 0x4d3f3a],
];
const sharedBotMeshes = [];
export function enemy(world, index = 0, raider = false, look = {}) {
  const weaponIndex =
    look.gun ?? (index === 8 ? 2 : index % 3 === 2 || index === 9 ? 3 : 0);
  const bot = hero(world, true, weaponIndex);
  bot.weaponIndex = weaponIndex;
  const meshes = [];
  bot.root.traverse((node) => {
    if (node.isMesh) meshes.push(node);
  });
  const variant = look.variant ?? (raider ? 3 : index % 3);
  const key = variant * weapons.length + weaponIndex;
  if (!sharedBotMeshes[key]) {
    const palette = uniforms[variant];
    const colors = new Map([
      [0x90372f, palette[0]],
      [0x72392f, palette[1]],
      [0x733e34, palette[1]],
      [pants, palette[2]],
    ]);
    for (const m of meshes) {
      // Compact only the template retained by this team/weapon combination.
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
