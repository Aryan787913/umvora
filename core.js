// Umvora core logic — pure, deterministic, unit-tested (tests/core.test.js).
// Works in browser (window.UmvoraCore) and Node (module.exports).
(function (global) {
  "use strict";

  // Wet-bulb temperature, Stull (2011) approximation. Ta in °C, RH in %.
  function wetBulbC(ta, rh) {
    rh = Math.min(100, Math.max(1, rh));
    return (
      ta * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
      Math.atan(ta + rh) -
      Math.atan(rh - 1.676331) +
      0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
      4.686035
    );
  }

  // Estimated solar irradiance (W/m²) from local hour + cloud cover %.
  // Simple clear-sky bell peaking ~850 W/m² at 13:00, cut by cloud.
  // This is an ESTIMATE for guidance, not a measurement.
  function solarWm2(hour, cloudPct) {
    if (hour < 6 || hour > 19) return 0;
    const bell = Math.sin(((hour - 6) / 13) * Math.PI); // 0..1..0
    const clear = 850 * Math.pow(Math.max(0, bell), 1.2);
    const cloud = Math.min(100, Math.max(0, cloudPct == null ? 20 : cloudPct));
    return clear * (1 - 0.75 * (cloud / 100));
  }

  // Estimated outdoor WBGT (°C): WBGT = 0.7·Twb + 0.2·Tg + 0.1·Ta (ISO 7243 form).
  // Globe temp Tg estimated from air temp + solar heating − wind cooling.
  // Forecast-based estimate only — labelled as such in the UI. Not medical advice.
  function wbgtEstimateC(ta, rh, windMs, hour, cloudPct) {
    const twb = wetBulbC(ta, rh);
    const solar = solarWm2(hour, cloudPct);
    const wind = Math.max(0, windMs || 0);
    const tg = ta + (solar / 45) * (1 / (1 + 0.35 * wind));
    return 0.7 * twb + 0.2 * tg + 0.1 * ta;
  }

  // ACGIH-style screening thresholds (°C WBGT) for acclimatised workers,
  // by work intensity and % of each hour spent working. Guidance framing.
  const WORK_REST = {
    light:    { 100: 31.0, 75: 31.0, 50: 32.0, 25: 32.5 },
    moderate: { 100: 28.0, 75: 29.0, 50: 30.0, 25: 31.5 },
    heavy:    { 100: 26.5, 75: 28.0, 50: 29.5, 25: 30.5 },
  };

  // Returns {workPct, level} for an hour. level: safe|caution|rest|stop
  function workRest(wbgt, intensity) {
    const t = WORK_REST[intensity] || WORK_REST.moderate;
    if (wbgt <= t[100]) return { workPct: 100, level: "safe" };
    if (wbgt <= t[75]) return { workPct: 75, level: "caution" };
    if (wbgt <= t[50]) return { workPct: 50, level: "rest" };
    if (wbgt <= t[25]) return { workPct: 25, level: "rest" };
    return { workPct: 0, level: "stop" };
  }

  // Heat exposure of a set of hours = sum of WBGT above the 100%-work threshold.
  function exposure(hours, intensity) {
    const base = (WORK_REST[intensity] || WORK_REST.moderate)[100];
    return hours.reduce((s, h) => s + Math.max(0, h.wbgt - base) + (workRest(h.wbgt, intensity).workPct === 0 ? 6 : 0), 0); // stop-hours heavily penalised
  }

  // Pay-protection reshuffle: choose `paidHours` hours inside [windowStart, windowEnd)
  // minimising heat exposure, in at most 2 contiguous blocks (split shift).
  // forecast: [{hour, wbgt}] sorted by hour. Returns {blocks, hours, exposureBefore, exposureAfter, savedPct}
  function reshuffle(forecast, paidHours, windowStart, windowEnd, origStart, intensity) {
    const byHour = new Map(forecast.map((f) => [f.hour, f]));
    const orig = [];
    for (let h = origStart; h < origStart + paidHours; h++) if (byHour.has(h)) orig.push(byHour.get(h));
    const exposureBefore = exposure(orig, intensity);

    const cand = forecast.filter((f) => f.hour >= windowStart && f.hour + 1 <= windowEnd);
    let best = null;
    // Try every 1-block and 2-block combination (small search space, exact optimum).
    const blocksOf = (start, len) => {
      const out = [];
      for (let h = start; h < start + len; h++) { if (h < windowStart || h + 1 > windowEnd || !byHour.has(h)) return null; out.push(byHour.get(h)); }
      return out;
    };
    const consider = (blocks) => {
      const hours = blocks.flat();
      if (hours.length !== paidHours) return;
      const exp = exposure(hours, intensity);
      const span = hours[hours.length - 1].hour + 1 - hours[0].hour;
      const score = exp * 100 + span; // prefer low exposure, then compact day
      if (!best || score < best.score) best = { blocks, hours, exp, score };
    };
    for (const f of cand) {
      const one = blocksOf(f.hour, paidHours);
      if (one) consider([one]);
      for (let len1 = 1; len1 < paidHours; len1++) {
        const b1 = blocksOf(f.hour, len1);
        if (!b1) continue;
        for (const g of cand) {
          if (g.hour < f.hour + len1) continue;
          const b2 = blocksOf(g.hour, paidHours - len1);
          if (b2) consider([b1, b2]);
        }
      }
    }
    if (!best) return null;
    return {
      blocks: best.blocks.map((b) => ({ start: b[0].hour, end: b[b.length - 1].hour + 1 })),
      hours: best.hours,
      exposureBefore: round1(exposureBefore),
      exposureAfter: round1(best.exp),
      savedPct: exposureBefore > 0 ? Math.round((1 - best.exp / exposureBefore) * 100) : 0,
      paidHoursPreserved: best.hours.length,
    };
  }

  function round1(x) { return Math.round(x * 10) / 10; }
  function fmtHour(h) { return String(h).padStart(2, "0") + ":00"; }

  const api = { wetBulbC, solarWm2, wbgtEstimateC, workRest, exposure, reshuffle, fmtHour, round1, WORK_REST };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.UmvoraCore = api;
})(typeof window !== "undefined" ? window : globalThis);
