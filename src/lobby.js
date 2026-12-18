import * as T from "three";
import {
  advanceGait,
  landingPose,
  newGait,
  updateCarry,
  carryWeight,
  raiseTime,
} from "./movement.js";
import { hero } from "./hero.js";
import { rifle } from "./models.js";
import { FISTS, arms, items, fresh, compatible } from "./rules.js";
import { $ } from "./hud.js";

function contours(canvas, w, h) {
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  c.lineWidth = 0.9;
  for (const [x, y, size] of [
    [0.98, 1.08, 0.38],
    [0.13, -0.31, 0.37],
    [1.15, 0.06, 0.26],
    [-0.07, 1.16, 0.27],
  ]) {
    for (let j = 0; j < 28; j++) {
      c.strokeStyle = j % 5 === 0 ? "#99cbeb19" : "#a3c6e80d";
      c.beginPath();
      for (let i = 0; i < 241; i++) {
        const a = (i / 240) * 2 * Math.PI;
        const r =
          (size - j * 0.01) *
          (1 +
            0.077 * Math.cos(4 * a + j * 0.047) +
            0.047 * Math.sin(7 * a + j * 0.06) +
            0.021 * Math.sin(a * 13));
        c.lineTo((x + r * Math.cos(a)) * w, (y + 1.49 * r * Math.sin(a)) * h);
      }
      c.stroke();
    }
  }
}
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
];
const labels = { optic: "Sight", muzzle: "Suppressor", grip: "Grip" };
export function lobby(renderer, previewSound, previewEffect) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 14);
  const rig = new T.Group();
  scene.add(rig);
  const operator = hero(rig);
  const profiles = arms.map((_, i) => rifle(rig, i));
  const kit = fresh();
  let equipped = fresh();
  const main = new T.DirectionalLight(0xffeddb, 2.52);
  main.position.set(-3, 4, 4);
  main.castShadow = true;
  Object.assign(main.shadow.camera, {
    left: -1.55,
    right: 1.55,
    bottom: -1.55,
    top: 1.55,
    near: 0.1,
    far: 12,
  });
  main.shadow.mapSize.set(1024, 1024);
  main.shadow.normalBias = 0.006;
  main.shadow.bias = -0.00015;
  const rim = new T.DirectionalLight(0x86d8ff, 3.8);
  rim.position.set(1, 2, -2);
  const warm = new T.DirectionalLight(0xffc079, 1.35);
  warm.position.set(-2, 1, -2);
  scene.add(main, rim, warm, new T.HemisphereLight(0xf1f7ff, 0xa7abcc, 1.75));
  const platform = new T.Group();
  scene.add(platform);
  for (const [r, width, opacity] of [
    [0.83, 0.004, 0.52],
    [0.872, 0.002, 0.21],
    [1.02, 0.002, 0.15],
    [1.26, 0.002, 0.085],
  ]) {
    const ring = new T.Mesh(
      new T.RingGeometry(r, r + width, 128),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity,
        color: 0x9de3ff,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI * 0.5;
    platform.add(ring);
  }
  const shade = new T.Mesh(
    new T.CircleGeometry(0.84, 80),
    new T.MeshBasicMaterial({
      color: 0x8edaff,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI * 0.5;
  platform.add(shade);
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
    lastHeight;
  const defaults = () => {
    angle = profile ? -1.155 : Math.PI - 0.41;
    tilt = profile ? 0.2 : 0.115;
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
        [0.249, 0.116, 0.374, 0.249][i] + (kit.mods[i].muzzle ? 0.095 : 0);
      g.update(kit.mods[i]);
    });
    operator.body.scale.x = -Math.abs(operator.body.scale.x);
    operator.root.visible =
      operator.shadow.visible =
      platform.visible =
        !profile;
    operator.root.position.y = -0.91;
    platform.position.y = -0.915;
    operator.shadow.position.y = -0.905;
    dirty = true;
  }
  refresh();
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
            kit.index !== FISTS &&
            !(kit.index === 1 && slot === "grip") &&
            !(kit.index === 2 && slot === "optic"),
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
    $("customize").hidden = debug;
    $("startbar").hidden = debug;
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
  $("debug").onclick = () => open(true);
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
      contours($("terrainLines"), w, h);
      lastWidth = w;
      lastHeight = h;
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
    const sinceBrake = (clock % 3.2) - 1.4;
    const engaging = transition && sinceBrake >= 0;
    const run = transition
      ? Math.exp(-11 * Math.max(0, sinceBrake))
      : motion === 2 || motion === 11 || hop
        ? 1
        : 0;
    const crouch = motion === 3 || motion === 4 ? 1 : 0;
    const sidestep = Math.tanh(7 * Math.sin(clock * 2.7));
    const forward = transition
      ? 6.45 * Math.exp(-18 * Math.max(0, sinceBrake))
      : motion === 13
        ? 4.13 * sidestep
        : run
          ? 6.45 *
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
        engaging || motion === 6 || motion === 7,
      );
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
      air,
      runningJump: hop,
      vy: air ? 9 * flight - 18 * jumpTime : 0,
      landing: landingPose(jumpTime - flight, hop ? 0.65 : 1),
      reload:
        motion === 8 && gun
          ? Math.min(1, (clock % (gun.load + 0.65)) / gun.load)
          : 0,
      ads: engaging ? 1 - carryWeight(gait) : motion === 6 ? 1 : 0,
      run,
      dt: paused ? 0 : dt,
      crouch,
      rest: !debug || motion === 0 ? 1 : 0,
    });
    rig.rotation.set(tilt, angle, 0, "XYZ");
    operator.shadow.rotation.x = -Math.PI / 2;
    platform.rotation.x = tilt;
    platform.position.set(0, -0.915 * Math.cos(tilt), -0.915 * Math.sin(tilt));
    const aspect = w / h;
    const height =
      profile && !debug
        ? Math.max(
            mobile ? 1.32 : 0.77,
            [1.65, 0.68, 1.98, 1.65][kit.index] /
              (aspect * (mobile ? 0.95 : 0.51)),
          )
        : ((mobile
            ? profile
              ? 1.95
              : 2.35
            : profile
              ? Math.max(0.82, [2.7, 1.32, 3.3, 2.7][kit.index] / aspect)
              : motion === 5 || hop
                ? 2.98
                : 2.28) /
            zoom) *
          (mobile ? 2.06 : 1);
    const cx = mobile ? 0.5 : debug ? 0.677 : w <= 1000 ? 0.73 : 0.71;
    const cy = mobile ? (debug || !$("uniform").hidden ? 0.255 : 0.463) : 0.48;
    camera.top = cy * height;
    camera.bottom = camera.top - height;
    camera.left = -cx * aspect * height;
    camera.right = camera.left + height * aspect;
    camera.position.set(0, -pan, 6);
    camera.updateProjectionMatrix();
    renderer.setClearColor(0, 0);
    const shadows = renderer.shadowMap.enabled;
    main.position.set(profile ? -0.95 : -3, profile ? 2.45 : 4, 4);
    main.intensity = profile ? 3.35 : 2.52;
    rim.intensity = profile ? 2.1 : 3.8;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    renderer.shadowMap.enabled = shadows;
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
    setSkin(index, name) {
      profiles[index].setSkin(name);
      operator.guns[index].setSkin(name);
      dirty = true;
    },
    inspectGun(index) {
      profile = index != null;
      kit.index = index ?? equipped.index;
      $("turnHelp").lastElementChild.textContent = profile
        ? "Rotate weapon"
        : "Rotate character";
      defaults();
      refresh();
    },
    equip(p) {
      equipped = JSON.parse(JSON.stringify(p));
      if (!debug) {
        Object.assign(kit, equipped);
        refresh();
      }
    },
    close: () => open(false),
    get debug() {
      return debug;
    },
    invalidate() {
      dirty = true;
    },
  };
}
