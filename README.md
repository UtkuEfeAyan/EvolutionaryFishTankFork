# Evolutionary Fish Tank

An interactive, browser-based fish tank simulation where fish evolve over time through natural selection, predation, and genetic inheritance — built with [p5.js](https://p5js.org/).

🔗 **[Live Demo on GitHub Pages](https://UtkuEfeAyan.github.io/Evolutionary-Fish-Tank/)**

---

## Overview

Fish live in a shared tank, eat plankton or each other, breed with compatible partners, and pass on their traits to offspring — with small random mutations each generation. Over time, the population naturally adapts to the conditions you set.

## Features

- **Evolutionary genetics** — offspring inherit blended traits (speed, size, fins, body shape, pattern, eye size, tail, color, aggression, lifespan, salinity preference) with small mutations and occasional larger leaps, including rare diet changes
- **Three drifting waters** — fresh, brackish, and salt bands move across the tank. The salinity slider drives the middle band. Fish drift toward water that fits them, and a rotating bloom feeds one band at a time
- **Two diets** — herbivores eat plankton; carnivores hunt herbivores. Outlines stay green and red
- **State machine AI** — fish wander, hunt prey, or flee predators based on a cone-shaped field of vision
- **Salinity system** — each fish has a preferred salinity and a tolerance; water outside that range costs health, and crowded lookalikes compete
- **Fish record** — click any fish for a live card: energy, health, generation, pattern, and whether it is thriving where it swims
- **Fish Almanac** — a viewport-sized record of every fish alive. Click a card to follow that fish
- **Guide** — a short first-visit tour of the book, the canister, the Tank tab, and the three waters
- **Custom fish creator** — design and spawn your own fish with hand-picked traits
- **Clone fish** — clone a selected fish directly into the tank
- **Real-time controls**:
  - **Tick speed** slider — fast-forward or slow down simulation time
  - **Plankton rate** slider — control how quickly new plankton spawns
  - **Salinity** slider — adjust the tank's salt level and watch fish adapt (or die)

## Controls

| Action | How |
|---|---|
| Inspect a fish | Click on any fish |
| Dismiss the record | Click elsewhere in the tank, the ×, or Escape |
| Open settings | Click the **Tank** tab on the left edge |
| Adjust tick speed, plankton, or salinity | Use the sliders in the Tank tab |
| Clone selected fish | Click **Clone fish** on its record |
| Create a custom fish | Use **Custom fish creator** in the Tank tab |
| Open the almanac | Click the book on the lower-left shelf |
| Replay the guide | Click **Guide** |

## Tech Stack

- **[p5.js](https://p5js.org/) v1.9.0** — rendering and animation
- Vanilla HTML / CSS / JavaScript — no build step required

## Running Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/UtkuEfeAyan/Evolutionary-Fish-Tank.git
   ```
2. Open `index.html` in your browser (a local server is recommended to avoid CORS issues with asset loading, e.g. `npx serve .` or the VS Code Live Server extension).

## Project Structure

```
Evolutionary-Fish-Tank/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── sketch.js               # Main p5.js setup/draw loop and global state
│   └── components/
│       ├── fishclass.js        # Fish class (traits, AI, breeding, display)
│       ├── updatefish.js       # Fish update logic
│       ├── planktonclass.js    # Plankton class
│       ├── updateplankton.js   # Plankton update logic
│       ├── tankbackground.js   # Tank background rendering
│       ├── habitats.js         # Drifting fresh / brackish / salt bands and blooms
│       ├── sidepanel.js        # Selected-fish record
│       ├── almanac.js          # Living fish almanac
│       ├── tour.js             # First-visit guide
│       └── feeder.js           # Draggable food canister
└── assets/
    ├── fish.json               # Starting fish data
    ├── fishnames.json          # Random fish name pool
    └── *.png                   # Images used in the UI
```
