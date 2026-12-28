/* Landing animation: the journal opens in 3D and freedom pours out of it: light, doves,
   women, exotic cars, mansions, money stacks, lingerie stickers, doves and glitter. One clock drives
   the cover, the pages and the flight, so they stay in step. */
(() => {
  const scene = document.getElementById("scene");
  if (!scene) return;
  const book = scene.querySelector(".book3d");
  const [pageTwo, pageOne, cover] = book.querySelectorAll(".leaf");
  const canvas = scene.querySelector(".flight");
  const ctx = canvas.getContext("2d");

  const LOOP = 12;   // seconds
  const TAU = Math.PI * 2;

  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2;
  const lerp = (a, b, p) => a + (b - a) * p;
  const bezier = (a, b, c, d, k) => { const m = 1 - k; return m*m*m*a + 3*m*m*k*b + 3*m*k*k*c + k*k*k*d; };
  // 0 closed, 1 open
  const swing = (t, open, shut) => ease(clamp((t - open) / 1.8)) - ease(clamp((t - shut) / 1.5));
  // the same "random" numbers on every visit
  const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

  // Images cut from the supplied pictures. A picture that arrives late redraws a still frame.
  const art = name => {
    const img = new Image();
    img.onload = () => { if (!frame) render(still.matches ? 6 : clock); };
    img.src = `images/hero/${name}.webp`;
    return img;
  };
  const ready = img => img.complete && img.naturalWidth;

  /* ---------- the women: the jumpsuit's own outline, traced as vector paths ---------- */
  // About 100 units from collar to hem, centred on x = 0.
  const SHAPES = {
    back: new Path2D("M-2.88 0.05L-3.62 0.48L-4.47 1.49L-5.22 2.08L-10.17 4.05L-11.66 4.85L-12.41 5.43L-13.10 6.44L-13.53 7.61L-13.90 9.58L-14.06 14.59L-14.86 20.77L-15.34 23.06L-16.03 24.97L-16.29 26.68L-16.29 28.06L-16.83 33.28L-17.09 39.62L-17.31 41.32L-16.51 41.64L-14.59 41.69L-14.22 41.43L-12.67 33.49L-11.18 27.00L-10.97 24.12L-9.27 16.08L-8.31 19.28L-7.35 23.96L-7.14 25.72L-7.14 27.85L-7.40 29.39L-8.04 31.20L-10.28 35.41L-11.77 39.40L-12.30 41.75L-12.51 44.04L-12.51 47.23L-12.25 50.27L-11.02 56.23L-10.33 60.38L-9.48 69.17L-9.53 71.83L-10.38 75.83L-10.70 78.38L-10.70 81.79L-11.40 91.59L-11.71 98.67L-10.54 98.83L-10.54 99.25L-10.38 99.47L-8.25 99.41L-8.09 99.68L-7.77 99.79L-6.28 99.89L-4.47 99.84L-1.65 98.99L-3.30 81.90L-3.35 78.17L-3.73 74.81L-3.73 72.47L-3.51 70.45L-3.04 68.37L-2.72 65.97L-2.29 56.55L-1.92 52.98L-0.75 47.60L-0.37 47.07L0.11 46.96L0.53 47.34L0.75 47.82L1.54 51.33L2.02 54.15L2.56 62.30L2.61 65.28L2.88 67.68L3.51 70.82L3.73 73.16L3.67 75.03L3.30 78.01L3.25 82.32L2.66 87.91L1.81 99.09L4.58 99.95L9.16 99.84L9.32 99.52L11.45 99.25L11.98 99.04L10.70 83.76L10.65 78.17L10.22 75.19L9.48 71.88L9.42 69.33L9.69 67.04L9.85 63.90L10.38 59.69L10.92 56.44L12.19 50.21L12.51 45.31L12.25 41.75L11.61 39.03L10.38 35.78L7.83 30.83L7.40 29.66L7.08 28.06L7.08 25.61L7.45 22.95L8.47 18.26L9.21 16.03L10.97 24.44L11.08 26.94L12.51 32.96L14.06 40.47L14.22 41.85L14.43 42.07L14.86 42.17L16.51 42.12L17.31 41.85L17.04 39.14L16.77 33.17L16.29 28.81L16.19 26.25L15.81 24.44L15.28 23.00L14.80 20.82L14.00 14.54L13.74 8.84L13.26 6.92L12.73 5.91L12.19 5.27L11.29 4.63L9.85 3.94L5.43 2.24L4.58 1.65L3.19 0.37L2.08 0.11Z"),
    front: new Path2D("M2.85 0.00L0.46 0.22L-3.23 0.33L-3.83 0.65L-5.13 1.90L-7.79 3.09L-10.88 4.13L-12.08 4.83L-12.79 5.54L-13.33 6.62L-13.76 8.20L-13.93 9.39L-14.03 13.84L-14.79 19.87L-15.23 22.20L-16.26 25.57L-16.48 29.10L-17.07 33.98L-17.40 39.85L-17.67 41.69L-17.62 41.86L-17.13 42.07L-15.23 42.24L-14.74 42.13L-14.47 41.69L-13.98 38.87L-11.21 26.87L-11.05 24.48L-10.34 21.50L-9.31 16.02L-9.20 15.96L-8.50 18.24L-7.57 22.64L-7.19 25.46L-7.25 27.85L-7.52 29.21L-8.12 30.89L-10.50 35.61L-11.26 37.51L-12.35 41.37L-12.73 44.03L-12.73 47.23L-12.51 49.73L-12.08 52.44L-11.05 57.00L-10.34 61.45L-9.53 70.30L-9.64 72.69L-10.29 75.52L-10.72 78.56L-10.78 84.58L-11.97 99.35L-9.96 99.84L-8.17 100.00L-4.64 99.95L-3.50 99.73L-3.12 99.40L-1.76 99.02L-2.47 89.90L-3.23 82.57L-3.28 78.39L-3.72 75.03L-3.72 73.13L-3.50 71.06L-3.01 68.84L-2.63 65.85L-2.20 55.97L-1.93 53.58L-0.73 47.94L-0.57 47.56L-0.03 47.07L0.24 47.07L0.73 47.61L1.98 53.15L2.31 55.92L2.80 66.50L3.12 68.89L3.61 71.01L3.83 73.40L3.77 75.41L3.39 78.56L3.34 82.30L1.66 98.97L2.74 99.24L3.50 99.67L4.70 99.84L8.77 99.73L11.86 99.29L11.48 91.37L10.83 82.41L10.83 78.77L10.40 75.52L9.74 72.69L9.64 70.52L10.45 61.51L11.16 57.00L12.13 52.82L12.57 50.22L12.84 47.23L12.84 44.25L12.35 40.93L11.26 37.19L9.96 34.26L8.39 31.27L7.68 29.32L7.41 28.12L7.30 26.17L7.57 23.40L8.50 18.84L9.36 15.96L10.34 21.01L11.16 24.38L11.43 27.20L13.55 36.48L14.52 41.37L14.85 41.69L16.75 41.69L17.40 41.53L17.67 41.31L17.13 33.33L16.64 29.32L16.42 25.84L16.21 24.76L15.34 22.20L14.85 19.49L14.14 13.84L13.98 8.79L13.44 6.62L12.84 5.48L11.81 4.56L10.67 3.96L8.50 3.31L6.49 2.50L4.70 1.47L3.66 0.22Z"),
  };
  // suit: lit, body, shade. hair: root, tip.
  const LOOKS = [
    { view: "front", suit: ["#ffffff", "#eef0ea", "#8f948c"], skin: "#f3cfae", hair: ["#3f1a0a", "#b4602c"] },
    { view: "back", suit: ["#f8efff", "#cfa9ee", "#6d4699"], skin: "#8d5a3b", hair: ["#0e0a09", "#4a2f22"] },
    { view: "front", suit: ["#ffeaf4", "#ff9ec9", "#a43d70"], skin: "#c28458", hair: ["#1a0f0a", "#6a3b1f"] },
    { view: "back", suit: ["#ffffff", "#eef0ea", "#8f948c"], skin: "#e9b992", hair: ["#8a5a22", "#ecc27a"] },
    { view: "front", suit: ["#fff6d2", "#efc45a", "#80560f"], skin: "#8d5a3b", hair: ["#0e0a09", "#5a3526"] },
    { view: "back", suit: ["#d9ffe7", "#38cf70", "#0a5a2c"], skin: "#f3cfae", hair: ["#5b260c", "#d0773a"] },
    { view: "front", suit: ["#f8efff", "#cfa9ee", "#6d4699"], skin: "#e9b992", hair: ["#2a160c", "#99603a"] },
  ];
  function sprite(w, h, paint) {
    const el = document.createElement("canvas");
    el.width = w; el.height = h;
    paint(el.getContext("2d"));
    return el;
  }
  const down = (c, y0, y1, ...stops) => {
    const fill = c.createLinearGradient(0, y0, 0, y1);
    stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
    return fill;
  };
  const poly = (c, fill, pts) => {
    c.fillStyle = fill;
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fill();
  };

  const mansion = sprite(360, 250, c => {
    const stone = down(c, 90, 225, "#fffaf0", "#d9ccb2"), roof = down(c, 30, 110, "#56657f", "#222b40"), gold = "#e3b94f";
    const pane = (x, y, w, h) => {                       // an arched window, lit from inside
      c.fillStyle = down(c, y, y + h, "#fff6c4", "#f2a93b");
      c.beginPath();
      c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, TAU); c.lineTo(x + w, y + h);
      c.fill();
      c.strokeStyle = "#6b5326"; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = "#6b5326"; c.fillRect(x + w / 2 - .8, y, 1.6, h); c.fillRect(x, y + h / 2, w, 1.6);
    };
    for (const x of [20, 250]) {                         // wings
      poly(c, roof, [[x - 8, 118], [x + 16, 84], [x + 74, 84], [x + 98, 118]]);
      c.fillStyle = stone; c.fillRect(x, 118, 90, 102);
      for (let i = 0; i < 3; i++) { pane(x + 9 + i * 28, 128, 16, 32); pane(x + 9 + i * 28, 176, 16, 30); }
      c.fillStyle = "#b39a6a"; c.fillRect(x + 62, 68, 14, 22);
    }
    poly(c, roof, [[96, 90], [126, 46], [234, 46], [264, 90]]);
    c.fillStyle = stone; c.fillRect(105, 88, 150, 132);
    poly(c, down(c, 50, 100, "#fffdf6", "#e6d8bb"), [[108, 100], [180, 46], [252, 100]]);
    c.strokeStyle = gold; c.lineWidth = 4;
    c.beginPath(); c.moveTo(108, 100); c.lineTo(180, 46); c.lineTo(252, 100); c.closePath(); c.stroke();
    c.beginPath(); c.arc(180, 80, 9, 0, TAU); c.fillStyle = "#ffe79a"; c.fill(); c.stroke();
    for (let i = 0; i < 4; i++) pane(116 + i * 34, 112, 22, 36);
    c.fillStyle = down(c, 165, 220, "#5a3a1c", "#2b1a0b");
    c.beginPath(); c.moveTo(166, 220); c.lineTo(166, 180); c.arc(180, 180, 14, Math.PI, TAU); c.lineTo(194, 220); c.fill();
    pane(122, 168, 20, 36); pane(218, 168, 20, 36);
    for (const x of [108, 150, 200, 243]) {              // columns
      const shaft = c.createLinearGradient(x, 0, x + 10, 0);
      shaft.addColorStop(0, "#fff"); shaft.addColorStop(1, "#b9ab8d");
      c.fillStyle = shaft; c.fillRect(x, 154, 10, 66);
      c.fillStyle = gold; c.fillRect(x - 2, 154, 14, 5); c.fillRect(x - 2, 216, 14, 5);
    }
    c.fillStyle = gold; c.fillRect(104, 152, 152, 4); c.fillRect(20, 116, 90, 4); c.fillRect(250, 116, 90, 4);
    c.fillStyle = "#cbbd9e"; c.fillRect(140, 220, 80, 6); c.fillRect(130, 226, 100, 7);
    for (let i = 0; i < 16; i++) {                       // hedges
      const x = 16 + i * 22;
      if (x > 120 && x < 232) continue;
      c.fillStyle = i % 2 ? "#1f7a41" : "#2f9a54";
      c.beginPath(); c.arc(x, 222, 13, 0, TAU); c.fill();
    }
  });


  const PX = 5, BOX = { w: 48, h: 122, top: 16 };   // sprite pixels per unit, and its size in units

  // Painted once per woman: head, hands and the jumpsuit with its volume and sequins.
  function figure(look, seed) {
    return sprite(BOX.w * PX, BOX.h * PX, c => {
      c.scale(PX, PX);
      c.translate(BOX.w / 2, BOX.top);
      const shape = SHAPES[look.view], [lit, body, shade] = look.suit;
      const oval = (x, y, rx, ry, fill, turn = 0) => {
        c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fill();
      };
      c.fillStyle = look.skin;
      c.fillRect(-2.7, -3, 5.4, 7);                                   // neck
      oval(-15.9, 44.2, 1.25, 3.5, look.skin, .12);                   // hands
      oval(15.9, 44.2, 1.25, 3.5, look.skin, -.12);

      const across = c.createLinearGradient(-18, 0, 18, 0);
      [shade, body, lit, body, shade].forEach((color, i) => across.addColorStop(i / 4, color));
      c.fillStyle = across;
      c.fill(shape, "evenodd");
      c.save();
      c.clip(shape, "evenodd");
      c.strokeStyle = shade;                                          // soft shading inside the edge
      for (const [width, alpha] of [[5, .1], [3.4, .14], [2, .18], [.8, .3]]) {
        c.lineWidth = width; c.globalAlpha = alpha; c.stroke(shape);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 260; i++) {                                 // sequins
        c.globalAlpha = .25 + .7 * rand(i, seed + 3) ** 3;
        oval((rand(i, seed + 1) - .5) * 36, rand(i, seed + 2) * 100, .22 + .28 * rand(i, seed + 4), .22 + .28 * rand(i, seed + 4), "#fff");
      }
      c.globalAlpha = 1;
      if (look.view === "front") {                                    // open collar and zip
        c.fillStyle = look.skin;
        c.beginPath(); c.moveTo(-3.7, 1.6); c.lineTo(0, 10.6); c.lineTo(3.7, 1.6); c.closePath(); c.fill();
        c.strokeStyle = shade; c.lineWidth = .55;
        c.beginPath(); c.moveTo(-3.9, 1.6); c.lineTo(0, 10.6); c.lineTo(3.9, 1.6); c.moveTo(0, 10.6); c.lineTo(0, 28); c.stroke();
      }
      c.restore();

      oval(0, -6.6, 4.5, 6, look.skin);                               // head
      if (look.view === "front") {
        c.strokeStyle = "#3a1c10"; c.lineWidth = .45; c.lineCap = "round";
        for (const x of [-1.9, 1.9]) { c.beginPath(); c.arc(x, -7.6, 1.1, .2, Math.PI - .2); c.stroke(); }
        oval(0, -3.1, 1.25, .6, "#c0485e");
        c.fillStyle = look.hair[0];                                   // fringe
        c.beginPath();
        c.moveTo(-4.9, -5.5); c.bezierCurveTo(-6.4, -15.6, 6.4, -15.6, 4.9, -5.5);
        c.quadraticCurveTo(3.8, -10.6, 1.4, -11); c.quadraticCurveTo(-1.6, -8.2, -4.9, -5.5);
        c.fill();
      }
    });
  }
  const women = LOOKS.map(figure);

  // Long loose hair, moving. Behind her from the front; down her back from behind.
  function hair(look, t, seed) {
    const sway = (k, amp) => Math.sin(t * 5 + seed * 2.1 + k) * amp;
    const back = look.view === "back";
    const fill = ctx.createLinearGradient(0, -13, 0, 30);
    fill.addColorStop(0, look.hair[0]); fill.addColorStop(1, look.hair[1]);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -13.4);
    ctx.bezierCurveTo(-7.5, -13.6, -6, -3, -8.5 + sway(0, 1.4), 4);
    ctx.bezierCurveTo(-11 + sway(1, 2), 12, -15 + sway(2, 3), 17, -13 + sway(3, 4), back ? 27 : 23);
    ctx.quadraticCurveTo(-7 + sway(4, 2), 22, -5 + sway(5, 2), back ? 30 : 18);
    ctx.quadraticCurveTo(-1, 22, 2 + sway(6, 2), back ? 28 : 6);
    ctx.quadraticCurveTo(6 + sway(1.5, 2), back ? 24 : 15, 12 + sway(2.5, 4), back ? 25 : 21);
    ctx.bezierCurveTo(13 + sway(3.5, 3), 14, 8 + sway(4.5, 2), 9, 8 + sway(5.5, 1), 2);
    ctx.bezierCurveTo(6.5, -5, 7.5, -13.6, 0, -13.4);
    ctx.fill();
    ctx.strokeStyle = "#ffffff38"; ctx.lineWidth = .5;                 // shine
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-1.5 + i, -12);
      ctx.quadraticCurveTo(-7 + i * 3.2, -3, -9 + i * 5.4 + sway(i, 2), 18);
      ctx.stroke();
    }
  }

  /* ---------- thongs, finished like the stickers: plum line, white die-cut edge ---------- */
  const thongs = [["#ecc6ff", "#c58ae8"], ["#ffc4e4", "#ff7dbd"]].map(([light, dark]) => sprite(240, 190, c => {
    c.translate(10, 10);
    const panel = new Path2D("M48 47Q110 64 172 47C138 76 122 112 119 154Q110 160 101 154C98 112 82 76 48 47Z");
    const band = new Path2D("M14 34Q110 66 206 34");
    const top = new Path2D("M14 34Q110 4 206 34");
    const line = (path, width, color) => { c.strokeStyle = color; c.lineWidth = width; c.stroke(path); };
    c.lineCap = c.lineJoin = "round";
    line(panel, 22, "#fff"); line(band, 30, "#fff"); line(top, 20, "#fff");
    line(band, 16, "#4a1f4f"); line(top, 9, "#4a1f4f"); line(panel, 9, "#4a1f4f");
    const cloth = down(c, 30, 160, light, dark);
    c.fillStyle = cloth; c.fill(panel); line(band, 8, cloth); line(top, 3.5, cloth);
    c.fillStyle = "#a75fd0"; c.strokeStyle = "#4a1f4f"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(110, 55); c.lineTo(90, 43); c.lineTo(91, 67); c.closePath(); c.moveTo(110, 55); c.lineTo(130, 43); c.lineTo(129, 67); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(110, 55, 6, 0, TAU); c.fill(); c.stroke();
  }));

  /* ---------- exotic cars: original low-slung designs, side on, nose to the right ---------- */
  const BODIES = {
    wedge: {
      shell: "M20 108L16 78L30 66L94 58Q138 34 168 33L200 34Q224 46 250 66Q306 74 344 98L340 112",
      glass: "M122 58Q148 39 170 39L198 40Q218 50 236 66Z",
      wing: "M36 68L30 46L42 46L52 66ZM10 40L68 45L66 52L14 50Z",
    },
    hyper: {
      shell: "M20 108C10 70 40 54 88 58C112 58 130 32 176 32C214 32 232 56 250 68C268 58 302 60 320 78C342 88 352 100 344 112",
      glass: "M124 60C140 42 154 38 176 38C204 38 220 52 236 67Z",
    },
    spider: {
      shell: "M20 108L20 76Q48 58 90 64Q112 42 136 66L196 68L218 42Q226 38 232 44L252 66Q326 78 346 102L340 112",
      glass: "M204 66L221 46L227 46L244 66Z",
    },
  };
  const PAINTS = {
    red: ["#ffb0a8", "#e3152e", "#640410"], emerald: ["#b6ffd4", "#10b257", "#033f1c"],
    pink: ["#ffdcef", "#ff479f", "#85084a"], gold: ["#fff5c4", "#e9b325", "#6e4804"],
    lilac: ["#f0e2ff", "#a866ee", "#411d80"], pearl: ["#ffffff", "#dde3ea", "#737c88"],
  };
  function supercar([body, colour]) {
    const form = BODIES[body], [light, base, dark] = PAINTS[colour];
    return sprite(760, 320, c => {
      c.scale(2, 2);
      c.translate(10, 14);
      // the outline, closed along the bottom with a cut-out for each wheel
      const shell = new Path2D(form.shell + "L318 112A36 36 0 0 0 246 112L114 112A36 36 0 0 0 42 112L22 110Z");
      const fill = (d, color) => { c.fillStyle = color; c.fill(new Path2D(d)); };
      const stroke = (d, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.stroke(new Path2D(d)); };
      c.lineCap = c.lineJoin = "round";
      if (form.wing) fill(form.wing, dark);
      c.fillStyle = down(c, 32, 116, light, base, base, dark);
      c.fill(shell);
      c.save();
      c.clip(shell);
      fill("M10 84Q120 70 210 76T352 92L352 97Q260 84 190 85T10 95Z", "rgba(255,255,255,.5)");    // gloss
      fill("M10 101Q180 92 352 106L352 120L10 120Z", "rgba(0,0,0,.32)");
      c.restore();
      c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.6; c.stroke(shell);
      c.fillStyle = down(c, 36, 68, "#9fc6e8", "#1b2b44", "#05080f");
      c.fill(new Path2D(form.glass));
      stroke(form.glass, "#05070b", 2.5);
      fill("M160 63L184 42L192 42L170 64Z", "rgba(255,255,255,.35)");
      fill("M108 76L152 74Q140 86 130 100L104 97Z", "#14080c");                                    // side intake
      stroke("M112 83L140 82M110 90L134 90", "rgba(255,255,255,.22)", 1.5);
      stroke("M160 70Q166 92 150 107L232 107Q244 92 240 72", "rgba(0,0,0,.35)", 1.6);              // door
      stroke("M176 79L192 79", "rgba(255,255,255,.8)", 2.4);
      fill("M232 62L246 56L252 64L238 67Z", dark);                                                // mirror
      fill("M306 82Q326 84 338 93L314 92Z", "#fffbe0");                                           // headlight
      fill("M17 79L34 75L35 81L18 86Z", "#ff3b30");
      fill("M300 110L350 108L346 116L302 116ZM114 108L246 108L244 116L116 116Z", "#0a0a0c");
      for (const x of [78, 282]) {
        const disc = (r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, 112, r, 0, TAU); c.fill(); };
        disc(32, "#08080a"); disc(27, "#1c1c21"); disc(22, down(c, 90, 134, "#ffffff", "#aeb4bd", "#4a4f58"));
        disc(18, "#101014");
        c.fillStyle = "#e01b2f"; c.beginPath(); c.arc(x, 112, 17, 3.5, 4.6); c.arc(x, 112, 9, 4.6, 3.5, true); c.fill();
        c.strokeStyle = down(c, 92, 132, "#ffffff", "#c9ced6", "#6b707a"); c.lineWidth = 3.2;
        for (let i = 0; i < 5; i++) for (const off of [-.13, .13]) {
          const a = i * TAU / 5 + off;
          c.beginPath(); c.moveTo(x, 112); c.lineTo(x + Math.cos(a + off) * 20, 112 + Math.sin(a + off) * 20); c.stroke();
        }
        disc(5, "#d9dde3"); disc(2, "#30343b");
      }
    });
  }
  const garage = [["wedge", "red"], ["hyper", "lilac"], ["spider", "pink"], ["wedge", "emerald"], ["hyper", "gold"], ["spider", "pearl"]].map(supercar);

  const stacks = [1, 2, 3, 4, 5, 6].map(n => art(`stack-${n}`));
  const hand = art("hand");
  const stickers = [...[1, 2, 3].map(n => art(`sticker-${n}`)), ...thongs];

  // a four-point sparkle in each glitter colour
  const sparks = ["#ffffff", "#ffd86b", "#ff9ad5", "#8dffb4", "#a9d8ff"].map(color => sprite(64, 64, c => {
    const halo = c.createRadialGradient(32, 32, 0, 32, 32, 16);
    halo.addColorStop(0, color); halo.addColorStop(1, color + "00");
    c.fillStyle = halo; c.fillRect(0, 0, 64, 64);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(32, 0);
    for (const [x, y] of [[64, 32], [32, 64], [0, 32], [32, 0]]) c.quadraticCurveTo(32, 32, x, y);
    c.fill();
  }));
  function spark(x, y, size, color, alpha) {
    if (alpha <= .02) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(sparks[color], x - size / 2, y - size / 2, size, size);
  }
  // a few sparkles that travel with something
  function shine(x, y, spread, t, seed, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const twinkle = Math.max(0, Math.sin(t * 6 + i * 2.1 + seed)) ** 2;
      spark(x + (rand(i, seed + 40) - .5) * spread, y + (rand(i, seed + 50) - .5) * spread * .8, W * .1 * twinkle, i % 5, alpha * twinkle);
    }
    ctx.restore();
  }

  function dove(x, y, size, t, seed, dir) {
    const flap = Math.sin(t * 9 + seed * 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * size / 40, size / 40);
    ctx.rotate(-.22);
    const wing = (lift, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.quadraticCurveTo(2, -20 * lift - 6, -16, -30 * lift - 3);
      ctx.quadraticCurveTo(-11, -18 * lift - 1, -16, -17 * lift);
      ctx.quadraticCurveTo(-9, -12 * lift + 1, -13, -8 * lift + 2);
      ctx.quadraticCurveTo(-6, -2, -7, 2);
      ctx.closePath();
      ctx.fill();
    };
    wing(flap * .75 + .1, "#b7d6c3");
    ctx.fillStyle = "#f7fff9";
    ctx.beginPath();
    ctx.moveTo(19, -4);
    ctx.quadraticCurveTo(12, -10, 7, -5);
    ctx.quadraticCurveTo(-4, -3, -12, 0);
    ctx.lineTo(-24, -3);
    ctx.lineTo(-22, 3);
    ctx.lineTo(-24, 8);
    ctx.lineTo(-10, 5);
    ctx.quadraticCurveTo(5, 10, 13, -1);
    ctx.closePath();
    ctx.fill();
    wing(flap, "#fff");
    ctx.restore();
  }

  /* ---------- who leaves the book, when, and where to ---------- */
  const flock = (count, first, last, flight) => Array.from({ length: count }, (_, i) => ({
    i, at: first + (last - first) * i / count, flight: flight * (1 + .22 * rand(i, count)),
    side: i % 2 ? 1 : -1, a: rand(i, 2 + count) * 2 - 1, b: rand(i, 3 + count) * 2 - 1, c: rand(i, 4 + count) * 2 - 1
  }));
  const homes = flock(5, 1.9, 7.4, 3.8);
  const money = flock(22, 1.6, 7.9, 2.9);
  const hands = flock(2, 2.4, 7.4, 3.2);
  const motors = flock(6, 1.8, 7.6, 3.4);
  const jumpers = flock(7, 1.7, 7.7, 3.6);
  const lace = flock(11, 1.8, 7.9, 3.1);
  const doves = flock(8, 1.9, 7.6, 3);
  const glitter = flock(620, 1.3, 8.3, 2.4);
  // near and far lanes, so neighbours don't fly on top of each other
  const LANES = [1.5, 1.3, .65, .55, 1.1, 1.7, .2];

  let W = 0, H = 0, width = 0, height = 0, ox = 0, oy = 0, ratio = 1;
  function measure() {
    W = cover.offsetWidth; H = cover.offsetHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    width = canvas.clientWidth; height = canvas.clientHeight;
    canvas.width = width * ratio; canvas.height = height * ratio;
    ox = width / 2; oy = book.offsetTop - canvas.offsetTop;
  }

  // where something leaving the spine has got to, u from 0 to 1
  function path(n, u, reach, rise) {
    const k = 1 - (1 - u) ** 1.6;
    reach = Math.min(reach, width * .42 / W);
    return [
      ox + bezier(n.side * .03 * W, n.side * .1 * W, n.side * reach * .7 * W, n.side * reach * W + n.c * .12 * W, k),
      oy + bezier(n.c * .08 * H, -.6 * H, -rise * H * 1.05, -rise * H + n.b * .12 * H, k),
    ];
  }
  // everything in a flock that is in the air just now
  function* flying(list, t) {
    for (const n of list) {
      const u = (t - n.at) / n.flight;
      if (u > 0 && u < 1) yield [n, u, Math.min(1, u / .12, (1 - u) / .2)];
    }
  }
  // a picture centred on x, y; flip narrows it, as if it were turning
  function put(img, x, y, wide, turn, alpha, flip = 1) {
    const tall = wide * img.height / img.width;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(flip, 1);
    ctx.drawImage(img, -wide / 2, -tall / 2, wide, tall);
    ctx.restore();
  }

  // half the stacks fly behind the women, half in front of them
  function cash(t, layer) {
    for (const [n, u, alpha] of flying(money, t)) {
      const img = stacks[n.i % stacks.length];
      if (n.i % 2 !== layer || !ready(img)) continue;
      const [x, y] = path(n, u, .4 + 1.35 * rand(n.i, 51), .12 + .8 * rand(n.i, 52));
      const wide = W * (.16 + (layer ? .3 : .24) * ease(clamp(u / .7)));
      const drop = y + u * u * H * .34;
      put(img, x, drop, wide, n.c * .5 + n.side * Math.sin(t * 1.8 + n.i) * .3, alpha);
      shine(x, drop, wide, t, n.i + 3, alpha * .9);
    }
  }

  // cars shoot out nose first, level off and drive away, trailing glitter; half pass in front
  function drive(t, layer) {
    for (const [n, u, alpha] of flying(motors, t)) {
      if (n.i % 2 !== layer) continue;
      const reach = [1.25, 1.35, 1.7, .75, .7, 1.55][n.i], rise = [.02, .3, .72, .9, .14, .48][n.i];
      const wide = W * (.24 + .5 * ease(clamp(u / .7)));
      const spot = v => {
        const [x, y] = path(n, v, reach, rise);
        return [Math.max(wide * .5, Math.min(width - wide * .5, x)), y];
      };
      const [x, y] = spot(u);
      for (let i = 1; i <= 7; i++) {                                    // glitter off the back wheels
        const [px, py] = spot(Math.max(0, u - i * .028));
        spark(px - n.side * wide * .3 + (rand(n.i, i) - .5) * wide * .2, py + wide * .08 + (rand(n.i, i + 9) - .5) * wide * .18,
          wide * .09 * (1 - i / 9) * (.5 + .5 * Math.abs(Math.sin(t * 11 + i))), (n.i + i) % 5, alpha * (1 - i / 9));
      }
      ctx.save();
      ctx.shadowColor = "rgba(255,226,160,.75)";
      ctx.shadowBlur = 18 * ratio;
      put(garage[n.i], x, y, wide, -n.side * .3 * clamp(1 - u * 1.7) + n.side * Math.sin(t * 3 + n.i) * .04, alpha, n.side);
      ctx.restore();
      shine(x, y, wide * .9, t, n.i + 29, alpha);
    }
  }

  function draw(t, open) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const glow = open * clamp((t - 1.2) / 1) * clamp((10.6 - t) / 1.2);
    // light spilling from the spine
    if (glow > 0) {
      ctx.globalCompositeOperation = "lighter";
      const halo = ctx.createRadialGradient(ox, oy - H * .1, 0, ox, oy - H * .1, H * 1.15);
      halo.addColorStop(0, `rgba(255,232,170,${.5 * glow})`);
      halo.addColorStop(.3, `rgba(120,230,150,${.16 * glow})`);
      halo.addColorStop(1, "rgba(43,212,100,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * .27 + Math.sin(t * .7 + i * 2) * .06;
        const ray = ctx.createLinearGradient(ox, oy, ox + Math.cos(a) * H * 1.3, oy + Math.sin(a) * H * 1.3);
        ray.addColorStop(0, `rgba(255,236,180,${(.13 + .06 * Math.sin(t * 2 + i * 1.7)) * glow})`);
        ray.addColorStop(1, "rgba(255,236,180,0)");
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.arc(ox, oy, H * 1.3, a - .05, a + .05);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }

    for (const [n, u, alpha] of flying(homes, t)) {
      let [x, y] = path(n, u, [1.7, 1.45, 1.05, 1.9, .2][n.i], .66 + .34 * rand(n.i, 61));
      const wide = W * (.16 + .44 * ease(clamp(u / .7)));
      x = Math.max(wide * .52, Math.min(width - wide * .52, x));   // keep the whole house on screen
      ctx.save();
      ctx.shadowColor = "rgba(255,214,110,.85)";
      ctx.shadowBlur = 16 * ratio;
      put(mansion, x, y, wide, Math.sin(t * 2 + n.i) * .08 + n.side * .06, alpha);
      ctx.restore();
      shine(x, y, wide * 1.2, t, n.i, alpha);
    }

    cash(t, 0);
    drive(t, 0);

    // the women jump out: a fast spring from the spine, stretched, then a float
    for (const [n, u, alpha] of flying(jumpers, t)) {
      const look = LOOKS[n.i];
      const spring = 1 - (1 - u) ** 3;
      const reach = Math.min(LANES[n.i], width * .38 / W);
      const x = ox + n.side * reach * W * (1 - (1 - u) ** 1.7);
      const y = oy - H * (.5 + .2 * rand(n.i, 11)) * spring + H * .22 * u ** 3;
      const unit = H * (.6 + .12 * rand(n.i, 12)) / 100 * (.14 + .86 * ease(clamp(u / .45)));
      const stretch = 1 + .16 * Math.sin(clamp(u / .3) * Math.PI);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(n.side * (.3 * (1 - spring) + .07) + Math.sin(t * 3 + n.i) * .06);
      ctx.scale(unit / stretch, unit * stretch);
      ctx.translate(0, -44);
      ctx.shadowColor = "rgba(255,226,160,.8)";
      ctx.shadowBlur = 20 * ratio;
      if (look.view === "front") hair(look, t, n.i);
      ctx.drawImage(women[n.i], -BOX.w / 2, -BOX.top, BOX.w, BOX.h);
      ctx.shadowBlur = 0;
      if (look.view === "back") hair(look, t, n.i);
      ctx.restore();
      shine(x, y, H * .45 * clamp(u / .4), t, n.i + 17, alpha);
    }

    cash(t, 1);
    drive(t, 1);

    for (const [n, u, alpha] of flying(hands, t)) {
      if (!ready(hand)) continue;
      const [x, y] = path(n, u, 1.05 + .5 * rand(n.i, 91), .2 + .25 * rand(n.i, 92));
      // the picture's arm comes in from the right, so it is mirrored on the left
      put(hand, x, y, W * (.2 + .24 * ease(clamp(u / .7))), n.side * Math.sin(t * 2.5) * .12, alpha, n.side);
    }

    for (const [n, u, alpha] of flying(lace, t)) {
      const img = stickers[n.i % stickers.length];
      if (img instanceof Image && !ready(img)) continue;
      const [x, y] = path(n, u, .45 + 1.3 * rand(n.i, 71), .22 + .75 * rand(n.i, 72));
      const wide = W * (.11 + .18 * ease(clamp(u / .6)));
      put(img, x, y + u * u * H * .2, wide, n.c * .4 + n.side * Math.sin(t * 2.4 + n.i) * .3, alpha, .8 + .2 * Math.cos(t * 3 + n.i * 2));
      shine(x, y + u * u * H * .2, wide * 1.3, t, n.i + 9, alpha);
    }

    ctx.save();
    for (const [n, u, alpha] of flying(doves, t)) {
      const [x, y] = path(n, u, 1.5 + n.a * .7, .78 + n.b * .22);
      ctx.globalAlpha = alpha;
      dove(x, y, H * (.05 + .1 * u) * (1 + .25 * n.c), t, n.i, n.side);
    }
    ctx.restore();

    // glitter fountaining out of the spine
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const n of glitter) {
      const u = (t - n.at) / n.flight;
      if (u <= 0 || u >= 1) continue;
      const [x, y] = path(n, u, Math.min(1.9 * Math.abs(n.a), width * .46 / W), .15 + 1.1 * rand(n.i, 81));
      const twinkle = .35 + .65 * Math.abs(Math.sin(t * 9 + n.i * 1.7));
      spark(x + n.b * W * .12, y + u * u * H * .4 + n.c * H * .08, W * (.022 + .06 * rand(n.i, 82) ** 3) * twinkle, n.i % 5,
        Math.min(1, u / .08, (1 - u) / .3) * twinkle);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function render(t) {
    const p = swing(t, .8, 10.1), p1 = swing(t, 1.2, 9.9), p2 = swing(t, 1.45, 9.75);
    const float = Math.sin(t / LOOP * Math.PI * 4) * 4;

    // Closed, the book sits centred and turned a little; open, the spine is centred.
    book.style.transform = `translate3d(${-W / 2 * (1 - p)}px,${float}px,0) rotateX(${lerp(16, 34, p)}deg) rotateY(${-20 * (1 - p)}deg) rotateZ(${-3 * (1 - p)}deg)`;
    cover.style.transform = `translateZ(${lerp(3, -3, p)}px) rotateY(${-178 * p}deg)`;
    pageOne.style.transform = `translateZ(${lerp(2, -2, p1)}px) rotateY(${-170 * p1}deg)`;
    pageTwo.style.transform = `translateZ(${lerp(1, -1, p2)}px) rotateY(${-161 * p2}deg)`;

    draw(t, p);
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let clock = 0, last = null, frame = 0, onScreen = true, paused = false;

  function tick(now) {
    if (last !== null) clock = (clock + Math.min(.05, (now - last) / 1000)) % LOOP;
    last = now;
    render(clock);
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    last = null;
    measure();
    if (still.matches) {             // one still picture: open, everyone in the air
      scene.removeAttribute("role");
      scene.removeAttribute("tabindex");
      scene.setAttribute("aria-label", "The Trading Journal open, with women, exotic cars, mansions, stacks of money, lingerie, doves and glitter flying out of it");
      render(6);
      return;
    }
    render(clock);
    if (onScreen && !paused) frame = requestAnimationFrame(tick);
  }

  function toggle() {
    if (still.matches) return;
    paused = !paused;
    scene.setAttribute("aria-pressed", paused);
    update();
  }

  book.addEventListener("click", toggle);   // the journal itself, not the space round it
  scene.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
  });
  still.addEventListener("change", update);
  addEventListener("resize", update);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }).observe(scene);
  update();
})();
