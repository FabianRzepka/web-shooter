import { box, ball, cyl, group, rod, flat, bake, pi, blob } from "./art.js";
const ink = 0x1c2737,
  navy = 0x506671,
  leather = 0x433832,
  gold = 0xaa8452,
  orange = 0xf26018,
  cream = 0xffebbc,
  aqua = 0x6e776a,
  teal = 0x303f46,
  light = flat(0xffce56);
function helmet(p, enemy = false) {
  const h = group(p, 0, 1.63, -0.026);
  const shell = enemy ? 0x673f46 : 0x647764,
    strip = enemy ? 0xf64b33 : 0xffae35;
  ball(h, ink, 0, -0.045, 0, 0.197, 0.228, 0.2, 1);
  box(h, 0x151f2c, 0, -0.018, -0.133, 0.37, 0.154, 0.164, 0.043);
  box(
    h,
    enemy ? 0xff653e : 0x2a97a8,
    0,
    0.002,
    -0.154,
    0.331,
    0.091,
    0.146,
    0.039,
  );
  ball(h, shell, 0, 0.106, 0.011, 0.255, 0.203, 0.261, 1);
  box(h, shell, 0, 0.074, 0.006, 0.457, 0.194, 0.467, 0.082);
  box(h, ink, 0, 0.029, 0, 0.47, 0.057, 0.509, 0.024);
  box(h, shell, 0, 0.015, -0.214, 0.427, 0.051, 0.172, 0.022);
  box(h, 0x242b2c, 0, 0.093, 0.239, 0.226, 0.103, 0.057, 0.017);
  box(h, strip, 0, 0.092, 0.271, 0.133, 0.036, 0.008);
  for (const s of [-1, 1]) {
    box(h, ink, s * 0.216, 0.058, 0.013, 0.067, 0.088, 0.294, 0.022);
    box(h, 0x323d38, s * 0.235, -0.03, 0.024, 0.094, 0.185, 0.142, 0.035);
    box(h, 0x677260, s * 0.275, -0.028, 0.024, 0.031, 0.131, 0.103, 0.012);
    box(h, ink, s * 0.137, 0.195, 0.079, 0.049, 0.036, 0.248, 0.01).rotation.x =
      0.45;
  }
  bake(h);
  return h;
}
function blaster(root, i) {
  const g = group(root, 0.314, 1.285, -0.39),
    c = i ? 0xa77142 : 0x69716a;
  box(g, ink, 0, 0, -0.18, 0.161, 0.168, 0.77, 0.032);
  box(g, navy, 0, 0.046, -0.186, 0.177, 0.114, 0.49, 0.032);
  box(g, c, 0, 0.033, -0.49, 0.192, 0.16, 0.28, 0.036);
  box(g, ink, 0, 0.127, -0.11, 0.095, 0.089, 0.148, 0.014);
  box(g, light, 0, 0.13, -0.032, 0.073, 0.052, 0.007);
  for (let j = 0; j < 3; j++)
    box(g, navy, 0, 0.033, -0.462 - 0.051 * j, 0.198, 0.064, 0.024);
  rod(
    g,
    navy,
    [0, 0, -0.56],
    [0, 0, i ? -0.77 : -0.92],
    0.064,
    i ? 0.108 : 0.058,
  );
  rod(g, c, [0, 0, -0.71], [0, 0, -0.768], 0.09);
  box(g, teal, 0, -0.131, -0.19, 0.119, 0.19, 0.15, 0.01).rotation.x = 0.29;
  if (i) rod(g, ink, [0, -0.085, -0.37], [0, -0.085, -0.74], 0.075);
  bake(g);
  return g;
}
export function hero(world) {
  const root = group(world),
    body = group(root),
    torso = group(body);
  const shadow = blob(world, 0, 0, 1.52, 1.11, 0.6);
  cyl(torso, navy, 0, 1.09, 0, 0.347, 0.239, 0.562, 9).scale.z = 0.68;
  box(torso, ink, 0, 0.86, 0, 0.537, 0.19, 0.347, 0.073);
  for (const s of [-1, 1]) {
    box(torso, leather, 0.251 * s, 0.91, 0, 0.138, 0.184, 0.236, 0.025);
    box(torso, gold, 0.292 * s, 0.94, 0.02, 0.08, 0.037, 0.228);
    rod(
      torso,
      teal,
      [s * 0.282, 1.3, 0],
      [s * 0.417, 1.079, -0.144],
      0.147,
      0.111,
    );
    ball(torso, navy, s * 0.307, 1.294, 0, 0.151, 0.149, 0.158, 1);
    box(torso, gold, s * 0.42, 1.29, 0.041, 0.045, 0.086, 0.089, 0.01);
  }
  for (const [a, b] of [
    [
      [0.417, 1.079, -0.144],
      [0.317, 1.19, -0.4],
    ],
    [
      [-0.417, 1.079, -0.144],
      [0.24, 1.174, -0.759],
    ],
  ]) {
    rod(torso, ink, a, b, 0.104, 0.081);
    ball(torso, leather, ...b, 0.115);
  }
  // Hood and scarf tails
  for (let j = 0; j < 3; j++)
    ball(
      torso,
      [teal, aqua, 0x343b3c][j],
      0,
      1.345 + 0.037 * j,
      0.053,
      0.295,
      0.114,
      0.245,
      1,
    );
  rod(
    torso,
    ink,
    [-0.225, 1.37, 0.282],
    [-0.294, 1.831, 0.323],
    0.011,
    0.008,
    6,
  );
  box(torso, ink, -0.248, 1.24, 0.277, 0.106, 0.269, 0.136, 0.013);
  box(torso, 0xff8424, -0.247, 1.316, 0.346, 0.065, 0.044, 0.008);
  for (const s of [-1, 1]) {
    box(torso, 0xff8124, s * 0.157, 1.286, 0.445, 0.051, 0.05, 0.016);
    box(torso, 0xd18c35, s * 0.429, 1.275, 0, 0.029, 0.058, 0.166, 0.008);
  }
  // Canvas pack with leather edging, enamel patch and bedroll
  const sack = group(torso, 0, 1.127, 0.242);
  box(sack, leather, 0, 0, 0, 0.515, 0.566, 0.265, 0.083);
  box(sack, 0x886538, 0, 0.008, 0.036, 0.475, 0.509, 0.28, 0.067);
  box(sack, gold, 0, 0.126, 0.118, 0.487, 0.208, 0.184, 0.047);
  box(sack, leather, 0, -0.094, 0.171, 0.392, 0.237, 0.106, 0.039);
  box(sack, 0xb58a5a, 0, -0.093, 0.2, 0.365, 0.202, 0.083, 0.035);
  box(sack, ink, 0, -0.071, 0.248, 0.15, 0.117, 0.015, 0.008);
  for (const s of [-1, 1])
    box(
      sack,
      0xff9726,
      0.027 * s,
      -0.067,
      0.259,
      0.064,
      0.026,
      0.011,
    ).rotation.z = -s * 0.55;
  for (let j = 0; j < 3; j++)
    box(sack, 0x644d34, 0, -0.142 - j * 0.032, 0.234, 0.356, 0.019, 0.018);
  rod(
    sack,
    teal,
    [-0.311, 0.242, 0.071],
    [0.311, 0.242, 0.071],
    0.083,
    0.083,
    12,
  );
  for (const s of [-1, 1]) {
    rod(
      sack,
      leather,
      [s * 0.137, 0.242, 0.071],
      [s * 0.185, 0.242, 0.071],
      0.094,
    );
    box(sack, leather, s * 0.157, 0.106, 0.211, 0.051, 0.23, 0.029, 0.008);
    box(sack, ink, s * 0.157, 0.059, 0.232, 0.069, 0.073, 0.021, 0.008);
    box(sack, gold, s * 0.157, 0.059, 0.246, 0.038, 0.03, 0.008);
  }
  bake(torso);
  const head = helmet(body);
  const legs = [-1, 1].map((s) => {
    const hip = group(body, 0.147 * s, 0.825, 0);
    hip.rotation.z = s * 0.102;
    cyl(hip, navy, 0, -0.196, 0, 0.147, 0.116, 0.42, 8);
    box(hip, ink, 0, -0.268, 0, 0.261, 0.066, 0.244, 0.02);
    box(hip, leather, s * 0.126, -0.22, 0.016, 0.088, 0.169, 0.217, 0.022);
    bake(hip);
    const knee = group(hip, 0, -0.394, 0);
    cyl(knee, ink, 0, -0.158, 0, 0.122, 0.096, 0.337, 9);
    cyl(knee, leather, 0, -0.242, 0, 0.133, 0.125, 0.11, 9);
    cyl(knee, gold, 0, -0.206, 0, 0.135, 0.135, 0.024, 9);
    box(knee, ink, 0, -0.337, -0.042, 0.24, 0.191, 0.368, 0.052);
    box(knee, 0x915043, 0, -0.4, -0.052, 0.246, 0.063, 0.392, 0.025);
    bake(knee);
    return { hip, knee };
  });
  const arms = group(body),
    guns = [blaster(arms, 0), blaster(arms, 1)];
  const tip = group(arms, 0.314, 1.285, -1.34);
  return {
    root,
    body,
    shadow,
    tip,
    arms,
    guns,
    animate(t, stride, speed, air, recoil, load, pitch) {
      body.position.y =
        0.014 * Math.sin(t * 3) + 0.052 * speed * Math.abs(Math.cos(stride));
      body.rotation.x = -0.1 * speed;
      head.rotation.y = 0.18 + 0.042 * Math.sin(t * 2);
      head.rotation.x = pitch * 0.36;
      legs.forEach(({ hip, knee }, i) => {
        const s = i ? 1 : -1;
        hip.rotation.x = air
          ? i
            ? 0.87
            : -0.32
          : Math.sin(stride) * speed * s * 0.79;
        knee.rotation.x = air
          ? -0.68
          : -Math.max(0, Math.cos(stride) * s) * speed * 0.96;
      });
      arms.rotation.x = pitch + 0.1 * speed + recoil - load * 0.53;
      arms.position.y = 1.285 * (1 - Math.cos(arms.rotation.x));
      arms.position.z = -1.285 * Math.sin(arms.rotation.x) + recoil * 0.35;
    },
  };
}
export function enemy(scene) {
  const root = group(scene),
    body = group(root);
  box(body, ink, 0, 1.104, 0, 0.57, 0.632, 0.413, 0.095);
  box(body, 0x853e39, 0, 1.179, 0.073, 0.624, 0.484, 0.378, 0.062);
  box(body, 0xff5436, 0, 1.338, 0.265, 0.494, 0.071, 0.01);
  box(body, ink, 0, 1.249, -0.48, 0.174, 0.163, 0.852, 0.026);
  for (const s of [-1, 1]) {
    rod(
      body,
      0x76343a,
      [s * 0.277, 1.32, 0],
      [s * 0.38, 1.04, -0.094],
      0.154,
      0.103,
    );
    rod(body, ink, [s * 0.38, 1.04, -0.094], [s * 0.064, 1.185, -0.456], 0.094);
    ball(body, 0xff5238, s * 0.308, 1.313, 0, 0.151);
  }
  bake(body);
  helmet(body, true);
  const legs = [-1, 1].map((s) => {
    const hip = group(root, 0.163 * s, 0.86, 0);
    hip.rotation.z = s * 0.103;
    cyl(hip, 0x394055, 0, -0.337, 0, 0.141, 0.115, 0.717, 8);
    box(hip, ink, 0, -0.706, -0.047, 0.236, 0.307, 0.318, 0.04);
    bake(hip);
    return hip;
  });
  return { root, body, legs, shadow: blob(scene, 0, 0, 1.43, 1.08) };
}
