// The example chart beside the consultation form, drawn to whatever size it is given.
// The prices are made up: it shows how a planned trade is marked up, not a real stock or a real result.
{
const box = document.getElementById("chart");
const NS = "http://www.w3.org/2000/svg";
const UP = "#2bd464", DOWN = "#ff6b57", GOLD = "#f5c451", VIOLET = "#b78bff", BLUE = "#53b4ff", MUTED = "#c3d6cb";

/* ---------- five-minute candles, the same on every visit ---------- */
let seed = 4711;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const PATH = [[0, 48.22], [4, 48.86], [9, 49.55], [12, 49.4], [15, 49.66], [21, 49.2], [24, 49.34], [30, 48.92], [33, 49.07],
  [36, 48.89], [39, 49.03], [40, 49.19], [44, 49.47], [47, 49.3], [53, 49.69], [56, 49.53], [61, 49.82], [65, 49.66]];
const AT = 40, ENTRY = 49.15, STOP = 48.75, TARGET = ENTRY + 2 * (ENTRY - STOP);

const bars = [];
for (let i = 0, last = 48.14; i <= PATH[PATH.length - 1][0]; i++) {
  const k = Math.max(1, PATH.findIndex(p => p[0] >= i));
  const [i0, p0] = PATH[k - 1], [i1, p1] = PATH[k];
  const o = last, c = p0 + (p1 - p0) * (i - i0) / (i1 - i0) + (rand() - .5) * .1;
  const h = Math.max(o, c) + .008 + rand() * .06, l = Math.min(o, c) - .008 - rand() * .06;
  const v = 90 + 620 * Math.exp(-i / 9) + 90 * rand() + Math.abs(c - o) * 900 + (i === AT ? 520 : i > AT && i < AT + 4 ? 220 : 0);
  bars.push({ o, h, l, c, v });
  last = c;
}

/* ---------- the indicators, worked out from those candles ---------- */
const ema = n => { let e = bars[0].c; return bars.map(b => e += (b.c - e) * 2 / (n + 1)); };
const fast = ema(9), slow = ema(21);
let money = 0, volume = 0, gain = .03, loss = .025;   // RSI starts as if it had a quiet history
const vwap = bars.map(b => (money += (b.h + b.l + b.c) / 3 * b.v) / (volume += b.v));
const rsi = bars.map((b, i) => {
  const move = i ? b.c - bars[i - 1].c : 0;
  gain += (Math.max(0, move) - gain) / 14;
  loss += (Math.max(0, -move) - loss) / 14;
  return 100 * gain / (gain + loss);
});
const clock = i => { const m = 570 + i * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };

/* ---------- drawing ---------- */
function make(tag, attrs, parent, text) {
  const el = document.createElementNS(NS, tag);
  for (const name in attrs) el.setAttribute(name, attrs[name]);
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

let scale;   // what the crosshair needs to know about the last drawing

function draw() {
  const W = box.clientWidth, H = box.clientHeight;
  if (!W || !H) return;
  box.textContent = "";
  const svg = make("svg", { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" }, box);
  const line = (x1, y1, x2, y2, color, extra) => make("line", { x1, y1, x2, y2, stroke: color, ...extra }, svg);
  const rect = (x, y, width, height, fill, extra) => make("rect", { x, y, width: Math.max(0, width), height: Math.max(0, height), fill, ...extra }, svg);
  const text = (x, y, words, fill = MUTED, extra) => make("text", { x, y, fill, ...extra }, svg, words);
  const curve = (points, color, extra) => make("path", { d: "M" + points.map(p => p.map(n => n.toFixed(1)).join(" ")).join("L"), fill: "none", stroke: color, "stroke-width": 1.5, "stroke-linejoin": "round", ...extra }, svg);

  const narrow = W < 460, first = narrow ? 14 : 0, AXIS = 46;
  const right = W - AXIS, step = (right - 6) / (bars.length - first + 9);
  const x = i => 6 + (i - first + .5) * step;
  const top = 66, foot = H - 20, room = foot - top;
  const priceEnd = top + room * .6, volTop = priceEnd + 8, volEnd = volTop + room * .16, rsiTop = volEnd + 10;

  const shown = bars.slice(first);
  const low = Math.min(STOP, ...shown.map(b => b.l)) - .08, high = Math.max(TARGET, ...shown.map(b => b.h)) + .08;
  const y = p => priceEnd - (p - low) / (high - low) * (priceEnd - top);

  // header: symbol, the candle under the crosshair, and the lines' names
  text(10, 18, "DEMO", "#fff", { "font-size": 14, "font-weight": 700 });
  text(56, 18, "5 min · made-up data");
  if (!narrow) ["1m", "5m", "15m", "1H", "1D"].forEach((name, i) => {
    const tx = W - 176 + i * 34;
    if (name === "5m") rect(tx - 13, 6, 26, 17, "#ffffff26", { rx: 4 });
    text(tx, 18, name, name === "5m" ? "#fff" : MUTED, { "text-anchor": "middle" });
  });
  const ohlc = text(10, 36, "");
  [["EMA 9", GOLD], ["EMA 21", VIOLET], ["VWAP", BLUE]].forEach(([name, color], i) => {
    rect(10 + i * 68, 47, 9, 3, color);
    text(23 + i * 68, 53, name, color);
  });

  // grid: price levels across, half hours down
  for (let p = Math.ceil(low * 4) / 4; p < high; p += .25) {
    line(0, y(p), right, y(p), "#ffffff1a");
    const tagged = [TARGET, ENTRY, STOP, bars[bars.length - 1].c].some(price => Math.abs(y(price) - y(p)) < 14);
    if (!tagged) text(right + 6, y(p) + 4, p.toFixed(2));
  }
  for (let i = 6; i < bars.length + 8; i += narrow ? 12 : 6) {
    if (i < first + 3 || x(i) > right - 14) continue;
    line(x(i), top, x(i), foot, "#ffffff14");
    text(x(i), H - 6, clock(i), MUTED, { "text-anchor": "middle" });
  }
  line(right, top, right, foot, "#ffffff26");
  line(0, volTop - 4, W, volTop - 4, "#ffffff1f");
  line(0, rsiTop - 5, W, rsiTop - 5, "#ffffff1f");

  // support under the base, and the high of the morning
  rect(x(28), y(48.93), x(AT) - x(28), y(48.81) - y(48.93), "#53b4ff2b", { stroke: "#53b4ff66" });
  text(x(28), y(48.81) + 13, "Support", BLUE);
  const morning = Math.max(...bars.slice(0, AT).map(b => b.h));
  line(x(15), y(morning), right, y(morning), GOLD, { "stroke-dasharray": "2 4", opacity: .8 });
  text(x(15), y(morning) - 5, `Morning high ${morning.toFixed(2)}`, GOLD);

  // the planned trade: what is risked, and twice that as the target
  rect(x(AT), y(TARGET), right - x(AT), y(ENTRY) - y(TARGET), "#2bd46417");
  rect(x(AT), y(ENTRY), right - x(AT), y(STOP) - y(ENTRY), "#ff6b5724");

  // candles, volume
  const most = Math.max(...shown.map(b => b.v)), body = Math.max(1.6, step * .68);
  shown.forEach((b, k) => {
    const i = k + first, color = b.c >= b.o ? UP : DOWN;
    line(x(i), y(b.h), x(i), y(b.l), color, { "stroke-width": 1 });
    rect(x(i) - body / 2, y(Math.max(b.o, b.c)), body, Math.max(1, Math.abs(y(b.o) - y(b.c))), color);
    const tall = b.v / most * (volEnd - volTop - 10);
    rect(x(i) - body / 2, volEnd - tall, body, tall, color, { opacity: i === AT ? 1 : .55 });
  });
  text(6, volTop + 9, "Volume");

  [[fast, GOLD], [slow, VIOLET], [vwap, BLUE]].forEach(([values, color]) =>
    curve(shown.map((_, k) => [x(k + first), y(values[k + first])]), color, color === BLUE ? { "stroke-dasharray": "5 3" } : {}));

  // entry, stop, target, each with its price on the axis
  const tag = (price, color, ink = "#04120a") => {
    rect(right + 1, y(price) - 8, AXIS - 2, 16, color, { rx: 3 });
    text(right + 6, y(price) + 4, price.toFixed(2), ink, { "font-weight": 700 });
  };
  for (const [price, color, name] of [[TARGET, UP, "Target 2R"], [ENTRY, "#ffffff", "Entry"], [STOP, DOWN, "Stop 1R"]]) {
    line(x(AT), y(price), right, y(price), color, { "stroke-width": 1.3, "stroke-dasharray": name === "Entry" ? "6 4" : "none" });
    text(right - 5, y(price) - 5, name, color, { "text-anchor": "end" });
    tag(price, color);
  }
  const ax = x(AT), ay = y(bars[AT].l) + 6;
  make("path", { d: `M${ax} ${ay}l6 9h-3.500v7h-5v-7h-3.500Z`, fill: UP, stroke: "#04120a" }, svg);
  text(ax + 9, ay + 15, "Buy", UP, { "font-weight": 700 });

  const now = bars[bars.length - 1], colour = now.c >= now.o ? UP : DOWN;
  line(x(bars.length - 1), y(now.c), right, y(now.c), colour, { "stroke-dasharray": "2 3" });
  tag(now.c, colour);

  // RSI
  const r = v => foot - 4 - v / 100 * (foot - 4 - rsiTop);
  rect(0, r(70), right, r(30) - r(70), "#b78bff12");
  for (const v of [70, 30]) {
    line(0, r(v), right, r(v), "#ffffff30", { "stroke-dasharray": "3 4" });
    text(right + 6, r(v) + 4, String(v));
  }
  curve(shown.map((_, k) => [x(k + first), r(rsi[k + first])]), VIOLET);
  text(6, rsiTop + 8, `RSI 14  ${rsi[rsi.length - 1].toFixed(1)}`, VIOLET);

  // crosshair, hidden until a pointer is over the chart
  const cross = make("g", { visibility: "hidden", "pointer-events": "none" }, svg);
  const down = make("line", { y1: top, y2: foot, stroke: "#ffffff70", "stroke-dasharray": "3 3" }, cross);
  const across = make("line", { x1: 0, x2: right, stroke: "#ffffff70", "stroke-dasharray": "3 3" }, cross);
  const chip = make("rect", { x: right + 1, width: AXIS - 2, height: 16, rx: 3, fill: "#e8f2ec" }, cross);
  const value = make("text", { x: right + 6, fill: "#04120a", "font-weight": 700 }, cross);

  const read = i => {
    const b = bars[i], move = (b.c / b.o - 1) * 100;
    ohlc.textContent = `${clock(i)}  O ${b.o.toFixed(2)}  H ${b.h.toFixed(2)}  L ${b.l.toFixed(2)}  C ${b.c.toFixed(2)}  ${move >= 0 ? "+" : ""}${move.toFixed(2)}%`;
    ohlc.setAttribute("fill", b.c >= b.o ? UP : DOWN);
  };
  read(bars.length - 1);
  scale = { svg, cross, down, across, chip, value, read, x, first, step, right, top, priceEnd, low, high };
}

function point(event) {
  if (!scale) return;
  const { svg, cross, down, across, chip, value, read, x, first, step, right, top, priceEnd, low, high } = scale;
  const area = svg.getBoundingClientRect();
  const px = event.clientX - area.left, py = event.clientY - area.top;
  const i = Math.max(first, Math.min(bars.length - 1, first + Math.floor((px - 6) / step)));
  read(i);
  cross.setAttribute("visibility", "visible");
  down.setAttribute("x1", x(i));
  down.setAttribute("x2", x(i));
  const inside = py >= top && py <= priceEnd && px <= right;
  for (const el of [across, chip, value]) el.setAttribute("visibility", inside ? "visible" : "hidden");
  across.setAttribute("y1", py);
  across.setAttribute("y2", py);
  chip.setAttribute("y", py - 8);
  value.setAttribute("y", py + 4);
  value.textContent = (low + (priceEnd - py) / (priceEnd - top) * (high - low)).toFixed(2);
}
box.addEventListener("pointermove", point);
box.addEventListener("pointerdown", point);
box.addEventListener("pointerleave", () => {
  if (!scale) return;
  scale.cross.setAttribute("visibility", "hidden");
  scale.read(bars.length - 1);
});

new ResizeObserver(draw).observe(box);
document.fonts?.ready.then(draw);
}
