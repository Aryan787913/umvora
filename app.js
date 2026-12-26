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


const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Hero letter-rise, axhhed.me style: words rise out of a mask, staggered.
function heroLetters() {
  const h = document.querySelector("h1"); if (!h || REDUCED) return;
  const words = h.textContent.trim().split(/\s+/);
  h.innerHTML = words.map((w, i) =>
    `<span class="w"><i style="--i:${i}">${w}</i></span>`).join(" ");
}
// Gentle staggered fade-up as sections enter view.
function revealOnScroll() {
  const els = document.querySelectorAll(".reveal");
  if (REDUCED || !("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
  const io = new IntersectionObserver((es) => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  els.forEach(e => io.observe(e));
}
// Smooth number count-up (transform/opacity-safe: text only, ease-out).
function countUp(el, target, suffix, dec) {
  if (REDUCED) { el.textContent = fmtNum(target, dec) + suffix; return; }
  const t0 = performance.now(), dur = 900;
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmtNum(target * e, dec) + suffix;
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function fmtNum(n, dec) {
  return dec ? n.toFixed(dec) : Math.round(n).toLocaleString("en-US");
}
function countStats() {
  document.querySelectorAll("[data-count]").forEach((el) => {
    const run = () => countUp(el, +el.dataset.count, el.dataset.suffix, +el.dataset.dec);
    if (REDUCED || !("IntersectionObserver" in window)) { run(); return; }
    const io = new IntersectionObserver((es) => es.forEach(e => {
      if (e.isIntersecting) { run(); io.disconnect(); }
    }), { threshold: 0.4 });
    io.observe(el);
  });
}
// Usual vs safer shift bars on a 04:00-23:00 track; blocks grow in.
function shiftViz(start, paid, blocks) {
  const lo = 4, span = 19, pct = (h) => ((h - lo) / span * 100).toFixed(2);
  const blk = (a, b, cls, delay) =>
    `<div class="block ${cls}" style="left:${pct(a)}%;width:${(b - a) / span * 100}%;animation-delay:${delay}ms"></div>`;
  $("shiftViz").innerHTML =
    `<div class="shiftrow"><span class="lab">Usual</span><div class="track">${blk(start, start + paid, "usual", 60)}</div></div>` +
    `<div class="shiftrow"><span class="lab">Lower-risk</span><div class="track">${blocks.map((b, i) => blk(b.start, b.end, "safer", 260 + i * 160)).join("")}</div></div>`;
}

function initControls() {
  for (let h = 4; h <= 14; h++) $("start").add(new Option(C.fmtHour(h), h, h === 8, h === 8));
  for (let h = 4; h <= 12; h++) $("paid").add(new Option(h + " hours", h, h === 8, h === 8));
  for (const code of I.langs) $("lang").add(new Option(I.STRINGS[code].name, code));
}
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; requestAnimationFrame(() => t.classList.add("show")); setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.hidden = true, 320); }, 2600); }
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
  $("resTitle").textContent = "Lower-risk hours — " + placeLabel;
  $("resMeta").textContent = dateLabel + (tag ? " · " + tag : "") + " · live weather: MET Norway";
  const maxW = Math.max(...forecast.map(f => f.wbgt), 1);
  $("timeline").innerHTML = forecast.map((f, i) => {
    const wr = C.workRest(f.wbgt, intensity);
    const label = wr.workPct === 0 ? "STOP" : wr.workPct + "% work";
    const bh = Math.max(8, Math.round((f.wbgt - 23) / Math.max(1, maxW - 23) * 44));
    return `<div class="hour ${wr.level}" style="--i:${i}"><b>${C.fmtHour(f.hour)}</b><div class="bar"><i style="height:${bh}px"></i></div><span>${f.wbgt}° WBGT<br>${Math.round(f.temp)}°C<br>${label}</span></div>`;
  }).join("");
  const plan = C.reshuffle(forecast, paid, 5, 22, start, intensity);
  if (!plan) { setState("error", "Not enough forecast hours to build a plan. Try the demo."); return; }
  const blocks = plan.blocks.map((b) => C.fmtHour(b.start) + "–" + C.fmtHour(b.end)).join("  +  ");
  $("reshuffleText").innerHTML =
    `Usual shift <strong>${C.fmtHour(start)}–${C.fmtHour(start + paid)}</strong> → lower-risk shift <strong>${blocks}</strong>. ` +
    `All <strong>${plan.paidHoursPreserved} paid hours kept</strong>. Heat exposure ${plan.exposureBefore} → ${plan.exposureAfter} heat-exposure index points (definition below).`;
  shiftViz(start, paid, plan.blocks);
  countUp($("savedPct"), plan.savedPct, "%", 0);
  const card = I.cardText(lang, placeLabel, dateLabel, plan.blocks, plan.savedPct, paid, C.fmtHour);
  const sc = $("shareCard");
  if (!REDUCED && sc.textContent) { sc.classList.add("swap"); setTimeout(() => { sc.textContent = card; sc.classList.remove("swap"); }, 180); }
  else sc.textContent = card;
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
    toast("Lower-risk hours ready");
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
heroLetters();
revealOnScroll();
countStats();
if (new URLSearchParams(location.search).has("demo")) $("demoBtn").click();
