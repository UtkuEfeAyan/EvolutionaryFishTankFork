let img;
let cnv;
let initialPlanktonCount = 100;
let planktoncount = initialPlanktonCount; 
// let planktonCooldown = 40;
let planktonRateSlider;// for plankton generation rate
let planktonRateLabel;
let planktonTimer = 0;
let fishData;
let fishArray = [];
let planktonArray = [];
let fishnames = [];
let fishNamesData;
let tickSlider;
let tickSpeed = 1;
let tickLabel; // For the slider label
let selectedFish = null; //sidepanel stuff
let sidePanel; //sidepanel stuff
let salinitySlider;//slider for salinity
let salinityLevel = 50; // default 50% saltwater
let salinityLabel;
let customFishPanel = null;
let fishCountChip = null;
let bloomChip = null;
let customFishInputs = {};
let customFishHistory = [];

// async call to load json data for fish names
function loadJSONAsync(path) {
  return new Promise((resolve, reject) => {
    loadJSON(path, resolve, reject);
  });
}


/**
 * GLOBAL TANK VARIABLES
 */
// Matches the transparent glass in assets/melvins_fishtank.png.
const TANK = {
  x: () => (TANK.left() + TANK.right()) / 2,
  y: () => (TANK.top() + TANK.bottom()) / 2,
  w: () => TANK.right() - TANK.left(),
  h: () => TANK.bottom() - TANK.top(),
  left: () => width * 0.105,
  right: () => width * 0.879,
  top: () => height * 0.108,
  bottom: () => height * 0.803,
  usableWidth: () => TANK.w(),
  usableHeight: () => TANK.h()
};

function shelfMetrics() {
  const bookH = constrain(height * 0.2, 108, 168);
  const bookW = bookH * (469 / 531);
  const canH = constrain(height * 0.24, 124, 204);
  const canW = canH * (252 / 448);
  const bookX = Math.max(8, width * 0.012);
  const bookY = height - bookH - 6;
  return {
    bookX: bookX,
    bookY: bookY,
    bookW: bookW,
    bookH: bookH,
    canX: bookX + bookW * 0.72,
    canY: TANK.bottom() - canH * 0.78,
    canW: canW,
    canH: canH
  };
}

  let savedStats1 = "nothing";
  let savedStats2 = "nothing";

/**
 * processes fish JSON data
 *
 */
function loadfish() {
  if (!Array.isArray(fishData)) {
    fishData = Object.values(fishData);
  }
  
  for (let i = 0; i < fishData.length; i++) {
    let f = fishData[i];
    
    // Create traits object directly from JSON
    let traits = {
      speed: f.speed,
      finSize: f.finSize,
      size: f.size,
      color: color(f.color[0], f.color[1], f.color[2]),
      aggression: f.aggression,
      lifespan: f.lifespan,
      health: f.health,
      salinityPreference: f.salinityPreference,
      salinityTolerance: f.salinityTolerance,
      name: random(fishnames),
      bodyRatio: 0.48 + (i % 5) * 0.08,
      pattern: i % 4,
      eyeScale: 0.8 + (i % 4) * 0.15,
      tailSpread: 0.75 + (i % 3) * 0.3,
      generation: 0
    };
    traits.diet = (i % 2 === 0) ? "herbivore" : "carnivore";
    
    let x = random(TANK.left() + traits.size / 2, TANK.right() - traits.size / 2);
    let y = random(TANK.top() + traits.size / 2, TANK.bottom() - traits.size / 2);
    fishArray.push(new Fish(x, y, traits));
  }
}

