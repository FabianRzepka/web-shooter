import * as T from "three";
import { V, box, ball, cyl, group, rod, bake, pi, blob } from "./art.js";
import { contour, rifle } from "./models.js";
const charcoal = 0x202832,
  cloth = 0x434e51,
  pants = 0x4b5548,
  black = 0x161b22,
  brown = 0x614d39,
  sand = 0x907447,
  skin = 0xc48458,
  hair = 0x382625,
  trim = 0xff9638;
const sides = [-1, 1];
function headModel(parent, isBot) {
  const head = group(parent, 0, 0.673, -0.044);
  const face = group(head);
  contour(face, skin, [
    [-0.073, 0.056, 0.073, -0.04],
    [-0.045, 0.102, 0.107, -0.024],
    [0.018, 0.126, 0.127, -0.01],
    [0.099, 0.14, 0.146],
    [0.181, 0.119, 0.132],
    [0.211, 0.092, 0.098],
  ]);
  contour(face, 0x51332c, [
    [-0.083, 0.062, 0.078, -0.043],
    [-0.057, 0.1, 0.101, -0.032],
    [-0.013, 0.115, 0.119, -0.018],
    [0.006, 0.115, 0.116, -0.014],
  ]);
  ball(face, skin, 0, 0.028, -0.14, 0.026, 0.032, 0.031);
  box(face, 0x744436, 0, -0.021, -0.139, 0.07, 0.007, 0.009);
  for (const s of sides) {
    ball(face, skin, 0.127 * s, 0.046, 0.006, 0.026, 0.046, 0.024, 1);
    const eye = group(face, s * 0.055, 0.061, -0.127);
    eye.rotation.y = -s * 0.4;
    box(eye, hair, 0, 0.03, 0, 0.064, 0.013, 0.012, 0.004).rotation.z =
      s * 0.135;
    ball(eye, 0xf5dfca, 0, 0, -0.002, 0.027, 0.014, 0.009, 1);
    ball(eye, 0x283335, 0, 0, -0.008, 0.012, 0.014, 0.008, 1);
    ball(eye, 0xfffcf0, -0.004, 0.005, -0.015, 0.004);
    box(eye, 0x492f25, 0, 0.01, -0.007, 0.048, 0.005, 0.006).rotation.z =
      s * 0.107;
  }
  bake(face);
  const cut = group(head);
  contour(
    cut,
    0x472e27,
    [
      [-0.018, 0.095, 0.075, 0.059],
      [0.042, 0.131, 0.109, 0.039],
      [0.104, 0.146, 0.146, 0.013],
      [0.176, 0.139, 0.149],
      [0.222, 0.116, 0.122],
      [0.242, 0.064, 0.076],
    ],
    14,
  );
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * pi * 2;
    const clump = ball(
      cut,
      [hair, 0x4b3027, 0x5c382c, hair][i % 4],
      Math.sin(a) * 0.095,
      0.177 + Math.sin(i * 17) * 0.016,
      Math.cos(a) * 0.089,
      0.066,
      0.079,
      0.084,
    );
    clump.rotation.set(0.57, 0, -0.52);
  }
  for (let j = 0; j < 5; j++)
    rod(
      cut,
      j % 2 ? 0x50342b : hair,
      [(j - 2) * 0.044, 0.194, -0.085],
      [(j - 2) * 0.046 + 0.05, 0.266 + Math.cos(j) * 0.021, 0.067],
      0.063,
      0.018,
      6,
    );
  bake(cut);
  const helmet = group(head);
  contour(
    helmet,
    isBot ? 0x743c38 : 0x54614f,
    [
      [0.029, 0.171, 0.194, 0.013],
      [0.121, 0.177, 0.202, 0.008],
      [0.209, 0.151, 0.167, 0.006],
      [0.255, 0.093, 0.132],
      [0.272, 0.06, 0.076],
    ],
    14,
  );
  contour(
    helmet,
    black,
    [
      [0.033, 0.174, 0.198, 0.013],
      [0.055, 0.179, 0.202, 0.013],
    ],
    14,
  );
  box(helmet, black, 0, 0.068, -0.142, 0.289, 0.092, 0.112, 0.032);
  box(
    helmet,
    isBot ? 0xd54724 : 0x337984,
    0,
    0.067,
    -0.163,
    0.257,
    0.069,
    0.081,
    0.021,
  );
  box(helmet, charcoal, 0, 0.109, 0.199, 0.182, 0.087, 0.033, 0.01);
  box(helmet, isBot ? 0xff492b : trim, 0, 0.109, 0.22, 0.102, 0.023, 0.01);
  for (const s of sides) {
    box(helmet, black, s * 0.163, 0.048, 0.023, 0.039, 0.127, 0.097, 0.019);
    box(helmet, cloth, s * 0.18, 0.04, 0.021, 0.032, 0.109, 0.077, 0.013);
    box(helmet, black, s * 0.17, 0.118, 0, 0.019, 0.036, 0.152, 0.006);
  }
  bake(helmet);
  return { head, cut, helmet };
}
function apparel(chest) {
  const vest = group(chest);
  contour(vest, 0x3e463f, [
    [0.094, 0.222, 0.166],
    [0.225, 0.25, 0.185],
    [0.44, 0.264, 0.198],
    [0.509, 0.206, 0.149],
  ]);
  box(vest, 0x556052, 0, 0.319, 0.158, 0.356, 0.321, 0.091, 0.026);
  box(vest, black, 0, 0.42, 0.201, 0.19, 0.057, 0.015, 0.006);
  for (let i = 0; i < 4; i++)
    box(vest, 0x293734, 0, 0.163 + i * 0.052, 0.206, 0.295, 0.026, 0.012);
  for (const s of sides) {
    box(vest, 0x5a634c, s * 0.176, 0.46, 0, 0.085, 0.136, 0.346, 0.042);
    box(vest, black, s * 0.154, 0.397, 0.16, 0.057, 0.078, 0.072, 0.014);
    for (let j = 0; j < 2; j++)
      box(
        vest,
        brown,
        s * (0.064 + j * 0.121),
        0.212,
        -0.169,
        0.108,
        0.19,
        0.091,
        0.024,
      );
  }
  bake(vest);
  const pack = group(chest);
  box(pack, 0x413b32, 0, 0.306, 0.221, 0.371, 0.484, 0.211, 0.059);
  box(pack, sand, 0, 0.285, 0.266, 0.36, 0.422, 0.196, 0.05);
  box(pack, 0x766040, 0, 0.242, 0.368, 0.278, 0.219, 0.079, 0.027);
  box(pack, 0xa18356, 0, 0.451, 0.316, 0.342, 0.127, 0.151, 0.03);
  box(pack, charcoal, 0, 0.456, 0.391, 0.137, 0.075, 0.013, 0.005);
  for (const s of sides) {
    for (let j = 0; j < 2; j++)
      box(
        pack,
        trim,
        s * 0.023,
        0.45 + j * 0.021,
        0.401,
        0.054,
        0.012,
        0.007,
      ).rotation.z = -s * 0.49;
    box(pack, 0x473e32, s * 0.117, 0.418, 0.396, 0.033, 0.149, 0.019);
    box(pack, black, s * 0.117, 0.385, 0.406, 0.049, 0.043, 0.027, 0.005);
    box(pack, brown, s * 0.184, 0.207, 0.258, 0.073, 0.193, 0.124, 0.018);
    box(pack, brown, s * 0.163, 0.47, 0, 0.065, 0.114, 0.328, 0.03);
  }
  for (let j = 0; j < 3; j++)
    box(pack, 0x524535, 0, 0.178 + 0.044 * j, 0.406, 0.258, 0.022, 0.015);
  rod(
    pack,
    black,
    [-0.163, 0.443, 0.243],
    [-0.189, 0.699, 0.262],
    0.008,
    0.005,
  );
  bake(pack);
  return { vest, pack };
}
function armModel(parent, s, isBot) {
  const upper = group(parent),
    lower = group(parent);
  const sleeve = isBot ? 0x90372f : 0x526372;
  contour(upper, sleeve, [
    [-0.31, 0.071, 0.068],
    [-0.241, 0.086, 0.091],
    [-0.188, 0.082, 0.084],
    [-0.144, 0.101, 0.099],
    [-0.062, 0.109, 0.113],
    [0.012, 0.094, 0.102],
    [0.061, 0.077, 0.079],
    [0.088, 0.039, 0.058],
  ]);
  cyl(upper, 0x34424b, 0, -0.263, 0, 0.097, 0.09, 0.073);
  cyl(upper, isBot ? 0xff5124 : trim, 0, -0.116, 0, 0.109, 0.108, 0.033, 12);
  box(upper, charcoal, s * 0.09, -0.058, 0.01, 0.036, 0.086, 0.104, 0.013);
  box(upper, 0xc0ad86, s * 0.11, -0.055, 0.008, 0.003, 0.022, 0.06);
  ball(upper, skin, 0, -0.3, 0, 0.073, 0.071, 0.073, 1);
  contour(lower, skin, [
    [-0.289, 0.049, 0.043],
    [-0.212, 0.049, 0.052],
    [-0.112, 0.072, 0.076],
    [-0.064, 0.078, 0.077],
    [0.004, 0.063, 0.06],
  ]);
  cyl(lower, charcoal, 0, -0.202, 0, 0.061, 0.061, 0.056);
  box(lower, black, s * 0.048, -0.202, 0, 0.037, 0.056, 0.066, 0.007);
  box(lower, 0x637982, s * 0.065, -0.202, 0, 0.01, 0.041, 0.045);
  box(lower, charcoal, 0, -0.298, 0, 0.119, 0.156, 0.118, 0.043);
  for (let j = 0; j < 3; j++)
    box(lower, black, 0, -0.292 - j * 0.023, 0.042, 0.109, 0.019, 0.048, 0.008);
  bake(upper);
  bake(lower);
  return { upper, lower };
}
function legModel(root, s) {
  const hip = group(root, s * 0.116, 0, 0);
  contour(hip, pants, [
    [-0.462, 0.083, 0.083],
    [-0.365, 0.096, 0.112, -0.007],
    [-0.318, 0.118, 0.114],
    [-0.281, 0.109, 0.116],
    [-0.166, 0.119, 0.141],
    [-0.082, 0.127, 0.137],
    [0.044, 0.117, 0.127],
  ]);
  cyl(hip, charcoal, 0, -0.266, 0, 0.124, 0.125, 0.045).scale.z = 1.08;
  box(hip, 0x424a3f, s * 0.103, -0.183, 0.013, 0.093, 0.16, 0.19, 0.023);
  box(hip, 0x646952, s * 0.119, -0.136, 0.013, 0.077, 0.063, 0.209, 0.017);
  box(hip, 0x303935, s * 0.156, -0.182, 0.013, 0.015, 0.066, 0.041);
  bake(hip);
  const knee = group(hip, 0, -0.428, 0);
  contour(knee, pants, [
    [-0.369, 0.074, 0.083],
    [-0.257, 0.082, 0.09, 0.017],
    [-0.204, 0.098, 0.109, 0.012],
    [-0.169, 0.089, 0.098, 0.018],
    [-0.086, 0.096, 0.114, 0.019],
    [0.034, 0.093, 0.104],
  ]);
  box(knee, charcoal, 0, -0.026, -0.074, 0.159, 0.178, 0.099, 0.034);
  box(knee, 0x333b40, 0, -0.026, -0.121, 0.126, 0.104, 0.031, 0.016);
  cyl(knee, black, 0, -0.078, 0.01, 0.108, 0.107, 0.041).scale.z = 1.19;
  // Keep the cuff on the shin and pivot the shaped boot at the ankle.
  contour(knee, 0x473b32, [
    [-0.419, 0.066, 0.074],
    [-0.356, 0.077, 0.081],
    [-0.301, 0.075, 0.085],
    [-0.227, 0.088, 0.101],
  ]);
  contour(knee, 0x292a29, [
    [-0.271, 0.086, 0.093],
    [-0.235, 0.097, 0.109],
    [-0.215, 0.096, 0.112],
  ]);
  cyl(knee, 0x745a42, 0, -0.294, 0, 0.083, 0.086, 0.016, 12).scale.z = 1.1;
  bake(knee);
  const foot = group(knee, 0, -0.4, 0);
  contour(
    foot,
    0x242526,
    [
      [-0.091, 0.072, 0.135, -0.051],
      [-0.078, 0.081, 0.16, -0.058],
      [-0.058, 0.083, 0.161, -0.058],
      [-0.05, 0.08, 0.157, -0.057],
    ],
    16,
  );
  contour(
    foot,
    0x5c4836,
    [
      [-0.054, 0.078, 0.152, -0.057],
      [-0.016, 0.079, 0.153, -0.057],
      [0.012, 0.077, 0.126, -0.035],
      [0.058, 0.074, 0.091, -0.008],
      [0.088, 0.071, 0.075],
    ],
    16,
  );
  contour(
    foot,
    0x372e28,
    [
      [-0.052, 0.079, 0.155, -0.058],
      [-0.031, 0.081, 0.155, -0.058],
      [-0.021, 0.078, 0.151, -0.058],
    ],
    16,
  );
  box(foot, 0x322d29, 0, 0.003, 0.075, 0.083, 0.105, 0.039, 0.017);
  box(foot, 0x927556, 0, 0.028, 0.096, 0.033, 0.021, 0.005);
  if (!root.userData.simple) {
    for (let j = 0; j < 4; j++) {
      const y = 0.004 + j * 0.017,
        z = -0.148 + j * 0.019;
      rod(foot, 0x231f1e, [-0.04, y, z], [0.04, y + 0.008, z], 0.005);
      rod(foot, 0x231f1e, [0.04, y, z], [-0.04, y + 0.008, z], 0.005);
    }
    for (let j = 0; j < 5; j++)
      box(
        foot,
        0x191c20,
        0,
        -0.089,
        -0.152 + 0.05 * j,
        0.111,
        0.011,
        0.029,
        0.003,
      );
  }
  bake(foot);
  return { hip, knee, foot };
}
// Bend both arm segments towards the moving hand target in chest space.
const down = new V(0, -1, 0),
  dir = new V(),
  bend = new V(),
  hand = new V(),
  elbow = new V();
