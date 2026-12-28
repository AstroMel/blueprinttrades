// Share position sizing: shares = (account × risk %) ÷ (entry − stop), rounded down.
// Money is kept in whole cents so the arithmetic is exact.
//
// The drawing is relative so any account or price fits: a stop 5% under entry is
// drawn $1-high, and the box's area is always the share of the risk limit used.
const plan = document.getElementById("plan");
const handle = document.getElementById("handle");
const hint = document.getElementById("hint");
const warn = document.getElementById("warn");
const fields = document.getElementById("fields");
const inputs = fields.elements;
const outputs = [...document.querySelectorAll("[data-out]")];

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = cents => usd.format(cents / 100);
const count = n => n.toLocaleString("en-US");
const read = input => {
  const text = input.value.replace(/[$,%\s]/g, "");
  return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : NaN;
};
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

const DEFAULT_GAP = 0.05; // until you set a stop, it sits 5% under your entry
let ownStop = false;
let intro = 0;

const entryCents = () => Math.round(read(inputs.entry) * 100);
const stopCents = () => ownStop ? Math.round(read(inputs.stop) * 100) : Math.round(entryCents() * (1 - DEFAULT_GAP));
const show = text => { for (const el of outputs) el.textContent = text[el.dataset.out] ?? "–"; };

function draw(stop = stopCents()) {
  const account = Math.round(read(inputs.account) * 100);
  const risk = read(inputs.risk);
  const entry = entryCents();
  if (!ownStop && document.activeElement !== inputs.stop) inputs.stop.value = stop > 0 ? (stop / 100).toFixed(2) : "";

  let problem = "";
  if (!(account > 0)) problem = "Enter your account value.";
  else if (!(risk > 0 && risk <= 100)) problem = "Enter a risk between 0 and 100%.";
  else if (!(entry > 0)) problem = "Enter your entry price.";
  else if (!(stop > 0)) problem = "Enter your stop price.";
  else if (stop >= entry) problem = "Your stop needs to be below your entry.";

  inputs.stop.setAttribute("aria-invalid", stop >= entry);
  plan.style.visibility = problem ? "hidden" : "";
  if (problem) {
    warn.textContent = problem;
    show({});
    return;
  }

  const budget = Math.floor(account * risk / 100 + 1e-6);
  const each = entry - stop;
  const size = Math.floor(budget / each);
  const cost = size * entry;
  const units = size === 1 ? "share" : "shares";
  const text = {
    entry: money(entry), stop: money(stop), each: money(each), budget: money(budget),
    size: count(size), units, loss: money(size * each), cost: money(cost),
    square: money(budget / 25),
  };
  show(text);

  if (size === 0) warn.textContent = "One share would risk more than your limit, so the size is 0.";
  else if (cost > account) warn.textContent = `This costs more than your account. Without margin, the most you can buy is ${count(Math.floor(account / entry))}.`;
  else warn.textContent = "";

  const d = clamp(each / (entry * DEFAULT_GAP), 0.5, 2);
  plan.style.setProperty("--d", d);
  plan.style.setProperty("--n", 50 / d * (size * each / budget));
  handle.setAttribute("aria-valuemin", Math.max(0.01, (entry - each) / 100));
  handle.setAttribute("aria-valuemax", (entry - 1) / 100);
  handle.setAttribute("aria-valuenow", stop / 100);
  handle.setAttribute("aria-valuetext", `${text.stop}. ${text.size} ${units}, ${text.loss} at risk.`);
}

function setStop(cents) {
  cancelAnimationFrame(intro);
  const entry = entryCents();
  if (!(entry > 1)) return;
  ownStop = true;
  inputs.stop.value = (clamp(Math.round(cents), 1, entry - 1) / 100).toFixed(2);
  draw();
}

fields.addEventListener("submit", e => e.preventDefault());
fields.addEventListener("input", e => {
  cancelAnimationFrame(intro);
  // Clearing the stop lets it follow the entry again.
  if (e.target === inputs.stop) ownStop = inputs.stop.value.trim() !== "";
  draw();
});
// Tidy the number once you leave a box.
fields.addEventListener("focusout", e => {
  const value = read(e.target);
  if (e.target === inputs.account && value >= 0) e.target.value = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  else if ((e.target === inputs.entry || e.target === inputs.stop) && value >= 0) e.target.value = value.toFixed(2);
  else if (e.target === inputs.stop && !ownStop) draw();
});

// Drag, keeping the point you grabbed under the pointer. --k pixels is a 5% stop.
let grab = null;
const box = plan.querySelector(".box");
const centsAt = y => (y - plan.getBoundingClientRect().top) / box.offsetHeight
  * Number(plan.style.getPropertyValue("--d")) * entryCents() * DEFAULT_GAP;
handle.addEventListener("pointerdown", e => {
  cancelAnimationFrame(intro);
  handle.setPointerCapture(e.pointerId);
  grab = centsAt(e.clientY) - (entryCents() - stopCents());
});
handle.addEventListener("pointermove", e => {
  if (grab === null) return;
  const entry = entryCents();
  setStop(entry - clamp(centsAt(e.clientY) - grab, entry * DEFAULT_GAP / 2, entry * DEFAULT_GAP * 2));
});
for (const end of ["pointerup", "pointercancel"]) handle.addEventListener(end, () => { grab = null; });

// Up raises the stop price.
const keys = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 };
handle.addEventListener("keydown", e => {
  if (!(e.key in keys)) return;
  const step = Math.max(1, Math.round(entryCents() * 0.0025));
  setStop(stopCents() + keys[e.key] * step);
  e.preventDefault();
});

handle.hidden = hint.hidden = fields.hidden = false;
draw();

// Once, on load: the stop travels down so you see the box trade width for height.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const from = 55, to = 100, time = 1400;
  let start;
  draw(2000 - from);
  const step = now => {
    start ??= now + 350;
    const t = Math.min(1, Math.max(0, (now - start) / time));
    draw(2000 - Math.round((from + (to - from) * (1 - (1 - t) ** 3)) / 5) * 5);
    if (t < 1) intro = requestAnimationFrame(step);
  };
  intro = requestAnimationFrame(step);
}
