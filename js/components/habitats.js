// Fresh, brackish, and salt bands. They drift, and a bloom rotates
// through them so different fish can thrive in different water at once.

const PATTERN_NAMES = ["Solid", "Spotted", "Striped", "Banded"];

let _habitatFrame = -1;
let _habitatCache = null;
let _bloom = { index: 0, until: 0, started: false };

function habitatBands() {
  if (typeof frameCount === "number" && frameCount === _habitatFrame && _habitatCache) {
    return _habitatCache;
  }

  const t = (typeof millis === "function" ? millis() : 0) * 0.00007;
  const left = TANK.left();
  const right = TANK.right();
  const span = Math.max(1, right - left);
  const splitA = left + span * (0.3 + 0.055 * Math.sin(t));
  const splitB = left + span * (0.64 + 0.05 * Math.sin(t * 0.85 + 1.3));
  const slider = typeof salinityLevel === "number" ? salinityLevel : 50;

  const bands = [
    {
      name: "Fresh",
      key: "fresh",
      x0: left,
      x1: splitA,
      salinity: 16 + 6 * Math.sin(t * 1.3),
      tint: [86, 168, 122, 50],
      plankton: [64, 148, 92]
    },
    {
      name: "Brackish",
      key: "brackish",
      x0: splitA,
      x1: splitB,
      salinity: slider,
      tint: [118, 166, 184, 38],
      plankton: [86, 138, 150]
    },
    {
      name: "Salt",
      key: "salt",
      x0: splitB,
      x1: right,
      salinity: 86 + 5 * Math.sin(t * 1.05 + 0.7),
      tint: [74, 118, 184, 54],
      plankton: [68, 108, 168]
    }
  ];

  _habitatFrame = typeof frameCount === "number" ? frameCount : -1;
  _habitatCache = bands;
  return bands;
}

function localSalinity(x) {
  const bands = habitatBands();
  let weighted = 0;
  let weight = 0;
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    const center = (band.x0 + band.x1) / 2;
    const sigma = Math.max(24, (band.x1 - band.x0) * 0.55);
    const influence = Math.exp(-((x - center) * (x - center)) / (2 * sigma * sigma));
    weighted += influence * band.salinity;
    weight += influence;
  }
  if (weight === 0) return typeof salinityLevel === "number" ? salinityLevel : 50;
  return weighted / weight;
}

function bandAt(x) {
  const bands = habitatBands();
  for (let i = 0; i < bands.length; i++) {
    if (x >= bands[i].x0 && x <= bands[i].x1) return bands[i];
  }
  return bands[bands.length - 1];
}

function tintForX(x) {
  return bandAt(x).plankton;
}

function currentBloom() {
  const now = typeof millis === "function" ? millis() : 0;
  if (!_bloom.started || now > _bloom.until) {
    const previous = _bloom.index;
    let next = Math.floor(Math.random() * 3);
    if (next === previous) next = (next + 1) % 3;
    _bloom.index = next;
    _bloom.until = now + 16000;
    _bloom.started = true;
  }
  return habitatBands()[_bloom.index];
}

function resetBloom() {
  _bloom.started = false;
  _bloom.until = 0;
}

function fishFormLine(fish) {
  const place = fish.salinityPreference < 34 ? "Freshwater" : fish.salinityPreference < 67 ? "Brackish" : "Saltwater";
  const shape = fish.bodyRatio < 0.52 ? "eel-bodied" : fish.bodyRatio > 0.74 ? "deep-bodied" : "slim";
  const role = fish.diet === "carnivore" ? "hunter" : "grazer";
  return place + " " + shape + " " + role;
}

function fitnessLabel(fish) {
  const gap = Math.abs(localSalinity(fish.x) - fish.salinityPreference);
  if (gap <= fish.salinityTolerance * 0.45) return "Thriving";
  if (gap <= fish.salinityTolerance) return "Comfortable";
  if (gap <= fish.salinityTolerance * 1.5) return "Stressed";
  return "Failing";
}

function stateLabel(state) {
  if (state === "hunt") return "Hunting";
  if (state === "flee") return "Fleeing";
  return "Wandering";
}
