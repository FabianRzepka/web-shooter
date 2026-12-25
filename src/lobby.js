import * as T from "three";
import {
  advanceGait,
  landingPose,
  newGait,
  updateCarry,
  updateAim,
  carryWeight,
  raiseTime,
} from "./movement.js";
import { hero } from "./hero.js";
import { hangar } from "./hangar.js";
import { rifle } from "./models.js";
import { FISTS, arms, items, fresh, compatible, mountsFor } from "./rules.js";
import { $ } from "./hud.js";

const motionNames = [
  "Idle",
  "Walk",
  "Sprint",
  "Crouch",
  "Sneak",
  "Jump",
  "Aim",
  "Fire",
  "Reload",
  "Strafe",
  "Backpedal",
  "Sprint & stop",
  "Turn in place",
  "Change direction",
  "Running hop",
  "Sprint to aim & fire",
  "Hip to sights",
];
const labels = {
  optic: "Sight",
  muzzle: "Muzzle",
  grip: "Grip",
  stock: "Stock",
  bolt: "Bolt",
  module: "Handguard",
};
// Dust drifting through the light around the character.
function motes() {
  const count = 90,
    seeds = new Float32Array(count * 4).map(() => Math.random());
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("seed", new T.BufferAttribute(seeds, 4));
  const points = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, scale: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 seed; uniform float time,scale; varying float glow;
        void main(){
          vec3 p=seed.xyz;
          p.x=fract(p.x+time*(.004+.006*seed.w));
          p.y=fract(p.y-time*(.003+.005*seed.x));
          glow=smoothstep(0.,.15,p.y)*smoothstep(1.,.85,p.y)*(.35+.65*sin(time*.6+seed.w*40.));
          p=vec3(p.x*4.4-2.6,p.y*2.5-.9,p.z*3.6-2.6);
          p.x+=.07*sin(time*.35+seed.z*30.);
          vec4 v=viewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=scale*(.006+.012*seed.w*seed.w)/-v.z;
        }`,
      fragmentShader: `varying float glow; void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.62,.82,.95,max(0.,glow)*.3*smoothstep(.5,.05,d));
      }`,
    }),
  );
  points.frustumCulled = false;
  return points;
}
export function lobby(renderer, previewSound, previewEffect) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 14),
    stage = new T.PerspectiveCamera(40, 1, 0.1, 40);
  const depot = hangar(renderer);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // Camera distance from the character. Sets how much of the depot is seen.
  const reach = 3.1,
    ground = -0.915;
  const rig = new T.Group();
  const sightTarget = new T.Vector3();
  scene.add(rig);
  const operator = hero(rig);
  const profiles = arms.map((_, i) => rifle(rig, i));
  const kit = fresh();
  let equipped = fresh();
  // Receives the places of the mounts after every picture of a gun.
  let mounted = null;
  // The Operator tab moves the camera to the head or the backpack.
  let portrait = false;
  const headHeight = 0.62,
    packHeight = 0.38;
  const main = new T.DirectionalLight(0xffffff, 1);
  main.castShadow = true;
  Object.assign(main.shadow.camera, {
    left: -1.75,
    right: 1.75,
    bottom: -1.75,
    top: 1.75,
    near: 0.1,
    far: 12,
  });
  main.shadow.mapSize.set(2048, 2048);
  // The weapon's shadow would otherwise read as a stain on the trousers.
  main.shadow.intensity = 0.62;
  main.shadow.normalBias = 0.006;
  main.shadow.bias = -0.00015;
  const rim = new T.DirectionalLight(0xffffff, 1);
  const warm = new T.DirectionalLight(0xffffff, 1);
  const fill = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(main, rim, warm, fill);
  // Same four lights for both looks, so materials never recompile.
  // Each row is color, intensity and direction.
  const bench = [
    [0xffeddb, 3.35, [-0.95, 2.45, 4]],
    [0x86d8ff, 2.1, [1, 2, -2]],
    [0xffc079, 1.35, [-2, 1, -2]],
  ];
  const night = [
    [0xe2fff4, 3.5, [-1.5, 4.2, 2.7]],
    [0x9df5dc, 5.4, [-0.9, 3.8, -2.4]],
    [0xff6a48, 1.9, [2.8, 1.1, -2.1]],
  ];
  function relight(studio) {
    (studio ? bench : night).forEach(([color, power, at], i) => {
      const light = [main, rim, warm][i];
      light.color.setHex(color);
      light.intensity = power;
      light.position.set(...at);
    });
    fill.color.setHex(studio ? 0xf1f7ff : 0x9fc9bf);
    fill.groundColor.setHex(studio ? 0xa7abcc : 0x252e2c);
    fill.intensity = studio ? 1.75 : 0.72;
  }
  // The character's shadow on the depot floor.
  const platform = new T.Mesh(
    new T.CircleGeometry(1.7, 48),
    new T.ShadowMaterial({ opacity: 0.88, depthWrite: false }),
  );
  platform.rotation.x = -Math.PI * 0.5;
  platform.receiveShadow = true;
  scene.add(platform);
  const dust = motes();
  scene.add(dust);
  const viewer = $("studio");
  let debug = false,
    profile = false,
    paused = false,
    motion = 0,
    clock = 0,
    gait = newGait(),
    angle = 0,
    tilt = 0,
    zoom = 1,
    drag,
    pan = 0,
    dirty = true,
    lastWidth,
    lastHeight,
    exposed,
    changed = 0;
  const defaults = () => {
    angle = profile ? -1.155 : Math.PI - 0.41;
    tilt = profile ? 0.2 : debug ? 0.115 : 0;
    zoom = 1;
    pan = 0;
    dirty = true;
  };
  defaults();
  function refresh() {
    operator.dress(kit);
    profiles.forEach((g, i) => {
      g.root.visible = profile && i === kit.index;
      g.root.position.z =
        [0.304, 0.116, 0.374, 0.249, 0.18][i] + (kit.mods[i].muzzle ? 0.095 : 0);
      g.update(kit.mods[i]);
    });
    operator.body.scale.x = -Math.abs(operator.body.scale.x);
    operator.root.visible =
      operator.shadow.visible =
      platform.visible =
        !profile;
    operator.root.position.y = -0.91;
    operator.shadow.position.y = -0.905;
    dirty = true;
  }
  refresh();
  // Middle of everything that can sit on a mount, in the space of the gun.
  const middles = new Map();
  function middle(gun, slot) {
    const key = kit.index + slot;
    if (!middles.has(key)) {
      const around = new T.Box3(),
        box = new T.Box3();
      for (const id in gun.parts)
        if (items[id].slot === slot && compatible(kit.index, id))
          gun.parts[id].traverse((node) => {
            if (!node.isMesh) return;
            node.geometry.boundingBox ?? node.geometry.computeBoundingBox();
            box.copy(node.geometry.boundingBox);
            for (let at = node; at !== gun.root; at = at.parent) {
              at.updateMatrix();
              box.applyMatrix4(at.matrix);
            }
            around.union(box);
          });
      middles.set(key, around.getCenter(new T.Vector3()));
    }
    return middles.get(key);
  }
  // Mounts of the shown gun in pixels of the window.
  function mountPlaces(w, h) {
    const gun = profiles[kit.index];
    return Object.fromEntries(
      mountsFor(kit.index).map((slot) => {
        const point = middle(gun, slot)
          .clone()
          .applyMatrix4(gun.root.matrixWorld)
          .project(camera);
        return [slot, [((point.x + 1) * w) / 2, ((1 - point.y) * h) / 2]];
      }),
    );
  }
  function panel() {
    const option = (id, label, options, selected) =>
      "<label>" +
      label +
      '<select id="' +
      id +
      '">' +
      options
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            (String(k) === String(selected) ? "selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      "</select></label>";
    viewer.innerHTML =
      `<button id="backMenu">‹ &nbsp; Main menu</button><h2>DEBUG <span> / </span> MODELS</h2>
 <div class="tabs"><button class="${!profile ? "selected" : ""}" data-mode="actor">Character</button><button class="${profile ? "selected" : ""}" data-mode="gun">Weapons</button></div>` +
      option(
        "weaponView",
        "Weapon",
        arms
          .map((a, i) => [i, a.name])
          .concat(profile ? [] : [[FISTS, "Unarmed"]]),
        kit.index,
      ) +
      (profile
        ? ""
        : option(
            "motion",
            "Animation",
            motionNames.map((n, i) => [i, n]),
            motion,
          ) +
          '<div class="studioActions outfit">' +
          ["helmet", "vest", "pack"]
            .map(
              (id) =>
                '<button data-wear="' +
                id +
                '" aria-pressed="' +
                !!kit.worn[id] +
                '">' +
                (id === "helmet"
                  ? "Helmet"
                  : id === "vest"
                    ? "Vest"
                    : "Backpack") +
                "</button>",
            )
            .join("") +
          "</div>") +
      Object.entries(labels)
        .filter(
          ([slot]) =>
            kit.index !== FISTS && mountsFor(kit.index).includes(slot),
        )
        .map(([slot, label]) =>
          option(
            slot,
            label,
            [
              ["", "None"],
              ...Object.entries(items)
                .filter(
                  ([id, v]) => v.slot === slot && compatible(kit.index, id),
                )
                .map(([id, v]) => [id, v.name]),
            ],
            kit.mods[kit.index][slot] || "",
          ),
        )
        .join("") +
      `<label>Zoom<input id="zoomView" aria-label="Zoom" type="range" min=".65" step=".05" max="3" value="${zoom}"></label>
 <div class="studioActions"><button id="resetView">Reset view</button>${profile ? '<button id="listen">Preview sound</button>' : '<button id="freeze">' + (paused ? "Resume" : "Pause") + "</button>"}</div>${profile ? '<div class="studioActions"><button data-effect="hurt">Damage</button><button data-effect="break">Helmet break</button><button data-effect="clear">Elimination</button></div>' : ""}<div id="diag"></div>`;
    $("zoomView").oninput = (e) => {
      zoom = Number(e.target.value);
      dirty = true;
    };
    dirty = true;
  }
  viewer.onchange = (e) => {
    const id = e.target.id,
      val = e.target.value;
    if (id === "motion") {
      motion = +val;
      operator.resetShot();
      gait = newGait();
      paused = false;
      clock = 0;
      panel();
    } else if (id === "weaponView") {
      kit.index = +val;
      panel();
    } else if (labels[id]) {
      if (val) kit.mods[kit.index][id] = val;
      else delete kit.mods[kit.index][id];
    }
    refresh();
  };
  viewer.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.id === "backMenu") {
      open(false);
      return;
    }
    if (b.dataset.effect) {
      previewEffect(b.dataset.effect);
      return;
    }
    if (b.id === "listen") {
      previewSound(kit);
      return;
    }
    if (b.id === "resetView") defaults();
    if (b.id === "freeze") paused = !paused;
    if (b.dataset.mode) {
      profile = b.dataset.mode === "gun";
      if (profile && kit.index === FISTS) kit.index = 0;
      defaults();
    }
    const id = b.dataset.wear;
    if (id) {
      if (kit.worn[id]) delete kit.worn[id];
      else kit.worn[id] = id;
    }
    refresh();
    panel();
  };
  function open(active) {
    debug = active;
    profile = false;
    paused = false;
    motion = 0;
    clock = 0;
    gait = newGait();
    viewer.hidden = !debug;
    $("topbar").hidden = $("startbar").hidden = $("unlocks").hidden = debug;
    $("turnHelp").lastElementChild.textContent = debug
      ? "Drag to rotate • Scroll to zoom • Right-drag to pan"
      : "Rotate character";
    Object.assign(
      kit,
      JSON.parse(JSON.stringify(debug ? { ...fresh(), index: 0 } : equipped)),
    );
    defaults();
    refresh();
    if (debug) panel();
  }
  const canvas = renderer.domElement;
  const active = () =>
    document.body.classList.contains("lobby") && $("veil").hidden;
  canvas.addEventListener("pointerdown", (e) => {
    if (!active()) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, e.button];
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || !active()) return;
    const dx = e.clientX - drag[0],
      dy = e.clientY - drag[1];
    if (debug && drag[2] === 2)
      pan = T.MathUtils.clamp(pan - (dy * 2) / (zoom * innerHeight), -1, 1);
    else {
      angle += dx * 0.011;
      if (debug || profile)
        tilt = T.MathUtils.clamp(tilt + dy * 0.008, -1.28, 1.28);
    }
    drag[0] = e.clientX;
    drag[1] = e.clientY;
    dirty = true;
  });
  canvas.addEventListener("lostpointercapture", () => (drag = null));
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!debug || !active()) return;
      e.preventDefault();
      zoom = T.MathUtils.clamp(zoom * Math.exp(-e.deltaY * 0.0012), 0.65, 3);
      $("zoomView").value = zoom;
      dirty = true;
    },
    { passive: false },
  );
  let lastRender = -1;
  function draw(ms) {
    const w = innerWidth,
      h = innerHeight,
      mobile = w <= 750;
    if (w !== lastWidth || h !== lastHeight) {
      lastWidth = w;
      lastHeight = h;
      changed = ms;
      dirty = true;
    }
    if (!dirty && (paused || profile || ms - lastRender < (debug ? 15 : 32)))
      return;
    const dt = Math.max(0.001, Math.min(0.06, (ms - lastRender) * 0.001));
    lastRender = ms;
    dirty = false;
    if (!paused) clock += dt;
    const hop = motion === 14;
    const jumpTime = hop
      ? (clock % 2) - 0.75
      : motion === 5
        ? clock % 1.65
        : -1;
    const flight = hop ? 4.65 / 9 : 0.77;
    const air = jumpTime >= 0 && jumpTime < flight;
    const transition = motion === 15;
    const elapsed = transition
      ? clock % 3.2
      : motion === 11
        ? clock % 2.4
        : clock;
    const sinceBrake = elapsed - 1.4;
    const engaging = transition && sinceBrake >= 0;
    const sightCycle = motion === 16 && clock % 2.6 >= 0.75 && clock % 2.6 < 2;
    const run = transition
      ? Math.exp(-11 * Math.max(0, sinceBrake))
      : motion === 2 || motion === 11 || hop
        ? 1
        : 0;
    const crouch = motion === 3 || motion === 4 ? 1 : 0;
    const sidestep = Math.tanh(7 * Math.sin(clock * 2.7));
    const sprintSpeed = 6.45 * (1 - Math.exp(-10 * elapsed));
    const forward = transition
      ? sprintSpeed * Math.exp(-18 * Math.max(0, sinceBrake))
      : motion === 13
        ? 4.13 * sidestep
        : run
          ? sprintSpeed *
            (motion === 11
              ? Math.exp(-18 * Math.max(0, (clock % 2.4) - 1.45))
              : 1)
          : motion === 1
            ? 2.77
            : motion === 4
              ? 2.4
              : motion === 10
                ? -3.4
                : 0;
    const lateral =
      motion === 13
        ? 3.6 * (1 - sidestep ** 2)
        : motion === 9
          ? 3.4 * Math.tanh(6 * Math.sin(clock * 2.5))
          : 0;
    const turn = motion === 12 ? 1.24 * Math.sin(clock * 1.6) : 0;
    operator.root.rotation.y = turn;
    if (!paused) {
      updateCarry(
        gait,
        dt,
        run > 0 && forward > 2.8 && !air,
        engaging || motion === 6 || motion === 7 || sightCycle,
      );
      updateAim(gait, dt, sightCycle);
      advanceGait(
        gait,
        lateral * dt,
        -forward * dt,
        turn,
        dt,
        run,
        crouch,
        !air,
      );
    }
    operator.root.position.y =
      -0.91 + (air ? (hop ? 9 : 3.35) * jumpTime * (flight - jumpTime) : 0);
    const gun = arms[kit.index];
    if (!paused && engaging && gun) {
      const fireTime = sinceBrake - raiseTime - 0.09;
      if (
        fireTime >= 0 &&
        fireTime < (gun.auto ? 3 : 1) * gun.delay &&
        fireTime % gun.delay < dt
      )
        operator.fireShot(gun.kick);
    }
    if (!paused && motion === 7 && gun) {
      const interval = gun.auto ? gun.delay : Math.max(0.52, gun.delay);
      const cycle = clock % (gun.auto ? 1.28 : interval);
      if (cycle % interval < dt && (!gun.auto || cycle < interval * 3))
        operator.fireShot(gun.kick);
    }
    operator.animate(clock, gait, {
      aimPoint:
        motion === 16
          ? operator.root.localToWorld(sightTarget.set(0, 1.61, -20))
          : null,
      air,
      flight: air ? jumpTime / flight : 0,
      vy: air ? 9 * flight - 18 * jumpTime : 0,
      landing: landingPose(jumpTime - flight, hop ? 0.65 : 1),
      reload:
        motion === 8 && gun
          ? Math.min(1, (clock % (gun.load + 0.65)) / (gun.load - (gun.bolt ?? 0)))
          : 0,
      ads: engaging
        ? 1 - carryWeight(gait)
        : motion === 6
          ? 1
          : motion === 16
            ? gait.ads
            : 0,
      run,
      dt: paused ? 0 : dt,
      crouch,
      rest: !debug || motion === 0 ? 1 : 0,
    });
    rig.rotation.set(tilt, angle, 0, "XYZ");
    operator.shadow.rotation.x = -Math.PI / 2;
    platform.position.set(0, ground, 0);
    const aspect = w / h;
    const head = portrait && !debug && !profile;
    const height = head
      ? mobile
        ? 1.35
        : 0.8
      : profile && !debug
        ? Math.max(
            mobile ? 1.32 : 0.77,
            [1.65, 0.68, 1.98, 1.65, 1.4][kit.index] /
              (aspect * (mobile ? 0.95 : 0.51)),
          )
        : ((mobile
            ? profile
              ? 1.95
              : 2.35
            : profile
              ? Math.max(0.82, [2.7, 1.32, 3.3, 2.7, 2.4][kit.index] / aspect)
              : motion === 5 || hop
                ? 2.98
                : debug
                  ? 2.28
                  : 2.6) /
            zoom) *
          (mobile ? 2.06 : 1);
    // The depot is lit once for the centred view, so only the plain weapon and
    // model views may move sideways.
    const cx = mobile ? 0.5 : debug ? 0.677 : profile ? 0.57 : head ? 0.45 : 0.5;
    const cy = mobile
      ? profile
        ? 0.37
        : debug || head
          ? 0.31
          : $("uniform").hidden
            ? 0.44
            : 0.365
      : profile
        ? 0.41
        : 0.48;
    camera.top = cy * height;
    camera.bottom = camera.top - height;
    camera.left = -cx * aspect * height;
    camera.right = camera.left + height * aspect;
    camera.position.set(0, head ? (portrait === "pack" ? packHeight : headHeight) : -pan, 6);
    camera.updateProjectionMatrix();
    // Off-centre view through the same window, so the character keeps its
    // place in the layout and the depot's lane converges behind it.
    const near = 0.1 / reach;
    stage.position.set(0, 0, reach);
    stage.projectionMatrix.makePerspective(
      camera.left * near,
      camera.right * near,
      camera.top * near,
      camera.bottom * near,
      0.1,
      40,
    );
    stage.projectionMatrixInverse.copy(stage.projectionMatrix).invert();
    const picture = [w, h, renderer.getPixelRatio()].join();
    // Wait for the end of a window drag before lighting the depot again.
    if (!debug && !profile && !head && picture !== exposed && (!exposed || ms - changed > 180)) {
      depot.expose(stage, ground);
      exposed = picture;
    }
    const studio = debug || profile || head;
    relight(studio);
    platform.visible = dust.visible = !studio;
    operator.shadow.visible = debug && !profile;
    dust.material.uniforms.time.value = calm.matches ? 0 : (ms * 0.001) % 3600;
    dust.material.uniforms.scale.value =
      h * renderer.getPixelRatio() * stage.projectionMatrix.elements[5] * 0.5;
    renderer.setClearColor(0, 0);
    const shadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.autoClear = false;
    renderer.clear();
    if (!debug)
      depot.draw(ms * 0.001, { dim: profile || head ? 0.42 : 1, x: cx, still: calm.matches });
    renderer.render(scene, studio ? camera : stage);
    renderer.autoClear = true;
    renderer.shadowMap.enabled = shadows;
    if (profile && !debug) mounted?.(mountPlaces(w, h));
    if (debug)
      $("diag").textContent =
        renderer.info.render.triangles.toLocaleString("en-US") +
        " triangles  ·  " +
        renderer.info.render.calls +
        (renderer.info.render.calls === 1 ? " draw call" : " draw calls");
  }
  return {
    draw,
    dye: operator.dye,
    // Picture of the operator on a transparent ground, already dressed in the
    // look. Camera: sideways, height, size and turn.
    snapshot(view, w, h) {
      const [x, y, size, turn] = {
        head: [0, 0.6, 0.42, 0],
        body: h > 300 ? [0, 0.02, 1.5, 0] : [0, 0.3, 0.84, 0],
        legs: [0, -0.4, 1.12, 0],
        shoulder: [-0.13, 0.32, 0.19, 1.15],
        goggles: [0, 0.63, 0.3, 0],
      }[view];
      const plain = fresh();
      if (view === "goggles") plain.worn.helmet = "heavyHelmet";
      operator.dress({ ...plain, index: FISTS });
      // A new frame, or three.js keeps the bones and colours of the last picture.
      renderer.info.render.frame++;
      // The arms and the patch on them only move with the pose.
      operator.animate(0, newGait(), { dt: 0, rest: 1 });
      for (const gun of profiles) gun.root.visible = false;
      operator.root.visible = true;
      platform.visible = dust.visible = operator.shadow.visible = false;
      rig.rotation.set(0, Math.PI - 0.41 + turn, 0);
      camera.top = size / 2;
      camera.bottom = -size / 2;
      camera.right = (size * w) / h / 2;
      camera.left = -camera.right;
      camera.position.set(x, y, 6);
      camera.updateProjectionMatrix();
      // Clothes keep the depot light, so their colours match the menu. A
      // little more fill replaces the light that the depot reflects.
      relight(view !== "body");
      if (view === "body") fill.intensity *= 1.7;
      const target = new T.WebGLRenderTarget(w, h, { samples: 4 });
      target.texture.colorSpace = T.SRGBColorSpace;
      const bytes = new Uint8ClampedArray(w * h * 4),
        alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target);
      renderer.setClearAlpha(0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, bytes);
      renderer.setRenderTarget(null);
      renderer.setClearAlpha(alpha);
      target.dispose();
      refresh();
      // The rows come from the bottom up.
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const pixels = new Uint8ClampedArray(bytes.length);
      for (let row = 0; row < h; row++)
        pixels.set(
          bytes.subarray((h - 1 - row) * w * 4, (h - row) * w * 4),
          row * w * 4,
        );
      canvas.getContext("2d").putImageData(new ImageData(pixels, w, h), 0, 0);
      return canvas.toDataURL();
    },
    setSkin(index, name) {
      profiles[index].setSkin(name);
      operator.guns[index].setSkin(name);
      dirty = true;
    },
    // Without `mods` the gun shows the parts of the carried copy. `places`
    // gets the mounts on the screen whenever the picture changes.
    inspectGun(index, mods, places) {
      const same = profile && index === kit.index;
      profile = index != null;
      mounted = places;
      Object.assign(kit, JSON.parse(JSON.stringify(equipped)));
      kit.index = index ?? equipped.index;
      if (mods) kit.mods[index] = { ...mods };
      $("turnHelp").lastElementChild.textContent = profile
        ? "Rotate weapon"
        : "Rotate character";
      // A gun keeps its angle while parts are tried on.
      if (!same) defaults();
      refresh();
    },
    // Move to the "head" or to the place of a look: the back of the "helmet",
    // the "goggles" or the "pack". False shows the whole operator again.
    closeUp(place) {
      portrait = place;
      // Show gear that can carry the look, also when the operator wears none.
      const worn = { ...equipped.worn };
      if (place === "helmet") worn.helmet ||= "helmet";
      if (place === "goggles" && !["helmet", "heavyHelmet"].includes(items[worn.helmet]?.base))
        worn.helmet = "heavyHelmet";
      if (place === "pack" && !["pack", "militaryPack"].includes(worn.pack))
        worn.pack = "militaryPack";
      kit.worn = worn;
      refresh();
      defaults();
      if (place === "helmet" || place === "pack") angle += Math.PI;
    },
    equip(p) {
      equipped = JSON.parse(JSON.stringify(p));
      if (!debug) {
        Object.assign(kit, equipped);
        refresh();
      }
    },
    inspect: () => open(true),
    close: () => open(false),
    get debug() {
      return debug;
    },
    invalidate() {
      dirty = true;
    },
  };
}
