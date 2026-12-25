import * as T from "three";
import { box, cyl, flat, group, rod, shadeTexture } from "./art.js";
import { clinic, interiors, lamps } from "./hospitalPlan.js";
import { haze } from "./mood.js";

const iron = 0x2b3236,
  brass = 0x7a5a38,
  bulb = 0xffd9a0;

// Fixtures of the hospital. They hang on walls or stand on existing cover, so
// nothing here collides. Metal joins the static batches of the map. All bulbs
// are one draw and all halos another.
export function hospitalLamps(scene, stat) {
  const bulbs = [],
    halos = [];
  const shine = (at, size, halo, strength) => {
    bulbs.push([at, size]);
    halos.push([...at, halo, strength]);
  };
  for (const { kind, at, normal = [0, 1] } of lamps) {
    const [x, y, z] = at,
      [a, b] = normal;
    if (kind === "canopy") {
      halos.push([x - 1.18, 3.18, z, 2.6, 0.6], [x + 1.18, 3.18, z, 2.6, 0.6]);
    } else if (kind === "lantern") {
      const g = group(stat, x, y - 0.2, z);
      cyl(g, brass, 0, 0.035, 0, 0.1, 0.12, 0.07, 12);
      cyl(g, brass, 0, 0.345, 0, 0.045, 0.115, 0.09, 12);
      for (const s of [-1, 1]) rod(g, iron, [s * 0.1, 0.05, 0], [s * 0.1, 0.33, 0], 0.009);
      rod(g, iron, [-0.09, 0.36, 0], [0, 0.49, 0], 0.008);
      rod(g, iron, [0.09, 0.36, 0], [0, 0.49, 0], 0.008);
      shine([x, y - 0.01, z], [0.13, 0.22, 0.13], 2.3, 0.85);
    } else if (kind === "cage") {
      box(stat, iron, x - a * 0.2, y + 0.16, z - b * 0.2, a ? 0.42 : 0.12, 0.05, b ? 0.42 : 0.12);
      box(stat, iron, x, y + 0.13, z, 0.24, 0.05, 0.24);
      for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]])
        box(stat, iron, x + u * 0.1, y - 0.02, z + v * 0.1, 0.016, 0.27, 0.016);
      box(stat, iron, x, y - 0.15, z, 0.22, 0.02, 0.22);
      shine([x, y - 0.01, z], [0.13, 0.2, 0.13], 2.4, 0.9);
    } else {
      // A tin hood on a curved arm, open towards the board below it.
      rod(stat, iron, [x - a * 0.75, y - 0.12, z - b * 0.75], [x - a * 0.4, y + 0.24, z - b * 0.4], 0.022);
      rod(stat, iron, [x - a * 0.4, y + 0.24, z - b * 0.4], [x, y + 0.18, z], 0.022);
      cyl(stat, iron, x, y + 0.12, z, 0.07, 0.25, 0.2, 16);
      shine([x, y - 0.02, z], [0.14, 0.12, 0.14], 2.3, 0.75);
    }
  }
  for (const { at: [x, , z], canvas } of interiors) {
    if (!canvas) continue;
    rod(stat, iron, [x, 4.1, z], [x, 3.4, z], 0.012);
    cyl(stat, iron, x, 3.42, z, 0.06, 0.22, 0.14, 16);
    shine([x, 3.3, z], [0.14, 0.14, 0.14], 2.4, 0.8);
  }
  // Warm light behind the louvres in both long walls of the clinic.
  for (const s of [-1, 1])
    bulbs.push([[clinic.x + s * (clinic.w / 2 + 0.281), 3.18, clinic.z], [0.012, 0.78, 2.06]]);

  const lights = new T.InstancedMesh(new T.BoxGeometry(), flat(new T.Color(bulb).multiplyScalar(2.2)), bulbs.length);
  const still = new T.Quaternion();
  bulbs.forEach(([at, size], i) =>
    lights.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(...at), still, new T.Vector3(...size))),
  );
  scene.add(lights);

  // Halos face the camera and lean towards it, clear of the wall behind them.
  const quad = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
  quad.instanceCount = halos.length;
  quad.setAttribute("spot", new T.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => h.slice(0, 4))), 4));
  quad.setAttribute("strength", new T.InstancedBufferAttribute(new Float32Array(halos.map((h) => h[4])), 1));
  const center = new T.Vector3(clinic.x + 9, 3, clinic.z + 11);
  quad.boundingSphere = new T.Sphere(center, 40);
  const glow = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      uniforms: { soft: { value: shadeTexture() }, haze: { value: haze } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 spot; attribute float strength;
varying vec2 at; varying float power;
void main(){
  at=uv;
  vec4 eye=viewMatrix*vec4(spot.xyz,1.);
  float far=-eye.z;
  eye.xyz*=1.-min(.35,.3*far)/max(far,.01);
  // A little larger with distance, as through mist.
  eye.xy+=position.xy*spot.w*(1.+.012*far);
  power=strength*exp(-far*far*.00007)*smoothstep(.4,1.6,far);
  gl_Position=projectionMatrix*eye;
}`,
      fragmentShader: `uniform sampler2D soft;
struct Haze{vec3 sun;vec3 glow;float amount;};
uniform Haze haze;
varying vec2 at; varying float power;
void main(){
  float a=texture2D(soft,at).a;
  gl_FragColor=vec4(vec3(1.,.56,.22)*a*a*power*haze.amount,1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  glow.renderOrder = 11;
  scene.add(glow);
}
