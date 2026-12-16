// Short first-visit guide. Replay from the Guide chip or the Tank tab.

const GUIDE_STEPS = [
  {
    title: "This tank evolves",
    body: "Fish breed when they meet and pass traits on, with a mutation each time. A green outline grazes on plankton. A red outline hunts other fish."
  },
  {
    title: "Click a fish",
    body: "Click any fish for its live record: health, energy, generation, and whether the water it is swimming in suits it. Clone drops an exact copy beside it."
  },
  {
    title: "The shelf",
    body: "The book on the lower left opens the almanac of every fish alive. The canister is food. Drag it over the water and let go."
  },
  {
    title: "The Tank tab",
    body: "The wooden Tank tab on the left edge opens speed, salinity, plankton, and the seed. It stays a full panel, pinned to the side of the screen."
  },
  {
    title: "Three kinds of water",
    body: "Fresh, brackish, and salt bands drift across the tank, and a bloom feeds one band at a time. Fish last longer in water that matches them, so different shapes and diets can thrive together."
  }
];

let guideLayer = null;
let guideStep = 0;

function startTankGuide(force) {
  if (!force) {
    try {
      if (localStorage.getItem("melvins-tank-guide") === "done") return;
    } catch (err) {
      // Storage can be blocked. Still show the guide once this load.
    }
  }
  openGuideStep(0);
}

function finishTankGuide() {
  try {
    localStorage.setItem("melvins-tank-guide", "done");
  } catch (err) {
    // Ignore. The guide simply shows again next visit.
  }
  if (guideLayer) {
    guideLayer.remove();
    guideLayer = null;
  }
}

function openGuideStep(index) {
  guideStep = index;
  if (!guideLayer) {
    guideLayer = createDiv();
    guideLayer.addClass("guide-layer");
    guideLayer.parent(document.body);
  }

  const step = GUIDE_STEPS[guideStep];
  const last = guideStep === GUIDE_STEPS.length - 1;
  guideLayer.html("");

  const backdrop = createDiv();
  backdrop.addClass("guide-backdrop");
  backdrop.parent(guideLayer);
  backdrop.mousePressed(finishTankGuide);

  const card = createDiv();
  card.addClass("guide-card");
  card.parent(guideLayer);
  card.attribute("role", "dialog");
  card.attribute("aria-modal", "true");

  const kicker = createDiv("How to look at the tank  ·  " + (guideStep + 1) + " of " + GUIDE_STEPS.length);
  kicker.addClass("inspector-kicker");
  kicker.parent(card);

  const title = createElement("h2", step.title);
  title.parent(card);

  const body = createElement("p", step.body);
  body.parent(card);

  const dots = createDiv();
  dots.addClass("guide-dots");
  dots.parent(card);
  for (let i = 0; i < GUIDE_STEPS.length; i++) {
    const dot = createDiv();
    dot.addClass("guide-dot");
    if (i === guideStep) dot.addClass("is-on");
    dot.parent(dots);
  }

  const actions = createDiv();
  actions.addClass("guide-actions");
  actions.parent(card);

  const skip = createButton("Skip");
  skip.addClass("text-button");
  skip.parent(actions);
  skip.mousePressed(finishTankGuide);

  const nav = createDiv();
  nav.addClass("guide-nav");
  nav.parent(actions);

  if (guideStep > 0) {
    const back = createButton("Back");
    back.addClass("panel-button panel-button-quiet");
    back.parent(nav);
    back.mousePressed(() => openGuideStep(guideStep - 1));
  }

  const next = createButton(last ? "Enter the tank" : "Next");
  next.addClass("panel-button");
  next.parent(nav);
  next.mousePressed(() => {
    if (last) finishTankGuide();
    else openGuideStep(guideStep + 1);
  });
}
