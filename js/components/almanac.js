// Almanac of every fish currently alive. Sized to the viewport, not the old fixed page.
class Almanac {
  constructor() {
    this.visible = false;
    this.button = null;
    this.root = null;
  }

  setup() {
    this.button = createImg("assets/fishalmanac.png", "Open the fish almanac");
    this.button.addClass("almanac-btn");
    this.button.attribute("title", "Fish almanac");
    this.button.mousePressed(() => this.toggle());
    this.button.elt.addEventListener("load", () => this.layout());

    this.root = createDiv();
    this.root.addClass("almanac-layer");
    this.root.addClass("is-hidden");
    this.root.parent(document.body);
    this.root.html(
      '<div class="almanac-backdrop" data-close="1"></div>' +
      '<section class="almanac-modal" role="dialog" aria-modal="true" aria-labelledby="almanac-title">' +
        '<header class="almanac-head">' +
          "<div>" +
            '<p class="inspector-kicker">Living record</p>' +
            '<h2 id="almanac-title">Fish Almanac</h2>' +
            '<p class="almanac-sub"></p>' +
          "</div>" +
          '<button type="button" class="icon-btn" data-close="1" aria-label="Close almanac">×</button>' +
        "</header>" +
        '<div class="almanac-scroll"><div class="almanac-grid"></div></div>' +
      "</section>"
    );

    this.root.elt.addEventListener("click", (event) => {
      if (event.target.closest("[data-close]")) this.close();
    });
    this.grid = this.root.elt.querySelector(".almanac-grid");
    this.sub = this.root.elt.querySelector(".almanac-sub");
    this.layout();
  }

  layout() {
    if (!this.button || typeof shelfMetrics !== "function") return;
    const place = shelfMetrics();
    const button = this.button.elt;
    button.style.position = "fixed";
    button.style.left = place.bookX + "px";
    button.style.top = place.bookY + "px";
    button.style.width = place.bookW + "px";
    button.style.height = place.bookH + "px";
  }

  toggle() {
    if (this.visible) this.close();
    else this.open();
  }

  open() {
    this.visible = true;
    document.body.classList.add("almanac-open");
    this.root.removeClass("is-hidden");
    this.button.addClass("is-hidden");
    this.render();
  }

  close() {
    this.visible = false;
    document.body.classList.remove("almanac-open");
    this.root.addClass("is-hidden");
    this.button.removeClass("is-hidden");
  }

  render() {
    const living = fishArray.filter((fish) => fish.alive);
    this.sub.textContent = living.length === 0
      ? "No fish in the tank right now."
      : living.length + (living.length === 1 ? " fish alive." : " fish alive.") + " Click one to follow it.";

    this.grid.innerHTML = "";
    if (living.length === 0) {
      const empty = document.createElement("p");
      empty.className = "almanac-empty";
      empty.textContent = "Spawn a fish from the Tank tab, or let the ones you add start breeding.";
      this.grid.appendChild(empty);
      return;
    }

    for (let i = 0; i < living.length; i++) {
      this.grid.appendChild(this.cardFor(living[i]));
    }
  }

  cardFor(fish) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "almanac-card " + (fish.diet === "carnivore" ? "is-carn" : "is-herb");
    card.title = "Show " + fish.name;

    const img = document.createElement("img");
    img.className = "almanac-portrait";
    img.alt = "";
    img.src = portraitURL(fish);

    const copy = document.createElement("div");
    copy.className = "almanac-copy";

    const title = document.createElement("h3");
    title.textContent = fish.name;

    const form = document.createElement("p");
    form.className = "almanac-form";
    form.textContent = fishFormLine(fish);

    const pills = document.createElement("div");
    pills.className = "inspector-pills";
    pills.appendChild(pill(fish.diet === "carnivore" ? "Carnivore" : "Herbivore", fish.diet === "carnivore" ? "pill-carn" : "pill-herb"));
    pills.appendChild(pill("Gen " + (fish.generation || 0), ""));
    pills.appendChild(pill(PATTERN_NAMES[fish.pattern] || "Solid", ""));

    const list = document.createElement("ul");
    const stats = [
      ["Age", String(Math.floor(fish.age / 10))],
      ["Energy", String(Math.max(0, Math.floor(fish.energy)))],
      ["Health", String(Math.max(0, Math.floor(fish.health)))],
      ["Speed", fish.speed.toFixed(2)],
      ["Size", fish.size.toFixed(1)],
      ["Aggression", Math.round(fish.aggression * 100) + "%"],
      ["Salinity", Math.round(fish.salinityPreference) + "% ±" + Math.round(fish.salinityTolerance)],
      ["State", stateLabel(fish.state)]
    ];
    for (let i = 0; i < stats.length; i++) {
      const item = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = stats[i][0];
      const value = document.createElement("b");
      value.textContent = stats[i][1];
      item.appendChild(label);
      item.appendChild(value);
      list.appendChild(item);
    }

    copy.appendChild(title);
    copy.appendChild(form);
    copy.appendChild(pills);
    copy.appendChild(list);
    card.appendChild(img);
    card.appendChild(copy);
    card.addEventListener("click", () => {
      selectedFish = fish;
      this.close();
    });
    return card;
  }

  display() {}
  update() {}
}

function pill(text, extra) {
  const node = document.createElement("span");
  node.className = "pill" + (extra ? " " + extra : "");
  node.textContent = text;
  return node;
}

function portraitURL(fish) {
  const pg = createGraphics(180, 100);
  pg.pixelDensity(2);
  pg.clear();
  pg.push();
  pg.translate(112, 52);
  const span = Math.max(fish.size + (fish.finSize || 0) * 0.85, fish.size * (fish.bodyRatio || 0.6));
  pg.scale(74 / Math.max(span, 1));
  fish.renderShape(pg);
  pg.pop();
  const url = pg.elt.toDataURL("image/png");
  pg.remove();
  return url;
}

let almanac = new Almanac();
