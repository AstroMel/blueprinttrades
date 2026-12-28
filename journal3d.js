/* Landing animation: the journal opens in 3D and freedom pours out of it: light, doves,
   women in flowing dresses and banknotes. One clock drives the cover, the pages and the
   flight, so they stay in step. */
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

  /* ---------- the women: a skeleton per pose, fleshed out with tapered limbs ---------- */
  // Units: the figure is about 100 tall, facing and travelling to the right.
  const POSES = [
    { head: [8,-44], neck: [5,-36], waist: [0,-17], pelvis: [-1,-8],
      arms: [[[-17,-40], [-29,-52]], [[22,-37], [34,-49]]],
      legs: [[[-11,13], [-24,29]], [[5,15], [0,39]]] },
    { head: [11,-41], neck: [8,-33], waist: [0,-15], pelvis: [-2,-7],
      arms: [[[-13,-29], [-27,-35]], [[21,-37], [30,-50]]],
      legs: [[[-21,4], [-40,11]], [[18,2], [26,22]]] },
    { head: [1,-45], neck: [0,-37], waist: [0,-18], pelvis: [1,-9],
      arms: [[[-14,-47], [-7,-61]], [[14,-45], [18,-60]]],
      legs: [[[-4,15], [-10,39]], [[10,11], [0,29]]] },
    { head: [5,-43], neck: [3,-35], waist: [0,-16], pelvis: [-1,-8],
      arms: [[[-19,-30], [-34,-36]], [[20,-27], [36,-31]]],
      legs: [[[-13,11], [-27,23]], [[1,15], [-11,36]]] },
  ];

  // Each figure is painted on its own sheet, then laid on the scene with a soft glow.
  const SHEET = 150;   // units across and down
  const sheet = document.createElement("canvas");
  const s = sheet.getContext("2d");
  let unit = 3;        // sheet pixels per unit
  const glaze = document.createElement("canvas");
  const g = glaze.getContext("2d");

  // A limb that narrows from radius ra to rb, round at both ends.
  function limb(c, a, b, ra, rb) {
    const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const tilt = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / len)));
    c.beginPath();
    c.arc(a[0], a[1], ra, dir + tilt, dir - tilt + TAU);
    c.arc(b[0], b[1], rb, dir - tilt, dir + tilt);
    c.closePath();
    c.fill();
  }

  // Skin, hair (root and tip) and gown (bodice, skirt, hem) for each woman in turn.
  const LOOKS = [
    { skin: "#f3cfae", hair: ["#4a1f0c", "#b4602c"], gown: ["#fffdf4", "#d9f7e4", "#2bd464"] },
    { skin: "#8d5a3b", hair: ["#0e0a09", "#4a2f22"], gown: ["#fff8e1", "#f4d482", "#d9a83a"] },
    { skin: "#e9b992", hair: ["#8a5a22", "#ecc27a"], gown: ["#fff6f4", "#f6c9d3", "#d2708a"] },
    { skin: "#c28458", hair: ["#1a0f0a", "#6a3b1f"], gown: ["#f1f6ff", "#aac1f8", "#4a5fd0"] },
  ];

  // Loose hair or cloth edges: points joined by one smooth curve.
  function smooth(c, pts) {
    for (let i = 1; i < pts.length - 1; i++) {
      c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i+1][0]) / 2, (pts[i][1] + pts[i+1][1]) / 2);
    }
    c.lineTo(...pts[pts.length - 1]);
  }

  function woman(pose, t, seed) {
    const sway = (k, amp) => Math.sin(t * 4.2 + seed * 2.1 + k) * amp;
    const { head, neck, waist, pelvis } = pose;
    // across the body, square to the spine
    const ax = pelvis[0] - neck[0], ay = pelvis[1] - neck[1], al = Math.hypot(ax, ay);
    const nx = ay / al, ny = -ax / al;
    const side = (p, w) => [p[0] + nx * w, p[1] + ny * w];
    const along = k => [lerp(neck[0], waist[0], k), lerp(neck[1], waist[1], k)];

    const px = Math.ceil(SHEET * unit);
    for (const c of [s, g]) {
      if (c.canvas.width !== px) c.canvas.width = c.canvas.height = px;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, px, px);
    }
    const place = c => c.setTransform(unit, 0, 0, unit, SHEET / 2 * unit, SHEET * .52 * unit);

    const look = LOOKS[seed % LOOKS.length];
    const [hx, hy] = head, lean = Math.atan2(head[0] - neck[0], neck[1] - head[1]);

    // long hair streaming behind her
    place(s);
    const mane = s.createLinearGradient(hx, hy, hx - 34, hy + 12);
    mane.addColorStop(0, look.hair[0]); mane.addColorStop(1, look.hair[1]);
    s.fillStyle = s.strokeStyle = mane;
    const locks = [[3, -4], [-3, -8.5], [-13, -7], [-25, -2], [-38, 5], [-26, 7.5], [-19, 12], [-29, 20], [-14, 16], [-5, 11], [-1, 4]]
      .map(([x, y], i) => [hx + x + (x < -6 ? sway(i * .7, -x / 14) : 0), hy + y + (x < -6 ? sway(i * .9 + 1, -x / 9) : 0)]);
    s.beginPath();
    s.moveTo(...locks[0]);
    smooth(s, locks);
    s.closePath();
    s.fill();
    s.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      const a = rand(i, seed), b = rand(i, seed + 7), len = 22 + 20 * a;
      s.lineWidth = .3 + .5 * b;
      s.beginPath();
      s.moveTo(hx, hy - 4 + a * 2);
      s.bezierCurveTo(hx - len * .3, hy - 10 + b * 6 + sway(i * .5, 2), hx - len * .65, hy + 2 + b * 9 + sway(i * .5 + 1.6, 4),
        hx - len, hy - 3 + b * 22 + sway(i * .5 + 3.2, 5));
      s.stroke();
    }

    // the body, painted solid and shaded afterwards so no seams show
    place(g);
    g.fillStyle = g.strokeStyle = "#fff";
    g.lineCap = "round";

    pose.legs.forEach(([knee, foot], i) => {
      const hip = side(pelvis, i ? 2.6 : -2.6);
      const k = [knee[0] + sway(i * 2, .8), knee[1]], f = [foot[0] + sway(i * 2 + 1, 1.5), foot[1]];
      limb(g, hip, k, 3.9, 2);
      limb(g, k, f, 2.2, .85);
      const dx = f[0] - k[0], dy = f[1] - k[1], l = Math.hypot(dx, dy);
      limb(g, f, [f[0] + dx / l * 5.5, f[1] + dy / l * 5.5], 1, .35);
    });

    pose.arms.forEach(([elbow, hand], i) => {
      const shoulder = side(along(.2), i ? 5.6 : -5.6);
      const e = [elbow[0], elbow[1] + sway(i * 3, .9)], h = [hand[0], hand[1] + sway(i * 3 + 1, 1.8)];
      limb(g, shoulder, e, 2.3, 1.55);
      limb(g, e, h, 1.6, .85);
      const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy);
      limb(g, h, [h[0] + dx / l * 4.2, h[1] + dy / l * 4.2 - .8], .95, .25);
      limb(g, h, [h[0] + dx / l * 2.2 + 1.2, h[1] + dy / l * 2.2 - 1.6], .55, .2);
    });

    // torso: shoulders, bust, waist, hips
    const shape = [[along(.04), 2.4], [along(.2), 6.6], [along(.45), 5], [waist, 3], [pelvis, 5.6]];
    g.beginPath();
    g.moveTo(...side(shape[0][0], shape[0][1]));
    smooth(g, shape.map(([p, w]) => side(p, w)));
    g.quadraticCurveTo(pelvis[0], pelvis[1] + 6, ...side(pelvis, -5.6));
    smooth(g, shape.map(([p, w]) => side(p, -w)).reverse());
    g.closePath();
    g.fill();

    limb(g, along(.12), [lerp(neck[0], head[0], .7), lerp(neck[1], head[1], .7)], 2.1, 1.7);
    g.beginPath();
    g.ellipse(hx, hy, 4, 5.3, lean, 0, TAU);
    g.fill();

    // warm light from above, shade down one side: what makes her read as solid
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = look.skin;
    g.fillRect(-90, -90, 180, 180);
    const shade = g.createLinearGradient(-22, 0, 24, 0);
    shade.addColorStop(0, "#2a0a0099"); shade.addColorStop(.55, "#0000"); shade.addColorStop(1, "#fff2dc99");
    g.fillStyle = shade;
    g.fillRect(-90, -90, 180, 180);
    g.globalCompositeOperation = "source-over";

    s.save();
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.drawImage(glaze, 0, 0);
    s.restore();
    // hair over the crown
    s.fillStyle = look.hair[0];
    s.save();
    s.translate(hx, hy);
    s.rotate(lean);
    s.beginPath();
    s.moveTo(3.6, -2);
    s.bezierCurveTo(4, -7.4, -5.6, -7.8, -4.8, 0);
    s.quadraticCurveTo(-4.6, 4, -2.6, 5);
    s.quadraticCurveTo(-3.4, -1, -.6, -2.8);
    s.quadraticCurveTo(1.2, -3.8, 3.6, -2);
    s.fill();
    s.restore();

    // a chiffon gown in three sheer layers, rippling as she rises
    const top = along(.36);
    const silk = s.createLinearGradient(top[0], top[1], top[0] - 26, top[1] + 62);
    silk.addColorStop(0, look.gown[0]); silk.addColorStop(.4, look.gown[1]); silk.addColorStop(1, look.gown[2] + "10");
    s.fillStyle = silk;
    for (let layer = 0; layer < 3; layer++) {
      const long = 72 - layer * 9, wide = 48 - layer * 9, drift = -.42 - layer * .07;
      const hem = [];
      for (let i = 0; i <= 8; i++) {
        const q = i / 8 - .5;
        hem.push([
          waist[0] + drift * long + q * wide + sway(i * 1.25 + layer * 2, 3.4),
          waist[1] + long * .86 - q * q * 26 + q * 10 + sway(i * 1.7 + layer, 4.2),
        ]);
      }
      s.globalAlpha = .6 + layer * .12;
      s.beginPath();
      s.moveTo(...side(top, -4.6));
      s.quadraticCurveTo(...side(waist, -3), ...side(waist, -3.4));
      s.quadraticCurveTo(waist[0] - 14, waist[1] + 12 + sway(layer, 3), ...hem[0]);
      smooth(s, hem);
      s.quadraticCurveTo(waist[0] + 3, waist[1] + 18 + sway(layer + 2, 3), ...side(waist, 3.4));
      s.quadraticCurveTo(...side(waist, 3), ...side(top, 4.6));
      s.closePath();
      s.fill();
    }
    // bodice over the top of the skirt
    s.globalAlpha = .96;
    s.beginPath();
    s.moveTo(...side(along(.34), 5.2));
    s.quadraticCurveTo(...side(along(.6), 4.2), ...side(waist, 3.2));
    s.quadraticCurveTo(...side(pelvis, 4.6), ...side(pelvis, 4.4));
    s.lineTo(...side(pelvis, -4.4));
    s.quadraticCurveTo(...side(pelvis, -4.6), ...side(waist, -3.2));
    s.quadraticCurveTo(...side(along(.6), -4.2), ...side(along(.34), -5.2));
    s.quadraticCurveTo(...along(.5), ...side(along(.34), 5.2));
    s.fill();
    s.globalAlpha = 1;
  }

  /* ---------- banknotes: drawn once, then flown in strips so they curl ---------- */
  const note = document.createElement("canvas");
  note.width = 240; note.height = 104;
  {
    const c = note.getContext("2d");
    const paper = c.createLinearGradient(0, 0, 240, 104);
    paper.addColorStop(0, "#b9e3bd"); paper.addColorStop(.5, "#86c796"); paper.addColorStop(1, "#a7dab0");
    c.fillStyle = paper; c.fillRect(0, 0, 240, 104);
    c.strokeStyle = "#1c5c37"; c.lineWidth = 5; c.strokeRect(7, 7, 226, 90);
    c.lineWidth = .7;
    for (let i = 0; i < 26; i++) {            // fine engraved rings
      c.beginPath(); c.ellipse(120, 52, 34 + (i % 2) * 5, 42, i * Math.PI / 26, 0, TAU); c.stroke();
    }
    for (let y = 16; y < 92; y += 6) {
      c.beginPath();
      for (let x = 14; x <= 226; x += 4) c.lineTo(x, y + Math.sin(x / 7 + y) * 1.6);
      c.globalAlpha = .28; c.stroke(); c.globalAlpha = 1;
    }
    c.fillStyle = "#d8f1d6"; c.beginPath(); c.ellipse(120, 52, 27, 36, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = "#14492b"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "700 52px Georgia,serif"; c.fillText("$", 120, 55);
    c.font = "700 22px Georgia,serif";
    for (const [x, y] of [[30, 27], [210, 27], [30, 79], [210, 79]]) c.fillText("$", x, y);
  }

  function bill(x, y, w, turn, flip, phase) {
    const strips = 14, h = w * note.height / note.width, face = Math.cos(flip);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    for (let i = 0; i < strips; i++) {
      const k = i / strips, bend = Math.sin(phase + k * 4.4), slope = Math.cos(phase + k * 4.4);
      const tall = h * (.36 + .64 * Math.abs(face));
      const dx = -w / 2 + k * w, dy = bend * w * .07 - tall / 2;
      ctx.drawImage(note, i * note.width / strips, 0, note.width / strips, note.height, dx, dy, w / strips + .8, tall);
      ctx.fillStyle = slope * face > 0 ? `rgba(255,255,255,${.22 * slope * face})` : `rgba(0,30,10,${.5 * Math.abs(slope * face)})`;
      ctx.fillRect(dx, dy, w / strips + .8, tall);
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
  const bills = flock(34, 1.6, 7.8, 2.6);
  const doves = flock(16, 1.9, 7.6, 3);
  const women = flock(7, 1.7, 7.7, 3.6);
  // near and far lanes, so neighbours don't fly on top of each other
  const LANES = [1.55, 1.35, .7, .55, 1.15, 1.75, .25];

  let W = 0, H = 0, width = 0, height = 0, ox = 0, oy = 0, ratio = 1;
  function measure() {
    W = cover.offsetWidth; H = cover.offsetHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    width = canvas.clientWidth; height = canvas.clientHeight;
    canvas.width = width * ratio; canvas.height = height * ratio;
    ox = width / 2; oy = book.offsetTop - canvas.offsetTop;
    unit = Math.max(1.5, H * .0078 * Math.min(1.5, ratio));
  }

  // where something leaving the spine has got to, u from 0 to 1
  function path(n, u, reach, rise) {
    const k = 1 - (1 - u) ** 1.6;
    return [
      ox + bezier(n.side * .03 * W, n.side * .1 * W, n.side * reach * .7 * W, n.side * reach * W + n.c * .12 * W, k),
      oy + bezier(n.c * .08 * H, -.6 * H, -rise * H * 1.05, -rise * H + n.b * .12 * H, k),
    ];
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

    for (const n of bills) {
      const u = (t - n.at) / n.flight;
      if (u <= 0 || u >= 1) continue;
      const [x, y] = path(n, u, 1.35 + n.a * .5, .66 + n.b * .3);
      ctx.globalAlpha = Math.min(1, u / .1, (1 - u) / .25) * .92;
      bill(x, y + u * u * H * .35, W * .2 * (.45 + .65 * u), n.c * .7 + n.side * u * 2.2, n.a * 3 + u * 7, n.b * 3 + t * 8);
    }

    for (const n of women) {
      const u = (t - n.at) / n.flight;
      if (u <= 0 || u >= 1) continue;
      const [x, y] = path(n, u, Math.min(LANES[n.i], width * .38 / W), .5 + .24 * rand(n.i, 11));
      const grow = .14 + .86 * ease(clamp(u / .7));
      const tall = H * (.66 + .14 * rand(n.i, 12)) * grow;
      const size = tall * SHEET / 100;
      woman(POSES[n.i % POSES.length], t, n.i);
      ctx.save();
      ctx.globalAlpha = Math.min(1, u / .12, (1 - u) / .2);
      ctx.translate(x, y);
      ctx.rotate(n.side * (.05 + .22 * (1 - u)));
      ctx.scale(n.side, 1);
      ctx.shadowColor = "rgba(255,226,160,.75)";
      ctx.shadowBlur = 22 * ratio;
      ctx.drawImage(sheet, -size / 2, -size * .52, size, size);
      ctx.restore();
    }

    ctx.save();
    for (const n of doves) {
      const u = (t - n.at) / n.flight;
      if (u <= 0 || u >= 1) continue;
      const [x, y] = path(n, u, 1.5 + n.a * .7, .78 + n.b * .22);
      ctx.globalAlpha = Math.min(1, u / .1, (1 - u) / .22);
      dove(x, y, H * (.05 + .12 * u) * (1 + .25 * n.c), t, n.i, n.side);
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
      scene.setAttribute("aria-label", "The Trading Journal open, with women, doves and money flying out of it");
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
