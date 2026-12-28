// The time beside the ticker tape, always in US Eastern time.
(function () {
  var out = document.getElementById('clock');
  if (!out) return;
  var time = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  function tick() { out.textContent = time.format(new Date()); }
  tick();
  setInterval(tick, 1000);
})();
