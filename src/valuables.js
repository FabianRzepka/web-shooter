// Models of the items that contacts ask for. They are only seen as inventory
// pictures, front side towards +z.
import * as T from "three";
import { ball, bake, box, cyl } from "./art.js";

const half = Math.PI / 2;
// A box from a raid that only the Crate bench opens.
function crate(block, body, dark, steel, tape) {
  block(body, 0, -0.1, 0, 1.12, 0.56, 0.8);
  block(dark, 0, 0.28, 0, 1.16, 0.2, 0.84);
  block(steel, 0, 0.17, 0, 1.18, 0.03, 0.86);
  for (const x of [-0.36, 0.36]) {
    block(dark, x, -0.1, 0.4, 0.1, 0.56, 0.05);
    block(steel, x, 0.17, 0.43, 0.14, 0.2, 0.05);
  }
  block(tape, 0, 0.385, 0, 0.2, 0.012, 0.85);
  block(tape, 0, 0.24, 0.425, 0.2, 0.28, 0.012);
  for (const x of [-0.6, 0.6]) block(steel, x, -0.02, 0, 0.05, 0.08, 0.34);
}
function hardCase(block, w, body, dark, steel) {
  block(body, 0, -0.18, 0, w, 0.56, 0.62);
  block(body, 0, 0.21, 0, w, 0.18, 0.62);
  block(dark, 0, 0.11, 0, w + 0.03, 0.035, 0.65);
  for (const x of [-w / 2 + 0.06, w / 2 - 0.06])
    for (const y of [-0.42, 0.26]) block(dark, x, y, 0, 0.16, 0.1, 0.67);
  for (const x of [-w * 0.3, w * 0.3]) block(steel, x, 0.12, 0.33, 0.12, 0.17, 0.05);
  for (const x of [-0.17, 0.17]) block(dark, x, 0.34, 0, 0.06, 0.12, 0.08);
  block(dark, 0, 0.42, 0, 0.4, 0.06, 0.1);
}
const models = {
  wire(g, block, tube) {
    for (let i = 0; i < 5; i++) {
      const ring = new T.Mesh(
        new T.TorusGeometry(0.36 + 0.03 * Math.sin(i * 2), 0.055, 10, 36),
        new T.MeshStandardMaterial({ color: i % 2 ? 0xc8713a : 0xe08a4a }),
      );
      ring.position.z = (i - 2) * 0.095;
      g.add(ring);
    }
    for (const a of [0.6, 2.7, 4.8]) {
      const tie = block(0x23282b, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0, 0.16, 0.08, 0.6);
      tie.rotation.z = a;
    }
    tube(0xe08a4a, 0.42, -0.28, 0.24, 0.04, 0.42).rotation.z = 0.7;
  },
  oil(g, block, tube) {
    tube(0x3b5a4c, 0, -0.12, 0, 0.3, 0.78);
    tube(0xd9a62e, 0, -0.1, 0, 0.305, 0.36);
    tube(0x1e2426, 0, 0.29, 0, 0.31, 0.05);
    tube(0x1e2426, 0, -0.51, 0, 0.31, 0.05);
    cyl(g, 0x9aa5aa, 0, 0.42, 0, 0.07, 0.22, 0.2, 24);
    cyl(g, 0xc6352c, 0, 0.66, 0, 0.03, 0.065, 0.32, 16);
    block(0x23302b, 0, -0.1, 0.3, 0.09, 0.2, 0.03);
  },
  blood(g, block, tube) {
    tube(0xb01f28, 0, -0.16, 0, 0.17, 0.62);
    tube(0xd9e6ea, 0, 0.21, 0, 0.172, 0.14);
    tube(0x7a2fa0, 0, 0.42, 0, 0.21, 0.28);
    ball(g, 0xb01f28, 0, -0.47, 0, 0.17);
    tube(0xf2f0e6, 0, -0.12, 0, 0.176, 0.3);
    block(0xb01f28, 0, -0.12, 0.175, 0.05, 0.18, 0.02);
    block(0xb01f28, 0, -0.12, 0.175, 0.16, 0.055, 0.02);
  },
  weaponParts(g, block, tube) {
    block(0x5b656c, -0.05, 0.16, 0, 0.98, 0.26, 0.24);
    block(0x2b3237, 0.12, 0.2, 0.1, 0.34, 0.14, 0.08);
    tube(0xaeb8bd, 0.02, -0.12, 0.12, 0.075, 0.96).rotation.z = half;
    for (let i = 0; i < 9; i++)
      tube(0x8f9aa0, -0.34 + i * 0.085, -0.36, 0.08, 0.105, 0.035).rotation.z = half + 0.18;
    block(0x424b51, 0.46, -0.34, 0.05, 0.22, 0.24, 0.16);
    tube(0x20262a, 0.46, -0.34, 0.14, 0.06, 0.04).rotation.x = half;
  },
  antibiotics(g, block, tube) {
    tube(0xe07a26, 0, -0.12, 0, 0.3, 0.7);
    tube(0xf3f1e8, 0, -0.12, 0, 0.306, 0.4);
    tube(0xf6f6f2, 0, 0.36, 0, 0.33, 0.26);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      block(0xd8dbd8, Math.cos(a) * 0.33, 0.36, Math.sin(a) * 0.33, 0.03, 0.22, 0.03);
    }
    block(0x2f9e63, 0, -0.12, 0.305, 0.07, 0.24, 0.02);
    block(0x2f9e63, 0, -0.12, 0.305, 0.24, 0.07, 0.02);
  },
  energyDrink(g, block, tube) {
    tube(0x1b2f8f, 0, -0.02, 0, 0.3, 0.86);
    tube(0xf0c419, 0, 0.02, 0, 0.305, 0.4);
    cyl(g, 0xc9d2d6, 0, 0.45, 0, 0.25, 0.3, 0.09, 32);
    cyl(g, 0xc9d2d6, 0, -0.48, 0, 0.3, 0.24, 0.07, 32);
    tube(0x9aa6ac, 0, 0.5, 0, 0.25, 0.02);
    block(0xdfe6e9, 0, 0.52, 0.06, 0.1, 0.02, 0.2);
    block(0x1b2f8f, 0.045, 0.1, 0.305, 0.08, 0.2, 0.02).rotation.z = -0.45;
    block(0x1b2f8f, -0.045, -0.05, 0.305, 0.08, 0.2, 0.02).rotation.z = -0.45;
    block(0x1b2f8f, 0, 0.025, 0.305, 0.2, 0.06, 0.02);
  },
  frag(g, block, tube) {
    ball(g, 0x4c5a38, 0, -0.14, 0, 0.36);
    for (const y of [-0.32, -0.14, 0.04]) tube(0x39452b, 0, y, 0, y === -0.14 ? 0.368 : 0.325, 0.035);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      block(0x39452b, 0, -0.14, 0, 0.735, 0.03, 0.03).rotation.y = a;
    }
    tube(0xd9b13a, 0, 0.17, 0, 0.2, 0.05);
    tube(0x7f898e, 0, 0.28, 0, 0.13, 0.2);
    block(0xa9b3b7, 0.02, 0.41, 0, 0.3, 0.07, 0.13);
    const lever = block(0xa9b3b7, 0.29, 0.13, 0, 0.05, 0.6, 0.12);
    lever.rotation.z = 0.3;
    const ring = new T.Mesh(
      new T.TorusGeometry(0.12, 0.02, 8, 24),
      new T.MeshStandardMaterial({ color: 0xd6dcde }),
    );
    ring.position.set(-0.23, 0.3, 0.05);
    g.add(ring);
  },
  tag(g, block) {
    for (const [x, z, turn] of [[-0.12, -0.05, 0.16], [0.14, 0.06, -0.12]]) {
      const plate = new T.Group();
      plate.position.set(x, -0.12, z);
      plate.rotation.z = turn;
      g.add(plate);
      box(plate, 0xb9c3c8, 0, 0, 0, 0.44, 0.7, 0.045, 0.02);
      box(plate, 0x8f9ba1, 0, 0, 0.026, 0.36, 0.6, 0.01);
      for (const y of [0.1, 0, -0.1, -0.2])
        box(plate, 0x4d575c, y === -0.2 ? -0.06 : 0, y, 0.034, y === -0.2 ? 0.16 : 0.28, 0.035, 0.008);
      box(plate, 0x20272a, 0, 0.27, 0.03, 0.07, 0.07, 0.02);
    }
    for (let i = 0; i < 22; i++) {
      const t = i / 21,
        a = Math.PI * t;
      ball(g, 0x9aa6ab, 0.42 * Math.cos(a), 0.2 + 0.44 * Math.sin(a), 0, 0.032);
    }
  },
  cpu(g, block) {
    block(0x2f6f52, 0, 0, 0, 0.92, 0.92, 0.07);
    block(0xaab4b8, 0, 0, 0.07, 0.62, 0.62, 0.09);
    block(0xc7d0d3, 0, 0, 0.12, 0.5, 0.5, 0.02);
    for (const y of [0.1, 0, -0.1]) block(0x657177, 0, y, 0.133, 0.3 - Math.abs(y), 0.03, 0.006);
    for (let i = 0; i < 8; i++)
      for (const [x, y] of [[-0.41, (i - 3.5) * 0.105], [0.41, (i - 3.5) * 0.105], [(i - 3.5) * 0.105, 0.41], [(i - 3.5) * 0.105, -0.41]])
        block(0xe8b84a, x, y, 0.04, 0.05, 0.05, 0.02);
  },
  lens(g, block, tube) {
    const turned = (color, z, r, length) => (tube(color, 0, 0, z, r, length).rotation.x = half);
    turned(0x262c30, 0, 0.42, 0.3);
    turned(0x3d464b, 0.12, 0.45, 0.09);
    turned(0xd8b04a, -0.03, 0.424, 0.03);
    turned(0x3476b8, 0.155, 0.35, 0.04);
    turned(0x6fb6e8, 0.165, 0.27, 0.035);
    const shine = block(0xd9f1ff, -0.1, 0.12, 0.187, 0.09, 0.22, 0.01);
    shine.rotation.z = -0.7;
  },
  powerCell(g, block, tube) {
    const lying = (color, x, r, length) => (tube(color, x, 0, 0, r, length).rotation.z = half);
    lying(0x2c3438, 0, 0.26, 1.3);
    lying(0x3fbf9f, 0, 0.3, 1.02);
    for (const x of [-0.34, 0, 0.34]) lying(0x2c3438, x, 0.31, 0.07);
    for (const s of [-1, 1]) {
      lying(0xd9a62e, s * 0.6, 0.325, 0.16);
      lying(0xb6c0c4, s * 0.74, 0.13, 0.12);
    }
    block(0x20272a, 0, 0.3, 0, 1.1, 0.06, 0.12);
  },
  watch(g, block, tube) {
    const face = (color, z, r, length) => (tube(color, 0, 0, z, r, length).rotation.x = half);
    for (const s of [-1, 1]) {
      block(0x5a3a26, 0, s * 0.5, -0.02, 0.32, 0.42, 0.09);
      block(0x7a5236, 0, s * 0.5, 0.03, 0.24, 0.4, 0.02);
    }
    face(0xd2a13a, 0, 0.36, 0.16);
    face(0x8b661f, 0.07, 0.32, 0.04);
    face(0xf2ead2, 0.085, 0.29, 0.03);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const mark = block(0x2a2520, Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.105, 0.022, i % 3 ? 0.04 : 0.075, 0.01);
      mark.rotation.z = -a;
    }
    const hour = block(0x1d1a17, 0.05, 0.05, 0.112, 0.035, 0.16, 0.012);
    hour.rotation.z = -0.8;
    const minute = block(0x1d1a17, -0.07, 0.07, 0.116, 0.025, 0.24, 0.012);
    minute.rotation.z = 0.8;
    tube(0xd2a13a, 0.39, 0, 0, 0.05, 0.08).rotation.z = half;
  },
  drive(g, block, tube) {
    block(0x39434a, 0, 0, 0, 0.78, 1.06, 0.16);
    block(0xa9b4b9, 0, 0.04, 0.08, 0.7, 0.92, 0.03);
    tube(0xd5dde0, 0.02, 0.18, 0.1, 0.27, 0.02).rotation.x = half;
    tube(0x6b777d, 0.02, 0.18, 0.112, 0.08, 0.02).rotation.x = half;
    const arm = block(0x353e44, 0.2, -0.13, 0.12, 0.07, 0.42, 0.02);
    arm.rotation.z = 0.5;
    block(0xf0efe6, -0.06, -0.3, 0.1, 0.46, 0.18, 0.01);
    for (const y of [-0.27, -0.33]) block(0x3b4a54, -0.08, y, 0.107, 0.34, 0.025, 0.006);
    for (const x of [-0.32, 0.32])
      for (const y of [-0.38, 0.46]) tube(0x59656b, x, y, 0.1, 0.03, 0.02).rotation.x = half;
  },
  surgicalKit(g, block, tube) {
    block(0x2f7d74, 0, 0, 0, 1.36, 0.74, 0.14);
    block(0x25645d, 0, -0.18, 0.09, 1.28, 0.32, 0.05);
    const steel = 0xd2dbde;
    for (const [x, tall] of [[-0.5, 0.62], [-0.34, 0.54], [-0.18, 0.6]]) {
      block(steel, x, 0.05, 0.1, 0.055, tall, 0.03);
      block(0xf2f5f6, x, 0.05 + tall / 2, 0.1, 0.075, 0.16, 0.02);
    }
    for (const s of [-1, 1]) {
      const blade = block(steel, 0.13 + s * 0.03, 0.13, 0.11, 0.05, 0.56, 0.03);
      blade.rotation.z = s * 0.2;
      const ring = new T.Mesh(
        new T.TorusGeometry(0.075, 0.025, 8, 20),
        new T.MeshStandardMaterial({ color: steel }),
      );
      ring.position.set(0.13 + s * 0.1, -0.17, 0.13);
      g.add(ring);
    }
    block(0xf4f1e6, 0.48, 0.03, 0.1, 0.3, 0.3, 0.06);
    block(0xd03a34, 0.48, 0.03, 0.135, 0.06, 0.2, 0.02);
    block(0xd03a34, 0.48, 0.03, 0.135, 0.2, 0.06, 0.02);
    tube(0x1f4f49, -0.7, 0, 0, 0.09, 0.74);
  },
  silverCase(g, block) {
    block(0xaab6bd, 0, -0.03, 0, 1.0, 0.62, 0.24);
    block(0xd5dee2, 0, 0.0, 0.121, 0.9, 0.5, 0.012);
    block(0x7f8c94, 0, 0.09, 0, 1.02, 0.035, 0.26);
    for (const x of [-0.3, 0.3]) {
      block(0xe6c25a, x, 0.08, 0.14, 0.1, 0.13, 0.03);
      block(0x8f9ca3, x, -0.33, 0.02, 0.1, 0.05, 0.2);
    }
    for (const x of [-0.17, 0.17]) block(0x6c7880, x, 0.34, 0, 0.05, 0.14, 0.08);
    block(0x6c7880, 0, 0.42, 0, 0.39, 0.06, 0.09);
    for (const x of [-0.47, 0.47])
      for (const y of [-0.31, 0.25]) block(0x86939b, x, y, 0.02, 0.09, 0.09, 0.25);
  },
  gpu(g, block, tube) {
    block(0x1d7a4c, 0, -0.05, -0.09, 1.5, 0.62, 0.05);
    block(0x2a3238, 0.03, 0, 0.06, 1.46, 0.66, 0.2);
    block(0x7b5cff, 0.03, 0.36, 0.06, 1.3, 0.05, 0.12);
    for (const x of [-0.36, 0.38]) {
      tube(0x11161a, x, 0, 0.165, 0.28, 0.03).rotation.x = half;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const blade = block(0x59646c, x + Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.185, 0.2, 0.06, 0.02);
        blade.rotation.z = a + 0.5;
      }
      tube(0xcfd8dc, x, 0, 0.2, 0.075, 0.03).rotation.x = half;
    }
    block(0xb9c3c8, -0.76, -0.03, 0.03, 0.04, 0.78, 0.3);
    for (const y of [-0.14, 0.12]) block(0x1b2024, -0.785, y, 0.03, 0.02, 0.14, 0.18);
    block(0xe6b93c, 0.1, -0.4, -0.09, 0.62, 0.12, 0.045);
  },
  // A door card with a chip, a magnetic strip and a punched corner.
  keycard(g, block) {
    block(0xd9a92c, 0, 0, 0, 1.24, 0.8, 0.05);
    block(0x20272a, 0, 0.23, 0.028, 1.24, 0.16, 0.012);
    block(0xf3ead0, 0.16, -0.12, 0.028, 0.72, 0.34, 0.012);
    for (const [y, w] of [[-0.03, 0.56], [-0.12, 0.44], [-0.21, 0.5]])
      block(0x4a5a5c, 0.12, y, 0.036, w, 0.045, 0.01);
    block(0xc8d0d2, -0.41, -0.1, 0.03, 0.22, 0.18, 0.016);
    for (const y of [-0.145, -0.1, -0.055]) block(0x7d6420, -0.41, y, 0.04, 0.2, 0.012, 0.008);
    for (let i = 0; i < 5; i++)
      block(i % 2 ? 0xd9a92c : 0x20272a, -0.5 + i * 0.25, -0.35, 0.028, 0.25, 0.09, 0.012);
    block(0x20272a, 0.5, 0.35, 0.02, 0.2, 0.05, 0.03);
  },
  // A jerrycan with a pressed cross, a handle and a spout.
  fuel(g, block, tube) {
    block(0xb8432a, 0, -0.1, 0, 0.94, 1.14, 0.4);
    block(0x8e2f1d, 0, -0.1, 0, 0.98, 1.0, 0.1);
    for (const a of [0.86, -0.86]) block(0xd35a3d, 0, -0.12, 0.2, 1.0, 0.09, 0.04).rotation.z = a;
    for (const x of [-0.24, 0.1]) block(0x8e2f1d, x, 0.54, 0, 0.07, 0.18, 0.16);
    block(0x8e2f1d, -0.07, 0.64, 0, 0.46, 0.08, 0.16);
    tube(0x2a2f31, 0.34, 0.56, 0, 0.11, 0.2);
    tube(0xd9a62e, 0.34, 0.67, 0, 0.13, 0.06);
  },
  sealedCrate(g, block) {
    crate(block, 0x5b6f4a, 0x44543a, 0x9aa37f, 0xd9a62e);
  },
  militaryCrate(g, block) {
    crate(block, 0x3a4148, 0x2a3036, 0x8d979d, 0x9a6cff);
    // Reinforced corners and a lock with a display.
    for (const x of [-0.56, 0.56])
      for (const z of [-0.4, 0.4]) block(0x8d979d, x, 0, z, 0.12, 0.86, 0.12);
    block(0x161b1f, 0, 0.05, 0.43, 0.34, 0.26, 0.06);
    block(0x9a6cff, 0, 0.09, 0.465, 0.24, 0.09, 0.01);
  },
  // Crates of the contacts, each with its own colour and a sign on the front.
  techCrate(g, block) {
    crate(block, 0x274258, 0x1b2f40, 0x7f97a6, 0x6fb8ff);
    block(0x10202c, 0, 0.05, 0.43, 0.34, 0.3, 0.06);
    block(0x6fb8ff, 0, 0.05, 0.465, 0.18, 0.16, 0.01);
    for (const x of [-0.06, 0, 0.06]) for (const y of [-0.06, 0.16]) block(0x6fb8ff, x, y, 0.465, 0.025, 0.05, 0.01);
  },
  gunCrate(g, block) {
    crate(block, 0x6b4a2c, 0x4d341f, 0xa98d6c, 0xff9d4d);
    block(0x2b1d12, 0, 0.05, 0.43, 0.42, 0.26, 0.06);
    for (const x of [-0.11, 0, 0.11]) block(0xffb36e, x, 0.04, 0.465, 0.05, 0.16, 0.01);
  },
  rareCrate(g, block) {
    crate(block, 0x7a2f42, 0x57202f, 0xc9a04a, 0xffcb32);
    for (const x of [-0.56, 0.56])
      for (const z of [-0.4, 0.4]) block(0xd9a92c, x, 0, z, 0.12, 0.86, 0.12);
    block(0xffcb32, 0, 0.05, 0.445, 0.22, 0.22, 0.05).rotation.z = Math.PI / 4;
  },
  // Stash cases: aluminium boxes with a handle and a coloured sign, unlike the dark
  // crates that get opened in the base.
  partsCase(g, block) {
    hardCase(block, 1.12, 0x9fabb3, 0x2b4256, 0x6fb8ff);
    block(0x2f6fae, 0, -0.08, 0.335, 0.3, 0.3, 0.02);
    block(0x17242f, 0, -0.08, 0.35, 0.2, 0.2, 0.02);
    for (const x of [-0.12, 0, 0.12]) for (const y of [-0.25, 0.09]) block(0x2f6fae, x, y, 0.335, 0.035, 0.07, 0.02);
  },
  supplyCase(g, block) {
    hardCase(block, 1.12, 0x9fabb3, 0x2c4a3a, 0x63c08a);
    block(0x2c8a55, 0, -0.08, 0.335, 0.4, 0.13, 0.02);
    block(0x2c8a55, 0, -0.08, 0.336, 0.13, 0.4, 0.02);
  },
  weaponCase(g, block) {
    hardCase(block, 1.75, 0x9fabb3, 0x3a3222, 0xe0ac34);
    block(0x4a3a16, 0, -0.08, 0.335, 0.62, 0.09, 0.02);
    block(0x4a3a16, -0.26, -0.14, 0.336, 0.13, 0.16, 0.02);
    block(0x4a3a16, 0.04, -0.17, 0.336, 0.08, 0.14, 0.02);
    block(0x4a3a16, 0.36, -0.07, 0.336, 0.14, 0.04, 0.02);
  },
  documents(g, block) {
    const page = block(0xf1ecdb, 0.05, 0.05, -0.03, 0.78, 1.0, 0.03);
    page.rotation.z = -0.08;
    block(0xc59b52, 0, 0, 0, 0.8, 1.0, 0.05);
    block(0xd9b36a, -0.22, 0.53, 0, 0.32, 0.09, 0.045);
    const stamp = block(0xb3261e, 0.02, 0.1, 0.03, 0.56, 0.17, 0.015);
    stamp.rotation.z = 0.16;
    const inner = block(0xe2bd77, 0.02, 0.1, 0.036, 0.48, 0.1, 0.012);
    inner.rotation.z = 0.16;
    const word = block(0xb3261e, 0.02, 0.1, 0.042, 0.38, 0.045, 0.012);
    word.rotation.z = 0.16;
    for (const y of [-0.18, -0.26, -0.34]) block(0x7b5f30, -0.06, y, 0.03, y === -0.34 ? 0.32 : 0.5, 0.025, 0.01);
    block(0x8d999f, 0.28, 0.44, 0.03, 0.05, 0.22, 0.03);
  },
};
export const isValuable = (id) => Object.hasOwn(models, id);
export function valuableModel(id) {
  const g = new T.Group();
  models[id](
    g,
    (color, x, y, z, w, h, d) => box(g, color, x, y, z, w, h, d, 0.02),
    (color, x, y, z, r, length) => cyl(g, color, x, y, z, r, r, length, 32),
  );
  bake(g);
  return g;
}
