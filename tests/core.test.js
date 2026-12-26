"use strict";
const assert = require("node:assert");
const C = require("../core.js");
const I = require("../i18n.js");
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };

t("wet bulb below dry bulb, rises with humidity", () => {
  assert.ok(C.wetBulbC(40, 30) < 40);
  assert.ok(C.wetBulbC(40, 80) > C.wetBulbC(40, 30));
  assert.ok(Math.abs(C.wetBulbC(30, 100) - 30) < 1.5);
});
t("solar zero at night, peaks midday, cut by cloud", () => {
  assert.equal(C.solarWm2(2, 0), 0);
  assert.ok(C.solarWm2(13, 0) > C.solarWm2(8, 0));
  assert.ok(C.solarWm2(13, 100) < C.solarWm2(13, 0));
});
t("WBGT rises with heat/humidity/sun, falls with wind", () => {
  assert.ok(C.wbgtEstimateC(45, 30, 2, 13, 0) > C.wbgtEstimateC(35, 30, 2, 13, 0));
  assert.ok(C.wbgtEstimateC(40, 80, 2, 13, 0) > C.wbgtEstimateC(40, 20, 2, 13, 0));
  assert.ok(C.wbgtEstimateC(40, 40, 8, 13, 0) < C.wbgtEstimateC(40, 40, 0, 13, 0));
  assert.ok(C.wbgtEstimateC(40, 40, 2, 13, 0) > C.wbgtEstimateC(40, 40, 2, 6, 0));
});
t("work-rest thresholds by intensity", () => {
  assert.equal(C.workRest(25, "heavy").workPct, 100);
  assert.equal(C.workRest(29, "heavy").workPct, 50);
  assert.equal(C.workRest(29, "light").workPct, 100);
  assert.equal(C.workRest(40, "moderate").level, "stop");
});
t("reshuffle preserves paid hours and cuts exposure (Dubai demo)", () => {
  const raw = [[5,33,55,3,0],[6,34,52,3,0],[7,35,48,3,0],[8,37,44,4,0],[9,39,40,4,0],[10,41,36,5,0],[11,43,32,5,0],[12,44,30,5,0],[13,45,28,5,0],[14,45,27,5,0],[15,44,29,5,0],[16,43,31,4,0],[17,41,35,4,0],[18,39,40,3,0],[19,37,45,3,0],[20,36,48,3,0],[21,35,50,3,0],[22,34,53,3,0]];
  const fc = raw.map(([hour, temp, rh, wind, cloud]) => ({ hour, wbgt: C.round1(C.wbgtEstimateC(temp, rh, wind, hour, cloud)) }));
  const plan = C.reshuffle(fc, 8, 5, 22, 8, "heavy");
  assert.equal(plan.paidHoursPreserved, 8);
  assert.ok(plan.blocks.length >= 1 && plan.blocks.length <= 2);
  assert.ok(plan.exposureAfter < plan.exposureBefore);
  assert.ok(plan.savedPct > 30, "savedPct=" + plan.savedPct);
  console.log("   demo plan:", JSON.stringify(plan.blocks), "exposure", plan.exposureBefore, "->", plan.exposureAfter, "(" + plan.savedPct + "% cut)");
});
t("reshuffle on mild day keeps a compact block", () => {
  const fc = Array.from({ length: 18 }, (_, i) => ({ hour: 5 + i, wbgt: 22 }));
  const plan = C.reshuffle(fc, 8, 5, 22, 8, "moderate");
  assert.equal(plan.paidHoursPreserved, 8);
  assert.equal(plan.savedPct, 0);
});
t("i18n: 6 languages, card contains plan + hours", () => {
  assert.equal(I.langs.length, 6);
  for (const lang of I.langs) {
    const card = I.cardText(lang, "Dubai", "Demo", [{ start: 5, end: 9 }, { start: 17, end: 21 }], 62, 8, C.fmtHour);
    assert.ok(card.includes("05:00") && card.includes("62%") && card.includes("8"), lang);
  }
});
console.log("\n" + n + "/" + n + " tests passed");
