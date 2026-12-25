import { MathUtils } from "three";

// Poses along one flight, from the push off the ground (0) to the first contact
// (1). Distances are metres, `reach` points along the direction of travel.
const keys = [0, 0.2, 0.45, 0.72, 1];
const tracks = {
  // A running leap: the front knee drives up and reaches for the ground, the
  // heel of the other leg kicks up behind and comes through underneath.
  run: {
    lead: {
      reach: [0.1, 0.27, 0.41, 0.39, 0.24],
      lift: [0.13, 0.34, 0.4, 0.17, 0.01],
      toe: [-0.35, -0.2, 0.02, 0.17, 0.1],
    },
    trail: {
      reach: [-0.35, -0.45, -0.34, -0.2, -0.12],
      lift: [0.03, 0.18, 0.37, 0.34, 0.2],
      toe: [-0.8, -1.02, -0.86, -0.55, -0.3],
    },
    body: {
      lean: [-0.08, -0.11, -0.17, -0.15, -0.1],
      height: [0.012, 0, -0.045, -0.04, -0.035],
      split: [0.5, 1, 0.8, 0.35, 0.6],
    },
  },
  // From a standstill both legs push, fold under the hips and reach down.
  stand: {
    lead: {
      reach: [0, 0.05, 0.14, 0.11, 0.05],
      lift: [0, 0.12, 0.31, 0.15, 0.005],
      toe: [-0.55, -0.6, -0.22, 0.03, 0.03],
    },
    trail: {
      reach: [-0.03, -0.1, -0.09, -0.02, -0.05],
      lift: [0, 0.07, 0.24, 0.11, 0.005],
      toe: [-0.7, -0.78, -0.45, -0.12, -0.03],
    },
    body: {
      lean: [0.03, 0, -0.1, -0.09, -0.05],
      height: [0.012, 0.005, -0.045, -0.035, -0.04],
      split: [0, 0.2, 0.3, 0.15, 0],
    },
  },
};

// Catmull-Rom through the keys, so no joint stops at any of them.
function sample(values, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1]) i++;
  const tangent = (k) => {
    const a = Math.max(0, k - 1),
      b = Math.min(keys.length - 1, k + 1);
    return (values[b] - values[a]) / (keys[b] - keys[a]);
  };
  const width = keys[i + 1] - keys[i],
    u = (t - keys[i]) / width;
  return (
    values[i] * (1 + 2 * u) * (1 - u) ** 2 +
    values[i + 1] * u * u * (3 - 2 * u) +
    width * u * (1 - u) * ((1 - u) * tangent(i) - u * tangent(i + 1))
  );
}

// `flight` is the share of the flight that has passed, `moving` blends from a
// jump on the spot to a running leap and `fall` counts seconds of a long drop.
export function leapPose(flight, moving = 0, fall = 0) {
  const t = MathUtils.clamp(flight, 0, 1);
  const mix = (part, key) =>
    MathUtils.lerp(
      sample(tracks.stand[part][key], t),
      sample(tracks.run[part][key], t),
      moving,
    );
  // In a long drop the legs keep searching for the ground.
  const tread = 0.07 * Math.min(1, fall * 2) * Math.sin(fall * 9) * (1 - t);
  const leg = (part, sign) => ({
    reach: mix(part, "reach") + sign * tread,
    lift: Math.max(0, mix(part, "lift") - 0.5 * sign * tread),
    toe: mix(part, "toe"),
  });
  return {
    lead: leg("lead", 1),
    trail: leg("trail", -1),
    lean: mix("body", "lean"),
    height: mix("body", "height"),
    split: mix("body", "split"),
  };
}
