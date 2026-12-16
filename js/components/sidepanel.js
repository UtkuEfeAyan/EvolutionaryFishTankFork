// Live record for the fish under the cursor's last click.
class SidePanel {
  constructor() {
    this.root = createDiv();
    this.root.addClass("inspector");
    this.root.addClass("is-empty");
    this.root.parent(document.body);
    this.root.html(
      '<div class="inspector-empty">' +
        '<p class="inspector-kicker">Selected fish</p>' +
        "<h2>Click a fish</h2>" +
        "<p>Health, diet, generation, and how well it fits the water it is in show up here.</p>" +
      "</div>" +
      '<article class="inspector-card">' +
        '<header class="inspector-head">' +
          "<div>" +
            '<p class="inspector-kicker">Selected fish</p>' +
            '<h2 data-field="name"></h2>' +
            '<p class="inspector-form" data-field="form"></p>' +
          "</div>" +
          '<button type="button" class="icon-btn inspector-close" aria-label="Close details">×</button>' +
        "</header>" +
        '<div class="inspector-pills">' +
          '<span class="pill" data-field="diet"></span>' +
          '<span class="pill" data-field="state"></span>' +
          '<span class="pill" data-field="gen"></span>' +
          '<span class="pill pill-fit" data-field="fit"></span>' +
        "</div>" +
        '<img class="inspector-fish" alt="" />' +
        '<div class="meter-block">' +
          '<div class="meter-label"><span>Energy</span><span data-field="energy"></span></div>' +
          '<div class="meter meter-energy"><span data-bar="energy"></span></div>' +
        "</div>" +
        '<div class="meter-block">' +
          '<div class="meter-label"><span>Health</span><span data-field="health"></span></div>' +
          '<div class="meter meter-health"><span data-bar="health"></span></div>' +
        "</div>" +
        '<dl class="stat-list">' +
          statRow("Age", "age") +
          statRow("Speed", "speed") +
          statRow("Size", "size") +
          statRow("Fins", "fins") +
          statRow("Aggression", "aggression") +
          statRow("Salinity", "salinity") +
          statRow("Water", "water") +
          statRow("Pattern", "pattern") +
        "</dl>" +
        '<button type="button" class="panel-button clone-btn">Clone fish</button>' +
      "</article>"
    );

    const root = this.root.elt;
    this.fields = {};
    root.querySelectorAll("[data-field]").forEach((node) => {
      this.fields[node.getAttribute("data-field")] = node;
    });
    this.bars = {
      energy: root.querySelector('[data-bar="energy"]'),
      health: root.querySelector('[data-bar="health"]')
    };
    this.portraitImg = root.querySelector(".inspector-fish");
    this.shown = null;

    root.querySelector(".inspector-close").addEventListener("click", () => {
      selectedFish = null;
    });
    root.querySelector(".clone-btn").addEventListener("click", (event) => {
      event.stopPropagation();
      if (selectedFish && selectedFish.alive) cloneSelectedFish(selectedFish);
    });
  }

  display(fish) {
    if (fish && (!fish.alive || fishArray.indexOf(fish) === -1)) fish = null;
    if (!fish) {
      this.shown = null;
      this.root.addClass("is-empty");
      return;
    }

    this.root.removeClass("is-empty");
    if (this.shown !== fish) {
      this.shown = fish;
      this.paint(fish);
    }

    const fit = fitnessLabel(fish);
    this.fields.name.textContent = fish.name;
    this.fields.form.textContent = fishFormLine(fish);
    this.fields.diet.textContent = fish.diet === "carnivore" ? "Carnivore" : "Herbivore";
    this.fields.diet.className = "pill " + (fish.diet === "carnivore" ? "pill-carn" : "pill-herb");
    this.fields.state.textContent = stateLabel(fish.state);
    this.fields.gen.textContent = "Gen " + (fish.generation || 0);
    this.fields.fit.textContent = fit;
    this.fields.fit.className = "pill pill-fit fit-" + fit.toLowerCase();

    const energyMax = Math.max(fish.maxEnergy || 100, fish.energy, 1);
    const energyPct = Math.max(0, Math.min(100, (fish.energy / energyMax) * 100));
    const healthPct = Math.max(0, Math.min(100, (fish.health / (fish.maxHealth || 100)) * 100));
    this.fields.energy.textContent = Math.max(0, fish.energy).toFixed(0);
    this.fields.health.textContent = Math.max(0, fish.health).toFixed(0);
    this.bars.energy.style.width = energyPct + "%";
    this.bars.health.style.width = healthPct + "%";

    this.fields.age.textContent = String(Math.floor(fish.age / 10));
    this.fields.speed.textContent = fish.speed.toFixed(2);
    this.fields.size.textContent = fish.size.toFixed(1);
    this.fields.fins.textContent = fish.finSize.toFixed(0);
    this.fields.aggression.textContent = Math.round(fish.aggression * 100) + "%";
    this.fields.salinity.textContent = Math.round(fish.salinityPreference) + "%  ±" + Math.round(fish.salinityTolerance);
    this.fields.water.textContent = Math.round(localSalinity(fish.x)) + "%";
    this.fields.pattern.textContent = PATTERN_NAMES[fish.pattern] || "Solid";
  }

  paint(fish) {
    const pg = createGraphics(180, 104);
    pg.pixelDensity(2);
    pg.clear();
    pg.push();
    pg.translate(108, 54);
    const span = Math.max(fish.size + (fish.finSize || 0), fish.size * (fish.bodyRatio || 0.6));
    pg.scale(72 / Math.max(span, 1));
    fish.renderShape(pg);
    pg.pop();
    this.portraitImg.src = pg.elt.toDataURL("image/png");
    pg.remove();
  }
}

function statRow(label, key) {
  return "<div><dt>" + label + "</dt><dd data-field=\"" + key + "\"></dd></div>";
}
