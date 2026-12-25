const sections = {
  Graphics: [
    ["fov", "Field of view", 80, 75, 95, 1, "°"],
    ["quality", "Render scale", 1, [0.65, 0.82, 1, 1.25], ["65%", "82%", "100%", "125%"]],
    ["shadows", "Shadow quality", "Auto", ["Auto", "Low", "High", "Ultra"]],
    ["farShadows", "Character shadows", "Far", ["Far", "Near"]],
    ["effects", "Screen effects", "Auto", ["Auto", "On", "Off"]],
    ["film", "Cinematic look", true],
    ["glow", "Lamp glow", true],
    ["rays", "Sun rays", "Soft", ["Off", "Soft", "Strong"]],
    ["brightness", "Brightness", 100, 80, 140, 5, "%"],
  ],
  Controls: [
    ["sensitivity", "Mouse speed", 1, 0.2, 2, 0.05, "×"],
    ["adsSpeed", "Aim multiplier", 1, 0.25, 2, 0.05, "×"],
    ["invert", "Invert mouse Y", false],
  ],
  Interface: [
    ["cross", "Crosshair", "White", ["White", "Mint", "Gold", "Pink", "Off"]],
    ["tips", "Control hints", true],
    ["fpsCheck", "FPS counter", false],
  ],
  Audio: [
    ["soundCheck", "Game sound", true],
    ["loudness", "Volume", 72, 0, 100, 1, "%"],
  ],
};
const fields = Object.values(sections).flat();
const key = "outpost.settings.v1";

export function preferences(saved = {}) {
  const values = {};
  for (const [id, , fallback, options, max] of fields) {
    const value = saved?.[id];
    const valid = Array.isArray(options)
      ? options.includes(value)
      : typeof fallback === "boolean"
        ? typeof value === "boolean"
        : Number.isFinite(value) && value >= options && value <= max;
    values[id] = valid ? value : fallback;
  }
  return values;
}

export function readSettings() {
  try {
    return preferences(JSON.parse(localStorage.getItem(key)));
  } catch {
    return preferences();
  }
}

export function saveSettings(values) {
  try {
    localStorage.setItem(key, JSON.stringify(values));
    return true;
  } catch {
    return false;
  }
}

export function settingsPanel(values, apply) {
  const grid = document.createElement("div");
  grid.className = "preferences";
  for (const [title, fields] of Object.entries(sections)) {
    const section = document.createElement("section");
    section.innerHTML = "<h3>" + title + "</h3>";
    grid.append(section);
    for (const [id, label, fallback, options, max, step, unit] of fields) {
      const row = document.createElement("label");
      row.textContent = label;
      const list = Array.isArray(options);
      const toggle = typeof fallback === "boolean";
      const input = document.createElement(list ? "select" : "input");
      input.id = id;
      const output = document.createElement("span");
      if (list) {
        options.forEach((v, i) => input.add(new Option(max?.[i] ?? v, v)));
        input.value = values[id];
      } else if (toggle) {
        input.type = "checkbox";
        input.checked = values[id];
      } else {
        Object.assign(input, { type: "range", min: options, max, step, value: values[id] });
        row.append(output);
      }
      const display = () => {
        if (!step) return;
        output.textContent = (step < 1 ? (+input.value).toFixed(2) : input.value) + unit;
        input.setAttribute("aria-valuetext", output.textContent);
      };
      display();
      input.oninput = () => {
        values[id] = toggle ? input.checked : typeof fallback === "number" ? +input.value : input.value;
        display();
        apply(id);
      };
      row.append(input);
      section.append(row);
    }
  }
  return grid;
}
