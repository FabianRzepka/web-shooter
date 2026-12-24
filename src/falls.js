import R from "@dimforge/rapier3d-compat";
import { Matrix4, Quaternion, Vector3 as V } from "three";

const up = new V(0, 1, 0);
const unit = new V(1, 1, 1);
const point = (node, y = 0) => new V(0, y, 0).applyMatrix4(node.matrixWorld);

// How each hit topples the body. spin: rad/s around the feet, away from the
// shooter. snap: extra rotation of the neck and chest. sweep: m/s at the
// shins. brace: seconds in which the muscles still resist the fall, so the
// body tips over as a whole instead of crumpling on the spot.
const blows = {
  head: {
    spin: 1.9,
    neck: 11,
    chest: 3.6,
    sweep: -0.5,
    twist: 0.5,
    brace: 0.62,
  },
  body: { spin: 1.5, neck: -3, chest: 1.8, sweep: 0, twist: 1.6, brace: 0.42 },
  legs: {
    spin: -0.9,
    neck: 0,
    chest: -1.2,
    sweep: 2.6,
    twist: 0.6,
    brace: 0.2,
  },
  // Bleeding out: the knees give way and the body sinks forward.
  none: {
    spin: -0.7,
    neck: -1.5,
    chest: -0.8,
    sweep: 0,
    twist: 0.3,
    brace: 0.12,
  },
};

