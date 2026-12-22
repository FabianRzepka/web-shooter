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

export function visorGlass(amber) {
  const glass = new T.MeshStandardMaterial({
    color: amber ? 0x82430e : 0x101c25,
    roughness: amber ? 0.43 : 0.27,
    metalness: amber ? 0.12 : 0.34,
    side: T.DoubleSide,
  });
  if (amber) glass.defines.K3_AMBER = 1;
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    vec3 reflection = reflect(-normalize(vViewPosition), normal);
    #ifdef K3_AMBER
    float horizon = reflection.y + .14 * reflection.x;
    float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
    vec3 tint = mix(vec3(.075,.023,.003),vec3(.26,.11,.016),smoothstep(-.85,.35,horizon));
    float band = reflection.x - .22 * reflection.y + .28;
    tint += vec3(.16,.085,.016) * exp(-12. * band * band);
    outgoingLight += tint * (1. - .7 * smoothstep(.06,.68,edge));
    #else
    float skyBand = smoothstep(-.18,.32,reflection.y + .22 * reflection.x);
    outgoingLight += vec3(.026,.066,.094)*skyBand + vec3(.038,.06,.076)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    #endif
    #include <opaque_fragment>`,
    );
  };
  return glass;
}
