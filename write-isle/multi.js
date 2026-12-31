/* ===== 多人：寫字小島（2026-12-30）=====
   全班自動分隊，每隊最多 4 人，同一隊在同一個世界一起打怪物。打倒怪物 1 分，魔王 5 分，時間到分數最高的隊獲勝。
   遊戲本身在 write-isle.html（放在 iframe 裡）；這裡只管分隊、時間、比分。每隊用自己的頻道傳位置，才不會超過 Supabase 的免費用量。 */
var WI = { size: 4, mins: [5, 10, 15], col: ["#ff4f70", "#38bdf2", "#ffd84a", "#35d08a", "#9b6bff", "#ffa23f", "#ff9fc4", "#9aa3c7"], les: [1], min: 10, mode: "auto" };
(function () {
  var st = document.createElement("style");
  st.textContent = "#wi{--k:#130c33;--bx:0 -5px 0 var(--k),0 5px 0 var(--k),-5px 0 0 var(--k),5px 0 0 var(--k);margin:0 6px;color:#1c1247}" +
    "#wi .pan{background:#efeaff;padding:14px;margin:0 0 20px;box-shadow:var(--bx)}#wi .pan h3{margin:0 0 12px;color:#1c1247}#wi .ch{display:flex;flex-wrap:wrap;gap:14px}#wi .ch button{background:#fff;min-width:84px;padding:10px 14px 14px}#wi .ch button.on{background:#ffd84a}" +
    "#wi .pan .msg{color:#1c1247;margin:6px 0 0}#wi .tm{font-size:44px;font-weight:900;text-align:center;font-variant-numeric:tabular-nums}#wi .t{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:10px 14px;margin:0 0 16px;background:#fff;box-shadow:var(--bx);font-size:20px;font-weight:900}" +
    "#wi .t .p{display:inline-flex;align-items:center;gap:6px;margin:4px 16px 0 0}#wi .t.me{background:#fff3c4}#wi .t>b{font-size:30px}#wi .t>small{grid-column:1/-1;font-size:17px;font-weight:700}#wi .t>i{grid-column:1/-1;height:14px;background:#d9d0f5}#wi .t>i u{display:block;height:100%;transition:width .4s}" +
    "#wif{position:fixed;left:0;right:0;bottom:0;width:100%;border:0;background:#152a4a;z-index:5}";
  document.head.appendChild(st);
})();
// 學生在平台選的角色；沒選過的人，依代號固定給一個
function wiFace(v) {
  if (PXAV.indexOf(v) < 0) v = PXAV[0];
  var n = {}, m = "", s = PXA.spr[v]; for (var i = 0; i < s.length; i++) if (!/[.|kw]/.test(s[i])) { n[s[i]] = (n[s[i]] || 0) + 1; if (!m || n[s[i]] > n[m]) m = s[i]; }
  return { url: pxURL(v), col: PXA.pal[/^(rabbit|panda|penguin)$/.test(v) || !m ? "w" : m] || "#ffd9b5" };
}
function wiMyFace() { var v = zx_avatarGet(), h = 0; if (v) return v; for (var i = 0; i < myId.length; i++) h = (h * 31 + myId.charCodeAt(i)) % 9973; return PXAV[h % PXAV.length]; }
function wiClock(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
// 各隊比分；me＝我是第幾隊（老師是 -1）
function wiBoard(T, sc, me) {
  var mx = Math.max.apply(null, sc.concat(1));
  return T.map(function (t, i) { return i; }).sort(function (a, b) { return sc[b] - sc[a] || a - b; }).map(function (i) {
    return '<div class="t' + (i === me ? " me" : "") + '"><span>第 ' + (i + 1) + ' 隊' + (i === me ? "（你的隊）" : "") + '</span><b class="nz">' + sc[i] + '</b><i><u style="width:' + sc[i] / mx * 100 + "%;background:" + WI.col[i % 8] + '"></u></i><small>' + T[i].map(function (p) { return '<span class="p">' + (PXAV.indexOf(p[2]) >= 0 ? pxI(p[2], 34) : "") + nz(p[1]) + "</span>"; }).join("") + "</small></div>";
  }).join("");
}
function wiWin(sc) { var m = Math.max.apply(null, sc.concat(0)); return m > 0 ? sc.map(function (s, i) { return s === m ? i : -1; }).filter(function (i) { return i >= 0; }) : []; }

/* ----- 老師 ----- */
function wiHost(X) {
  var gid = Math.random().toString(36).slice(2, 8), T = [], pts = [], ch = [], ph = "set", dl = 0, tk = 0, gone = false, beat = 0;
  X.setMode("wi"); X.unsub.push(destroy); setup();
  function destroy() { if (gone) return; gone = true; clearInterval(tk); ch.forEach(function (c) { if (c) try { c.leave(); } catch (e) {} }); }
  function setup() {
    function row(a, f, on) { return '<div class="ch">' + a.map(function (v) { return '<button data-' + f + '="' + v[0] + '" class="' + (on(v[0]) ? "on" : "") + '">' + v[1] + "</button>"; }).join("") + "</div>"; }
    app.innerHTML = topbar("✍️ 寫字小島") + '<div id="wi"><div class="pan"><h3>要寫哪幾課的字？（可以選很多課）</h3>' + row([1, 2, 3, 4, 5, 6].map(function (l) { return [l, "第 " + l + " 課"]; }), "l", function (l) { return WI.les.indexOf(l) >= 0; }) +
      '</div><div class="pan"><h3>怪物頭上顯示</h3>' + row([["auto", "寫熟後只給注音"], ["c", "國字＋注音"], ["z", "只有注音"]], "m", function (m) { return WI.mode === m; }) +
      '</div><div class="pan"><h3>玩多久？</h3>' + row(WI.mins.map(function (m) { return [m, m + " 分鐘"]; }), "t", function (m) { return WI.min === m; }) +
      '</div><div class="row"><button id="wigo">開始</button><button class="ghost" id="wibk">換別的遊戲</button></div></div>'; bindBack();
    app.querySelectorAll("#wi .ch button").forEach(function (b) {
      b.onclick = function () {
        var d = b.dataset, l = +d.l, i = WI.les.indexOf(l);
        if (d.l) { if (i < 0) WI.les.push(l); else if (WI.les.length > 1) WI.les.splice(i, 1); } else if (d.m) WI.mode = d.m; else WI.min = +d.t;
        setup();
      };
    });
    $("#wibk").onclick = quit; $("#wigo").onclick = begin;
  }
  function quit() { [0, 900, 2500].forEach(function (z) { setTimeout(function () { try { X.rm.emit("wiend", { g: gid }).catch(function () {}); } catch (e) {} }, z); }); destroy(); X.back(); }
  function begin() {
    var P = X.getP(), k = shuf(Object.keys(P)), n = Math.max(1, Math.ceil(k.length / WI.size));
    for (var i = 0; i < n; i++) { T.push([]); open(i); }
    k.forEach(function (p, i) { T[i % n].push([p, P[p]]); });
    ph = "play"; dl = Date.now() + WI.min * 60000; tk = setInterval(tick, 1000); sync(); draw();
  }
  // 老師也聽每一隊的頻道，只拿分數
  function open(i) {
    pts[i] = pts[i] || {};
    getRoom(function (R) {
      if (R && !gone) R.join("w" + gid + i).then(function (c) {
        if (gone) { c.leave(); return; }
        ch[i] = c; c.on("p", got); c.on("h", got);
      }).catch(function () { if (!gone) setTimeout(function () { open(i); }, 4000); });
    });
    function got(m) {
      var f = m.data && m.data.v; if (PXAV.indexOf(f) >= 0) T[i].forEach(function (p) { if (p[0] === m.peer && p[2] !== f) { p[2] = f; draw(); } });
      var s = m.data && +m.data.c; if (ph !== "play" && ph !== "last") return;
      if (s >= 0 && s < 1e4 && T[i].some(function (p) { return p[0] === m.peer || p.old && p.old.indexOf(m.peer) >= 0; }) && s > (pts[i][m.peer] || 0)) { pts[i][m.peer] = Math.floor(s); draw(); }
    }
  }
  function score() { return T.map(function (t, i) { var s = 0; for (var k in pts[i]) s += pts[i][k]; return s; }); }
  function sync() { beat = 0; X.rm.emit("wist", { g: gid, ph: ph === "end" ? "end" : "play", t: Math.max(0, Math.round((dl - Date.now()) / 1000)), T: T.map(function (t) { return t.map(function (p) { return [p[0], p[1], p[2] || ""]; }); }), S: score(), l: WI.les, m: WI.mode }).catch(function () {}); }
  function seat() { // 重新整理的人用同樣名字回到原隊；晚到的人補進人最少的隊
    var P = X.getP(), L = X.getLive(), ch2 = false, has = {}; T.forEach(function (t) { t.forEach(function (p) { has[p[0]] = 1; }); });
    Object.keys(P).forEach(function (k) {
      if (!L[k] || has[k]) return; ch2 = true; var o = null;
      T.forEach(function (t) { t.forEach(function (p) { if (!o && p[1] === P[k] && !L[p[0]]) o = p; }); });
      if (o) { o.old = (o.old || []).concat(o[0]); o[0] = k; return; }
      var i = 0; T.forEach(function (t, j) { if (t.length < T[i].length) i = j; });
      if (T[i].length >= WI.size) { i = T.length; T.push([]); open(i); } T[i].push([k, P[k]]);
    });
    return ch2;
  }
  function tick() {
    if (gone) return;
    if (ph === "play" && Date.now() >= dl) { ph = "last"; sync(); setTimeout(over, 2500); draw(); return; } // 等最後的分數傳到
    if (ph === "play" && seat()) { sync(); draw(); }
    var e = $("#witm"); if (e) e.textContent = wiClock((dl - Date.now()) / 1000);
    if (++beat >= 5) sync();
  }
  function over() {
    if (gone || ph === "end") return; ph = "end"; var w = wiWin(score()), seen = {};
    T.forEach(function (t, i) { t.forEach(function (p) { if (!seen[p[1]]) { seen[p[1]] = 1; addStat("wi", p[1], w.indexOf(i) >= 0 ? 1 : 0, 1); } }); });
    sync(); draw();
  }
  function draw() {
    if (gone) return; var sc = score(), w = wiWin(sc);
    if (!$("#wibd")) { app.innerHTML = topbar("✍️ 寫字小島") + '<div id="wi"><div class="pan"><div class="tm nz" id="witm"></div></div><div id="wibd"></div><div class="row"><button id="wiov">現在結算</button><button class="ghost" id="wiq">結束遊戲</button></div></div>'; bindBack(); $("#wiov").onclick = function () { if (ph === "play") { dl = Date.now(); tick(); } }; $("#wiq").onclick = quit; }
    if (ph === "end" && $("#witm")) { $("#witm").classList.remove("nz"); $("#witm").innerHTML = w.length ? w.map(function (i) { return "第 " + (i + 1) + " 隊"; }).join("、") + "獲勝！" : "時間到！"; $("#wiov").disabled = true; $("#witm").id = "wiwn"; }
    else if ($("#witm")) $("#witm").textContent = wiClock((dl - Date.now()) / 1000);
    $("#wibd").innerHTML = wiBoard(T, sc, -1);
  }
}

/* ----- 學生 ----- */
function wiStudent(X) {
  var g = "", st = null, team = -1, room = null, mine = 0, dl = 0, fn = null, joining = false, shut = false;
  function on() { return !!document.getElementById("wif"); }
  function leave() { if (room) try { room.leave(); } catch (e) {} room = null; fn = null; window.wiNet = null; }
  function link() {
    if (room || joining || shut || !g || team < 0) return; joining = true; var g0 = g, t0 = team;
    getRoom(function (R) {
      if (!R) { joining = false; return; }
      R.join("w" + g0 + t0).then(function (c) {
        joining = false; if (shut || g !== g0 || team !== t0) { c.leave(); return; }
        room = c; ["p", "h"].forEach(function (k) { c.on(k, function (m) { if (fn && st && st.T[team] && st.T[team].some(function (p) { return p[0] === m.peer; })) fn(m.peer, k, m.data); }); });
      }).catch(function () { joining = false; setTimeout(link, 4000); });
    });
  }
  function open() {
    var seat = 0; st.T[team].forEach(function (p, i) { if (p[0] === myId) seat = i; });
    window.wiNet = {
      me: myId, seat: seat, face0: wiMyFace(), face: wiFace, les: st.l, mode: st.m, on: function (f) { fn = f; }, add: function (n) { if (st && st.ph === "play") mine += n; },
      send: function (k, d) { if (!room) return; d.n = X.name; d.s = seat; d.v = window.wiNet.face0; if (k === "h") setTimeout(go1, 0); else go1(); function go1() { d.c = mine; if (room) room.emit(k, d).catch(function () {}); } }, // h 等加分後再送
      info: function () { return st ? "第 " + (team + 1) + " 隊 " + Math.max(st.S[team] || 0, mine) + " 分・" + wiClock((dl - Date.now()) / 1000) : ""; }
    };
    app.innerHTML = topbar("✍️ 寫字小島"); bindBack(); scrollTo(0, 0);
    var f = document.createElement("iframe"); f.id = "wif"; f.title = "寫字小島"; f.src = "write-isle.html"; app.appendChild(f); fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(app.querySelector(".top")); // 注音加上去後標題會變高
  }
  function fit() { var f = document.getElementById("wif"), b = app.querySelector(".top"); if (f && b) { var y = Math.max(0, Math.ceil(b.getBoundingClientRect().bottom)); f.style.top = y + "px"; f.style.height = "calc(100% - " + y + "px)"; } }
  function end() {
    leave(); var w = wiWin(st.S);
    app.innerHTML = topbar("✍️ 寫字小島") + '<div id="wi"><div class="pan"><div class="tm">' + (w.indexOf(team) >= 0 ? "你們獲勝了！" : "時間到！") + '</div><p class="msg">你得到 ' + mine + " 分</p></div>" + wiBoard(st.T, st.S, team) + "</div>"; bindBack();
    if (w.indexOf(team) >= 0) awardBadge("wiwin", "✍️", "寫字小島・獲勝");
  }
  window.addEventListener("resize", fit);
  var offs = [X.rm.on("wist", function (m) {
    var d = m.data; if (!d || !Array.isArray(d.T) || !Array.isArray(d.S)) return;
    if (d.g !== g) { leave(); g = d.g; mine = 0; st = null; }
    var was = st && st.ph, i = -1; d.T.forEach(function (t, j) { if (t.some(function (p) { return p[0] === myId; })) i = j; });
    st = d; team = i; dl = Date.now() + d.t * 1000; if (i < 0) return; // 還沒分到隊，等老師下一次通知
    if (d.ph === "end") { if (was !== "end") end(); return; }
    link(); if (!on()) open();
  }), X.rm.on("wiend", function (m) { if (!st || !m.data || m.data.g !== g) return; leave(); st = null; g = ""; X.onEnd(); })];
  return { destroy: function () { shut = true; leave(); window.removeEventListener("resize", fit); offs.forEach(function (f) { try { f(); } catch (e) {} }); } };
}
