/* Fanush prototype — নমুনা ডেটা (synthetic sample data).
   সব কোম্পানি ও সংখ্যা কাল্পনিক। এখানে কোনো মডেল বা backend নেই;
   শুধু UI দেখানোর জন্য দাম-লেনদেনের একটি নির্ধারিত (seeded) কৃত্রিম সিরিজ বানানো হয়েছে। */
(function () {
  function rng(seed) {
    return function () {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }

  // rk = আইকনের ধরন, reasons-এর ক্রম অনুযায়ী (price | volume | float | earn | ok)
  // profile: "pump" = শান্ত → হঠাৎ ওঠা → ধস; "calm" = স্বাভাবিক; "warm" = কিছুটা অস্থির
  function makeSeries(profile, seed, p0) {
    var r = rng(seed), N = 90, price = [p0], vol = [], i;
    for (i = 0; i < N; i++) {
      var base = 40000 + r() * 12000, drift = (r() - 0.5) * 0.02, vm = 1;
      if (profile === "pump") {
        if (i >= 50 && i < 62) { drift = 0.04 + r() * 0.03; vm = 6 + r() * 4; }
        else if (i >= 62 && i < 66) { drift = (r() - 0.4) * 0.04; vm = 7 + r() * 3; }
        else if (i >= 66) { drift = -(0.03 + r() * 0.03); vm = 3 + r() * 2; }
      } else if (profile === "live") {
        if (i >= 78) { drift = 0.04 + r() * 0.03; vm = 6 + r() * 4; }
      } else if (profile === "warm") {
        if (i >= 74) { drift = 0.025 + r() * 0.02; vm = 4 + r() * 1.6; }
      }
      price.push(Math.max(2, price[price.length - 1] * (1 + drift)));
      vol.push(Math.round(base * vm));
    }
    price.shift();
    return { price: price, vol: vol };
  }

  // ঝুঁকির স্কোর: লেনদেনের বিস্ফোরণ + স্বল্পমেয়াদী দামের লাফ; একবার উঠলে ধীরে নামে
  function riskSeries(s) {
    var out = [], prev = 0, i, j, sum, avg, vr, ret5, raw;
    for (i = 0; i < s.price.length; i++) {
      if (i < 20) { out.push(0); continue; }
      sum = 0;
      for (j = i - 20; j < i; j++) sum += s.vol[j];
      avg = sum / 20;
      vr = s.vol[i] / avg;
      ret5 = s.price[i] / s.price[i - 5] - 1;
      raw = (Math.max(0, vr - 1.6) * 9 + Math.max(0, ret5) * 170) * 1.28;
      prev = Math.min(100, Math.max(raw, prev * 0.93));
      out.push(Math.round(prev));
    }
    return out;
  }

  var stocks = [
    { id: "SMPL1", rk: ["price", "volume", "float", "earn"], name: "নমুনা টেক্সটাইল লিমিটেড", cat: "Z (ঝুঁকিপূর্ণ)", profile: "live", seed: 11, p0: 38,
      float: 6, eps: "ঋণাত্মক", reasons: [
      "দাম ১২ দিনে প্রায় দ্বিগুণ হয়েছে, অথচ একই সময়ে কোম্পানির তথ্যে কোনো বড় ইতিবাচক খবর নেই।",
      "লেনদেনের পরিমাণ গত ২০ দিনের গড়ের প্রায় ৭ গুণ।",
      "কোম্পানির প্রকৃত ফ্লোট (সাধারণ বিনিয়োগকারীর হাতে শেয়ার) মাত্র ৬%; অল্প টাকায় দাম নড়ানো সহজ।",
      "গত তিন বছরের আয় ঋণাত্মক, তবু দাম বাড়ছে।"] },
    { id: "SMPL2", rk: ["volume", "price"], name: "নমুনা ইন্স্যুরেন্স কোম্পানি", cat: "B", profile: "warm", seed: 23, p0: 54,
      float: 22, eps: "স্বল্প ধনাত্মক", reasons: [
      "গত ৮ দিনে লেনদেন স্বাভাবিকের প্রায় আড়াই গুণ।",
      "দাম বাড়ছে, তবে এখনো ঐতিহাসিক সীমার মধ্যে।"] },
    { id: "SMPL3", rk: ["ok"], name: "নমুনা ফার্মাসিউটিক্যালস", cat: "A", profile: "calm", seed: 37, p0: 410,
      float: 48, eps: "ধনাত্মক", reasons: ["লেনদেন ও দামের ওঠানামা স্বাভাবিক সীমার মধ্যে।"] },
    { id: "SMPL4", rk: ["ok"], name: "নমুনা সিরামিকস", cat: "A", profile: "calm", seed: 41, p0: 76,
      float: 40, eps: "ধনাত্মক", reasons: ["লেনদেন ও দামের ওঠানামা স্বাভাবিক সীমার মধ্যে।"] },
    { id: "SMPL5", rk: ["volume"], name: "নমুনা ফুড অ্যান্ড বেভারেজ", cat: "B", profile: "warm", seed: 59, p0: 120,
      float: 30, eps: "ধনাত্মক", reasons: ["সাম্প্রতিক লেনদেন কিছুটা বেড়েছে; নজরে রাখার মতো।"] }
  ];

  stocks.forEach(function (s) {
    var d = makeSeries(s.profile, s.seed, s.p0);
    s.price = d.price; s.vol = d.vol; s.risk = riskSeries(d);
    s.score = Math.max.apply(null, s.risk.slice(-7));
    s.level = s.score >= 70 ? "high" : s.score >= 40 ? "mid" : "low";
  });

  // Time Machine-এর জন্য আলাদা "অতীতের নমুনা ঘটনা" (কাল্পনিক)
  var hd = makeSeries("pump", 11, 38);
  var history = { id: "HIST-A", name: "নমুনা ঐতিহাসিক ঘটনা", price: hd.price, vol: hd.vol, risk: riskSeries(hd) };

  // ব্রোকারেজ কনসোলের নমুনা ক্লায়েন্ট (কাল্পনিক নাম ও সংখ্যা)
  var clients = [
    { id: "C-1041", name: "ক্লায়েন্ট ক", exposure: 42, stock: "SMPL1", level: "high" },
    { id: "C-1187", name: "ক্লায়েন্ট খ", exposure: 31, stock: "SMPL1", level: "high" },
    { id: "C-0932", name: "ক্লায়েন্ট গ", exposure: 18, stock: "SMPL2", level: "mid" },
    { id: "C-1203", name: "ক্লায়েন্ট ঘ", exposure: 9, stock: "SMPL5", level: "mid" },
    { id: "C-0775", name: "ক্লায়েন্ট ঙ", exposure: 4, stock: "SMPL3", level: "low" }
  ];
  var alerts = [
    { t: "আজ ১০:৪২", msg: "SMPL1: লেনদেনের পরিমাণ ২০ দিনের গড়ের ৭ গুণ ছাড়িয়েছে।", level: "high" },
    { t: "আজ ০৯:৫৫", msg: "SMPL1: দুইজন ক্লায়েন্টের পোর্টফোলিওর ৩০%-এর বেশি এই শেয়ারে।", level: "high" },
    { t: "গতকাল", msg: "SMPL2: টানা ৫ দিন স্বাভাবিকের চেয়ে বেশি লেনদেন।", level: "mid" }
  ];

  window.FANUSH = { stocks: stocks, history: history, clients: clients, alerts: alerts };
})();