function reach({ upper, lower }, s, target) {
  upper.position.set(0.248 * s, 0.441, -0.017);
  dir.subVectors(target, upper.position);
  const length = dir.length();
  dir.normalize();
  bend.set(s * 0.65, -1, 0.16);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  elbow
    .copy(upper.position)
    .addScaledVector(dir, length * 0.5)
    .addScaledVector(
      bend,
      Math.sqrt(Math.max(0, 0.307 ** 2 - length ** 2 * 0.25)),
    );
  for (const [joint, a, b] of [
    [upper, upper.position, elbow],
    [lower, elbow, target],
  ]) {
    joint.position.copy(a);
    dir.subVectors(b, a);
    joint.scale.y = dir.length() / 0.305;
    joint.quaternion.setFromUnitVectors(down, dir.normalize());
  }
}
export function hero(world, isBot = false) {
  const root = group(world);
  root.userData.simple = isBot;
  const body = group(root),
    pelvis = group(body),
    chest = group(body);
  const shadow = blob(world, 0, 0, 1.35, 0.95, 0.6);
  contour(pelvis, pants, [
    [-0.128, 0.179, 0.124, 0.019],
    [-0.046, 0.224, 0.158, 0.014],
    [0.092, 0.194, 0.134],
  ]);
  contour(pelvis, black, [
    [0.016, 0.226, 0.166],
    [0.087, 0.219, 0.155],
  ]);
  for (const s of sides) {
    box(pelvis, brown, s * 0.135, 0.039, 0.127, 0.116, 0.106, 0.091, 0.012);
    box(pelvis, black, s * 0.135, 0.055, 0.174, 0.031, 0.071, 0.016);
    box(pelvis, charcoal, s * 0.212, 0, 0, 0.072, 0.16, 0.124, 0.02);
  }
  bake(pelvis);
  contour(
    chest,
    isBot ? 0x72392f : 0x435768,
    [
      [0.039, 0.194, 0.126],
      [0.117, 0.211, 0.152],
      [0.169, 0.197, 0.143],
      [0.284, 0.229, 0.154],
      [0.365, 0.254, 0.178],
      [0.452, 0.275, 0.153],
      [0.507, 0.213, 0.126],
      [0.565, 0.098, 0.091],
    ],
    16,
  );
  contour(chest, skin, [
    [0.503, 0.105, 0.099],
    [0.664, 0.089, 0.092],
  ]);
  contour(chest, isBot ? 0x722d26 : 0x25363c, [
    [0.47, 0.129, 0.15, 0.033],
    [0.513, 0.189, 0.173, 0.016],
    [0.544, 0.161, 0.163, 0.01],
    [0.553, 0.17, 0.153, 0.01],
    [0.604, 0.133, 0.123],
  ]);
  for (const s of sides) {
    rod(
      chest,
      0x354858,
      [s * 0.207, 0.442, 0.096],
      [s * 0.094, 0.345, 0.157],
      0.013,
    );
    rod(
      chest,
      0x334451,
      [s * 0.188, 0.2, 0.05],
      [s * 0.138, 0.303, 0.121],
      0.008,
    );
  }
  box(chest, 0x253641, 0, 0.401, 0.161, 0.131, 0.054, 0.021, 0.005);
  for (const s of sides)
    box(
      chest,
      0xe6b666,
      0.02 * s,
      0.403,
      0.174,
      0.05,
      0.012,
      0.008,
    ).rotation.z = -s * 0.48;
  bake(chest);
  const { head, cut, helmet } = headModel(chest, isBot);
  const { vest, pack } = apparel(chest);
  const legs = sides.map((s) => legModel(pelvis, s)),
    arms = sides.map((s) => armModel(chest, s, isBot));
  const hold = group(chest),
    guns = [rifle(hold, 0)];
  if (!isBot) guns.push(rifle(hold, 1));
  const tip = group(hold);
  let airBlend = 0,
    travel = 0,
    gripped = false;
  function dress(p) {
    const kit = p.worn;
    cut.visible = !kit.helmet;
    helmet.visible = !!kit.helmet;
    vest.visible = !!kit.vest;
    pack.visible = !!kit.pack;
    pack.position.z = vest.visible ? 0.056 : 0;
    guns.forEach((g, i) => {
      g.root.visible = i === p.index;
      g.update(p.mods[i]);
    });
    const mods = p.mods[p.index];
    gripped = !!mods.grip;
    tip.position.set(0, 0.02, guns[p.index].end - (mods.muzzle ? 0.19 : 0.005));
  }
  function animate(
    t,
    stride,
    speed,
    air,
    recoil,
    load,
    pitch,
    ads = 0,
    sprint = 0,
    strafe = 0,
    landing = 0,
    vy = 0,
    dt = 0.016,
    backward = false,
    crouch = 0,
    side = 1,
    rest = 0,
    swap = 0,
    stagger = 0,
  ) {
    airBlend = T.MathUtils.damp(airBlend, air ? 1 : 0, 17, dt);
    travel = T.MathUtils.damp(travel, speed, 14, dt);
    const weight = travel * (1 - airBlend);
    const phase = backward ? -stride : stride;
    const breath = Math.sin(t * 2.7),
      twist = Math.sin(phase) * weight;
    const bounce = Math.cos(phase * 2) * weight;
    const low = crouch * (1 - airBlend);
    const handed = side >= 0 ? 1 : -1;
    const cross = 1 - Math.abs(side);
    const height =
      0.899 +
      0.022 * bounce -
      0.091 * landing -
      0.062 * airBlend -
      0.35 * low -
      0.011 * rest;
    chest.position.z = pelvis.position.z = 0.086 * low;
    chest.position.x = pelvis.position.x = 0.015 * twist;
    chest.position.y = height;
    chest.position.z += recoil * 0.128;
    const action = load + swap * 0.82;
    const lean =
      -0.054 - 0.17 * sprint - 0.09 * landing + 0.012 * breath - 0.28 * low;

    pelvis.position.y = height;
    pelvis.rotation.y = 0.095 * twist - 0.63 * strafe;
    pelvis.rotation.z = 0.034 * twist;
    chest.rotation.set(
      lean + recoil * 0.28 + stagger * 0.12,
      side * (-0.36 + 0.161 * ads + 0.25 * rest) - 0.093 * twist,
      -0.112 * strafe - 0.028 * twist + stagger * 0.12 + 0.049 * action,
      "YXZ",
    );
    head.rotation.set(
      pitch * 0.56 - chest.rotation.x * 0.66,
      -chest.rotation.y + 0.04 * Math.sin(t * 1.7),
      -0.033 * ads * side + 0.032 * rest * Math.sin(t * 1.6),
    );
    legs.forEach(({ hip, knee, foot }, i) => {
      const s = sides[i],
        wave = phase + i * pi;
      const lift = Math.max(0, Math.cos(wave)) * weight;
      const forward =
        (0.321 - 0.093 * low) * Math.sin(wave) * weight +
        s * (0.064 + 0.134 * low + 0.079 * rest) * (1 - weight) +
        0.062 * low +
        airBlend * (i ? 0.19 : -0.21);
      const h =
        height -
        0.094 -
        (0.21 - 0.1 * low) * lift -
        0.091 * lift * sprint -
        airBlend * (i ? 0.201 : 0.08);
      const r = Math.min(0.827, Math.hypot(h, forward));
      const flex = Math.acos(
        T.MathUtils.clamp(
          (r * r - 0.428 ** 2 - 0.4 ** 2) / (0.856 * 0.4),
          -1,
          1,
        ),
      );
      hip.rotation.x =
        Math.atan2(forward, h) +
        Math.atan2(0.4 * Math.sin(flex), 0.428 + 0.4 * Math.cos(flex));
      hip.rotation.z =
        s * (0.067 + 0.102 * low + 0.068 * rest) +
        strafe * 0.31 * Math.sin(wave) * weight;
      knee.rotation.x = -flex;
      foot.rotation.x =
        flex -
        hip.rotation.x -
        0.4 * lift -
        airBlend * (0.3 + 0.16 * T.MathUtils.clamp(vy / 7, -1, 1));
      foot.rotation.z = -hip.rotation.z - pelvis.rotation.z;

      foot.rotation.y = -s * 0.094;
    });
    hold.position.set(
      side * (0.131 + 0.028 * ads - 0.046 * rest) + twist * 0.019,
      0.368 +
        0.086 * ads -
        0.086 * sprint +
        0.013 * bounce +
        0.009 * breath -
        0.089 * cross -
        0.11 * swap -
        0.029 * rest,
      -0.311 + 0.103 * sprint + recoil * 0.46 + 0.074 * action + 0.032 * low,
    );
    hold.rotation.set(
      pitch * 0.88 -
        0.158 * (1 - ads) +
        recoil -
        0.55 * sprint -
        0.42 * action +
        0.04 * twist -
        lean -
        0.29 * rest -
        0.27 * cross,
      side *
        (0.049 + 0.57 * sprint + 0.149 * ads + 0.89 * rest + 0.16 * action) +
        0.038 * twist,
      side * (0.052 + 0.25 * sprint + 0.81 * load + 0.18 * swap),
      "YXZ",
    );
    arms.forEach((limb, i) => {
      const dominant = sides[i] === handed;
      hand.set(
        0,
        dominant ? -0.101 : gripped ? -0.107 : -0.071,
        dominant ? 0.009 : -0.305,
      );
      hand.applyQuaternion(hold.quaternion).add(hold.position);
      if (!dominant) {
        hand.z += load * 0.26;
        hand.y -= 0.151 * load;
        hand.x -= side * 0.079 * load;
      }
      reach(limb, sides[i], hand);
    });
  }
  if (isBot) {
    dress({ worn: { helmet: true, vest: true }, mods: [{}], index: 0 });
    animate(0, 0, 0, false, 0, 0, 0);
  }
  return { root, body, shadow, tip, hold, guns, dress, animate };
}
export const enemy = (world) => hero(world, true);
