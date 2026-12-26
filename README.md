# Umvora — Safe hours. Full pay.

**Live demo:** https://aryan787913.github.io/umvora/ *(enabled after push)*
**Try instantly:** add `?demo=1` — Dubai construction crew, no typing, no sign-up.

![Umvora demo](screenshots/desktop-demo.png)

## The problem

2.4 billion workers are exposed to excessive heat. Excessive heat is linked to
about 22.85 million work injuries and 18,970 deaths a year (ILO, 2024).
Existing heat apps serve formal workplaces in rich countries. Informal workers
— construction crews, farm labour, delivery riders, street vendors — get no
warning, and stopping work means losing pay.

## The solution

Umvora is a free, no-install web tool for outdoor workers everywhere:

- **Safe-hours timeline** — live weather for any city on Earth, converted to
  estimated WBGT heat stress with work/rest guidance per hour.
- **Pay-protection reshuffle** — the same paid hours, moved to the safest
  windows of the day (split shift allowed). Pay stays whole.
- **WhatsApp card in 6 languages** — English, Hindi, Spanish, Portuguese,
  French, Arabic. One tap to share with the whole crew.
- **Demo mode + cached fallback** — judges and workers always see a result,
  even if the weather API is down (labelled "cached result" / "demo data").

Demo proof (labelled sample weather, Dubai heavy work, usual 08:00–16:00):
safer shift **05:00–09:00 + 18:00–22:00**, all 8 paid hours kept, heat
exposure **105.5 → 36.9 degree-hours (−65%)**.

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
- Employer view: crew-level safe rosters with pay protection built in.
- Local heat-action-plan thresholds per city, with public-health partners.

## Team & AI note

Built solo by **Aaryan Singh** (BSc Computer Science, Ramniranjan Jhunjhunwala
College, Mumbai) for JustCodeIt. AI assistance was used in development and is
disclosed here. Impact numbers: ILO (2024), *Ensuring safety and health at
work in a changing climate*.

MIT License.
