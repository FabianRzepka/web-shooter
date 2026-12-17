import * as T from "three";

// Two parallel shadow cameras. The second covers the character and nearby
// scenery. Blend in light space so walking across its border leaves no seam.
const lighting = T.ShaderChunk.lights_fragment_begin.replace(
  "getDirectionalLightInfo( directionalLight, directLight );",
  `getDirectionalLightInfo( directionalLight, directLight );
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX < 2
    {
      vec2 uv = abs(vDirectionalShadowCoord[1].xy - .5);
      float nearWeight = 1. - smoothstep(.34, .49, max(uv.x, uv.y));
      directLight.color *= UNROLLED_LOOP_INDEX == 1 ? nearWeight : 1. - nearWeight;
    }
  #endif`,
);
const prepared = new WeakSet();
function prepare(material) {
  if (
    prepared.has(material) ||
    !(material.isMeshLambertMaterial || material.isMeshStandardMaterial)
  )
    return;
  prepared.add(material);
  const original = material.onBeforeCompile;
  const key = material.customProgramCacheKey() + "-outpost-sun";
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_begin>",
      lighting,
    );
  };
}
function resolution(light, size) {
  const shadow = light.shadow;
  if (shadow.mapSize.x === size) return;
  shadow.mapSize.set(size, size);
  shadow.map?.dispose();
  shadow.map = null;
  shadow.needsUpdate = true;
}

export function daylight(scene, sun) {
  scene.traverse((node) => {
    if (node.isMesh) prepare(node.material);
  });
  const close = new T.DirectionalLight(sun.color, sun.intensity);
  close.castShadow = true;
  const radius = 9;
  Object.assign(close.shadow.camera, {
    left: -radius,
    right: radius,
    top: radius,
    bottom: -radius,
    near: 0.1,
    far: 90,
  });
  close.shadow.camera.updateProjectionMatrix();
  close.shadow.normalBias = 0.007;
  close.shadow.bias = -0.000055;
  close.shadow.radius = 1.38;
  scene.add(close, close.target);
  sun.shadow.autoUpdate = false;
  const axis = sun.position.clone().normalize();
  const across = new T.Vector3().crossVectors(close.up, axis).normalize();
  const up = new T.Vector3().crossVectors(axis, across);
  let previous = -Infinity;
  return {
    quality(q) {
      close.visible = q >= 1;
      resolution(close, q > 1 ? 2048 : 1024);
      resolution(sun, q > 1 ? 4096 : q >= 1 ? 2048 : 1024);
      previous = -Infinity;
    },
    update(pos, ms) {
      // Snap in the shadow plane to keep edges still while the player moves.
      if (close.visible) {
        const unit = (2 * radius) / close.shadow.mapSize.x;
        const snap = (dir) => Math.round(pos.dot(dir) / unit) * unit;
        close.target.position
          .copy(pos)
          .addScaledVector(across, snap(across) - pos.dot(across))
          .addScaledVector(up, snap(up) - pos.dot(up));
        close.position.copy(close.target.position).addScaledVector(axis, 45);
      }
      if (ms - previous >= (close.visible ? 85 : 55)) {
        sun.shadow.needsUpdate = true;
        previous = ms;
      }
    },
  };
}
