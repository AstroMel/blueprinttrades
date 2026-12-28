/* Landing animation: the journal opens in 3D and money streams out of it.
   One clock drives the cover, the pages and the bills, so they stay in step. */
(() => {
  const scene = document.getElementById("scene");
  if (!scene) return;
  const book = scene.querySelector(".book3d");
  const [pageTwo, pageOne, cover] = book.querySelectorAll(".leaf");
  const money = scene.querySelector(".money");

  const LOOP = 10;                 // seconds
  const FIRST = 1.7, LAST = 6.7;   // bills leave the book between these
  const COUNT = 84;

  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2;
  const lerp = (a, b, p) => a + (b - a) * p;
  const bezier = (a, b, c, d, k) => { const m = 1 - k; return m*m*m*a + 3*m*m*k*b + 3*m*k*k*c + k*k*k*d; };
  // 0 closed, 1 open
  const swing = (t, open, shut) => ease(clamp((t - open) / 1.8)) - ease(clamp((t - shut) / 1.5));
  // the same "random" numbers on every visit
  const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

  const bills = Array.from({ length: COUNT }, (_, i) => {
    const el = document.createElement("i");
    el.className = i % 3 ? "bill" : "bill pale";
    money.appendChild(el);
    return {
      el, at: FIRST + (LAST - FIRST) * i / COUNT, flight: 2 + .6 * rand(i, 1), side: i % 2 ? 1 : -1,
      a: rand(i, 2) * 2 - 1, b: rand(i, 3) * 2 - 1, c: rand(i, 4) * 2 - 1
    };
  });

  let W = 0, H = 0;
  const measure = () => { W = cover.offsetWidth; H = cover.offsetHeight; };

  function render(t) {
    const p = swing(t, .8, 8.05), p1 = swing(t, 1.2, 7.85), p2 = swing(t, 1.45, 7.7);
    const float = Math.sin(t / LOOP * Math.PI * 4) * 4;

    // Closed, the book sits centred and turned a little; open, the spine is centred.
    book.style.transform = `translate3d(${-W / 2 * (1 - p)}px,${float}px,0) rotateX(${lerp(16, 34, p)}deg) rotateY(${-20 * (1 - p)}deg) rotateZ(${-3 * (1 - p)}deg)`;
    cover.style.transform = `translateZ(${lerp(3, -3, p)}px) rotateY(${-178 * p}deg)`;
    pageOne.style.transform = `translateZ(${lerp(2, -2, p1)}px) rotateY(${-170 * p1}deg)`;
    pageTwo.style.transform = `translateZ(${lerp(1, -1, p2)}px) rotateY(${-161 * p2}deg)`;

    for (const n of bills) {
      const u = (t - n.at) / n.flight;
      if (u <= 0 || u >= 1) { n.el.style.opacity = 0; continue; }
      const k = u, s = n.side;   // even pace, so the stream stays thick at the spine
      const x = bezier(s * .04 * W, s * .06 * W + n.a * .12 * W, s * .8 * W + n.b * .25 * W, s * 1.45 * W + n.c * .3 * W, k);
      const y = bezier(n.c * .1 * H, -.85 * H + n.a * .14 * H, -1.05 * H + n.b * .18 * H, -.22 * H + n.c * .32 * H, k) + float;
      const size = .5 + .75 * (1 - (1 - u) ** 2) + .15 * n.b;
      n.el.style.opacity = Math.min(1, u / .08, (1 - u) / .2);
      n.el.style.transform = `translate3d(${x}px,${y}px,0) perspective(500px) rotateX(${55 * Math.sin(u * 9 + n.a * 3)}deg) rotateY(${40 * Math.cos(u * 7 + n.b * 3)}deg) rotate(${n.c * 40 + s * u * 130}deg) scale(${size})`;
    }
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
    if (still.matches) {             // one still picture: open, money in the air
      scene.removeAttribute("role");
      scene.removeAttribute("tabindex");
      scene.setAttribute("aria-label", "The Trading Journal open, with money flowing out of it");
      render(5);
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
