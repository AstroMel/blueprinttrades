// The example trade: $5,000 account, 1% risk. Only the stop moves.
// Everything is in whole cents so the arithmetic is exact.
//
// Both kinds share one drawing. A contract is 100 shares, so one contract is
// drawn as wide as 25 shares and its premium at four times the height. That keeps
// every grid square worth $2 either way.
const RISK = 5000, STEP = 5;
const KINDS = {
  shares: { entry: 2000, min: 50, max: 200, start: 100, lot: 1, wide: 1, unit: "share", quote: "price" },
  options: { entry: 100, min: 15, max: 50, start: 25, lot: 100, wide: 25, unit: "contract", quote: "premium" },
};

const plan = document.getElementById("plan");
const handle = document.getElementById("handle");
const hint = document.getElementById("hint");
const kindPicker = document.getElementById("kind");
const outputs = [...document.querySelectorAll("[data-out]")];
const captions = [...document.querySelectorAll("[data-for]")];
const money = cents => "$" + (cents / 100).toFixed(2);

let kind = KINDS.shares;
let distance = kind.start;
let intro = 0;

function draw(cents) {
  distance = Math.min(kind.max, Math.max(kind.min, Math.round(cents / STEP) * STEP));
  const each = distance * kind.lot;
  const size = Math.floor(RISK / each);
  const units = size === 1 ? kind.unit : kind.unit + "s";
  const text = {
    entry: money(kind.entry),
    stop: money(kind.entry - distance),
    each: money(each),
    size: String(size),
    loss: money(size * each),
    unit: kind.unit,
    units,
    Units: kind.unit[0].toUpperCase() + kind.unit.slice(1) + "s",
    quote: kind.quote,
  };
  for (const el of outputs) el.textContent = text[el.dataset.out];
  plan.style.setProperty("--d", each / 100 / kind.wide);
  plan.style.setProperty("--n", size * kind.wide);
  handle.setAttribute("aria-valuenow", (kind.entry - distance) / 100);
  handle.setAttribute("aria-valuetext", `${text.stop}. ${size} ${units}, ${text.loss} at risk.`);
}

function show(name) {
  cancelAnimationFrame(intro);
  kind = KINDS[name];
  handle.setAttribute("aria-label", `Stop ${kind.quote}`);
  handle.setAttribute("aria-valuemin", (kind.entry - kind.max) / 100);
  handle.setAttribute("aria-valuemax", (kind.entry - kind.min) / 100);
  for (const el of captions) el.hidden = el.dataset.for !== name;
  draw(kind.start);
}
kindPicker.addEventListener("change", e => show(e.target.value));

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
const keys = { ArrowUp: -STEP, ArrowRight: -STEP, ArrowDown: STEP, ArrowLeft: STEP, PageUp: -5 * STEP, PageDown: 5 * STEP };
handle.addEventListener("keydown", e => {
  if (e.key in keys) move(distance + keys[e.key]);
  else if (e.key === "Home") move(kind.max);
  else if (e.key === "End") move(kind.min);
  else return;
  e.preventDefault();
});

handle.hidden = hint.hidden = kindPicker.hidden = false;

// A reload can bring back an earlier choice.
const chosen = kindPicker.querySelector("input:checked").value;
if (chosen !== "shares") show(chosen);

// Once, on load: the stop travels down to $19.00 so you see the box trade width for height.
else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
