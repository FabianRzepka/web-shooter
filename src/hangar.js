// Night depot behind the menu character. The set is lit, reflected and graded
// once per window size. After that every menu frame only draws a texture.
import * as T from "three";
import { bake, box, cyl, group } from "./art.js";
import { placeProp } from "./assets/props.js";
import { placeFreight } from "./placeFreight.js";
import { cargo } from "./freight.js";
import { finish } from "./surfaces.js";

const cool = new T.Color(0.6, 0.95, 0.9);
const red = new T.Color(1, 0.1, 0.05);
// Rows of ceiling lights: [x, z, brightness]. The marked one has a bad tube.
const lamps = [
  [-2.15, -4.6, 1],
  [2.15, -4.6, 1],
  [-2.15, -8.6, 0.85],
  [2.15, -8.6, 0.8, true],
  [-2.15, -12.6, 0.6],
  [2.15, -12.6, 0.55],
  [-7.2, -8.6, 0.3],
];
const roof = 4.3;

function stencil(text, width, height, color) {
  const can = document.createElement("canvas");
  can.width = 512;
  can.height = (512 * height) / width;
  const c = can.getContext("2d");
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `700 ${can.height * 0.94}px barlow-condensed, sans-serif`;
  c.fillText(text, 256, can.height * 0.55, 500);
  // Break up the paint with a repeatable set of scratches.
  c.globalCompositeOperation = "destination-out";
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    c.globalAlpha = random() * 0.8;
    c.fillRect(random() * 512, random() * can.height, 1 + random() * 26, 1 + random() * 2);
  }
  const map = new T.CanvasTexture(can);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }),
  );
}

function noticeBoard() {
  const can = document.createElement("canvas");
  can.width = 512;
  can.height = 300;
  const c = can.getContext("2d");
  c.fillStyle = "#3d3a31";
  c.fillRect(0, 0, 512, 300);
  let seed = 41;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) {
    c.save();
    c.translate(70 + (i % 5) * 94, 82 + Math.floor(i / 5) * 132);
    c.rotate((random() - 0.5) * 0.14);
    c.fillStyle = i % 4 === 1 ? "#5d7d8d" : "#a9a796";
    c.fillRect(-36, -50, 72, 100);
    c.strokeStyle = "#2b3337";
    for (let j = 0; j < 9; j++) {
      c.beginPath();
      if (i % 4 === 1) c.ellipse(0, 0, 5 + j * 4, 4 + j * 5, 0.5, 0, 7);
      else {
        c.moveTo(-28, -38 + j * 9);
        c.lineTo(8 + random() * 20, -38 + j * 9);
      }
      c.stroke();
    }
    c.restore();
  }
  const map = new T.CanvasTexture(can);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshLambertMaterial({ map });
}

