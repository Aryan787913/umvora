// Umvora share-card strings — 6 languages. Short, plain, worker-first.
(function (global) {
  "use strict";
  const STRINGS = {
    en: { name: "English", title: "Umvora — safe hours, full pay", work: "Work", rest: "Rest in shade + water", stop: "Too hot — do not work", plan: "Lower-risk shift, same paid hours", exposure: "Heat-exposure index lower by", hours: "paid hours kept", note: "Estimate from weather forecast. Not medical advice. If dizzy or sick, stop and seek help." },
    hi: { name: "हिन्दी", title: "Umvora — सुरक्षित घंटे, पूरी मज़दूरी", work: "काम करें", rest: "छाया में आराम + पानी", stop: "बहुत गर्मी — काम न करें", plan: "सुरक्षित शिफ्ट, उतने ही पैसे वाले घंटे", exposure: "गर्मी का असर कम हुआ", hours: "पैसे वाले घंटे बरकरार", note: "मौसम पूर्वानुमान पर आधारित अनुमान। चिकित्सा सलाह नहीं। चक्कर या तबीयत खराब हो तो रुकें और मदद लें।" },
    es: { name: "Español", title: "Umvora — horas seguras, pago completo", work: "Trabajar", rest: "Descanso a la sombra + agua", stop: "Demasiado calor — no trabajar", plan: "Turno más seguro, mismas horas pagadas", exposure: "Exposición al calor reducida en", hours: "horas pagadas conservadas", note: "Estimación del pronóstico del tiempo. No es consejo médico. Si se siente mareado o enfermo, pare y busque ayuda." },
    pt: { name: "Português", title: "Umvora — horas seguras, pagamento total", work: "Trabalhar", rest: "Descanso na sombra + água", stop: "Calor demais — não trabalhar", plan: "Turno mais seguro, mesmas horas pagas", exposure: "Exposição ao calor reduzida em", hours: "horas pagas mantidas", note: "Estimativa da previsão do tempo. Não é conselho médico. Se sentir tontura ou mal-estar, pare e procure ajuda." },
    fr: { name: "Français", title: "Umvora — heures sûres, salaire complet", work: "Travailler", rest: "Repos à l'ombre + eau", stop: "Trop chaud — ne pas travailler", plan: "Horaire plus sûr, mêmes heures payées", exposure: "Exposition à la chaleur réduite de", hours: "heures payées conservées", note: "Estimation d'après les prévisions météo. Pas un avis médical. En cas de vertige ou de malaise, arrêtez et demandez de l'aide." },
    ar: { name: "العربية", title: "Umvora — ساعات آمنة، أجر كامل", work: "اعمل", rest: "استراحة في الظل + ماء", stop: "حار جداً — لا تعمل", plan: "وردية أكثر أماناً، نفس الساعات المدفوعة", exposure: "انخفض التعرض للحرارة بنسبة", hours: "ساعات مدفوعة محفوظة", note: "تقدير من توقعات الطقس. ليس نصيحة طبية. إذا شعرت بالدوار أو المرض، توقف واطلب المساعدة." },
  };
  function cardText(lang, place, dateLabel, blocks, savedPct, paidHours, fmtHour) {
    const s = STRINGS[lang] || STRINGS.en;
    const plan = blocks.map((b) => fmtHour(b.start) + "–" + fmtHour(b.end)).join("  +  ");
    return [s.title, place + " · " + dateLabel, s.plan + ": " + plan,
      s.exposure + " " + savedPct + "% · " + paidHours + " " + s.hours, s.note].join("\n");
  }
  const api = { STRINGS, cardText, langs: Object.keys(STRINGS) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.UmvoraI18n = api;
})(typeof window !== "undefined" ? window : globalThis);
