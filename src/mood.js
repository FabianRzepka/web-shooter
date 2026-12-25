import * as T from "three";

// The light of the outdoor raid. "day" is the neutral light that the range and
// the TDM hall keep. "dusk" has a low warm sun, cool shade and coloured haze.
export const moods = {
  day: {
    amount: 0,
    sun: { at: [-61, 69, -50], reach: 1.42, color: 0xffe3be, power: 3.64 },
    shadow: { left: -180, right: 180, top: 128, bottom: -128, near: 0.1, far: 292, bias: -0.00014, normalBias: 0.018, closeNormalBias: 0.007 },
    hemi: [0xc0dfff, 0xffd7b6, 1.53],
    fill: [0xe3f5ff, 0.86],
    fog: [0xb8bcb4, 0.0088],
    glow: 0xb8bcb4,
    sky: {
      sunDir: [-0.395, 0.315, -0.92],
      low: [0.86, 0.74, 0.57],
      mid: [0.17, 0.295, 0.375],
      top: [0.079, 0.143, 0.19],
      lit: [1, 0.945, 0.84],
      shade: [0.36, 0.45, 0.59],
      edge: [0.75, 0.55, 0.31],
      flare: [1, 0.61, 0.28],
    },
  },
  dusk: {
    amount: 1,
    // About 20 degrees above the horizon, so a wall throws a shadow almost
    // three times its height.
    sun: { at: [-0.752, 0.345, -0.562], reach: 200, color: 0xffbd80, power: 6.3 },
    // The low sun sees the map at a flat angle. A tight frame keeps the
    // texels small, and the larger offsets stop it from shading itself.
    shadow: { left: -178, right: 178, top: 78, bottom: -66, near: 0.1, far: 420, bias: -0.0001, normalBias: 0.06, closeNormalBias: 0.014 },
    hemi: [0x9dbdf0, 0xb08d78, 1.38],
    fill: [0xa9c4ff, 0.62],
    fog: [0xa7a3a6, 0.0092],
    glow: 0xf0b57c,
    sky: {
      sunDir: [-0.752, 0.29, -0.562],
      low: [0.7, 0.44, 0.27],
      mid: [0.2, 0.25, 0.36],
      top: [0.062, 0.1, 0.175],
      lit: [0.95, 0.68, 0.49],
      shade: [0.21, 0.23, 0.33],
      edge: [0.68, 0.38, 0.19],
      flare: [0.4, 0.18, 0.06],
    },
  },
};

// One object shared by every fogged material. `amount` also switches the lamps.
export const haze = { sun: new T.Vector3(0, 1, 0), glow: new T.Color(), amount: 0 };
const glow = new T.Color();

for (const { uniforms } of Object.values(T.ShaderLib))
  if (uniforms.fogColor) uniforms.haze = { value: haze };
const chunk = T.ShaderChunk;
chunk.fog_pars_vertex = chunk.fog_pars_vertex.replace(
  "varying float vFogDepth;",
  "varying float vFogDepth;\n\tvarying vec3 vFogWay;",
);
chunk.fog_vertex = chunk.fog_vertex.replace(
  "vFogDepth = - mvPosition.z;",
  "vFogDepth = - mvPosition.z;\n\tvFogWay = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;",
);
chunk.fog_pars_fragment = chunk.fog_pars_fragment.replace(
  "varying float vFogDepth;",
  `varying float vFogDepth;
	varying vec3 vFogWay;
	struct Haze { vec3 sun; vec3 glow; float amount; };
	uniform Haze haze;`,
);
// Warm towards the sun, cool on the other side, thinner above the roofs.
chunk.fog_fragment = chunk.fog_fragment.replace(
  "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );",
  `vec3 hazeTone = fogColor;
	if ( haze.amount > 0. ) {
		float toward = max( 0., dot( normalize( vFogWay ), haze.sun ) );
		hazeTone = mix( fogColor, haze.glow, .45 * haze.amount * toward * toward );
		fogFactor *= mix( 1., .74, haze.amount * smoothstep( 4., 26., cameraPosition.y + vFogWay.y ) );
	}
	gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeTone, fogFactor );`,
);

// Fog is mixed in after the colour conversion, so its colour depends on
// whether the frame goes to the screen or to the target of the screen effects.
export function hazeFor(direct) {
  glow.getRGB(haze.glow, direct ? T.SRGBColorSpace : T.LinearSRGBColorSpace);
}

export const skyUniforms = Object.fromEntries(
  Object.keys(moods.day.sky).map((name) => [name, { value: new T.Vector3() }]),
);
skyUniforms.hazeLow = { value: new T.Color() };
skyUniforms.hazeGlow = { value: new T.Color() };
skyUniforms.amount = { value: 0 };

export function setMood(name, scene, { sun, hemi, fill }) {
  const mood = moods[name];
  haze.amount = skyUniforms.amount.value = mood.amount;
  haze.sun.set(...mood.sky.sunDir).normalize();
  glow.setHex(mood.glow);
  hazeFor(false);
  sun.position.set(...mood.sun.at).multiplyScalar(mood.sun.reach);
  sun.color.setHex(mood.sun.color);
  sun.intensity = mood.sun.power;
  const { left, right, top, bottom, near, far, bias, normalBias } = mood.shadow;
  Object.assign(sun.shadow.camera, { left, right, top, bottom, near, far });
  sun.shadow.camera.updateProjectionMatrix();
  Object.assign(sun.shadow, { bias, normalBias });
  hemi.color.setHex(mood.hemi[0]);
  hemi.groundColor.setHex(mood.hemi[1]);
  hemi.intensity = mood.hemi[2];
  fill.color.setHex(mood.fill[0]);
  fill.intensity = mood.fill[1];
  scene.fog.color.setHex(mood.fog[0]);
  scene.fog.density = mood.fog[1];
  for (const [key, value] of Object.entries(mood.sky)) skyUniforms[key].value.set(...value);
  skyUniforms.sunDir.value.normalize();
  skyUniforms.hazeLow.value.setHex(mood.fog[0]);
  skyUniforms.hazeGlow.value.setHex(mood.glow);
  return mood;
}
