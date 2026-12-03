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
  var tmTimer = null;
  var tmDay = 20;          // Time Machine position, kept across language switches
  var brokerLoaded = false; // Brokerage sample-CSV state, kept across language switches
  var watch = {};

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

      "lv.low": "Low risk", "lv.mid": "Medium risk", "lv.high": "High risk",

      "land.eyebrow": "Early warning · Dhaka Stock Exchange",
      "land.title": "See the risk before the price <em class=\"accent\">falls</em>",
      "land.lead": "Fanush reads daily price and volume patterns and raises a plain-language risk signal when trading looks abnormal.",
      "land.cta1": "Open dashboard", "land.cta2": "Try the Time Machine",
      "land.s1": "Sample stocks", "land.s2": "Days of history per stock", "land.s3": "Languages",

      "how.eyebrow": "Methodology", "how.title": "How Fanush works",
      "how.lead": "A short, plain-language walk-through of how a risk signal is produced and what it does and does not mean.",
      "how.soon": "The full methodology page is coming soon.",
      "how.card": "How it works",
      "step1": "Daily price, volume and company data are collected.",
      "step2": "They are compared with the patterns of past, proven manipulation cases to produce a risk score.",
      "step3": "The reason behind each signal is explained in plain language.",

      "dash.eyebrow": "Market dashboard · sample data",
      "dash.title": "Know before you buy whether a stock looks abnormal",
      "dash.lead": "Fanush analyses DSE price and trading patterns every day and gives a risk signal with reasons, in plain language.",
      "search.ph": "Enter a stock code or name (e.g. SMPL1)", "search.aria": "Search stocks", "search.btn": "Search",
      "search.none": "No match for \"{q}\" (the sample only has SMPL1–SMPL5).",
      "list.title": "Today's risk list",
      "list.sub": "Category {cat} · risk score {n}/{max}",
      "levels": "Risk levels:",

      "back": "← All stocks",
      "stock.meta": "Category {cat} · free float {f}% · EPS: {eps}",
      "stock.chartLabel": "{name}: 90-day price and volume",
      "stock.legend": "Orange line = price · bars = trading volume (red = abnormal day)",
      "score.title": "Risk score", "why.title": "Why this score?",
      "wl.add": "Add to watchlist", "wl.on": "On watchlist ✓",
      "wl.msgOn": "Added (prototype: not saved).", "wl.msgOff": "Removed.",
      "em.btn": "Email alert",
      "em.msg": "Prototype: in the final product you will get an email when the risk rises.",
      "remember": "<strong>Remember:</strong> this is not proof of manipulation and not buy/sell advice. It is only a signal of unusual trading patterns.",

      "chart.start": "90 days ago", "chart.end": "Today", "chart.signal": "Fanush signal", "chart.aria": "Price and volume chart",
      "gauge.aria": "Risk score", "g.low": "{n} low", "g.high": "{n} high",

      "tm.title": "Time Machine",
      "tm.lead": "Replay a sample event from the past: when Fanush would have warned, and what happened afterwards.",
      "tm.play": "▶ Play", "tm.pause": "⏸ Pause", "tm.replay": "▶ Replay",
      "tm.day": "Day:", "tm.dayAria": "Pick a day", "tm.dl": "Day {a} / {b}",
      "tm.now": "Current status", "tm.chartLabel": "Time Machine chart",
      "tm.alert": "<strong>Day {d}:</strong> Fanush would have warned (score crossed 60). The price was {p} Tk then.",
      "tm.after": "<strong>Afterwards:</strong> the price fell from a peak of {max} to {min} Tk, about {drop}% below the peak.",
      "tm.cont": "Move further along the chart to see what happens (peak so far {peak} Tk).",
      "tm.normal": "Still within the normal range.",
      "tm.sample": "Sample data. The final product will use regulator-verified historical events from Bangladesh.",

      "br.title": "Brokerage console",
      "br.lead": "Upload client portfolios to see in advance which clients are most exposed to high-risk stocks. Compliance teams get real-time alerts.",
      "br.k1": "Clients uploaded", "br.k2": "Clients exposed to high risk", "br.k3": "High-risk stocks today",
      "br.exposure": "Client exposure", "br.load": "Load sample CSV", "br.loaded": "Sample loaded ✓",
      "br.empty": "No portfolio uploaded yet. Press \"Load sample CSV\".",
      "th.id": "ID", "th.name": "Name", "th.stock": "Stock", "th.share": "Share of portfolio", "th.risk": "Risk",
      "br.sample": "Sample clients, fictional data.",
      "br.alerts": "Compliance alerts", "br.report": "Download report (PDF)",
      "br.reportMsg": "Prototype: in the final product the compliance report downloads as a PDF.",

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
      "data.clients": ["Client A", "Client B", "Client C", "Client D", "Client E"],
      "data.alerts": [
        { t: "Today 10:42", msg: "SMPL1: trading volume has exceeded 7× the 20-day average." },
        { t: "Today 09:55", msg: "SMPL1: two clients hold more than 30% of their portfolio in this stock." },
        { t: "Yesterday", msg: "SMPL2: above-normal volume for 5 days in a row." }]
    },

    bn: {
      "meta.title": "ফানুস · Fanush — শেয়ারবাজারে অস্বাভাবিকতার আগাম সংকেত (Prototype)",
      "meta.desc": "Fanush: DSE-তে অস্বাভাবিক লেনদেনের ঝুঁকির আগাম সংকেত। Aethermind 2026 prototype, নমুনা ডেটা।",
      "skip": "মূল অংশে যান",
      "banner": "Prototype · সব ডেটা নমুনা (sample data) · কোনো প্রকৃত কোম্পানির তথ্য নয়",
      "brand.aria": "Fanush হোম",
      "nav.aria": "প্রধান মেনু",
      "nav.home": "হোম", "nav.app": "ড্যাশবোর্ড", "nav.tm": "টাইম মেশিন", "nav.broker": "ব্রোকারেজ", "nav.how": "কীভাবে কাজ করে",
      "nav.menu": "মেনু খুলুন", "nav.menuClose": "মেনু বন্ধ করুন",
      "lang.aria": "ভাষা",

      "footer.disc.h": "সতর্কতা",
      "footer.disc": "Fanush বিনিয়োগ পরামর্শ বা কেনা-বেচার সুপারিশ নয়। এটি কোনো কোম্পানি বা ব্যক্তির কারসাজি প্রমাণ করে না; শুধু লেনদেনের ধরনে অস্বাভাবিকতার <em>ঝুঁকির সংকেত</em> দেখায়। সিদ্ধান্তের আগে নিজে যাচাই করুন বা লাইসেন্সপ্রাপ্ত পরামর্শদাতার সাথে কথা বলুন।",
      "footer.pages": "পেজ", "footer.project": "প্রকল্প",
      "footer.github": "GitHub রিপোজিটরি", "footer.newtab": " (নতুন ট্যাবে খুলবে)",
      "footer.team": "Team Cosmic Quartet", "footer.event": "Aethermind 2026 · Fintech · SDG 10.5",
      "footer.sample": "Prototype · শুধু কাল্পনিক নমুনা ডেটা (SMPL1–SMPL5)",

      "lv.low": "কম ঝুঁকি", "lv.mid": "মাঝারি ঝুঁকি", "lv.high": "উচ্চ ঝুঁকি",

      "land.eyebrow": "আগাম সংকেত · ঢাকা স্টক এক্সচেঞ্জ",
      "land.title": "দাম পড়ার আগেই <em class=\"accent\">ঝুঁকিটা</em> দেখুন",
      "land.lead": "Fanush প্রতিদিনের দাম ও লেনদেনের ধরন পড়ে, লেনদেন অস্বাভাবিক দেখালে সহজ ভাষায় ঝুঁকির সংকেত দেয়।",
      "land.cta1": "ড্যাশবোর্ড খুলুন", "land.cta2": "টাইম মেশিন চালান",
      "land.s1": "নমুনা শেয়ার", "land.s2": "প্রতিটি শেয়ারের দিনের ইতিহাস", "land.s3": "ভাষা",

      "how.eyebrow": "পদ্ধতি", "how.title": "Fanush কীভাবে কাজ করে",
      "how.lead": "ঝুঁকির সংকেত কীভাবে তৈরি হয় এবং এর অর্থ কী, আর কী নয়, তার একটি সংক্ষিপ্ত ও সহজ ব্যাখ্যা।",
      "how.soon": "পূর্ণ পদ্ধতির পাতাটি শিগগিরই আসছে।",
      "how.card": "এটি কীভাবে কাজ করে",
      "step1": "প্রতিদিন দাম, লেনদেন ও কোম্পানির তথ্য নেওয়া হয়।",
      "step2": "অতীতের প্রমাণিত কারসাজির ধরনের সাথে মিলিয়ে ঝুঁকির স্কোর হয়।",
      "step3": "কেন সংকেত এল, তা বাংলায় ব্যাখ্যা করা হয়।",

      "dash.eyebrow": "বাজার ড্যাশবোর্ড · নমুনা ডেটা",
      "dash.title": "কেনার আগে জানুন, শেয়ারটিতে অস্বাভাবিকতা আছে কি না",
      "dash.lead": "Fanush প্রতিদিন DSE-র দাম ও লেনদেনের ধরন বিশ্লেষণ করে অস্বাভাবিক ঝুঁকির সংকেত দেয়, সহজ বাংলায় কারণসহ।",
      "search.ph": "শেয়ারের কোড বা নাম লিখুন (যেমন SMPL1)", "search.aria": "শেয়ার খুঁজুন", "search.btn": "খুঁজুন",
      "search.none": "\"{q}\" পাওয়া যায়নি (নমুনায় শুধু SMPL1–SMPL5 আছে)।",
      "list.title": "আজকের ঝুঁকির তালিকা",
      "list.sub": "ক্যাটাগরি {cat} · ঝুঁকির স্কোর {n}/{max}",
      "levels": "ঝুঁকির মাত্রা:",

      "back": "← সব শেয়ার",
      "stock.meta": "ক্যাটাগরি {cat} · ফ্লোট {f}% · আয় (EPS): {eps}",
      "stock.chartLabel": "{name} এর ৯০ দিনের দাম ও লেনদেন",
      "stock.legend": "কমলা রেখা = দাম · নিচের স্তম্ভ = লেনদেনের পরিমাণ (লাল = অস্বাভাবিক দিন)",
      "score.title": "ঝুঁকির স্কোর", "why.title": "কেন এই স্কোর?",
      "wl.add": "ওয়াচলিস্টে যোগ করুন", "wl.on": "ওয়াচলিস্টে আছে ✓",
      "wl.msgOn": "যোগ হয়েছে (প্রোটোটাইপ: সংরক্ষণ হয় না)।", "wl.msgOff": "সরানো হয়েছে।",
      "em.btn": "ইমেইল অ্যালার্ট",
      "em.msg": "প্রোটোটাইপ: চূড়ান্ত পণ্যে ঝুঁকি বাড়লে ইমেইলে সতর্কতা আসবে।",
      "remember": "<strong>মনে রাখুন:</strong> এটি কারসাজির প্রমাণ নয় এবং কেনা-বেচার পরামর্শও নয়। শুধু লেনদেনের ধরনে অস্বাভাবিকতার সংকেত।",

      "chart.start": "৯০ দিন আগে", "chart.end": "আজ", "chart.signal": "Fanush সংকেত", "chart.aria": "দাম ও লেনদেনের চার্ট",
      "gauge.aria": "ঝুঁকির স্কোর", "g.low": "{n} কম", "g.high": "{n} উচ্চ",

      "tm.title": "টাইম মেশিন",
      "tm.lead": "অতীতের একটি নমুনা ঘটনা আবার চালিয়ে দেখুন: Fanush কবে সংকেত দিত, আর তার পরে কী হয়েছিল।",
      "tm.play": "▶ চালান", "tm.pause": "⏸ থামান", "tm.replay": "▶ আবার চালান",
      "tm.day": "দিন:", "tm.dayAria": "দিন বাছাই", "tm.dl": "দিন {a} / {b}",
      "tm.now": "এখনকার অবস্থা", "tm.chartLabel": "টাইম মেশিন চার্ট",
      "tm.alert": "<strong>দিন {d}:</strong> Fanush সতর্ক করত (স্কোর ৬০ পার)। দাম তখন {p} টাকা।",
      "tm.after": "<strong>পরে:</strong> দাম সর্বোচ্চ {max} থেকে নেমে {min} টাকায় পৌঁছায়, সর্বোচ্চ থেকে প্রায় {drop}% পতন।",
      "tm.cont": "চার্টে আরও এগিয়ে দেখুন কী হয় (এখনের সর্বোচ্চ {peak} টাকা)।",
      "tm.normal": "এখনো স্বাভাবিক সীমার মধ্যে।",
      "tm.sample": "নমুনা ডেটা। চূড়ান্ত পণ্যে এখানে বাংলাদেশে নিয়ন্ত্রক সংস্থার প্রমাণিত ঐতিহাসিক ঘটনা ব্যবহার হবে।",

      "br.title": "ব্রোকারেজ কনসোল",
      "br.lead": "ক্লায়েন্টদের পোর্টফোলিও আপলোড করলে কোন ক্লায়েন্ট উচ্চ-ঝুঁকির শেয়ারে বেশি ঝুঁকিতে আছে, তা আগেই দেখা যায়। কমপ্লায়েন্স দল রিয়েল-টাইম সতর্কতা পায়।",
      "br.k1": "আপলোড হওয়া ক্লায়েন্ট", "br.k2": "উচ্চ ঝুঁকিতে থাকা ক্লায়েন্ট", "br.k3": "আজ উচ্চ-ঝুঁকির শেয়ার",
      "br.exposure": "ক্লায়েন্ট এক্সপোজার", "br.load": "নমুনা CSV লোড করুন", "br.loaded": "নমুনা লোড হয়েছে ✓",
      "br.empty": "এখনো কোনো পোর্টফোলিও আপলোড হয়নি। \"নমুনা CSV লোড করুন\" চাপুন।",
      "th.id": "আইডি", "th.name": "নাম", "th.stock": "শেয়ার", "th.share": "পোর্টফোলিওতে অংশ", "th.risk": "ঝুঁকি",
      "br.sample": "নমুনা ক্লায়েন্ট, কাল্পনিক ডেটা।",
      "br.alerts": "কমপ্লায়েন্স সতর্কতা", "br.report": "রিপোর্ট ডাউনলোড (PDF)",
      "br.reportMsg": "প্রোটোটাইপ: চূড়ান্ত পণ্যে কমপ্লায়েন্স রিপোর্ট PDF হয়ে ডাউনলোড হবে।",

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
      "data.clients": ["ক্লায়েন্ট ক", "ক্লায়েন্ট খ", "ক্লায়েন্ট গ", "ক্লায়েন্ট ঘ", "ক্লায়েন্ট ঙ"],
      "data.alerts": [
        { t: "আজ ১০:৪২", msg: "SMPL1: লেনদেনের পরিমাণ ২০ দিনের গড়ের ৭ গুণ ছাড়িয়েছে।" },
        { t: "আজ ০৯:৫৫", msg: "SMPL1: দুইজন ক্লায়েন্টের পোর্টফোলিওর ৩০%-এর বেশি এই শেয়ারে।" },
        { t: "গতকাল", msg: "SMPL2: টানা ৫ দিন স্বাভাবিকের চেয়ে বেশি লেনদেন।" }]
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

  function badge(level) { return '<span class="badge badge--' + level + '">' + t("lv." + level) + "</span>"; }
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
    var els = $$("[data-reveal]", root);
    if (!els.length) return;
    if (instant || reduced() || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible"); startCounters(el); el.removeAttribute("data-reveal"); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        var k = 0;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          revealIO.unobserve(e.target);
          e.target.style.setProperty("--reveal-i", Math.min(k++, 8));
          showRevealed(e.target, false);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    }
    els.forEach(function (el) { revealIO.observe(el); });
  }

  /* ======================================================================
     4. Chart & gauge renderers (SVG strings; colours come from CSS classes/tokens)
     ====================================================================== */
  function chart(s, upTo, o) {
    o = o || {};
    var W = 640, H = 260, P = { l: 44, r: 12, t: 12, b: 24 }, VH = 50;
    var n = s.price.length, last = Math.min(upTo === undefined ? n - 1 : upTo, n - 1);
    var pr = s.price, mn = Math.min.apply(null, pr) * 0.95, mx = Math.max.apply(null, pr) * 1.05;
    var vmax = Math.max.apply(null, s.vol);
    var ph = H - P.t - P.b - VH - 8;
    function X(i) { return P.l + (i / (n - 1)) * (W - P.l - P.r); }
    function Y(v) { return P.t + (1 - (v - mn) / (mx - mn)) * ph; }
    var d = "", i, bars = "", grid = "";
    for (i = 0; i <= last; i++) d += (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(pr[i]).toFixed(1);
    for (i = 0; i <= last; i++) {
      var bh = (s.vol[i] / vmax) * VH, hot = s.risk[i] >= 60;
      bars += '<rect class="bar' + (hot ? " hot" : "") + '" x="' + (X(i) - 2).toFixed(1) + '" y="' + (H - P.b - bh).toFixed(1) + '" width="4" height="' + bh.toFixed(1) + '"/>';
    }
    for (i = 0; i < 4; i++) {
      var gv = mn + ((mx - mn) * i) / 3, gy = Y(gv);
      grid += '<line class="grid-line" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '"/>' +
        '<text x="' + (P.l - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end">' + num(Math.round(gv)) + "</text>";
    }
    var mk = "";
    if (o.marker !== undefined && o.marker <= last) {
      var mx1 = X(o.marker);
      mk = '<line class="marker" x1="' + mx1 + '" x2="' + mx1 + '" y1="' + P.t + '" y2="' + (H - P.b) + '"/>' +
        '<text class="marker-label" x="' + (mx1 + 6) + '" y="' + (P.t + 12) + '">' + t("chart.signal") + "</text>";
    }
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.label || t("chart.aria")) + '">' +
      grid + bars + '<path class="price-line" d="' + d + '"/>' + mk +
      '<circle class="dot" cx="' + X(last).toFixed(1) + '" cy="' + Y(pr[last]).toFixed(1) + '" r="4.5"/>' +
      '<text x="' + P.l + '" y="' + (H - 6) + '">' + t("chart.start") + '</text><text x="' + (W - P.r) + '" y="' + (H - 6) + '" text-anchor="end">' + t("chart.end") + "</text></svg>";
  }

  function gauge(score) {
    return '<div class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + score + '" aria-label="' + t("gauge.aria") + '">' +
      '<i style="left:calc(' + score + '% - 3px)"></i></div><div class="gauge-l"><span>' + t("g.low", { n: num(0) }) + "</span><span>" + num(50) + "</span><span>" + t("g.high", { n: num(100) }) + "</span></div>";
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
  function page(html, tone, extra) { app.innerHTML = section(tone || "cream", html, extra); }

  /** Eyebrow text: " · " parts become small dot separators (violet accent dots). */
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

  /** Mint dome with a peach-gold glow, faint orbit rings and tiny floating dots (decorative). */
  function domeHtml() {
    var rings = [360, 520, 680, 840].map(function (r, i) {
      return '<circle class="ring' + (i === 1 ? " ring--dash" : "") + '" cx="600" cy="900" r="' + r + '"/>';
    }).join("");
    return '<div class="dome" aria-hidden="true"><div class="dome__arc"></div>' +
      '<svg class="dome__rings" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" focusable="false">' + rings +
      '<circle class="orb orb--violet" cx="345" cy="645" r="5"/><circle class="orb" cx="883" cy="464" r="4"/><circle class="orb" cx="281" cy="300" r="3"/></svg>' +
      "<i class=\"dot\"></i><i class=\"dot\"></i><i class=\"dot\"></i><i class=\"dot\"></i><i class=\"dot\"></i><i class=\"dot\"></i></div>";
  }

  /** Large glossy black lantern with a violet/gold inner glow: the hero's focal object (decorative SVG). */
  function heroLanternHtml() {
    return '<div class="hero-lantern" aria-hidden="true"><svg viewBox="0 0 360 520" focusable="false">' +
      "<defs>" +
      '<radialGradient id="hlHalo" cx="50%" cy="50%" r="50%"><stop class="hl-halo-a" offset="0"/><stop class="hl-halo-b" offset="1"/></radialGradient>' +
      '<linearGradient id="hlBody" x1="0" y1="0" x2="1" y2="1"><stop class="hl-body-a" offset="0"/><stop class="hl-body-b" offset="0.5"/><stop class="hl-body-c" offset="1"/></linearGradient>' +
      '<radialGradient id="hlCore" cx="50%" cy="52%" r="55%"><stop class="hl-core-a" offset="0"/><stop class="hl-core-b" offset="0.45"/><stop class="hl-core-c" offset="1"/></radialGradient>' +
      '<clipPath id="hlClip"><path d="M108 128H252C300 190 304 330 262 392H98C56 330 60 190 108 128Z"/></clipPath>' +
      "</defs>" +
      '<circle cx="180" cy="262" r="230" fill="url(#hlHalo)"/>' +
      '<path class="hl-line" d="M180 0V70"/><circle class="hl-line" cx="180" cy="78" r="8"/>' +
      '<path class="hl-metal" d="M120 104Q180 70 240 104L254 128H106Z"/>' +
      '<path class="hl-metal" d="M108 128H252C300 190 304 330 262 392H98C56 330 60 190 108 128Z"/>' +
      '<g clip-path="url(#hlClip)"><ellipse class="hl-glow" cx="180" cy="262" rx="92" ry="132" fill="url(#hlCore)"/>' +
      '<path class="hl-glow hl-flame" d="M180 214C198 240 198 270 180 296C162 270 162 240 180 214Z"/>' +
      '<path class="hl-rib" d="M180 124V396"/><path class="hl-rib" d="M142 124C112 200 112 320 126 396"/><path class="hl-rib" d="M218 124C248 200 248 320 234 396"/>' +
      '<path class="hl-rib" d="M112 124C74 200 82 330 100 396"/><path class="hl-rib" d="M248 124C286 200 278 330 260 396"/></g>' +
      '<path class="hl-line" d="M70 200Q180 232 290 200"/><path class="hl-line" d="M62 316Q180 348 298 316"/>' +
      '<path class="hl-metal" d="M96 392H264L250 414H110Z"/>' +
      '<path class="hl-line" d="M180 414V466M158 414L150 460M202 414L210 460"/><circle class="hl-spark" cx="180" cy="470" r="6"/>' +
      '<circle class="hl-spark hl-spark--violet" cx="48" cy="160" r="4"/><circle class="hl-spark" cx="318" cy="120" r="3"/><circle class="hl-spark hl-spark--violet" cx="330" cy="330" r="3.5"/>' +
      "</svg></div>";
  }

  function sectionHead(eyebrow, title, lead) {
    return '<header class="section-head" data-reveal><p class="eyebrow">' + eyebrowHtml(eyebrow) + '</p><h1 class="section-title">' + accent(title) + "</h1>" +
      (lead ? '<p class="lead">' + lead + "</p>" : "") + "</header>";
  }

  function stepsHtml() {
    return '<div class="step"><b>' + num(1) + ".</b> " + t("step1") + "</div>" +
      '<div class="step"><b>' + num(2) + ".</b> " + t("step2") + "</div>" +
      '<div class="step"><b>' + num(3) + ".</b> " + t("step3") + "</div>";
  }

  /* #/ — Landing (placeholder: cream + mint-dome hero with a big lantern, then peach stats; built out later) */
  function landing() {
    var days = D.stocks[0].price.length;
    function stat(n, label, tilt) {
      return '<div class="tilt-stage" data-reveal><div class="stat tilt-card' + tilt + '"><span class="stat__value stat__value--accent" data-countup="' + n + '">' + num(n) +
        '</span><span class="stat__label">' + label + "</span></div></div>";
    }
    app.innerHTML =
      section("cream",
        '<div class="hero"><div>' +
        '<p class="eyebrow" data-reveal>' + eyebrowHtml(t("land.eyebrow")) + "</p>" +
        '<h1 class="hero__title" data-reveal>' + t("land.title") + "</h1>" +
        '<div class="lead-card" data-reveal><p class="lead">' + t("land.lead") + "</p></div>" +
        '<div class="hero__cta" data-reveal><a class="btn btn--lg" href="#/app">' + t("land.cta1") + '</a>' +
        '<a class="btn btn--secondary" href="#/time-machine">' + t("land.cta2") + "</a></div></div>" +
        heroLanternHtml() + "</div>", domeHtml(), "hero") +
      section("peach",
        '<div class="stats">' + stat(D.stocks.length, t("land.s1"), "") + stat(days, t("land.s2"), " tilt-card--flat") + stat(2, t("land.s3"), " tilt-card--right") + "</div>");
  }

  /* #/how — Methodology (placeholder; built out in a later step) */
  function how() {
    page(
      sectionHead(t("how.eyebrow"), t("how.title"), t("how.lead")) +
      '<div class="card card--lg" data-reveal><h2 class="card__label">' + t("how.card") + '</h2><div class="stack">' + stepsHtml() + "</div>" +
      '<hr class="divider-glow"><p class="note">' + t("how.soon") + "</p></div>", "mint"
    );
  }

  /* #/app — Market dashboard */
  function dashboard() {
    var rows = D.stocks.slice().sort(function (a, b) { return b.score - a.score; }).map(function (s) {
      var m = sd(s.id);
      return '<a class="row" href="#/stock/' + s.id + '"><div><div class="t">' + s.id + " · " + esc(m.name) +
        '</div><div class="s">' + t("list.sub", { cat: esc(m.cat), n: num(s.score), max: num(100) }) + "</div></div>" + badge(s.level) + "</a>";
    }).join("");
    page(
      '<div class="dash-hero" data-reveal><p class="eyebrow">' + eyebrowHtml(t("dash.eyebrow")) + "</p><h1>" + accent(t("dash.title")) + '</h1><p class="lead">' + t("dash.lead") + "</p></div>" +
      '<form class="search" role="search" id="sf" data-reveal><input class="input" id="q" type="search" placeholder="' + esc(t("search.ph")) + '" aria-label="' + esc(t("search.aria")) + '" list="codes" autocomplete="off">' +
      '<datalist id="codes">' + D.stocks.map(function (s) { return '<option value="' + s.id + '">' + esc(sd(s.id).name) + "</option>"; }).join("") + "</datalist>" +
      '<button class="btn" type="submit">' + t("search.btn") + "</button></form>" +
      '<div class="grid g2"><section class="card" data-reveal><h2>' + t("list.title") + '</h2><div class="list" id="lst">' + rows + "</div></section>" +
      '<aside class="card" data-reveal><h2>' + t("how.card") + '</h2><div class="list">' + stepsHtml() + "</div>" +
      '<p class="note" style="margin-top:var(--space-4)">' + t("levels") + " " + badge("low") + " " + badge("mid") + " " + badge("high") + "</p></aside></div>"
    );
    $("#sf").addEventListener("submit", function (e) {
      e.preventDefault();
      var raw = $("#q").value.trim();
      if (!raw) return;
      var up = raw.toUpperCase(), low = raw.toLowerCase();
      var hit = D.stocks.filter(function (s) { return s.id === up || sd(s.id).name.toLowerCase().indexOf(low) > -1; })[0];
      if (hit) { location.hash = "#/stock/" + hit.id; return; }
      var old = $("#lst .note");
      if (old) old.remove();
      $("#lst").insertAdjacentHTML("afterbegin", '<p class="note" role="status">' + t("search.none", { q: esc(up) }) + "</p>");
    });
  }

  /* #/stock/:id — Stock risk page */
  function stockPage(id) {
    var s = byId(id), m = sd(id); // route guard guarantees the stock exists
    var why = m.reasons.map(function (r) { return "<li><span>▸</span><span>" + esc(r) + "</span></li>"; }).join("");
    page(
      '<a class="back-link" href="#/app">' + t("back") + "</a>" +
      '<div class="grid g2"><section class="card" data-reveal><h1 class="stock-title">' + s.id + " · " + esc(m.name) + "</h1>" +
      '<p class="note">' + t("stock.meta", { cat: esc(m.cat), f: num(s.float), eps: esc(m.eps) }) + "</p>" +
      chart(s, undefined, { label: t("stock.chartLabel", { name: m.name }) }) +
      '<p class="note">' + t("stock.legend") + "</p></section>" +
      '<aside class="card" data-reveal><h2>' + t("score.title") + '</h2><div class="score">' + num(s.score) + "<small> / " + num(100) + "</small></div>" +
      badge(s.level) + gauge(s.score) +
      '<h2 style="margin-top:var(--space-5)">' + t("why.title") + '</h2><ul class="reasons">' + why + "</ul>" +
      '<div class="ctrl"><button class="btn btn--plain" id="wl" type="button" aria-pressed="' + !!watch[id] + '">' + t(watch[id] ? "wl.on" : "wl.add") + '</button>' +
      '<button class="btn btn--ghost" id="em" type="button">' + t("em.btn") + "</button></div>" +
      '<p class="note" id="msg" role="status"></p>' +
      '<div class="callout">' + t("remember") + "</div></aside></div>"
    );
    var wl = $("#wl"), msg = $("#msg");
    wl.addEventListener("click", function () {
      watch[id] = !watch[id];
      wl.setAttribute("aria-pressed", String(watch[id]));
      wl.textContent = t(watch[id] ? "wl.on" : "wl.add");
      msg.textContent = t(watch[id] ? "wl.msgOn" : "wl.msgOff");
    });
    $("#em").addEventListener("click", function () { msg.textContent = t("em.msg"); });
  }

  /* #/time-machine — replay a sample event */
  function timeMachine() {
    var s = D.history, alertDay = 0, i;
    for (i = 0; i < s.risk.length; i++) if (s.risk[i] >= 60) { alertDay = i; break; }
    var last = s.price.length - 1;
    page(
      '<header class="section-head" data-reveal><h1 class="section-title">' + t("tm.title") + '</h1><p class="lead">' + t("tm.lead") + "</p></header>" +
      '<div class="grid g2"><section class="card" data-reveal><div id="tmc"></div>' +
      '<div class="ctrl"><button class="btn btn--plain" id="play" type="button">' + t("tm.play") + "</button>" +
      '<label for="day" class="note">' + t("tm.day") + '</label><input id="day" type="range" min="20" max="' + last + '" value="' + tmDay + '" aria-label="' + esc(t("tm.dayAria")) + '">' +
      '<span id="dl" class="note"></span></div></section>' +
      '<aside class="card" data-reveal><h2>' + t("tm.now") + '</h2><div id="tmr"></div></aside></div>',
      "ink", spotlightHtml()
    );
    var day = $("#day"), play = $("#play");
    function draw() {
      var d = +day.value, sc = Math.max.apply(null, s.risk.slice(Math.max(0, d - 20), d + 1)), out = "";
      tmDay = d;
      $("#tmc").innerHTML = chart(s, d, { marker: alertDay, label: t("tm.chartLabel") });
      $("#dl").textContent = t("tm.dl", { a: num(d), b: num(last) });
      out += '<div class="tm-readout">' + num(sc) + "<small> / " + num(100) + "</small></div>" + badge(levelOf(sc)) + gauge(sc);
      if (d >= alertDay) {
        var min = Math.min.apply(null, s.price.slice(alertDay)), top = Math.max.apply(null, s.price);
        var peak = Math.max.apply(null, s.price.slice(alertDay, d + 1));
        out += '<div class="callout">' + t("tm.alert", { d: num(alertDay), p: num(Math.round(s.price[alertDay])) }) + "</div>";
        if (d >= last) out += '<div class="callout">' + t("tm.after", { max: num(Math.round(top)), min: num(Math.round(min)), drop: num(Math.round((1 - min / top) * 100)) }) + "</div>";
        else out += '<p class="note">' + t("tm.cont", { peak: num(Math.round(peak)) }) + "</p>";
      } else out += '<p class="note">' + t("tm.normal") + "</p>";
      out += '<p class="note" style="margin-top:var(--space-3)">' + t("tm.sample") + "</p>";
      $("#tmr").innerHTML = out;
    }
    day.addEventListener("input", draw);
    play.addEventListener("click", function () {
      if (tmTimer) { clearInterval(tmTimer); tmTimer = null; play.textContent = t("tm.play"); return; }
      if (+day.value >= last) day.value = 20;
      play.textContent = t("tm.pause");
      tmTimer = setInterval(function () {
        if (+day.value >= last) { clearInterval(tmTimer); tmTimer = null; play.textContent = t("tm.replay"); return; }
        day.value = +day.value + 1; draw();
      }, 140);
    });
    draw();
  }

  /* #/brokerage — compliance console */
  function brokerage() {
    var cn = t("data.clients"), al = t("data.alerts");
    var body = brokerLoaded ? D.clients.map(function (c, i) {
      return "<tr><td>" + c.id + "</td><td>" + esc(cn[i]) + "</td><td>" + c.stock + "</td><td>" + num(c.exposure) + "%</td><td>" + badge(c.level) + "</td></tr>";
    }).join("") : '<tr><td colspan="5" class="note">' + t("br.empty") + "</td></tr>";
    var hi = brokerLoaded ? D.clients.filter(function (c) { return c.level === "high"; }).length : 0;
    var hiStocks = D.stocks.filter(function (s) { return s.level === "high"; }).length;
    page(
      '<header class="section-head" data-reveal><h1 class="section-title">' + t("br.title") + '</h1><p class="lead">' + t("br.lead") + "</p></header>" +
      '<div class="grid g3">' +
      '<div class="stat" data-reveal><span class="stat__value">' + num(brokerLoaded ? D.clients.length : 0) + '</span><span class="stat__label">' + t("br.k1") + "</span></div>" +
      '<div class="stat" data-reveal><span class="stat__value" style="color:var(--high)">' + num(hi) + '</span><span class="stat__label">' + t("br.k2") + "</span></div>" +
      '<div class="stat" data-reveal><span class="stat__value">' + num(hiStocks) + '</span><span class="stat__label">' + t("br.k3") + "</span></div></div>" +
      '<div class="grid g2" style="margin-top:var(--space-4)"><section class="card" data-reveal><div class="ctrl" style="margin-top:0"><h2 style="margin:0">' + t("br.exposure") + "</h2>" +
      '<button class="btn btn--plain" id="up" type="button" style="margin-left:auto">' + t(brokerLoaded ? "br.loaded" : "br.load") + "</button></div>" +
      '<div class="table-wrap"><table><thead><tr><th scope="col">' + t("th.id") + '</th><th scope="col">' + t("th.name") + '</th><th scope="col">' + t("th.stock") + '</th><th scope="col">' + t("th.share") + '</th><th scope="col">' + t("th.risk") + "</th></tr></thead><tbody>" + body + "</tbody></table></div>" +
      '<p class="note">' + t("br.sample") + "</p></section>" +
      '<aside class="card" data-reveal><h2>' + t("br.alerts") + '</h2><div class="list">' +
      D.alerts.map(function (a, i) { return '<div class="row"><div><div class="t">' + esc(al[i].msg) + '</div><div class="s">' + esc(al[i].t) + "</div></div>" + badge(a.level) + "</div>"; }).join("") +
      '</div><div class="ctrl"><button class="btn btn--ghost" id="rp" type="button">' + t("br.report") + '</button></div><p class="note" id="rm" role="status"></p></aside></div>'
    );
    $("#up").addEventListener("click", function () { brokerLoaded = true; render({ silent: true }); });
    $("#rp").addEventListener("click", function () { $("#rm").textContent = t("br.reportMsg"); });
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
    if (tmTimer) { clearInterval(tmTimer); tmTimer = null; }
  }

  var firstRender = true;

  /** Render the screen for the current hash. `silent` = re-render in place (language switch). */
  function render(opts) {
    var silent = !!(opts && opts.silent);
    cleanupView();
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
      // page transition: fade + slight rise (skipped by CSS under reduced motion)
      app.classList.remove("page-enter");
      void app.offsetWidth; // restart the animation
      app.classList.add("page-enter");
      if (!firstRender) app.focus({ preventScroll: true }); // move focus for keyboard / screen-reader users
    }
    firstRender = false;
    reveal(app, { instant: silent });
    Bg.refresh(); // tone map changes with the page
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
        lanterns are drawn dark-ink with a violet + gold glow; over warm-black "ink"
        sections they are drawn gold. Pre-rendered sprites keep per-frame work to a few
        drawImage calls. Pauses when the tab is hidden; one static frame under
        prefers-reduced-motion. Colours are read from the CSS tokens.
     ====================================================================== */
  var Bg = (function () {
    var cv = $("#bg");
    if (!cv || !cv.getContext) return { init: function () {}, refresh: function () {} };
    var ctx = cv.getContext("2d");
    var aur = document.createElement("canvas"), actx = aur.getContext("2d"); // low-res glow buffer
    var W = 0, H = 0, dpr = 1, raf = 0, last = 0, time = 0;
    var mx = 0, my = 0, tx = 0, ty = 0; // smoothed / target pointer (-1..1)
    var sprites = { ink: [], gold: [] }, lanterns = [], stars = [];
    var pal = {};          // colours read from the CSS tokens (single source of truth)
    var darkEls = [];      // sections with data-tone="ink": gold lanterns + no peach glow there
    var darkRects = [];    // their viewport rects, refreshed once per frame

    function readPalette() {
      var cs = getComputedStyle(document.documentElement);
      function rgb(name) {
        var n = parseInt(cs.getPropertyValue(name).trim().slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      pal = {
        ink: rgb("--ink"), ink2: rgb("--ink-2"), violet: rgb("--violet"), glow: rgb("--violet-glow"),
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

    /** Pre-render one lantern for a layer. kind "ink": black body, violet halo, gold flame glow. kind "gold": all gold. */
    function makeSprite(L, kind) {
      var bw = L.size[1] * dpr, bh = bw * 1.25, cw = Math.ceil(bw * 3), ch = Math.ceil(bh * 3);
      var c = document.createElement("canvas"); c.width = cw; c.height = ch;
      var g = c.getContext("2d"), cx = cw / 2, cy = ch / 2, body, fl;
      var gl = g.createRadialGradient(cx, cy, bw * 0.1, cx, cy, bw * 1.4);
      if (kind === "ink") {
        gl.addColorStop(0, rgba(pal.glow, 0.45)); gl.addColorStop(0.4, rgba(pal.violet, 0.16)); gl.addColorStop(1, rgba(pal.violet, 0));
      } else {
        gl.addColorStop(0, rgba(pal.gold, 0.55)); gl.addColorStop(0.4, rgba(pal.gold, 0.18)); gl.addColorStop(1, rgba(pal.gold, 0));
      }
      g.fillStyle = gl; g.fillRect(0, 0, cw, ch);

      bodyPath(g, cx, cy, bw, bh);
      body = g.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
      if (kind === "ink") { body.addColorStop(0, rgba(pal.ink2, 0.98)); body.addColorStop(1, rgba(pal.ink, 1)); }
      else { body.addColorStop(0, rgba(pal.soft, 0.92)); body.addColorStop(0.55, rgba(pal.gold, 0.95)); body.addColorStop(1, rgba(pal.gold, 0.78)); }
      g.fillStyle = body; g.fill();

      // inner light: gold flame glow fading to violet (ink) / bright core (gold)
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

    function spawn(li, anywhere) {
      var L = LAYERS[li], w = rnd(L.size[0], L.size[1]);
      return {
        li: li, w: w, x: Math.random() * W,
        y: anywhere ? Math.random() * (H + w * 4) - w * 2 : H + w * 2.5 + Math.random() * H * 0.25,
        vy: rnd(L.speed[0], L.speed[1]), sw: rnd(L.sway[0], L.sway[1]), sf: rnd(0.15, 0.4),
        ph: rnd(0, 6.28), fl: rnd(0, 6.28), ff: rnd(1.5, 3.5), a: rnd(0.75, 1)
      };
    }
    function populate() {
      var k = W < 700 ? 0.6 : 1; // fewer lanterns on small screens
      lanterns = [];
      LAYERS.forEach(function (L, li) { for (var i = 0, n = Math.round(L.n * k); i < n; i++) lanterns.push(spawn(li, true)); });
      var sn = Math.max(30, Math.min(110, Math.round((W * H) / 18000)));
      stars = [];
      for (var s = 0; s < sn; s++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(1, 2.2), a: rnd(0.25, 0.6), f: rnd(0.4, 1.6), p: rnd(0, 6.28), violet: Math.random() < 0.22 });
    }

    function update(dt) {
      var k = Math.min(1, dt * 3);
      mx += (tx - mx) * k; my += (ty - my) * k;
      for (var i = 0; i < lanterns.length; i++) {
        var l = lanterns[i];
        l.y -= l.vy * dt;
        if (l.y < -l.w * 3) lanterns[i] = spawn(l.li, false);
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

      // tiny floating dots (violet / ink on light, gold on ink)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s], dk = inDark(st.y);
        ctx.globalAlpha = st.a * (0.6 + 0.4 * Math.sin(t * st.f + st.p));
        ctx.fillStyle = dk ? rgba(pal.soft, 1) : st.violet ? rgba(pal.violet, 1) : rgba(pal.ink, 1);
        ctx.fillRect(st.x + mx * 4, st.y + my * 3, st.r, st.r);
      }

      // lanterns, far → near (array is already layer-ordered)
      for (i = 0; i < lanterns.length; i++) {
        var l = lanterns[i], L = LAYERS[l.li];
        var px = l.x + Math.sin(t * l.sf + l.ph) * l.sw + mx * L.par * 26;
        var py = l.y + my * L.par * 14;
        var dark = inDark(py), sp = (dark ? sprites.gold : sprites.ink)[l.li];
        var rot = Math.sin(t * l.sf + l.ph + 1) * 0.07, sc = l.w / L.size[1];
        var flick = 0.85 + 0.15 * Math.sin(t * l.ff + l.fl) + 0.05 * Math.sin(t * l.ff * 2.7);
        ctx.globalAlpha = Math.min(1, (dark ? L.alpha : L.alphaInk) * l.a * flick);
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
    return { init: init, refresh: refresh };
  })();

  /* ======================================================================
     9. Boot + public API
     ====================================================================== */
  var saved = storeGet(LS_KEY);
  lang = saved === "bn" || saved === "en" ? saved : "en"; // default English
  applyStaticI18n();
  initShell();
  window.addEventListener("hashchange", function () { render(); });
  render();
  Bg.init();

  // Exposed for later steps (landing, methodology, etc.)
  window.Fanush = {
    T: T, t: t, num: num,
    getLang: function () { return lang; },
    setLang: setLang,
    reveal: reveal,
    countUp: countUp,
    reducedMotion: reduced
  };
})();
