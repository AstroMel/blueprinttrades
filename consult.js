// Consultation requests go out as an email from the visitor's own mail app.
{
const form = document.getElementById("consult-form");
const referral = document.getElementById("referral");
const send = document.getElementById("send");
const message = document.getElementById("message");
const copied = document.getElementById("copied");
const field = name => form.elements[name];

// The referrer's name is asked for, and required, only for a referral.
function syncReferral() {
  const on = field("found").value === "Referral";
  referral.hidden = !on;
  field("referrer").disabled = !on;
}

const LABELS = {
  name: "Name", email: "Email", phone: "Phone", instagram: "Instagram", tiktok: "TikTok",
  youtube: "YouTube", x: "X (Twitter)", other_social: "Other page", found: "Found the page through",
  referrer: "Referred by", help: "Wants help with",
};

function prepare() {
  syncReferral();
  if (!form.reportValidity()) return;
  const lines = Object.entries(LABELS)
    .filter(([name]) => !field(name).disabled && field(name).value.trim())
    .map(([name, label]) => `${label}: ${field(name).value.trim()}`);
  message.value = lines.join("\n");
  document.getElementById("mail").href = "mailto:hello@blueprinttrades.com"
    + "?subject=" + encodeURIComponent("Consultation request from " + field("name").value.trim())
    + "&body=" + encodeURIComponent(lines.join("\r\n"));
  copied.textContent = "";
  send.hidden = false;
  send.focus();
}

document.getElementById("prepare").addEventListener("click", prepare);
form.addEventListener("submit", e => { e.preventDefault(); prepare(); });
form.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); prepare(); }
});
// Any edit makes the prepared email out of date.
form.addEventListener("input", e => {
  if (e.target === message) return;
  syncReferral();
  send.hidden = true;
});
field("found").addEventListener("change", () => { syncReferral(); send.hidden = true; });

document.getElementById("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    copied.textContent = "Copied.";
  } catch {
    message.select();
    copied.textContent = "Selected. Press Ctrl+C, or press and hold to copy.";
  }
});

syncReferral();
}