function buildSet() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x010203);
  // Everything except the floor sits in one group, which is flipped upside
  // down to draw the reflection.
  const root = group(scene);
  const solid = group(root);
  const slab = (color, code, ...at) => {
    const m = box(solid, color, ...at);
    m.userData.finish = code;
    return m;
  };

  slab(0x39444a, finish.concrete, -2, 3, -17.2, 24, 7, 0.4);
  slab(0x39444a, finish.concrete, 7.2, 3, -7, 0.4, 7, 24);
  slab(0x323b40, finish.concrete, -12, 3, -7, 0.4, 7, 24);
  slab(0x20282d, finish.siding, -2, roof + 0.62, -7, 24, 0.1, 24);
  // Roller door in the back wall.
  slab(0x4b5960, finish.siding, 0.1, 1.75, -16.94, 5.4, 3.5, 0.1);
  for (const x of [-2.7, 2.9]) slab(0x1c2226, 0, x, 1.85, -16.86, 0.22, 3.7, 0.22);
  slab(0x1c2226, 0, 0.1, 3.68, -16.8, 5.9, 0.42, 0.34);
  for (const [x, w] of [[-6.6, 0.42], [5.4, 0.42]])
    slab(0x2a3338, finish.concrete, x, 2.4, -16.7, w, 5, 0.7);
  // Roof beams with flanges, and long runs of pipe and cable tray.
  for (const z of [-2.6, -6.6, -10.6, -14.6]) {
    slab(0x222b30, 0, -2, roof + 0.32, z, 24, 0.42, 0.08);
    for (const y of [0.1, 0.53]) slab(0x2b353b, 0, -2, roof + y, z, 24, 0.04, 0.3);
  }
  for (const x of [-4.4, 0, 4.4]) slab(0x20292e, 0, x, roof + 0.2, -8, 0.16, 0.12, 18);
  for (const [x, r] of [[-0.62, 0.09], [-0.36, 0.055], [3.7, 0.11]]) {
    const pipe = cyl(solid, 0x465158, x, roof - 0.02, -8, r, r, 18, 12);
    pipe.rotation.x = Math.PI / 2;
  }

  // Containers frame the character and leave a lane to the back door.
  const freight = (x, z, color, turn, open = false, y = 0) =>
    placeFreight(solid, { ...cargo(x, z, color, true, open, y), angle: turn });
  freight(-4.6, -9.5, 0x8a4426, 0.04);
  freight(-8.6, -4.6, 0x2f5361, 0.02);
  freight(3.78, -6.9, 0x2b5a6c, -0.025);
  freight(4.7, -15.4, 0x7b3a28, 0.1);

  const put = (id, x, z, turn = 0, y = 0, tint, variant) => {
    const node = group(solid, x, y, z);
    node.rotation.y = turn;
    placeProp(node, id, variant, tint);
    return node;
  };
  put("humvee", -2.05, -13.2, 0.3, 0, 0x4a5240);
  put("woodCrate", 1.45, -7.4, 0.2);
  put("crate", 1.42, -7.35, 0.36, 1.3);
  put("woodCrate", 1.6, -9.3, -0.12);
  put("medical", 0.95, -12.6, -0.4);
  put("crate", -2.0, -6.3, 1.2);
  for (let i = 0; i < 4; i++) put("locker", 3.55 + i * 0.94, -16.45);
  bake(solid, 200);

  const label = stencil("07", 1.9, 1.3, "#aab8bd");
  label.position.set(0.1, 1.95, -16.86);
  root.add(label);
  const frame = box(root, 0x15191b, -4.75, 1.85, -16.86, 2.5, 1.5, 0.06);
  const board = new T.Mesh(new T.PlaneGeometry(2.36, 1.38), noticeBoard());
  board.position.set(-4.75, 1.85, -16.82);
  frame.castShadow = false;
  root.add(board);

  // Two tubes behind a dark grid per fixture.
  const glow = (color, power) =>
    new T.MeshBasicMaterial({ color: color.clone().multiplyScalar(power) });
  const lights = [];
  const broken = [];
  lamps.forEach(([x, z, power, bad], i) => {
    const panel = glow(cool, 0.62 * power);
    for (const dx of [-0.5, 0.5])
      for (const dz of [-0.3, 0.3]) {
        const m = box(root, panel, x + dx, roof - 0.12, z + dz, 0.9, 0.03, 0.5);
        m.castShadow = false;
      }
    const housing = box(root, 0x141a1d, x, roof - 0.05, z, 2.14, 0.1, 1.3);
    housing.castShadow = false;
    for (const dx of [-0.95, 0.95])
      box(root, 0x0d1113, x + dx, roof + 0.2, z, 0.03, 0.5, 0.03).castShadow = false;
    const light = new T.SpotLight(cool, 11 * power, 17, 1.12, 0.9, 1.7);
    light.position.set(x, roof - 0.2, z);
    light.target.position.set(x, 0, z);
    light.castShadow = i < 4;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.normalBias = 0.03;
    light.shadow.camera.near = 0.3;
    root.add(light, light.target);
    lights.push(light);
    if (bad) broken.push([light, light.intensity], [panel.color, 1]);
  });
  // Pool of light on the character's spot.
  const key = new T.SpotLight(0xb4f2de, 62, 10, 0.42, 1, 1.6);
  key.position.set(-0.1, roof, -0.3);
  key.target.position.set(0, 0, -0.1);
  // Emergency lights: one strip on the right wall, one by the door.
  const alert = new T.PointLight(red, 17, 10, 1.6);
  alert.position.set(2.1, 2.9, -15.2);
  const alertBack = new T.PointLight(red, 5, 6, 1.7);
  alertBack.position.set(-7.6, 2.4, -15.6);
  root.add(key, key.target, alert, alertBack);
  for (const [x, y, z] of [[3.5, 3.1, -16.62], [-7.6, 2.9, -16.8]])
    box(root, glow(red, 9), x, y, z, 0.46, 0.12, 0.12).castShadow = false;
  // Vehicle parking lights give the far end a focal point.
  const nose = new T.PointLight(0xffb46a, 3.2, 5, 1.8);
  nose.position.set(-1.3, 1.0, -10.2);
  root.add(nose);
  root.add(new T.HemisphereLight(0x74a89f, 0x0c1312, 0.17));

  return { scene, root, broken };
}

