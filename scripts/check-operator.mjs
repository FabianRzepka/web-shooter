import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const dir = "assets/.cache/operators";
mkdirSync(dir, { recursive: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(process.env.RAID_URL ?? "http://127.0.0.1:3000");
  await page.waitForFunction(() => window.debugGame);
  const result = await page.evaluate(async ({snapshot,extended}) => {
    const resources = performance.getEntriesByType("resource");
    const T = await import(
      resources.find((r) => r.name.includes("/deps/three.js?")).name
    );
    const { hero, enemy } = await import(
      resources.find((r) => new URL(r.name).pathname === "/hero.js").name
    );
    const { newGait } = await import("/movement.js");
    const { createFalls } = await import("/falls.js");
    const falls = await createFalls([]);
    const { operatorDetail } = await import(
      resources.find((r) => new URL(r.name).pathname === "/detail.js").name
    );
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(960, 600);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(45, 1.6, 0.01, 150);
    scene.background = new T.Color(0x263346);
    scene.add(new T.HemisphereLight(0xe6f4ff, 0xb6aba2, 2));
    const key = new T.DirectionalLight(0xffefdf, 2.4);
    key.position.set(-4, 7, 5);
    scene.add(key);
    const rig = {},
      rows = [],
      images = {},
      meshes = [],
      bench = [];
    for (const kind of ["player", "bot"]) {
      const isBot = kind === "bot";
      const actor = isBot ? enemy(scene, 0) : hero(scene);
      const {
        root,
        body,
        hold,
        shadow,
        rig: { pelvis, chest, head, arms, legs },
      } = actor;
      shadow.visible = false;
      const detail = isBot ? operatorDetail(root) : () => {};
      const joints = { root, body, pelvis, chest, head, hold };
      for (const i of [0, 1]) {
        for (const key of ["upper", "lower"])
          joints["arm" + i + "_" + key] = arms[i][key];
        for (const key of ["hip", "knee", "foot"])
          joints["leg" + i + "_" + key] = legs[i][key];
      }
      function dress(kit) {
        actor.dress({
          worn: kit ? { helmet: "helmet", vest: "vest", pack: "pack" } : {},
          index: 0,
          mods: [{}],
        });
        actor.animate(0, newGait());
        hold.visible = kit;
        root.updateMatrixWorld(true);
      }
      dress(false);
      rig[kind] = Object.fromEntries(
        Object.entries(joints).map(([name, node]) => [
          name,
          {
            parent:
              Object.keys(joints).find((k) => joints[k] === node.parent) ??
              null,
            matrix: node.matrix.toArray().map((n) => +n.toFixed(6) || 0),
          },
        ]),
      );
      if (snapshot) {
        root.traverseVisible((node) => {
          if (!node.isMesh) return;
          let joint = node;
          while (!Object.values(joints).includes(joint)) joint = joint.parent;
          const parent = Object.keys(joints).find((k) => joints[k] === joint);
          const g = node.geometry,
            color = g.attributes.color;
          const transform = joint.matrixWorld
            .clone()
            .invert()
            .multiply(node.matrixWorld);
          const points = [],
            rgb = [],
            faces = [];
          const v = new T.Vector3(),
            c = new T.Color();
          for (let i = 0; i < g.attributes.position.count; i++) {
            node.getVertexPosition(i, v).applyMatrix4(transform);
            points.push(v.toArray().map((n) => +n.toFixed(6) || 0));
            rgb.push(
              color
                ? c.fromBufferAttribute(color, i).getHex()
                : node.material.color.getHex(),
            );
          }
          for (let i = 0; i < (g.index?.count ?? points.length); i += 3)
            faces.push(
              [0, 1, 2].map((j) => (g.index ? g.index.getX(i + j) : i + j)),
            );
          meshes.push({ kind, parent, points, rgb, faces });
        });
      }
      const capture = (d, zoom = 1) => {
        detail(d * d, zoom);
        camera.position.set(0, 1, 3);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL();
      };
      const counts = (d, zoom = 1) => {
        detail(d * d, zoom);
        let draws = 0,
          triangles = 0,
          gun = 0,
          waist = 0,
          vertices = 0,
          bytes = 0;
        root.traverseVisible((n) => {
          if (!n.isMesh) return;
          const t =
            (n.geometry.index?.count ?? n.geometry.attributes.position.count) /
            3;
          triangles += t;
          draws++;
          vertices += n.geometry.attributes.position.count;
          for (const attr of Object.values(n.geometry.attributes))
            bytes += attr.array.byteLength;
          bytes += n.geometry.index?.array.byteLength ?? 0;
          if (n.isSkinnedMesh) waist += t;
          if (n.name === "Body" || n.name === "Magazine") gun += t;
        });
        return { draws, triangles, gun, waist, vertices, bytes };
      };
      root.rotation.y = Math.PI - 0.38;
      for (const kit of [false, true]) {
        dress(kit);
        const near = counts(5),
          mid = counts(30),
          far = counts(60),
          scope = counts(60, 3.5);
        rows.push({ kind, kit, near, mid, far, scope });
        for (const d of isBot ? [5, 30, 60] : [5])
          images[kind + "-" + Number(kit) + "-" + d] = capture(d);
      }
      const gait = newGait();
      for (const [pose,params] of Object.entries({
        ads:{ads:1,pitch:.2}, crouch:{crouch:1}, reload:{reload:.5}, run:{run:1},
      })) {
        gait.speed = pose==="run"?1:0;
        gait.phase = 1.1;
        actor.animate(.5,gait,params);
        images[kind+"-"+pose]=capture(5);
        if (!Object.values(joints).every(j=>j.matrixWorld.elements.every(Number.isFinite)))
          throw Error("Invalid joint in "+kind+" "+pose);
      }
      falls.drop(actor,new T.Vector3(1,0,1),true);
      for(let i=0;i<90;i++) falls.step(1/60);
      images[kind+"-fall"]=capture(5);
      if (actor.hold.visible || pelvis.matrixAutoUpdate ||
          !pelvis.matrixWorld.elements.every(Number.isFinite))
        throw Error("Invalid fall "+kind);
      falls.recall(actor);
      if (!pelvis.matrixAutoUpdate || !hold.visible) throw Error("Invalid respawn "+kind);
      scene.remove(root, shadow);
    }
    falls.dispose();
    const group = Array.from({ length: 15 }, (_, i) => {
      const b = enemy(scene, i, false, { guns: [0] });
      b.dress({
        worn: { helmet: "helmet", vest: "vest", pack: "pack" },
        index: 0,
        mods: [{}],
      });
      b.shadow.visible = false;
      b.root.rotation.y = Math.PI - 0.38;
      return { b, update: operatorDetail(b.root) };
    });
    for (const [d,zoom] of [[5,1],[30,1],[60,1],[100,1],[100,5]]) {
      group.forEach(({ b, update }, i) => {
        b.root.position.set(
          ((i % 5) - 2) * d * 0.19,
          (Math.floor(i / 5) - 1) * d * 0.24,
          0,
        );
        update(d * d, zoom);
      });
      camera.position.set(0, 1, d);
      const times = [];
      let last;
      const warmup=extended?45:20, samples=extended?300:100;
      for (let i = 0; i < warmup+samples; i++) {
        const now = await new Promise(requestAnimationFrame);
        if (i >= warmup) times.push(now - last);
        last = now;
        renderer.render(scene, camera);
      }
      times.sort((a, b) => a - b);
      const { calls, triangles } = renderer.info.render;
      bench.push({ d, zoom, calls, triangles, median:+times[samples/2-1].toFixed(2), p95: +times[samples*.95-1].toFixed(2) });
    }
    const weapons = debugGame.state.actor.guns.map(({ root }, i) => {
      const bot = enemy(scene, i, false, { guns: [i] });
      const update = operatorDetail(bot.root);
      const parts = ["Body", "Magazine"].map((name) =>
        bot.guns[i].root.getObjectByName(name),
      );
      const full = parts.map((n) => n.geometry);
      const counts = [5, 30, 60].map((d) => {
        update(d * d, 1);
        return parts.reduce((n, part) => n + part.geometry.index.count / 3, 0);
      });
      if (root.getObjectByName("Body").geometry !== full[0])
        throw Error("Player weapon changed with bot LOD");
      update(60 * 60, 3.5);
      if (parts.some((n, k) => n.geometry !== full[k]))
        throw Error("Scope restoration failed");
      return counts;
    });
    renderer.dispose();
    return {
      rig,
      rows,
      images,
      bench,
      weapons,
      meshes: JSON.stringify(meshes),
    };
  }, {snapshot:process.argv.includes("--snapshot"),extended:process.argv.includes("--extended")});
  const file = "assets/operator-rig.json";
  assert.deepEqual(errors, []);
  if (!process.argv.includes("--record-rig"))
    assert.deepEqual(result.rig, JSON.parse(readFileSync(file)));
  else if (process.argv.includes("--snapshot"))
    writeFileSync(file, JSON.stringify(result.rig, null, 2) + "\n");
  if (process.argv.includes("--snapshot"))
    writeFileSync(dir + "/meshes.json", result.meshes);
  for (const [name, url] of Object.entries(result.images))
    writeFileSync(
      dir + "/" + name + ".png",
      Buffer.from(url.split(",")[1], "base64"),
    );
  for (const { kind, kit, near, mid, far, scope } of result.rows) {
    console.log(
      kind,
      kit,
      near.vertices,
      near.bytes,
      [near, mid, far].map((x) => [x.draws, x.triangles, x.gun]),
    );
    assert.deepEqual(scope, near);
    assert.ok(
      near.triangles >= mid.triangles && mid.triangles >= far.triangles,
    );
  }
  console.table(result.bench);
  for (const row of result.bench) assert.equal(row.calls, 90);
  assert.equal(result.bench.at(-1).triangles, result.bench[0].triangles);
  console.log("Weapon triangles", result.weapons);
  for (const [near, mid, far] of result.weapons)
    assert.ok(near > mid && mid > far && far > 0);
} finally {
  await browser.close();
}
