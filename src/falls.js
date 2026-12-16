import R from "@dimforge/rapier3d-compat";
import { Matrix4, Quaternion, Vector3 as V } from "three";

const up = new V(0, 1, 0);
const unit = new V(1, 1, 1);
const point = (node, y = 0) => new V(0, y, 0).applyMatrix4(node.matrixWorld);

// Rigid bodies start in a common world orientation. The colliders follow
// the pose, and the bind matrices preserve the meshes' nonuniform scale.
export async function createFalls(walls) {
  await R.init();
  const world = new R.World({ x: 0, y: -13, z: 0 });
  world.numSolverIterations = 8;
  const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
  function block(x, y, z, w, h, d) {
    if (h <= 0) return;
    world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setFriction(0.82),
      fixed,
    );
  }
  block(0, -0.5, 0, 120, 1, 120);
  for (const { x, y, z, w, h, d } of walls)
    block(x, (h + y) / 2, z, w, h - y, d);
  const active = [];
  let elapsed = 0;
  function drop(bot, velocity) {
    const {
      root,
      rig: { pelvis, chest, head, arms, legs },
    } = bot;
    root.updateWorldMatrix(true, true);
    bot.hold.visible = false;
    bot.shadow.visible = false;
    const parts = [];
    const kick = velocity.clone().normalize().multiplyScalar(2.5);
    kick.y = 0.48;
    const axis = new V(1, 0, 0).applyQuaternion(root.quaternion);
    function segment(node, from, to, r, mass, parent, anchor, hinge) {
      const center = from.clone().lerp(to, 0.5);
      const line = to.clone().sub(from);
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(...center.toArray())
          .setLinvel(...kick.toArray())
          .setAngularDamping(2.4)
          .setLinearDamping(0.42),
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
      if (parent) {
        const a = anchor.clone().sub(parent.center),
          b = anchor.clone().sub(center);
        const data = hinge
          ? R.JointData.revolute(a, b, axis)
          : R.JointData.spherical(a, b);
        const joint = world.createImpulseJoint(data, parent.body, body, true);
        if (hinge) joint.setLimits(...hinge);
      }
      const bind = new Matrix4()
        .makeTranslation(-center.x, -center.y, -center.z)
        .multiply(node.matrixWorld);
      node.matrixAutoUpdate = false;
      const part = { node, body, center, bind };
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
      base,
      point(chest, 0.11),
      [-0.65, 0.55],
    );
    torso.body.setAngvel({ x: kick.z * 1.6, y: 0.6, z: -kick.x * 1.6 }, true);
    segment(
      head,
      point(head, -0.05),
      point(head, 0.16),
      0.123,
      4,
      torso,
      point(head, -0.1),
      [-0.65, 0.65],
    );
    for (const { hip, knee, foot } of legs) {
      const thigh = segment(
        hip,
        point(hip),
        point(knee),
        0.085,
        6,
        base,
        point(hip),
      );
      segment(
        knee,
        point(knee),
        point(foot, -0.04),
        0.079,
        4,
        thigh,
        point(knee),
        [-2, 0.3],
      );
    }
    for (const { upper, lower } of arms) {
      const arm = segment(
        upper,
        point(upper),
        point(lower),
        0.069,
        3,
        torso,
        point(upper),
      );
      segment(
        lower,
        point(lower),
        point(lower, -0.34),
        0.062,
        2,
        arm,
        point(lower),
        [-0.8, 1.9],
      );
    }
    active.push({ bot, parts, age: 0 });
  }
  function release(i) {
    const [{ bot, parts }] = active.splice(i, 1);
    bot.root.visible = false;
    bot.hold.visible = true;
    for (const { node, body } of parts) {
      node.matrixAutoUpdate = true;
      node.updateMatrix();
      world.removeRigidBody(body);
    }
  }
  const pose = new Matrix4(),
    rotation = new Quaternion();
  function step(dt) {
    if (!active.length) return;
    elapsed += dt;
    while (elapsed >= 1 / 60) {
      world.step();
      elapsed -= 1 / 60;
    }
    for (let i = active.length - 1; i >= 0; i--) {
      const fall = active[i];
      fall.age += dt;
      if (fall.age > 6) {
        release(i);
        continue;
      }
      // Parents precede children, including the independent elbow groups.
      for (const { body, node, bind } of fall.parts) {
        pose
          .compose(body.translation(), rotation.copy(body.rotation()), unit)
          .multiply(bind);
        node.matrix.copy(node.parent.matrixWorld).invert().multiply(pose);
        node.matrixWorld.copy(pose);
        node.matrixWorldNeedsUpdate = true;
      }
    }
  }
  return {
    drop,
    step,
    clear() {
      while (active.length) release(0);
      elapsed = 0;
    },
    dispose() {
      world.free();
    },
  };
}