// Rigid bodies start in a common world orientation. The colliders follow
// the pose, and the bind matrices preserve the meshes' nonuniform scale.
export async function createFalls(walls, terrainCollider) {
  await R.init();
  const world = new R.World({ x: 0, y: -13, z: 0 });
  world.numSolverIterations = 8;
  const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
  function block(x, y, z, w, h, d, angle = 0) {
    if (h <= 0) return;
    return world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setRotation({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) })
        .setFriction(0.82),
      fixed,
    );
  }
  if (terrainCollider) world.createCollider(terrainCollider(R).setFriction(0.82), fixed);
  else block(0, -0.5, 0, 240, 1, 224);
  const solids = walls.map(({ x, y, z, w, h, d, angle }) =>
    block(x, (h + y) / 2, z, w, h - y, d, angle),
  );
  // Build the broad phase for the static walls while loading. Otherwise the
  // first ragdoll of a raid pays for it: a ~100 ms stall on the first kill.
  world.step();
  const active = [];
  let elapsed = 0;
  // keep: the fallen body stays until clear(), as the player's does.
  function drop(bot, velocity, keep = false, zone = "body") {
    const old = active.findIndex((fall) => fall.bot === bot);
    if (old >= 0) release(old);
    const {
      root,
      rig: { pelvis, chest, head, arms, legs },
    } = bot;
    root.updateWorldMatrix(true, true);
    bot.hold.visible = false;
    bot.shadow.visible = false;
    const parts = [];
    const blow = blows[zone] ?? blows.body;
    const push = velocity.clone().setY(0);
    if (push.lengthSq() < 1e-6)
      push.set(0, 0, 1).applyQuaternion(root.quaternion);
    push.normalize();
    // Rotating around this axis tips an upright body along the bullet.
    const tip = new V().crossVectors(up, push);
    const ground = root.getWorldPosition(new V());
    const axis = new V(1, 0, 0).applyQuaternion(root.quaternion);
    // Elbows and knees fold in the plane they are already bent in.
    function bendOf(a, b, c, straight) {
      const first = b.clone().sub(a).normalize(),
        second = c.clone().sub(b).normalize();
      const normal = first.clone().cross(second);
      const flex = Math.atan2(normal.length(), first.dot(second));
      return flex < 0.12
        ? { normal: axis.clone().multiplyScalar(straight), flex: 0 }
        : { normal: normal.normalize(), flex };
    }
    function segment(
      node,
      from,
      to,
      r,
      mass,
      { parent, anchor, hinge, reach, grip = 1, spin = 0, sweep = 0 } = {},
    ) {
      const center = from.clone().lerp(to, 0.5);
      const line = to.clone().sub(from);
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(...center.toArray())
          .setAngularDamping(1.5)
          .setLinearDamping(0.2),
      );
      const shape = R.ColliderDesc.capsule(
        Math.max(0.01, line.length() / 2 - r * 0.65),
        r,
      )
        .setRotation(new Quaternion().setFromUnitVectors(up, line.normalize()))
        .setMass(mass)
        .setFriction(0.8)
        .setCollisionGroups(0x00020001);
      world.createCollider(shape, body);
      const turn = tip.clone().multiplyScalar(blow.spin);
      const speed = turn.clone().cross(center.clone().sub(ground));
      speed.addScaledVector(push, sweep);
      body.setLinvel(speed, true);
      body.setAngvel(turn.addScaledVector(tip, spin), true);
      if (parent) {
        const a = anchor.clone().sub(parent.center),
          b = anchor.clone().sub(center);
        const data = hinge
          ? R.JointData.revolute(a, b, hinge.normal)
          : R.JointData.spherical(a, b);
        const joint = world.createImpulseJoint(data, parent.body, body, true);
        if (hinge) joint.setLimits(-hinge.flex, 2.35 - hinge.flex);
      }
      const bind = new Matrix4()
        .makeTranslation(-center.x, -center.y, -center.z)
        .multiply(node.matrixWorld);
      // The player's head solves its own matrix, so it gets back what it had.
      const own = node.matrixAutoUpdate ? null : node.matrix.clone();
      node.matrixAutoUpdate = false;
      const part = {
        node,
        own,
        body,
        center,
        bind,
        mass,
        parent,
        grip,
        reach: hinge ? Infinity : reach,
      };
      parts.push(part);
      return part;
    }
    const base = segment(
      pelvis,
      point(pelvis, -0.09),
      point(pelvis, 0.1),
      0.136,
      9,
    );
    const torso = segment(
      chest,
      point(chest, 0.09),
      point(chest, 0.5),
      0.158,
      16,
      {
        parent: base,
        anchor: point(chest, 0.11),
        reach: 0.6,
        spin: blow.chest,
      },
    );
    const twist = torso.body.angvel();
    twist.y += blow.twist * (Math.random() < 0.5 ? -1 : 1);
    torso.body.setAngvel(twist, true);
    segment(head, point(head, -0.05), point(head, 0.16), 0.123, 4, {
      parent: torso,
      anchor: point(head, -0.1),
      reach: 0.8,
      // A loose neck lets the head lead the fall.
      grip: 0.25,
      spin: blow.neck,
      sweep: zone === "head" ? 1.2 : 0,
    });
    for (const { hip, knee, foot } of legs) {
      const thigh = segment(hip, point(hip), point(knee), 0.085, 6, {
        parent: base,
        anchor: point(hip),
        reach: 1.25,
        sweep: blow.sweep * 0.4,
      });
      segment(knee, point(knee), point(foot, -0.04), 0.079, 4, {
        parent: thigh,
        anchor: point(knee),
        hinge: bendOf(point(hip), point(knee), point(foot), -1),
        sweep: blow.sweep,
      });
    }
    const sleeves = [];
    for (const { upper, lower, sleeve } of arms) {
      const arm = segment(upper, point(upper), point(lower), 0.069, 3, {
        parent: torso,
        anchor: point(upper),
        reach: 1.75,
        grip: 0.12,
      });
      segment(lower, point(lower), point(lower, -0.34), 0.062, 2, {
        parent: arm,
        anchor: point(lower),
        hinge: bendOf(point(upper), point(lower), point(lower, -0.305), 1),
        grip: 0.12,
      });
      if (sleeve) sleeves.push({ upper, lower, sleeve });
    }
    active.push({
      bot,
      parts,
      sleeves,
      chest,
      age: 0,
      time: 0,
      brace: blow.brace,
      keep,
    });
  }
  function release(i) {
    const [{ bot, parts, keep }] = active.splice(i, 1);
    bot.root.visible = keep;
    bot.shadow.visible ||= keep;
    bot.hold.visible = true;
    for (const { node, own, body } of parts) {
      node.matrixAutoUpdate = !own;
      if (own) node.matrix.copy(own);
      else node.updateMatrix();
      node.matrixWorldNeedsUpdate = true;
      world.removeRigidBody(body);
    }
  }
  const pose = new Matrix4(),
    rotation = new Quaternion(),
    frame = new Quaternion(),
    lean = new V(),
    change = new V();
  // Every body starts unrotated, so the relative rotation is the deviation
  // from the pose at death. Muscles pull it back while the brace lasts, and
  // the joints without hinges never turn past their reach.
  function tense(fall) {
    const strength = Math.max(0, 1 - (fall.time / fall.brace) ** 2);
    for (const { body, parent, mass, reach, grip } of fall.parts) {
      if (!parent) continue;
      frame.copy(parent.body.rotation());
      rotation.copy(frame).invert().multiply(turned.copy(body.rotation()));
      if (rotation.w < 0)
        rotation.set(-rotation.x, -rotation.y, -rotation.z, -rotation.w);
      const sine = Math.hypot(rotation.x, rotation.y, rotation.z);
      const angle = 2 * Math.atan2(sine, rotation.w);
      lean.set(rotation.x, rotation.y, rotation.z);
      if (sine > 1e-6) lean.divideScalar(sine).applyQuaternion(frame);
      const over = angle - reach;
      if (strength <= 0 && over <= 0.02) continue;
      const a = body.angvel(),
        b = parent.body.angvel();
      change.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const along = change.dot(lean);
      change
        .addScaledVector(lean, -angle * 9)
        .multiplyScalar(0.75 * strength * grip);
      if (over > 0)
        change.addScaledVector(
          lean,
          Math.min(0, along - Math.min(4, over * 8)) -
            Math.min(0, change.dot(lean)),
        );
      // Share the correction, so the pair keeps its momentum.
      const share = parent.mass / (mass + parent.mass);
      body.setAngvel(
        {
          x: a.x + change.x * share,
          y: a.y + change.y * share,
          z: a.z + change.z * share,
        },
        true,
      );
      parent.body.setAngvel(
        {
          x: b.x - change.x * (1 - share),
          y: b.y - change.y * (1 - share),
          z: b.z - change.z * (1 - share),
        },
        true,
      );
    }
    fall.time += 1 / 60;
  }
  const turned = new Quaternion(),
    local = new Matrix4();
  function step(dt) {
    if (!active.length) return;
    elapsed += dt;
    while (elapsed >= 1 / 60) {
      for (const fall of active) tense(fall);
      world.step();
      elapsed -= 1 / 60;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      const fall = active[i];
      fall.age += dt;
      if (fall.age > 6 && !fall.keep) {
        release(i);
        continue;
      }
      // The frame of the killing shot still animates the player once.
      fall.bot.hold.visible = false;
      fall.bot.rig.torso?.apron?.settle(dt);
      // Parents precede children, including the independent elbow groups.
      for (const { body, node, bind } of fall.parts) {
        pose
          .compose(body.translation(), rotation.copy(body.rotation()), unit)
          .multiply(bind);
        node.matrix.copy(node.parent.matrixWorld).invert().multiply(pose);
        node.matrixWorld.copy(pose);
        node.matrixWorldNeedsUpdate = true;
      }
      // The operator's sleeves are drawn in chest space, not on the arm bones.
      if (fall.sleeves.length) local.copy(fall.chest.matrixWorld).invert();
      for (const { upper, lower, sleeve } of fall.sleeves)
        sleeve(
          point(upper).applyMatrix4(local),
          point(lower).applyMatrix4(local),
          point(lower, -0.305).applyMatrix4(local),
        );
    }
  }
  return {
    drop,
    step,
    // Follow the walls that take part only in some raids, see setWall().
    refresh() {
      walls.forEach(({ x, y, z, h, home }, i) => {
        if (home) solids[i].setTranslation({ x, y: (h + y) / 2, z });
      });
      world.step();
    },
    // End one fall early, so the fighter can stand up at a spawn point.
    recall(bot) {
      const i = active.findIndex((fall) => fall.bot === bot);
      if (i >= 0) release(i);
    },
    clear() {
      while (active.length) release(0);
      elapsed = 0;
    },
    dispose() {
      world.free();
    },
  };
}
