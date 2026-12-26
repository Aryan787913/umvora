"use strict";
const C = window.UmvoraCore, I = window.UmvoraI18n;
const $ = (id) => document.getElementById(id);

// Demo scenario: labelled sample hourly weather (hot Gulf summer day) so judges
// see the full flow instantly, even if the live API is down.
const DEMO = { place: "Dubai, United Arab Emirates", sample: true,
  hours: [ // hour, tempC, rh%, wind m/s, cloud%
    [5,33,55,3,0],[6,34,52,3,0],[7,35,48,3,0],[8,37,44,4,0],[9,39,40,4,0],
    [10,41,36,5,0],[11,43,32,5,0],[12,44,30,5,0],[13,45,28,5,0],[14,45,27,5,0],
    [15,44,29,5,0],[16,43,31,4,0],[17,41,35,4,0],[18,39,40,3,0],[19,37,45,3,0],
    [20,36,48,3,0],[21,35,50,3,0],[22,34,53,3,0]] };

function initControls() {
  for (let h = 4; h <= 14; h++) $("start").add(new Option(C.fmtHour(h), h, h === 8, h === 8));
  for (let h = 4; h <= 12; h++) $("paid").add(new Option(h + " hours", h, h === 8, h === 8));
  for (const code of I.langs) $("lang").add(new Option(I.STRINGS[code].name, code));
}
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; setTimeout(() => t.hidden = true, 2600); }
function setState(state, msg) {
  $("empty").hidden = state !== "empty";
  $("loading").hidden = state !== "loading";
  $("error").hidden = state !== "error";
  if (state === "error") $("error").textContent = msg;
  $("goBtn").disabled = state === "loading";
  $("demoBtn").disabled = state === "loading";
}

async function geocode(name) {
  const url = "https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=" + encodeURIComponent(name);
  const r = await fetch(url); if (!r.ok) throw new Error("geocode");
  const j = await r.json();
  if (!j.results || !j.results.length) throw new Error("notfound");
  const g = j.results[0];
  return { lat: g.latitude, lon: g.longitude, label: g.name + (g.country ? ", " + g.country : ""), tz: g.timezone };
}

// MET Norway locationforecast: free, no key. Browser sends its own UA.
async function fetchWeather(lat, lon, tz) {
  const key = "umvora:" + lat.toFixed(2) + "," + lon.toFixed(2);
  try {
    const r = await fetch("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=" + lat + "&lon=" + lon);
    if (!r.ok) throw new Error("met");
    const j = await r.json();
    const rows = j.properties.timeseries.slice(0, 36).map((t) => {
      const d = t.data.instant.details;
      const local = new Date(new Date(t.time).toLocaleString("en-US", { timeZone: tz || "UTC" }));
      return { date: local.toDateString(), hour: local.getHours(), temp: d.air_temperature,
               rh: d.relative_humidity, wind: d.wind_speed, cloud: d.cloud_area_fraction };
    });
    // Pick tomorrow if today's working window is mostly past, else today.
    const nowH = new Date(new Date().toLocaleString("en-US", { timeZone: tz || "UTC" })).getHours();
    const dates = [...new Set(rows.map((r) => r.date))];
    const date = nowH >= 15 && dates[1] ? dates[1] : dates[0];
    const hours = rows.filter((r) => r.date === date && r.hour >= 4 && r.hour <= 22)
      .map((r) => [r.hour, r.temp, r.rh, r.wind, r.cloud]);
    if (hours.length < 8) throw new Error("short");
    const out = { dateLabel: date, hours, cached: false };
    try { localStorage.setItem(key, JSON.stringify(out)); } catch (e) { /* private mode */ }
    return out;
  } catch (e) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved) return { ...saved, cached: true };
    } catch (e2) { /* ignore */ }
    throw e;
  }
}

function render(placeLabel, dateLabel, rawHours, intensity, start, paid, lang, tag) {
  const forecast = rawHours.map(([hour, temp, rh, wind, cloud]) => ({
    hour, temp, wbgt: C.round1(C.wbgtEstimateC(temp, rh, wind, hour, cloud)),
  })).sort((a, b) => a.hour - b.hour);
  $("resTitle").textContent = "Safe hours — " + placeLabel;
  $("resMeta").textContent = dateLabel + (tag ? " · " + tag : "") + " · live weather: MET Norway";
  $("timeline").innerHTML = forecast.map((f) => {
    const wr = C.workRest(f.wbgt, intensity);
    const label = wr.workPct === 0 ? "STOP" : wr.workPct + "% work";
    return `<div class="hour ${wr.level}"><b>${C.fmtHour(f.hour)}</b>${f.wbgt}° WBGT<br>${Math.round(f.temp)}°C<br>${label}</div>`;
  }).join("");
  const plan = C.reshuffle(forecast, paid, 5, 22, start, intensity);
  if (!plan) { setState("error", "Not enough forecast hours to build a safe plan. Try the demo."); return; }
  const blocks = plan.blocks.map((b) => C.fmtHour(b.start) + "–" + C.fmtHour(b.end)).join("  +  ");
  $("reshuffleText").innerHTML =
    `Usual shift <strong>${C.fmtHour(start)}–${C.fmtHour(start + paid)}</strong> → safer shift <strong>${blocks}</strong>. ` +
    `All <strong>${plan.paidHoursPreserved} paid hours kept</strong>. Heat exposure ${plan.exposureBefore} → ${plan.exposureAfter} degree-hours above the safe line.`;
  $("savedPct").textContent = plan.savedPct + "%";
  const card = I.cardText(lang, placeLabel, dateLabel, plan.blocks, plan.savedPct, paid, C.fmtHour);
  $("shareCard").textContent = card;
  $("shareCard").dir = lang === "ar" ? "rtl" : "ltr";
  $("waBtn").href = "https://wa.me/?text=" + encodeURIComponent(card);
  $("result").hidden = false;
  setState("done");
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function run(placeName) {
  setState("loading");
  try {
    const g = await geocode(placeName);
    const w = await fetchWeather(g.lat, g.lon, g.tz);
    render(g.label, w.dateLabel, w.hours, $("job").value, +$("start").value, +$("paid").value,
           $("lang").value, w.cached ? "cached result" : "");
    toast("Safe hours ready");
  } catch (e) {
    setState("error", e.message === "notfound"
      ? "We could not find that place. Check the spelling, or try the demo."
      : "Live weather is unavailable right now. Try again in a minute, or use the demo — it always works.");
  }
}

$("form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const name = $("place").value.trim();
  if (!name) { setState("error", "Enter a city or place first — or tap Try the demo."); return; }
  run(name);
});
$("demoBtn").addEventListener("click", () => {
  $("place").value = "Dubai"; $("job").value = "heavy"; $("start").value = "8"; $("paid").value = "8";
  render(DEMO.place, "Demo day (sample weather, labelled)", DEMO.hours, "heavy", 8, 8, $("lang").value, "demo data");
  toast("Demo loaded");
});
$("lang").addEventListener("change", () => { if (!$("result").hidden) $("demoBtn").click(); });
$("copyBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("shareCard").textContent); toast("Card copied"); }
  catch (e) { toast("Copy failed — long-press the card text"); }
});
initControls();
if (new URLSearchParams(location.search).has("demo")) $("demoBtn").click();
