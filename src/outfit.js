import * as T from "three";
import { mesh } from "./art.js";

let marking;
export function helmetMark(parent) {
  if (!marking) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext("2d");
    ctx.font = "900 82px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e1e6e9";
    ctx.fillText("K-3", 128, 78);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    marking = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
  }
  const stamp = mesh(
    parent,
    new T.PlaneGeometry(0.115, 0.043),
    marking,
    0,
    0.119,
    0.2175,
  );
  stamp.castShadow = stamp.receiveShadow = false;
}

// Coatings of the goggles: colour of the glass, how rough and how metallic it
// is, then the reflection of the ground, of the sky and of the bright band.
const amberGlass = [0x82430e, 0.43, 0.12, [0.075, 0.023, 0.003], [0.26, 0.11, 0.016], [0.16, 0.085, 0.016]];
const darkGlass = [0x101c25, 0.27, 0.34];
export const goggles = {
  Blue: [0x0c3f9e, 0.3, 0.2, [0.004, 0.02, 0.09], [0.02, 0.17, 0.56], [0.06, 0.24, 0.42]],
  Green: [0x0b5a2c, 0.3, 0.2, [0.003, 0.03, 0.012], [0.012, 0.2, 0.075], [0.06, 0.22, 0.09]],
  Red: [0x8c0f12, 0.3, 0.2, [0.05, 0.002, 0.003], [0.34, 0.018, 0.02], [0.3, 0.06, 0.05]],
  Silver: [0xaeb6bc, 0.16, 0.55, [0.03, 0.035, 0.04], [0.5, 0.54, 0.58], [0.62, 0.64, 0.66]],
};
// Colours of the swatches: ground, sky and the band between them.
export const goggleSwatches = {
  Default: ["#3a1c07", "#c0701c", "#e0a052"],
  Blue: ["#071d4d", "#2d7ff0", "#a4d2ff"],
  Green: ["#04260f", "#1f8f4a", "#93e0ac"],
  Red: ["#2f0405", "#c3201f", "#ff9a88"],
  Silver: ["#3d4247", "#d5dade", "#ffffff"],
};
function coatGlass({ material, coated, tints }, [color, roughness, metalness, ...light]) {
  material.color.setHex(color);
  material.roughness = roughness;
  material.metalness = metalness;
  coated.value = Number(light.length > 0);
  light.forEach((tint, i) => tints[i].value.set(...tint));
}
function lens(amber) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide }),
    coated = { value: 0 },
    tints = [0, 1, 2].map(() => ({ value: new T.Vector3() })),
    glass = { material, coated, tints };
  material.userData.lens = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      coated,
      lensGround: tints[0],
      lensSky: tints[1],
      lensBand: tints[2],
    });
    shader.fragmentShader =
      "uniform float coated; uniform vec3 lensGround, lensSky, lensBand;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    vec3 reflection = reflect(-normalize(vViewPosition), normal);
    float facing = abs(dot(normal,normalize(vViewPosition)));
    if (coated > .5) {
      float horizon = reflection.y + .14 * reflection.x;
      vec3 tint = mix(lensGround,lensSky,smoothstep(-.85,.35,horizon));
      float band = reflection.x - .22 * reflection.y + .28;
      tint += lensBand * exp(-12. * band * band);
      outgoingLight += tint * (1. - .7 * smoothstep(.06,.68,1. - facing));
    } else {
      float skyBand = smoothstep(-.18,.32,reflection.y + .22 * reflection.x);
      outgoingLight += vec3(.026,.066,.094)*skyBand + vec3(.038,.06,.076)*pow(1.-facing,3.);
    }
    #include <opaque_fragment>`,
      );
  };
  coatGlass(glass, amber ? amberGlass : darkGlass);
  return glass;
}
export const visorGlass = (amber) => lens(amber).material;

// The player's goggles share one material per helmet, so a choice only changes
// its numbers. Bots and the helmets on display keep their own glass.
const worn = new Map();
export function wornLens(helmet, tier) {
  const amber = tier === "heavyHelmet";
  helmet.traverse((node) => {
    if (!node.material?.userData.lens) return;
    if (!worn.has(amber)) worn.set(amber, lens(amber));
    node.material = worn.get(amber).material;
  });
}
export function wearGoggles(name) {
  for (const [amber, glass] of worn)
    coatGlass(glass, goggles[name] ?? (amber ? amberGlass : darkGlass));
}