// Wet concrete. Puddles mirror the set, dry patches only smear it.
const reflection = { value: null };
function wetFloor() {
  const material = new T.MeshLambertMaterial({ color: 0x272d2f });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.mirror = reflection;
    shader.vertexShader =
      "varying vec3 site; varying vec4 seen;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        site=(modelMatrix*vec4(position,1.)).xyz; seen=gl_Position;`,
      );
    shader.fragmentShader =
      `varying vec3 site; varying vec4 seen; uniform sampler2D mirror;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float fbm(vec2 p){return .5*noise(p)+.27*noise(p*2.1+4.)+.15*noise(p*4.3+9.)+.08*noise(p*9.1);}
      ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec2 q=site.xz;
          float stain=fbm(q*.9), grit=fbm(q*7.);
          float puddle=smoothstep(.47,.6,fbm(q*.42+vec2(3.1,7.7)));
          vec2 joint=abs(fract(q/3.+.5)-.5)*3.;
          float seam=1.-smoothstep(.012,.03,min(joint.x,joint.y));
          diffuseColor.rgb*=(.55+.7*stain)*(.8+.4*grit)*(1.-.6*seam);
          diffuseColor.rgb*=1.-.55*puddle;
          // Worn safety stripe along the lane.
          float line=smoothstep(.075,.06,abs(abs(q.x)-1.42))*step(q.y,-1.6);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.24,.05),line*smoothstep(.34,.56,grit)*.8);`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
          vec2 at=seen.xy/seen.w*.5+.5;
          float rough=mix(1.,.12,puddle);
          vec3 image=vec3(0.);
          for(int i=0;i<16;i++){
            float a=float(i)*2.4, r=sqrt((float(i)+.5)/16.);
            vec2 o=vec2(cos(a)*.35,sin(a))*r*.055*rough+(grit-.5)*vec2(.003,.012);
            image+=textureLod(mirror,at+o,3.4*rough).rgb;
          }
          float grazing=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);
          outgoingLight+=image/16.*mix(.1,.62,puddle)*(.2+.8*grazing);
          #include <opaque_fragment>`,
        );
  };
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -7;
  floor.receiveShadow = true;
  return floor;
}

