/* Fanush prototype — শুধু ফ্রন্টএন্ড (hash routing, vanilla JS)। কোনো backend/AI কোড নেই। */
(function () {
  var D = window.FANUSH;
  var app = document.getElementById("app");
  var LV = { low: "কম ঝুঁকি", mid: "মাঝারি ঝুঁকি", high: "উচ্চ ঝুঁকি" };
  var tmTimer = null;

  function bn(n) {
    return String(n).replace(/\d/g, function (d) { return "০১২৩৪৫৬৭৮৯"[d]; });
  }
  function badge(level) { return '<span class="badge ' + level + '">' + LV[level] + "</span>"; }
  function byId(id) { return D.stocks.filter(function (s) { return s.id === id; })[0]; }
  function levelOf(score) { return score >= 70 ? "high" : score >= 40 ? "mid" : "low"; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- SVG চার্ট ---------- */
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
      bars += '<rect x="' + (X(i) - 2).toFixed(1) + '" y="' + (H - P.b - bh).toFixed(1) + '" width="4" height="' + bh.toFixed(1) +
        '" fill="' + (hot ? "#ff5d5d" : "#4a5c9a") + '" opacity=".85"/>';
    }
    for (i = 0; i < 4; i++) {
      var gv = mn + ((mx - mn) * i) / 3, gy = Y(gv);
      grid += '<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="#2b3a6b" stroke-dasharray="3 4"/>' +
        '<text x="' + (P.l - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end">' + bn(Math.round(gv)) + "</text>";
    }
    var mk = "";
    if (o.marker !== undefined && o.marker <= last) {
      var mx1 = X(o.marker);
      mk = '<line x1="' + mx1 + '" x2="' + mx1 + '" y1="' + P.t + '" y2="' + (H - P.b) + '" stroke="#ff9a3c" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<text x="' + (mx1 + 6) + '" y="' + (P.t + 12) + '" style="fill:#ffd27a;font-weight:700">Fanush সংকেত</text>';
    }
    var cur = '<circle cx="' + X(last).toFixed(1) + '" cy="' + Y(pr[last]).toFixed(1) + '" r="4.5" fill="#ffd27a"/>';
    return '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.label || "দাম ও লেনদেনের চার্ট") + '">' +
      grid + bars + '<path d="' + d + '" fill="none" stroke="#ff9a3c" stroke-width="2.5" stroke-linejoin="round"/>' + mk + cur +
      '<text x="' + P.l + '" y="' + (H - 6) + '">৯০ দিন আগে</text><text x="' + (W - P.r) + '" y="' + (H - 6) + '" text-anchor="end">আজ</text></svg>';
  }

  function gauge(score) {
    return '<div class="gauge" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + score + '" aria-label="ঝুঁকির স্কোর">' +
      '<i style="left:calc(' + score + '% - 3px)"></i></div><div class="gauge-l"><span>০ কম</span><span>৫০</span><span>১০০ উচ্চ</span></div>';
  }

  /* ---------- স্ক্রিন ১: হোম ---------- */
  function home() {
    var rows = D.stocks.slice().sort(function (a, b) { return b.score - a.score; }).map(function (s) {
      return '<a class="row" href="#/stock/' + s.id + '"><div><div class="t">' + s.id + " · " + s.name +
        '</div><div class="s">ক্যাটাগরি ' + esc(s.cat) + " · ঝুঁকির স্কোর " + bn(s.score) + "/১০০</div></div>" + badge(s.level) + "</a>";
    }).join("");
    app.innerHTML =
      '<section class="hero"><h1>কেনার আগে জানুন, শেয়ারটিতে অস্বাভাবিকতা আছে কি না</h1>' +
      '<p class="lead">Fanush প্রতিদিন DSE-র দাম ও লেনদেনের ধরন বিশ্লেষণ করে অস্বাভাবিক ঝুঁকির সংকেত দেয়, সহজ বাংলায় কারণসহ।</p></section>' +
      '<form class="search" role="search" id="sf"><input id="q" type="search" placeholder="শেয়ারের কোড বা নাম লিখুন (যেমন SMPL1)" aria-label="শেয়ার খুঁজুন" list="codes">' +
      '<datalist id="codes">' + D.stocks.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + "</option>"; }).join("") + "</datalist>" +
      '<button class="btn" type="submit">খুঁজুন</button></form>' +
      '<div class="grid g2"><section class="card"><h2>আজকের ঝুঁকির তালিকা</h2><div class="list" id="lst">' + rows + "</div></section>" +
      '<aside class="card"><h2>এটি কীভাবে কাজ করে</h2><div class="list">' +
      '<div class="step"><b>১.</b> প্রতিদিন দাম, লেনদেন ও কোম্পানির তথ্য নেওয়া হয়।</div>' +
      '<div class="step"><b>২.</b> অতীতের প্রমাণিত কারসাজির ধরনের সাথে মিলিয়ে ঝুঁকির স্কোর হয়।</div>' +
      '<div class="step"><b>৩.</b> কেন সংকেত এল, তা বাংলায় ব্যাখ্যা করা হয়।</div></div>' +
      '<p class="note" style="margin-top:12px">ঝুঁকির মাত্রা: ' + badge("low") + " " + badge("mid") + " " + badge("high") + "</p></aside></div>";
    document.getElementById("sf").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = document.getElementById("q").value.trim().toUpperCase();
      var hit = D.stocks.filter(function (s) { return s.id === q || s.name.indexOf(document.getElementById("q").value.trim()) > -1; })[0];
      if (hit) location.hash = "#/stock/" + hit.id;
      else document.getElementById("lst").insertAdjacentHTML("afterbegin", '<p class="note" role="status">"' + esc(q) + '" পাওয়া যায়নি (নমুনায় শুধু SMPL1–SMPL5 আছে)।</p>');
    });
  }

  /* ---------- স্ক্রিন ২: শেয়ারের ঝুঁকি ---------- */
  var watch = {};
  function stockPage(id) {
    var s = byId(id);
    if (!s) { location.hash = "#/"; return; }
    var why = s.reasons.map(function (r) { return "<li><span>▸</span><span>" + esc(r) + "</span></li>"; }).join("");
    app.innerHTML =
      '<p><a href="#/">← সব শেয়ার</a></p>' +
      '<div class="grid g2"><section class="card"><h1 style="font-size:24px">' + s.id + " · " + s.name + "</h1>" +
      '<p class="note">ক্যাটাগরি ' + esc(s.cat) + " · ফ্লোট " + bn(s.float) + "% · আয় (EPS): " + esc(s.eps) + "</p>" +
      chart(s, undefined, { label: s.name + " এর ৯০ দিনের দাম ও লেনদেন" }) +
      '<p class="note">কমলা রেখা = দাম · নিচের স্তম্ভ = লেনদেনের পরিমাণ (লাল = অস্বাভাবিক দিন)</p></section>' +
      '<aside class="card"><h2>ঝুঁকির স্কোর</h2><div style="font-size:42px;font-weight:700">' + bn(s.score) + '<span style="font-size:18px;color:var(--muted)"> / ১০০</span></div>' +
      badge(s.level) + gauge(s.score) +
      '<h2 style="margin-top:18px">কেন এই স্কোর?</h2><ul class="reasons">' + why + "</ul>" +
      '<div class="ctrl"><button class="btn" id="wl" aria-pressed="false">ওয়াচলিস্টে যোগ করুন</button><button class="btn ghost" id="em">ইমেইল অ্যালার্ট</button></div>' +
      '<p class="note" id="msg" role="status"></p>' +
      '<div class="callout"><strong>মনে রাখুন:</strong> এটি কারসাজির প্রমাণ নয় এবং কেনা-বেচার পরামর্শও নয়। শুধু লেনদেনের ধরনে অস্বাভাবিকতার সংকেত।</div></aside></div>';
    var wl = document.getElementById("wl"), msg = document.getElementById("msg");
    wl.addEventListener("click", function () {
      watch[id] = !watch[id];
      wl.setAttribute("aria-pressed", watch[id]);
      wl.textContent = watch[id] ? "ওয়াচলিস্টে আছে ✓" : "ওয়াচলিস্টে যোগ করুন";
      msg.textContent = watch[id] ? "যোগ হয়েছে (প্রোটোটাইপ: সংরক্ষণ হয় না)।" : "সরানো হয়েছে।";
    });
    document.getElementById("em").addEventListener("click", function () {
      msg.textContent = "প্রোটোটাইপ: চূড়ান্ত পণ্যে ঝুঁকি বাড়লে ইমেইলে সতর্কতা আসবে।";
    });
  }

  function d0(el) { return +el.value; }

  /* ---------- স্ক্রিন ৩: Time Machine ---------- */
  function timeMachine() {
    var s = D.history, alertDay = 0, i;
    for (i = 0; i < s.risk.length; i++) if (s.risk[i] >= 60) { alertDay = i; break; }
    var last = s.price.length - 1;
    app.innerHTML =
      '<h1>Time Machine</h1><p class="lead">অতীতের একটি নমুনা ঘটনা আবার চালিয়ে দেখুন: Fanush কবে সংকেত দিত, আর তার পরে কী হয়েছিল।</p>' +
      '<div class="grid g2"><section class="card"><div id="tmc"></div>' +
      '<div class="ctrl"><button class="btn" id="play">▶ চালান</button>' +
      '<label for="day" class="note">দিন:</label><input id="day" type="range" min="20" max="' + last + '" value="20" aria-label="দিন বাছাই">' +
      '<span id="dl" class="note"></span></div></section>' +
      '<aside class="card"><h2>এখনকার অবস্থা</h2><div id="tmr"></div></aside></div>';
    var day = document.getElementById("day");
    function draw() {
      var d = +day.value, sc = Math.max.apply(null, s.risk.slice(Math.max(0, d0(day) - 20), d0(day) + 1)), lvl = levelOf(sc), out = "";
      document.getElementById("tmc").innerHTML = chart(s, d, { marker: alertDay, label: "Time Machine চার্ট" });
      document.getElementById("dl").textContent = "দিন " + bn(d) + " / " + bn(last);
      out += '<div style="font-size:36px;font-weight:700">' + bn(sc) + '<span style="font-size:16px;color:var(--muted)"> / ১০০</span></div>' + badge(lvl) + gauge(sc);
      if (d >= alertDay) {
        var atAlert = s.price[alertDay], min = Math.min.apply(null, s.price.slice(alertDay)), drop = Math.round((1 - min / Math.max.apply(null, s.price)) * 100);
        var peak = Math.max.apply(null, s.price.slice(alertDay, d + 1));
        out += '<div class="callout"><strong>দিন ' + bn(alertDay) + ":</strong> Fanush সতর্ক করত (স্কোর ৬০ পার)। দাম তখন " + bn(Math.round(atAlert)) + " টাকা।</div>";
        if (d >= last) out += '<div class="callout"><strong>পরে:</strong> দাম সর্বোচ্চ ' + bn(Math.round(Math.max.apply(null, s.price))) + " থেকে নেমে " + bn(Math.round(min)) + " টাকায় পৌঁছায়, সর্বোচ্চ থেকে প্রায় " + bn(drop) + "% পতন।</div>";
        else out += '<p class="note">চার্টে আরও এগিয়ে দেখুন কী হয় (এখনের সর্বোচ্চ ' + bn(Math.round(peak)) + " টাকা)।</p>";
      } else out += '<p class="note">এখনো স্বাভাবিক সীমার মধ্যে।</p>';
      out += '<p class="note" style="margin-top:12px">নমুনা ডেটা। চূড়ান্ত পণ্যে এখানে বাংলাদেশে নিয়ন্ত্রক সংস্থার প্রমাণিত ঐতিহাসিক ঘটনা ব্যবহার হবে।</p>';
      document.getElementById("tmr").innerHTML = out;
    }
    day.addEventListener("input", draw);
    document.getElementById("play").addEventListener("click", function () {
      var b = this;
      if (tmTimer) { clearInterval(tmTimer); tmTimer = null; b.textContent = "▶ চালান"; return; }
      if (+day.value >= last) day.value = 20;
      b.textContent = "⏸ থামান";
      tmTimer = setInterval(function () {
        if (+day.value >= last) { clearInterval(tmTimer); tmTimer = null; b.textContent = "▶ আবার চালান"; return; }
        day.value = +day.value + 1; draw();
      }, 140);
    });
    draw();
  }

  /* ---------- স্ক্রিন ৪: ব্রোকারেজ ---------- */
  function brokerage() {
    var loaded = false;
    function view() {
      var body = loaded ? D.clients.map(function (c) {
        return "<tr><td>" + c.id + "</td><td>" + c.name + "</td><td>" + c.stock + "</td><td>" + bn(c.exposure) + "%</td><td>" + badge(c.level) + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="note">এখনো কোনো পোর্টফোলিও আপলোড হয়নি। "নমুনা CSV লোড করুন" চাপুন।</td></tr>';
      var hi = loaded ? D.clients.filter(function (c) { return c.level === "high"; }).length : 0;
      app.innerHTML =
        '<h1>ব্রোকারেজ কনসোল</h1><p class="lead">ক্লায়েন্টদের পোর্টফোলিও আপলোড করলে কোন ক্লায়েন্ট উচ্চ-ঝুঁকির শেয়ারে বেশি ঝুঁকিতে আছে, তা আগেই দেখা যায়। কমপ্লায়েন্স দল রিয়েল-টাইম সতর্কতা পায়।</p>' +
        '<div class="grid g3"><div class="card kpi"><div class="n">' + (loaded ? bn(D.clients.length) : "০") + '</div><div class="l">আপলোড হওয়া ক্লায়েন্ট</div></div>' +
        '<div class="card kpi"><div class="n" style="color:var(--high)">' + bn(hi) + '</div><div class="l">উচ্চ ঝুঁকিতে থাকা ক্লায়েন্ট</div></div>' +
        '<div class="card kpi"><div class="n">' + bn(D.stocks.filter(function (s) { return s.level === "high"; }).length) + '</div><div class="l">আজ উচ্চ-ঝুঁকির শেয়ার</div></div></div>' +
        '<div class="grid g2" style="margin-top:16px"><section class="card"><div class="ctrl" style="margin-top:0"><h2 style="margin:0">ক্লায়েন্ট এক্সপোজার</h2>' +
        '<button class="btn" id="up" style="margin-left:auto">' + (loaded ? "নমুনা লোড হয়েছে ✓" : "নমুনা CSV লোড করুন") + "</button></div>" +
        '<div style="overflow-x:auto"><table><thead><tr><th>আইডি</th><th>নাম</th><th>শেয়ার</th><th>পোর্টফোলিওতে অংশ</th><th>ঝুঁকি</th></tr></thead><tbody>' + body + "</tbody></table></div>" +
        '<p class="note">নমুনা ক্লায়েন্ট, কাল্পনিক ডেটা।</p></section>' +
        '<aside class="card"><h2>কমপ্লায়েন্স সতর্কতা</h2><div class="list">' +
        D.alerts.map(function (a) { return '<div class="row"><div><div class="t">' + esc(a.msg) + '</div><div class="s">' + a.t + "</div></div>" + badge(a.level) + "</div>"; }).join("") +
        '</div><div class="ctrl"><button class="btn ghost" id="rp">রিপোর্ট ডাউনলোড (PDF)</button></div><p class="note" id="rm" role="status"></p></aside></div>';
      document.getElementById("up").addEventListener("click", function () { loaded = true; view(); });
      document.getElementById("rp").addEventListener("click", function () { document.getElementById("rm").textContent = "প্রোটোটাইপ: চূড়ান্ত পণ্যে কমপ্লায়েন্স রিপোর্ট PDF হয়ে ডাউনলোড হবে।"; });
    }
    view();
  }

  /* ---------- রাউটার ---------- */
  function route() {
    if (tmTimer) { clearInterval(tmTimer); tmTimer = null; }
    var h = location.hash || "#/", m = h.match(/^#\/stock\/(\w+)/), key = "home";
    if (m) stockPage(m[1]);
    else if (h === "#/time-machine") { timeMachine(); key = "tm"; }
    else if (h === "#/brokerage") { brokerage(); key = "broker"; }
    else home();
    [].forEach.call(document.querySelectorAll("nav a"), function (a) { a.classList.toggle("on", a.dataset.nav === key); });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
