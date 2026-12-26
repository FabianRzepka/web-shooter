import * as T from "three";
import { bunkerLight } from "./bunkerLight.js";
import { hospitalLight } from "./hospitalLight.js";
import { castLight, castShadows, castUniforms } from "./castShadows.js";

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
  #endif
  // People further away, drawn into a map of their own. On the ground their
  // shadow also takes some skylight, or it is too pale to notice. Only where
  // the sun gets in: nobody may show through a wall.
  #if UNROLLED_LOOP_INDEX == 0
    {
      float open = castShade(outpostAt);
      directLight.color *= open;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        if (open < 1. && receiveShadow) {
          DirectionalLightShadow wide = directionalLightShadows[0];
          float lit = getShadow(directionalShadowMap[0], wide.shadowMapSize, wide.shadowIntensity, wide.shadowBias, wide.shadowRadius, vDirectionalShadowCoord[0]);
          float upward = (vec4(geometryNormal, 0.) * viewMatrix).y;
          outpostShade = 1. - .55 * (1. - open) * lit * smoothstep(.5, .85, upward);
        }
      #endif
    }
  #endif
  directLight.color *= outpostDay;`,
)
  .replace(
    "IncidentLight directLight;",
    `IncidentLight directLight;
  vec3 outpostAt = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
  float outpostDay = bunkerDay(outpostAt), outpostShade = 1.;`,
  )
  .replace(
    "#if defined( RE_IndirectSpecular )",
    `#if defined( RE_IndirectDiffuse )
    if (outpostDay < 1.) {
      vec3 outward = (vec4(geometryNormal, 0.) * viewMatrix).xyz;
      irradiance = mix(bunkerLamps(outpostAt, outward), irradiance, outpostDay);
    }
    #ifdef USE_FOG
      if (haze.amount > 0.) irradiance = hospitalLamps(outpostAt, geometryNormal, irradiance);
    #endif
    irradiance *= outpostShade;
  #endif
  #if defined( RE_IndirectSpecular )`,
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
    // A copied material can run this twice.
    if (!shader.fragmentShader.includes("#include <lights_fragment_begin>")) return;
    Object.assign(shader.uniforms, castUniforms);
    shader.fragmentShader =
      "#define OUTPOST_DAY\n" +
      bunkerLight +
      hospitalLight +
      castLight +
      shader.fragmentShader.replace("#include <lights_fragment_begin>", lighting);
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

export function daylight(scene, sun, renderer) {
  const cast = castShadows(renderer);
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
  close.shadow.bias = -0.000055;
  close.shadow.radius = 1.38;
  scene.add(close, close.target);
  sun.shadow.autoUpdate = false;
  const axis = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3();
  let previous = -Infinity,
    pending = true;
  const hidden = [];
  // Follow the sun after its mood changed.
  function aim({ shadow }) {
    axis.copy(sun.position).normalize();
    across.crossVectors(close.up, axis).normalize();
    up.crossVectors(axis, across);
    close.color.copy(sun.color);
    close.intensity = sun.intensity;
    close.shadow.normalBias = shadow.closeNormalBias;
    previous = -Infinity;
    pending = true;
  }
  return {
    aim,
    // The people of a raid throw shadows far beyond the close cascade.
    cast(movers, pos, all, view) {
      if (movers) cast.draw(movers, pos, axis, all, view);
      else cast.off();
    },
    quality(q) {
      cast.quality(q);
      close.visible = q >= 1;
      resolution(close, q > 1 ? 2048 : 1024);
      resolution(sun, q > 1 ? 4096 : q >= 1 ? 2048 : 1024);
      previous = -Infinity;
      pending = true;
    },
    // Redraw the static sun map, e.g. after scenery was shown or hidden.
    refresh() {
      pending = true;
      previous = -Infinity;
    },
    // movers: characters and other moving roots. With them the wide sun map
    // holds only the static world and is drawn once instead of every 85 ms,
    // which doubled the geometry of every fifth frame. Moving shadows then
    // come from the close cascade around the player and the blob shadows.
    // Without movers the sun map follows everything, as in the small arena.
    update(pos, ms, movers = null) {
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
      if (movers) {
        if (!pending) return;
        pending = false;
        sun.shadow.needsUpdate = true;
        // The close map keeps last frame's casters while the movers are out.
        close.shadow.autoUpdate = false;
        for (const root of movers)
          root.traverse((node) => {
            if (node.castShadow) {
              node.castShadow = false;
              hidden.push(node);
            }
          });
      } else if (ms - previous >= (close.visible ? 85 : 55)) {
        sun.shadow.needsUpdate = true;
        previous = ms;
      }
    },
    // Call after the frame that drew the shadow maps.
    restore() {
      for (const node of hidden) node.castShadow = true;
      hidden.length = 0;
      close.shadow.autoUpdate = true;
    },
  };
}
