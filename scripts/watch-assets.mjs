import { watch } from "node:fs";
import { spawnSync } from "node:child_process";

// Keep the watcher alive on a failed export. Blender saves through a rename
// and may produce multiple events, so watch directories and debounce saves.
function rebuild() {
  const result = spawnSync(process.execPath, ["scripts/assets.mjs", "build"], {
    stdio: "inherit",
    windowsHide: true,
  });
  if (result.status !== 0) console.error("Export failed. Waiting for the next save.");
}

let timer;
for (const [dir, pattern] of [
  ["assets/source/weapons", /\.blend$/i],
  ["assets/source/equipment", /\.blend$/i],
  ["assets/source/environment", /\.blend$/i],
  ["assets/source/operator", /^operator\.blend$/i],
  ["assets", /^(props-|operator-)?manifest\.json$/],
  ["scripts", /^export(-props|-operator)?\.py$/],
]) {
  watch(dir, (_, name) => {
    if (name && !pattern.test(name)) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 500);
  });
}
rebuild();