const plate = `varying vec2 at; void main(){at=uv; gl_Position=vec4(position.xy,0.,1.);}`;
const lens = `
  uniform sampler2D frame, depthMap; uniform vec2 clip; uniform float aspect;
  varying vec2 at;
  float far(vec2 p){return clip.x*clip.y/mix(clip.y,clip.x,texture2D(depthMap,p).r);}
  vec3 lit(vec2 p,float lod){return min(textureLod(frame,p,lod).rgb,vec3(12.));}
  float haze(){return 1.-exp(-.052*max(0.,far(at)-3.4));}
`;
// Lamp glow is soft, so a quarter of the resolution is plenty.
const glowing = `${lens}
  void main(){
    vec3 bloom=vec3(0.), wide=vec3(0.);
    for(int i=0;i<40;i++){
      float a=float(i)*2.39996, r=sqrt((float(i)+.5)/40.);
      vec2 d=vec2(cos(a)/aspect,sin(a))*r;
      bloom+=max(vec3(0.),lit(at+d*.06,3.)-.55)*(1.-r*.8);
      wide+=max(vec3(0.),lit(at+d*vec2(.36,.3),5.)-.25)*(1.-r*.9);
    }
    gl_FragColor=vec4(bloom/40.*.5+wide/40.*(.35+.9*haze()),1.);
  }`;
// Lens blur, depth haze and the final grade.
const developed = `${lens}
  uniform sampler2D glow;
  void main(){
    float z=far(at);
    float blur=.0032*smoothstep(4.,16.,z);
    vec3 color=lit(at,0.);
    if(blur>.0002){
      vec3 sum=vec3(0.); float total=0.;
      for(int i=0;i<20;i++){
        float a=float(i)*2.39996, r=sqrt((float(i)+.5)/20.);
        vec2 p=at+vec2(cos(a)/aspect,sin(a))*r*blur;
        float w=smoothstep(-1.4,-.2,far(p)-z)+.02;
        sum+=lit(p,1.)*w; total+=w;
      }
      color=sum/total;
    }
    color=mix(color,color*vec3(.72,.9,.88)+vec3(.004,.011,.010),haze());
    color+=texture2D(glow,at).rgb;
    // Filmic curve, then cool shadows against neutral highlights.
    color=clamp(color*(2.51*color+.03)/(color*(2.43*color+.59)+.14),0.,1.);
    float luma=dot(color,vec3(.2126,.7152,.0722));
    color=mix(color*vec3(.84,1.05,1.02),color,smoothstep(.02,.4,luma));
    gl_FragColor=vec4(pow(color,vec3(1./2.2)),1.);
  }`;
const shown = `
  uniform sampler2D steady, dark; uniform float tube, time, dim, aspect; uniform vec2 spot;
  varying vec2 at;
  float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 color=mix(texture2D(dark,at).rgb,texture2D(steady,at).rgb,tube);
    // Slow smoke picks up the light that is already there.
    vec2 q=at*vec2(3.4,2.2)+vec2(time*.021,-time*.008);
    float smoke=.6*noise(q+noise(q*1.7))+.4*noise(q*2.3-time*.013);
    color*=.9+.24*smoke;
    color+=vec3(.007,.015,.014)*smoke;
    // Beam from the lamp above the character, thicker where smoke drifts by.
    vec2 b=vec2((at.x-spot.x)*aspect,1.16-at.y);
    float spread=.11+.34*b.y, edge=abs(b.x)/spread;
    float beam=exp(-edge*edge*2.2)*exp(-1.25*b.y)*(.55+.75*smoke);
    color+=vec3(.34,.62,.54)*beam*(1.-color);
    vec2 v=(at-spot)*vec2(.92,.8);
    color*=mix(1.,.42,smoothstep(.16,.8,dot(v,v)*2.1));
    color*=dim;
    color+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.018;
    gl_FragColor=vec4(max(color,0.),1.);
  }`;

