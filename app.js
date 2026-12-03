/* ==========================================================================
   Fanush / ফানুস — front-end prototype (static, vanilla JS).
   No backend, no API calls, no AI/ML code. All data is fictional (sample-data.js).

   Sections:
     1. Helpers & state
     2. T dictionary (EN + বাংলা) and i18n
     3. Utilities: reveal(), countUp()
     4. Chart & gauge renderers
     5. Views (landing, dashboard, stock, time machine, brokerage, how)
     6. Router (hash) + page transition
     7. App shell (header scroll, mobile menu, language toggle)
     8. Lantern background canvas
     9. Boot + public API (window.Fanush)
   ========================================================================== */
(function () {
  "use strict";

  /* ======================================================================
     1. Helpers & state
     ====================================================================== */
  var D = window.FANUSH;
  var app = document.getElementById("app");
  var LS_KEY = "fanush.lang";
  var lang = "en";
  var tmCleanup = null;    // set by the Time Machine view; stops its timers, frame loop and listeners
  var BK_MAX = 2000, BK_RANK = { high: 3, mid: 2, low: 1 };
  // Brokerage console state, kept across language switches: loaded rows, active tab, table sort / search / filter, last message
  var bk = { data: null, src: "", file: "", tab: "overview", sort: { k: "level", d: -1 }, q: "", flt: "all", msg: null };
  var WL_KEY = "fanush.watch";
  var watch = {};          // watchlist: { SMPL1: true }, mirrored to localStorage (try/catch inside storeGet/storeSet)
  var stockRange = 90;     // chart range chosen on the stock page (30 / 60 / 90 days), kept across language switches
  var silentRender = false; // true while render() re-draws in place (language switch): skip entrance animations

  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(reduceMq && reduceMq.matches); }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function byId(id) { return D.stocks.filter(function (s) { return s.id === id; })[0]; }
  function levelOf(score) { return score >= 70 ? "high" : score >= 40 ? "mid" : "low"; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  function storeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked: ignore */ } }
  (function loadWatch() {
    try {
      var a = JSON.parse(storeGet("fanush.watch") || "[]");
      if (Array.isArray(a)) a.forEach(function (id) { if (typeof id === "string" && byId(id)) watch[id] = true; });
    } catch (e) { /* bad or missing data: start empty */ }
  })();

  /* ======================================================================
     2. T dictionary and i18n
        Every visible string lives here with both `en` and `bn`.
        {name} placeholders are filled by t(key, vars). Some values hold
        trusted inline HTML (<strong>, <em>) written by us, never user input.
     ====================================================================== */
  var T = {
    en: {
      "meta.title": "Fanush · Early warning for abnormal trading on the DSE (Prototype)",
      "meta.desc": "Fanush: an early-warning risk signal for abnormal trading on the Dhaka Stock Exchange. Aethermind 2026 prototype, sample data only.",
      "skip": "Skip to content",
      "banner": "Prototype · all data is sample data · no real company is shown",
      "brand.aria": "Fanush home",
      "nav.aria": "Main",
      "nav.home": "Home", "nav.app": "Dashboard", "nav.tm": "Time Machine", "nav.broker": "Brokerage", "nav.how": "How it works",
      "nav.menu": "Open menu", "nav.menuClose": "Close menu",
      "lang.aria": "Language",

      "footer.disc.h": "Disclaimer",
      "footer.disc": "Fanush is not investment advice and not a buy/sell recommendation. It does not prove that any company or person manipulated the market; it only shows a <em>risk signal</em> about unusual trading patterns. Verify for yourself or speak to a licensed adviser before deciding.",
      "footer.pages": "Pages", "footer.project": "Project",
      "footer.github": "GitHub repository", "footer.newtab": " (opens in a new tab)",
      "footer.team": "Team Cosmic Quartet", "footer.event": "Aethermind 2026 · Fintech · SDG 10.5",
      "footer.sample": "Prototype · fictional sample data only (SMPL1–SMPL5)",
      "footer.copy": "© 2026 Fanush · ফানুস",

      "lv.low": "Low risk", "lv.mid": "Medium risk", "lv.high": "High risk",

      "land.eyebrow": "Know before the crash · Fintech · SDG 10.5",
      "land.title": "Know <em class=\"accent\">before</em> the crash, not after.",
      "land.lead": "Fanush reads daily DSE price and volume data and raises a plain-language risk signal when trading looks abnormal, so small investors are not the last to know.",
      "land.cta1": "Open dashboard", "land.cta2": "Watch the Time Machine",
      "land.pill1": "Daily DSE data", "land.pill2": "Explainable risk scores", "land.pill3": "English & বাংলা",
      "land.pv.aria": "Preview of a risk card for the sample stock SMPL1",
      "land.pv.label": "Risk card preview", "land.pv.score": "Risk score",
      "land.pv.spark": "SMPL1 price, last 30 days", "land.pv.note": "Sample data · not a real company",
      "land.tk.aria": "Sample stocks with today's change and risk level",

      "land.p.eyebrow": "The problem",
      "land.p.title": "Penalties arrive after the damage is done",
      "land.p.pre": "Tk ", "land.p.crore": " crore", "land.p.lakh": " lakh",
      "land.p1": "fined on market manipulators in about 1.5 years",
      "land.p2": "collected so far",
      "land.p3": "BO accounts, July 2016 → FY2025-26",
      "land.p.src1": "The Daily Star, Mar 2026", "land.p.src2": "CDBL data via The Daily Star, 2026",
      "land.p.line": "Regulator surveillance is internal. Retail investors get no early signal.",

      "land.h.eyebrow": "How it works",
      "land.h.title": "From raw data to a reason you can read",
      "land.h1.t": "Data", "land.h1.d": "Daily price, volume and company data from the DSE.",
      "land.h2.t": "Model", "land.h2.d": "Anomaly detection plus a model trained on regulator-proven manipulation cases.",
      "land.h3.t": "Explanation", "land.h3.d": "Plain-language reasons, in English or Bangla.",
      "land.h.note": "The model decides the score; a language model only explains it.",

      "land.tm.eyebrow": "Time Machine",
      "land.tm.title": "Replay a pump and crash, and see the warning first",
      "land.tm.lead": "In this sample event the price climbs sharply and then collapses. Fanush would have raised its signal days before the peak.",
      "land.tm.cta": "Open the Time Machine",
      "land.tm.cap": "Sample event · signal on day {d}, price peak on day {p}, {n} days later.",
      "land.tm.label": "Animated chart of a sample pump and crash with the Fanush signal before the peak",

      "land.w.eyebrow": "Who it is for",
      "land.w.title": "Made for investors and the brokers who serve them",
      "land.w1.l": "Retail investors",
      "land.w1.items": ["Search any stock", "See a clear risk score", "Read the reasons in plain language", "Keep a watchlist", "Get alerts when risk rises"],
      "land.w1.cta": "Open dashboard",
      "land.w2.l": "Brokerage houses",
      "land.w2.items": ["Upload client portfolios", "See client exposure to high-risk stocks", "Receive compliance alerts", "Download reports"],
      "land.w2.cta": "Open brokerage console",

      "land.pr.eyebrow": "Pricing",
      "land.pr.title": "Simple plans, honest estimates",
      "land.pr.note": "Initial estimates — being validated with users",
      "land.pr.free": "Free", "land.pr.free.p": "Free",
      "land.pr.free.items": ["Basic risk scores", "English & বাংলা"],
      "land.pr.pro": "Premium", "land.pr.pro.per": "/month",
      "land.pr.pro.items": ["Everything in Free", "Risk alerts", "Watchlist"],
      "land.pr.br": "Brokerage", "land.pr.br.from": "from ", "land.pr.br.per": "/month",
      "land.pr.br.items": ["Brokerage console", "Compliance reports", "Client exposure view"],

      "land.sdg": "SDG 10.5 · Stronger oversight of financial markets, and equal information for small and large investors.",

      "land.team.eyebrow": "Team Cosmic Quartet",
      "land.team.title": "Four people, one early warning",
      "land.team.r1": "Product, full-stack", "land.team.r2": "AI / ML", "land.team.r3": "Data", "land.team.r4": "Research & content",

      "land.cta.title": "Be the <em class=\"accent\">first</em> to know, not the last",
      "land.cta.lead": "Try the prototype with sample data. No sign-up, no real company, no advice.",

      "how.eyebrow": "Methodology · Plain language", "how.title": "How Fanush works",
      "how.lead": "How a risk signal is produced, what the model looks at, and what it does and does not mean.",
      "how.pipe.tag": "Planned architecture (Round 2)",
      "how.pipe.title": "From DSE data to your dashboard",
      "how.pipe.aria": "Pipeline in six steps: DSE daily data, Spring Boot scheduler, PostgreSQL, Python ML service, REST API, React dashboard.",
      "how.pipe.note": "This prototype is a static front end with sample data. None of these services run yet.",
      "how.n1.t": "DSE daily data", "how.n1.d": "Prices, volume and company facts",
      "how.n2.t": "Spring Boot scheduler", "how.n2.d": "Collects the data every trading day",
      "how.n3.t": "PostgreSQL", "how.n3.d": "Stores history and risk scores",
      "how.n4.t": "Python ML service", "how.n4.d": "Anomaly model and supervised model",
      "how.n5.t": "REST API", "how.n5.d": "Serves scores and reasons",
      "how.n6.t": "React dashboard", "how.n6.d": "Investor and brokerage views",
      "how.m.eyebrow": "The model", "how.m.title": "Two layers, one score",
      "how.m.lead": "One layer spots what looks strange. The other recognises what strange looked like in proven cases.",
      "how.m.l1.t": "Isolation Forest", "how.m.l1.k": "Layer 1 · Anomaly detection",
      "how.m.l1.d": "Learns what a stock's normal trading looks like and flags days that look very different. It needs no labelled cases.",
      "how.m.l2.t": "Supervised model", "how.m.l2.k": "Layer 2 · Trained on proven cases",
      "how.m.l2.d": "Trained on cases the regulator has already proven. It learns which unusual patterns have looked like manipulation before.",
      "how.m.out": "Risk score 0–100 → Low, Medium or High",
      "how.f.title": "What the model looks at",
      "how.f1.t": "5-day price change", "how.f1.d": "How far the price moved in the last five trading days.",
      "how.f2.t": "Volume ÷ 20-day average", "how.f2.d": "Today's trading compared with the stock's own recent normal.",
      "how.f3.t": "Volatility", "how.f3.d": "How wildly the price swings from day to day.",
      "how.f4.t": "Free float %", "how.f4.d": "The share of stock ordinary investors can trade. A low float lets a small amount of money move the price.",
      "how.f5.t": "Category", "how.f5.d": "The DSE category (A, B, N or Z), which signals the company's standing.",
      "how.f6.t": "Earnings", "how.f6.d": "Whether the company is making or losing money.",
      "how.v.title": "How we will check it: leave-one-case-out",
      "how.v.d": "There are only a few proven cases, so a normal train and test split would waste them. We hold one case out, train on the rest, and test whether the model flags the case it never saw. Then we repeat for every case, and report the result with its limits.",
      "how.v.held": "Held out", "how.v.train": "Training",
      "how.v.aria": "Diagram: six proven cases; one is held out for testing while the others are used for training, rotating through every case.",
      "how.rule": "The model decides the score; a language model only writes the explanation.",
      "how.rule.d": "The language model receives the score and the factors behind it, and turns them into plain English or Bangla. It cannot raise, lower or invent a score.",
      "how.r.eyebrow": "Responsible AI", "how.r.title": "What Fanush is, and what it is not",
      "how.r.lead": "A risk signal can hurt real people if it is read the wrong way, so the limits are part of the design.",
      "how.r1.t": "Not advice", "how.r1.d": "Fanush never says buy or sell, and is not investment advice.",
      "how.r2.t": "Not proof", "how.r2.d": "A high score means a pattern looks unusual. It does not prove that anyone broke the law.",
      "how.r3.t": "No accusations", "how.r3.d": "No company is named as a manipulator. The product shows a risk level and the facts behind it.",
      "how.r4.t": "Public view: levels only", "how.r4.d": "Everyone sees Low, Medium or High with plain reasons. No case files, no model internals.",
      "how.r5.t": "Alerts: compliance only", "how.r5.d": "Real-time alerts go only to brokerage compliance teams, who review before acting.",
      "how.lim.t": "Known limitations",
      "how.lim": ["Few labelled cases: the supervised layer learns from a small set, so it can be wrong.", "Data delays: public data can arrive late, so a signal may lag the market.", "False positives: honest trading, such as a real piece of good news, can also look unusual. Expect some false alarms."],
      "how.faq.eyebrow": "FAQ", "how.faq.title": "Questions we expect from judges",
      "how.q1": "How is this different from DSE surveillance?",
      "how.a1": "Exchange and regulator surveillance exists to investigate and enforce, and its work is internal. Fanush does not replace it. We turn public data into an early, readable signal for investors and for brokerage compliance, and we never accuse anyone.",
      "how.q2": "Where does the data come from?",
      "how.a2": "In the planned product: public DSE daily prices and volumes, plus company facts such as category, free float and earnings. Labelled examples would come from publicly documented regulator cases. This prototype uses fictional sample data only.",
      "how.q3": "How do you avoid defamation?",
      "how.a3": "We show risk levels and statistical facts, never words like “manipulator” or “fraud”. The public view does not accuse any named company, every screen carries a disclaimer, and brokerage alerts are meant for human review before anyone acts. A correction route for companies is planned.",
      "how.q4": "How accurate is it?",
      "how.a4": "We have not measured it yet, and we will not invent a number. With so few proven cases we plan leave-one-case-out testing, and to report both the cases caught and the false alarms honestly. Expect some false positives.",
      "how.q5": "How will you make money?",
      "how.a5": "Free basic risk scores for everyone. Premium for investors at about ৳99 a month. Brokerage houses pay from about ৳10,000 a month for the console and compliance reports. These are initial estimates, still being validated with users.",

      "dash.eyebrow": "Market dashboard · sample data",
      "dash.title": "Know before you buy whether a stock looks abnormal",
      "dash.lead": "Fanush analyses DSE price and trading patterns every day and gives a risk signal with reasons, in plain language.",
      "dash.greet.m": "Good morning", "dash.greet.a": "Good afternoon", "dash.greet.e": "Good evening",
      "dash.hello": "{g}. Here is where trading looks unusual today.",
      "search.sugg": "Stock suggestions",
      "search.hint": "Use the up and down arrow keys to move through suggestions, Enter to open one, Escape to close.",
      "heat.title": "Market heat strip", "heat.sub": "One tile per sample stock, tinted by today's risk. Select a tile to open it.",
      "heat.aria": "{id}, {lv}, risk score {n}",
      "st.mon": "Stocks monitored", "st.mon.s": "sample stocks, SMPL1–SMPL5",
      "st.high": "High-risk today", "st.high.s": "score 70 or above",
      "st.mid": "Medium-risk today", "st.mid.s": "score 40 to 69",
      "list.spark": "last 30 days",
      "wlc.title": "Your watchlist", "wlc.empty.h": "Nothing on your watchlist yet",
      "wlc.empty.p": "Open a stock and tap the star. The lanterns you follow will glow here.",
      "wlc.browse": "Find a stock", "wlc.remove": "Remove {id} from watchlist", "wlc.note": "Saved on this device only (prototype).",
      "stock.eyebrow": "Stock risk · sample data", "stock.cat": "Category", "stock.float": "Free float", "stock.eps": "EPS",
      "stock.pv": "Price & volume", "range.aria": "Chart range", "range.30": "30D", "range.60": "60D", "range.90": "90D",
      "chart.day": "Day {d} of {n}", "chart.price": "Price", "chart.vol": "Volume", "chart.abn": "Abnormal day",
      "chart.kbd": "{name}: interactive chart. Use the left and right arrow keys to read each day.",
      "chart.hint": "Hover over the chart, or focus it and use the ← → keys to read each day.",
      "rk.price": "Price", "rk.volume": "Volume", "rk.float": "Float", "rk.earn": "Earnings", "rk.ok": "Normal",
      "sim.title": "Similar past pattern", "sim.tag": "Fictional sample",
      "sim.hi": "In a fictional sample event, a similar mix of a volume spike and a sharp price rise was followed by a fall of about {drop}% from the peak.",
      "sim.lo": "No unusual pattern right now. You can still replay the fictional sample event to see how a warning looks.",
      "sim.cta": "Replay in Time Machine", "sim.note": "Fictional sample data. Not a real company or event.",
      "al.title": "Alerts", "al.lead": "Get a nudge when this stock's risk rises.",
      "search.ph": "Enter a stock code or name (e.g. SMPL1)", "search.aria": "Search stocks", "search.btn": "Search",
      "search.none": "No match for \"{q}\" (the sample only has SMPL1–SMPL5).",
      "list.title": "Today's risk list",
      "list.sub": "Category {cat} · risk score {n}/{max}",
      "levels": "Risk levels:",

      "back": "← All stocks",
      "stock.meta": "Category {cat} · free float {f}% · EPS: {eps}",
      "stock.chartLabel": "{name}: {n}-day price and volume",
      "stock.legend": "Black line = price · bars = trading volume (red = abnormal day)",
      "score.title": "Risk score", "why.title": "Why this score?",
      "wl.add": "Add to watchlist", "wl.on": "On watchlist ✓",
      "wl.msgOn": "Added. Saved on this device only (prototype).", "wl.msgOff": "Removed.",
      "em.btn": "Email alert",
      "em.msg": "Prototype: in the final product you will get an email when the risk rises.",
      "remember": "<strong>Remember:</strong> this is not proof of manipulation and not buy/sell advice. It is only a signal of unusual trading patterns.",

      "chart.start": "{n} days ago", "chart.end": "Today", "chart.signal": "Fanush signal", "chart.aria": "Price and volume chart",
      "gauge.aria": "Risk score", "g.low": "{n} low", "g.high": "{n} high",

      "tm.eyebrow": "Time Machine · sample event",
      "tm.title": "Time Machine",
      "tm.lead": "Press play and watch a fictional pump and crash unfold day by day. See the exact day Fanush would have raised its signal, and how long before the peak that was.",
      "tm.label": "Sample historical event (fictional)",
      "tm.play": "▶ Play", "tm.pause": "⏸ Pause", "tm.replay": "▶ Replay",
      "tm.play.aria": "Play the replay", "tm.pause.aria": "Pause the replay", "tm.replay.aria": "Replay from the start",
      "tm.restart": "↺ Restart", "tm.restart.aria": "Restart from the first day",
      "tm.speed.aria": "Playback speed", "tm.speed.chip": "Playback speed {n}×",
      "tm.scrub.aria": "Scrub through the event by day", "tm.scrub.val": "Day {d} of {n}",
      "tm.tick.day": "Day {d}", "tm.tick.sig": "Signal · Day {d}",
      "tm.hint": "Keyboard: Space plays or pauses, ← → step one day.",
      "tm.chartLabel": "Time Machine price and volume chart",
      "tm.panel": "Live readout", "tm.p.day": "Day", "tm.p.price": "Price", "tm.p.vol": "Volume vs 20-day average",
      "tm.p.vol.v": "{x}× the average", "tm.p.risk": "Risk score", "tm.unit": "Tk",
      "tm.toast": "Fanush would have warned here — Day {d}, price {p} Tk",
      "tm.ms.aria": "Event timeline",
      "tm.ms1": "Normal trading", "tm.ms1.d": "Quiet days, volume near its average", "tm.ms1.w": "Days {a}–{b}",
      "tm.ms2": "Fanush signal", "tm.ms2.d": "Risk score crosses 60", "tm.ms2.w": "Day {d}",
      "tm.ms3": "Crash", "tm.ms3.d": "Price falls from its peak", "tm.ms3.w": "From day {d}",
      "tm.res.title": "Replay complete: what the data shows",
      "tm.res.signal": "Price at signal", "tm.res.peak": "Peak price", "tm.res.low": "Lowest after peak",
      "tm.res.fall": "Fall from peak", "tm.res.warn": "Days of warning before the peak",
      "tm.res.day": "Day {d}", "tm.res.days": "{n} days",
      "tm.res.sum": "Fanush's signal would have arrived on day {s}, {n} days before the price peaked on day {p}. After the peak the price fell {f}%.",
      "tm.res.again": "↺ Watch again",
      "tm.sample": "Sample data. The final product will use regulator-verified historical events from Bangladesh.",

      "bk.eyebrow": "For brokerage houses · Sample data",
      "bk.title": "Brokerage console",
      "bk.lead": "Upload client portfolios to see in advance which clients are most exposed to high-risk stocks. Compliance teams get real-time alerts.",
      "bk.firm": "Sample Securities Ltd", "bk.firm.tag": "Fictional sample brokerage", "bk.officer": "Compliance officer",
      "bk.nav.aria": "Console sections",
      "bk.tab.overview": "Overview", "bk.tab.clients": "Clients", "bk.tab.alerts": "Alerts", "bk.tab.reports": "Reports",
      "bk.top.report": "Download report",
      "bk.up.title": "Upload portfolio CSV", "bk.up.sub": "Drag a .csv file here, or click to choose one",
      "bk.up.sample": "Load sample data", "bk.up.clear": "Clear data",
      "bk.up.fmt": "Columns: <code>client_id,name,stock,exposure_pct</code>. In this prototype the stock must be SMPL1 to SMPL5. Example row: <code>C-2001,Client X,SMPL1,25</code>",
      "bk.up.priv": "Processed only in your browser. Nothing is uploaded or sent anywhere.",
      "bk.src.none": "No data loaded", "bk.src.sample": "Showing: sample data", "bk.src.csv": "Showing: {f}",
      "bk.ok.sample": "Sample data loaded: {n} holdings from {c} fictional clients.",
      "bk.ok.csv": "Loaded {n} holdings from {c} clients in {f}.",
      "bk.warn.skip": "{n} row(s) were skipped. Fix them and upload again to include them:",
      "bk.err.type": "That does not look like a CSV file. Please choose a file ending in .csv.",
      "bk.err.size": "That file is larger than 1 MB. Please upload a smaller file.",
      "bk.err.read": "The file could not be read. Please try again.",
      "bk.err.empty": "The file is empty.",
      "bk.err.header": "Missing column(s): {cols}. The first row must be: client_id,name,stock,exposure_pct",
      "bk.err.norows": "The file has a header row but no data rows.",
      "bk.err.many": "The file has more than {max} rows. This prototype handles up to {max}.",
      "bk.err.none": "No valid rows were found, so nothing was loaded:",
      "bk.err.keep": "Your previous data is unchanged.",
      "bk.e.missing": "Row {n}: a value is missing.",
      "bk.e.stock": "Row {n}: “{s}” is not a sample stock (use SMPL1 to SMPL5).",
      "bk.e.exp": "Row {n}: exposure_pct must be a number, like 25.",
      "bk.e.range": "Row {n}: exposure_pct must be between 0 and 100.",
      "bk.e.long": "Row {n}: client_id is too long (max 24 characters).",
      "bk.e.more": "…and {n} more.",
      "bk.k1": "Clients uploaded", "bk.k2": "Clients exposed to high risk", "bk.k3": "Holdings in high-risk stocks", "bk.k4": "Open alerts",
      "bk.donut.t": "Clients by risk level",
      "bk.donut.aria": "Donut chart of clients by risk level: {h} high, {m} medium, {l} low.",
      "bk.donut.c": "clients",
      "bk.donut.note": "A client's level is the highest risk level among the stocks they hold.",
      "bk.recent": "Latest alerts", "bk.viewall": "View all alerts",
      "bk.cl.title": "Client exposure", "bk.search": "Search clients", "bk.search.ph": "Search by ID, name or stock",
      "bk.filter.aria": "Filter by risk level", "bk.f.all": "All",
      "bk.count": "Showing {a} of {b} holdings",
      "bk.nomatch": "No holdings match your search or filter.",
      "bk.empty": "No portfolio yet. Upload a CSV or press “Load sample data” on the Overview tab.",
      "th.id": "ID", "th.name": "Name", "th.stock": "Stock", "th.exp": "Exposure", "th.risk": "Risk",
      "bk.al.title": "Compliance alerts",
      "bk.al.empty": "No alerts yet. Load a portfolio to see them.",
      "bk.al.note": "Prototype: in the final product these arrive in real time, and only to brokerage compliance.",
      "bk.al.today": "Today", "bk.al.k1": "Stock alert", "bk.al.k2": "Client exposure",
      "bk.al.stock": "{id} is rated “{lv}” (score {sc}). It appears in {n} holding(s) in this portfolio.",
      "bk.al.hold": "{c} holds {x}% of their portfolio in {id}, currently rated “{lv}”.",
      "bk.rp.title": "Compliance report",
      "bk.rp.sub": "A printable summary of the data on this console. Your browser's print dialog opens: choose “Save as PDF” to download it.",
      "bk.rp.btn": "Download report",
      "bk.rp.empty": "Load data first, then the report can be built.",
      "bk.rp.h": "Fanush compliance report", "bk.rp.date": "Prepared {d}",
      "bk.rp.sum": "Summary", "bk.rp.break": "Clients by risk level", "bk.rp.top": "Holdings to review (high and medium risk)",
      "bk.rp.alerts": "Alerts", "bk.rp.none": "None.",
      "bk.rp.foot": "Prototype report built in your browser from fictional sample data. Not investment advice. A risk signal is not proof of wrongdoing.",
      "bk.rp.level": "Risk level", "bk.rp.n": "Clients",
      "data.clients": ["Client A", "Client B", "Client C", "Client D", "Client E", "Client F", "Client G", "Client H", "Client I", "Client J", "Client K", "Client L"],

      "data.SMPL1": { name: "Sample Textiles Ltd", cat: "Z (high-risk)", eps: "Negative", reasons: [
        "The price almost doubled in 12 days, yet the company has published no major positive news in the same period.",
        "Trading volume is about 7× the 20-day average.",
        "True free float (shares in ordinary investors' hands) is only 6%; a small amount of money can move the price.",
        "Earnings have been negative for three years, yet the price keeps rising."] },
      "data.SMPL2": { name: "Sample Insurance Company", cat: "B", eps: "Slightly positive", reasons: [
        "Over the last 8 days volume was about 2.5× normal.",
        "The price is rising but is still within its historical range."] },
      "data.SMPL3": { name: "Sample Pharmaceuticals", cat: "A", eps: "Positive", reasons: ["Trading and price movements are within the normal range."] },
      "data.SMPL4": { name: "Sample Ceramics", cat: "A", eps: "Positive", reasons: ["Trading and price movements are within the normal range."] },
      "data.SMPL5": { name: "Sample Food & Beverage", cat: "B", eps: "Positive", reasons: ["Recent volume has risen a little; worth keeping an eye on."] },
    },

    bn: {
      "meta.title": "ফানুস · Fanush — শেয়ারবাজারে অস্বাভাবিকতার আগাম সংকেত (প্রোটোটাইপ)",
      "meta.desc": "Fanush: DSE-তে অস্বাভাবিক লেনদেনের ঝুঁকির আগাম সংকেত। Aethermind ২০২৬ প্রোটোটাইপ, নমুনা ডেটা।",
      "skip": "মূল অংশে যান",
      "banner": "প্রোটোটাইপ · সব ডেটা নমুনা · কোনো প্রকৃত কোম্পানির তথ্য নয়",
      "brand.aria": "Fanush হোম",
      "nav.aria": "প্রধান মেনু",
      "nav.home": "হোম", "nav.app": "ড্যাশবোর্ড", "nav.tm": "টাইম মেশিন", "nav.broker": "ব্রোকারেজ", "nav.how": "কীভাবে কাজ করে",
      "nav.menu": "মেনু খুলুন", "nav.menuClose": "মেনু বন্ধ করুন",
      "lang.aria": "ভাষা",

      "footer.disc.h": "সতর্কতা",
      "footer.disc": "Fanush বিনিয়োগ পরামর্শ বা কেনা-বেচার সুপারিশ নয়। এটি কোনো কোম্পানি বা ব্যক্তির কারসাজি প্রমাণ করে না; শুধু লেনদেনের ধরনে অস্বাভাবিকতার <em>ঝুঁকির সংকেত</em> দেখায়। সিদ্ধান্তের আগে নিজে যাচাই করুন বা লাইসেন্সপ্রাপ্ত পরামর্শদাতার সাথে কথা বলুন।",
      "footer.pages": "পেজ", "footer.project": "প্রকল্প",
      "footer.github": "GitHub রিপোজিটরি", "footer.newtab": " (নতুন ট্যাবে খুলবে)",
      "footer.team": "Team Cosmic Quartet", "footer.event": "Aethermind ২০২৬ · ফিনটেক · SDG ১০.৫",
      "footer.sample": "প্রোটোটাইপ · শুধু কাল্পনিক নমুনা ডেটা (SMPL1–SMPL5)",
      "footer.copy": "© ২০২৬ Fanush · ফানুস",

      "lv.low": "কম ঝুঁকি", "lv.mid": "মাঝারি ঝুঁকি", "lv.high": "উচ্চ ঝুঁকি",

      "land.eyebrow": "ধসের আগে জানুন · ফিনটেক · SDG ১০.৫",
      "land.title": "ধসের পরে নয়, <em class=\"accent\">আগে</em> জানুন।",
      "land.lead": "Fanush প্রতিদিনের DSE-র দাম ও লেনদেনের তথ্য পড়ে, লেনদেন অস্বাভাবিক দেখালে সহজ ভাষায় ঝুঁকির সংকেত দেয়, যাতে ছোট বিনিয়োগকারীরা সবার শেষে না জানেন।",
      "land.cta1": "ড্যাশবোর্ড খুলুন", "land.cta2": "টাইম মেশিন দেখুন",
      "land.pill1": "প্রতিদিনের DSE ডেটা", "land.pill2": "ব্যাখ্যাযোগ্য ঝুঁকির স্কোর", "land.pill3": "English & বাংলা",
      "land.pv.aria": "নমুনা শেয়ার SMPL1-এর ঝুঁকি কার্ডের প্রিভিউ",
      "land.pv.label": "ঝুঁকি কার্ডের প্রিভিউ", "land.pv.score": "ঝুঁকির স্কোর",
      "land.pv.spark": "SMPL1-এর দাম, শেষ ৩০ দিন", "land.pv.note": "নমুনা ডেটা · প্রকৃত কোম্পানি নয়",
      "land.tk.aria": "নমুনা শেয়ার, আজকের পরিবর্তন ও ঝুঁকির মাত্রাসহ",

      "land.p.eyebrow": "সমস্যা",
      "land.p.title": "ক্ষতির পরেই আসে জরিমানা",
      "land.p.pre": "", "land.p.crore": " কোটি টাকা", "land.p.lakh": " লাখ",
      "land.p1": "বাজার কারসাজিকারীদের জরিমানা, প্রায় দেড় বছরে",
      "land.p2": "এ পর্যন্ত আদায়",
      "land.p3": "বিও (BO) অ্যাকাউন্ট, জুলাই ২০১৬ → অর্থবছর ২০২৫-২৬",
      "land.p.src1": "দ্য ডেইলি স্টার, মার্চ ২০২৬", "land.p.src2": "সিডিবিএল (CDBL) তথ্য, দ্য ডেইলি স্টারের সূত্রে, ২০২৬",
      "land.p.line": "নিয়ন্ত্রকের নজরদারি অভ্যন্তরীণ। খুচরা বিনিয়োগকারীরা কোনো আগাম সংকেত পান না।",

      "land.h.eyebrow": "কীভাবে কাজ করে",
      "land.h.title": "কাঁচা ডেটা থেকে পড়ার মতো কারণ",
      "land.h1.t": "ডেটা", "land.h1.d": "DSE-র প্রতিদিনের দাম, লেনদেন ও কোম্পানির তথ্য।",
      "land.h2.t": "মডেল", "land.h2.d": "অস্বাভাবিকতা শনাক্তকরণ এবং নিয়ন্ত্রকের প্রমাণিত কারসাজির ঘটনা থেকে শেখানো একটি মডেল।",
      "land.h3.t": "ব্যাখ্যা", "land.h3.d": "সহজ ভাষায় কারণ, ইংরেজি বা বাংলায়।",
      "land.h.note": "স্কোর ঠিক করে মডেল; ভাষা-মডেল শুধু তা ব্যাখ্যা করে।",

      "land.tm.eyebrow": "টাইম মেশিন",
      "land.tm.title": "পাম্প ও ধস আবার চালান, আগে সংকেত দেখুন",
      "land.tm.lead": "এই নমুনা ঘটনায় দাম দ্রুত বেড়ে পরে ধসে পড়ে। Fanush সর্বোচ্চ দামের কয়েক দিন আগেই সংকেত দিত।",
      "land.tm.cta": "টাইম মেশিন খুলুন",
      "land.tm.cap": "নমুনা ঘটনা · দিন {d}-এ সংকেত, দিন {p}-এ দামের শীর্ষ, {n} দিন পরে।",
      "land.tm.label": "নমুনা পাম্প ও ধসের অ্যানিমেটেড চার্ট, শীর্ষের আগে Fanush সংকেতসহ",

      "land.w.eyebrow": "কাদের জন্য",
      "land.w.title": "বিনিয়োগকারী ও তাদের সেবা দেওয়া ব্রোকারদের জন্য",
      "land.w1.l": "খুচরা বিনিয়োগকারী",
      "land.w1.items": ["যেকোনো শেয়ার খুঁজুন", "পরিষ্কার ঝুঁকির স্কোর দেখুন", "সহজ ভাষায় কারণ পড়ুন", "ওয়াচলিস্ট রাখুন", "ঝুঁকি বাড়লে অ্যালার্ট পান"],
      "land.w1.cta": "ড্যাশবোর্ড খুলুন",
      "land.w2.l": "ব্রোকারেজ হাউস",
      "land.w2.items": ["ক্লায়েন্টের পোর্টফোলিও আপলোড করুন", "উচ্চ-ঝুঁকির শেয়ারে ক্লায়েন্ট এক্সপোজার দেখুন", "কমপ্লায়েন্স অ্যালার্ট পান", "রিপোর্ট ডাউনলোড করুন"],
      "land.w2.cta": "ব্রোকারেজ কনসোল খুলুন",

      "land.pr.eyebrow": "মূল্য",
      "land.pr.title": "সহজ প্ল্যান, সৎ প্রাক্কলন",
      "land.pr.note": "প্রাথমিক প্রাক্কলন — ব্যবহারকারীদের সাথে যাচাই চলছে",
      "land.pr.free": "ফ্রি", "land.pr.free.p": "বিনামূল্যে",
      "land.pr.free.items": ["প্রাথমিক ঝুঁকির স্কোর", "English & বাংলা"],
      "land.pr.pro": "প্রিমিয়াম", "land.pr.pro.per": "/মাস",
      "land.pr.pro.items": ["ফ্রি প্ল্যানের সবকিছু", "ঝুঁকির অ্যালার্ট", "ওয়াচলিস্ট"],
      "land.pr.br": "ব্রোকারেজ", "land.pr.br.from": "শুরু ", "land.pr.br.per": "/মাস",
      "land.pr.br.items": ["ব্রোকারেজ কনসোল", "কমপ্লায়েন্স রিপোর্ট", "ক্লায়েন্ট এক্সপোজার ভিউ"],

      "land.sdg": "SDG ১০.৫ · আর্থিক বাজারের শক্তিশালী নজরদারি এবং ছোট-বড় সব বিনিয়োগকারীর জন্য সমান তথ্য।",

      "land.team.eyebrow": "টিম Cosmic Quartet",
      "land.team.title": "চারজন মানুষ, একটি আগাম সংকেত",
      "land.team.r1": "পণ্য ও ফুল-স্ট্যাক", "land.team.r2": "এআই / এমএল", "land.team.r3": "ডেটা", "land.team.r4": "গবেষণা ও কনটেন্ট",

      "land.cta.title": "সবার শেষে নয়, <em class=\"accent\">আগে</em> জানুন",
      "land.cta.lead": "নমুনা ডেটা দিয়ে প্রোটোটাইপটি চালিয়ে দেখুন। সাইন-আপ নেই, প্রকৃত কোম্পানি নেই, কোনো পরামর্শ নেই।",

      "how.eyebrow": "পদ্ধতি · সহজ ভাষায়", "how.title": "Fanush কীভাবে কাজ করে",
      "how.lead": "ঝুঁকির সংকেত কীভাবে তৈরি হয়, মডেল কী কী দেখে, এবং এর অর্থ কী আর কী নয়।",
      "how.pipe.tag": "পরিকল্পিত আর্কিটেকচার (রাউন্ড ২)",
      "how.pipe.title": "DSE-র ডেটা থেকে আপনার ড্যাশবোর্ড",
      "how.pipe.aria": "ছয় ধাপের পাইপলাইন: DSE-র দৈনিক ডেটা, Spring Boot শিডিউলার, PostgreSQL, Python ML সার্ভিস, REST API, React ড্যাশবোর্ড।",
      "how.pipe.note": "এই প্রোটোটাইপ শুধু নমুনা ডেটাসহ একটি স্ট্যাটিক ফ্রন্ট-এন্ড। এই সার্ভিসগুলোর কোনোটিই এখনো চলছে না।",
      "how.n1.t": "DSE-র দৈনিক ডেটা", "how.n1.d": "দাম, লেনদেন ও কোম্পানির তথ্য",
      "how.n2.t": "Spring Boot শিডিউলার", "how.n2.d": "প্রতি লেনদেনের দিন ডেটা সংগ্রহ করে",
      "how.n3.t": "PostgreSQL", "how.n3.d": "ইতিহাস ও ঝুঁকির স্কোর জমা রাখে",
      "how.n4.t": "Python ML সার্ভিস", "how.n4.d": "অ্যানোমালি মডেল ও সুপারভাইজড মডেল",
      "how.n5.t": "REST API", "how.n5.d": "স্কোর ও কারণ পরিবেশন করে",
      "how.n6.t": "React ড্যাশবোর্ড", "how.n6.d": "বিনিয়োগকারী ও ব্রোকারেজের পাতা",
      "how.m.eyebrow": "মডেল", "how.m.title": "দুই স্তর, একটি স্কোর",
      "how.m.lead": "এক স্তর দেখে কোনটা অদ্ভুত লাগছে। অন্য স্তর চেনে প্রমাণিত ঘটনায় অদ্ভুত আচরণ কেমন ছিল।",
      "how.m.l1.t": "Isolation Forest", "how.m.l1.k": "স্তর ১ · অস্বাভাবিকতা শনাক্ত",
      "how.m.l1.d": "একটি শেয়ারের স্বাভাবিক লেনদেন কেমন, তা শেখে এবং যে দিনগুলো তার চেয়ে অনেক আলাদা, সেগুলো চিহ্নিত করে। এর জন্য লেবেল দেওয়া ঘটনা লাগে না।",
      "how.m.l2.t": "সুপারভাইজড মডেল", "how.m.l2.k": "স্তর ২ · প্রমাণিত ঘটনায় প্রশিক্ষিত",
      "how.m.l2.d": "নিয়ন্ত্রক সংস্থা ইতিমধ্যে যেসব ঘটনা প্রমাণ করেছে, তা দিয়ে প্রশিক্ষিত। কোন অস্বাভাবিক ধরন আগে কারসাজির মতো দেখা গেছে, তা শেখে।",
      "how.m.out": "ঝুঁকির স্কোর ০–১০০ → কম, মাঝারি বা উচ্চ",
      "how.f.title": "মডেল যা যা দেখে",
      "how.f1.t": "৫ দিনের দামের পরিবর্তন", "how.f1.d": "গত পাঁচ লেনদেনের দিনে দাম কতটা নড়েছে।",
      "how.f2.t": "লেনদেন ÷ ২০ দিনের গড়", "how.f2.d": "আজকের লেনদেন শেয়ারটির নিজের সাম্প্রতিক স্বাভাবিক লেনদেনের তুলনায় কেমন।",
      "how.f3.t": "ওঠানামা (ভোলাটিলিটি)", "how.f3.d": "দাম দিনে দিনে কতটা এলোমেলো ওঠানামা করে।",
      "how.f4.t": "ফ্রি ফ্লোট %", "how.f4.d": "সাধারণ বিনিয়োগকারী যে অংশের শেয়ার কিনতে-বেচতে পারেন। ফ্লোট কম হলে অল্প টাকায় দাম নড়ানো যায়।",
      "how.f5.t": "ক্যাটাগরি", "how.f5.d": "DSE-র ক্যাটাগরি (A, B, N বা Z), যা কোম্পানির অবস্থান বোঝায়।",
      "how.f6.t": "আয় (আর্নিংস)", "how.f6.d": "কোম্পানি লাভ করছে, না লোকসান।",
      "how.v.title": "যাচাই কীভাবে করব: লিভ-ওয়ান-কেস-আউট",
      "how.v.d": "প্রমাণিত ঘটনা মাত্র কয়েকটি, তাই সাধারণ ট্রেন-টেস্ট ভাগ করলে সেগুলো নষ্ট হবে। আমরা একটি ঘটনা আলাদা রাখি, বাকিগুলো দিয়ে প্রশিক্ষণ দিই, তারপর দেখি মডেল না-দেখা ঘটনাটি ধরতে পারে কি না। এভাবে প্রতিটি ঘটনার জন্য পুনরাবৃত্তি করে ফল সীমাবদ্ধতাসহ জানাব।",
      "how.v.held": "আলাদা রাখা", "how.v.train": "প্রশিক্ষণ",
      "how.v.aria": "চিত্র: ছয়টি প্রমাণিত ঘটনার একটি পরীক্ষার জন্য আলাদা রাখা হয়, বাকিগুলো প্রশিক্ষণে ব্যবহার হয়; এভাবে প্রতিটি ঘটনার পালা আসে।",
      "how.rule": "স্কোর ঠিক করে মডেল; ভাষা-মডেল শুধু ব্যাখ্যা লেখে।",
      "how.rule.d": "ভাষা-মডেল স্কোর ও তার পেছনের কারণগুলো পায় এবং সহজ বাংলা বা ইংরেজিতে সাজিয়ে লেখে। সে স্কোর বাড়াতে, কমাতে বা বানাতে পারে না।",
      "how.r.eyebrow": "দায়িত্বশীল এআই", "how.r.title": "Fanush কী, আর কী নয়",
      "how.r.lead": "ঝুঁকির সংকেত ভুলভাবে পড়লে প্রকৃত মানুষের ক্ষতি হতে পারে, তাই সীমাগুলো নকশারই অংশ।",
      "how.r1.t": "পরামর্শ নয়", "how.r1.d": "Fanush কখনো কিনতে বা বেচতে বলে না, এটি বিনিয়োগ পরামর্শ নয়।",
      "how.r2.t": "প্রমাণ নয়", "how.r2.d": "উচ্চ স্কোরের মানে একটি ধরন অস্বাভাবিক দেখাচ্ছে। এটি প্রমাণ করে না যে কেউ আইন ভেঙেছে।",
      "how.r3.t": "কোনো অভিযোগ নয়", "how.r3.d": "কোনো কোম্পানিকে কারসাজিকারী বলা হয় না। শুধু ঝুঁকির স্তর ও তার পেছনের তথ্য দেখানো হয়।",
      "how.r4.t": "সাধারণের জন্য: শুধু স্তর", "how.r4.d": "সবাই সহজ কারণসহ কম, মাঝারি বা উচ্চ দেখেন। কোনো মামলার নথি বা মডেলের ভেতরের তথ্য নয়।",
      "how.r5.t": "সতর্কতা: শুধু কমপ্লায়েন্স", "how.r5.d": "রিয়েল-টাইম সতর্কতা যায় শুধু ব্রোকারেজের কমপ্লায়েন্স দলের কাছে, যাঁরা ব্যবস্থা নেওয়ার আগে যাচাই করেন।",
      "how.lim.t": "জানা সীমাবদ্ধতা",
      "how.lim": ["লেবেল দেওয়া ঘটনা কম: সুপারভাইজড স্তর অল্প ঘটনা থেকে শেখে, তাই ভুল হতে পারে।", "ডেটার দেরি: প্রকাশিত ডেটা দেরিতে আসতে পারে, তাই সংকেত বাজারের পেছনে পড়তে পারে।", "ভুল সতর্কতা: সৎ লেনদেনও, যেমন সত্যিকারের ভালো খবর, অস্বাভাবিক দেখাতে পারে। কিছু ভুল সতর্কতা আশা করুন।"],
      "how.faq.eyebrow": "প্রশ্নোত্তর", "how.faq.title": "বিচারকদের সম্ভাব্য প্রশ্ন",
      "how.q1": "DSE-র নজরদারি থেকে এটি কীভাবে আলাদা?",
      "how.a1": "এক্সচেঞ্জ ও নিয়ন্ত্রক সংস্থার নজরদারি তদন্ত ও আইন প্রয়োগের জন্য, এবং তার কাজ ভেতরের। Fanush তার বিকল্প নয়। আমরা প্রকাশিত ডেটাকে বিনিয়োগকারী ও ব্রোকারেজ কমপ্লায়েন্সের জন্য একটি আগাম, সহজে পড়ার সংকেতে বদলাই, এবং কাউকে অভিযুক্ত করি না।",
      "how.q2": "ডেটা কোথা থেকে আসে?",
      "how.a2": "পরিকল্পিত পণ্যে: DSE-র প্রকাশিত দৈনিক দাম ও লেনদেন, সাথে ক্যাটাগরি, ফ্রি ফ্লোট ও আয়ের মতো কোম্পানির তথ্য। লেবেল দেওয়া উদাহরণ আসবে নিয়ন্ত্রক সংস্থার প্রকাশ্যে নথিভুক্ত ঘটনা থেকে। এই প্রোটোটাইপ শুধু কাল্পনিক নমুনা ডেটা ব্যবহার করে।",
      "how.q3": "মানহানি কীভাবে এড়ান?",
      "how.a3": "আমরা ঝুঁকির স্তর ও পরিসংখ্যানগত তথ্য দেখাই, “কারসাজিকারী” বা “প্রতারণা”-র মতো শব্দ কখনো নয়। সাধারণের পাতায় কোনো নামধরা কোম্পানিকে অভিযুক্ত করা হয় না, প্রতিটি পাতায় দাবিত্যাগ থাকে, এবং ব্রোকারেজের সতর্কতা কেউ ব্যবস্থা নেওয়ার আগে মানুষের যাচাইয়ের জন্য। কোম্পানির জন্য সংশোধনের পথ রাখার পরিকল্পনা আছে।",
      "how.q4": "এটি কতটা নির্ভুল?",
      "how.a4": "আমরা এখনো তা মাপিনি, এবং বানিয়ে কোনো সংখ্যা বলব না। প্রমাণিত ঘটনা এত কম বলে আমরা লিভ-ওয়ান-কেস-আউট পরীক্ষা করব এবং ধরা পড়া ঘটনা ও ভুল সতর্কতা দুটোই সততার সাথে জানাব। কিছু ভুল সতর্কতা আশা করুন।",
      "how.q5": "আয় হবে কীভাবে?",
      "how.a5": "সবার জন্য বিনামূল্যে মৌলিক ঝুঁকির স্কোর। বিনিয়োগকারীদের জন্য প্রিমিয়াম মাসে প্রায় ৳৯৯। ব্রোকারেজ হাউস কনসোল ও কমপ্লায়েন্স রিপোর্টের জন্য মাসে প্রায় ৳১০,০০০ থেকে দেবে। এগুলো প্রাথমিক অনুমান, ব্যবহারকারীদের সাথে যাচাই চলছে।",

      "dash.eyebrow": "বাজার ড্যাশবোর্ড · নমুনা ডেটা",
      "dash.title": "কেনার আগে জানুন, শেয়ারটিতে অস্বাভাবিকতা আছে কি না",
      "dash.lead": "Fanush প্রতিদিন DSE-র দাম ও লেনদেনের ধরন বিশ্লেষণ করে অস্বাভাবিক ঝুঁকির সংকেত দেয়, সহজ বাংলায় কারণসহ।",
      "dash.greet.m": "শুভ সকাল", "dash.greet.a": "শুভ বিকেল", "dash.greet.e": "শুভ সন্ধ্যা",
      "dash.hello": "{g}। আজ কোথায় লেনদেন অস্বাভাবিক দেখাচ্ছে, দেখে নিন।",
      "search.sugg": "শেয়ারের পরামর্শ",
      "search.hint": "পরামর্শের তালিকায় যেতে ওপর-নিচ তীর কী, খুলতে Enter, বন্ধ করতে Escape চাপুন।",
      "heat.title": "বাজারের তাপ-রেখা", "heat.sub": "প্রতিটি নমুনা শেয়ারের জন্য একটি টাইল, আজকের ঝুঁকি অনুযায়ী রঙিন। খুলতে টাইল বেছে নিন।",
      "heat.aria": "{id}, {lv}, ঝুঁকির স্কোর {n}",
      "st.mon": "পর্যবেক্ষণে থাকা শেয়ার", "st.mon.s": "নমুনা শেয়ার, SMPL1–SMPL5",
      "st.high": "আজ উচ্চ ঝুঁকি", "st.high.s": "স্কোর ৭০ বা তার বেশি",
      "st.mid": "আজ মাঝারি ঝুঁকি", "st.mid.s": "স্কোর ৪০ থেকে ৬৯",
      "list.spark": "গত ৩০ দিন",
      "wlc.title": "আপনার ওয়াচলিস্ট", "wlc.empty.h": "ওয়াচলিস্টে এখনো কিছু নেই",
      "wlc.empty.p": "একটি শেয়ার খুলে তারা চিহ্নে চাপুন। যেগুলো অনুসরণ করবেন, সেই ফানুসগুলো এখানে জ্বলবে।",
      "wlc.browse": "শেয়ার খুঁজুন", "wlc.remove": "ওয়াচলিস্ট থেকে {id} সরান", "wlc.note": "শুধু এই ডিভাইসে সংরক্ষিত (প্রোটোটাইপ)।",
      "stock.eyebrow": "শেয়ারের ঝুঁকি · নমুনা ডেটা", "stock.cat": "ক্যাটাগরি", "stock.float": "ফ্রি ফ্লোট", "stock.eps": "আয় (EPS)",
      "stock.pv": "দাম ও লেনদেন", "range.aria": "চার্টের সময়সীমা", "range.30": "৩০ দিন", "range.60": "৬০ দিন", "range.90": "৯০ দিন",
      "chart.day": "দিন {d} / {n}", "chart.price": "দাম", "chart.vol": "লেনদেন", "chart.abn": "অস্বাভাবিক দিন",
      "chart.kbd": "{name}: ইন্টারেক্টিভ চার্ট। প্রতিটি দিনের তথ্য পড়তে বাম ও ডান তীর কী চাপুন।",
      "chart.hint": "চার্টের ওপর মাউস নিন, অথবা ফোকাস করে ← → চেপে প্রতিটি দিন দেখুন।",
      "rk.price": "দাম", "rk.volume": "লেনদেন", "rk.float": "ফ্লোট", "rk.earn": "আয়", "rk.ok": "স্বাভাবিক",
      "sim.title": "অতীতের অনুরূপ ধরন", "sim.tag": "কাল্পনিক নমুনা",
      "sim.hi": "একটি কাল্পনিক নমুনা ঘটনায় লেনদেনের হঠাৎ উল্লম্ফন ও দামের দ্রুত বৃদ্ধির এমন মিশ্রণের পর দাম সর্বোচ্চ থেকে প্রায় {drop}% কমেছিল।",
      "sim.lo": "এই মুহূর্তে অস্বাভাবিক কোনো ধরন নেই। তবু কাল্পনিক নমুনা ঘটনাটি আবার চালিয়ে দেখতে পারেন, সতর্কতা কেমন দেখায়।",
      "sim.cta": "টাইম মেশিনে আবার চালান", "sim.note": "কাল্পনিক নমুনা ডেটা। কোনো বাস্তব কোম্পানি বা ঘটনা নয়।",
      "al.title": "সতর্কতা", "al.lead": "এই শেয়ারের ঝুঁকি বাড়লে জানতে পারবেন।",
      "search.ph": "শেয়ারের কোড বা নাম লিখুন (যেমন SMPL1)", "search.aria": "শেয়ার খুঁজুন", "search.btn": "খুঁজুন",
      "search.none": "\"{q}\" পাওয়া যায়নি (নমুনায় শুধু SMPL1–SMPL5 আছে)।",
      "list.title": "আজকের ঝুঁকির তালিকা",
      "list.sub": "ক্যাটাগরি {cat} · ঝুঁকির স্কোর {n}/{max}",
      "levels": "ঝুঁকির মাত্রা:",

      "back": "← সব শেয়ার",
      "stock.meta": "ক্যাটাগরি {cat} · ফ্লোট {f}% · আয় (EPS): {eps}",
      "stock.chartLabel": "{name} এর {n} দিনের দাম ও লেনদেন",
      "stock.legend": "কালো রেখা = দাম · নিচের স্তম্ভ = লেনদেনের পরিমাণ (লাল = অস্বাভাবিক দিন)",
      "score.title": "ঝুঁকির স্কোর", "why.title": "কেন এই স্কোর?",
      "wl.add": "ওয়াচলিস্টে যোগ করুন", "wl.on": "ওয়াচলিস্টে আছে ✓",
      "wl.msgOn": "যোগ হয়েছে। শুধু এই ডিভাইসে সংরক্ষিত (প্রোটোটাইপ)।", "wl.msgOff": "সরানো হয়েছে।",
      "em.btn": "ইমেইল অ্যালার্ট",
      "em.msg": "প্রোটোটাইপ: চূড়ান্ত পণ্যে ঝুঁকি বাড়লে ইমেইলে সতর্কতা আসবে।",
      "remember": "<strong>মনে রাখুন:</strong> এটি কারসাজির প্রমাণ নয় এবং কেনা-বেচার পরামর্শও নয়। শুধু লেনদেনের ধরনে অস্বাভাবিকতার সংকেত।",

      "chart.start": "{n} দিন আগে", "chart.end": "আজ", "chart.signal": "Fanush সংকেত", "chart.aria": "দাম ও লেনদেনের চার্ট",
      "gauge.aria": "ঝুঁকির স্কোর", "g.low": "{n} কম", "g.high": "{n} উচ্চ",

      "tm.eyebrow": "টাইম মেশিন · নমুনা ঘটনা",
      "tm.title": "টাইম মেশিন",
      "tm.lead": "চালান চেপে একটি কাল্পনিক পাম্প ও ধসের ঘটনা দিনে দিনে দেখুন। কোন দিনে Fanush সংকেত দিত, আর তা দামের শীর্ষের কত দিন আগে, নিজের চোখে দেখুন।",
      "tm.label": "নমুনা ঐতিহাসিক ঘটনা (কাল্পনিক)",
      "tm.play": "▶ চালান", "tm.pause": "⏸ থামান", "tm.replay": "▶ আবার চালান",
      "tm.play.aria": "রিপ্লে চালান", "tm.pause.aria": "রিপ্লে থামান", "tm.replay.aria": "রিপ্লে শুরু থেকে আবার চালান",
      "tm.restart": "↺ শুরু থেকে", "tm.restart.aria": "প্রথম দিন থেকে আবার শুরু করুন",
      "tm.speed.aria": "চালানোর গতি", "tm.speed.chip": "গতি {n}×",
      "tm.scrub.aria": "দিন ধরে ঘটনাটি এগিয়ে-পিছিয়ে দেখুন", "tm.scrub.val": "দিন {d} / {n}",
      "tm.tick.day": "দিন {d}", "tm.tick.sig": "সংকেত · দিন {d}",
      "tm.hint": "কীবোর্ড: Space চাপলে চালান বা থামান, ← → চাপলে এক দিন করে এগোন বা পিছোন।",
      "tm.chartLabel": "টাইম মেশিনের দাম ও লেনদেনের চার্ট",
      "tm.panel": "সরাসরি তথ্য", "tm.p.day": "দিন", "tm.p.price": "দাম", "tm.p.vol": "২০ দিনের গড়ের তুলনায় লেনদেন",
      "tm.p.vol.v": "গড়ের {x} গুণ", "tm.p.risk": "ঝুঁকির স্কোর", "tm.unit": "টাকা",
      "tm.toast": "Fanush এখানে সতর্ক করত — দিন {d}, দাম {p} টাকা",
      "tm.ms.aria": "ঘটনার সময়রেখা",
      "tm.ms1": "স্বাভাবিক লেনদেন", "tm.ms1.d": "শান্ত দিন, লেনদেন গড়ের কাছাকাছি", "tm.ms1.w": "দিন {a}–{b}",
      "tm.ms2": "Fanush-এর সংকেত", "tm.ms2.d": "ঝুঁকির স্কোর ৬০ পেরোয়", "tm.ms2.w": "দিন {d}",
      "tm.ms3": "ধস", "tm.ms3.d": "দাম শীর্ষ থেকে নামতে শুরু করে", "tm.ms3.w": "দিন {d} থেকে",
      "tm.res.title": "রিপ্লে শেষ: ডেটা কী বলছে",
      "tm.res.signal": "সংকেতের দিনে দাম", "tm.res.peak": "সর্বোচ্চ দাম", "tm.res.low": "শীর্ষের পরে সর্বনিম্ন",
      "tm.res.fall": "শীর্ষ থেকে পতন", "tm.res.warn": "শীর্ষের আগে সতর্কতার দিন",
      "tm.res.day": "দিন {d}", "tm.res.days": "{n} দিন",
      "tm.res.sum": "Fanush-এর সংকেত আসত দিন {s}-এ, দামের শীর্ষ (দিন {p}) আসার {n} দিন আগে। শীর্ষের পরে দাম {f}% পড়ে।",
      "tm.res.again": "↺ আবার দেখুন",
      "tm.sample": "নমুনা ডেটা। চূড়ান্ত পণ্যে এখানে বাংলাদেশে নিয়ন্ত্রক সংস্থার প্রমাণিত ঐতিহাসিক ঘটনা ব্যবহার হবে।",

      "bk.eyebrow": "ব্রোকারেজ হাউসের জন্য · নমুনা ডেটা",
      "bk.title": "ব্রোকারেজ কনসোল",
      "bk.lead": "ক্লায়েন্টদের পোর্টফোলিও আপলোড করলে কোন ক্লায়েন্ট উচ্চ-ঝুঁকির শেয়ারে বেশি ঝুঁকিতে আছে, তা আগেই দেখা যায়। কমপ্লায়েন্স দল রিয়েল-টাইম সতর্কতা পায়।",
      "bk.firm": "স্যাম্পল সিকিউরিটিজ লিমিটেড", "bk.firm.tag": "কাল্পনিক নমুনা ব্রোকারেজ", "bk.officer": "কমপ্লায়েন্স অফিসার",
      "bk.nav.aria": "কনসোলের অংশ",
      "bk.tab.overview": "ওভারভিউ", "bk.tab.clients": "ক্লায়েন্ট", "bk.tab.alerts": "সতর্কতা", "bk.tab.reports": "রিপোর্ট",
      "bk.top.report": "রিপোর্ট ডাউনলোড",
      "bk.up.title": "পোর্টফোলিও CSV আপলোড", "bk.up.sub": "একটি .csv ফাইল এখানে টেনে আনুন, বা ক্লিক করে বেছে নিন",
      "bk.up.sample": "নমুনা ডেটা লোড করুন", "bk.up.clear": "ডেটা মুছুন",
      "bk.up.fmt": "কলাম: <code>client_id,name,stock,exposure_pct</code>। এই প্রোটোটাইপে শেয়ার অবশ্যই SMPL1 থেকে SMPL5-এর মধ্যে হতে হবে। উদাহরণ: <code>C-2001,Client X,SMPL1,25</code>",
      "bk.up.priv": "শুধু আপনার ব্রাউজারেই প্রক্রিয়া হয়। কিছুই আপলোড বা কোথাও পাঠানো হয় না।",
      "bk.src.none": "কোনো ডেটা লোড হয়নি", "bk.src.sample": "দেখানো হচ্ছে: নমুনা ডেটা", "bk.src.csv": "দেখানো হচ্ছে: {f}",
      "bk.ok.sample": "নমুনা ডেটা লোড হয়েছে: {c} জন কাল্পনিক ক্লায়েন্টের {n}টি হোল্ডিং।",
      "bk.ok.csv": "{f} থেকে {c} জন ক্লায়েন্টের {n}টি হোল্ডিং লোড হয়েছে।",
      "bk.warn.skip": "{n}টি সারি বাদ গেছে। ঠিক করে আবার আপলোড করলে সেগুলোও যুক্ত হবে:",
      "bk.err.type": "এটি CSV ফাইল বলে মনে হচ্ছে না। .csv দিয়ে শেষ হওয়া ফাইল বেছে নিন।",
      "bk.err.size": "ফাইলটি ১ MB-এর চেয়ে বড়। ছোট ফাইল আপলোড করুন।",
      "bk.err.read": "ফাইলটি পড়া যায়নি। আবার চেষ্টা করুন।",
      "bk.err.empty": "ফাইলটি ফাঁকা।",
      "bk.err.header": "কলাম নেই: {cols}। প্রথম সারি অবশ্যই এমন হতে হবে: client_id,name,stock,exposure_pct",
      "bk.err.norows": "ফাইলে শুধু হেডার সারি আছে, কোনো ডেটা সারি নেই।",
      "bk.err.many": "ফাইলে {max}টির বেশি সারি আছে। এই প্রোটোটাইপ সর্বোচ্চ {max}টি সারি নিতে পারে।",
      "bk.err.none": "কোনো সঠিক সারি পাওয়া যায়নি, তাই কিছু লোড হয়নি:",
      "bk.err.keep": "আপনার আগের ডেটা অপরিবর্তিত আছে।",
      "bk.e.missing": "সারি {n}: একটি মান নেই।",
      "bk.e.stock": "সারি {n}: “{s}” কোনো নমুনা শেয়ার নয় (SMPL1 থেকে SMPL5 ব্যবহার করুন)।",
      "bk.e.exp": "সারি {n}: exposure_pct একটি সংখ্যা হতে হবে, যেমন ২৫।",
      "bk.e.range": "সারি {n}: exposure_pct ০ থেকে ১০০-এর মধ্যে হতে হবে।",
      "bk.e.long": "সারি {n}: client_id খুব লম্বা (সর্বোচ্চ ২৪ অক্ষর)।",
      "bk.e.more": "…আরও {n}টি।",
      "bk.k1": "আপলোড হওয়া ক্লায়েন্ট", "bk.k2": "উচ্চ ঝুঁকিতে থাকা ক্লায়েন্ট", "bk.k3": "উচ্চ-ঝুঁকির শেয়ারে হোল্ডিং", "bk.k4": "খোলা সতর্কতা",
      "bk.donut.t": "ঝুঁকির স্তর অনুযায়ী ক্লায়েন্ট",
      "bk.donut.aria": "ঝুঁকির স্তর অনুযায়ী ক্লায়েন্টের ডোনাট চার্ট: উচ্চ {h}, মাঝারি {m}, কম {l}।",
      "bk.donut.c": "ক্লায়েন্ট",
      "bk.donut.note": "ক্লায়েন্টের স্তর হলো তাঁর হাতে থাকা শেয়ারগুলোর মধ্যে সর্বোচ্চ ঝুঁকির স্তর।",
      "bk.recent": "সাম্প্রতিক সতর্কতা", "bk.viewall": "সব সতর্কতা দেখুন",
      "bk.cl.title": "ক্লায়েন্ট এক্সপোজার", "bk.search": "ক্লায়েন্ট খুঁজুন", "bk.search.ph": "আইডি, নাম বা শেয়ার দিয়ে খুঁজুন",
      "bk.filter.aria": "ঝুঁকির স্তর অনুযায়ী ছাঁকুন", "bk.f.all": "সব",
      "bk.count": "{b}টির মধ্যে {a}টি হোল্ডিং দেখানো হচ্ছে",
      "bk.nomatch": "আপনার খোঁজ বা ফিল্টারের সাথে কোনো হোল্ডিং মেলেনি।",
      "bk.empty": "এখনো কোনো পোর্টফোলিও নেই। ওভারভিউ ট্যাবে CSV আপলোড করুন বা “নমুনা ডেটা লোড করুন” চাপুন।",
      "th.id": "আইডি", "th.name": "নাম", "th.stock": "শেয়ার", "th.exp": "এক্সপোজার", "th.risk": "ঝুঁকি",
      "bk.al.title": "কমপ্লায়েন্স সতর্কতা",
      "bk.al.empty": "এখনো কোনো সতর্কতা নেই। দেখতে একটি পোর্টফোলিও লোড করুন।",
      "bk.al.note": "প্রোটোটাইপ: চূড়ান্ত পণ্যে এগুলো রিয়েল-টাইমে আসবে, এবং শুধু ব্রোকারেজের কমপ্লায়েন্স দলের কাছে।",
      "bk.al.today": "আজ", "bk.al.k1": "শেয়ার সতর্কতা", "bk.al.k2": "ক্লায়েন্ট এক্সপোজার",
      "bk.al.stock": "{id}-এর রেটিং “{lv}” (স্কোর {sc})। এই পোর্টফোলিওর {n}টি হোল্ডিংয়ে এটি আছে।",
      "bk.al.hold": "{c} তাঁর পোর্টফোলিওর {x}% {id}-এ রেখেছেন, যার বর্তমান রেটিং “{lv}”।",
      "bk.rp.title": "কমপ্লায়েন্স রিপোর্ট",
      "bk.rp.sub": "এই কনসোলের ডেটার একটি ছাপার উপযোগী সারাংশ। ব্রাউজারের প্রিন্ট ডায়ালগ খুলবে: ডাউনলোড করতে “Save as PDF” বেছে নিন।",
      "bk.rp.btn": "রিপোর্ট ডাউনলোড",
      "bk.rp.empty": "আগে ডেটা লোড করুন, তারপর রিপোর্ট তৈরি হবে।",
      "bk.rp.h": "Fanush কমপ্লায়েন্স রিপোর্ট", "bk.rp.date": "তৈরি: {d}",
      "bk.rp.sum": "সারাংশ", "bk.rp.break": "ঝুঁকির স্তর অনুযায়ী ক্লায়েন্ট", "bk.rp.top": "যাচাইয়ের মতো হোল্ডিং (উচ্চ ও মাঝারি ঝুঁকি)",
      "bk.rp.alerts": "সতর্কতা", "bk.rp.none": "কিছু নেই।",
      "bk.rp.foot": "কাল্পনিক নমুনা ডেটা থেকে আপনার ব্রাউজারে তৈরি প্রোটোটাইপ রিপোর্ট। এটি বিনিয়োগ পরামর্শ নয়। ঝুঁকির সংকেত কোনো অন্যায়ের প্রমাণ নয়।",
      "bk.rp.level": "ঝুঁকির স্তর", "bk.rp.n": "ক্লায়েন্ট",
      "data.clients": ["ক্লায়েন্ট ক", "ক্লায়েন্ট খ", "ক্লায়েন্ট গ", "ক্লায়েন্ট ঘ", "ক্লায়েন্ট ঙ", "ক্লায়েন্ট চ", "ক্লায়েন্ট ছ", "ক্লায়েন্ট জ", "ক্লায়েন্ট ঝ", "ক্লায়েন্ট ঞ", "ক্লায়েন্ট ট", "ক্লায়েন্ট ঠ"],

      "data.SMPL1": { name: "নমুনা টেক্সটাইল লিমিটেড", cat: "Z (ঝুঁকিপূর্ণ)", eps: "ঋণাত্মক", reasons: [
        "দাম ১২ দিনে প্রায় দ্বিগুণ হয়েছে, অথচ একই সময়ে কোম্পানির তথ্যে কোনো বড় ইতিবাচক খবর নেই।",
        "লেনদেনের পরিমাণ গত ২০ দিনের গড়ের প্রায় ৭ গুণ।",
        "কোম্পানির প্রকৃত ফ্লোট (সাধারণ বিনিয়োগকারীর হাতে শেয়ার) মাত্র ৬%; অল্প টাকায় দাম নড়ানো সহজ।",
        "গত তিন বছরের আয় ঋণাত্মক, তবু দাম বাড়ছে।"] },
      "data.SMPL2": { name: "নমুনা ইন্স্যুরেন্স কোম্পানি", cat: "B", eps: "স্বল্প ধনাত্মক", reasons: [
        "গত ৮ দিনে লেনদেন স্বাভাবিকের প্রায় আড়াই গুণ।",
        "দাম বাড়ছে, তবে এখনো ঐতিহাসিক সীমার মধ্যে।"] },
      "data.SMPL3": { name: "নমুনা ফার্মাসিউটিক্যালস", cat: "A", eps: "ধনাত্মক", reasons: ["লেনদেন ও দামের ওঠানামা স্বাভাবিক সীমার মধ্যে।"] },
      "data.SMPL4": { name: "নমুনা সিরামিকস", cat: "A", eps: "ধনাত্মক", reasons: ["লেনদেন ও দামের ওঠানামা স্বাভাবিক সীমার মধ্যে।"] },
      "data.SMPL5": { name: "নমুনা ফুড অ্যান্ড বেভারেজ", cat: "B", eps: "ধনাত্মক", reasons: ["সাম্প্রতিক লেনদেন কিছুটা বেড়েছে; নজরে রাখার মতো।"] },
    }
  };

  /** Translate `key` in the current language (falls back to EN, then the key itself). */
  function t(key, vars) {
    var v = T[lang][key];
    if (v === undefined) v = T.en[key];
    if (v === undefined) return key;
    if (typeof v === "string" && vars) {
      v = v.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    }
    return v;
  }

  /** Format a number for the current language (Bangla digits when lang is bn). */
  function num(v, decimals, group) {
    var d = decimals || 0;
    var s = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: !!group
    }).format(v);
    return lang === "bn" ? s.replace(/\d/g, function (c) { return "০১২৩৪৫৬৭৮৯"[c]; }) : s;
  }

  function badge(level, cls) { return '<span class="badge badge--' + level + (cls ? " " + cls : "") + '">' + t("lv." + level) + "</span>"; }
  function sd(id) { return t("data." + id); } // translated stock record

  /** Fill every [data-i18n] / [data-i18n-aria] in the static shell, plus <html lang>, title and meta. */
  function applyStaticI18n() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach(function (el) { el.innerHTML = t(el.getAttribute("data-i18n")); });
    $$("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
    var md = $('meta[name="description"]');
    if (md) md.setAttribute("content", t("meta.desc"));
    var seg = $("#lang-toggle");
    seg.setAttribute("data-active", lang);
    $$("button", seg).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    syncMenuLabel();
  }

  function setLang(next) {
    if (next !== "en" && next !== "bn") return;
    if (next === lang) return;
    lang = next;
    storeSet(LS_KEY, lang);
    applyStaticI18n();
    render({ silent: true }); // re-render current screen in place, no transition
  }

  /* ======================================================================
     3. Utilities: reveal(), countUp()
     ====================================================================== */
  var revealIO = null;

  /** Format + write a count-up value. */
  function writeCount(el, v, o) { el.textContent = (o.prefix || "") + num(v, o.decimals, o.group) + (o.suffix || ""); }

  /**
   * countUp(el, to, opts) — animate a number from `opts.from` (default 0) to `to`.
   * opts: duration (ms, 1400), decimals (0), group (thousands separators), prefix, suffix, instant.
   * Uses Bangla digits when lang is bn. Jumps straight to the end under prefers-reduced-motion.
   */
  function countUp(el, to, opts) {
    var o = opts || {}, from = o.from || 0, dur = o.duration === undefined ? 1400 : o.duration;
    if (el._cuRaf) { cancelAnimationFrame(el._cuRaf); el._cuRaf = 0; }
    if (reduced() || o.instant || dur <= 0) { writeCount(el, to, o); return; }
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), eased = 1 - Math.pow(1 - p, 4); // ease-out quart
      writeCount(el, from + (to - from) * eased, o);
      el._cuRaf = p < 1 ? requestAnimationFrame(step) : 0;
    }
    writeCount(el, from, o);
    el._cuRaf = requestAnimationFrame(step);
  }

  function startCounters(root) {
    var els = $$("[data-countup]", root);
    if (root.matches && root.matches("[data-countup]")) els.unshift(root);
    els.forEach(function (el) {
      countUp(el, parseFloat(el.getAttribute("data-countup")), {
        decimals: +el.getAttribute("data-decimals") || 0,
        from: parseFloat(el.getAttribute("data-from")) || 0,
        prefix: el.getAttribute("data-prefix") || "",
        suffix: el.getAttribute("data-suffix") || "",
        group: el.hasAttribute("data-group")
      });
    });
  }

  /** Mark an element visible; drop its [data-reveal] hook once the transition is done so hover transitions work. */
  function showRevealed(el, instant) {
    el.classList.add("is-visible");
    startCounters(el);
    var i = +el.style.getPropertyValue("--reveal-i") || 0;
    setTimeout(function () { el.removeAttribute("data-reveal"); el.style.removeProperty("--reveal-i"); }, instant ? 0 : 1000 + i * 80);
  }

  /**
   * reveal(root, {instant}) — fade-up elements marked [data-reveal] when they scroll into view.
   * Elements that become visible in the same batch are staggered (--reveal-i × 80ms).
   * Elements with [data-countup="N"] count up when revealed.
   */
  function reveal(root, opts) {
    root = root || document;
    var instant = !!(opts && opts.instant);
    var els = $$("[data-reveal]", root), splits = $$("[data-split]", root);
    if (!els.length && !splits.length) return;
    if (instant || reduced() || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible"); startCounters(el); el.removeAttribute("data-reveal"); });
      splits.forEach(function (el) { el.removeAttribute("data-split"); }); // headings stay plain
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        var k = 0;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          revealIO.unobserve(e.target);
          if (e.target.hasAttribute("data-split")) { e.target.classList.add("is-visible"); return; }
          e.target.style.setProperty("--reveal-i", Math.min(k++, 8));
          showRevealed(e.target, false);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    }
    splits.forEach(splitHeading);
    els.concat(splits).forEach(function (el) { revealIO.observe(el); });
  }

  /**
   * splitHeading(h) — prepare a heading for the line-by-line masked rise.
   * Splits by WORDS only (never letters, so Bangla conjuncts stay intact); inline elements such as the
   * gradient .accent word are kept whole. Words on the same visual line share a stagger index (--li).
   */
  function splitHeading(h) {
    var wi = 0;
    function wrap() {
      var mask = document.createElement("span"), inner = document.createElement("span");
      mask.className = "rw"; inner.className = "rwi"; inner.style.setProperty("--wi", wi++);
      mask.appendChild(inner);
      return { mask: mask, inner: inner };
    }
    [].slice.call(h.childNodes).forEach(function (n) {
      var w;
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          w = wrap(); w.inner.textContent = part; frag.appendChild(w.mask);
        });
        h.replaceChild(frag, n);
      } else if (n.nodeType === 1) {
        w = wrap(); h.insertBefore(w.mask, n); w.inner.appendChild(n);
      }
    });
    var line = 0, lastTop = null;
    $$(".rw", h).forEach(function (m) {
      var top = m.offsetTop;
      if (lastTop !== null && top > lastTop + 3) line++;
      lastTop = top;
      m.firstChild.style.setProperty("--li", line);
    });
  }

  /* ======================================================================
     4. Chart & gauge renderers (SVG strings; colours come from CSS classes/tokens)
     ====================================================================== */
  /** Geometry shared by chart() and the hover layer. o.range = show only the last N days; o.h = viewBox height. */
  function chartGeom(s, upTo, o) {
    o = o || {};
    var full = s.price.length, from = o.range ? Math.max(0, full - o.range) : 0;
    var pr = s.price.slice(from), vol = s.vol.slice(from), risk = s.risk.slice(from);
    var n = pr.length, last = Math.max(0, Math.min(upTo === undefined ? full - 1 : upTo, full - 1) - from);
    var W = window.innerWidth < 560 ? 340 : 640, H = o.h || 260, P = { l: 44, r: 12, t: 12, b: 24 }, VH = Math.round(H * 0.192);
    var mn = Math.min.apply(null, pr) * 0.95, mx = Math.max.apply(null, pr) * 1.05, vmax = Math.max.apply(null, vol);
    var ph = H - P.t - P.b - VH - 8;
    return {
      W: W, H: H, P: P, VH: VH, full: full, from: from, n: n, last: last, pr: pr, vol: vol, risk: risk, mn: mn, mx: mx, vmax: vmax, ph: ph,
      X: function (i) { return P.l + (i / (n - 1)) * (W - P.l - P.r); },
      Y: function (v) { return P.t + (1 - (v - mn) / (mx - mn)) * ph; }
    };
  }

  /**
   * chart(s, upTo, o) — reusable price + volume chart, returned as an SVG string (colours come from CSS tokens).
   *   s     {price[], vol[], risk[]}; days with risk >= 60 get red volume bars
   *   upTo  last day index to draw (default: all) — the Time Machine passes a growing value each frame
   *   o     animate  entrance animation (line draws itself, area wipes in, bars grow). DEFAULT ON; pass
   *                  `animate: false` for anything that redraws repeatedly (Time Machine, teaser). Always off
   *                  under prefers-reduced-motion.
   *         veil     translucent future area + playhead after `upTo` (Time Machine);  xLabels  [left, right] axis labels
   *         range    only the last N days;  h  viewBox height;  marker  day index of the signal line
   *         hover    include the crosshair layer used by chartHover();  label  accessible name
   */
  function chart(s, upTo, o) {
    o = o || {};
    var g = chartGeom(s, upTo, o), P = g.P, W = g.W, H = g.H, X = g.X, Y = g.Y, last = g.last;
    var anim = o.animate !== false && !reduced();
    var d = "", bars = "", grid = "", i, baseY = (P.t + g.ph).toFixed(1);
    for (i = 0; i <= last; i++) d += (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(g.pr[i]).toFixed(1);
    var area = d + "L" + X(last).toFixed(1) + " " + baseY + "L" + X(0).toFixed(1) + " " + baseY + "Z";
    var bw = Math.max(1.4, Math.min(4, ((W - P.l - P.r) / g.n) * 0.7));
    for (i = 0; i <= last; i++) {
      var bh = (g.vol[i] / g.vmax) * g.VH, hot = g.risk[i] >= 60;
      bars += '<rect class="bar' + (hot ? " hot" : "") + '"' + (anim ? ' style="--i:' + i + '"' : "") + ' x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + (H - P.b - bh).toFixed(1) + '" width="' + bw.toFixed(2) + '" height="' + bh.toFixed(1) + '"/>';
    }
    for (i = 0; i < 4; i++) {
      var gv = g.mn + ((g.mx - g.mn) * i) / 3, gy = Y(gv);
      grid += '<line class="grid-line" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '"/>' +
        '<text x="' + (P.l - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end">' + num(Math.round(gv)) + "</text>";
    }
    var mk = "", mi = o.marker === undefined ? -1 : o.marker - g.from;
    if (mi >= 0 && mi <= last) {
      var mx1 = X(mi);
      mk = '<line class="marker" x1="' + mx1 + '" x2="' + mx1 + '" y1="' + P.t + '" y2="' + (H - P.b) + '"/>' +
        '<text class="marker-label" x="' + (mx1 + 6) + '" y="' + (P.t + 12) + '">' + t("chart.signal") + "</text>";
    }
    var veil = "", ph = "", xl = o.xLabels || [t("chart.start", { n: num(g.n) }), t("chart.end")];
    if (o.veil) { // Time Machine: translucent "future" veil + playhead, both driven by `last`
      var vx = X(last).toFixed(1);
      veil = '<rect class="veil" x="' + vx + '" y="' + P.t + '" width="' + Math.max(0, W - P.r - X(last)).toFixed(1) + '" height="' + (H - P.t - P.b) + '"/>';
      ph = '<line class="playhead" x1="' + vx + '" x2="' + vx + '" y1="' + P.t + '" y2="' + (H - P.b) + '"/>';
    }
    var xh = o.hover ? '<g class="xh" visibility="hidden"><line class="xh-line" y1="' + P.t + '" y2="' + (H - P.b) + '"/><circle class="xh-dot" r="5"/></g>' : "";
    return '<svg class="chart' + (anim ? " chart--anim" : "") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.label || t("chart.aria")) + '">' +
      '<defs><linearGradient id="cg-area" x1="0" y1="0" x2="0" y2="1"><stop class="cg-a" offset="0"/><stop class="cg-b" offset="1"/></linearGradient>' +
      (o.veil ? '<linearGradient id="cg-veil" x1="0" y1="0" x2="1" y2="0"><stop class="vl-a" offset="0"/><stop class="vl-b" offset="1"/></linearGradient>' : "") + '</defs>' +
      grid + veil + bars + '<path class="area" d="' + area + '"/><path class="price-line" pathLength="1" d="' + d + '"/>' + ph + mk + xh +
      '<circle class="dot" cx="' + X(last).toFixed(1) + '" cy="' + Y(g.pr[last]).toFixed(1) + '" r="4.5"/>' +
      '<text x="' + P.l + '" y="' + (H - 6) + '">' + xl[0] + '</text><text x="' + (W - P.r) + '" y="' + (H - 6) + '" text-anchor="end">' + xl[1] + "</text></svg>";
  }

  /**
   * chartHover(wrap, getState) — crosshair + tooltip for a chart drawn by chart(..., {hover:true}) inside `wrap`.
   * `wrap` must be focusable (tabindex=0) and contain .chart-host (the svg), .ctip (tooltip) and .chart-live (sr-only aria-live).
   * `getState()` returns {g: chartGeom(...)} for the chart currently shown, so it survives range changes.
   * Pointer/touch: move over the chart. Keyboard: focus it, then ← → Home End; Esc hides.
   */
  function chartHover(wrap, getState) {
    var tip = $(".ctip", wrap), live = $(".chart-live", wrap), cur = -1;
    function svg() { return $("svg.chart", wrap); }
    function hide() {
      cur = -1; tip.hidden = true;
      var xh = $(".xh", wrap);
      if (xh) xh.setAttribute("visibility", "hidden");
    }
    function show(i, speak) {
      var sv = svg(), g = getState().g;
      if (!sv || !g) return;
      i = Math.max(0, Math.min(g.last, i)); cur = i;
      var x = g.X(i), y = g.Y(g.pr[i]), hot = g.risk[i] >= 60, xh = $(".xh", sv);
      if (xh) {
        var ln = $(".xh-line", xh), dt = $(".xh-dot", xh);
        ln.setAttribute("x1", x.toFixed(1)); ln.setAttribute("x2", x.toFixed(1));
        dt.setAttribute("cx", x.toFixed(1)); dt.setAttribute("cy", y.toFixed(1));
        xh.setAttribute("visibility", "visible");
      }
      var day = t("chart.day", { d: num(g.from + i + 1), n: num(g.full) });
      tip.innerHTML = "<b>" + day + "</b><span>" + t("chart.price") + " <i>" + num(g.pr[i], 1) + "</i></span><span>" +
        t("chart.vol") + " <i>" + num(g.vol[i], 0, true) + "</i></span>" + (hot ? "<em>" + t("chart.abn") + "</em>" : "");
      tip.hidden = false;
      var r = sv.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      var px = r.left - wr.left + (x / g.W) * r.width, py = r.top - wr.top + (y / g.H) * r.height;
      var tw = tip.offsetWidth, th = tip.offsetHeight;
      tip.style.left = Math.max(0, Math.min(wr.width - tw, px - tw / 2)).toFixed(0) + "px";
      tip.style.top = (py - th - 14 < 0 ? py + 14 : py - th - 14).toFixed(0) + "px";
      if (speak) live.textContent = day + ": " + t("chart.price") + " " + num(g.pr[i], 1) + ", " + t("chart.vol") + " " + num(g.vol[i], 0, true) + (hot ? ", " + t("chart.abn") : "");
    }
    function fromPointer(e) {
      var sv = svg(), g = getState().g;
      if (!sv || !g) return;
      var r = sv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * g.W;
      show(Math.round(((x - g.P.l) / (g.W - g.P.l - g.P.r)) * (g.n - 1)));
    }
    wrap.addEventListener("pointermove", fromPointer);
    wrap.addEventListener("pointerdown", fromPointer);
    wrap.addEventListener("pointerleave", function () { if (document.activeElement !== wrap) hide(); });
    wrap.addEventListener("focus", function () { if (cur < 0) show(getState().g.last, true); });
    wrap.addEventListener("blur", hide);
    wrap.addEventListener("keydown", function (e) {
      var g = getState().g, k = e.key;
      if (!g) return;
      if (k === "ArrowRight" || k === "ArrowUp") show(cur < 0 ? g.last : cur + 1, true);
      else if (k === "ArrowLeft" || k === "ArrowDown") show(cur < 0 ? g.last : cur - 1, true);
      else if (k === "Home") show(0, true);
      else if (k === "End") show(g.last, true);
      else if (k === "Escape") { hide(); return; }
      else return;
      e.preventDefault();
    });
    return { hide: hide };
  }

  /** Linear risk bar (used by the Time Machine). */
  function gauge(score) {
    return '<div class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + score + '" aria-label="' + t("gauge.aria") + '">' +
      '<i style="left:calc(' + score + '% - 3px)"></i></div><div class="gauge-l"><span>' + t("g.low", { n: num(0) }) + "</span><span>" + num(50) + "</span><span>" + t("g.high", { n: num(100) }) + "</span></div>";
  }

  /**
   * semiGauge(score, resting) — semicircle gauge with a needle. The arc is green → amber → red with the level
   * thresholds (40, 70) marked. `resting` true draws the needle at 0 so sweepNeedle() can animate it up to `score`.
   */
  function semiGauge(score, resting) {
    var cx = 120, cy = 118, r = 92;
    function tick(v) {
      var a = ((180 - v * 1.8) * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
      return '<line class="sg-tick" x1="' + (cx + (r - 14) * c).toFixed(1) + '" y1="' + (cy - (r - 14) * sn).toFixed(1) + '" x2="' + (cx + (r + 11) * c).toFixed(1) + '" y2="' + (cy - (r + 11) * sn).toFixed(1) + '"/>';
    }
    var a0 = resting ? -90 : -90 + score * 1.8;
    return '<div class="sg" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + score + '" aria-label="' + t("gauge.aria") + '">' +
      '<svg viewBox="0 0 240 144" aria-hidden="true" focusable="false"><defs><linearGradient id="sg-grad" gradientUnits="userSpaceOnUse" x1="28" y1="0" x2="212" y2="0">' +
      '<stop class="sg-lo" offset="0"/><stop class="sg-lo" offset="0.3"/><stop class="sg-mid" offset="0.4"/><stop class="sg-mid" offset="0.62"/><stop class="sg-hi" offset="0.72"/><stop class="sg-hi" offset="1"/></linearGradient></defs>' +
      '<path class="sg-track" d="M28 118A92 92 0 0 1 212 118"/>' + tick(40) + tick(70) +
      '<text class="sg-end" x="28" y="138" text-anchor="middle">' + num(0) + '</text><text class="sg-end" x="212" y="138" text-anchor="middle">' + num(100) + "</text>" +
      '<g class="sg-needle" transform="rotate(' + a0 + " " + cx + " " + cy + ')"><path d="M115.5 118L120 34L124.5 118Z"/></g>' +
      '<circle class="sg-hub" cx="' + cx + '" cy="' + cy + '" r="9"/></svg></div>';
  }

  /** Sweep a semiGauge needle from 0 to `score` with an eased (slight overshoot) motion. */
  function sweepNeedle(root, score, dur) {
    var needle = $(".sg-needle", root);
    if (!needle) return;
    function set(a) { needle.setAttribute("transform", "rotate(" + a.toFixed(2) + " 120 118)"); }
    if (reduced() || dur <= 0) { set(-90 + score * 1.8); return; }
    var t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), q = p - 1, e = 1 + 2.1 * q * q * q + 1.1 * q * q; // ease-out-back
      set(-90 + score * 1.8 * e);
      if (p < 1) requestAnimationFrame(step);
    }
    set(-90);
    requestAnimationFrame(step);
  }

  /** Run fn once, when `el` first scrolls into view (immediately if IntersectionObserver is missing). */
  function onceVisible(el, fn) {
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: 0.35 });
    io.observe(el);
  }

  /* ======================================================================
     5. Views — each writes into #app and may return nothing
     ====================================================================== */
  /**
   * section(tone, html, extra, mod) — one full-bleed page section with its own background.
   * tone: cream | mint | peach | ink | dunes. `extra` (spotlightHtml(), domeHtml()) is placed behind the content;
   * `mod` adds a modifier class (e.g. "hero").
   * Structure: .section (background, below the lantern canvas) > .section__inner (above it) > .container.
   */
  function section(tone, html, extra, mod) {
    return '<section class="section section--' + tone + (mod ? " section--" + mod : "") + '" data-tone="' + tone + '"><div class="section__inner">' +
      (extra || "") + '<div class="container">' + html + "</div></div></section>";
  }
  /** Single-section page. App screens default to light "cream" with white cards; Time Machine uses "ink". */
  function page(html, tone, extra) {
    tone = tone || "cream";
    app.innerHTML = section(tone, html, extra === undefined && tone !== "ink" ? chartBgHtml() : extra);
  }

  /** App-screen backdrop: faint chart grid + a few candlestick shadows hugging the page edges (decorative). */
  function chartBgHtml() {
    var cands = [[10, 60, 150, 190], [34, 30, 120, 170], [58, 80, 160, 210], [82, 20, 100, 150], [106, 50, 140, 185], [130, 10, 90, 140]]
      .map(function (c) { return '<line class="cb-wick" x1="' + (c[0] + 7) + '" x2="' + (c[0] + 7) + '" y1="' + c[1] + '" y2="' + (c[3] + 40) + '"/><rect class="cb-body" x="' + c[0] + '" y="' + c[2] + '" width="14" height="' + (c[3] - c[2] + 20) + '" rx="2"/>'; }).join("");
    return '<div class="chartbg" aria-hidden="true">' +
      '<svg class="chartbg__candles chartbg__candles--l" viewBox="0 0 150 260" focusable="false">' + cands + "</svg>" +
      '<svg class="chartbg__candles chartbg__candles--r" viewBox="0 0 150 260" focusable="false">' + cands + "</svg></div>";
  }

  /** Eyebrow text: " · " parts become small dot separators (ember accent dots). */
  function eyebrowHtml(text) { return text.split(" · ").join('<i class="sep" aria-hidden="true"></i>'); }

  /** Wrap the longest word of a plain-text heading in the italic serif accent (one per heading). */
  var NOT_WORD = /[^\p{L}\p{M}\p{N}]/gu;
  function accent(text) {
    if (text.indexOf("<") > -1) return text; // already has markup
    var words = text.split(" "), best = 0, i;
    function len(w) { return Array.from(w.replace(NOT_WORD, "")).length; }
    for (i = 1; i < words.length; i++) if (len(words[i]) >= len(words[best])) best = i;
    var core = words[best].match(/^([^\p{L}\p{M}\p{N}]*)(.*?)([^\p{L}\p{M}\p{N}]*)$/u);
    words[best] = core[1] + '<em class="accent">' + core[2] + "</em>" + core[3];
    return words.join(" ");
  }

  /** Golden spotlight cone with floating dust (static under reduced motion via CSS). */
  function spotlightHtml() { return '<div class="spotlight" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'; }

  /**
   * Mint dome with a peach-gold glow, faint orbit rings, a slowly drawn price line with a glowing head
   * (animated by PriceLine, which also launches lanterns from the head), candlestick silhouettes and tiny dots.
   * [data-parallax] layers drift at different speeds on scroll. Decorative.
   */
  function domeHtml() {
    var rings = [360, 520, 680, 840].map(function (r, i) {
      return '<circle class="ring' + (i === 1 ? " ring--dash" : "") + '" cx="600" cy="900" r="' + r + '"/>';
    }).join("");
    var candles = [[470, 700, 40], [530, 680, 70], [590, 712, 34], [650, 660, 80], [710, 690, 52], [770, 668, 66], [830, 706, 38]]
      .map(function (c) { return '<line class="pl-wick" x1="' + (c[0] + 9) + '" x2="' + (c[0] + 9) + '" y1="' + (c[1] - 14) + '" y2="' + (c[1] + c[2] + 14) + '"/><rect class="pl-candle" x="' + c[0] + '" y="' + c[1] + '" width="18" height="' + c[2] + '" rx="2"/>'; }).join("");
    var line = "M0 640L90 600L170 625L260 560L340 582L430 512L520 542L610 462L700 492L790 412L880 438L980 340L1070 372L1200 280";
    return '<div class="dome" aria-hidden="true"><div class="dome__arc" data-parallax="0.1"></div>' +
      '<svg class="dome__rings" data-parallax="0.05" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" focusable="false">' + rings +
      '<circle class="orb orb--ember" cx="345" cy="645" r="5"/><circle class="orb" cx="883" cy="464" r="4"/><circle class="orb" cx="281" cy="300" r="3"/></svg>' +
      '<svg class="dome__chart" data-parallax="0.14" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" focusable="false">' +
      '<defs><radialGradient id="plGlow"><stop class="pl-glow-a" offset="0"/><stop class="pl-glow-b" offset="1"/></radialGradient></defs>' +
      '<g>' + candles + '</g><g class="pl-group"><path class="pl-path" d="' + line + '"/>' +
      '<g class="pl-head"><circle class="pl-halo" r="26" fill="url(#plGlow)"/><circle class="pl-core" r="5.5"/></g></g></svg>' +
      '<div class="dome__dots" data-parallax="-0.06"><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i><i class="dot"></i></div></div>';
  }

  /** Large glossy black lantern with a ember/gold inner glow: the hero's focal object (decorative SVG). */
  function heroLanternHtml() {
    // Same drawing as the header logo (48-unit grid), scaled x8. The price line draws itself once (SMIL, so it starts
    // when the node is inserted) and the dot rides its head; reduced motion / language re-render = final static drawing.
    var go = !reduced() && !silentRender, ease = 'calcMode="spline" keyTimes="0;1" keySplines="0.42 0 0.58 1"';
    var D1 = "M16 33l6-6 4 3 6-9";
    var win = "M24 15c7 0 11 6 11 13s-4 10-11 10-11-3-11-10 4-13 11-13z";
    return '<div class="hero-lantern" aria-hidden="true" data-parallax="-0.08"><svg viewBox="0 0 360 520" focusable="false">' +
      "<defs>" +
      '<radialGradient id="hlHalo" cx="50%" cy="50%" r="50%"><stop class="hl-halo-a" offset="0"/><stop class="hl-halo-b" offset="1"/></radialGradient>' +
      '<linearGradient id="hlWin" x1="0" y1="1" x2="0" y2="0"><stop class="hl-win-a" offset="0"/><stop class="hl-win-b" offset="1"/></linearGradient>' +
      '<radialGradient id="hlShine" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      "</defs>" +
      '<circle cx="180" cy="214" r="230" fill="url(#hlHalo)"/>' +
      '<path class="hl-line" d="M180 0V46"/>' +
      '<g transform="translate(-12 24) scale(8)">' +
      '<path class="hl-stem" d="M24 2.5v4.5"/><rect class="hl-ink" x="18" y="7" width="12" height="4" rx="2"/>' +
      '<path class="hl-ink" d="M24 11c10 0 15 8 15 17s-5 14-15 14S9 37 9 28 14 11 24 11z"/>' +
      '<path d="' + win + '" fill="url(#hlWin)"/><path class="hl-shine" d="' + win + '" fill="url(#hlShine)"/>' +
      '<path class="hl-price" pathLength="100" stroke-dashoffset="' + (go ? 100 : 0) + '" d="' + D1 + '">' +
      (go ? '<animate attributeName="stroke-dashoffset" from="100" to="0" dur="2.6s" begin="0.5s" fill="freeze" ' + ease + "/>" : "") + "</path>" +
      (go ? '<circle class="hl-pdot" r="2.3" cx="0" cy="0" opacity="0"><set attributeName="opacity" to="1" begin="0.5s" fill="freeze"/><animateMotion path="' + D1 + '" dur="2.6s" begin="0.5s" fill="freeze" ' + ease + ' keyPoints="0;1"/></circle>'
        : '<circle class="hl-pdot" cx="32" cy="21" r="2.3"/>') +
      '<rect class="hl-ink" x="19" y="42" width="10" height="3" rx="1.5"/></g>' +
      '<path class="hl-line" d="M180 384V440M160 384L152 430M200 384L208 430"/><circle class="hl-spark" cx="180" cy="446" r="6"/>' +
      '<circle class="hl-spark hl-spark--ember" cx="48" cy="160" r="4"/><circle class="hl-spark" cx="318" cy="120" r="3"/><circle class="hl-spark hl-spark--ember" cx="330" cy="330" r="3.5"/>' +
      "</svg></div>";
  }

  function sectionHead(eyebrow, title, lead) {
    return '<header class="section-head"><p class="eyebrow" data-reveal>' + eyebrowHtml(eyebrow) + '</p><h1 class="section-title" data-split>' + accent(title) + "</h1>" +
      (lead ? '<p class="lead" data-reveal>' + lead + "</p>" : "") + "</header>";
  }

  /* ---- Landing helpers ---- */
  var teaserTimer = null, teaserIO = null, teaserDone = false;

  function lhead(eyebrow, title, lead) {
    return '<header class="section-head"><p class="eyebrow" data-reveal>' + eyebrowHtml(eyebrow) + '</p><h2 class="section-title" data-split>' + accent(title) + "</h2>" +
      (lead ? '<p class="lead" data-reveal>' + lead + "</p>" : "") + "</header>";
  }

  /** Tiny inline price line (decorative; the card text carries the meaning). */
  function sparkline(vals, label) {
    var w = 240, h = 60, n = vals.length, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), i, pts = [];
    for (i = 0; i < n; i++) pts.push(((i / (n - 1)) * w).toFixed(1) + " " + (h - 4 - ((vals[i] - mn) / (mx - mn || 1)) * (h - 10)).toFixed(1));
    var line = "M" + pts.join("L"), last = pts[n - 1].split(" ");
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(label) + '" preserveAspectRatio="none">' +
      '<path class="spark__area" d="' + line + "L" + w + " " + h + "L0 " + h + 'Z"/><path class="spark__line" d="' + line + '"/>' +
      '<circle class="spark__dot" cx="' + last[0] + '" cy="' + last[1] + '" r="3.4"/></svg>';
  }

  /** Floating white-glass product preview: mini risk card for SMPL1 (tilts with the mouse via .tilt-card). */
  function previewHtml() {
    var s = D.stocks[0];
    return '<div class="tilt-stage preview-stage" data-reveal><article class="pv tilt-card" aria-label="' + esc(t("land.pv.aria")) + '">' +
      '<div class="pv__top"><span class="pv__code">' + s.id + "</span>" + badge(s.level) + "</div>" +
      '<p class="pv__name">' + esc(sd(s.id).name) + "</p>" +
      '<div class="pv__row"><span class="pv__score">' + num(s.score) + "<small> / " + num(100) + '</small></span><span class="pv__lbl">' + t("land.pv.score") + "</span></div>" +
      sparkline(s.price.slice(-30), t("land.pv.spark")) +
      '<p class="pv__note">' + t("land.pv.note") + "</p></article></div>";
  }

  /** Marquee of the sample stocks. Only the first five items are exposed to assistive tech; the rest are visual repeats. */
  function tickerHtml() {
    var items = D.stocks.map(function (s) {
      var n = s.price.length, ch = (s.price[n - 1] / s.price[n - 2] - 1) * 100, up = ch >= 0;
      return { id: s.id, level: s.level, up: up, txt: (up ? "+" : "−") + num(Math.abs(ch), 1) + "%" };
    });
    function one(it, hidden) {
      return '<a class="tk" href="#/stock/' + it.id + '"' + (hidden ? ' tabindex="-1" aria-hidden="true"' : "") + '><span class="tk__code">' + it.id + '</span><span class="tk__chg ' + (it.up ? "up" : "down") + '">' + it.txt + "</span>" + badge(it.level) + "</a>";
    }
    function set(visible) {
      var out = "", i, r, k = 0;
      for (r = 0; r < 3; r++) for (i = 0; i < items.length; i++) out += one(items[i], !visible || k++ >= items.length);
      return out;
    }
    return '<section class="ticker" aria-label="' + esc(t("land.tk.aria")) + '"><div class="ticker__inner"><div class="ticker__track"><div class="ticker__set">' + set(true) + '</div><div class="ticker__set" aria-hidden="true">' + set(false) + "</div></div></div></section>";
  }

  /** Count-up figure: initial text is already the final value (works without animation). */
  function fig(to, o) {
    return '<span class="stat__value stat__value--accent' + (o.md ? " stat__value--md" : "") + '" data-countup="' + to + '"' + (o.dec ? ' data-decimals="' + o.dec + '"' : "") +
      (o.group ? " data-group" : "") + (o.from ? ' data-from="' + o.from + '"' : "") + ' data-prefix="' + esc(o.pre || "") + '" data-suffix="' + esc(o.suf || "") + '">' +
      (o.pre || "") + num(to, o.dec, o.group) + (o.suf || "") + "</span>";
  }
  function problemCard(value, label, src, tilt) {
    return '<div class="tilt-stage" data-reveal><div class="stat tilt-card' + tilt + '">' + value + '<span class="stat__label">' + label + '</span><span class="stat__src">' + src + "</span></div></div>";
  }

  var ICONS = {
    data: '<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>',
    model: '<circle cx="5" cy="6" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="12" r="2.2"/><path d="M7 6.8l10 4.4M7 17.2l10-4.4"/>',
    explain: '<path d="M4 5h16v11H9.5L5 20v-4H4z"/><path d="M8 9h8M8 12h5"/>'
  };
  function flowCard(i, key, tilt) {
    return '<div class="tilt-stage" data-reveal><article class="stat tilt-card flow__card' + tilt + '"><span class="flow__icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + ICONS[key] + "</svg></span>" +
      '<span class="mono-label">' + num(i) + '</span><h3>' + t("land.h" + i + ".t") + "</h3><p>" + t("land.h" + i + ".d") + "</p></article></div>";
  }

  function listHtml(key) { return '<ul class="ticklist">' + t(key).map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; }

  function planHtml(cls, name, priceHtml, itemsKey) {
    return '<article class="plan' + cls + '" data-reveal><h3 class="mono-label">' + name + '</h3><p class="plan__price">' + priceHtml + "</p>" + listHtml(itemsKey) + "</article>";
  }

  function teamHtml() {
    var people = [["Khandokar Ifteakar Ahmed", "KA", "land.team.r1"], ["Jawad Ahmed", "JA", "land.team.r2"], ["Sanjida Akter", "SA", "land.team.r3"], ["Afreen", "AF", "land.team.r4"]];
    return '<div class="team">' + people.map(function (m) {
      return '<div class="tilt-stage" data-reveal><div class="stat team__card"><span class="avatar" aria-hidden="true"><span>' + m[1] + "</span></span><h3>" + m[0] + '</h3><span class="stat__label">' + t(m[2]) + "</span></div></div>";
    }).join("") + "</div>";
  }

  /** Mini chart of the sample pump-and-crash: draws day by day when scrolled into view (full chart under reduced motion). */
  function startTeaser() {
    var box = $("#tmt");
    if (!box) return;
    var s = D.history, last = s.price.length - 1, alertDay = 0, peak = 0, i;
    for (i = 0; i < s.risk.length; i++) if (s.risk[i] >= 60) { alertDay = i; break; }
    for (i = 1; i <= last; i++) if (s.price[i] > s.price[peak]) peak = i;
    function draw(d) { box.innerHTML = chart(s, d, { marker: alertDay, animate: false, label: t("land.tm.label") }); }
    if (reduced() || teaserDone || !("IntersectionObserver" in window)) { draw(last); return; }
    draw(20);
    teaserIO = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      teaserIO.disconnect(); teaserIO = null;
      var d = 20;
      teaserTimer = setInterval(function () {
        d++; draw(d);
        if (d >= last) { clearInterval(teaserTimer); teaserTimer = null; teaserDone = true; }
      }, 85);
    }, { threshold: 0.35 });
    teaserIO.observe(box);
  }

  /* #/ — Landing */
  function landing() {
    var s = D.history, alertDay = 0, peak = 0, i;
    for (i = 0; i < s.risk.length; i++) if (s.risk[i] >= 60) { alertDay = i; break; }
    for (i = 1; i < s.price.length; i++) if (s.price[i] > s.price[peak]) peak = i;
    var P = t("land.p.pre"), CR = t("land.p.crore"), LK = t("land.p.lakh");
    var sdg = t("land.sdg").split(" · ");

    app.innerHTML =
      /* 1. Hero */
      section("cream",
        '<div class="hero"><div>' +
        '<p class="eyebrow" data-reveal>' + eyebrowHtml(t("land.eyebrow")) + "</p>" +
        '<h1 class="hero__title" data-split>' + t("land.title") + "</h1>" +
        '<div class="lead-card" data-reveal><p class="lead">' + t("land.lead") + "</p></div>" +
        '<div class="hero__cta" data-reveal><a class="btn btn--lg" href="#/app">' + t("land.cta1") + '</a>' +
        '<a class="btn btn--secondary" href="#/time-machine">' + t("land.cta2") + "</a></div>" +
        '<ul class="hero__pills" data-reveal><li class="pill">' + t("land.pill1") + '</li><li class="pill">' + t("land.pill2") + '</li><li class="pill">' + t("land.pill3") + "</li></ul></div>" +
        '<div class="hero__visual">' + heroLanternHtml() + previewHtml() + "</div></div>", domeHtml(), "hero") +
      /* 2. Ticker */
      tickerHtml() +
      /* 3. Problem */
      section("mint", lhead(t("land.p.eyebrow"), t("land.p.title")) +
        '<div class="cards3">' +
        problemCard(fig(1488, { pre: P, suf: CR, group: 1 }), t("land.p1"), t("land.p.src1"), "") +
        problemCard(fig(5.23, { pre: P, suf: CR, dec: 2 }), t("land.p2"), t("land.p.src1"), " tilt-card--flat") +
        problemCard('<span class="stat__pair">' + fig(31.53, { suf: LK, dec: 2, md: 1 }) + '<span class="stat__arrow" aria-hidden="true">→</span>' + fig(16.75, { suf: LK, dec: 2, md: 1, from: 31.53 }) + "</span>", t("land.p3"), t("land.p.src2"), " tilt-card--right") +
        '</div><p class="problem__line" data-reveal>' + t("land.p.line") + "</p>") +
      /* 4. How it works */
      section("cream", lhead(t("land.h.eyebrow"), t("land.h.title")) +
        '<div class="flow"><i class="flow__line" data-reveal aria-hidden="true"></i>' + flowCard(1, "data", "") + flowCard(2, "model", " tilt-card--flat") + flowCard(3, "explain", " tilt-card--right") + "</div>" +
        '<p class="callout flow__note" data-reveal>' + t("land.h.note") + "</p>") +
      /* 5. Time Machine teaser */
      section("ink",
        '<div class="tm-teaser" data-reveal><div class="tm-teaser__text"><p class="eyebrow">' + eyebrowHtml(t("land.tm.eyebrow")) + '</p><h2 class="section-title">' + accent(t("land.tm.title")) + "</h2><p class=\"lead\">" + t("land.tm.lead") + '</p><a class="btn" href="#/time-machine">' + t("land.tm.cta") + "</a></div>" +
        '<div class="card tm-teaser__panel"><div id="tmt"></div><p class="note">' + t("land.tm.cap", { d: num(alertDay + 1), p: num(peak + 1), n: num(peak - alertDay) }) + "</p></div></div>", spotlightHtml()) +
      /* 6. For whom */
      section("peach", lhead(t("land.w.eyebrow"), t("land.w.title")) +
        '<div class="whom">' +
        '<article class="card whom__col" data-reveal><h3 class="mono-label">' + t("land.w1.l") + "</h3>" + listHtml("land.w1.items") + '<a class="btn btn--secondary" href="#/app">' + t("land.w1.cta") + "</a></article>" +
        '<article class="card whom__col" data-reveal><h3 class="mono-label">' + t("land.w2.l") + "</h3>" + listHtml("land.w2.items") + '<a class="btn btn--secondary" href="#/brokerage">' + t("land.w2.cta") + "</a></article></div>") +
      /* 7. Pricing */
      section("cream", lhead(t("land.pr.eyebrow"), t("land.pr.title")) +
        '<div class="pricing">' +
        planHtml("", t("land.pr.free"), '<span class="plan__n">' + t("land.pr.free.p") + "</span>", "land.pr.free.items") +
        planHtml(" plan--hi", t("land.pr.pro"), '<span class="plan__n">৳' + num(99) + '</span><span class="plan__per">' + t("land.pr.pro.per") + "</span>", "land.pr.pro.items") +
        planHtml("", t("land.pr.br"), '<span class="plan__per">' + t("land.pr.br.from") + '</span><span class="plan__n">৳' + num(10000, 0, true) + '</span><span class="plan__per">' + t("land.pr.br.per") + "</span>", "land.pr.br.items") +
        '</div><p class="note pricing__note" data-reveal>' + t("land.pr.note") + "</p>") +
      /* 8. SDG band */
      section("sage", '<p class="sdg" data-reveal><span class="sdg__tag">' + esc(sdg[0]) + "</span><span>" + (sdg[1] || "") + "</span></p>") +
      /* 9. Team */
      section("cream", lhead(t("land.team.eyebrow"), t("land.team.title")) + teamHtml()) +
      /* 10. Final CTA (flows into the dunes + maroon footer) */
      section("dunes",
        '<div class="cta"><h2 class="section-title" data-split>' + accent(t("land.cta.title")) + '</h2><p class="lead" data-reveal>' + t("land.cta.lead") + "</p>" +
        '<div class="hero__cta" data-reveal><a class="btn btn--lg" href="#/app">' + t("land.cta1") + '</a><a class="btn btn--secondary" href="#/time-machine">' + t("land.cta2") + "</a></div></div>",
        '<div class="cta-sun" aria-hidden="true"></div>', "cta");
    startTeaser();
  }

  /* #/how — Methodology: planned pipeline, two-layer model, responsible AI, FAQ */
  var faqOpen = {}; // FAQ items left open, kept across language switches

  function svgIcon(paths, size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths + "</svg>";
  }

  var PIPE_ICONS = [
    ICONS.data,
    '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
    '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    ICONS.model,
    '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 9h18M8 21h8M12 18v3"/>'
  ];
  var RAI_ICONS = [
    '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',                       // not advice
    '<path d="M12 3.5L2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>',          // not proof
    '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6M4 4l16 16"/>', // no accusations
    '<path d="M3 12s3.5-6.5 9-6.5S21 12 21 12s-3.5 6.5-9 6.5S3 12 3 12z"/><circle cx="12" cy="12" r="2.5"/>', // levels only
    '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/>'       // compliance only
  ];

  function pipeHtml() {
    var out = "", i;
    for (i = 1; i <= 6; i++) {
      out += '<li class="pipe__node" style="--i:' + (i - 1) + '"><span class="pipe__icon" aria-hidden="true">' + svgIcon(PIPE_ICONS[i - 1], 26) + "</span>" +
        '<span class="mono-label pipe__n">' + num(i) + "</span><h3>" + t("how.n" + i + ".t") + "</h3><p>" + t("how.n" + i + ".d") + "</p></li>";
    }
    return '<ol class="pipe" aria-label="' + esc(t("how.pipe.aria")) + '">' + out + "</ol>";
  }

  function leaveOneOutHtml() {
    var i, cells = "";
    for (i = 0; i < 6; i++) cells += '<span class="loo__c" style="--i:' + i + '">' + num(i + 1) + "</span>";
    return '<div class="loo" role="img" aria-label="' + esc(t("how.v.aria")) + '"><div class="loo__row" aria-hidden="true">' + cells + "</div>" +
      '<p class="loo__key" aria-hidden="true"><span><i class="loo__sw loo__sw--held"></i>' + t("how.v.held") + '</span><span><i class="loo__sw"></i>' + t("how.v.train") + "</span></p></div>";
  }

  function faqHtml() {
    var out = "", i, open;
    for (i = 1; i <= 5; i++) {
      open = !!faqOpen[i];
      out += '<div class="faq__item' + (open ? " is-open" : "") + '" data-reveal><h3 class="faq__h"><button class="faq__q" type="button" id="faq-q' + i + '" data-i="' + i + '" aria-expanded="' + open + '" aria-controls="faq-a' + i + '">' +
        "<span>" + t("how.q" + i) + '</span><i class="faq__ico" aria-hidden="true"></i></button></h3>' +
        '<div class="faq__a" id="faq-a' + i + '" role="region" aria-labelledby="faq-q' + i + '"><div><p>' + t("how.a" + i) + "</p></div></div></div>";
    }
    return '<div class="faq">' + out + "</div>";
  }

  function how() {
    var i, feats = "", rai = "";
    for (i = 1; i <= 6; i++) feats += '<article class="card card--flat feat" data-reveal><h4>' + t("how.f" + i + ".t") + "</h4><p>" + t("how.f" + i + ".d") + "</p></article>";
    for (i = 1; i <= 5; i++) rai += '<article class="card card--flat rai" data-reveal><span class="rai__ico" aria-hidden="true">' + svgIcon(RAI_ICONS[i - 1], 24) + "</span><h3>" + t("how.r" + i + ".t") + "</h3><p>" + t("how.r" + i + ".d") + "</p></article>";

    app.innerHTML =
      section("mint", sectionHead(t("how.eyebrow"), t("how.title"), t("how.lead")) +
        '<div class="card card--lg card--flat" data-reveal><div class="card__bar"><h2 class="card__label">' + t("how.pipe.title") + '</h2><span class="tag">' + t("how.pipe.tag") + "</span></div>" +
        pipeHtml() + '<p class="note">' + t("how.pipe.note") + "</p></div>") +

      section("cream", lhead(t("how.m.eyebrow"), t("how.m.title"), t("how.m.lead")) +
        '<div class="layers">' +
        '<article class="card layer" data-reveal><p class="mono-label">' + t("how.m.l1.k") + "</p><h3>" + t("how.m.l1.t") + "</h3><p>" + t("how.m.l1.d") + "</p></article>" +
        '<span class="layers__plus" aria-hidden="true">+</span>' +
        '<article class="card layer" data-reveal><p class="mono-label">' + t("how.m.l2.k") + "</p><h3>" + t("how.m.l2.t") + "</h3><p>" + t("how.m.l2.d") + "</p></article></div>" +
        '<p class="layers__out" data-reveal><span class="tag">' + t("how.m.out") + "</span></p>" +
        '<h3 class="how-sub" data-reveal>' + t("how.f.title") + '</h3><div class="feats">' + feats + "</div>" +
        '<div class="card val" data-reveal><div><h3>' + t("how.v.title") + "</h3><p>" + t("how.v.d") + "</p></div>" + leaveOneOutHtml() + "</div>" +
        '<div class="rule" data-reveal><p class="rule__q">' + t("how.rule") + "</p><p>" + t("how.rule.d") + "</p></div>") +

      section("mint", lhead(t("how.r.eyebrow"), t("how.r.title"), t("how.r.lead")) +
        '<div class="rais">' + rai + "</div>" +
        '<article class="card card--flat lim" data-reveal><h3 class="mono-label">' + t("how.lim.t") + "</h3>" + listHtml("how.lim") + "</article>") +

      section("cream", lhead(t("how.faq.eyebrow"), t("how.faq.title")) + faqHtml());

    $$(".faq__q", app).forEach(function (b) {
      b.addEventListener("click", function () {
        var i = b.getAttribute("data-i"), open = b.getAttribute("aria-expanded") !== "true";
        b.setAttribute("aria-expanded", String(open));
        b.closest(".faq__item").classList.toggle("is-open", open);
        faqOpen[i] = open;
      });
    });
  }

  /* ---- Dashboard + stock page helpers ---- */

  /** Today's date in the current language (Bangla digits and month names when lang is bn). */
  function fmtDate(d) {
    try { return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d); }
    catch (e) { return ""; }
  }

  /** Stocks whose code or name (English or Bangla) contains q. Empty q = all. Code-prefix matches first. */
  function matchStocks(q) {
    q = q.trim().toLowerCase();
    var hits = D.stocks.filter(function (s) {
      return !q || s.id.toLowerCase().indexOf(q) > -1 || T.en["data." + s.id].name.toLowerCase().indexOf(q) > -1 || T.bn["data." + s.id].name.toLowerCase().indexOf(q) > -1;
    });
    return q ? hits.sort(function (a, b) { return (b.id.toLowerCase().indexOf(q) === 0) - (a.id.toLowerCase().indexOf(q) === 0); }) : hits;
  }

  /** Small decorative price line (aria-hidden: the row text carries the meaning). Coloured by risk level. */
  function miniSpark(vals, level) {
    var w = 120, h = 36, n = vals.length, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), i, pts = [];
    for (i = 0; i < n; i++) pts.push(((i / (n - 1)) * w).toFixed(1) + " " + (h - 4 - ((vals[i] - mn) / (mx - mn || 1)) * (h - 8)).toFixed(1));
    var line = "M" + pts.join("L"), end = pts[n - 1].split(" ");
    return '<svg class="msp msp--' + level + '" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false">' +
      '<path class="msp__area" d="' + line + "L" + w + " " + h + "L0 " + h + 'Z"/><path class="msp__line" pathLength="1" d="' + line + '"/><circle class="msp__dot" cx="' + end[0] + '" cy="' + end[1] + '" r="3"/></svg>';
  }

  var REASON_ICONS = {
    price: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
    volume: '<path d="M5 20V12M12 20V5M19 20V9"/>',
    float: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/>',
    earn: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h4"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'
  };
  function reasonIcon(k) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (REASON_ICONS[k] || REASON_ICONS.ok) + "</svg>";
  }
  var STAR = '<svg class="star" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';

  /** Friendly empty-state lantern (decorative). */
  function lanternArt() {
    return '<svg class="lantern-art" viewBox="0 0 120 150" aria-hidden="true" focusable="false"><defs>' +
      '<radialGradient id="la-glow" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#ffdf8a" stop-opacity="0.85"/><stop offset="1" stop-color="#ffdf8a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="la-fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e8b98a"/><stop offset="1" stop-color="#f5c451"/></linearGradient></defs>' +
      '<circle cx="60" cy="82" r="58" fill="url(#la-glow)"/>' +
      '<path d="M60 6v15" stroke="#15110d" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="46" y="21" width="28" height="9" rx="4.5" fill="#15110d"/>' +
      '<path d="M60 30c26 0 41 20 41 44s-15 38-41 38S19 98 19 74s15-44 41-44z" fill="#15110d"/>' +
      '<path d="M60 40c18 0 30 15 30 34s-12 28-30 28-30-9-30-28 12-34 30-34z" fill="url(#la-fl)"/>' +
      '<circle cx="51" cy="70" r="2.6" fill="#15110d"/><circle cx="69" cy="70" r="2.6" fill="#15110d"/><path d="M51 81q9 8 18 0" stroke="#15110d" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
      '<rect x="47" y="112" width="26" height="7" rx="3.5" fill="#15110d"/><path d="M54 120v14M60 120v18M66 120v14" stroke="#15110d" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  }

  function saveWatch() { storeSet(WL_KEY, JSON.stringify(Object.keys(watch).filter(function (k) { return watch[k]; }))); }

  /* #/app — Market dashboard */
  function dashboard() {
    var now = new Date(), h = now.getHours();
    var greet = t(h < 12 ? "dash.greet.m" : h < 17 ? "dash.greet.a" : "dash.greet.e");
    var iso = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
    var sorted = D.stocks.slice().sort(function (a, b) { return b.score - a.score; });
    var nHigh = D.stocks.filter(function (s) { return s.level === "high"; }).length;
    var nMid = D.stocks.filter(function (s) { return s.level === "mid"; }).length;

    var heat = D.stocks.map(function (s) {
      var lv = t("lv." + s.level);
      return '<a class="heat__tile heat__tile--' + s.level + '" href="#/stock/' + s.id + '" data-reveal aria-label="' + esc(t("heat.aria", { id: s.id, lv: lv, n: num(s.score) })) + '">' +
        '<span class="heat__code">' + s.id + '</span><span class="heat__score">' + num(s.score) + '</span><span class="heat__lv">' + lv + "</span></a>";
    }).join("");

    function tile(label, v, sub, cls) {
      return '<div class="stat stat--tile" data-reveal><span class="card__label">' + label + '</span><span class="stat__value ' + cls + '" data-countup="' + v + '">' + num(v) + '</span><span class="stat__label">' + sub + "</span></div>";
    }

    var rows = sorted.map(function (s) {
      var m = sd(s.id);
      return '<a class="rrow" href="#/stock/' + s.id + '" data-reveal><span class="rrow__id"><b>' + s.id + '</b><span class="rrow__name">' + esc(m.name) + '</span><span class="rrow__cat">' +
        t("stock.cat") + " " + esc(m.cat) + '</span></span><span class="rrow__spark">' + miniSpark(s.price.slice(-30), s.level) +
        '<span class="rrow__cap">' + t("list.spark") + '</span></span><span class="rrow__score"><b>' + num(s.score) + "</b><small>/" + num(100) + "</small></span>" + badge(s.level) + "</a>";
    }).join("");

    page(
      '<header class="dash-head"><div class="dash-head__main"><p class="eyebrow" data-reveal>' + eyebrowHtml(t("dash.eyebrow")) + '</p><h1 data-split>' + accent(t("dash.hello", { g: greet })) + '</h1><p class="lead" data-reveal>' + t("dash.lead") + "</p></div>" +
      '<time class="datepill" datetime="' + iso + '" data-reveal>' + esc(fmtDate(now)) + "</time></header>" +

      '<form class="search search--lg" role="search" id="sf" data-reveal><div class="combo">' +
      '<input class="input" id="q" type="text" role="combobox" aria-expanded="false" aria-controls="sl" aria-autocomplete="list" aria-haspopup="listbox" aria-describedby="qh" placeholder="' + esc(t("search.ph")) + '" aria-label="' + esc(t("search.aria")) + '" autocomplete="off" spellcheck="false">' +
      '<ul class="sugg" id="sl" role="listbox" aria-label="' + esc(t("search.sugg")) + '" hidden></ul><p class="sr-only" id="qh">' + t("search.hint") + "</p></div>" +
      '<button class="btn btn--plain" type="submit">' + t("search.btn") + "</button></form>" +

      '<section class="dash-block" aria-labelledby="heat-h"><h2 class="card__label" id="heat-h" data-reveal>' + t("heat.title") + '</h2><p class="note" data-reveal>' + t("heat.sub") + '</p><div class="heat">' + heat + "</div></section>" +

      '<div class="dash-stats">' + tile(t("st.mon"), D.stocks.length, t("st.mon.s"), "") + tile(t("st.high"), nHigh, t("st.high.s"), "stat__value--high") + tile(t("st.mid"), nMid, t("st.mid.s"), "stat__value--mid") + "</div>" +

      '<div class="dash-grid"><section class="card card--flat" data-reveal aria-labelledby="rl-h"><h2 class="card__label" id="rl-h">' + t("list.title") + '</h2><div class="rlist" id="lst">' + rows + "</div>" +
      '<p class="note legend-note">' + t("levels") + " " + badge("low") + " " + badge("mid") + " " + badge("high") + "</p></section>" +
      '<aside class="card card--flat" data-reveal aria-labelledby="wl-h"><h2 class="card__label" id="wl-h">' + t("wlc.title") + '</h2><div id="wlc"></div><p class="note">' + t("wlc.note") + "</p></aside></div>"
    );

    /* ---- Watchlist card ---- */
    function renderWatch() {
      var ids = Object.keys(watch).filter(function (k) { return watch[k] && byId(k); }), el = $("#wlc");
      if (!ids.length) {
        el.innerHTML = '<div class="empty">' + lanternArt() + "<h3>" + t("wlc.empty.h") + "</h3><p>" + t("wlc.empty.p") + '</p><button class="btn btn--plain" type="button" id="wl-find">' + t("wlc.browse") + "</button></div>";
        $("#wl-find").addEventListener("click", function () { $("#q").focus(); });
        return;
      }
      el.innerHTML = '<div class="wlist">' + ids.map(function (id) {
        var s = byId(id);
        return '<div class="wrow"><a class="wrow__link" href="#/stock/' + id + '"><b>' + id + "</b><span>" + esc(sd(id).name) + "</span></a>" + badge(s.level) +
          '<button class="wrow__x" type="button" data-id="' + id + '" aria-label="' + esc(t("wlc.remove", { id: id })) + '"><span aria-hidden="true">×</span></button></div>';
      }).join("") + "</div>";
    }
    renderWatch();
    $("#wlc").addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".wrow__x") : null;
      if (!b) return;
      delete watch[b.getAttribute("data-id")];
      saveWatch(); renderWatch();
    });

    /* ---- Search with live suggestions (combobox: ↑ ↓ Enter Esc) ---- */
    var q = $("#q"), list = $("#sl"), active = -1, shown = [];
    function setActive(i) {
      active = i;
      $$("li[role=option]", list).forEach(function (li, k) {
        li.setAttribute("aria-selected", String(k === i));
        if (k === i) li.scrollIntoView({ block: "nearest" });
      });
      if (i >= 0) q.setAttribute("aria-activedescendant", "opt-" + shown[i].id); else q.removeAttribute("aria-activedescendant");
    }
    function close() { list.hidden = true; q.setAttribute("aria-expanded", "false"); setActive(-1); }
    function open(note) {
      shown = matchStocks(q.value);
      list.innerHTML = shown.length ? shown.map(function (s) {
        return '<li role="option" id="opt-' + s.id + '" aria-selected="false" data-id="' + s.id + '"><b class="sugg__code">' + s.id + '</b><span class="sugg__name">' + esc(sd(s.id).name) + "</span>" + badge(s.level) + "</li>";
      }).join("") : '<li class="sugg__none" role="presentation">' + t("search.none", { q: esc(q.value.trim().toUpperCase()) }) + "</li>";
      list.hidden = false; q.setAttribute("aria-expanded", "true"); active = -1; q.removeAttribute("aria-activedescendant");
    }
    function go(id) { close(); location.hash = "#/stock/" + id; }
    q.addEventListener("input", function () { open(); });
    q.addEventListener("focus", function () { open(); });
    q.addEventListener("blur", close);
    q.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "ArrowDown" || k === "ArrowUp") {
        e.preventDefault();
        if (list.hidden) open();
        if (!shown.length) return;
        setActive(k === "ArrowDown" ? (active + 1) % shown.length : (active <= 0 ? shown.length - 1 : active - 1));
      } else if (k === "Escape") {
        if (!list.hidden) { e.preventDefault(); close(); }
      } else if (k === "Enter" && active >= 0) {
        e.preventDefault(); go(shown[active].id);
      }
    });
    list.addEventListener("mousedown", function (e) { e.preventDefault(); }); // keep focus in the input
    list.addEventListener("click", function (e) {
      var li = e.target.closest ? e.target.closest("li[data-id]") : null;
      if (li) go(li.getAttribute("data-id"));
    });
    $("#sf").addEventListener("submit", function (e) {
      e.preventDefault();
      if (!q.value.trim()) return;
      var hit = matchStocks(q.value)[0];
      if (hit) go(hit.id); else open();
    });
  }

  /* #/stock/:id — Stock risk page */
  function stockPage(id) {
    var s = byId(id), m = sd(id), anim = !silentRender && !reduced();
    var kinds = s.rk || [];
    var why = m.reasons.map(function (r, i) {
      var k = kinds[i] || "ok";
      return '<li style="--i:' + i + '"><span class="ric ric--' + k + '">' + reasonIcon(k) + '<span class="sr-only">' + t("rk." + k) + ": </span></span><span>" + esc(r) + "</span></li>";
    }).join("");

    // "Similar past pattern": numbers come from the fictional Time Machine event
    var hs = D.history, alertDay = 0, i;
    for (i = 0; i < hs.risk.length; i++) if (hs.risk[i] >= 60) { alertDay = i; break; }
    var top = Math.max.apply(null, hs.price), low = Math.min.apply(null, hs.price.slice(alertDay));
    var drop = Math.round((1 - low / top) * 100);

    var isOn = !!watch[id];
    var chips = [30, 60, 90].map(function (n) {
      return '<button class="chip range-chip" type="button" data-r="' + n + '" aria-pressed="' + (stockRange === n) + '">' + t("range." + n) + "</button>";
    }).join("");

    page(
      '<a class="back-link" href="#/app">' + t("back") + "</a>" +
      '<section class="card card--flat shero" data-reveal><div class="shero__main"><p class="eyebrow">' + eyebrowHtml(t("stock.eyebrow")) + "</p>" +
      '<div class="shero__title"><span class="code-chip">' + s.id + '</span><h1 class="stock-title">' + esc(m.name) + "</h1></div>" +
      '<dl class="facts"><div><dt>' + t("stock.cat") + "</dt><dd>" + esc(m.cat) + "</dd></div><div><dt>" + t("stock.float") + "</dt><dd>" + num(s.float) + "%</dd></div><div><dt>" + t("stock.eps") + "</dt><dd>" + esc(m.eps) + "</dd></div></dl></div>" +
      '<button class="btn btn--plain btn--star" id="wl" type="button" aria-pressed="' + isOn + '">' + STAR + '<span id="wl-t">' + t(isOn ? "wl.on" : "wl.add") + "</span></button></section>" +

      '<div class="stock-grid"><section class="card card--flat" data-reveal aria-labelledby="pv-h"><div class="card__bar"><h2 class="card__label" id="pv-h">' + t("stock.pv") + '</h2><div class="chips" role="group" aria-label="' + esc(t("range.aria")) + '">' + chips + "</div></div>" +
      '<div class="chartwrap" id="cw" tabindex="0" role="group" aria-label="' + esc(t("chart.kbd", { name: m.name })) + '"><div class="chart-host" id="cs"></div><div class="ctip" hidden></div><div class="chart-live sr-only" aria-live="polite"></div></div>' +
      '<p class="note">' + t("stock.legend") + '</p><p class="note">' + t("chart.hint") + "</p></section>" +

      '<aside class="card card--flat risk-panel" data-reveal aria-labelledby="rs-h"><h2 class="card__label" id="rs-h">' + t("score.title") + "</h2>" + semiGauge(s.score, anim) +
      '<div class="sg-read"><span class="score" id="sc">' + num(s.score) + "</span><small> / " + num(100) + "</small></div>" +
      '<div class="sg-badge">' + badge(s.level, "badge--lg") + "</div>" +
      '<h2 class="card__label why-h">' + t("why.title") + '</h2><ul class="reasons' + (anim ? " reasons--anim reasons--wait" : "") + '" id="rs">' + why + "</ul></aside></div>" +

      '<div class="stock-grid stock-grid--b"><section class="card card--flat sim" data-reveal aria-labelledby="sim-h"><div class="card__bar"><h2 class="card__label" id="sim-h">' + t("sim.title") + '</h2><span class="tag">' + t("sim.tag") + "</span></div>" +
      '<div class="sim__body"><div class="sim__spark">' + miniSpark(hs.price, "high") + "</div><div><p>" + (s.level === "low" ? t("sim.lo") : t("sim.hi", { drop: num(drop) })) + '</p><a class="btn btn--plain" href="#/time-machine">' + t("sim.cta") + '</a></div></div><p class="note">' + t("sim.note") + "</p></section>" +
      '<aside class="card card--flat" data-reveal aria-labelledby="al-h"><h2 class="card__label" id="al-h">' + t("al.title") + '</h2><p>' + t("al.lead") + '</p><div class="ctrl"><button class="btn btn--plain" id="em" type="button">' + t("em.btn") + "</button></div>" +
      '<p class="note" id="msg" role="status"></p><div class="callout">' + t("remember") + "</div></aside></div>"
    );

    /* chart: draws itself on load (waits until visible), re-draws on range change */
    var cw = $("#cw"), cs = $("#cs"), st = { g: null };
    function draw(animate) {
      var o = { range: stockRange, h: 300, hover: true, animate: animate, label: t("stock.chartLabel", { name: m.name, n: num(stockRange) }) };
      cs.innerHTML = chart(s, undefined, o);
      st.g = chartGeom(s, undefined, o);
      if (animate && !reduced()) {
        var sv = $("svg.chart", cs);
        sv.classList.add("chart--wait");
        onceVisible(cw, function () { sv.classList.remove("chart--wait"); });
      }
    }
    draw(anim);
    var hover = chartHover(cw, function () { return st; });
    $$(".range-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        stockRange = +b.getAttribute("data-r");
        $$(".range-chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
        hover.hide();
        draw(true);
      });
    });

    /* risk panel: number counts up while the needle sweeps; reasons appear one by one */
    var sc = $("#sc"), sgEl = $(".sg", app), rs = $("#rs");
    if (anim) {
      sc.textContent = num(0);
      onceVisible(sgEl, function () {
        countUp(sc, s.score, { duration: 1600 });
        sweepNeedle(sgEl, s.score, 1600);
        rs.classList.remove("reasons--wait");
      });
    }

    var wl = $("#wl"), msg = $("#msg");
    wl.addEventListener("click", function () {
      watch[id] = !watch[id];
      saveWatch();
      wl.setAttribute("aria-pressed", String(!!watch[id]));
      $("#wl-t").textContent = t(watch[id] ? "wl.on" : "wl.add");
      msg.textContent = t(watch[id] ? "wl.msgOn" : "wl.msgOff");
    });
    $("#em").addEventListener("click", function () { msg.textContent = t("em.msg"); });
  }

  /* #/time-machine — cinematic replay of the fictional sample event (the one dark scene).
     Single requestAnimationFrame loop drives: day stepping (× speed), the signal hold, and the risk tween.
     Everything it starts (frame loop, timers, key/resize listeners) is stopped by tmCleanup() when the route changes. */
  var TM_START = 19, TM_STEP_MS = 230, TM_HOLD_MS = 800;
  var tm = { day: TM_START, speed: 1, playing: false, fired: false, wasPlaying: false }; // kept across language switches

  function timeMachine() {
    if (!silentRender) tm.speed = 1; // speed is never persisted: every fresh visit starts at 1×
    var s = D.history, last = s.price.length - 1, i;
    var alertDay = last, peak = 0;
    for (i = 0; i < s.risk.length; i++) if (s.risk[i] >= 60) { alertDay = i; break; }
    for (i = 1; i <= last; i++) if (s.price[i] > s.price[peak]) peak = i;
    var low = peak;
    for (i = peak; i <= last; i++) if (s.price[i] < s.price[low]) low = i;
    // Result-card numbers, all computed from the data
    // Prices are rounded to 1 decimal first and the fall is computed from those rounded values, so the card checks out by hand.
    function r1(x) { return Math.round(x * 10) / 10; }
    var R = { sig: r1(s.price[alertDay]), peak: r1(s.price[peak]), low: r1(s.price[low]), warn: Math.max(0, peak - alertDay) };
    R.fall = (1 - R.low / R.peak) * 100;
    function dayN(i) { return num(i + 1); } // shown days are 1-based
    function volRatio(d) {
      var a = 0, n = 0, j;
      for (j = Math.max(0, d - 20); j < d; j++) { a += s.vol[j]; n++; }
      return n ? s.vol[d] / (a / n) : 1;
    }

    var speeds = [1, 2, 4];
    var ms = [
      { k: "tm.ms1", when: t("tm.ms1.w", { a: dayN(TM_START), b: dayN(Math.max(TM_START, alertDay - 1)) }) },
      { k: "tm.ms2", when: t("tm.ms2.w", { d: dayN(alertDay) }) },
      { k: "tm.ms3", when: t("tm.ms3.w", { d: dayN(peak) }) }
    ];
    var sigPct = ((alertDay - TM_START) / (last - TM_START)) * 100;

    app.innerHTML = section("ink",
      '<header class="section-head tm-head">' +
        '<p class="eyebrow" data-reveal>' + eyebrowHtml(t("tm.eyebrow")) + "</p>" +
        '<h1 class="section-title" data-split>' + accent(t("tm.title")) + "</h1>" +
        '<p class="lead" data-reveal>' + t("tm.lead") + "</p>" +
        '<p class="tm-label" data-reveal><i aria-hidden="true"></i>' + t("tm.label") + "</p></header>" +
      '<div class="tm-grid">' +
        '<section class="card tm-stage" data-reveal>' +
          '<div class="tm-chartwrap"><div id="tmc"></div><span class="tm-ring" id="tm-ring" aria-hidden="true"></span></div>' +
          '<div class="tm-ctrl">' +
            '<button class="btn btn--plain tm-play" id="tm-play" type="button"></button>' +
            '<button class="btn btn--ghost" id="tm-restart" type="button" aria-label="' + esc(t("tm.restart.aria")) + '">' + t("tm.restart") + "</button>" +
            '<div class="tm-speed" role="group" aria-label="' + esc(t("tm.speed.aria")) + '">' +
              speeds.map(function (n) {
                return '<button type="button" data-speed="' + n + '" aria-pressed="' + (tm.speed === n) + '" aria-label="' + esc(t("tm.speed.chip", { n: num(n) })) + '">' + num(n) + "×</button>";
              }).join("") + "</div></div>" +
          '<div class="tm-scrub"><input id="tm-day" type="range" min="' + TM_START + '" max="' + last + '" step="1" value="' + tm.day + '" aria-label="' + esc(t("tm.scrub.aria")) + '">' +
            '<div class="tm-ticks" aria-hidden="true"><span class="t0">' + t("tm.tick.day", { d: dayN(TM_START) }) + '</span><span class="ts" style="left:' + sigPct.toFixed(1) + '%">' +
            t("tm.tick.sig", { d: dayN(alertDay) }) + '</span><span class="t1">' + t("tm.tick.day", { d: dayN(last) }) + "</span></div></div>" +
          '<p class="note tm-hint">' + t("tm.hint") + "</p>" +
          '<ol class="tm-ms" aria-label="' + esc(t("tm.ms.aria")) + '">' +
            ms.map(function (m, k) {
              return '<li class="tm-ms__' + (k + 1) + '"><span class="tm-ms__when">' + m.when + "</span><b>" + t(m.k) + "</b><p>" + t(m.k + ".d") + "</p></li>";
            }).join("") + "</ol>" +
        "</section>" +
        '<aside class="card tm-panel" id="tm-panel" data-reveal aria-label="' + esc(t("tm.panel")) + '">' +
          '<h2 class="mono-label">' + t("tm.panel") + "</h2>" +
          '<div class="tm-metric"><span class="tm-k">' + t("tm.p.day") + '</span><span class="tm-v" id="tm-pday"></span></div>' +
          '<div class="tm-metric"><span class="tm-k">' + t("tm.p.price") + '</span><span class="tm-v" id="tm-pprice"></span></div>' +
          '<div class="tm-metric"><span class="tm-k">' + t("tm.p.vol") + '</span><span class="tm-v tm-v--sm" id="tm-pvol"></span></div>' +
          '<div class="tm-metric"><span class="tm-k">' + t("tm.p.risk") + '</span>' +
            '<div class="tm-riskrow"><div class="tm-readout" id="tm-prisk"></div><span id="tm-badge"></span></div>' +
            '<div id="tm-gauge">' + gauge(0) + "</div></div>" +
          '<p class="note tm-sample">' + t("tm.sample") + "</p>" +
        "</aside></div>" +
      '<section class="card tm-result" id="tm-res" aria-live="polite"></section>' +
      '<div class="tm-toast" id="tm-toast" role="status" aria-live="polite"></div>',
      spotlightHtml(), "tm"
    );

    var slider = $("#tm-day"), playBtn = $("#tm-play"), ring = $("#tm-ring"), panel = $("#tm-panel"),
        toast = $("#tm-toast"), res = $("#tm-res"), chartBox = $("#tmc"), badgeBox = $("#tm-badge"),
        gaugeEl = $(".gauge", $("#tm-gauge")), gaugeKnob = $("i", gaugeEl), msEls = $$(".tm-ms li", app);
    var raf = 0, lastTs = 0, nowTs = 0, acc = 0, holdUntil = 0, shown = s.risk[tm.day], target = shown, shownLevel = "", timers = [], narrow = window.innerWidth < 560;

    function later(fn, ms) { var id = setTimeout(function () { timers = timers.filter(function (x) { return x !== id; }); fn(); }, ms); timers.push(id); return id; }
    var toastTimer = 0, flashTimer = 0, ringTimer = 0;

    function syncPlay() {
      var key = tm.playing ? "pause" : tm.day >= last ? "replay" : "play";
      playBtn.textContent = t("tm." + key);
      playBtn.setAttribute("aria-label", t("tm." + key + ".aria"));
      playBtn.setAttribute("aria-pressed", String(tm.playing));
    }
    function kick() { if (!raf) { lastTs = 0; raf = requestAnimationFrame(loop); } }
    function pause() { tm.playing = false; syncPlay(); }
    function play() {
      if (tm.day >= last) setDay(TM_START);
      tm.playing = true; acc = 0; syncPlay(); kick();
    }

    function hideToast() { clearTimeout(toastTimer); toast.classList.remove("is-on"); }
    function fireSignal(hold) {
      toast.textContent = t("tm.toast", { d: dayN(alertDay), p: num(R.sig, 1) });
      toast.classList.add("is-on");
      clearTimeout(toastTimer); toastTimer = later(hideToast, 5000);
      ring.classList.remove("pulse"); void ring.offsetWidth; ring.classList.add("pulse");
      clearTimeout(ringTimer); ringTimer = later(function () { ring.classList.remove("pulse"); }, 3000);
      panel.classList.add("is-flash");
      clearTimeout(flashTimer); flashTimer = later(function () { panel.classList.remove("is-flash"); }, 1600);
      if (hold) holdUntil = (nowTs || performance.now()) + TM_HOLD_MS;
    }

    function drawChart() {
      var d = tm.day, H = narrow ? 300 : 330;
      var o = { marker: alertDay, animate: false, veil: true, h: H, xLabels: [t("tm.tick.day", { d: dayN(0) }), t("tm.tick.day", { d: dayN(last) })],
        label: t("tm.chartLabel") + ", " + t("tm.scrub.val", { d: dayN(d), n: num(last + 1) }) };
      chartBox.innerHTML = chart(s, d, o);
      if (d >= alertDay) {
        var g = chartGeom(s, d, o);
        ring.style.left = ((g.X(alertDay) / g.W) * 100).toFixed(2) + "%";
        ring.style.top = ((g.Y(g.pr[alertDay]) / g.H) * 100).toFixed(2) + "%";
        ring.classList.add("on");
      } else { ring.classList.remove("on", "pulse"); }
    }

    function paintRisk() {
      var v = Math.round(shown), lv = levelOf(v);
      $("#tm-prisk").innerHTML = num(v) + "<small> / " + num(100) + "</small>";
      gaugeKnob.style.left = "calc(" + shown.toFixed(1) + "% - 3px)";
      gaugeEl.setAttribute("aria-valuenow", v);
      if (lv !== shownLevel) { shownLevel = lv; badgeBox.innerHTML = badge(lv); }
    }

    function paintText() {
      var d = tm.day, st = d < alertDay ? 0 : d < peak ? 1 : 2;
      $("#tm-pday").innerHTML = num(d + 1) + "<small> / " + num(last + 1) + "</small>";
      $("#tm-pprice").innerHTML = num(s.price[d], 1) + " <small>" + t("tm.unit") + "</small>";
      $("#tm-pvol").textContent = t("tm.p.vol.v", { x: num(volRatio(d), 1) });
      slider.setAttribute("aria-valuetext", t("tm.scrub.val", { d: dayN(d), n: num(last + 1) }));
      msEls.forEach(function (li, k) {
        li.classList.toggle("is-done", k < st); li.classList.toggle("is-active", k === st);
        if (k === st) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      if (d >= last) {
        if (!res.firstChild) {
          res.innerHTML = '<h2>' + t("tm.res.title") + "</h2>" +
            '<div class="tm-stats">' +
              '<div class="tm-stat"><span class="tm-k">' + t("tm.res.signal") + "</span><b>" + num(R.sig, 1) + " " + t("tm.unit") + "</b><small>" + t("tm.res.day", { d: dayN(alertDay) }) + "</small></div>" +
              '<div class="tm-stat"><span class="tm-k">' + t("tm.res.peak") + "</span><b>" + num(R.peak, 1) + " " + t("tm.unit") + "</b><small>" + t("tm.res.day", { d: dayN(peak) }) + "</small></div>" +
              '<div class="tm-stat"><span class="tm-k">' + t("tm.res.low") + "</span><b>" + num(R.low, 1) + " " + t("tm.unit") + "</b><small>" + t("tm.res.day", { d: dayN(low) }) + "</small></div>" +
              '<div class="tm-stat tm-stat--hot"><span class="tm-k">' + t("tm.res.fall") + "</span><b>−" + num(R.fall, 1) + "%</b></div>" +
              '<div class="tm-stat tm-stat--hl"><span class="tm-k">' + t("tm.res.warn") + "</span><b>" + t("tm.res.days", { n: num(R.warn) }) + "</b></div></div>" +
            '<p class="lead">' + t("tm.res.sum", { s: dayN(alertDay), n: num(R.warn), p: dayN(peak), f: num(R.fall, 1) }) + "</p>" +
            '<button class="btn btn--plain" id="tm-again" type="button">' + t("tm.res.again") + "</button>";
          $("#tm-again").addEventListener("click", restart);
        }
      } else if (res.firstChild) res.innerHTML = "";
    }

    /** Move the playhead to day d. opts.hold: stepping during playback (the signal pauses the replay); opts.quiet: no signal effects. */
    function setDay(d, opts) {
      opts = opts || {};
      d = Math.max(TM_START, Math.min(last, d));
      tm.day = d; slider.value = d;
      if (d < alertDay) { if (tm.fired) { tm.fired = false; hideToast(); } } // scrubbing back re-arms the signal
      else if (!tm.fired) { tm.fired = true; if (!opts.quiet) fireSignal(opts.hold); }
      drawChart(); paintText();
      target = s.risk[d];
      if (reduced()) { shown = target; paintRisk(); } else kick();
      syncPlay();
    }

    function restart() {
      setDay(TM_START); pause(); holdUntil = 0;
      if (!reduced()) play();
    }

    function loop(ts) {
      raf = -1; nowTs = ts; // -1 = "inside a frame": setDay()'s kick() must not queue a second chain
      var dt = Math.min(100, lastTs ? ts - lastTs : 16); lastTs = ts;
      if (tm.playing && ts >= holdUntil) {
        acc += dt * tm.speed;
        while (acc >= TM_STEP_MS && tm.playing) {
          acc -= TM_STEP_MS;
          setDay(tm.day + 1, { hold: true });
          if (tm.day >= last) { pause(); break; }
          if (ts < holdUntil) { acc = 0; break; }
        }
      }
      var moving = Math.abs(target - shown) > 0.05;
      shown = moving ? shown + (target - shown) * (1 - Math.exp(-dt / 110)) : target;
      paintRisk();
      raf = (tm.playing || moving || ts < holdUntil) ? requestAnimationFrame(loop) : 0;
    }

    function userStep(delta) { pause(); setDay(tm.day + delta); }

    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var el = e.target && e.target.closest ? e.target : document.body;
      if (e.key === " " || e.code === "Space") {
        if (el.closest("button, a, select, textarea, input:not([type=range]), [contenteditable]")) return; // those handle Space themselves
        e.preventDefault(); if (tm.playing) pause(); else play();
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        if (el.closest("select, textarea, input, [contenteditable]")) return; // the slider steps by one day natively
        e.preventDefault(); userStep(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    function onResize() {
      var n = window.innerWidth < 560;
      if (n !== narrow) { narrow = n; drawChart(); }
    }

    playBtn.addEventListener("click", function () { if (tm.playing) pause(); else play(); });
    $("#tm-restart").addEventListener("click", restart);
    $$(".tm-speed button", app).forEach(function (b) {
      b.addEventListener("click", function () {
        tm.speed = +b.getAttribute("data-speed");
        $$(".tm-speed button", app).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      });
    });
    slider.addEventListener("input", function () { pause(); setDay(+slider.value); });
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);

    tmCleanup = function () {
      tm.wasPlaying = tm.playing; tm.playing = false;
      if (raf > 0) cancelAnimationFrame(raf); raf = 0;
      timers.forEach(clearTimeout); timers = [];
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      tmCleanup = null;
    };

    // Entering the page afresh starts at the beginning; a language switch keeps the position.
    if (!silentRender) { tm.day = TM_START; tm.fired = false; tm.wasPlaying = false; }
    shown = target = s.risk[tm.day];
    setDay(tm.day, { quiet: true });
    paintRisk();
    if (silentRender ? tm.wasPlaying : !reduced()) {
      if (silentRender) play(); else later(play, 700); // brief beat before the film starts
    }
  }

  /* #/brokerage — compliance console (tabs: Overview, Clients, Alerts, Reports).
     CSV is read with FileReader and parsed in the browser only; nothing is sent anywhere. */
  var BK_ICONS = {
    overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    clients: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-5.5 6-5.5s6 1.9 6 5.5M16 5.2a3.2 3.2 0 010 5.6M18 14.8c1.8.6 3 2.2 3 5.2"/>',
    alerts: '<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15zM10 21h4"/>',
    reports: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"/>'
  };
  var SEV_ICONS = {
    high: '<path d="M12 3.5L2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.1"/>',
    mid: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',
    low: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l3 3 5-6"/>'
  };
  var BK_TABS = ["overview", "clients", "alerts", "reports"];

  function bkSample() {
    return D.clients.map(function (c, i) { return { id: c.id, i: i, sample: true, stock: c.stock, exp: c.exposure, level: byId(c.stock).level }; });
  }
  function bkName(r) { return r.sample ? t("data.clients")[r.i] : r.name; }
  function bkPct(v) { return num(v, v % 1 ? 1 : 0) + "%"; }
  function sevIcon(l) { return '<span class="bk-ico bk-ico--' + l + '" aria-hidden="true">' + svgIcon(SEV_ICONS[l], 20) + "</span>"; }

  /** Minimal CSV parser: quoted fields, "" escapes, CRLF, BOM. Returns an array of rows (arrays of strings). */
  function parseCsv(text) {
    var rows = [], row = [], f = "", q = false, i, c;
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    function endRow() { row.push(f); f = ""; if (row.length > 1 || row[0].trim() !== "") rows.push(row); row = []; }
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      if (q) {
        if (c === '"') { if (text.charAt(i + 1) === '"') { f += '"'; i++; } else q = false; } else f += c;
      } else if (c === '"' && f === "") q = true;
      else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text.charAt(i + 1) === "\n") i++; endRow(); }
      else f += c;
    }
    if (f !== "" || row.length) endRow();
    return rows;
  }

  /** Remember a message (as translation keys, so it re-translates on language switch). */
  function bkMsg(type, lines, list) { bk.msg = { type: type, lines: lines, list: list || [] }; }
  function bkErr(key, vars, list) {
    var lines = [[key, vars || {}]];
    if (bk.data) lines.push(["bk.err.keep", {}]);
    bkMsg("err", lines, list);
  }

  function bkIngest(text, file) {
    var rows = parseCsv(text), need = ["client_id", "name", "stock", "exposure_pct"], ix = {}, miss = [], valid = [], errs = [], ids = {}, i, r, n, id, nm, st, raw, ex, head, fname = esc(file.slice(0, 40));
    if (!rows.length) return bkErr("bk.err.empty");
    head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    need.forEach(function (c) { var k = head.indexOf(c); if (k < 0) miss.push(c); else ix[c] = k; });
    if (miss.length) return bkErr("bk.err.header", { cols: miss.join(", ") });
    if (rows.length < 2) return bkErr("bk.err.norows");
    if (rows.length - 1 > BK_MAX) return bkErr("bk.err.many", { max: num(BK_MAX, 0, true) });
    for (i = 1; i < rows.length; i++) {
      r = rows[i]; n = num(i + 1); // row number as seen in a spreadsheet (header = row 1)
      id = (r[ix.client_id] || "").trim(); nm = (r[ix.name] || "").trim();
      st = (r[ix.stock] || "").trim().toUpperCase(); raw = (r[ix.exposure_pct] || "").trim();
      if (!id || !nm || !st || !raw) errs.push(["bk.e.missing", { n: n }]);
      else if (id.length > 24) errs.push(["bk.e.long", { n: n }]);
      else if (!byId(st)) errs.push(["bk.e.stock", { n: n, s: esc(st.slice(0, 16)) }]);
      else if (!/^\d+(\.\d+)?%?$/.test(raw)) errs.push(["bk.e.exp", { n: n }]);
      else {
        ex = parseFloat(raw);
        if (ex > 100) errs.push(["bk.e.range", { n: n }]);
        else { valid.push({ id: id, name: nm.slice(0, 40), stock: st, exp: Math.round(ex * 10) / 10, level: byId(st).level }); ids[id] = 1; }
      }
    }
    if (errs.length > 5) { n = errs.length - 5; errs = errs.slice(0, 5); errs.push(["bk.e.more", { n: num(n) }]); }
    if (!valid.length) return bkErr("bk.err.none", {}, errs);
    bk.data = valid; bk.src = "csv"; bk.file = file.slice(0, 40); bk.tab = "overview";
    var ok = ["bk.ok.csv", { n: num(valid.length), c: num(Object.keys(ids).length), f: fname }];
    if (errs.length) bkMsg("warn", [ok, ["bk.warn.skip", { n: num(rows.length - 1 - valid.length) }]], errs);
    else bkMsg("ok", [ok]);
  }

  function bkStats(rows) {
    var m = {}, c = { high: 0, mid: 0, low: 0 }, flagged = 0;
    rows.forEach(function (r) {
      if (!m[r.id] || BK_RANK[r.level] > BK_RANK[m[r.id]]) m[r.id] = r.level;
      if (r.level === "high") flagged++;
    });
    Object.keys(m).forEach(function (k) { c[m[k]]++; });
    return { clients: c.high + c.mid + c.low, c: c, flagged: flagged };
  }

  /** Alerts derived from the loaded portfolio and today's stock risk. */
  function bkAlerts(rows) {
    var out = [], seen = {};
    rows.forEach(function (r) { seen[r.stock] = (seen[r.stock] || 0) + 1; });
    D.stocks.forEach(function (s) {
      if (seen[s.id] && s.level !== "low") out.push({ level: s.level, k: 1, ex: 100, text: t("bk.al.stock", { id: s.id, lv: t("lv." + s.level), sc: num(s.score), n: num(seen[s.id]) }) });
    });
    rows.forEach(function (r) {
      if (r.level !== "low" && r.exp >= 25) out.push({ level: r.level, k: 2, ex: r.exp, text: t("bk.al.hold", { c: esc(bkName(r)), x: bkPct(r.exp).replace("%", ""), id: r.stock, lv: t("lv." + r.level) }) });
    });
    out.sort(function (a, b) { return BK_RANK[b.level] - BK_RANK[a.level] || a.k - b.k || b.ex - a.ex; });
    return out.slice(0, 12);
  }

  function feedHtml(list) {
    if (!list.length) return '<p class="note">' + t("bk.al.empty") + "</p>";
    return '<ul class="bk-feed">' + list.map(function (a, i) {
      return '<li class="bk-alert bk-alert--' + a.level + '" style="--i:' + i + '">' + sevIcon(a.level) +
        '<div class="bk-alert__body"><div class="bk-alert__t">' + a.text + '</div><div class="bk-alert__m">' + t("bk.al.today") + " · " + t("bk.al.k" + a.k) + "</div></div>" + badge(a.level) + "</li>";
    }).join("") + "</ul>";
  }

  function donutHtml(st) {
    var segs = "", acc = 0, total = st.clients;
    if (!total) segs = '<circle class="bk-seg bk-seg--none" cx="70" cy="70" r="52" pathLength="100"/>';
    else ["high", "mid", "low"].forEach(function (l) {
      if (!st.c[l]) return;
      var p = st.c[l] / total * 100, len = p === 100 ? 100 : Math.max(p - 1.2, 0.5);
      segs += '<circle class="bk-seg bk-seg--' + l + '" cx="70" cy="70" r="52" pathLength="100" stroke-dasharray="' + len.toFixed(2) + ' 100" stroke-dashoffset="' + (-acc).toFixed(2) + '"/>';
      acc += p;
    });
    var label = t("bk.donut.aria", { h: num(st.c.high), m: num(st.c.mid), l: num(st.c.low) });
    return '<div class="bk-donut"><svg viewBox="0 0 140 140" width="168" height="168" role="img" aria-label="' + esc(label) + '" focusable="false"><g transform="rotate(-90 70 70)">' + segs + "</g>" +
      '<text x="70" y="68" text-anchor="middle" class="bk-donut__n">' + num(total) + '</text><text x="70" y="88" text-anchor="middle" class="bk-donut__l">' + t("bk.donut.c") + "</text></svg>" +
      '<ul class="bk-legend">' + ["high", "mid", "low"].map(function (l) {
        return '<li><i class="bk-sw bk-sw--' + l + '" aria-hidden="true"></i><span>' + t("lv." + l) + "</span><b>" + num(st.c[l]) + "</b></li>";
      }).join("") + "</ul></div>";
  }

  /* ---- Clients table (filter, search, sort); repainted in place so the search box keeps focus ---- */
  function bkView() {
    var rows = bk.data || [], q = bk.q.trim().toLowerCase(), s = bk.sort;
    var list = rows.filter(function (r) {
      return (bk.flt === "all" || r.level === bk.flt) && (!q || (r.id + " " + bkName(r) + " " + r.stock).toLowerCase().indexOf(q) > -1);
    });
    list.sort(function (a, b) {
      var x, y, c;
      if (s.k === "id") { x = a.id; y = b.id; }
      else if (s.k === "name") { x = bkName(a).toLowerCase(); y = bkName(b).toLowerCase(); }
      else if (s.k === "stock") { x = a.stock; y = b.stock; }
      else if (s.k === "exp") { x = a.exp; y = b.exp; }
      else { x = BK_RANK[a.level]; y = BK_RANK[b.level]; }
      c = x < y ? -1 : x > y ? 1 : 0;
      if (!c && s.k === "level") c = a.exp - b.exp;
      if (!c) c = a.id < b.id ? -1 : 1;
      return c * s.d;
    });
    return { list: list, total: rows.length };
  }

  function bkPaintTable() {
    var tb = $("#bk-tbody");
    if (!tb) return;
    var v = bkView();
    tb.innerHTML = v.list.length ? v.list.map(function (r) {
      return '<tr class="' + (r.level === "high" ? "is-high" : "") + '"><td>' + esc(r.id) + "</td><td>" + esc(bkName(r)) + '</td><td><a href="#/stock/' + r.stock + '">' + r.stock + '</a></td><td class="bk-num">' + bkPct(r.exp) + "</td><td>" + badge(r.level) + "</td></tr>";
    }).join("") : '<tr><td colspan="5" class="note">' + t(bk.data ? "bk.nomatch" : "bk.empty") + "</td></tr>";
    $$("#bk-thead th").forEach(function (th) {
      var k = th.getAttribute("data-k");
      th.setAttribute("aria-sort", bk.sort.k === k ? (bk.sort.d > 0 ? "ascending" : "descending") : "none");
    });
    $$("#bk-chips .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-f") === bk.flt)); });
    $("#bk-count").textContent = bk.data ? t("bk.count", { a: num(v.list.length), b: num(v.total) }) : "";
  }

  function bkReportHtml() {
    if (!bk.data) return '<p class="note">' + t("bk.rp.empty") + "</p>";
    var st = bkStats(bk.data), al = bkAlerts(bk.data);
    var review = bk.data.filter(function (r) { return r.level !== "low"; }).sort(function (a, b) { return BK_RANK[b.level] - BK_RANK[a.level] || b.exp - a.exp; }).slice(0, 20);
    var src = bk.src === "csv" ? t("bk.src.csv", { f: esc(bk.file) }) : t("bk.src.sample");
    function kv(k, v) { return "<tr><th scope=\"row\">" + t(k) + "</th><td>" + num(v) + "</td></tr>"; }
    return '<article class="report" id="bk-report"><p class="mono-label">Fanush · ' + t("bk.firm") + "</p><h3>" + t("bk.rp.h") + "</h3>" +
      '<p class="report__meta">' + t("bk.rp.date", { d: fmtDate(new Date()) }) + " · " + src + "</p>" +
      "<h4>" + t("bk.rp.sum") + "</h4><table>" + kv("bk.k1", st.clients) + kv("bk.k2", st.c.high) + kv("bk.k3", st.flagged) + kv("bk.k4", al.length) + "</table>" +
      "<h4>" + t("bk.rp.break") + '</h4><table><thead><tr><th scope="col">' + t("bk.rp.level") + '</th><th scope="col">' + t("bk.rp.n") + "</th></tr></thead><tbody>" +
      ["high", "mid", "low"].map(function (l) { return "<tr><td>" + t("lv." + l) + "</td><td>" + num(st.c[l]) + "</td></tr>"; }).join("") + "</tbody></table>" +
      "<h4>" + t("bk.rp.top") + "</h4>" + (review.length ? '<table><thead><tr><th scope="col">' + t("th.id") + '</th><th scope="col">' + t("th.name") + '</th><th scope="col">' + t("th.stock") + '</th><th scope="col">' + t("th.exp") + '</th><th scope="col">' + t("th.risk") + "</th></tr></thead><tbody>" +
        review.map(function (r) { return "<tr><td>" + esc(r.id) + "</td><td>" + esc(bkName(r)) + "</td><td>" + r.stock + "</td><td>" + bkPct(r.exp) + "</td><td>" + t("lv." + r.level) + "</td></tr>"; }).join("") + "</tbody></table>" : "<p>" + t("bk.rp.none") + "</p>") +
      "<h4>" + t("bk.rp.alerts") + "</h4>" + (al.length ? "<ul>" + al.map(function (a) { return "<li><strong>" + t("lv." + a.level) + ".</strong> " + a.text + "</li>"; }).join("") + "</ul>" : "<p>" + t("bk.rp.none") + "</p>") +
      '<p class="report__foot">' + t("bk.rp.foot") + "</p></article>";
  }

  function bkMsgHtml() {
    var m = bk.msg;
    if (!m) return "";
    return '<div class="bk-msg bk-msg--' + m.type + '" id="bk-msg" role="' + (m.type === "err" ? "alert" : "status") + '" tabindex="-1">' +
      m.lines.map(function (l, i) { return "<p" + (i === 0 ? ' class="bk-msg__h"' : "") + ">" + t(l[0], l[1]) + "</p>"; }).join("") +
      (m.list.length ? "<ul>" + m.list.map(function (l) { return "<li>" + t(l[0], l[1]) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
  }

  function bkSelectTab(id, focus) {
    bk.tab = id;
    $$(".bk__tab").forEach(function (b) {
      var on = b.getAttribute("data-t") === id;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    $$(".bk__panel").forEach(function (p) {
      var on = p.id === "bk-p-" + id;
      p.hidden = !on;
      if (on) startCounters(p);
    });
  }

  /** Reports tab -> browser print dialog; a print stylesheet shows only the report ("Save as PDF" to download). */
  function bkPrint() {
    bkSelectTab("reports", false);
    if (bk.data) setTimeout(function () { window.print(); }, 80);
  }

  function bkRefresh(focusMsg) {
    render({ silent: true });
    var m = focusMsg && $("#bk-msg");
    if (m) m.focus();
  }

  function bkFile(file) {
    if (!file) return;
    if (!/\.csv$/i.test(file.name) && !/csv/i.test(file.type)) { bkErr("bk.err.type"); bkRefresh(true); return; }
    if (file.size > 1048576) { bkErr("bk.err.size"); bkRefresh(true); return; }
    var fr = new FileReader();
    fr.onload = function () { bkIngest(String(fr.result), file.name); bkRefresh(true); };
    fr.onerror = function () { bkErr("bk.err.read"); bkRefresh(true); };
    fr.readAsText(file);
  }

  function brokerage() {
    var has = !!bk.data, rows = bk.data || [], st = bkStats(rows), al = bkAlerts(rows);
    function kpi(v, key, cls) { return '<div class="bk-kpi' + (cls || "") + '"><span class="bk-kpi__v" data-countup="' + v + '">' + num(v) + '</span><span class="bk-kpi__l">' + t(key) + "</span></div>"; }
    var tabs = BK_TABS.map(function (id) {
      return '<button class="bk__tab" type="button" role="tab" id="bk-t-' + id + '" data-t="' + id + '" aria-controls="bk-p-' + id + '" aria-selected="' + (bk.tab === id) + '" tabindex="' + (bk.tab === id ? 0 : -1) + '">' +
        svgIcon(BK_ICONS[id], 20) + "<span>" + t("bk.tab." + id) + "</span>" + (id === "alerts" && al.length ? '<span class="n">' + num(al.length) + "</span>" : "") + "</button>";
    }).join("");
    function panel(id, html) { return '<section class="bk__panel" role="tabpanel" id="bk-p-' + id + '" aria-labelledby="bk-t-' + id + '" tabindex="0"' + (bk.tab === id ? "" : " hidden") + ">" + html + "</section>"; }
    var chips = ["all", "high", "mid", "low"].map(function (f) {
      var n = f === "all" ? rows.length : rows.filter(function (r) { return r.level === f; }).length;
      return '<button class="chip" type="button" data-f="' + f + '" aria-pressed="false">' + t(f === "all" ? "bk.f.all" : "lv." + f) + " · " + num(n) + "</button>";
    }).join("");
    var cols = [["id", "th.id"], ["name", "th.name"], ["stock", "th.stock"], ["exp", "th.exp"], ["level", "th.risk"]];

    var overview =
      '<div class="bk-card"><div class="bk-drop" id="bk-drop"><input class="bk-file" id="bk-file" type="file" accept=".csv,text/csv" aria-labelledby="bk-up-t" aria-describedby="bk-fmt bk-priv">' +
      '<div class="bk-drop__in"><span class="bk-drop__ico" aria-hidden="true">' + svgIcon(BK_ICONS.upload, 26) + '</span><div><strong id="bk-up-t">' + t("bk.up.title") + '</strong><span class="bk-drop__sub">' + t("bk.up.sub") + "</span></div></div></div>" +
      '<div class="bk-actions"><button class="btn" type="button" id="bk-sample">' + t("bk.up.sample") + "</button>" +
      (has ? '<button class="btn btn--ghost" type="button" id="bk-clear">' + t("bk.up.clear") + "</button>" : "") +
      '<span class="bk-src">' + (has ? t(bk.src === "csv" ? "bk.src.csv" : "bk.src.sample", { f: esc(bk.file) }) : t("bk.src.none")) + "</span></div>" +
      '<p class="note" id="bk-fmt">' + t("bk.up.fmt") + '</p><p class="bk-priv" id="bk-priv">' + svgIcon(BK_ICONS.lock, 18) + "<span>" + t("bk.up.priv") + "</span></p>" + bkMsgHtml() + "</div>" +
      '<div class="bk-kpis">' + kpi(st.clients, "bk.k1") + kpi(st.c.high, "bk.k2", " bk-kpi--high") + kpi(st.flagged, "bk.k3") + kpi(al.length, "bk.k4") + "</div>" +
      '<div class="bk-two"><div class="bk-card"><h2 class="bk-h2">' + t("bk.donut.t") + "</h2>" + donutHtml(st) + '<p class="note">' + t("bk.donut.note") + "</p></div>" +
      '<div class="bk-card"><div class="bk__h"><h2 class="bk-h2">' + t("bk.recent") + "</h2>" + (al.length > 3 ? '<button class="btn btn--ghost btn--sm" type="button" id="bk-all">' + t("bk.viewall") + "</button>" : "") + "</div>" + feedHtml(al.slice(0, 3)) + "</div></div>";

    var clients =
      '<div class="bk-card"><div class="bk__h"><h2 class="bk-h2">' + t("bk.cl.title") + "</h2></div>" +
      '<div class="bk-tools"><input class="input" id="bk-q" type="search" value="' + esc(bk.q) + '" placeholder="' + esc(t("bk.search.ph")) + '" aria-label="' + esc(t("bk.search")) + '" autocomplete="off">' +
      '<div class="bk-chips" id="bk-chips" role="group" aria-label="' + esc(t("bk.filter.aria")) + '">' + chips + "</div></div>" +
      '<div class="table-wrap"><table class="bk-table"><thead id="bk-thead"><tr>' + cols.map(function (c) {
        return '<th scope="col" data-k="' + c[0] + '" aria-sort="none"><button class="bk-sort" type="button" data-k="' + c[0] + '">' + t(c[1]) + "</button></th>";
      }).join("") + '</tr></thead><tbody id="bk-tbody"></tbody></table></div>' +
      '<p class="note" id="bk-count" role="status" aria-live="polite"></p></div>';

    var alerts = '<div class="bk-card"><div class="bk__h"><h2 class="bk-h2">' + t("bk.al.title") + "</h2></div>" + feedHtml(al) + '<p class="note">' + t("bk.al.note") + "</p></div>";

    var reports = '<div class="bk-card"><div class="bk__h bk-noprint"><h2 class="bk-h2">' + t("bk.rp.title") + '</h2><button class="btn" type="button" id="bk-print">' + t("bk.rp.btn") + '</button></div><p class="note bk-noprint">' + t("bk.rp.sub") + "</p>" + bkReportHtml() + "</div>";

    page(
      sectionHead(t("bk.eyebrow"), t("bk.title"), t("bk.lead")) +
      '<div class="bk" data-reveal><div class="bk__top"><div class="bk__firm"><span class="bk__mono" aria-hidden="true">SS</span><div><b>' + t("bk.firm") + "</b><small>" + t("bk.firm.tag") + '</small></div></div>' +
      '<div class="bk__top-r"><button class="btn btn--plain" type="button" id="bk-top-report">' + t("bk.top.report") + '</button><div class="bk__user"><span class="bk__ava" aria-hidden="true">CO</span><span class="bk__role">' + t("bk.officer") + "</span></div></div></div>" +
      '<div class="bk__body"><div class="bk__side" role="tablist" aria-orientation="vertical" id="bk-tabs" aria-label="' + esc(t("bk.nav.aria")) + '">' + tabs + "</div>" +
      '<div class="bk__main">' + panel("overview", overview) + panel("clients", clients) + panel("alerts", alerts) + panel("reports", reports) + "</div></div></div>"
    );

    bkPaintTable();

    $("#bk-tabs").addEventListener("click", function (e) { var b = e.target.closest(".bk__tab"); if (b) bkSelectTab(b.getAttribute("data-t"), false); });
    $("#bk-tabs").addEventListener("keydown", function (e) {
      var k = e.key, i = BK_TABS.indexOf(bk.tab), n = BK_TABS.length;
      if (k === "ArrowDown" || k === "ArrowRight") i = (i + 1) % n;
      else if (k === "ArrowUp" || k === "ArrowLeft") i = (i + n - 1) % n;
      else if (k === "Home") i = 0; else if (k === "End") i = n - 1; else return;
      e.preventDefault(); bkSelectTab(BK_TABS[i], true);
    });
    $("#bk-file").addEventListener("change", function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ""; bkFile(f); });
    var drop = $("#bk-drop");
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("is-over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("is-over"); }); });
    drop.addEventListener("drop", function (e) { bkFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
    $("#bk-sample").addEventListener("click", function () {
      bk.data = bkSample(); bk.src = "sample"; bk.file = "";
      bkMsg("ok", [["bk.ok.sample", { n: num(bk.data.length), c: num(bkStats(bk.data).clients) }]]);
      bkRefresh(true);
    });
    var clr = $("#bk-clear");
    if (clr) clr.addEventListener("click", function () { bk.data = null; bk.src = ""; bk.file = ""; bk.msg = null; bk.q = ""; bk.flt = "all"; bkRefresh(false); });
    var all = $("#bk-all");
    if (all) all.addEventListener("click", function () { bkSelectTab("alerts", true); });
    $("#bk-q").addEventListener("input", function (e) { bk.q = e.target.value; bkPaintTable(); });
    $("#bk-chips").addEventListener("click", function (e) { var c = e.target.closest(".chip"); if (c) { bk.flt = c.getAttribute("data-f"); bkPaintTable(); } });
    $("#bk-thead").addEventListener("click", function (e) {
      var b = e.target.closest(".bk-sort");
      if (!b) return;
      var k = b.getAttribute("data-k");
      bk.sort = bk.sort.k === k ? { k: k, d: -bk.sort.d } : { k: k, d: k === "level" || k === "exp" ? -1 : 1 };
      bkPaintTable();
    });
    $("#bk-top-report").addEventListener("click", bkPrint);
    $("#bk-print").addEventListener("click", bkPrint);
  }

  /* ======================================================================
     6. Router (hash) + page transition
        #/  #/app  #/stock/:id  #/time-machine  #/brokerage  #/how   (unknown → #/)
     ====================================================================== */
  var ROUTES = [
    { re: /^\/$/,               nav: "home",   title: "nav.home",   view: landing },
    { re: /^\/app$/,            nav: "app",    title: "nav.app",    view: dashboard },
    { re: /^\/stock\/([\w-]+)$/, nav: "app",   title: null,         view: function (m) { stockPage(m[1].toUpperCase()); }, guard: function (m) { return !!byId(m[1].toUpperCase()); } },
    { re: /^\/time-machine$/,   nav: "tm",     title: "nav.tm",     view: timeMachine },
    { re: /^\/brokerage$/,      nav: "broker", title: "nav.broker", view: brokerage },
    { re: /^\/how$/,            nav: "how",    title: "nav.how",    view: how }
  ];

  function currentPath() {
    var p = (location.hash || "").replace(/^#/, "").split("?")[0];
    if (p.length > 1) p = p.replace(/\/+$/, "");
    return p || "/";
  }

  function matchRoute(path) {
    for (var i = 0; i < ROUTES.length; i++) {
      var m = path.match(ROUTES[i].re);
      if (m && (!ROUTES[i].guard || ROUTES[i].guard(m))) return { r: ROUTES[i], m: m };
    }
    return null;
  }

  function cleanupView() {
    if (tmCleanup) tmCleanup();
    if (teaserTimer) { clearInterval(teaserTimer); teaserTimer = null; }
    if (teaserIO) { teaserIO.disconnect(); teaserIO = null; }
  }

  var firstRender = true, renderedPath = "";

  /** Render the screen for the current hash. `silent` = re-render in place (language switch). */
  function render(opts) {
    var silent = !!(opts && opts.silent);
    cleanupView();
    silentRender = silent;
    var hit = matchRoute(currentPath());
    if (!hit) { // unknown route → home, without adding a history entry
      try { history.replaceState(null, "", "#/"); } catch (e) { location.hash = "#/"; return; }
      hit = matchRoute("/");
    }
    hit.r.view(hit.m);

    // nav state + document title
    $$("#site-nav a").forEach(function (a) {
      if (a.getAttribute("data-nav") === hit.r.nav) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = hit.r.nav === "home" ? t("meta.title") : (hit.r.title ? t(hit.r.title) : hit.m[1].toUpperCase()) + " · Fanush ফানুস";

    if (!silent) {
      setMenu(false);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      Motion.jumpTop();
      // page transition: fade + slight rise (skipped by CSS under reduced motion)
      app.classList.remove("page-enter");
      void app.offsetWidth; // restart the animation
      app.classList.add("page-enter");
      if (!firstRender) app.focus({ preventScroll: true }); // move focus for keyboard / screen-reader users
    }
    firstRender = false;
    reveal(app, { instant: silent });
    // background scene: hero (landing) = full lanterns + price line; ink (Time Machine) = golden lanterns; app = few, at the edges
    document.body.setAttribute("data-scene", hit.r.nav === "home" ? "hero" : hit.r.nav === "tm" ? "ink" : "app");
    Bg.refresh(); // tone map + scene change with the page
    PriceLine.sync();
    Motion.onRoute();
    renderedPath = currentPath();
  }

  /* ======================================================================
     7. App shell: header scroll state, mobile menu, language toggle
     ====================================================================== */
  var header = $("#site-header"), menuBtn = $("#menu-btn");
  function isMenuOpen() { return header.classList.contains("is-open"); }
  function syncMenuLabel() { menuBtn.setAttribute("aria-label", t(isMenuOpen() ? "nav.menuClose" : "nav.menu")); }
  function setMenu(open) {
    header.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    syncMenuLabel();
  }

  function initShell() {
    function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 8); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    menuBtn.addEventListener("click", function () { setMenu(!isMenuOpen()); });
    $("#site-nav").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isMenuOpen()) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) { if (isMenuOpen() && !header.contains(e.target)) setMenu(false); });
    var wide = window.matchMedia("(min-width: 881px)");
    var onWide = function (e) { if (e.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);

    $("#lang-toggle").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-lang]");
      if (b) setLang(b.getAttribute("data-lang"));
    });
  }

  /* ======================================================================
     8. Lantern background canvas
        ~23 lanterns in 3 depth layers (size / blur / speed / parallax differ),
        tiny floating dots and a soft peach/mint glow. On the light (cream) sections the
        lanterns are drawn dark-ink with a ember + gold glow; over warm-black "ink"
        sections they are drawn gold. Pre-rendered sprites keep per-frame work to a few
        drawImage calls. Pauses when the tab is hidden; one static frame under
        prefers-reduced-motion. Colours are read from the CSS tokens.
     ====================================================================== */
  var Bg = (function () {
    var cv = $("#bg");
    if (!cv || !cv.getContext) return { init: function () {}, refresh: function () {}, emit: function () {}, nudge: function () {} };
    var ctx = cv.getContext("2d");
    var aur = document.createElement("canvas"), actx = aur.getContext("2d"); // low-res glow buffer
    var W = 0, H = 0, dpr = 1, raf = 0, last = 0, time = 0;
    var mx = 0, my = 0, tx = 0, ty = 0; // smoothed / target pointer (-1..1)
    var sprites = { ink: [], gold: [] }, lanterns = [], stars = [];
    var pal = {};          // colours read from the CSS tokens (single source of truth)
    var darkEls = [];      // sections with data-tone="ink": gold lanterns + no peach glow there
    var darkRects = [];    // their viewport rects, refreshed once per frame
    var scene = "hero";    // hero = full lanterns · ink = golden lanterns · app = a few, hugging the page edges

    function readPalette() {
      var cs = getComputedStyle(document.documentElement);
      function rgb(name) {
        var n = parseInt(cs.getPropertyValue(name).trim().slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      pal = {
        ink: rgb("--ink"), ink2: rgb("--ink-2"), ember: rgb("--ember"), glow: rgb("--ember-glow"),
        gold: rgb("--gold"), soft: rgb("--gold-soft"), peachGold: rgb("--peach-gold"), mint: rgb("--mint-deep"), cream: rgb("--cream-soft")
      };
    }
    function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

    // far → near. alpha = on ink sections (gold), alphaInk = on light sections (dark lanterns). Kept low so text stays readable.
    var LAYERS = [
      { n: 11, size: [20, 32], speed: [9, 16],  alpha: 0.42, alphaInk: 0.36, blur: 2.2, par: 0.25, sway: [6, 14] },
      { n: 8,  size: [34, 50], speed: [16, 26], alpha: 0.6,  alphaInk: 0.5,  blur: 0.8, par: 0.55, sway: [10, 22] },
      { n: 4,  size: [64, 92], speed: [28, 42], alpha: 0.3,  alphaInk: 0.2,  blur: 4,   par: 1,    sway: [16, 30] }
    ];
    function rnd(a, b) { return a + Math.random() * (b - a); }

    function bodyPath(g, cx, cy, bw, bh) {
      g.beginPath();
      g.moveTo(cx - bw * 0.28, cy - bh * 0.5); g.lineTo(cx + bw * 0.28, cy - bh * 0.5);
      g.bezierCurveTo(cx + bw * 0.62, cy - bh * 0.2, cx + bw * 0.55, cy + bh * 0.3, cx + bw * 0.3, cy + bh * 0.5);
      g.lineTo(cx - bw * 0.3, cy + bh * 0.5);
      g.bezierCurveTo(cx - bw * 0.55, cy + bh * 0.3, cx - bw * 0.62, cy - bh * 0.2, cx - bw * 0.28, cy - bh * 0.5);
      g.closePath();
    }

    /** Pre-render one lantern for a layer. kind "ink": black body, ember halo, gold flame glow. kind "gold": all gold. */
    function makeSprite(L, kind) {
      var bw = L.size[1] * dpr, bh = bw * 1.25, cw = Math.ceil(bw * 3), ch = Math.ceil(bh * 3);
      var c = document.createElement("canvas"); c.width = cw; c.height = ch;
      var g = c.getContext("2d"), cx = cw / 2, cy = ch / 2, body, fl;
      var gl = g.createRadialGradient(cx, cy, bw * 0.1, cx, cy, bw * 1.4);
      if (kind === "ink") {
        gl.addColorStop(0, rgba(pal.glow, 0.45)); gl.addColorStop(0.4, rgba(pal.ember, 0.16)); gl.addColorStop(1, rgba(pal.ember, 0));
      } else {
        gl.addColorStop(0, rgba(pal.gold, 0.55)); gl.addColorStop(0.4, rgba(pal.gold, 0.18)); gl.addColorStop(1, rgba(pal.gold, 0));
      }
      g.fillStyle = gl; g.fillRect(0, 0, cw, ch);

      bodyPath(g, cx, cy, bw, bh);
      body = g.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
      if (kind === "ink") { body.addColorStop(0, rgba(pal.ink2, 0.98)); body.addColorStop(1, rgba(pal.ink, 1)); }
      else { body.addColorStop(0, rgba(pal.soft, 0.92)); body.addColorStop(0.55, rgba(pal.gold, 0.95)); body.addColorStop(1, rgba(pal.gold, 0.78)); }
      g.fillStyle = body; g.fill();

      // inner light: gold flame glow fading to ember (ink) / bright core (gold)
      g.save(); bodyPath(g, cx, cy, bw, bh); g.clip();
      fl = g.createRadialGradient(cx, cy + bh * 0.08, 0, cx, cy + bh * 0.08, bw * 0.46);
      if (kind === "ink") { fl.addColorStop(0, rgba(pal.soft, 0.95)); fl.addColorStop(0.45, rgba(pal.gold, 0.55)); fl.addColorStop(1, rgba(pal.glow, 0)); }
      else { fl.addColorStop(0, rgba(pal.cream, 0.95)); fl.addColorStop(1, rgba(pal.soft, 0)); }
      g.fillStyle = fl; g.fillRect(cx - bw * 0.6, cy - bh * 0.5, bw * 1.2, bh);
      if (kind === "ink") { // dark ribs over the glow give the slatted-lantern look
        g.strokeStyle = rgba(pal.ink, 0.95); g.lineWidth = Math.max(1, bw * 0.045);
        [-0.2, 0, 0.2].forEach(function (k) { g.beginPath(); g.moveTo(cx + bw * k * 0.6, cy - bh * 0.5); g.lineTo(cx + bw * k, cy + bh * 0.5); g.stroke(); });
      }
      g.restore();

      g.fillStyle = kind === "ink" ? rgba(pal.ink, 1) : rgba(pal.ink2, 0.9);
      g.fillRect(cx - bw * 0.3, cy - bh * 0.54, bw * 0.6, bh * 0.05); g.fillRect(cx - bw * 0.24, cy + bh * 0.5, bw * 0.48, bh * 0.05);
      if ("filter" in g) { // depth-of-field blur (unsupported in Safari: sprite stays sharp)
        var c2 = document.createElement("canvas"); c2.width = cw; c2.height = ch;
        var g2 = c2.getContext("2d"); g2.filter = "blur(" + (L.blur * dpr).toFixed(1) + "px)"; g2.drawImage(c, 0, 0);
        return c2;
      }
      return c;
    }
    function buildSprites() {
      sprites = { ink: LAYERS.map(function (L) { return makeSprite(L, "ink"); }), gold: LAYERS.map(function (L) { return makeSprite(L, "gold"); }) };
    }

    /** Width of the empty margin on each side of the 1160px content column (app scene keeps lanterns inside it). */
    function edgeWidth() { return (W - Math.min(W - 40, 1160)) / 2; }

    function spawn(li, anywhere) {
      var L = LAYERS[li], w = rnd(L.size[0], L.size[1]), edge = 0, bandX = 0;
      if (scene === "app") { // never behind text or cards: confined to the side margins, narrower, swaying inside the band
        edge = edgeWidth(); w = Math.min(w, edge * 0.5);
        bandX = Math.random() < 0.5 ? edge / 2 : W - edge / 2;
      }
      return {
        li: li, w: w, x: scene === "app" ? bandX : Math.random() * W,
        y: anywhere ? Math.random() * (H + w * 4) - w * 2 : H + w * 2.5 + Math.random() * H * 0.25,
        vy: rnd(L.speed[0], L.speed[1]), sw: rnd(L.sway[0], L.sway[1]), sf: rnd(0.15, 0.4),
        ph: rnd(0, 6.28), fl: rnd(0, 6.28), ff: rnd(1.5, 3.5), a: rnd(0.75, 1),
        band: scene === "app" ? Math.max(0, edge / 2 - w / 2 - 8) : 0, emitted: false
      };
    }
    function populate() {
      var s, sn;
      lanterns = []; stars = [];
      if (scene === "app") {
        var edge = edgeWidth();
        if (edge < 70) return; // narrow screens: no room beside the content, so no lanterns at all
        [0, 0, 0, 1, 1, 1].forEach(function (li) { lanterns.push(spawn(li, true)); }); // ~6, far + mid layers only
        for (s = 0; s < 14; s++) {
          stars.push({ x: Math.random() < 0.5 ? Math.random() * edge * 0.9 : W - Math.random() * edge * 0.9, y: Math.random() * H, r: rnd(1, 2), a: rnd(0.2, 0.45), f: rnd(0.4, 1.6), p: rnd(0, 6.28), ember: Math.random() < 0.22 });
        }
        return;
      }
      var k = W < 700 ? 0.6 : 1; // fewer lanterns on small screens
      LAYERS.forEach(function (L, li) { for (var i = 0, n = Math.round(L.n * k); i < n; i++) lanterns.push(spawn(li, true)); });
      sn = Math.max(30, Math.min(110, Math.round((W * H) / 18000)));
      for (s = 0; s < sn; s++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(1, 2.2), a: rnd(0.25, 0.6), f: rnd(0.4, 1.6), p: rnd(0, 6.28), ember: Math.random() < 0.22 });
    }

    /** Launch a small lantern from viewport point (x, y): used by the hero price line's glowing head. */
    function emit(x, y) {
      if (scene !== "hero" || reduced() || document.hidden) return;
      var n = 0, i;
      for (i = 0; i < lanterns.length; i++) if (lanterns[i].emitted) n++;
      if (n >= 4) return;
      var li = Math.random() < 0.5 ? 0 : 1, L = LAYERS[li];
      lanterns.push({
        li: li, w: rnd(L.size[0], L.size[1]), x: x, y: y, vy: rnd(L.speed[0], L.speed[1]) * 1.15, sw: rnd(4, 9), sf: rnd(0.2, 0.4),
        ph: rnd(0, 6.28), fl: rnd(0, 6.28), ff: rnd(1.5, 3.5), a: 1, band: 0, emitted: true
      });
    }

    /** Scroll parallax: lanterns drift a little against the scroll, deeper layers less; dots barely. */
    function nudge(dy) {
      if (reduced() || !dy) return;
      var i;
      for (i = 0; i < lanterns.length; i++) lanterns[i].y -= dy * (0.08 + 0.14 * LAYERS[lanterns[i].li].par);
      for (i = 0; i < stars.length; i++) stars[i].y = (((stars[i].y - dy * 0.04) % H) + H) % H;
    }

    function update(dt) {
      var k = Math.min(1, dt * 3);
      mx += (tx - mx) * k; my += (ty - my) * k;
      for (var i = lanterns.length - 1; i >= 0; i--) {
        var l = lanterns[i];
        l.y -= l.vy * dt;
        if (l.y < -l.w * 3) { if (l.emitted) lanterns.splice(i, 1); else lanterns[i] = spawn(l.li, false); }
      }
    }

    function inDark(y) {
      for (var i = 0; i < darkRects.length; i++) if (y >= darkRects[i].top && y <= darkRects[i].bottom) return true;
      return false;
    }

    function draw(t) {
      var i, r;
      darkRects = darkEls.map(function (el) { return el.getBoundingClientRect(); });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);

      // soft peach / mint glow: three blobs on a small buffer, scaled up (smooth + cheap)
      var aw = aur.width, ah = aur.height;
      actx.clearRect(0, 0, aw, ah);
      [[0.15, 0.15, 0.5, rgba(pal.peachGold, 0.35), 0.05, 0.6], [0.88, 0.8, 0.55, rgba(pal.mint, 0.28), 0.04, 1.9], [0.7, 0.2, 0.4, rgba(pal.glow, 0.05), 0.06, 3.1]]
        .forEach(function (b) {
          var bx = (b[0] + Math.sin(t * b[4] + b[5]) * 0.08) * aw, by = (b[1] + Math.cos(t * b[4] * 1.3 + b[5]) * 0.06) * ah, rad = b[2] * Math.max(aw, ah);
          var g = actx.createRadialGradient(bx, by, 0, bx, by, rad);
          g.addColorStop(0, b[3]); g.addColorStop(1, rgba(pal.peachGold, 0));
          actx.fillStyle = g; actx.fillRect(0, 0, aw, ah);
        });
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.drawImage(aur, 0, 0, cv.width, cv.height);
      for (i = 0; i < darkRects.length; i++) { // no peach glow over warm black
        r = darkRects[i];
        if (r.bottom > 0 && r.top < H) ctx.clearRect(r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr);
      }

      // tiny floating dots (ember / ink on light, gold on ink)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s], dk = inDark(st.y);
        ctx.globalAlpha = st.a * (0.6 + 0.4 * Math.sin(t * st.f + st.p));
        ctx.fillStyle = dk ? rgba(pal.soft, 1) : st.ember ? rgba(pal.ember, 1) : rgba(pal.ink, 1);
        ctx.fillRect(st.x + mx * 4, st.y + my * 3, st.r, st.r);
      }

      // lanterns, far → near (array is already layer-ordered)
      for (i = 0; i < lanterns.length; i++) {
        var l = lanterns[i], L = LAYERS[l.li];
        var isApp = scene === "app", sway = isApp ? Math.min(l.sw, l.band) : l.sw;
        var px = l.x + Math.sin(t * l.sf + l.ph) * sway + mx * L.par * (isApp ? 5 : 26);
        var py = l.y + my * L.par * 14;
        var dark = inDark(py), sp = (dark ? sprites.gold : sprites.ink)[l.li];
        var rot = Math.sin(t * l.sf + l.ph + 1) * 0.07, sc = l.w / L.size[1];
        var flick = 0.85 + 0.15 * Math.sin(t * l.ff + l.fl) + 0.05 * Math.sin(t * l.ff * 2.7);
        ctx.globalAlpha = Math.min(1, (dark ? L.alpha : L.alphaInk) * l.a * flick * (isApp ? 0.4 : 1)); // app scene: very low opacity
        var cs = Math.cos(rot) * dpr, sn = Math.sin(rot) * dpr;
        ctx.setTransform(cs, sn, -sn, cs, px * dpr, py * dpr);
        var dw = (sp.width / dpr) * sc, dh = (sp.height / dpr) * sc;
        ctx.drawImage(sp, -dw / 2, -dh / 2, dw, dh);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      var dt = Math.min(0.05, (ts - last) / 1000); last = ts; time += dt;
      update(dt); draw(time);
    }
    function start() {
      if (raf || reduced() || document.hidden) return;
      last = performance.now(); raf = requestAnimationFrame(loop);
    }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function staticFrame() { stop(); mx = my = tx = ty = 0; draw(0); }

    function resize() {
      var nW = window.innerWidth, nH = window.innerHeight, nd = Math.min(window.devicePixelRatio || 1, 2);
      var dprChanged = nd !== dpr, widthChanged = nW !== W;
      W = nW; H = nH; dpr = nd;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      aur.width = Math.ceil(W / 8); aur.height = Math.ceil(H / 8);
      if (dprChanged || !sprites.ink.length) buildSprites();
      if (widthChanged || !lanterns.length) populate(); // ignore mobile URL-bar height jitter
      if (reduced()) staticFrame();
    }

    /** Re-collect ink (dark) sections; called after each route render. */
    function refresh() {
      darkEls = [].slice.call(document.querySelectorAll('[data-tone="ink"]'));
      var sc = document.body.getAttribute("data-scene") || "hero";
      if (sc !== scene) { scene = sc; if (W) populate(); }
      if (reduced() && sprites.ink.length) staticFrame();
    }

    function init() {
      readPalette();
      resize();
      var sp = 0; // under reduced motion nothing animates, so redraw on scroll to keep dark/light zones aligned
      window.addEventListener("scroll", function () {
        if (!reduced() || sp) return;
        sp = requestAnimationFrame(function () { sp = 0; draw(0); });
      }, { passive: true });
      var rt = 0;
      window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
      window.addEventListener("pointermove", function (e) {
        if (reduced()) return;
        tx = (e.clientX / W - 0.5) * 2; ty = (e.clientY / H - 0.5) * 2;
      }, { passive: true });
      document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (reduced()) staticFrame(); else start(); });
      var onMotion = function () { if (reduced()) staticFrame(); else start(); };
      if (reduceMq) { if (reduceMq.addEventListener) reduceMq.addEventListener("change", onMotion); else if (reduceMq.addListener) reduceMq.addListener(onMotion); }
      if (reduced()) staticFrame(); else start();
    }
    return { init: init, refresh: refresh, emit: emit, nudge: nudge };
  })();

  /* ======================================================================
     8b. PriceLine — the hero's faint price line that draws itself in a loop, with a glowing head
         that launches lanterns. Pauses when the tab is hidden; static (fully drawn) under reduced motion.
     ====================================================================== */
  var PriceLine = (function () {
    var els = null, raf = 0, t0 = 0, lastEmit = 0, len = 0;
    var DRAW = 9000, HOLD = 1800, FADE = 700, CYCLE = DRAW + HOLD + FADE;
    function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
    function place(p) {
      var pt = els.path.getPointAtLength(len * p);
      els.head.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")");
      els.path.style.strokeDashoffset = String(len * (1 - p));
    }
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      var t = (ts - t0) % CYCLE, p = ease(Math.min(1, t / DRAW));
      place(p);
      els.group.style.opacity = String(t < DRAW + HOLD ? 1 : Math.max(0, 1 - (t - DRAW - HOLD) / FADE));
      if (ts - lastEmit > 2600 && p > 0.04 && p < 0.96) {
        var m = els.head.getScreenCTM(); // translation part = head position in viewport px
        if (m && m.f > 0 && m.f < window.innerHeight * 0.95 && m.e > 0 && m.e < window.innerWidth) { Bg.emit(m.e, m.f); lastEmit = ts; }
      }
    }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function sync() {
      stop();
      var svg = document.querySelector(".dome__chart");
      els = svg ? { group: svg.querySelector(".pl-group"), path: svg.querySelector(".pl-path"), head: svg.querySelector(".pl-head") } : null;
      if (!els) return;
      len = els.path.getTotalLength();
      els.path.style.strokeDasharray = String(len);
      if (reduced()) { place(1); els.group.style.opacity = "1"; return; }
      if (document.hidden) { place(0); return; }
      t0 = lastEmit = performance.now();
      raf = requestAnimationFrame(frame);
    }
    document.addEventListener("visibilitychange", sync);
    if (reduceMq) { if (reduceMq.addEventListener) reduceMq.addEventListener("change", sync); else if (reduceMq.addListener) reduceMq.addListener(sync); }
    return { sync: sync };
  })();

  /* ======================================================================
     8c. Motion system (vanilla, transform/opacity only, desktop-only where noted)
         smooth scroll · curtain page transition · scroll progress · parallax · stacked cards ·
         tilt glare · magnetic buttons · cursor ring. Everything is skipped under
         prefers-reduced-motion and html[data-motion="off"] is set as one global fallback hook.
     ====================================================================== */
  var Motion = (function () {
    var root = document.documentElement;
    var fine = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : null;
    var NATIVE = '.table-wrap, [data-native-scroll], textarea, select, input[type="range"]'; // never hijack wheel here
    function on() { return !reduced(); }
    function desk() { return !!(fine && fine.matches) && on(); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    /* ---- global motion flag ---- */
    function syncFlags() {
      root.setAttribute("data-motion", on() ? "on" : "off");
      root.classList.toggle("smooth-scroll", desk());
    }

    /* ---- lerp smooth scroll (desktop only; native wheel kept inside tables / marked areas) ---- */
    var target = 0, current = 0, running = false;
    function maxScroll() { return Math.max(0, root.scrollHeight - window.innerHeight); }
    function tick() {
      if (!desk() || document.hidden) { running = false; return; }
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.4) current = target;
      window.scrollTo(0, current);
      if (current === target) { running = false; return; }
      requestAnimationFrame(tick);
    }
    function onWheel(e) {
      if (!desk() || e.ctrlKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest(NATIVE)) return;
      e.preventDefault();
      var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      target = clamp(target + d, 0, maxScroll());
      if (!running) { running = true; current = window.scrollY; requestAnimationFrame(tick); }
    }
    function jumpTop() { target = current = 0; running = false; }

    /* ---- shared scroll work: progress bar, parallax, stacked cards, background nudge ---- */
    var bar = $(".scroll-progress i"), px = [], stacks = [], ticking = false, prevY = window.scrollY || 0;
    function progress(y) { if (bar) bar.style.transform = "scaleX(" + (maxScroll() ? clamp(y / maxScroll(), 0, 1) : 0).toFixed(4) + ")"; }
    function parallax(y) { px.forEach(function (it) { it.el.style.translate = "0 " + (y * it.k).toFixed(1) + "px"; }); }
    function stackCards() {
      stacks.forEach(function (list) {
        list.forEach(function (card, i) {
          var next = list[i + 1];
          if (!next) { card.style.transform = ""; card.style.opacity = ""; return; }
          var cr = card.getBoundingClientRect(), nr = next.getBoundingClientRect();
          var p = clamp(1 - (nr.top - cr.top) / Math.max(1, cr.height), 0, 1); // 0 = next card far below, 1 = fully covering
          card.style.transform = "scale(" + (1 - 0.06 * p).toFixed(4) + ")";
          card.style.opacity = (1 - 0.3 * p).toFixed(3);
        });
      });
    }
    function frameScroll() {
      ticking = false;
      var y = window.scrollY, dy = y - prevY;
      prevY = y;
      progress(y);
      if (!on()) return;
      parallax(y);
      if (Math.abs(dy) < 300) Bg.nudge(dy);
      stackCards();
    }
    function onScroll() {
      if (!running) target = current = window.scrollY; // keyboard / scrollbar / anchor scrolling: resync
      if (!ticking) { ticking = true; requestAnimationFrame(frameScroll); }
    }
    /** Called after every route render: collect parallax layers and stacked cards, reset transient state. */
    function onRoute() {
      bar = $(".scroll-progress i");
      px = $$("[data-parallax]").map(function (el) { return { el: el, k: parseFloat(el.getAttribute("data-parallax")) || 0 }; });
      stacks = [];
      $$(".stack-cards").forEach(function (g) {
        var list = $$(".stack-card", g);
        list.forEach(function (c, i) { c.style.setProperty("--i", i); });
        stacks.push(list);
      });
      prevY = window.scrollY || 0;
      frameScroll();
    }

    /* ---- curtain page transition: cream → ink panel, logo mark slides across, then the panel lifts ---- */
    var curtain = null, mark = null, busy = false;
    function buildCurtain() {
      if (curtain) return;
      var logo = $(".site-header .brand__mark svg");
      curtain = document.createElement("div");
      curtain.className = "curtain"; curtain.setAttribute("aria-hidden", "true");
      curtain.innerHTML = '<div class="curtain__mark">' + (logo ? logo.outerHTML.replace(/fg-header/g, "fg-curtain") : "") + "</div>";
      document.body.appendChild(curtain);
      mark = curtain.firstChild;
    }
    function transition(fn, stale) {
      if (!on() || !document.body.animate) { fn(); return; }
      if (busy) return; // the stale() check below re-runs once the curtain is done
      buildCurtain();
      busy = true;
      curtain.style.visibility = "visible";
      var ease = "cubic-bezier(0.65, 0, 0.35, 1)";
      var cover = curtain.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 260, easing: ease, fill: "forwards" });
      var slide = mark.animate([{ transform: "translate(-55vw, -50%)" }, { transform: "translate(55vw, -50%)" }], { duration: 620, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" });
      cover.onfinish = function () {
        fn(); // swap the screen while fully covered
        requestAnimationFrame(function () {
          var lift = curtain.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], { duration: 320, easing: ease, fill: "forwards" });
          lift.onfinish = function () {
            cover.cancel(); lift.cancel(); slide.cancel();
            curtain.style.visibility = "hidden";
            busy = false;
            if (stale && stale()) transition(fn, stale);
          };
        });
      };
    }

    /* ---- pointer effects (desktop, mouse only): tilt glare, magnetic buttons, cursor ring ---- */
    var tiltEl = null, magEl = null, ring = null, rx = 0, ry = 0, tx = 0, ty = 0, rraf = 0, ringOn = false;
    function tiltReset() {
      if (!tiltEl) return;
      tiltEl.classList.remove("is-tracking");
      ["--rx", "--ry", "--gx", "--gy"].forEach(function (k) { tiltEl.style.removeProperty(k); });
      tiltEl = null;
    }
    function magReset() {
      if (!magEl) return;
      magEl.style.removeProperty("--mx"); magEl.style.removeProperty("--my");
      magEl = null;
    }
    function ringLoop() {
      rx += (tx - rx) * 0.2; ry += (ty - ry) * 0.2;
      ring.style.transform = "translate3d(" + (rx - 18).toFixed(1) + "px," + (ry - 18).toFixed(1) + "px,0)";
      rraf = (Math.abs(tx - rx) > 0.3 || Math.abs(ty - ry) > 0.3) && !document.hidden ? requestAnimationFrame(ringLoop) : 0;
    }
    function hideRing() { if (ring) ring.classList.remove("is-on"); ringOn = false; }
    var glowEl = null; // soft peach glow under the cursor on any .card (desktop mouse only; one rect read per move)
    function glowReset() { if (glowEl) { glowEl.classList.remove("is-glow"); glowEl = null; } }
    function glowMove(c, e) {
      if (c !== glowEl) { glowReset(); glowEl = c; if (c) c.classList.add("is-glow"); }
      if (c) {
        var b = c.getBoundingClientRect();
        c.style.setProperty("--cx", (e.clientX - b.left).toFixed(0) + "px");
        c.style.setProperty("--cy", (e.clientY - b.top).toFixed(0) + "px");
      }
    }
    function onPointer(e) {
      if (e.pointerType !== "mouse" || !desk()) { tiltReset(); magReset(); hideRing(); glowReset(); return; }
      var el = e.target.closest ? e.target : null, r;
      if (!reduced()) glowMove(el && el.closest(".card"), e); else glowReset();
      // tilt + glare
      var card = el && el.closest(".tilt-card");
      if (card !== tiltEl) tiltReset();
      if (card) {
        r = card.getBoundingClientRect();
        var fx = clamp((e.clientX - r.left) / r.width, 0, 1), fy = clamp((e.clientY - r.top) / r.height, 0, 1);
        tiltEl = card; card.classList.add("is-tracking");
        card.style.setProperty("--ry", ((fx - 0.5) * 14).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - fy) * 10).toFixed(2) + "deg");
        card.style.setProperty("--gx", (fx * 100).toFixed(1) + "%");
        card.style.setProperty("--gy", (fy * 100).toFixed(1) + "%");
      }
      // magnetic primary / secondary pills
      var btn = el && el.closest(".btn:not(.btn--plain):not(.btn--ghost)");
      if (btn !== magEl) magReset();
      if (btn) {
        r = btn.getBoundingClientRect(); magEl = btn;
        btn.style.setProperty("--mx", clamp((e.clientX - (r.left + r.width / 2)) * 0.22, -9, 9).toFixed(1) + "px");
        btn.style.setProperty("--my", clamp((e.clientY - (r.top + r.height / 2)) * 0.3, -7, 7).toFixed(1) + "px");
      }
      // cursor glow ring
      if (!ring) { ring = document.createElement("div"); ring.className = "cursor-ring"; ring.setAttribute("aria-hidden", "true"); document.body.appendChild(ring); }
      tx = e.clientX; ty = e.clientY;
      if (!ringOn) { ringOn = true; rx = tx; ry = ty; ring.classList.add("is-on"); }
      ring.classList.toggle("is-active", !!(el && el.closest("a, button, input, .row, [role=button]")));
      if (!rraf) rraf = requestAnimationFrame(ringLoop);
    }

    function init() {
      syncFlags();
      target = current = window.scrollY || 0;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("wheel", onWheel, { passive: false });
      document.addEventListener("pointermove", onPointer, { passive: true });
      root.addEventListener("pointerleave", function () { tiltReset(); magReset(); hideRing(); glowReset(); });
      var onChange = function () { syncFlags(); if (!on()) { px.forEach(function (it) { it.el.style.translate = ""; }); } else frameScroll(); };
      [reduceMq, fine].forEach(function (mq) {
        if (!mq) return;
        if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
      });
    }
    return { init: init, transition: transition, jumpTop: jumpTop, onRoute: onRoute };
  })();

  /* ======================================================================
     9. Boot + public API
     ====================================================================== */
  var saved = storeGet(LS_KEY);
  lang = saved === "bn" || saved === "en" ? saved : "en"; // default English
  applyStaticI18n();
  initShell();
  Motion.init();
  window.addEventListener("hashchange", function () {
    Motion.transition(function () { render(); }, function () { return renderedPath !== currentPath(); });
  });
  render();
  Bg.init();

  // Exposed for later steps (landing, methodology, etc.)
  window.Fanush = {
    T: T, t: t, num: num,
    getLang: function () { return lang; },
    setLang: setLang,
    reveal: reveal,
    countUp: countUp,
    reducedMotion: reduced,
    motion: Motion
  };
})();
