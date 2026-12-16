//fishclas.js

function geneJitter(rand) {
  return rand() + rand() + rand() - 1.5;
}

function mutateGene(value, sigma, min, max, rand) {
  const roll = rand();
  let spread = sigma;
  if (roll < 0.045) spread = Math.max(sigma * 5, (max - min) * 0.22);
  else if (roll < 0.16) spread = sigma * 2.3;
  return Math.min(max, Math.max(min, value + geneJitter(rand) * spread));
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h * 360, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const hue = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r;
  let g;
  let b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue(p, q, h + 1 / 3);
    g = hue(p, q, h);
    b = hue(p, q, h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function mutateColorValue(c1, c2, rand) {
  const mixed = lerpColor(color(c1), color(c2), 0.35 + rand() * 0.3);
  let [h, s, l] = rgbToHsl(red(mixed), green(mixed), blue(mixed));
  const leap = rand() < 0.05;
  h += geneJitter(rand) * (leap ? 46 : 10);
  s = Math.min(1, Math.max(0.28, s + geneJitter(rand) * 0.06));
  l = Math.min(0.78, Math.max(0.28, l + geneJitter(rand) * 0.05));
  const [r, g, b] = hslToRgb(h, s, l);
  return color(r, g, b);
}

class Fish {
  constructor(x, y, traits = {}, rand = Math.random) {
    this.x = x;
    this.y = y;
    this.name = traits.name || "Unnamed"; // Default name if not provided
    this.baseY = y; // used for tickspeed
    this.maxEnergy = traits.lifespan; // How long without eating before death
    this.invincibleTimer = 5; // seconds of invincibility after spawning
    this.traitSpeed    = traits.speed;    // baseline speed used for inheritance
    this.speed         = this.traitSpeed; // current, will be reset/boosted at runtime
    this.originalSpeed = this.traitSpeed; 
    this.finSize = traits.finSize;
    this.size = traits.size;
    this.color = traits.color;
    this.aggression = traits.aggression;
    this.lifespan = traits.lifespan;  
    this.age = 0;
    this.energy = 100; // Used for breeding and lifespan
    this.health = traits.health || 100; // Default to 100 if not defined
    this.maxHealth = 100;
    this.alive = true;
    //this.isSaltwater = traits.isSaltwater;
    this.salinityPreference = traits.salinityPreference || 50;
    this.salinityTolerance = traits.salinityTolerance || 20;//a fallback value if not provided
    this.diet = traits.diet || "herbivore";
    this.bodyRatio = Number(traits.bodyRatio) || 0.6;
    this.pattern = traits.pattern == null ? 0 : Number(traits.pattern);
    this.eyeScale = Number(traits.eyeScale) || 1;
    this.tailSpread = Number(traits.tailSpread) || 1;
    this.generation = traits.generation || 0;
    this.accent = traits.accent ? color(traits.accent) : null;
    this._crowd = 0;

    this.lastBreedTime = -Infinity; // timestamp of last breeding

    this.lastEatTime = -Infinity; // timestamp of last eating
    this.eatCooldown = 100;

    // this.attackCooldown = 0; might add this for carnivores since they are eating their children which makes it so they can't reproduce
    this.swimTime = random(TWO_PI);
    // motion properties
    this.swimOffset = rand() * TWO_PI;
    this.swimAmplitude = 4 + 4 * rand();
    this.swimFrequency = 0.05 + 0.05 * rand();
    
    this.setInitialMotion(rand);

  // Variables for state machine
  // and fish behavior

  this.heading = random(0, TWO_PI);
  this.heading = random(0, TWO_PI);
  this.decisionCooldown = 700; 
  this.lastDecisionTime = millis(); 
  this.state        = "wander";          // wander, hunt, flee
  this.stateTimer   = 10;                
  this.target       = null;              // current fish or plankton we’re focussed on
  this.visionRange  = 100;
               
  this.visionAngle  = PI * 0.65; // 65 degrees field of view
  this.maxStateDur  = { hunt: 4500, flee: 1000 };

  
  
  }


  /**
   * Sets the initial motion of the fish in a random direction, 
   * biases left or right for more natural swimming behavior.
   */
  setInitialMotion(rand = Math.random) {
    let angle = -PI/4 + (PI/2) * rand();
    if (rand() < 0.5) angle += PI;
    this.vx = cos(angle) * this.speed;
    this.vy = sin(angle) * this.speed * 0.3;
  }


  /**
   * determines if mouse is over the fish
   */ 

  isMouseOver() {
    return dist(mouseX, mouseY, this.x, this.y) < this.size / 2;
  }
  /**
   * Checks if fish is alive
   * We can possibly remove age and use energy instead
   * use lifespan as max energy
   * when energy=0, fish dies
   * maybe energy < 30%, fish moves slower?
   */
  isAlive() {
    if (this.energy <= 0 || this.health <= 0 ) {
      this.alive = false;
    } else {
      this.age += tickSpeed;
    }
    return this.alive;
  }

  /**
   * Checks if fish is within the tank. 
   * If not, change velocity to keep it within bounds.
   */
  checkBounds() {
    let bounced = false;
    if (this.x - this.size / 2 < TANK.left() || this.x + this.size / 2 > TANK.right()) {
      this.vx *= -1;
      bounced = true;
      this.x = constrain(this.x, TANK.left() + this.size / 2, TANK.right() - this.size / 2);
    }
    if (this.y - this.size / 2 < TANK.top() || this.y + this.size / 2 > TANK.bottom()) {
      this.vy *= -1;
      bounced = true;
      this.baseY = constrain(this.baseY, TANK.top() + this.size / 2, TANK.bottom() - this.size / 2);
    }
    if (bounced) this.swimOffset = random(TWO_PI);
  }

  /**
   *  updates motion per frame
   */
  move() {
    this.x += this.vx * tickSpeed;
    this.baseY += this.vy * tickSpeed;
    this.swimTime += this.swimFrequency * tickSpeed;
    this.y = this.baseY + sin(this.swimTime + this.swimOffset) * this.swimAmplitude;

   
  }
  /**
   *  Checks if this fish collides with another fish
   */

  checkCollision(fishArray) {
    for (let other of fishArray) {
      if (other !== this) {
        let dx = this.x - other.x;
        let dy = this.y - other.y;
        let distance = sqrt(dx * dx + dy * dy);
        let minDistance = (this.size + other.size) / 2;
        
        if (distance < minDistance) {
          // Collision detected
          return other;
        }
      }
    }
    return null;
  }


 /**
  * 
  *  Gets the environment around the fish.
  *  Returns an object with closest plankton, herbivore, and carnivore.
  */

  getEnvironment(planktonArray, fishArray) {
  const fwd      = createVector(this.vx, this.vy).normalize();   
  const inCone   = (x, y) => {
    const toObj   = createVector(x - this.x, y - this.y);
    const dist    = toObj.mag();
    if (dist > this.visionRange || dist === 0) return false;
    const angle   = acos(p5.Vector.dot(fwd, toObj.copy().normalize()));
    // return angle < this.visionAngle * 0.6;   // half-angle on either side
    return angle < this.visionAngle; 
  };

  let closestPlankton   = null, dPlankton   = Infinity;
  let closestHerbivore  = null, dHerbivore  = Infinity;
  let closestCarnivore  = null, dCarnivore  = Infinity;

  for (const p of planktonArray) {
    const d = dist(this.x, this.y, p.x, p.y);
    if (d < dPlankton && inCone(p.x, p.y)) { closestPlankton = p; dPlankton = d; }
  }

  for (const o of fishArray) {
    if (o === this || !o.alive) continue;
    const d = dist(this.x, this.y, o.x, o.y);
    if (!inCone(o.x, o.y)) continue;

    if (o.diet === "herbivore" && d < dHerbivore && o.size < this.size) {
      closestHerbivore = o; dHerbivore = d;
    } else if (o.diet === "carnivore" && d < dCarnivore) {
      closestCarnivore = o; dCarnivore = d;
    }
  }

  return { closestPlankton, closestHerbivore, closestCarnivore };
}


/**
 * STATE MACHINE FOR FISH BEHAVIOR
 */

decideAndAct(env) {
  // helper to steer toward (or away, by inverting target coords)
  const MAX_TURN = PI / 10;

function steerTowardAngle(targetAngle, boost = 1) {
  let diff = (targetAngle - this.heading + PI) % (TWO_PI) - PI;
  diff = constrain(diff, -MAX_TURN, MAX_TURN);
  this.heading = this.heading + diff;
  this.speed   = this.originalSpeed * boost;
  this.updateVelocityFromHeading();
}

  // ==== DECISION PHASE (only from wander) ====
  if (this.state === "wander") {
    // allow speed reset
    this.speed = this.originalSpeed;

    // if a carnivore is spotted first → flee
    if (this.diet === "herbivore" && env.closestCarnivore) {
      this.state      = "flee";
      this.target     = env.closestCarnivore;
      // this.speed     *= 1.5;
      this.stateTimer = this.maxStateDur.flee;

    // else if plankton is spotted → hunt
    } else if (this.diet === "herbivore" && env.closestPlankton) {
      //console.log(`${this.name} entering HUNT (plankton at ${nf(dist(this.x,this.y, env.closestPlankton.x, env.closestPlankton.y),1,1)}px)`); 
      this.state      = "hunt";
      this.target     = env.closestPlankton;
      this.stateTimer = this.maxStateDur.hunt;

    // carnivores hunt herbivores
    } else if (this.diet === "carnivore" && env.closestHerbivore) {
      this.state      = "hunt";
      this.target     = env.closestHerbivore;
      // this.speed     *= 1.2;
      this.stateTimer = this.maxStateDur.hunt;
    }
  }

  // ==== ACTION PHASE (steer & countdown) ====
  switch (this.state) {
    case "hunt":
      if (this.target && this.target.alive) {
        let targetAngle = atan2(this.target.y - this.y, this.target.x - this.x);
        steerTowardAngle.call(this, targetAngle, 1);
      }
      this.stateTimer -= deltaTime;
      if (this.stateTimer <= 0 || !this.target?.alive) {
        this.state = "wander";
        this.target = null;
      }
      break;

    case "flee":
      if (this.target && this.target.alive) {
        let awayAngle = atan2( this.y - this.target.y,
                              this.x - this.target.x );
        steerTowardAngle.call(this, awayAngle, 1.2);
      }
      this.stateTimer -= deltaTime;
      if (this.stateTimer <= 0) {
        this.state = "wander";
        this.target = null;
      }
      break;

    case "wander":
      const jitter = random(-MAX_TURN/2, MAX_TURN/2);
      this.heading += jitter;
      this.comfortBias();
      this.updateVelocityFromHeading();
      break;

    default:
      break;
  }
}

  /**
   *  Checks if this fish can eat the other fish
   */

  updateVelocityFromHeading() {
    this.vx = cos(this.heading) * this.speed;
    this.vy = sin(this.heading) * this.speed * 0.4;
  }

  eatFish(other) {
    if (this === other || !other.alive || this.attackCooldown > 0) return false;
    

    if (other.invincibleTimer > 0) {
      return false;
    }
    // Check eating cooldown
    let now = millis();
    if (now - this.lastEatTime < this.eatCooldown) {
      return false; // Still on cooldown
    }

    // Calculate base damage based on size, aggression, and difference
    const baseDamage = (this.size * 0.5 + this.aggression * 8) - (other.size * 0.25);
    const finalDamage = max(baseDamage, 5); // Minimum dmg

    other.health -= finalDamage;
    this.lastEatTime = now; // Reset cooldown timer

    // console.log(`${this.diet} fish attacked ${other.diet}, dealing ${finalDamage.toFixed(1)} damage (HP left: ${other.health.toFixed(1)})`);

    if (other.health <= 0) {
      other.alive = false;
      this.energy += other.size * 5; // Reward only on kill
      // console.log(`${this.diet} fish killed and ate ${other.diet}`);
      return true;
    }

    return false;
  }

    /**
     *  Checks if this fish can breed with the other fish
     */
    breed(other) {
      // Current time in milliseconds
      let now = millis();
      
      // Breeding cooldown (2 seconds)
      let breedCooldown = 2000;
      
      // Check all breeding conditions
      if (
        // Check if either fish is on cooldown
        (now - this.lastBreedTime < breedCooldown) ||
        (now - other.lastBreedTime < breedCooldown) ||
        
        // Check if either fish is too young (age in frames)
        (this.age < 100) ||
        (other.age < 100) ||
        
        // Check if either fish has insufficient energy
        (this.energy < 30) ||
        (other.energy < 30) ||
        
        // Check salinity compatibility
        (Math.abs(this.salinityPreference - other.salinityPreference) > 
         Math.min(this.salinityTolerance, other.salinityTolerance))) {
        
        return null; // Breeding conditions not met
      }
    
      // Blend the parents, then mutate. Most changes are small so selection
      // still accumulates. A few are leaps, so new forms keep appearing.
      let rand = seededRandom; // Use seeded random for consistency
      let diet = this.diet === other.diet ? this.diet : (rand() < 0.5 ? this.diet : other.diet);
      if (rand() < 0.06) diet = diet === "herbivore" ? "carnivore" : "herbivore";
      let pattern = rand() < 0.5 ? this.pattern : other.pattern;
      if (rand() < 0.14) pattern = floor(rand() * 4);
      let newTraits = {
        speed: mutateGene((this.traitSpeed + other.traitSpeed) / 2, 0.16, 0.45, 4.2, rand),
        size: mutateGene((this.size + other.size) / 2, 3.2, 14, 68, rand),
        finSize: mutateGene((this.finSize + other.finSize) / 2, 2.1, 6, 36, rand),
        color: mutateColorValue(this.color, other.color, rand),
        accent: mutateColorValue(this.accentColor(), other.accentColor(), rand),
        aggression: mutateGene((this.aggression + other.aggression) / 2, 0.08, 0, 1, rand),
        lifespan: mutateGene((this.lifespan + other.lifespan) / 2, 12, 70, 360, rand),
        salinityPreference: mutateGene((this.salinityPreference + other.salinityPreference) / 2, 6, 0, 100, rand),
        salinityTolerance: mutateGene((this.salinityTolerance + other.salinityTolerance) / 2, 3, 6, 45, rand),
        bodyRatio: mutateGene((this.bodyRatio + other.bodyRatio) / 2, 0.045, 0.42, 0.92, rand),
        eyeScale: mutateGene((this.eyeScale + other.eyeScale) / 2, 0.06, 0.65, 1.5, rand),
        tailSpread: mutateGene(((this.tailSpread || 1) + (other.tailSpread || 1)) / 2, 0.08, 0.6, 1.8, rand),
        pattern: pattern,
        generation: Math.max(this.generation || 0, other.generation || 0) + 1,
        name: fishnames[floor(rand() * fishnames.length)],
        diet: diet,
        health: 100
      };
    
      // Set breeding cooldowns
      this.lastBreedTime = now;
      other.lastBreedTime = now;
      
      // Reduce energy from breeding
      this.energy -= 30;
      other.energy -= 30;
    
      return new Fish(
        (this.x + other.x) / 2,
        (this.y + other.y) / 2,
        newTraits,
        rand
      );
    }

  update(fishArray) {
    if (!this.isAlive()) {
      fishArray.splice(fishArray.indexOf(this), 1);
      return;
    }

    // if (this.health <= 0) {
    //   this.alive = false;
    //   return;
    // }

    if (this.invincibleTimer > 0) {
        this.invincibleTimer -= tickSpeed / 60; // Assuming 60 FPS base
    }

    //speed increases energy consumption
    const speedFactor = this.speed || 1;
    const sizeFactor = this.size || 1;
    this.energy -= 0.001 * speedFactor * sizeFactor * tickSpeed;

    if (frameCount % 12 === 0) {
      let crowd = 0;
      for (let n = 0; n < fishArray.length; n++) {
        const neighbor = fishArray[n];
        if (neighbor === this || !neighbor.alive || neighbor.diet !== this.diet) continue;
        if (Math.abs(neighbor.salinityPreference - this.salinityPreference) > 14) continue;
        if (dist(this.x, this.y, neighbor.x, neighbor.y) < 72) crowd++;
      }
      this._crowd = crowd;
    }
    if (this._crowd > 3) {
      this.energy -= 0.007 * (this._crowd - 3) * tickSpeed;
    }

    // Local water, not just the slider. Edge bands stay fresh and salt
    // while the middle band follows the salinity control.
    const deviation = Math.abs(localSalinity(this.x) - this.salinityPreference);
    if (deviation > this.salinityTolerance) {
      const overTolerance = deviation - this.salinityTolerance;

      // Quadratic penalty: further away = much more damage
      const penalty = Math.pow(overTolerance, 2) * 0.001; // 

      this.health -= penalty * tickSpeed;
      

    }
   // Decision-making cooldown
  // BEFORE any collision / movement code:
if (millis() - this.lastDecisionTime > this.decisionCooldown) {
  const env = this.getEnvironment(planktonArray, fishArray);
  this.decideAndAct(env);
  this.lastDecisionTime = millis();
}

    // Collision Check
    let other = this.checkCollision(fishArray);
    if (other) {
      // Attempt to breed first
      let offspring = this.breed(other);
      if (offspring) {
        fishArray.push(offspring);
      // Attempt to eat if breeding didnt work
      } else if (this.diet === "carnivore" && other.diet !== "plankton" && this.eatFish(other) && other.invincibleTimer <= 0) {
        fishArray.splice(fishArray.indexOf(other), 1);
      }
    }
    this.move();
    this.checkBounds();

    //natural regeneration
    if (this.energy > 100 && this.health < this.maxHealth) {
      this.health = min(this.maxHealth, this.health + 10 * (tickSpeed / 60));
    }

  }

 
  accentColor() {
    if (this.accent) return this.accent;
    const [h, s, l] = rgbToHsl(red(this.color), green(this.color), blue(this.color));
    const [r, g, b] = hslToRgb(
      h + 28,
      Math.min(1, s * 0.8 + 0.08),
      Math.min(0.84, Math.max(0.35, l * 0.7 + 0.22))
    );
    this.accent = color(r, g, b);
    return this.accent;
  }

  comfortBias() {
    const sample = 48;
    const prefer = this.salinityPreference;
    const here = Math.abs(prefer - localSalinity(this.x));
    if (here <= this.salinityTolerance * 0.55) return;
    const left = Math.abs(prefer - localSalinity(this.x - sample));
    const right = Math.abs(prefer - localSalinity(this.x + sample));
    if (left >= here && right >= here) return;
    const dir = left < right ? Math.PI : 0;
    let diff = dir - this.heading;
    diff = (diff + Math.PI) % (Math.PI * 2);
    if (diff < 0) diff += Math.PI * 2;
    diff -= Math.PI;
    this.heading += Math.max(-0.09, Math.min(0.09, diff));
  }

  display() {
    push();
    translate(this.x, this.y);
    const angle = atan2(this.vy, this.vx);
    rotate(angle);
    if (this.vx < 0) scale(1, -1);
    if (typeof selectedFish !== "undefined" && selectedFish === this) {
      noFill();
      stroke(255, 206, 110, 230);
      strokeWeight(3);
      ellipse(0, 0, this.size + 16, this.size * (this.bodyRatio || 0.6) + 16);
    }
    this.renderShape(window);
    pop();
  }

  renderShape(g) {
    const s = this.size;
    const ratio = this.bodyRatio || 0.6;
    const bodyH = s * ratio;
    const fins = this.finSize || s * 0.4;
    const spread = this.tailSpread || 1;
    const eyeScale = this.eyeScale || 1;
    const accent = this.accentColor();

    g.push();
    g.stroke(this.diet === "carnivore" ? g.color(196, 62, 62) : g.color(36, 140, 78));
    g.strokeWeight(Math.max(1.25, s * 0.045));
    g.fill(this.color);
    g.ellipse(0, 0, s, bodyH);

    if (this.pattern === 1) {
      g.noStroke();
      g.fill(accent);
      const spots = [[-0.22, -0.08, 0.14], [-0.02, 0.1, 0.12], [0.16, -0.06, 0.11], [-0.18, 0.12, 0.09]];
      for (let i = 0; i < spots.length; i++) {
        g.ellipse(s * spots[i][0], bodyH * spots[i][1], s * spots[i][2], s * spots[i][2] * 0.82);
      }
    } else if (this.pattern === 2) {
      g.stroke(accent);
      g.strokeWeight(Math.max(1, s * 0.035));
      for (let i = -1; i <= 1; i++) {
        const x = i * s * 0.12;
        g.line(x - s * 0.02, -bodyH * 0.22, x - s * 0.08, bodyH * 0.22);
      }
    } else if (this.pattern === 3) {
      g.noStroke();
      g.fill(accent);
      g.ellipse(-s * 0.02, bodyH * 0.08, s * 0.62, bodyH * 0.32);
    }

    g.noStroke();
    g.fill(255, 255, 255, 36);
    g.ellipse(s * 0.05, -bodyH * 0.16, s * 0.36, bodyH * 0.22);

    g.fill(g.lerpColor(g.color(this.color), g.color(255), 0.2));
    g.ellipse(s * 0.25, 0, s * 0.5, s * 0.5 * ratio);

    g.fill(g.lerpColor(g.color(this.color), g.color(255), 0.45));
    const tailH = s * 0.5 * spread;
    g.triangle(-s / 2, 0, -s / 2 - fins, -tailH / 3, -s / 2 - fins, tailH / 3);

    g.fill(g.lerpColor(g.color(this.color), g.color(255), 0.3));
    g.beginShape();
    g.vertex(-s * 0.1, -bodyH * 0.45);
    g.bezierVertex(0, -bodyH * 0.45 - fins * 0.85, fins * 0.45, -bodyH * 0.45 - fins * 0.7, s * 0.18, -bodyH * 0.42);
    g.endShape(CLOSE);

    g.fill(g.lerpColor(g.color(this.color), g.color(0), 0.2));
    g.ellipse(0, bodyH * 0.36, fins * 0.7, fins * 0.28);

    const eyeR = s * 0.13 * eyeScale;
    g.fill(255);
    g.ellipse(s * 0.18, -bodyH * 0.16, eyeR, eyeR);
    g.fill(40, 30, 30);
    g.ellipse(s * 0.2, -bodyH * 0.16, eyeR * 0.52, eyeR * 0.52);
    g.fill(255, 255, 255, 200);
    g.ellipse(s * 0.22, -bodyH * 0.2, eyeR * 0.22, eyeR * 0.22);

    if (this.aggression > 0.55) {
      g.stroke(60, 30, 30);
      g.strokeWeight(Math.max(1.5, s * 0.045));
      g.line(s * 0.1, -bodyH * 0.34, s * 0.26, -bodyH * 0.24);
      g.noStroke();
    }

    if (this.diet === "carnivore") {
      g.noStroke();
      g.fill(90, 36, 36);
      g.triangle(s * 0.3, bodyH * 0.04, s * 0.42, bodyH * 0.16, s * 0.3, bodyH * 0.2);
    } else {
      g.stroke(80, 40, 40);
      g.strokeWeight(Math.max(1, s * 0.03));
      g.noFill();
      g.arc(s * 0.28, bodyH * 0.08, s * 0.1, s * 0.06, 0, Math.PI);
    }
    g.pop();
  }
}