// The example trade: $5,000 account, 1% risk, entry at $20.00. Only the stop moves.
// Everything is in whole cents so the arithmetic is exact.
const RISK = 5000, ENTRY = 2000, MIN = 50, MAX = 200, STEP = 5;

const plan = document.getElementById("plan");
const handle = document.getElementById("handle");
const hint = document.getElementById("hint");
const outputs = [...document.querySelectorAll("[data-out]")];
const money = cents => "$" + (cents / 100).toFixed(2);

let distance = 100;
let intro = 0;

function draw(cents) {
  distance = Math.min(MAX, Math.max(MIN, Math.round(cents / STEP) * STEP));
  const shares = Math.floor(RISK / distance);
  const text = {
    distance: (distance / 100).toFixed(2),
    stop: money(ENTRY - distance),
    shares: String(shares),
    loss: money(shares * distance),
  };
  for (const el of outputs) el.textContent = text[el.dataset.out];
  plan.style.setProperty("--d", distance / 100);
  plan.style.setProperty("--n", shares);
  handle.setAttribute("aria-valuenow", (ENTRY - distance) / 100);
  handle.setAttribute("aria-valuetext", `${text.stop}. ${text.shares} shares, ${text.loss} at risk.`);
}

function move(cents) {
  cancelAnimationFrame(intro);
  draw(cents);
}

// Drag, keeping the point you grabbed under the pointer.
let grab = null;
const box = plan.querySelector(".box");
const centsAt = y => (y - plan.getBoundingClientRect().top) / box.offsetHeight * distance;
handle.addEventListener("pointerdown", e => {
  cancelAnimationFrame(intro);
  handle.setPointerCapture(e.pointerId);
  grab = centsAt(e.clientY) - distance;
});
handle.addEventListener("pointermove", e => { if (grab !== null) move(centsAt(e.clientY) - grab); });
for (const end of ["pointerup", "pointercancel"]) handle.addEventListener(end, () => { grab = null; });

// Up raises the stop price, which shortens the distance.
const keys = { ArrowUp: -STEP, ArrowRight: -STEP, ArrowDown: STEP, ArrowLeft: STEP, PageUp: -25, PageDown: 25 };
handle.addEventListener("keydown", e => {
  if (e.key in keys) move(distance + keys[e.key]);
  else if (e.key === "Home") move(MAX);
  else if (e.key === "End") move(MIN);
  else return;
  e.preventDefault();
});

handle.hidden = hint.hidden = false;

// Once, on load: the stop travels down to $19.00 so you see the box trade width for height.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const from = 55, to = 100, time = 1400;
  let start;
  draw(from);
  const step = now => {
    start ??= now + 350;
    const t = Math.min(1, Math.max(0, (now - start) / time));
    draw(from + (to - from) * (1 - (1 - t) ** 3));
    if (t < 1) intro = requestAnimationFrame(step);
  };
  intro = requestAnimationFrame(step);
}
