// Procedurally generate mock sprite sheets that look like AI-generated
// 2D character sheets: chibi character in various poses with uneven backgrounds.

(function (global) {
  // --- helpers ---
  const rand = (seed) => {
    let s = seed | 0;
    return () => {
      s = (s * 1664525 + 1013904223) | 0;
      return ((s >>> 0) % 100000) / 100000;
    };
  };

  function hsl(h, s, l, a = 1) {
    return `hsla(${h}, ${s}%, ${l}%, ${a})`;
  }

  // Draws a non-uniform, slightly noisy background that looks like
  // an AI generation artifact (uneven tone, soft splotches, gradient drift).
  function paintNoisyBackground(ctx, x, y, w, h, baseHue, baseSat, baseLight, rng) {
    // base fill
    ctx.fillStyle = hsl(baseHue, baseSat, baseLight);
    ctx.fillRect(x, y, w, h);

    // gradient drift across the frame
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, hsl(baseHue + 8, baseSat + 4, baseLight + 6, 0.55));
    g.addColorStop(0.5, hsl(baseHue - 6, baseSat - 2, baseLight - 4, 0.35));
    g.addColorStop(1, hsl(baseHue + 14, baseSat + 8, baseLight + 8, 0.55));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);

    // soft splotches to break uniformity
    const blobs = 10 + Math.floor(rng() * 6);
    for (let i = 0; i < blobs; i++) {
      const cx = x + rng() * w;
      const cy = y + rng() * h;
      const r = (8 + rng() * 28);
      const dh = (rng() - 0.5) * 30;
      const dl = (rng() - 0.5) * 18;
      const radial = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      radial.addColorStop(0, hsl(baseHue + dh, baseSat, baseLight + dl, 0.45));
      radial.addColorStop(1, hsl(baseHue + dh, baseSat, baseLight + dl, 0));
      ctx.fillStyle = radial;
      ctx.fillRect(x, y, w, h);
    }

    // very subtle grain
    const imgData = ctx.getImageData(x, y, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() - 0.5) * 8;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgData, x, y);
  }

  // Draws a single chibi character at (cx, cy) inside a frame.
  // pose: { armA, armB, legA, legB, headTilt, bob } in radians/px
  function drawChibi(ctx, cx, cy, scale, pose, palette) {
    const s = scale;
    ctx.save();
    ctx.translate(cx, cy + pose.bob);

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 38 * s, 22 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // legs
    const drawLeg = (ang, side) => {
      ctx.save();
      ctx.translate(side * 6 * s, 18 * s);
      ctx.rotate(ang);
      ctx.fillStyle = palette.pants;
      roundRect(ctx, -4 * s, 0, 8 * s, 20 * s, 3 * s);
      ctx.fill();
      // boot
      ctx.fillStyle = palette.boots;
      roundRect(ctx, -5 * s, 18 * s, 10 * s, 6 * s, 2 * s);
      ctx.fill();
      ctx.restore();
    };
    drawLeg(pose.legA, -1);
    drawLeg(pose.legB, 1);

    // body
    ctx.fillStyle = palette.body;
    roundRect(ctx, -14 * s, -8 * s, 28 * s, 30 * s, 6 * s);
    ctx.fill();
    // body shading
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    roundRect(ctx, 0, -8 * s, 14 * s, 30 * s, 6 * s);
    ctx.fill();
    // belt
    ctx.fillStyle = palette.belt;
    ctx.fillRect(-14 * s, 14 * s, 28 * s, 4 * s);

    // arms
    const drawArm = (ang, side) => {
      ctx.save();
      ctx.translate(side * 13 * s, -4 * s);
      ctx.rotate(ang);
      ctx.fillStyle = palette.body;
      roundRect(ctx, -3 * s, 0, 6 * s, 18 * s, 3 * s);
      ctx.fill();
      ctx.fillStyle = palette.skin;
      ctx.beginPath();
      ctx.arc(0, 20 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawArm(pose.armA, -1);
    drawArm(pose.armB, 1);

    // head
    ctx.save();
    ctx.translate(0, -22 * s);
    ctx.rotate(pose.headTilt);
    ctx.fillStyle = palette.skin;
    ctx.beginPath();
    ctx.arc(0, 0, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    // hair
    ctx.fillStyle = palette.hair;
    ctx.beginPath();
    ctx.arc(0, -3 * s, 16 * s, Math.PI, 0);
    ctx.fill();
    // hair tuft
    ctx.beginPath();
    ctx.moveTo(-6 * s, -14 * s);
    ctx.quadraticCurveTo(4 * s, -22 * s, 8 * s, -12 * s);
    ctx.lineTo(2 * s, -10 * s);
    ctx.closePath();
    ctx.fill();
    // eyes
    ctx.fillStyle = '#1a1a22';
    ctx.fillRect(-7 * s, 1 * s, 3 * s, 4 * s);
    ctx.fillRect(4 * s, 1 * s, 3 * s, 4 * s);
    // eye shines
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6 * s, 1 * s, 1 * s, 1.5 * s);
    ctx.fillRect(5 * s, 1 * s, 1 * s, 1.5 * s);
    // mouth
    ctx.fillStyle = 'rgba(180, 60, 70, 0.85)';
    ctx.fillRect(-2 * s, 8 * s, 4 * s, 1.5 * s);
    // cheeks
    ctx.fillStyle = 'rgba(240, 140, 140, 0.5)';
    ctx.beginPath();
    ctx.arc(-9 * s, 6 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.arc(9 * s, 6 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Pose libraries keyed by animation name.
  const POSES = {
    walk: [
      { armA: 0.6, armB: -0.6, legA: -0.3, legB: 0.3, headTilt: 0, bob: 0 },
      { armA: 0.3, armB: -0.3, legA: -0.1, legB: 0.1, headTilt: 0.04, bob: -1 },
      { armA: -0.6, armB: 0.6, legA: 0.3, legB: -0.3, headTilt: 0, bob: 0 },
      { armA: -0.3, armB: 0.3, legA: 0.1, legB: -0.1, headTilt: -0.04, bob: -1 },
    ],
    attack: [
      { armA: 0.2, armB: 1.0, legA: -0.1, legB: 0.1, headTilt: 0, bob: 0 },
      { armA: -0.4, armB: 1.8, legA: -0.2, legB: 0.2, headTilt: -0.1, bob: -2 },
      { armA: -0.8, armB: 2.6, legA: -0.3, legB: 0.3, headTilt: -0.15, bob: -1 },
      { armA: -0.2, armB: 1.4, legA: -0.1, legB: 0.2, headTilt: -0.05, bob: 0 },
    ],
    idle: [
      { armA: 0.05, armB: -0.05, legA: 0, legB: 0, headTilt: 0, bob: 0 },
      { armA: 0.08, armB: -0.08, legA: 0, legB: 0, headTilt: 0.02, bob: -1 },
    ],
    jump: [
      { armA: -1.2, armB: 1.2, legA: -0.4, legB: 0.4, headTilt: 0, bob: 0 },
      { armA: -1.8, armB: 1.8, legA: -0.6, legB: 0.6, headTilt: -0.05, bob: -6 },
      { armA: -1.4, armB: 1.4, legA: -0.3, legB: 0.3, headTilt: 0, bob: -2 },
    ],
  };

  const PALETTES = {
    hero:  { skin: '#f1c9a4', hair: '#3d2817', body: '#4a78c4', pants: '#2b3a55', boots: '#1a1a22', belt: '#8a6a3a' },
    rogue: { skin: '#e8c4a0', hair: '#5a1a1a', body: '#3a5440', pants: '#2a2a2a', boots: '#1a1a1a', belt: '#8b5a2b' },
    mage:  { skin: '#f0d4b0', hair: '#d4d4dc', body: '#6a4a8a', pants: '#3a2a4a', boots: '#1a1a22', belt: '#c4a058' },
  };

  // Generate one sprite sheet as a canvas
  function generateSheet({ name, animation, palette, bgHue, bgSat, bgLight, frameSize = 128, seed = 1 }) {
    const poses = POSES[animation];
    const cols = poses.length;
    const rows = 1;
    const w = cols * frameSize;
    const h = rows * frameSize;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rng = rand(seed);

    for (let i = 0; i < poses.length; i++) {
      const fx = i * frameSize;
      paintNoisyBackground(
        ctx, fx, 0, frameSize, frameSize,
        bgHue + (rng() - 0.5) * 10,
        bgSat + (rng() - 0.5) * 6,
        bgLight + (rng() - 0.5) * 6,
        rng,
      );
      // character position with a small AI-style "jitter" so the user has
      // something to fix with the alignment tools.
      const jitterX = (rng() - 0.5) * 14;
      const jitterY = (rng() - 0.5) * 10;
      drawChibi(
        ctx,
        fx + frameSize / 2 + jitterX,
        frameSize / 2 + jitterY,
        1.1,
        poses[i],
        PALETTES[palette],
      );
    }

    return { canvas, cols, rows, frameSize, name, animation };
  }

  function generateDefaultSet() {
    return [
      generateSheet({ name: 'hero_walk.png',   animation: 'walk',   palette: 'hero',  bgHue: 95,  bgSat: 38, bgLight: 70, seed: 7 }),
      generateSheet({ name: 'hero_attack.png', animation: 'attack', palette: 'hero',  bgHue: 98,  bgSat: 40, bgLight: 68, seed: 13 }),
      generateSheet({ name: 'hero_idle.png',   animation: 'idle',   palette: 'hero',  bgHue: 92,  bgSat: 36, bgLight: 72, seed: 21 }),
      generateSheet({ name: 'rogue_jump.png',  animation: 'jump',   palette: 'rogue', bgHue: 210, bgSat: 32, bgLight: 64, seed: 33 }),
    ];
  }

  global.MockSprites = { generateSheet, generateDefaultSet };
})(window);
