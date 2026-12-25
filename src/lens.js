// The picture seen through a telescopic sight. This is presentation only:
// the zoom, the spread and the aim itself keep following `ads`.
export function lensState() {
  return { open: 0, speed: 0, x: 0, y: 0, yaw: null, pitch: null };
}
// Vertical share of the screen the housing may trail behind the eye.
const reach = 0.026;
const limit = (v, top) => top * Math.tanh(v / top);

export function stepLens(s, dt, { wanted, yaw, pitch, zoom = 1 }) {
  if (dt <= 0) return s;
  // Raising has a little life in it, lowering just gets out of the way.
  const pull = wanted ? 24 : 34,
    damping = wanted ? 0.74 : 1;
  const steps = Math.ceil(dt * 240),
    h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const force = pull * pull * ((wanted ? 1 : 0) - s.open);
    s.speed += (force - 2 * damping * pull * s.speed) * h;
    s.open += s.speed * h;
  }
  if (!wanted && s.open < 0.004) s.open = s.speed = 0;
  // The housing trails the view, recoil included, then settles back.
  const dx = s.yaw === null ? 0 : yaw - s.yaw,
    dy = s.pitch === null ? 0 : pitch - s.pitch;
  s.yaw = yaw;
  s.pitch = pitch;
  const turn = Math.atan2(Math.sin(dx), Math.cos(dx));
  const ease = 1 - Math.exp(-15 * dt);
  s.x += (limit((-turn / dt) * zoom * 0.012, reach) - s.x) * ease;
  s.y += (limit((dy / dt) * zoom * 0.012, reach) - s.y) * ease;
  return s;
}

// Turning the wheel up picks the next stronger step of a zoom optic.
export const turnZoom = (steps, step, delta) =>
  Math.min(steps.length - 1, Math.max(0, step - Math.sign(delta)));

// Map the spring to what is drawn. `clear` is the eye finding the exit pupil:
// the glass starts dark and opens up from the middle.
export function lensLook(s, still = false) {
  const t = Math.min(1, Math.max(0, s.open));
  const ease = (a, b) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  return {
    fade: ease(0, 0.4),
    clear: still ? 1 : ease(0.2, 0.95),
    mark: ease(0.35, 0.9),
    scale: still ? 1 : 0.6 + 0.4 * s.open,
    // The sight comes up from the shoulder, below the line of sight.
    x: still ? 0 : s.x * 100 + (1 - t) * 3,
    y: still ? 0 : s.y * 100 + (1 - t) * 13,
  };
}

const still = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
export function showLens(root, s, { fixed, flat, breath, steps = null, step = 0 }) {
  root.hidden = s.open <= 0;
  if (root.hidden) return;
  root.classList.toggle("compact", !fixed);
  root.classList.toggle("flat", flat);
  root.classList.toggle("stepped", !!steps);
  const look = lensLook(s, still?.matches);
  const unit = "vmin / var(--s))";
  const move = (x, y, scale) =>
    `translate(calc(${x.toFixed(3)}${unit}, calc(${y.toFixed(3)}${unit}) scale(${scale.toFixed(4)})`;
  const [around, tube, mark, air, power] = root.children;
  around.style.opacity = tube.style.opacity = look.fade;
  around.style.transform = tube.style.transform = move(look.x, look.y, look.scale);
  // The shadow at the rim moves further than the housing, like real parallax.
  tube.querySelector(".lensPupil").style.transform = move(
    look.x * 1.5,
    look.y * 1.5,
    0.16 + 0.84 * look.clear,
  );
  mark.style.opacity = look.mark;
  air.style.opacity = power.style.opacity = look.mark;
  if (steps)
    [...power.lastElementChild.children].forEach((node, i) => {
      const text = steps[i] + "×";
      if (node.textContent !== text) node.textContent = text;
      node.classList.toggle("on", i === step);
    });
  air.classList.toggle("spent", breath.spent);
  air.lastElementChild.style.transform = `scaleX(${breath.air.toFixed(3)})`;
}