export function hangar(renderer) {
  const { scene, root, broken } = buildSet();
  const floor = wetFloor();
  scene.add(floor);
  const options = { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter };
  const flat = { depthBuffer: false, generateMipmaps: false };
  const steady = new T.WebGLRenderTarget(1, 1, flat),
    dark = new T.WebGLRenderTarget(1, 1, flat);
  const shader = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      uniforms,
      fragmentShader,
      vertexShader: plate,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  const develop = shader(developed, {
    glow: { value: null },
    frame: { value: null },
    depthMap: { value: null },
    clip: { value: new T.Vector2() },
    aspect: { value: 1 },
  });
  const shine = shader(glowing, develop.uniforms);
  const show = shader(shown, {
    steady: { value: steady.texture },
    dark: { value: dark.texture },
    tube: { value: 1 },
    time: { value: 0 },
    dim: { value: 1 },
    aspect: { value: 1 },
    spot: { value: new T.Vector2(0.71, 0.55) },
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), show);
  quad.frustumCulled = false;
  const ortho = new T.OrthographicCamera();
  const size = new T.Vector2();

  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, ortho);
    renderer.setRenderTarget(null);
  }
  // Draw the whole set for this camera. The camera stands on the lobby's
  // coordinates, where the floor lies at the given height.
  function expose(view, floorY) {
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(1, 1440 / size.y);
    const w = Math.max(1, Math.round(size.x * scale)),
      h = Math.max(1, Math.round(size.y * scale));
    const camera = view.clone();
    camera.position.y -= floorY;
    camera.updateMatrixWorld(true);
    const raw = new T.WebGLRenderTarget(w, h, {
      ...options,
      samples: Math.min(4, renderer.capabilities.maxSamples),
      depthTexture: new T.DepthTexture(w, h),
    });
    const glow = new T.WebGLRenderTarget(w >> 2 || 1, h >> 2 || 1, {
      type: T.HalfFloatType,
      depthBuffer: false,
    });
    develop.uniforms.frame.value = raw.texture;
    develop.uniforms.depthMap.value = raw.depthTexture;
    develop.uniforms.clip.value.set(camera.near, camera.far);
    develop.uniforms.aspect.value = w / h;
    const shadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = true;
    const lit = broken.map(([o]) => (o.isColor ? o.clone() : o.intensity));
    const dimTo = (level) =>
      broken.forEach(([o], i) => {
        if (o.isColor) o.copy(lit[i]).multiplyScalar(level);
        else o.intensity = lit[i] * level;
      });
    // The tube only changes brightness, so each orientation of the set needs
    // one round of shadow maps for both exposures.
    const shots = [[steady, 1], [dark, 0.05]].map(([target, level]) => ({
      target,
      level,
      mirror: new T.WebGLRenderTarget(w >> 1 || 1, h >> 1 || 1, options),
    }));
    floor.visible = false;
    root.scale.y = -1;
    renderer.shadowMap.needsUpdate = true;
    for (const { level, mirror } of shots) {
      dimTo(level);
      renderer.setRenderTarget(mirror);
      renderer.render(scene, camera);
    }
    floor.visible = true;
    root.scale.y = 1;
    renderer.shadowMap.needsUpdate = true;
    for (const { target, level, mirror } of shots) {
      dimTo(level);
      reflection.value = mirror.texture;
      renderer.setRenderTarget(raw);
      renderer.render(scene, camera);
      target.setSize(w, h);
      develop.uniforms.glow.value = null;
      pass(shine, glow);
      develop.uniforms.glow.value = glow.texture;
      pass(develop, target);
      mirror.dispose();
    }
    broken.forEach(([o], i) => {
      if (o.isColor) o.copy(lit[i]);
      else o.intensity = lit[i];
    });
    renderer.shadowMap.enabled = shadows;
    reflection.value = null;
    glow.dispose();
    raw.depthTexture.dispose();
    raw.dispose();
  }
  // Failing tube: mostly steady, with short irregular dropouts.
  function flicker(t) {
    const cycle = t % 9.7;
    if (cycle > 1.5) return 1;
    return Math.sin(cycle * 41) + Math.sin(cycle * 23.7) > 0.1 ? 0.92 : 0.12;
  }
  return {
    scene,
    expose,
    draw(seconds, { dim = 1, x = 0.71, still = false }) {
      show.uniforms.time.value = still ? 0 : seconds % 3600;
      show.uniforms.tube.value = still ? 1 : flicker(seconds);
      show.uniforms.dim.value = dim;
      show.uniforms.spot.value.x = x;
      show.uniforms.aspect.value = steady.width / steady.height;
      pass(show, null);
    },
  };
}
