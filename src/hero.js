import { footCycle } from "./movement.js";
import * as T from "three";
import { V, box, ball, cyl, group, rod, bake, pi, blob } from "./art.js";
import { contour, rifle } from "./models.js";
const charcoal = 0x202832,
  cloth = 0x434e51,
  pants = 0x786952,
  black = 0x161b22,
  brown = 0x3c3934,
  trim = 0xd49d51;
const sides = [-1, 1];
const skin = 0xbc825d,
  hair = 0x392920;
function headModel(parent, isBot) {
  const head = group(parent, 0, 0.687, -0.03);
  head.scale.set(0.795, 0.76, 0.81);
  const face = group(head);
  contour(
    face,
    skin,
    [
      [-0.099, 0.059, 0.068, -0.057],
      [-0.077, 0.091, 0.102, -0.039],
      [-0.034, 0.112, 0.121, -0.023],
      [0.021, 0.129, 0.136, -0.012],
      [0.051, 0.131, 0.142, -0.006],
      [0.092, 0.131, 0.146],
      [0.137, 0.128, 0.145, 0.004],
      [0.177, 0.108, 0.13, 0.01],
      [0.199, 0.071, 0.089, 0.009],
    ],
    16,
  );
  // Soft jaw, short beard and a sculpted nose.
  contour(
    face,
    0x684433,
    [
      [-0.105, 0.056, 0.069, -0.057],
      [-0.093, 0.079, 0.094, -0.046],
      [-0.076, 0.096, 0.107, -0.039],
      [-0.047, 0.113, 0.124, -0.026],
      [-0.036, 0.114, 0.125, -0.025],
    ],
    16,
  );
  contour(
    face,
    0xcd8e66,
    [
      [0.001, 0.018, 0.02, -0.149],
      [0.013, 0.024, 0.021, -0.16],
      [0.029, 0.017, 0.022, -0.154],
      [0.076, 0.013, 0.012, -0.14],
    ],
    8,
  );
  box(face, 0x723e2e, 0, -0.024, -0.151, 0.062, 0.007, 0.007, 0.002);
  box(face, 0xc38963, 0, -0.033, -0.149, 0.045, 0.009, 0.006);
  for (const side of sides) {
    ball(face, skin, side * 0.13, 0.026, 0.004, 0.023, 0.044, 0.026, 1);
    ball(face, 0x965840, side * 0.144, 0.026, -0.001, 0.011, 0.025, 0.014);
    const eye = group(face, side * 0.053, 0.052, -0.136);
    eye.rotation.y = -side * 0.43;
    ball(eye, 0xf5dfc9, 0, 0, -0.002, 0.026, 0.01, 0.008, 1);
    ball(eye, 0x302a25, 0, 0.001, -0.009, 0.01, 0.011, 0.005, 1);
    box(eye, hair, 0, 0.013, -0.009, 0.051, 0.005, 0.006).rotation.z =
      side * 0.09;
    box(eye, hair, 0, 0.027, -0.005, 0.062, 0.012, 0.014, 0.004).rotation.z =
      side * 0.165;
    rod(
      face,
      0x674432,
      [side * 0.084, -0.062, -0.074],
      [side * 0.127, 0.011, -0.033],
      0.014,
      0.008,
    );
  }
  bake(face);
  const cut = group(head);
  contour(
    cut,
    0x47332a,
    [
      [-0.019, 0.091, 0.079, 0.075],
      [0.04, 0.132, 0.102, 0.056],
      [0.101, 0.14, 0.132, 0.029],
      [0.149, 0.14, 0.153, 0.008],
      [0.199, 0.12, 0.143, 0.01],
      [0.227, 0.079, 0.094, 0.003],
      [0.237, 0.038, 0.049],
    ],
    16,
  );
  contour(
    cut,
    hair,
    [
      [0.127, 0.137, 0.151, 0.001],
      [0.17, 0.142, 0.159],
      [0.222, 0.12, 0.141, -0.009],
      [0.246, 0.075, 0.096, -0.006],
      [0.251, 0.039, 0.043],
    ],
    16,
  );
  for (let k = -3; k <= 3; k++) {
    const x = k * 0.033,
      y = 0.216 - k * k * 0.0035;
    const tuft = ball(
      cut,
      k % 2 ? 0x483027 : 0x402b22,
      x,
      y,
      -0.066,
      0.046,
      0.039,
      0.087,
    );
    tuft.rotation.set(-0.31, -0.23, -0.19);
  }
  for (const side of sides)
    box(cut, hair, side * 0.122, 0.092, -0.041, 0.018, 0.084, 0.043, 0.008);
  bake(cut);
  const helmet = group(head),
    shell = isBot ? 0x733e34 : 0x46513b;
  contour(
    helmet,
    shell,
    [
      [0.061, 0.171, 0.187, 0.021],
      [0.104, 0.179, 0.209, 0.004],
      [0.155, 0.173, 0.198, 0.008],
      [0.219, 0.144, 0.171, 0.012],
      [0.261, 0.084, 0.123, 0.012],
      [0.272, 0.047, 0.061, 0.008],
    ],
    18,
  );
  contour(
    helmet,
    0x212820,
    [
      [0.068, 0.177, 0.193, 0.015],
      [0.092, 0.181, 0.213, 0.006],
    ],
    18,
  );
  box(helmet, black, 0, 0.044, -0.136, 0.281, 0.079, 0.087, 0.032);
  for (const side of sides) {
    const lens = group(helmet, side * 0.068, 0.055, -0.155);
    lens.rotation.y = -side * 0.32;
    box(lens, 0x101a22, 0, 0, 0, 0.139, 0.071, 0.044, 0.016);
    box(
      lens,
      isBot ? 0x974035 : 0x243643,
      0,
      0.008,
      -0.009,
      0.125,
      0.051,
      0.041,
      0.012,
    );
    box(lens, 0x657980, side * 0.006, 0.026, -0.032, 0.094, 0.005, 0.004);
    box(
      helmet,
      0x242922,
      side * 0.164,
      0.031,
      0.023,
      0.047,
      0.132,
      0.099,
      0.019,
    );
    box(helmet, shell, side * 0.188, 0.032, 0.029, 0.019, 0.095, 0.075, 0.008);
    box(helmet, black, side * 0.176, 0.124, 0.022, 0.021, 0.029, 0.146, 0.007);
    for (let k = 0; k < 4; k++)
      box(
        helmet,
        0x676e5a,
        side * 0.186,
        0.124,
        0.065 - k * 0.032,
        0.007,
        0.014,
        0.014,
      );
    rod(
      helmet,
      0x2a2a27,
      [side * 0.147, 0.021, -0.028],
      [side * 0.065, -0.097, -0.081],
      0.012,
    );
  }
  box(helmet, 0x2e3627, 0, 0.136, -0.191, 0.094, 0.079, 0.025, 0.008);
  box(helmet, 0x606950, 0, 0.143, -0.208, 0.057, 0.044, 0.014, 0.005);
  box(helmet, charcoal, 0, 0.119, 0.205, 0.152, 0.064, 0.023, 0.008);
  box(helmet, isBot ? 0xee5731 : trim, 0, 0.116, 0.218, 0.088, 0.014, 0.005);
  bake(helmet);
  return { head, cut, helmet };
}
function apparel(chest) {
  const vest = group(chest);
  contour(vest, 0x242c2f, [
    [0.094, 0.222, 0.166],
    [0.225, 0.25, 0.185],
    [0.44, 0.264, 0.198],
    [0.509, 0.206, 0.149],
  ]);
  box(vest, 0x232b30, 0, 0.319, 0.158, 0.356, 0.321, 0.091, 0.026);
  box(vest, black, 0, 0.42, 0.201, 0.19, 0.057, 0.015, 0.006);
  for (let i = 0; i < 4; i++)
    box(vest, 0x293734, 0, 0.163 + i * 0.052, 0.206, 0.295, 0.026, 0.012);
  for (const s of sides) {
    box(vest, 0x303738, s * 0.176, 0.46, 0, 0.085, 0.136, 0.346, 0.042);
    box(vest, black, s * 0.154, 0.397, 0.16, 0.057, 0.078, 0.072, 0.014);
    for (let j = 0; j < 2; j++)
      box(
        vest,
        0x383e41,
        s * (0.064 + j * 0.121),
        0.212,
        -0.169,
        0.108,
        0.19,
        0.091,
        0.024,
      );
  }
  for (const side of sides) {
    for (let j = 0; j < 2; j++) {
      const x = side * (0.064 + j * 0.121);
      box(vest, black, x, 0.268, -0.217, 0.106, 0.064, 0.021, 0.005);
      box(vest, 0x41494b, x, 0.227, -0.229, 0.028, 0.096, 0.008);
    }
    box(vest, black, side * 0.173, 0.431, -0.111, 0.079, 0.153, 0.102, 0.016);
  }
  box(vest, 0x242628, 0, 0.397, -0.161, 0.179, 0.063, 0.029, 0.006);
  box(vest, 0xb6a887, 0, 0.397, -0.18, 0.117, 0.018, 0.009);
  bake(vest);
  const pack = group(chest);
  box(pack, 0x171d23, 0, 0.306, 0.221, 0.371, 0.484, 0.211, 0.059);
  box(pack, 0x2d363a, 0, 0.285, 0.266, 0.36, 0.422, 0.196, 0.05);
  box(pack, 0x252b30, 0, 0.242, 0.368, 0.278, 0.219, 0.079, 0.027);
  box(pack, 0x303a3e, 0, 0.451, 0.316, 0.342, 0.127, 0.151, 0.03);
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
    box(pack, 0x171e23, s * 0.117, 0.418, 0.396, 0.033, 0.149, 0.019);
    box(pack, black, s * 0.117, 0.385, 0.406, 0.049, 0.043, 0.027, 0.005);
    box(pack, 0x20272a, s * 0.184, 0.207, 0.258, 0.073, 0.193, 0.124, 0.018);
    box(pack, 0x20272a, s * 0.163, 0.47, 0, 0.065, 0.114, 0.328, 0.03);
  }
  for (let j = 0; j < 3; j++)
    box(pack, 0x151c20, 0, 0.178 + 0.044 * j, 0.406, 0.258, 0.022, 0.015);
  rod(
    pack,
    black,
    [-0.163, 0.443, 0.243],
    [-0.189, 0.699, 0.262],
    0.008,
    0.005,
  );
  for (const sign of sides) {
    box(pack, black, sign * 0.124, 0.198, 0.414, 0.027, 0.154, 0.017, 0.004);
    box(pack, 0x42484a, sign * 0.124, 0.216, 0.426, 0.029, 0.042, 0.012);
    box(pack, 0x11161b, sign * 0.19, 0.211, 0.261, 0.076, 0.033, 0.128, 0.004);
    box(pack, charcoal, sign * 0.195, 0.08, 0.278, 0.032, 0.128, 0.029);
  }
  bake(pack);
  return { vest, pack };
}
function armModel(parent, s, isBot) {
  const upper = group(parent),
    lower = group(parent);
  const sleeve = isBot ? 0x90372f : 0x8e7c5e;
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
  contour(
    upper,
    0x65573f,
    [
      [-0.286, 0.084, 0.082],
      [-0.255, 0.093, 0.094],
      [-0.226, 0.091, 0.091],
      [-0.217, 0.087, 0.09],
    ],
    14,
  );
  ball(upper, sleeve, 0, -0.025, 0, 0.106, 0.118, 0.112, 1);
  cyl(upper, isBot ? 0xff5124 : trim, 0, -0.116, 0, 0.109, 0.108, 0.033, 12);
  box(upper, charcoal, s * 0.09, -0.058, 0.01, 0.036, 0.086, 0.104, 0.013);
  box(upper, 0xc0ad86, s * 0.11, -0.055, 0.008, 0.003, 0.022, 0.06);
  ball(upper, skin, 0, -0.306, 0, 0.073, 0.075, 0.073, 1);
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
  contour(lower, charcoal, [
    [-0.367, 0.044, 0.043],
    [-0.339, 0.062, 0.059],
    [-0.285, 0.063, 0.062],
    [-0.231, 0.054, 0.051],
    [-0.219, 0.056, 0.052],
  ]);
  ball(lower, black, -s * 0.046, -0.282, -0.023, 0.031, 0.054, 0.036, 1);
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
  box(hip, 0x615644, s * 0.103, -0.183, 0.013, 0.093, 0.16, 0.19, 0.023);
  box(hip, 0x746750, s * 0.119, -0.136, 0.013, 0.077, 0.063, 0.209, 0.017);
  box(hip, 0x303935, s * 0.156, -0.182, 0.013, 0.015, 0.066, 0.041);
  contour(hip, black, [
    [-0.137, 0.132, 0.149],
    [-0.103, 0.133, 0.149],
  ]);
  box(hip, black, s * 0.149, -0.198, 0.011, 0.036, 0.153, 0.129, 0.012);
  bake(hip);
  const knee = group(hip, 0, -0.428, 0);
  ball(knee, pants, 0, 0, 0.002, 0.091, 0.096, 0.098, 1);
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
  contour(knee, black, [
    [-0.101, 0.106, 0.122, 0.019],
    [-0.061, 0.107, 0.122, 0.019],
  ]);
  // Keep the cuff on the shin and pivot the shaped boot at the ankle.
  contour(knee, 0x473b32, [
    [-0.419, 0.066, 0.074],
    [-0.356, 0.077, 0.081],
    [-0.301, 0.075, 0.085],
    [-0.227, 0.088, 0.101],
  ]);
  contour(knee, 0x292a29, [
    [-0.271, 0.091, 0.109, 0.011],
    [-0.235, 0.101, 0.117, 0.012],
    [-0.215, 0.104, 0.119, 0.012],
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
  upper.position.set(0.234 * s, 0.446, -0.017);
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
  body.scale.set(0.785, 1, 0.843);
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
  box(pelvis, charcoal, 0, 0.05, -0.164, 0.106, 0.061, 0.018, 0.006);
  bake(pelvis);
  contour(
    chest,
    isBot ? 0x72392f : 0x7d7055,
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
  contour(
    chest,
    skin,
    [
      [0.512, 0.106, 0.1],
      [0.563, 0.086, 0.084],
      [0.619, 0.079, 0.081, -0.008],
      [0.703, 0.084, 0.089, -0.014],
    ],
    16,
  );
  contour(
    chest,
    isBot ? 0x572927 : 0x5d523d,
    [
      [0.535, 0.158, 0.138],
      [0.549, 0.133, 0.119],
      [0.56, 0.115, 0.104],
    ],
    16,
  );
  for (const s of sides) {
    rod(
      chest,
      0x474338,
      [s * 0.207, 0.442, 0.096],
      [s * 0.094, 0.345, 0.157],
      0.013,
    );
    rod(
      chest,
      0x534a37,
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
  for (const s of sides) {
    rod(
      chest,
      0x504331,
      [0.184 * s, 0.215, -0.089],
      [0.183 * s, 0.374, -0.117],
      0.007,
    );
    box(
      chest,
      0x625338,
      0.13 * s,
      0.37,
      -0.142,
      0.132,
      0.096,
      0.022,
      0.008,
    ).rotation.y = -0.3 * s;
    box(
      chest,
      0x938265,
      0.13 * s,
      0.412,
      -0.153,
      0.128,
      0.018,
      0.021,
      0.004,
    ).rotation.y = -0.3 * s;
    rod(
      chest,
      0x645542,
      [s * 0.191, 0.445, 0.11],
      [s * 0.079, 0.418, 0.167],
      0.007,
    );
  }
  box(chest, 0x4a4030, 0, 0.282, -0.156, 0.016, 0.392, 0.012);
  box(chest, 0xb7a58d, 0, 0.448, -0.166, 0.021, 0.041, 0.015);
  bake(chest);
  const { head, cut, helmet } = headModel(chest, isBot);
  const { vest, pack } = apparel(chest);
  const legs = sides.map((s) => legModel(pelvis, s)),
    arms = sides.map((s) => armModel(chest, s, isBot));
  const hold = group(chest),
    guns = [rifle(hold, 0)];
  if (!isBot) guns.push(rifle(hold, 1), rifle(hold, 2));
  let pistol = false;
  const tip = group(hold);
  let airBlend = 0,
    travel = 0,
    gripped = false;
  function dress(p) {
    const kit = p.worn;
    pistol = p.index === 1;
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
  const targetLocal = new V();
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
    aimPoint = null,
  ) {
    airBlend = T.MathUtils.damp(airBlend, air ? 1 : 0, 17, dt);
    travel = T.MathUtils.damp(travel, speed, 14, dt);
    const weight = travel * (1 - airBlend);
    const phase = stride;
    const breath = Math.sin(t * 2.7),
      twist = Math.cos(phase - 0.4) * weight;
    const bounce = -Math.sin(phase * 2) * weight;
    const low = crouch * (1 - airBlend);
    const handed = side >= 0 ? 1 : -1;
    const cross = 1 - Math.abs(side);
    const height =
      0.896 -
      0.046 * weight +
      (0.019 + 0.022 * sprint) * bounce -
      0.091 * landing -
      0.062 * airBlend -
      0.322 * low -
      0.011 * rest;
    chest.position.z = pelvis.position.z = 0.086 * low;
    pelvis.position.x = -0.028 * Math.sin(phase + 0.19) * weight;
    chest.position.x = pelvis.position.x * 0.66;
    chest.position.y = height;
    chest.position.z += recoil * 0.128;
    const action = load + swap * 0.82;
    const downward = T.MathUtils.smoothstep(-pitch, 0.13, 1.04);
    const lean =
      -0.054 -
      0.17 * sprint -
      0.09 * landing +
      0.012 * breath -
      0.28 * low +
      pitch * (0.36 - 0.16 * low);

    pelvis.position.y = height;
    pelvis.rotation.y =
      (0.12 + 0.07 * sprint) * twist * (backward ? -1 : 1) -
      0.56 * strafe * (backward ? -1 : 1);
    pelvis.rotation.z = -0.035 * Math.sin(phase) * weight;
    chest.rotation.set(
      lean + recoil * 0.28 + stagger * 0.12,
      side * (-0.315 + 0.125 * ads + 0.197 * rest + 0.105 * downward) -
        (0.07 + 0.064 * sprint) * twist * (backward ? -1 : 1),
      -0.059 * strafe - 0.028 * twist + stagger * 0.12 + 0.049 * action,
      "YXZ",
    );
    head.rotation.set(
      pitch * 0.86 - chest.rotation.x * 0.72,
      -chest.rotation.y + 0.04 * Math.sin(t * 1.7),
      -0.033 * ads * side + 0.032 * rest * Math.sin(t * 1.6),
    );
    legs.forEach(({ hip, knee, foot }, i) => {
      const s = sides[i],
        wave = phase + i * pi;
      const step = footCycle(wave, sprint);
      const swing = step.reach * weight * (0.309 + 0.08 * sprint - 0.094 * low);
      const forward =
        (backward ? -1 : 1) * swing * (1 - 0.45 * Math.abs(strafe)) +
        s * (0.067 + 0.143 * low + 0.079 * rest) * (1 - weight) +
        0.07 * low +
        airBlend * (i ? 0.229 : -0.173);
      const h =
        height -
        0.094 -
        step.lift * weight * (1 - 0.25 * low) -
        airBlend * (i ? 0.192 : 0.064) +
        s * 0.116 * pelvis.rotation.z;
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
        s * (0.067 + 0.102 * low + 0.068 * rest) + strafe * swing * 0.82;
      knee.rotation.x = -flex;
      foot.rotation.x =
        flex -
        hip.rotation.x -
        step.toe * weight * (backward ? -0.45 : 1) -
        airBlend * (0.3 + 0.16 * T.MathUtils.clamp(vy / 7, -1, 1));
      foot.rotation.z = -hip.rotation.z - pelvis.rotation.z;

      foot.rotation.y = -s * 0.094;
    });
    hold.position.set(
      side * (0.131 + 0.028 * ads - 0.046 * rest) + twist * 0.019,
      0.368 +
        0.086 * ads -
        0.036 * downward -
        0.086 * sprint +
        0.009 * bounce +
        0.005 * breath -
        0.089 * cross -
        0.11 * swap -
        0.029 * rest,
      (pistol ? -0.485 : -0.311) +
        0.103 * sprint +
        recoil * 0.46 +
        0.074 * action +
        0.032 * low,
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
    if (aimPoint) {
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
      const tilt = (0.043 * sprint + 0.013) * twist * (1 - ads);

      hold.rotateX(
        recoil * 0.67 +
          tilt -
          0.36 * action -
          0.34 * sprint -
          0.14 * cross -
          0.11 * airBlend * (1 - ads),
      );
      hold.rotateY(
        side * (0.29 * sprint + 0.12 * action) + 0.025 * twist * sprint,
      );
      hold.rotateZ(side * (0.035 + 0.27 * sprint + 0.78 * load + 0.22 * swap));
    }
    arms.forEach((limb, i) => {
      const dominant = sides[i] === handed;
      hand.set(
        0,
        dominant ? -0.101 : gripped ? -0.107 : -0.071,
        dominant ? 0.009 : pistol ? -0.054 : -0.305,
      );
      if (pistol && !dominant) hand.x = -side * 0.061;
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
// Patrols use the same local meshes. Only the joint transforms vary per bot.
let sharedBotMeshes;
export function enemy(world) {
  const bot = hero(world, true);
  const meshes = [];
  bot.root.traverse((node) => {
    if (node.isMesh) meshes.push(node);
  });
  if (!sharedBotMeshes) sharedBotMeshes = meshes.map((node) => node.geometry);
  else
    meshes.forEach((node, i) => {
      node.geometry = sharedBotMeshes[i];
    });
  return bot;
}