function spawnRandomFishFromJSON() {
  if (!fishData || fishData.length === 0) return;

  const rand = seededRandom;
  const randomIndex = floor(rand() * fishData.length);
  const f = fishData[randomIndex];

  let traits = {
    speed: constrain(f.speed * lerp(0.88, 1.12, rand()), 0.45, 4.2),
    finSize: constrain(f.finSize * lerp(0.85, 1.2, rand()), 6, 36),
    size: constrain(f.size * lerp(0.9, 1.12, rand()), 14, 68),
    color: color(
      constrain(f.color[0] + lerp(-24, 24, rand()), 0, 255),
      constrain(f.color[1] + lerp(-24, 24, rand()), 0, 255),
      constrain(f.color[2] + lerp(-24, 24, rand()), 0, 255)
    ),
    aggression: constrain(f.aggression + lerp(-0.08, 0.08, rand()), 0, 1),
    lifespan: f.lifespan * lerp(0.92, 1.08, rand()),
    health: f.health || 100,
    salinityPreference: constrain(f.salinityPreference + lerp(-8, 8, rand()), 0, 100),
    salinityTolerance: constrain((f.salinityTolerance || 20) + lerp(-4, 4, rand()), 6, 45),
    name: fishnames[floor(rand() * fishnames.length)],
    bodyRatio: lerp(0.46, 0.86, rand()),
    pattern: floor(rand() * 4),
    eyeScale: lerp(0.75, 1.35, rand()),
    tailSpread: lerp(0.7, 1.55, rand()),
    generation: 0
  };

  traits.diet = rand() < 0.42 ? "carnivore" : "herbivore";

  let x = lerp(TANK.left() + traits.size/2, TANK.right() - traits.size/2, rand());
  let y = lerp(TANK.top() + traits.size/2, TANK.bottom() - traits.size/2, rand());
  
  let fish = new Fish(x, y, traits, rand);
  fishArray.push(fish);
}

let seed = "fishtank";
let seededRandom;

