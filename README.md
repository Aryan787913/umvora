# Umvora — Safe hours. Full pay.

**Live demo:** https://aryan787913.github.io/umvora/ *(enabled after push)*
**Try instantly:** add `?demo=1` — Dubai construction crew, no typing, no sign-up.

![Umvora demo](screenshots/desktop-demo.png)

## The problem

At least 2.41 billion workers are exposed to excessive heat. Excessive heat is
linked to an estimated 22.85 million occupational injuries and 18,970 deaths
a year (ILO, 2024). In our searches (see "Searches run" below) we found heat
tools aimed at formal workplaces, and one similar shift-planning project
(JeevanShift). We found no tool that combines a no-install global web page,
six languages, an exact paid-hours reshuffle and a WhatsApp crew card.
Informal workers — construction crews, farm labour, delivery riders, street
vendors — often get no warning, and stopping work means losing pay.

## The solution

Umvora is a free, no-install web tool for outdoor workers everywhere:

- **Lower-risk-hours timeline** — live weather for any city on Earth, converted
  to estimated WBGT heat stress with work/rest guidance per hour.
- **Pay-protection reshuffle** — the same paid hours, moved to the lower-risk
  windows of the day (split shift allowed). Pay stays whole.
- **WhatsApp card in 6 languages** — English, Hindi, Spanish, Portuguese,
  French, Arabic. One tap to share with the whole crew.
- **Demo mode + cached fallback** — judges and workers always see a result,
  even if the weather API is down (labelled "cached result" / "demo data").

Demo proof (labelled sample weather — a hot Gulf summer day, not a real date —
Dubai, heavy work, usual 08:00–16:00): lower-risk shift
**05:00–09:00 + 18:00–22:00**, all 8 paid hours kept, heat-exposure index
**105.5 → 36.9 (−65%)**. Definition below; recomputed from `core.js` and
asserted in tests.

## How it works

```mermaid
flowchart LR
  A[City + job + shift] --> B[Geocoding<br/>Open-Meteo]
  B --> C[Live hourly weather<br/>MET Norway api.met.no]
  C --> D[WBGT estimate<br/>Stull wet-bulb + solar/wind globe]
  D --> E[Work/rest guidance<br/>ACGIH-style thresholds]
  E --> F[Reshuffle optimiser<br/>exact search, ≤2 blocks]
  F --> G[WhatsApp card<br/>6 languages]
```

WBGT is an **estimate from forecast data**, labelled as such in the app:
wet-bulb via Stull (2011), globe temperature from estimated solar irradiance
(hour + cloud cover) and wind cooling, combined as
`WBGT = 0.7·Twb + 0.2·Tg + 0.1·Ta` (ISO 7243 form). Guidance framing only —
not medical advice. Emergency warnings are on every card.

## How the 65% is calculated

Heat-exposure index for a shift:

```
index = Σ over worked hours [ max(0, estimated WBGT − threshold) ]
        + 6 × (number of "stop" hours, where guidance says do not work)
threshold = 100%-work WBGT limit for the job type
            (heavy 26.5°C, moderate 28°C, light 31°C; ACGIH-style)
% lower = 1 − (index of moved shift ÷ index of usual shift)
```

Dubai demo check: usual 08:00–16:00 index = 57.5 degree-hours above 26.5°C
+ 8 stop hours × 6 = **105.5**. Moved shift 05:00–09:00 + 18:00–22:00 index
= 24.9 degree-hours + 2 stop hours × 6 = **36.9**. 1 − 36.9/105.5 = **65%**.
Pure degree-hours above threshold alone fall 57.5 → 24.9 (−57%); the headline
65% is the index including the stop-hour penalty, and is labelled as an index
in the app. It compares two placements of the same paid hours on the same
forecast. It is **not** a medical risk reduction: heat risk also depends on
the person, water, shade and clothing.

## Searches run (26 Dec 2026, for name and competitor claims)

- `"Umvora" app company product` — no exact-name product found in results;
  near-names only (Umbrava, Upvora, Ubora, Auvora). Claim wording is therefore
  "we found no exact-name product in these searches", not "none exists".
- `heat stress app outdoor workers shift planning pay protection informal
  workers` — found JeevanShift (similar shift-planning concept, India-focused
  presentation) and OSHA-NIOSH Heat Safety Tool (formal-workplace guidance).
  Wedge claim narrowed accordingly above.
- Earlier same-day anti-crowd searches for 7 other ideas are logged in the
  hackathon log with the live products found.

## Prototype disclosure (JustCodeIt)

Prototype started on **26 Dec 2026** (optional Round 1 prototype: core WBGT /
reshuffle logic, web UI, demo mode, tests, live deploy). Built further during
Round 2: [to list — planned: live-city hardening, supervisor view, local
thresholds, demo video, submission polish]. New work will be committed with
dates during the Round 2 window and listed here before submission. Team size
for JustCodeIt is 1–4; this entry is registered solo.

## Tech stack

HTML + vanilla JS + custom CSS (Clean SaaS, Indigo `#4F46E5`, Inter, 12px
radius, mobile-first). No build step, no backend, no secrets, no tracking.
Weather: MET Norway (free, no key). Geocoding: Open-Meteo (free, no key).
Core logic is pure and unit-tested (`core.js`, `tests/core.test.js`).

## Run locally

```bash
git clone https://github.com/Aryan787913/umvora.git
cd umvora
python3 -m http.server 8000
# open http://localhost:8000/?demo=1
node tests/core.test.js   # 7/7 tests
```

## What's next

- SMS/IVR version for workers without smartphones.
- Employer view: crew-level lower-risk rosters with pay protection built in.
- Local heat-action-plan thresholds per city, with public-health partners.

## Team & AI note

Built solo by **Aaryan Singh** (BSc Computer Science, Ramniranjan Jhunjhunwala
College, Mumbai) for JustCodeIt. AI assistance was used in development and is
disclosed here. Impact numbers: ILO (2024), *Ensuring safety and health at
work in a changing climate*.

MIT License.
