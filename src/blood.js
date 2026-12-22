import * as T from "three";

// Blood has its own pool, so long bursts of sparks never cut it short.
const red = [0xb01018, 0x8a0a11, 0xc9181f];
function mistTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  for (const [x, y, r] of [
    [32, 32, 30],
    [21, 27, 17],
    [42, 24, 15],
    [38, 43, 18],
    [23, 42, 13],
  ]) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#ffffff8c");
    g.addColorStop(0.5, "#ffffff40");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
  }
  return new T.CanvasTexture(canvas);
}
export function createBlood(scene) {
  const shape = new T.SphereGeometry(1, 7, 5);
  // All drops share one draw call.
  const swarm = new T.InstancedMesh(shape, new T.MeshBasicMaterial(), 240);
  swarm.frustumCulled = false;
  swarm.visible = false;
  scene.add(swarm);
  const tint = new T.Color();
  const drops = Array.from({ length: swarm.count }, (_, i) => {
    swarm.setColorAt(i, tint.set(red[i % red.length]));
    return {
      at: new T.Vector3(),
      v: new T.Vector3(),
      life: 0,
      span: 1,
      size: 0,
    };
  });
  const heading = new T.Vector3(),
    stretch = new T.Vector3(),
    turn = new T.Quaternion(),
    matrix = new T.Matrix4();
  const map = mistTexture();
  const clouds = Array.from({ length: 14 }, () => {
    const mesh = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: 0x9c0d14,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, v: new T.Vector3(), life: 0, span: 1, size: 0, alpha: 0 };
  });
  let nextDrop = 0,
    nextCloud = 0;
  const random = (a, b) => a + Math.random() * (b - a);
  // power: 1 for an ordinary hit, 2 for the head, more for the killing shot.
  function spray(at, dir, power = 1) {
    const count = Math.round(22 * power);
    for (let i = 0; i < count; i++) {
      const drop = drops[nextDrop++ % drops.length];
      // A third splashes back towards the shooter, where it is easy to see.
      const back = i % 3 === 0;
      drop.span = drop.life = random(0.4, 0.75);
      // Mostly fine spray with a few heavy drops.
      drop.size = (0.008 + 0.02 * Math.random() ** 2) * (0.85 + 0.25 * power);
      drop.at.copy(at);
      drop.v
        .set(random(-1, 1), random(-0.3, 1.5), random(-1, 1))
        .multiplyScalar(1.1 + 0.35 * power)
        .addScaledVector(dir, back ? -random(0.8, 2) : random(1.5, 3 + power));
    }
    swarm.visible = true;
    for (let i = 0; i < Math.ceil(power * 1.5); i++) {
      const cloud = clouds[nextCloud++ % clouds.length];
      cloud.span = cloud.life = random(0.28, 0.42);
      cloud.size = random(0.3, 0.42) * (0.65 + 0.35 * power);
      cloud.alpha = Math.min(0.95, 0.62 + 0.14 * power);
      cloud.mesh.position.copy(at).addScaledVector(dir, i ? 0.12 * i : -0.14);
      cloud.mesh.material.rotation = random(0, 6.28);
      cloud.v.copy(dir).multiplyScalar(i ? 1.1 : -0.4);
      cloud.v.y += 0.25;
      cloud.mesh.visible = true;
    }
  }
  function step(dt) {
    if (swarm.visible) moveDrops(dt);
    moveClouds(dt);
  }
  function moveDrops(dt) {
    let alive = false;
    for (const [i, drop] of drops.entries()) {
      drop.life = Math.max(0, drop.life - dt);
      alive ||= drop.life > 0;
      drop.v.y -= 9 * dt;
      drop.at.addScaledVector(drop.v, dt);
      // Stretch along the flight, so fast drops read as streaks.
      const size = drop.size * Math.min(1, (3 * drop.life) / drop.span);
      const speed = drop.v.length();
      turn.setFromUnitVectors(
        T.Object3D.DEFAULT_UP,
        heading.copy(drop.v).divideScalar(speed || 1),
      );
      stretch.set(size, size * (1 + Math.min(2.5, speed * 0.5)), size);
      swarm.setMatrixAt(i, matrix.compose(drop.at, turn, stretch));
    }
    swarm.instanceMatrix.needsUpdate = true;
    swarm.visible = alive;
  }
  function moveClouds(dt) {
    for (const cloud of clouds) {
      if (cloud.life <= 0) continue;
      cloud.life -= dt;
      cloud.mesh.visible = cloud.life > 0;
      const t = 1 - Math.max(0, cloud.life) / cloud.span;
      cloud.mesh.position.addScaledVector(cloud.v, dt);
      cloud.mesh.scale.setScalar(cloud.size * (0.45 + 0.9 * Math.sqrt(t)));
      cloud.mesh.material.opacity = cloud.alpha * (1 - t);
    }
  }
  function clear() {
    swarm.visible = false;
    for (const drop of drops) drop.life = 0;
    for (const cloud of clouds) {
      cloud.life = 0;
      cloud.mesh.visible = false;
    }
  }
  return { spray, step, clear };
}
