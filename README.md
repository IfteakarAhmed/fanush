# ফানুস · Fanush

**AI early-warning system for stock-market abnormality on the Dhaka Stock Exchange.**
Aethermind 2026 · Track: **Fintech** · SDG **10.5** (secondary 8.10) · Team **Cosmic Quartet**

> ⚠️ **Round 1 scope.** This repository currently contains only a **static frontend prototype and documentation**, as required by the Aethermind 2026 rulebook (no backend, database or AI code before 11 Dec 2026, 12:00 PM). All data in the prototype is **synthetic sample data**; no real company is shown.

🔗 **Live prototype:** [fanush.vercel.app](https://fanush.vercel.app/)

## The problem

Retail investors in Bangladesh often learn that a stock was manipulated (pump-and-dump, serial trading) only after the price has collapsed. The regulator has penalised many such cases, and the number of active BO accounts has fallen sharply since 2016. Retail investors have no simple, Bangla, early signal, and brokerage compliance teams watch thousands of client accounts manually.

## What Fanush does

Fanush reads daily DSE price and volume data, scores each stock for **abnormal-trading risk**, and explains the reasons in plain Bangla.

| For | Value |
|---|---|
| Retail investors (free tier) | Search a stock, see a risk level and a Bangla explanation, add to watchlist, email alerts |
| Brokerage houses (paid) | Upload client-portfolio CSV, see which clients are exposed to high-risk stocks, compliance alerts and reports |
| Everyone | **Time Machine:** replay a past event day by day and see when Fanush would have warned |

Fanush **does not** give buy/sell advice and **does not** claim that any company or person manipulated the market. It shows a *risk signal* about trading patterns only.

## Prototype screens

1. **Landing** — what Fanush is, a live-style preview and the Time Machine teaser
2. **Dashboard** — stock search, today's risk list, watchlist and market heat map
3. **Stock risk** — chart, risk score, plain-language reasons (English and Bangla)
4. **Time Machine** — day-by-day replay of a fictional sample event, with a playback speed control
5. **Brokerage console** — client-portfolio exposure and compliance alerts
6. **How it works** — the methodology, signals used and the limits of the model

All screens switch between English and বাংলা, and use fictional sample data only (SMPL1–SMPL5).

Run locally: open `index.html` in a browser (no build step). Deploys as-is to Vercel, Netlify or GitHub Pages.

## Planned architecture (Round 2, not yet implemented)

- **Data:** daily DSE price/volume (public historical datasets and libraries), public regulator enforcement orders for labels
- **Detection:** anomaly detection (e.g. Isolation Forest) + a supervised model trained on historically proven cases, combined with fundamentals features
- **Backend:** Java Spring Boot (scheduler, REST API) + PostgreSQL; Python service for the model
- **Frontend:** React
- **LLM:** used only to turn model outputs into Bangla explanations, never to decide the risk score

## AI tools and APIs disclosure

In line with rulebook §7.2:

- **Claude and Claude Code (Anthropic)** — used for research, design, UI code and documentation. All outputs were reviewed by the team.
- **Google Fonts** (Hind Siliguri, Syne, Instrument Serif, JetBrains Mono) — web fonts loaded from Google's CDN; the page falls back to system fonts if they are unavailable. No other external resource is loaded.
- No AI API, model or external data API is called by the Round 1 prototype.
- Any AI tool or API added in later rounds will be listed here.

## Disclaimer

Fanush is an educational prototype built for a hackathon. It is not investment advice and is not a substitute for a licensed adviser. Risk scores indicate unusual trading patterns, not proven wrongdoing.

## Team — Cosmic Quartet

- Khandokar Ifteakar Ahmed — frontend, backend, deployment, business pitch
- Jawad Ahmed — AI/ML
- Sanjida Akter — data and content
- Afreen — market research, Bangla content, testing

## License

[MIT](LICENSE)
