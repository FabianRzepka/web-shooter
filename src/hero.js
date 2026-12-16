import {sleeveMesh,drape,panel} from "./tailoring.js";
import { footCycle } from "./movement.js";
import * as T from "three";
import { V, weave, box, ball, cyl, group, rod, bake, pi, blob } from "./art.js";
import {knitted} from "./art.js";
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
  const head = group(parent, 0, 0.69, -0.045);
  head.scale.set(.81,.727,.82);
  const face = group(head);
  let fitHood;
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
  if (!isBot) {
    // A continuous knitted shell with a single front aperture.
    const knit = 0x19293b,
      edge = 0x31445b;
    const rings = [
      [-.24,.123,.119,.026],
      [-.17,.126,.118,.007],
      [-.145,.116,.121,-.003],
      [-.107,.12,.143,-.019],
      [-0.045, 0.148, 0.157, -0.012],
      [0.012, 0.155, 0.173, -0.012],
      [0.029, 0.156, 0.174, -0.009],
      [0.094, 0.156, 0.172],
      [0.135, 0.153, 0.17],
      [0.181, 0.14, 0.155],
      [0.218, 0.108, 0.122],
      [0.239, 0.061, 0.071],
      [0.244, 0.018, 0.02],
    ];
    const hood = contour(
      face,
      knit,
      rings,
      48,
      (i, a) => i === 6 && Math.cos(a) < -0.75,
    );
    const pos = hood.geometry.attributes.position;
    for (let i = 0; i < 48; i++) {
      const corner = Math.max(0, Math.min(1, (Math.abs(i - 23.5) - 3.5) / 2));
      if (Math.abs(i - 23.5) > 6) continue;
      for (const row of [6, 7]) {
        const k = row * 48 + i;
        pos.setY(k, pos.getY(k) + (row === 6 ? 1 : -1) * 0.012 * corner);
      }
    }
    const at = (row, i) =>
      new V().fromBufferAttribute(pos, row * 48 + i).toArray();
    for (const row of [6, 7])
      for (let i = 18; i < 29; i++)
        rod(face, edge, at(row, i), at(row, i + 1), 0.004);
    for (const i of [18, 29]) rod(face, edge, at(6, i), at(7, i), 0.004);
    // Anchor the hem in torso space. Blend back into the rotating jaw
    // over the first four rings, with a fixed UV layout for the knit.
    hood.removeFromParent();
    head.add(hood);
    const geo=hood.geometry;
    const colors=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++) hood.material.color.toArray(colors,3*i);
    geo.setAttribute("color",new T.BufferAttribute(colors,3));
    hood.material=knitted(geo);
    const bind=pos.clone(),inv=new T.Matrix4(),point=new V(),anchor=new V();
    fitHood=()=>{
      head.updateMatrix();
      inv.copy(head.matrix).invert();
      for(let i=0;i<4*48;i++){
        const row=Math.floor(i/48);
        point.fromBufferAttribute(bind,i);
        anchor.copy(point).multiply(head.scale).add(head.position);
        anchor.z+=[.023,.024,.021,.013][row];
        point.lerp(anchor.applyMatrix4(inv),[1,.76,.5,.18][row]);
        pos.setXYZ(i,point.x,point.y,point.z);
      }
      pos.needsUpdate=true;
      geo.computeVertexNormals();
    };
    fitHood();
    for (const side of sides)
      ball(face, 0xfff6d5, side * 0.054, 0.055, -0.15, 0.003, 0.003, 0.003);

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
  if(!isBot){
    for(const side of sides){
      for(let j=0;j<5;j++){
        const a=side*(.42+.18*j);
        box(helmet,0x292f26,.17*Math.sin(a),.149,.192*Math.cos(a)+.008,.021,.024,.014,.004).rotation.y=a;
      }
      rod(helmet,0x45524a,[side*.19,.053,.069],[side*.166,.116,.099],.008);
      rod(helmet,0x1b252a,[side*.166,.116,.099],[side*.069,.123,.208],.007);
      box(helmet,0x8aacb6,side*.074,.062,-.197,.05,.004,.003).rotation.z=-side*.22;
    }
  }
  bake(helmet);
  if(!isBot)weave(helmet,"shell");
  return { head, cut, helmet, fitHood };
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
  for(const s of sides){
    box(vest,0x766546,s*.145,.369,-.193,.046,.017,.007);
    for(let j=0;j<4;j++)box(vest,0x545848,s*.097,.16+j*.05,.221,.024,.029,.012);
  }
  bake(vest);
  if(!chest.userData.simple)weave(vest);
  const pack = group(chest);
  panel(pack,0x263131,0,.302,.219,.37,.474,.196);
  panel(pack,0x526557,0,.285,.268,.372,.43,.207);
  panel(pack,0x273431,0,.234,.358,.3,.249,.096);
  panel(pack,0x46584d,0,.23,.366,.291,.232,.087);
  panel(pack,0x62725d,0,.448,.304,.362,.151,.172);
  for(const s of sides){
    rod(pack,0x202c2b,[s*.132,.322,.38],[s*.14,.16,.377],.006);
    rod(pack,0x202c2b,[s*.052,.515,.245],[s*.052,.551,.247],.012);
    rod(pack,0x958461,[s*.056,.551,.247],[0,.557,.247],.012);
  }
  for(let i=-8;i<9;i++){
    box(pack,0x958365,i*.015,.324-.006*(i/8)**2,.404,.008,.003,.004);
  }
  box(pack,0x242c2b,.082,.313,.418,.016,.045,.009,.004).rotation.z=-.34;
  box(pack,0xbd9a56,.082,.312,.424,.009,.016,.003);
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
    panel(pack,0x384841,s*.179,.207,.258,.081,.217,.138);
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
  for (const s of sides) {
    box(pack, 0x9b865e, 0.12 * s, 0.393, 0.421, 0.042, 0.012, 0.008);
    box(pack, 0xb49257, 0.121 * s, 0.216, 0.436, 0.017, 0.024, 0.01);
    for (let i = 0; i < 8; i++)
      box(
        pack,
        0xc3ac78,
        s * 0.143,
        0.174 + i * 0.021,
        0.392,
        0.004,
        0.009,
        0.005,
      );
  }
  box(pack, 0x8e805e, 0, 0.293, 0.414, 0.123, 0.039, 0.011, 0.003);
  for (let i = 0; i < 5; i++)
    box(pack, 0x232e31, -0.042 + i * 0.021, 0.293, 0.421, 0.008, 0.021, 0.005);
  for(let j=0;j<3;j++){
    for(let i=-2;i<=2;i++)
      box(pack,0x35433e,.04*i,.178+.044*j,.416,.009,.029,.008,.003);
  }
  bake(pack);
  if (!chest.userData.simple) weave(pack);
  return { vest, pack };
}
function armModel(parent, s, isBot) {
  const upper = group(parent),
    lower = group(parent);
  const sleeve = isBot ? 0x90372f : 0x416260;
  if(isBot){contour(upper, sleeve, [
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
    isBot ? 0x65573f : 0x2d4647,
    [
      [-0.286, 0.084, 0.082],
      [-0.255, 0.093, 0.094],
      [-0.226, 0.091, 0.091],
      [-0.217, 0.087, 0.09],
    ],
    14,
  );
  ball(upper, sleeve, 0, -0.025, 0, 0.106, 0.118, 0.112, 1);
  }
  if(isBot)cyl(upper,0xff5124,0,-.116,0,.109,.108,.024,24);
  if(!isBot){

    const patch=group(upper,s*.095,-.056,.004);
    box(patch,0x18272b,0,0,0,.028,.086,.102,.009);
    for(const dir of sides)box(patch,0xf0cd88,s*.017,.011,dir*.015,.005,.009,.038).rotation.x=.57*dir;
    for(let i=0;i<5;i++)box(patch,0xa09265,s*.018,-.021,(i-2)*.012,.004,.008,.005);
  }
  if(isBot){
  box(upper, charcoal, s * 0.09, -0.058, 0.01, 0.036, 0.086, 0.104, 0.013);
  box(upper, 0xc0ad86, s * 0.11, -0.055, 0.008, 0.003, 0.022, 0.06);
  ball(upper, isBot ? skin : sleeve, 0, -0.306, 0, 0.073, 0.075, 0.073, 1);
  contour(lower, isBot ? skin : sleeve, [
    [-0.289, 0.049, 0.043],
    [-0.212, 0.049, 0.052],
    [-0.112, 0.072, 0.076],
    [-0.064, 0.078, 0.077],
    [0.004, 0.063, 0.06],
  ]);
  }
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
  if (!isBot) {
    for (const y of [-0.167, -0.154])
      cyl(lower, 0x243b3d, 0, y, 0, 0.066, 0.068, 0.011);
    if (s === -1) {
      cyl(
        lower,
        0xaea17b,
        -0.073,
        -0.2,
        0,
        0.038,
        0.038,
        0.015,
        24,
      ).rotation.z = pi / 2;
      cyl(
        lower,
        0x132331,
        -0.082,
        -0.2,
        0,
        0.032,
        0.032,
        0.006,
        24,
      ).rotation.z = pi / 2;
      box(lower, 0xa7efe4, -0.086, -0.191, 0, 0.005, 0.021, 0.004).rotation.x =
        0.38;
    }
  }
  if(!isBot){
    // Separate finger pads and a reinforced knuckle panel.
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.026;
      ball(lower,0x293138,x,-.334+Math.abs(x)*.25,-.035,.016,.028,.021,1);
      box(lower,0x141b24,x,-.298,-.054,.019,.027,.014,.006);
    }
    upper.scale.x=1;upper.scale.z=1;
    lower.scale.x=.91;lower.scale.z=.94;
  }
  bake(upper);
  bake(lower);
  if (!isBot) {
    weave(upper);
    weave(lower);
  }
  return { upper, lower, sleeve:isBot?null:sleeveMesh(parent,s) };
}
function legModel(root, s) {
  const hip=group(root,s*.11,0,0);
  if(!root.userData.simple)hip.scale.set(.91,1,.95);
  const thigh=contour(hip, pants, [
    [-.477,.076,.085],[-.434,.09,.092],[-.393,.098,.101],
    [-0.365, 0.096, 0.112, -0.007],
    [-.342,.111,.111],[-.318,.114,.116],
    [-0.281, 0.109, 0.116],
    [-0.166, 0.119, 0.141],
    [-0.082, 0.127, 0.137],
    [0.044, 0.117, 0.127],
  ]);
  if(!root.userData.simple)drape(thigh,[[-.366,.026,.008,.014],[-.322,-.025,.006,.014],[-.23,.035,.005,.018]]);
  cyl(hip, charcoal, 0, -0.266, 0, 0.124, 0.125, 0.045).scale.z = 1.08;
  panel(hip,0x615644,s*.108,-.184,.011,.094,.177,.183);
  box(hip, 0x746750, s * 0.119, -0.136, 0.013, 0.077, 0.063, 0.209, 0.017);
  box(hip, 0x303935, s * 0.156, -0.182, 0.013, 0.015, 0.066, 0.041);
  contour(hip, black, [
    [-0.137, 0.132, 0.149],
    [-0.103, 0.133, 0.149],
  ]);
  box(hip, black, s * 0.149, -0.198, 0.011, 0.036, 0.153, 0.129, 0.012);
  if(!root.userData.simple){
    for(let j=0;j<9;j++)for(const edge of [-1,1])
      box(hip,0xada083,s*.151,-.15-j*.011,edge*.071,.003,.006,.003);
    for(const z of [-.087,.087])box(hip,0x483e30,s*.148,-.192,z,.009,.108,.008);
  }
  bake(hip);
  if (!root.userData.simple) weave(hip);
  const knee = group(hip, 0, -0.428, 0);
  ball(knee, pants, 0, 0, 0.002, 0.091, 0.096, 0.098, 1);
  const shin=contour(knee, pants, [
    [-0.369, 0.074, 0.083],
    [-0.257, 0.082, 0.09, 0.017],
    [-0.204, 0.098, 0.109, 0.012],
    [-.175,.093,.099,.018],[-.151,.097,.109,.02],[-.121,.099,.11,.015],
    [-0.086, 0.096, 0.114, 0.019],
    [0.034, 0.093, 0.104],
  ]);
  if(!root.userData.simple)drape(shin,[[-.185,.018,.009,.014],[-.144,-.02,.006,.014]]);
  box(knee,charcoal,0,-.026,-.074,.159,.178,.099,.042);
  if(!root.userData.simple){
    for(const dir of sides){
      box(knee,0x1b262f,dir*.067,-.019,-.096,.025,.116,.032,.011).rotation.z=dir*.13;
      for(const row of sides)ball(knee,0x897857,dir*.06,-.024+row*.055,-.112,.006,.006,.004);
    }
    for(let j=0;j<3;j++)box(knee,0x1b2428,0,-.032-j*.012,-.138,.077-j*.008,.005,.004);
  }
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
  if (!root.userData.simple) weave(knee);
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
  if(!root.userData.simple){
    for(const dir of sides){
      for(let j=0;j<4;j++)ball(foot,0x988064,dir*.042,.008+j*.017,-.15+j*.019,.007,.006,.007);
      rod(foot,0x8c704a,[dir*.073,-.03,-.122],[dir*.071,.011,.042],.004);
    }
    panel(foot,0x413b32,0,-.038,-.163,.139,.043,.098);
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
function reach({ upper, lower,sleeve }, s, target) {
  upper.position.set(.224 * s,.441,-.017);
  dir.subVectors(target, upper.position);
  const length = dir.length();
  dir.normalize();
  bend.set(s*.46,-1,.49);
  bend.addScaledVector(dir, -bend.dot(dir)).normalize();
  elbow
    .copy(upper.position)
    .addScaledVector(dir, length * 0.5)
    .addScaledVector(
      bend,
      Math.sqrt(Math.max(0, 0.307 ** 2 - length ** 2 * 0.25)),
    );
  sleeve?.(upper.position,elbow,target);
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
  root.userData.tailored = !isBot;
  const body = group(root),
    pelvis = group(body),
    chest = group(body);
  const shadow = blob(world, 0, 0, 1.35, 0.95, 0.6);
  body.scale.set(.746,1,.816);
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
  if(!isBot){
    box(pelvis,0x837354,0,.05,-.176,.074,.042,.016,.006);
    box(pelvis,black,0,.05,-.185,.045,.02,.005);
    for(const s of sides){
      box(pelvis,0x504d40,s*.105,.05,-.151,.039,.079,.025,.006).rotation.y=-s*.39;
      box(pelvis,0x292f31,s*.15,.039,-.126,.057,.063,.029,.006).rotation.y=-s*.55;
    }
  }
  bake(pelvis);if(!isBot)weave(pelvis);
  const jacket=contour(
    chest,
    isBot ? 0x72392f : 0x385452,
    [
      [0.039, 0.194, 0.126],
      [.079,.203,.146],[.097,.209,.154],[.117,.212,.158],[.15,.202,.149],
      [.174,.204,.148],[.217,.21,.15],
      [0.284, 0.229, 0.154],
      [0.365, 0.254, 0.178],
      [.425,.26,.159],[.458,.259,.15],
      [.498,.23,.139],[.533,.178,.119],
      [0.565, 0.098, 0.091],
    ],
    16,
  );
  if(isBot)contour(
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
    isBot ? 0x572927 : 0x243b3d,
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
  if (!isBot) {
    for (const s of sides) {
      const strap = group(chest, s * 0.139, 0.339, 0.133);
      strap.rotation.z = -s * 0.18;
      strap.rotation.y = s * 0.37;
      box(strap, 0x151f26, 0, 0, 0, 0.066, 0.329, 0.038, 0.009);
      box(strap, 0x485052, 0, 0.014, 0.021, 0.047, 0.299, 0.009);
      for (let i = 0; i < 13; i++)
        for (const side of sides)
          box(
            strap,
            0xb7ab81,
            side * 0.018,
            -0.124 + i * 0.022,
            0.027,
            0.002,
            0.011,
            0.002,
          );
      box(strap, 0x191f24, 0, -0.045, 0.031, 0.072, 0.062, 0.018, 0.006);
      box(strap, 0x8d815a, 0, -0.04, 0.042, 0.049, 0.015, 0.006);
      box(
        chest,
        0x1b2529,
        s * 0.135,
        0.48,
        0,
        0.066,
        0.065,
        0.28,
        0.018,
      ).rotation.x = 0.08;
    }
    box(chest, 0x1a292b, 0, 0.231, 0.164, 0.3, 0.04, 0.021, 0.006);
    box(chest, 0x987342, 0, 0.231, 0.18, 0.062, 0.05, 0.012, 0.006);
    for (let j = 0; j < 9; j++)
      box(chest, 0xb49f75, (j - 4) * 0.014, 0.44, 0.155, 0.008, 0.003, 0.006);
  }
  if (!isBot) {
    for (const sign of sides) {
      const strap = group(chest, sign * 0.15, 0.34, -0.152);
      strap.rotation.set(-0.04, -0.35 * sign, 0.14 * sign);
      box(strap, 0x252a29, 0, 0, 0, 0.064, 0.31, 0.035, 0.01);
      box(strap, 0x464b44, 0, 0, -0.021, 0.049, 0.297, 0.009);
      for (let j = 0; j < 10; j++)
        for (const side of sides)
          box(
            strap,
            0xa89b70,
            side * 0.018,
            0.131 - j * 0.028,
            -0.027,
            0.003,
            0.012,
            0.003,
          );
      box(strap, 0x141d22, 0, 0.055, -0.032, 0.073, 0.065, 0.022, 0.005);
      box(strap, 0x967d50, 0, 0.055, -0.045, 0.052, 0.016, 0.006);
    }
    box(chest, 0x252c2a, 0, 0.321, -0.187, 0.336, 0.042, 0.022, 0.005);
    box(chest, 0x121b1e, 0, 0.321, -0.201, 0.087, 0.063, 0.021, 0.006);
    box(chest, 0x70674e, 0, 0.321, -0.214, 0.051, 0.021, 0.007);
    drape(jacket,[[.115,.021,.014,.014],[.167,-.033,.011,.021],[.214,.023,.006,.018],[.406,.066,.005,.035]]);
  }
  if(!isBot){
    // Raised collar, piping and a sewn zip.
    contour(chest,0x2d4643,[[.492,.201,.135],[.532,.184,.146],[.566,.159,.128],[.579,.143,.121]],28);
    contour(chest,0x6a7767,[[.56,.166,.134],[.566,.163,.133],[.568,.161,.132]],28);
    for(const s of sides){
      rod(chest,0x2a3735,[s*.033,.513,-.136],[s*.082,.394,-.177],.009);
      rod(chest,0x908164,[s*.082,.394,-.177],[s*.083,.364,-.179],.009);
    }
    for(let j=0;j<15;j++)box(chest,0x8c806a,0,.341+j*.009,-.18,.013,.003,.005);
  }
  bake(chest);
  if (!isBot) weave(chest);
  const { head, cut, helmet, fitHood } = headModel(chest, isBot);
  const { vest, pack } = apparel(chest);
  const legs = sides.map((s) => legModel(pelvis, s)),
    arms = sides.map((s) => armModel(chest, s, isBot));
  const hold = group(chest),
    guns = [rifle(hold, 0)];
  if (!isBot) guns.push(rifle(hold, 1), rifle(hold, 2));
  let pistol = false,
    unarmed = false,
    punchTime = 0,
    punchSide = 1;
  function punch() {
    punchTime = 0.36;
    punchSide *= -1;
  }
  hold.scale.setScalar(0.81);
  const tip = group(hold);
  let airBlend = 0,
    travel = 0,
    gripped = false;
  function dress(p) {
    const kit = p.worn;
    pistol = p.index === 1;
    unarmed = p.index === 3;
    if (unarmed) {
      gripped = false;
      punchTime = 0;
    }
    cut.visible = isBot && !kit.helmet;
    helmet.visible = !!kit.helmet;
    vest.visible = !!kit.vest;
    pack.visible = !!kit.pack;
    pack.scale.set(.97,.94,.93);
    pack.position.z = vest.visible ? 0.056 : 0;
    guns.forEach((g, i) => {
      g.root.visible = i === p.index;
      g.update(p.mods[i]);
    });
    if (unarmed) return;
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
      0.914 -
      0.042 * weight +
      (0.019 + 0.022 * sprint) * bounce -
      0.091 * landing -
      0.062 * airBlend -
      0.336 * low -
      0.011 * rest;
    chest.position.z = pelvis.position.z = 0.086 * low;
    pelvis.position.x = -0.028 * Math.sin(phase + 0.19) * weight;
    chest.position.x = pelvis.position.x * 0.66;
    const brace=(1-weight)*(1-airBlend);
    const shift=brace*(.012*Math.sin(1.48*t)+.024*rest);
    pelvis.position.x+=shift;
    chest.position.x+=.6*shift + .038*strafe;
    chest.position.y=height+.004*breath*brace;
    chest.position.z += recoil * 0.128;
    const action = load + swap * 0.82;
    const downward = T.MathUtils.smoothstep(-pitch, 0.13, 1.04);
    const lean =
      -0.054 -
      0.17 * sprint -
      0.09 * landing +
      0.012 * breath -
      0.24 * low - .06*ads +
      pitch * (0.36 - 0.16 * low);

    pelvis.position.y = height;
    pelvis.rotation.y =
      (0.095 + 0.08 * sprint) * twist * (backward ? -1 : 1) -
      0.56 * strafe * (backward ? -1 : 1) - side*brace*(.08+.1*ads);
    pelvis.rotation.z = -0.035 * Math.sin(phase) * weight;
    chest.rotation.set(
      lean + recoil * 0.28 + stagger * 0.12,
      side * (-0.315 + 0.125 * ads + 0.197 * rest + 0.105 * downward) -
        (0.07 + 0.064 * sprint) * twist * (backward ? -1 : 1),
      -0.085 * strafe - 0.024 * twist - shift*.78 + stagger * 0.12 + 0.049 * action,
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
        s * (0.088 + 0.108 * low + 0.032 * rest + .045*ads) * (1 - weight) +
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
        s * (0.05 + 0.143 * low + 0.041 * rest + .057*ads) + strafe * swing * 0.82;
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
      side * (0.156 + 0.038 * ads - 0.046 * rest) + twist * 0.019,
      0.393 +
        0.092 * ads -
        0.036 * downward -
        0.086 * sprint +
        0.009 * bounce +
        0.005 * breath -
        0.089 * cross -
        0.11 * swap -
        0.029 * rest,
      (pistol ? -0.485 : -0.311) +
        0.106 * sprint +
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
        side * (0.22 * sprint + 0.12 * action) + 0.025 * twist * sprint,
      );
      hold.rotateZ(side * (0.035 + 0.27 * sprint + 0.78 * load + 0.22 * swap));
    }
    punchTime = Math.max(0, punchTime - dt);
    const jab = Math.sin(Math.PI * Math.pow(1 - punchTime / 0.36, 0.62));
    if(unarmed){
      chest.rotation.y=twist*.18+punchSide*jab*.41-.12*rest-.14*low;
      head.rotation.y=-chest.rotation.y*.8+.06*Math.sin(t*1.1)*rest;
    }
    fitHood?.();
    arms.forEach((limb, i) => {
      if (unarmed) {
        const sign = sides[i],
          extend = sign === punchSide ? jab : 0;
        const sway = sign * twist * (backward ? -1 : 1);
        hand.set(
          sign * (.282 - .14*extend-.065*low),
          -0.137 +
            0.09 * weight +
            0.14 * sprint +
            0.33 * ads + .21*low +
            0.48 * extend +
            0.052 * Math.abs(sway) +
            0.012 * breath + sign*.012*rest,
          -.109 + sign*.044*rest - .17*low + 0.31 * sway - 0.15 * sprint - 0.21 * ads - 0.44 * extend,
        );
        reach(limb, sign, hand);
        return;
      }
      const dominant = sides[i] === handed;
      hand.set(
        0,
        dominant ? -0.101 : gripped ? -0.107 : -0.071,
        dominant ? 0.009 : pistol ? -0.054 : -0.305,
      );
      if (pistol && !dominant) hand.x = -side * 0.061;
      hand
        .multiplyScalar(hold.scale.x)
        .applyQuaternion(hold.quaternion)
        .add(hold.position);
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
  return {
    gearModels: { helmet, vest, pack },
    rig: { pelvis, chest, head, arms, legs },
    punch,
    root,
    body,
    pack,
    shadow,
    tip,
    hold,
    guns,
    dress,
    animate,
  };
}
// Patrols use the same local meshes. Only the joint transforms vary per bot.
const uniforms=[
 [0x9f4338,0x744235,0x786952],
 [0x475c72,0x354558,0x595b58],
 [0x82734b,0x6d5f3d,0x434c51],
 [0x456255,0x31493e,0x645648]
];
const sharedBotMeshes=[];
export function enemy(world,index=0) {
  const bot = hero(world, true);
  const meshes = [];
  bot.root.traverse((node) => {
    if (node.isMesh) meshes.push(node);
  });
  const variant=index>=8?3:index%3;
  if(!sharedBotMeshes[variant]){
    const palette=uniforms[variant];
    const colors=new Map([[0x90372f,palette[0]],[0x72392f,palette[1]],[0x733e34,palette[1]],[pants,palette[2]]]);
    for(const m of meshes){
      const attribute=m.geometry.attributes.color;
      if(!attribute)continue;
      const sample=new T.Color();
      for(let k=0;k<attribute.count;k++){
        const tint=colors.get(sample.fromBufferAttribute(attribute,k).getHex());
        if(tint)sample.setHex(tint).toArray(attribute.array,k*3);
      }
    }
    sharedBotMeshes[variant]=meshes.map(node=>node.geometry);
  }
  else
    meshes.forEach((node, i) => {
      node.geometry = sharedBotMeshes[variant][i];
    });
  return bot;
}
