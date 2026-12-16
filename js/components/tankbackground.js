/**
 * Tank frame, drifting habitat washes, and bubbles.
 * The frame image is stretched over the canvas. Its water is transparent,
 * so anything drawn first shows through the glass.
 */
let tankBubbles = null;
let bubbleCanvasW = 0;

function tankbackground() {
  const holeTop = TANK.top();
  const holeBottom = TANK.bottom();
  const holeLeft = TANK.left();
  const holeRight = TANK.right();

  if (!tankBubbles || bubbleCanvasW !== width) {
    bubbleCanvasW = width;
    tankBubbles = [];
    for (let i = 0; i < 18; i++) {
      tankBubbles.push({
        x: random(holeLeft, holeRight),
        y: random(holeTop, holeBottom),
        r: random(7, 16),
        speed: random(0.35, 1.3)
      });
    }
  }

  const t = millis() * 0.0005;
  rectMode(CORNER);
  noStroke();
  fill(153 + 24 * sin(t), 206, 214 + 18 * cos(t));
  rect(0, 0, width, height);

  const bands = habitatBands();
  const bloom = currentBloom();
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    const boost = band.key === bloom.key ? 26 : 0;
    fill(band.tint[0], band.tint[1], band.tint[2], band.tint[3] + boost);
    rect(band.x0, holeTop, Math.max(0, band.x1 - band.x0), holeBottom - holeTop);
  }

  noStroke();
  fill(255, 255, 255, 70);
  for (let i = 0; i < tankBubbles.length; i++) {
    const bubble = tankBubbles[i];
    ellipse(bubble.x, bubble.y, bubble.r);
    bubble.y -= bubble.speed;
    if (bubble.y < holeTop) {
      bubble.y = holeBottom;
      bubble.x = random(holeLeft, holeRight);
      bubble.r = random(7, 16);
      bubble.speed = random(0.35, 1.3);
    }
  }

  imageMode(CENTER);
  image(img, width / 2, height / 2, width, height);
  imageMode(CORNER);

  textAlign(CENTER, TOP);
  textSize(Math.max(11, Math.min(14, width * 0.011)));
  noStroke();
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    const mark = band.key === bloom.key ? "  ·  bloom" : "";
    fill(42, 58, 64, band.key === bloom.key ? 190 : 120);
    text(band.name + mark, (band.x0 + band.x1) / 2, holeTop + 12);
  }
}
