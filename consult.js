// A six-step consultation intake. The request goes out as an email from the visitor's own mail app.
{
const form = document.getElementById("consult-form");
const $ = id => document.getElementById(id);
const steps = [...form.querySelectorAll(".step")];
const referral = $("referral"), send = $("send"), stopped = $("stopped");
const next = $("next"), back = $("back"), message = $("message"), copied = $("copied");
const field = name => form.elements[name];
let at = 0;

// The referrer's name is asked for, and required, only for a referral.
function syncReferral() {
  const on = field("found").value === "Referral";
  referral.hidden = !on;
  field("referrer").disabled = !on;
}

const checked = name => [...form.querySelectorAll(`input[name=${name}]:checked`)].map(box => box.value);

// Tick-box groups: at least one, and no more than three kinds of help.
function checkGroups() {
  const help = form.querySelector("input[name=help]");
  const n = checked("help").length;
  help.setCustomValidity(n === 0 ? "Choose at least one." : n > 3 ? "Choose up to three." : "");
  form.querySelector("input[name=markets]").setCustomValidity(checked("markets").length ? "" : "Choose at least one.");
}

// Shows one screen: a step, the "not yet" screen or the send screen.
function showScreen(screen, move = true) {
  steps.forEach((step, i) => step.hidden = screen !== i);
  stopped.hidden = screen !== "stopped";
  send.hidden = screen !== "send";
  const asking = typeof screen === "number";
  $("bar").hidden = next.hidden = !asking;
  if (asking) {
    at = screen;
    back.hidden = at === 0;
    $("progress").value = at + 1;
    $("count").textContent = `${at + 1} of ${steps.length}`;
    next.textContent = at === steps.length - 1 ? "Review and send" : "Continue";
  }
  if (!move) return;
  const heading = (asking ? steps[screen] : $(screen)).querySelector("h3");
  heading.focus({ preventScroll: true });
  form.scrollIntoView({ block: "start" });
}

// True when every answer on this step is valid; otherwise points at the first that isn't.
function valid(step) {
  syncReferral();
  checkGroups();
  const bad = [...step.querySelectorAll("input, select, textarea")].find(el => !el.checkValidity());
  if (bad) bad.reportValidity();
  return !bad;
}

const LABELS = [
  ["help", "Wants help with"], ["experience", "Trading real money for"], ["frequency", "Trades"],
  ["markets", "Markets"], ["exit", "Sets stop before entry"], ["risk", "Risk per trade"],
  ["plan", "Written plan"], ["journal_habit", "Keeps a journal"],
  ["check_size", "Sizing question (shares)"], ["check_gap", "Gap question"],
  ["problem", "Biggest problem"], ["recent", "Recent trade"], ["goal", "Wants from the meeting"],
  ["first_name", "First name"], ["surname", "Surname"], ["email", "Email"], ["phone", "Phone"],
  ["found", "Found the page through"], ["referrer", "Referred by"], ["times", "Best times"],
];
const MANY = new Set(["help", "markets"]);

function answer(name) {
  if (MANY.has(name)) return checked(name).join(", ");
  const el = field(name);
  return el.disabled ? "" : el.value.trim();
}

function prepare() {
  const lines = LABELS.filter(([name]) => answer(name)).map(([name, label]) => `${label}: ${answer(name)}`);
  lines.push("Understands this is education, not financial advice: Yes");
  lines.push("Agrees to the Terms and Conditions (updated December 28, 2026): Yes");
  message.value = lines.join("\n");
  const subject = encodeURIComponent(`Consultation request from ${answer("first_name")} ${answer("surname")}`);
  const body = encodeURIComponent(lines.join("\r\n"));
  // Some mail apps cut off very long links, so long requests are pasted instead.
  const long = body.length > 1800;
  $("long").hidden = !long;
  $("mail").href = `mailto:contact@blueprinttrades.com?subject=${subject}` + (long ? "" : `&body=${body}`);
  copied.textContent = "";
  showScreen("send");
}

function forward() {
  // "Not yet" ends the form at step two, so the rest of that step doesn't need answers.
  if (at === 1 && answer("experience") === "Not yet") return showScreen("stopped");
  if (!valid(steps[at])) return;
  // Every step is checked again before sending, in case an earlier answer was cleared.
  if (at < steps.length - 1) return showScreen(at + 1);
  const wrong = steps.findIndex(step => [...step.querySelectorAll("input, select, textarea")].some(el => !el.checkValidity()));
  if (wrong >= 0) { showScreen(wrong); valid(steps[wrong]); return; }
  if (answer("experience") === "Not yet") return showScreen("stopped");
  prepare();
}

next.addEventListener("click", forward);
back.addEventListener("click", () => showScreen(at - 1));
$("change").addEventListener("click", () => showScreen(1));
$("edit").addEventListener("click", () => showScreen(0));
form.addEventListener("submit", e => { e.preventDefault(); forward(); });
form.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); forward(); }
});
form.addEventListener("input", () => { syncReferral(); checkGroups(); });
field("found").addEventListener("change", syncReferral);

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    copied.textContent = "Copied.";
  } catch {
    message.select();
    copied.textContent = "Selected. Press Ctrl+C, or press and hold to copy.";
  }
});

syncReferral();
showScreen(0, false);
}