function seededRandomGenerator(s) {
  // Simple hash function to convert string to number
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  
  // Simple seeded random generator (Mulberry32 algorithm)
  return function() {
    hash |= 0;
    hash = hash + 0x6D2B79F5 | 0;
    let t = Math.imul(hash ^ hash >>> 15, 1 | hash);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function spawnFishFromBreeding() {
  let traits = {
    speed: getRandomTraitNumber(min(savedStats1.speed, savedStats2.speed), max(savedStats1.speed, savedStats2.speed)),
    finSize: getRandomTraitNumber(min(savedStats1.finSize, savedStats2.finSize), max(savedStats1.finSize, savedStats2.finSize)),
    size: getRandomTraitNumber(min(savedStats1.size, savedStats2.size), max(savedStats1.size, savedStats2.size)),
    color: color(getRandomTraitNumber(min(savedStats1.color[0], savedStats2.color[0]), max(savedStats1.color[0], savedStats2.color[0])), getRandomTraitNumber(min(savedStats1.color[1], savedStats2.color[1]), max(savedStats1.color[1], savedStats2.color[1])), getRandomTraitNumber(min(savedStats1.color[2], savedStats2.color[2]), max(savedStats1.color[2], savedStats2.color[2]))),
    aggression: getRandomTraitNumber(min(savedStats1.aggression, savedStats2.aggression), max(savedStats1.aggression, savedStats2.aggression)),
    lifespan: getRandomTraitNumber(min(savedStats1.lifespan, savedStats2.lifespan), max(savedStats1.lifespan, savedStats2.lifespan)),
    health: getRandomTraitNumber(min(savedStats1.health, savedStats2.health), max(savedStats1.health, savedStats2.health)),
    salinityPreference: getRandomTraitNumber(min(savedStats1.salinityPreference, savedStats2.salinityPreference), max(savedStats1.salinityPreference, savedStats2.salinityPreference)),
    salinityTolerance: (savedStats1.salinityTolerance + savedStats2.salinityTolerance) / 2,

    name: random(fishnames),
    diet: (savedStats1.diet === savedStats2.diet) ? savedStats1.diet : (random() < 0.5 ? savedStats1.diet : savedStats2.diet)
  };

  console.log("Breeding new fish with");
  console.log(traits);
  let x = random(TANK.left() + traits.size / 2, TANK.right() - traits.size / 2);
  let y = random(TANK.top() + traits.size / 2, TANK.bottom() - traits.size / 2);
  fishArray.push(new Fish(x, y, traits));
}

function getRandomTraitNumber(min, max){
  return Math.random() * (max - min) + min;
}


/**
 * Always maintain  planktoncount of plankton in the tank
 */
function pointInWater(rand, bloomBias) {
  let x = lerp(TANK.left(), TANK.right(), rand());
  const y = lerp(TANK.top(), TANK.bottom(), rand());
  if (bloomBias && rand() < 0.7) {
    const bloom = currentBloom();
    const lo = bloom.x0 + 6;
    const hi = Math.max(lo + 1, bloom.x1 - 6);
    x = lerp(lo, hi, rand());
  }
  return { x: x, y: y };
}

function spawnPlankton(x, y, rand) {
  const size = lerp(3, 6, rand());
  const speed = lerp(0.5, 1.5, rand());
  planktonArray.push(new Plankton(x, y, {
    size: size,
    speed: speed,
    tint: tintForX(x)
  }, rand));
}

function maintainPlanktonCount() {
  while (planktonArray.length < planktoncount) {
    const spot = pointInWater(Math.random, false);
    spawnPlankton(spot.x, spot.y, Math.random);
  }
}

function generatePlaknton() {
  const spot = pointInWater(Math.random, true);
  spawnPlankton(spot.x, spot.y, Math.random);
}

function generateInitialPlankton(count, useSeededRandom = false) {
  const rand = useSeededRandom ? seededRandom : Math.random;
  while (planktonArray.length < count) {
    const spot = pointInWater(rand, false);
    spawnPlankton(spot.x, spot.y, rand);
  }
}

function preload() {
  img = loadImage('./assets/melvins_fishtank.png'); 
  fishData = loadJSON('./assets/fish.json');
    const nameFile = loadJSON("./assets/fishnames.json");
    fishnames = nameFile.names;
  
 
  preloadFeeder();
}

async function setupnames() {
  fishNamesData = await loadJSONAsync('./assets/fishnames.json');
  fishnames = fishNamesData.names;
  console.log("Fish names loaded:", fishnames);

}

async function setup() {
  background(100);

  // ---------- canvas ----------
  // Fill the whole available viewport so the tank fits its container without
  // scrollbars, instead of being forced into a small fixed-size box.
  seededRandom = seededRandomGenerator(seed);

  cnv = createCanvas(windowWidth, windowHeight);
  cnv.position(0, 0);
  cnv.style("z-index", "1");
  imageMode(CENTER);

  fishNamesData = await loadJSONAsync('./assets/fishnames.json');
  fishnames     = fishNamesData.names;
  loadfish();
  setupnames();
  generateRandomFish(10, true);
  generateInitialPlankton(initialPlanktonCount);
  setupFeeder();



  const dock = createDiv();
  dock.addClass("settings-dock");
  dock.parent(document.body);

  const wrapper = createDiv();
  wrapper.addClass("panel-wrapper");
  wrapper.parent(dock);

  const toggle = createButton("");
  toggle.addClass("settings-tab");
  toggle.parent(dock);
  toggle.attribute("aria-label", "Tank settings");
  toggle.attribute("aria-expanded", "false");
  toggle.html('<span class="tab-glyph">⚙</span><span class="tab-label">Tank</span>');
  toggle.mousePressed(() => {
    dock.toggleClass("open");
    toggle.attribute("aria-expanded", dock.hasClass("open") ? "true" : "false");
  });

  const controlPanel = createDiv();
  controlPanel.addClass("control-panel");
  controlPanel.parent(wrapper);

  const seedSection = panelSection(controlPanel, "World");
  const seedLabel = createDiv("Seed");
  seedLabel.parent(seedSection);
  seedLabel.addClass("seed-label");
  const seedInput = createInput(seed);
  seedInput.parent(seedSection);
  seedInput.input(() => { seed = seedInput.value(); });
  const regenButton = createButton("Regenerate with seed");
  regenButton.parent(seedSection);
  regenButton.addClass("panel-button");
  regenButton.mousePressed(() => {
    fishArray = [];
    planktonArray = [];
    selectedFish = null;
    seededRandom = seededRandomGenerator(seed || "fishtank");
    resetBloom();
    generateRandomFish(10, true);
    generateInitialPlankton(initialPlanktonCount, true);
  });
  note(seedSection, "The same seed rebuilds the same opening cast.");

  const timeSection = panelSection(controlPanel, "Time");
  tickLabel = createDiv("Speed: " + tickSpeed.toFixed(2) + "x");
  tickLabel.parent(timeSection);
  tickLabel.addClass("tick-label");
  tickSlider = createSlider(0.1, 3, 1, 0.01);
  tickSlider.parent(timeSection);
  tickSlider.style("width", "100%");

  const waterSection = panelSection(controlPanel, "Water");
  salinityLabel = createDiv("Salinity: " + salinityLevel + "%");
  salinityLabel.parent(waterSection);
  salinityLabel.addClass("salinity-label");
  salinitySlider = createSlider(0, 100, 50, 1);
  salinitySlider.parent(waterSection);
  salinitySlider.style("width", "100%");
  note(waterSection, "The middle band follows this slider. Fresh water stays on the left and salt on the right, and both drift, so more than one kind of fish can last.");

  const foodSection = panelSection(controlPanel, "Food");
  const planktonStaticLabel = createDiv("Plankton rate");
  planktonStaticLabel.parent(foodSection);
  planktonStaticLabel.addClass("salinity-label");
  planktonRateSlider = createSlider(0, 100, 50);
  planktonRateSlider.parent(foodSection);
  planktonRateSlider.style("width", "100%");
  planktonRateLabel = createDiv("Rate: 50%");
  planktonRateLabel.parent(foodSection);
  planktonRateLabel.addClass("salinity-label");
  note(foodSection, "A bloom also drops extra food in one band at a time. Drag the canister over the water and let go to feed a spot by hand.");

  const fishSection = panelSection(controlPanel, "Fish");
  const customFishBtn = createButton("Custom fish creator");
  customFishBtn.parent(fishSection);
  customFishBtn.addClass("panel-button");
  customFishBtn.mousePressed(() => showCustomFishPanel());
  const spawnButton = createButton("Spawn random fish");
  spawnButton.parent(fishSection);
  spawnButton.addClass("panel-button");
  spawnButton.mousePressed(spawnRandomFishFromJSON);
  const guideButton = createButton("Show the guide");
  guideButton.parent(fishSection);
  guideButton.addClass("panel-button panel-button-quiet");
  guideButton.mousePressed(() => startTankGuide(true));

  const hud = createDiv();
  hud.addClass("hud");
  hud.parent(document.body);
  fishCountChip = createDiv("0 swimming");
  fishCountChip.addClass("hud-chip");
  fishCountChip.parent(hud);
  bloomChip = createDiv("Bloom");
  bloomChip.addClass("hud-chip");
  bloomChip.parent(hud);
  const hudGuide = createButton("Guide");
  hudGuide.addClass("hud-chip hud-button");
  hudGuide.parent(hud);
  hudGuide.mousePressed(() => startTankGuide(true));

  sidePanel = new SidePanel();
  almanac.setup();
  startTankGuide(false);
}

function panelSection(parent, kicker) {
  const section = createDiv();
  section.addClass("panel-section");
  section.parent(parent);
  const label = createDiv(kicker);
  label.addClass("panel-kicker");
  label.parent(section);
  return section;
}

function note(parent, text) {
  const line = createDiv(text);
  line.addClass("panel-note");
  line.parent(parent);
  return line;
}
function cloneSelectedFish(fish) {
  const cloneTraits = {
    name: fish.name + " (Clone)",
    speed: fish.traitSpeed || fish.speed,
    finSize: fish.finSize,
    size: fish.size,
    color: fish.color,
    accent: fish.accentColor(),
    aggression: fish.aggression,
    lifespan: fish.lifespan,
    health: fish.maxHealth || 100,
    salinityPreference: fish.salinityPreference,
    salinityTolerance: fish.salinityTolerance,
    diet: fish.diet,
    bodyRatio: fish.bodyRatio,
    pattern: fish.pattern,
    eyeScale: fish.eyeScale,
    tailSpread: fish.tailSpread,
    generation: fish.generation || 0
  };
  const x = constrain(fish.x + 28, TANK.left(), TANK.right());
  const y = constrain(fish.y + 18, TANK.top(), TANK.bottom());
  fishArray.push(new Fish(x, y, cloneTraits));
}





function closeCustomFishPanel() {
  if (!customFishPanel) return;
  if (customFishPanel._preview) customFishPanel._preview.remove();
  if (customFishPanel._backdrop) customFishPanel._backdrop.remove();
  customFishPanel.remove();
  customFishPanel = null;
}

function showCustomFishPanel(traits) {
  closeCustomFishPanel();
  customFishInputs = {};

  const backdrop = createDiv();
  backdrop.addClass("modal-backdrop");
  backdrop.parent(document.body);
  backdrop.mousePressed(closeCustomFishPanel);

  customFishPanel = createDiv();
  customFishPanel.addClass("custom-fish-panel");
  customFishPanel.parent(document.body);
  customFishPanel._backdrop = backdrop;

  const head = createDiv();
  head.addClass("creator-head");
  head.parent(customFishPanel);
  const titles = createDiv();
  titles.parent(head);
  const kicker = createDiv("By hand");
  kicker.addClass("inspector-kicker");
  kicker.parent(titles);
  const title = createElement("h2", "Custom fish");
  title.parent(titles);
  const closeBtn = createButton("×");
  closeBtn.addClass("icon-btn");
  closeBtn.attribute("aria-label", "Close creator");
  closeBtn.parent(head);
  closeBtn.mousePressed(closeCustomFishPanel);

  const preview = createImg("", "Preview of the custom fish");
  preview.addClass("creator-preview");
  preview.parent(customFishPanel);
  const previewPg = createGraphics(260, 110);
  previewPg.pixelDensity(2);
  customFishPanel._preview = previewPg;

  const saved = traits || {
    name: "MyFish",
    speed: 2,
    finSize: 15,
    size: 30,
    color: "#33aaff",
    aggression: 0.4,
    lifespan: 140,
    health: 100,
    salinityPreference: 50,
    salinityTolerance: 20,
    bodyRatio: 0.6,
    pattern: 0,
    diet: "herbivore"
  };

  const dietSelect = createSelect();
  dietSelect.option("herbivore");
  dietSelect.option("carnivore");
  dietSelect.value(saved.diet || "herbivore");

  const patternSelect = createSelect();
  for (let i = 0; i < PATTERN_NAMES.length; i++) patternSelect.option(PATTERN_NAMES[i], String(i));
  patternSelect.value(String(saved.pattern || 0));

  const fields = [
    ["Name", "name", createInput(saved.name)],
    ["Speed", "speed", createSlider(0.5, 3.5, saved.speed, 0.05)],
    ["Fin size", "finSize", createSlider(5, 30, saved.finSize, 1)],
    ["Body size", "size", createSlider(15, 60, saved.size, 1)],
    ["Body shape", "bodyRatio", createSlider(0.45, 0.9, saved.bodyRatio || 0.6, 0.01)],
    ["Color", "color", createInput(saved.color, "color")],
    ["Aggression", "aggression", createSlider(0, 1, saved.aggression, 0.01)],
    ["Lifespan", "lifespan", createSlider(80, 300, saved.lifespan, 1)],
    ["Health", "health", createSlider(10, 200, saved.health, 1)],
    ["Salinity preference", "salinityPreference", createSlider(0, 100, saved.salinityPreference, 1)],
    ["Salinity tolerance", "salinityTolerance", createSlider(5, 50, saved.salinityTolerance, 1)],
    ["Pattern", "pattern", patternSelect],
    ["Diet", "diet", dietSelect]
  ];

  function refreshPreview() {
    const draft = readCustomTraits();
    const fish = new Fish(0, 0, draft);
    previewPg.clear();
    previewPg.push();
    previewPg.translate(150, 58);
    previewPg.scale(78 / Math.max(fish.size + fish.finSize, 20));
    fish.renderShape(previewPg);
    previewPg.pop();
    preview.attribute("src", previewPg.elt.toDataURL("image/png"));
  }

  for (let i = 0; i < fields.length; i++) {
    const label = createDiv(fields[i][0]);
    label.addClass("field-label");
    label.parent(customFishPanel);
    const input = fields[i][2];
    input.parent(customFishPanel);
    input.style("width", "100%");
    customFishInputs[fields[i][1]] = input;
    if (input.input) input.input(refreshPreview);
    if (input.changed) input.changed(refreshPreview);
  }

  const confirmBtn = createButton("Create fish");
  confirmBtn.parent(customFishPanel);
  confirmBtn.addClass("panel-button");
  confirmBtn.mousePressed(createCustomFish);
  refreshPreview();

  if (customFishHistory.length > 0) {
    const historyTitle = createDiv("Recent fish");
    historyTitle.addClass("field-label");
    historyTitle.parent(customFishPanel);
    const historyDiv = createDiv();
    historyDiv.addClass("history-row");
    historyDiv.parent(customFishPanel);
    for (let i = 0; i < customFishHistory.length; i++) {
      const quickBtn = createButton(customFishHistory[i].name || "Custom fish");
      quickBtn.addClass("history-chip");
      quickBtn.parent(historyDiv);
      const savedTraits = customFishHistory[i];
      quickBtn.mousePressed(() => showCustomFishPanel(savedTraits));
    }
  }
}

function readCustomTraits() {
  return {
    name: customFishInputs.name.value() || "MyFish",
    speed: Number(customFishInputs.speed.value()),
    finSize: Number(customFishInputs.finSize.value()),
    size: Number(customFishInputs.size.value()),
    bodyRatio: Number(customFishInputs.bodyRatio.value()),
    color: color(customFishInputs.color.value()),
    aggression: Number(customFishInputs.aggression.value()),
    lifespan: Number(customFishInputs.lifespan.value()),
    health: Number(customFishInputs.health.value()),
    salinityPreference: Number(customFishInputs.salinityPreference.value()),
    salinityTolerance: Number(customFishInputs.salinityTolerance.value()),
    pattern: Number(customFishInputs.pattern.value()),
    diet: customFishInputs.diet.value(),
    generation: 0
  };
}

function createCustomFish() {
  const traits = readCustomTraits();
  const x = random(TANK.left() + traits.size / 2, TANK.right() - traits.size / 2);
  const y = random(TANK.top() + traits.size / 2, TANK.bottom() - traits.size / 2);
  fishArray.push(new Fish(x, y, traits));

  const toSave = {
    name: traits.name,
    speed: traits.speed,
    finSize: traits.finSize,
    size: traits.size,
    bodyRatio: traits.bodyRatio,
    color: customFishInputs.color.value(),
    aggression: traits.aggression,
    lifespan: traits.lifespan,
    health: traits.health,
    salinityPreference: traits.salinityPreference,
    salinityTolerance: traits.salinityTolerance,
    pattern: traits.pattern,
    diet: traits.diet
  };
  customFishHistory.unshift(toSave);
  if (customFishHistory.length > 5) customFishHistory.pop();
  closeCustomFishPanel();
}


function draw() {
  // Pause the game if the almanac is visible
  if (almanac.visible) {
    almanac.display();
    return;
  }
  tickSpeed = tickSlider.value();
  salinityLevel = salinitySlider.value();
  tankbackground();

  let ratePct = planktonRateSlider.value();
  planktonCooldown = map(ratePct, 0, 100, 200, 10);

  planktonRateLabel.html(
    `Rate: ${nf(ratePct, 1)}%  (cooldown ${planktonCooldown.toFixed(0)} ms)`
  );

  
  updateAndDrawFish();
  updateAndDrawPlankton();
  showFishName();
  if (millis() - planktonTimer >= planktonCooldown/tickSpeed) {
    planktonTimer = millis();
    generatePlaknton();
  }
  
  
  tickLabel.html("Speed: " + tickSpeed.toFixed(2) + "x");
  salinityLabel.html("Salinity: " + salinityLevel + "%");

  drawFeeder();
  updateAndDrawFood();
  sidePanel.display(selectedFish);

  if (fishCountChip) {
    fishCountChip.html(fishArray.length + " swimming");
    bloomChip.html("Bloom · " + currentBloom().name);
  }
}

function showFishName() {
  let hovered = null;
  for (let i = fishArray.length - 1; i >= 0; i--) {
    const fish = fishArray[i];
    if (fish.alive && fish.isMouseOver()) {
      hovered = fish;
      break;
    }
  }
  if (!hovered || hovered === selectedFish) return;

  const label = hovered.name;
  push();
  textSize(13);
  const padX = 8;
  const boxW = textWidth(label) + padX * 2;
  const boxH = 22;
  let x = hovered.x + hovered.size * 0.35;
  let y = hovered.y - hovered.size * 0.45 - boxH;
  x = constrain(x, TANK.left() + 4, TANK.right() - boxW - 4);
  y = constrain(y, TANK.top() + 18, TANK.bottom() - boxH - 4);
  rectMode(CORNER);
  noStroke();
  fill(255, 250, 243, 235);
  rect(x, y, boxW, boxH, 8);
  fill(61, 41, 20);
  textAlign(LEFT, CENTER);
  text(label, x + padX, y + boxH / 2 + 1);
  pop();
}

/**
 * Generates COUNT number of random fish with varied traits
 */
function generateRandomFish(count, useSeededRandom = false) {
  for (let i = 0; i < count; i++) {
    const rand = useSeededRandom ? seededRandom : Math.random;
    
    let traits = {
      speed: lerp(0.5, 3, rand()), 
      finSize: lerp(5, 25, rand()),
      size: lerp(15, 50, rand()),
      color: color(
        lerp(50, 255, rand()),
        lerp(50, 255, rand()),
        lerp(50, 255, rand())
      ),
      aggression: rand(),
      lifespan: lerp(80, 250, rand()),
      salinityPreference: lerp(0, 100, rand()),
      salinityTolerance: lerp(8, 28, rand()),
      name: fishnames[floor(rand() * fishnames.length)],
      diet: rand() < 0.38 ? "carnivore" : "herbivore",
      bodyRatio: lerp(0.45, 0.88, rand()),
      pattern: floor(rand() * 4),
      eyeScale: lerp(0.7, 1.35, rand()),
      tailSpread: lerp(0.65, 1.6, rand()),
      generation: 0
    };

    // Position using seeded random
    let x = lerp(
      TANK.left() + traits.size/2, 
      TANK.right() - traits.size/2,
      rand()
    );
    let y = lerp(
      TANK.top() + traits.size/2, 
      TANK.bottom() - traits.size/2,
      rand()
    );

    let fish = new Fish(x, y, traits);
    fish.setInitialMotion(rand); // Set initial motion with seeded random
    fishArray.push(fish);
  }
}

// Helper function for linear interpolation
function lerp(min, max, t) {
  return min + (max - min) * t;
}

function breedFish(){
  spawnFishFromBreeding();
  savedStats1 = "nothing";
  savedStats2 = "nothing";
}

function saveFishStats() {
  if(savedStats1 == "nothing"){
    for (let fish of fishArray) {
      if (fish.isMouseOver()) {
        savedStats1 = {
          speed: fish.speed,
          finSize: fish.finSize,
          size: fish.size,
          color: fish.color,
          aggression: fish.aggression,
          lifespan: fish.lifespan,
          energy: fish.energy,
          salinityPreference: fish.salinityPreference,
          salinityTolerance: fish.salinityTolerance,
          name : fish.name
        }
          break;
              }
      savedStats1 = "nothing";
    }
  }
  else {
    for (let fish of fishArray){
      if(fish.isMouseOver()){
        savedStats2 = {
          speed: fish.speed,
          finSize: fish.finSize,
          size: fish.size,
          color: fish.color,
          aggression: fish.aggression,
          lifespan: fish.lifespan,
          energy: fish.energy,
          salinityPreference: fish.salinityPreference,
          salinityTolerance: fish.salinityTolerance,
          name: fish.name
      }
        breedFish();
        break;
      }
      savedStats2 = "nothing";
    }
  }

}


function mousePressed() {
  selectedFish = null;
  for (let fish of fishArray) {
    if (dist(mouseX, mouseY, fish.x, fish.y) < fish.size / 2) {
      selectedFish = fish;
      return;
    }
  }
  saveFishStats();
  //ends here

  mousePressedFeeder();
}

function mouseDragged() {
  mouseDraggedFeeder();
}

function mouseReleased() {
  mouseReleasedFeeder();
}
//SID E PANEL STUFF
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  bubbleCanvasW = 0;
  applyFeederLayout();
  if (almanac && almanac.layout) almanac.layout();
}

function keyPressed() {
  if (keyCode !== ESCAPE) return;
  if (almanac && almanac.visible) almanac.close();
  else if (customFishPanel) closeCustomFishPanel();
  else selectedFish = null;
}
