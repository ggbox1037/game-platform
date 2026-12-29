/* 水管工・單人版介面。依賴平台全域：app、$、go、topbar、bindBack、bank、mk、shuf、esc、addStat、addWrong、sname
 * 與 PipeEngine（pipe-engine.js）。每個操作（放置／旋轉／拆除）都要先答對題庫的題目。 */
var PP_ERR = {
  blocked: "這格不能放（水源、終點或障礙物）", occupied: "這格已經有水管了", no_stock: "這種水管用完了",
  not_owner: "只能動自己放的水管", locked: "水已經流過，不能再動了", no_pipe: "這格沒有水管", ended: "遊戲已經結束", out: "超出地圖"
};
var PP_FAIL = {
  empty: "水流到了沒有水管的空格，漏水了！", mismatch: "水管的接口對不上，漏水了！", loop: "水繞了一圈回到走過的地方！",
  wall: "水流到了地圖邊緣，漏水了！", blocked: "水撞到障礙物了！"
};

function pipeGame() {
  app.innerHTML = topbar("🔧 水管工") +
    '<p class="sub">每一步（放水管、拆水管）都要先答對題庫的題目。每答一題，水就前進一格，想好再答！</p>' +
    '<div class="grid">' + PipeEngine.DIFFS.map(function (d, i) {
      return '<button class="game" data-d="' + i + '"><b>' + d.name + '</b><span>' + d.size + '×' + d.size + ' 地圖</span></button>';
    }).join("") + '</div>';
  bindBack();
  app.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { go(pipePlay, +b.dataset.d); }; });
}

/* isl：從失落之島的機器進來時才有 {win 過關, quit 離開, again 重來}；規則一樣，只換成機器的樣子 */
function pipePlay(di, isl) {
  var T = isl ? "修理水箱" : "🔧 水管工";
  function back() { bindBack(); if (isl) { $("#back").textContent = "← 回小島"; $("#back").onclick = function () { S && S.status === "won" ? isl.win() : isl.quit(); }; } }
  var S = null;
  if (bank.length < 4) { app.innerHTML = topbar(T) + '<p class="msg">「使用中」的題庫至少要 4 題才能玩。</p>'; back(); return; }
  var PE = PipeEngine, DX = PE.DX, DY = PE.DY;
  if (!document.getElementById("ppcss")) {
    var st = document.createElement("style"); st.id = "ppcss";
    st.textContent = `#pp{--card:#fff;--ink:#1c1247;--mute:#5b4f86;--line:#cfc6f2;--k:#130c33}
#app:has(#pp) .top{margin-bottom:14px}
#pp .hud{display:flex;justify-content:space-between;flex-wrap:wrap;gap:16px;margin:0 4px 16px}#pp .hud>span{background:#fff;color:#1c1247;padding:8px 14px;font-weight:900;font-size:17px;box-shadow:0 -4px 0 var(--k),0 4px 0 var(--k),-4px 0 0 var(--k),4px 0 0 var(--k)}
#pp .wrap{overflow:auto;background:var(--k);max-width:100%;margin:0 6px;box-shadow:0 -6px 0 var(--k),0 6px 0 var(--k),-6px 0 0 var(--k),6px 0 0 var(--k);touch-action:manipulation;-webkit-user-select:none;user-select:none}#pp canvas{display:block;margin:0 auto}
#pp .modes,#pp .types{display:flex;gap:14px;margin:20px 4px;flex-wrap:wrap}#pp .modes button{flex:1;padding:10px 4px 14px;font-size:17px;white-space:nowrap;background:#fff}#pp .modes button.on{background:#ffd84a}
#pp .types button{flex:1;min-width:70px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px 14px;background:#fff;font-size:15px}#pp .types button.on{background:#ffd84a}#pp .types canvas{width:48px;height:48px}#pp .types #pp_rot{flex-direction:row;background:#38bdf2;font-size:17px;justify-content:center}
#pp .row{margin:0 4px}#pp #pp_skip{font-size:15px;padding:8px 10px 12px}
#pp .mv{margin:18px 4px 0}#pp .mv .msg{margin:0;text-align:left;color:#fff;font-weight:700;font-size:16px}
#pp.mach .wrap{background:#647785;padding:16px;box-shadow:inset 0 0 0 4px #8fa3b0,inset 0 0 0 10px #41525f,0 -6px 0 var(--k),0 6px 0 var(--k),-6px 0 0 var(--k),6px 0 0 var(--k)}
#pp_ov .rule{list-style:none;padding:0;margin:0 0 14px;text-align:left;font-size:20px;font-weight:700}#pp_ov .rule li{margin:10px 0}
#pp_log{font-size:14px;color:#d9d0ff;max-height:96px;overflow:auto;margin:10px 4px 0}
#pp_ov{display:none;position:fixed;inset:0;background:rgba(19,12,51,.8);z-index:50;align-items:center;justify-content:center;padding:20px}
#pp_ov .box{background:#efeaff;color:#1c1247;padding:20px;max-width:560px;width:100%;max-height:92vh;overflow:auto;text-align:center;box-shadow:0 -8px 0 var(--k),0 8px 0 var(--k),-8px 0 0 var(--k),8px 0 0 var(--k)}
#pp_ov .q{font-size:48px}#pp_ov .box>.pxi{margin:4px auto 10px;display:block}#pp_ov .row{margin:20px 4px 4px}
@media(max-height:820px){#pp_ov{padding:12px}#pp_ov .box{padding:12px 18px}#pp_ov .q{font-size:38px;margin:6px auto 14px}#pp_ov .opts button{min-height:84px;font-size:32px}#pp_ov .row{margin:16px 4px 4px}#pp_ov .row button{min-height:44px;padding:6px 10px 10px}}
@media(min-width:900px){#pp{display:grid;grid-template-columns:minmax(0,1fr) 340px;column-gap:26px;grid-template-rows:auto auto auto auto auto 1fr;align-items:start}#pp .hud{grid-column:1/-1}#pp .wrap{grid-column:1;grid-row:2/span 5;justify-self:center}#pp .modes,#pp .row,#pp .types,#pp .mv,#pp_log{grid-column:2}#pp .modes{margin-top:4px}#pp .types button{min-width:calc(50% - 10px)}#pp_ov .row{grid-column:auto}}`; // 夜晚街機風（2026-12）
    document.head.appendChild(st);
  }
  var diff = PE.DIFFS[di] || PE.DIFFS[0];
  S = PE.createGame(PE.makeLevel(di)); var level = S.level, ME = "me";
  var mode = "place", ptype = "straight", prot = 0, pending = null, lastTick = performance.now(), raf = 0, ended = false, qlock = false, hit = null;
  var pop = "";
  var N = level.size;
  // 像素圖：沿用首頁的像素圖工具（pxURL）；沒有時退回 emoji
  var IMG = {};
  if (typeof PXA !== "undefined" && typeof pxURL === "function") {
    if (!PXA.spr.rock) Object.assign(PXA.spr, {
      rock: "............|....kkkkk...|...khhhhhk..|..khwwhhhhk.|.khwhhhhhhhk|.khhhhhhhhhk|khhhhhhhhtth|khhhhhhhtttk|khhhhhttttk.|kkhhttttttkk|.kkkkkkkkkk.|............",
      tap: "...kkkkkk...|...krrrrk...|....khhk....|.kkkkhhkkkkk|khhhhhhhhhhk|khhwwwwhhhhk|khhhhhhhhhkk|khhkkkkkkk..|khhk........|khhk........|kkkk........|.bb.........",
      splash: "b....bb....b|.b...bb...b.|..bb.bb.bb..|...bbbbbb...|.bbbwwwwbbb.|bbbwwwwwwbbb|bbbwwwwwwbbb|.bbbwwwwbbb.|...bbbbbb...|..bb.bb.bb..|.b...bb...b.|b....bb....b"
    });
    if (!PXA.spr.tank) Object.assign(PXA.spr, { // 機器版：齒輪、儀表、水箱（沒水／有水）
      gear: "....kkkk....|.kkkkhhkkkk.|.khhhhhhhhk.|.khhhhhhhhk.|kkhhhkkhhhkk|khhhkttkhhhk|khhhkttkhhhk|kkhhhkkhhhkk|.khhhhhhhhk.|.khhhhhhhhk.|.kkkkhhkkkk.|....kkkk....",
      gauge: "...kkkkkk...|..khhhhhhk..|.khwwwwwwhk.|khwwwwwwrwhk|khwwwwwrwwhk|khwwwwrwwwhk|khwwwkkwwwhk|khwwwwwwwwhk|.khwgyyorhk.|..khhhhhhk..|...kkkkkk...|....khhk....",
      tank0: "..kkkkkkkk..|.khhhhhhhhk.|khwwhhhhhhhk|kkkkkkkkkkkk|khkttttttkhk|khkttttttkhk|khkttttttkhk|khkttttttkhk|kkkkkkkkkkkk|khhhhhhhhhhk|.kkkkkkkkkk.|.kk......kk.",
      tank: "..kkkkkkkk..|.khhhhhhhhk.|khwwhhhhhhhk|kkkkkkkkkkkk|khkbwbbbbkhk|khkbbbbbbkhk|khkbbbbbbkhk|khkbbbbbbkhk|kkkkkkkkkkkk|khhhhhhhhhhk|.kkkkkkkkkk.|.kk......kk."
    });
    (isl ? ["gear", "gauge", "tank", "tank0", "tap", "splash"] : ["rock", "tap", "house", "splash"]).forEach(function (n) { var im = new Image(); im.src = pxURL(n); IMG[n] = im; });
  }
  function icon(n, emo, x, y, z) { // 把圖畫在格子中央
    var im = IMG[n], mx = x * cs + cs / 2, my = y * cs + cs / 2;
    if (im && im.complete && im.naturalWidth) { var w = cs * z; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, mx - w / 2, my - w * im.naturalHeight / im.naturalWidth / 2, w, w * im.naturalHeight / im.naturalWidth); }
    else { ctx.font = Math.floor(cs * z * .8) + "px sans-serif"; ctx.fillStyle = "#000"; ctx.fillText(emo, mx, my + 2); }
  }

  app.innerHTML = topbar(isl ? T : T + "・" + diff.name) +
    '<div id="pp"' + (isl ? ' class="mach"' : "") + '><div class="hud"><span id="pp_st"></span><span id="pp_cnt"></span></div>' +
    '<div class="wrap" id="pp_wrap"><canvas id="pp_c"></canvas></div>' +
    '<div class="modes"><button data-m="place">➕ 放水管</button><button data-m="remove">🗑️ 拆掉</button></div>'+
    '<div class="row"><button class="ghost" id="pp_skip" style="flex:1">⏭ 跳過這回合（不答題，水流前進一格）</button></div>' +
    '<div class="types" id="pp_types">' + PE.TYPES.map(function (t) { return '<button data-t="' + t + '"><canvas width="88" height="88"></canvas><span>' + PE.NAMES[t] + ' <b></b></span></button>'; }).join("") +
    '<button id="pp_rot" style="flex-basis:100%;min-height:44px">↻ 轉換放置方向</button></div>' +
    '<div class="mv"><div class="msg" id="pp_msg">先選動作，再點格子，答對題目才會執行。每答一題（對或錯）算一回合，水流等完出發回合後，每回合前進一格</div></div><div id="pp_log"></div>' +
    '<div id="pp_ov"><div class="box" id="pp_box"></div></div></div>';
  back();

  var cv = $("#pp_c"), ctx = cv.getContext("2d"), cs = 40, dpr = window.devicePixelRatio || 1;
  var lastTxt = {};
  function setTxt(id, v) { if (lastTxt[id] !== v) { lastTxt[id] = v; $("#" + id).textContent = v; } }
  function say(m) { setTxt("pp_msg", m); }
  function log(m) { var d = document.createElement("div"); d.textContent = m; var L = $("#pp_log"); L.insertBefore(d, L.firstChild); while (L.childNodes.length > 20) L.removeChild(L.lastChild); }

  function layout() {
    var w = (window.innerWidth >= 900 ? $("#pp").clientWidth - 390 : $("#pp").clientWidth - 14) - (isl ? 32 : 0);
    cs = Math.max(36, Math.floor(Math.min(w, 640, Math.max(420, window.innerHeight - 190)) / N));
    cv.style.width = cs * N + "px"; cv.style.height = cs * N + "px";
    cv.width = cs * N * dpr; cv.height = cs * N * dpr;
  }
  window.addEventListener("resize", layout);
  cleanup = function () { cancelAnimationFrame(raf); window.removeEventListener("resize", layout); };

  /* ---------- 繪製 ---------- */
  function pt(cx, cy, d, f) { return [cx + DX[d] * cs * 0.5 * f, cy + DY[d] * cs * 0.5 * f]; }
  var C1 = isl ? "#d98a4a" : "#9aa3c7", C2 = isl ? "#f2bd85" : "#cfd6ee"; // 機器裡用銅管，才不會和鐵板混在一起
  // 畫一根水管。fill[d] = 0..1 該開口的水量；entry[d]=true 表示水從邊緣往中心填
  function drawPipe(c, size, type, rot, fill, entry, alpha) {
    var ops = PE.openings(type, rot), cx = size / 2, cy = size / 2;
    function P(d, f) { return [cx + DX[d] * size * 0.5 * f, cy + DY[d] * size * 0.5 * f]; }
    c.save(); c.globalAlpha = alpha == null ? 1 : alpha; c.lineCap = "butt";
    function seg(w, col, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    function dot(r, col) { c.fillStyle = col; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
    ops.forEach(function (d) { seg(size * 0.5, "#130c33", [cx, cy], P(d, 1)); }); dot(size * 0.25, "#130c33");
    ops.forEach(function (d) { seg(size * 0.38, C1, [cx, cy], P(d, 1)); }); dot(size * 0.19, C1);
    ops.forEach(function (d) { seg(size * 0.2, C2, [cx, cy], P(d, 1)); }); dot(size * 0.1, C2);
    ops.forEach(function (d) { seg(size * 0.58, "#130c33", P(d, 1), P(d, .8)); seg(size * 0.46, C1, P(d, 1), P(d, .86)); }); // 接口
    if (fill) {
      var any = false;
      ops.forEach(function (d) {
        var f = fill[d] || 0; if (f <= 0) return; any = true;
        if (entry && entry[d]) seg(size * 0.28, "#38bdf2", P(d, 1), P(d, 1 - f)); else seg(size * 0.28, "#38bdf2", [cx, cy], P(d, f));
      });
      if (any) dot(size * 0.14, "#38bdf2");
    }
    c.restore();
  }
  function cellFill(x, y, p) {
    var k = x + "," + y, pipe = S.pipes[k]; if (!pipe) return null;
    var ops = PE.openings(pipe.type, pipe.rot), fill = {}, entry = {}, w = S.wet[k], front = null;
    if (!w) return null;
    S.fronts.forEach(function (f) { if (f.x === x && f.y === y) front = f; });
    if (front) {
      var e = PE.opp(front.d);
      ops.forEach(function (d) { if (d === e) { entry[d] = true; fill[d] = p; } else fill[d] = 0; });
    } else ops.forEach(function (d) { fill[d] = 1; entry[d] = w.ins.indexOf(d) >= 0; });
    return { fill: fill, entry: entry };
  }
  var cols = ["#ffd6c9", "#cfe8ff", "#d9f2c2", "#ffe9a8"];
  // 機器內部：一塊塊鐵板，四角有螺絲，有些有散熱孔或電線
  function plate(x, y) {
    var u = cs / 16, X = x * cs, Y = y * cs, r = function (c, a, b, w, h) { ctx.fillStyle = c; ctx.fillRect(X + a * u, Y + b * u, w * u, h * u); }, k = (x * 7 + y * 13 + x * y * 3) % 9;
    r("#1b2b36", 0, 0, 16, 16); r((x + y) % 2 ? "#3a4f5e" : "#334653", .6, .6, 14.8, 14.8); r("#4d6575", .6, .6, 14.8, .9);
    [[2, 2.4], [13, 2.4], [2, 13], [13, 13]].forEach(function (p) { r("#7c93a1", p[0], p[1], 1.2, 1.2); });
    if (k === 1 || k === 5) for (var i = 0; i < 4; i++) r("#1b2b36", 4.5, 4.4 + i * 2.1, 7, 1);
    if (k === 3) { r("#1b2b36", 5, 5, 6, 6); r("#d9432f", 5.8, 5.8, 1.8, 1.8); r("#ffd23f", 8.6, 5.8, 1.8, 1.8); r("#35d08a", 5.8, 8.6, 1.8, 1.8); }
    if (k === 7) { r("#b8553a", 5, .6, 1.2, 14.8); r("#3f8fc4", 7.4, .6, 1.2, 14.8); r("#d8b13a", 9.8, .6, 1.2, 14.8); }
  }
  function draw(now) {
    var p = Math.min(1, (now - lastTick) / 600);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cs * N, cs * N);
    var x, y;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      ctx.fillStyle = (x + y) % 2 ? "#efeaff" : "#dcd3f7";
      ctx.fillRect(x * cs, y * cs, cs, cs);
      if (isl) plate(x, y);
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    level.obstacles.forEach(function (o) { isl ? icon((o.x + o.y) % 3 ? "gear" : "gauge", "⚙️", o.x, o.y, .9) : icon("rock", "🪨", o.x, o.y, .86); });
    // 水源
    var sc = level.source; ctx.save(); ctx.translate(sc.x * cs, sc.y * cs); ctx.fillStyle = "#130c33"; ctx.fillRect(0, 0, cs, cs); ctx.fillStyle = "#38bdf2"; ctx.fillRect(3, 3, cs - 6, cs - 6);
    var o = pt(cs / 2, cs / 2, sc.dir, 1); ctx.lineCap = "butt"; ctx.strokeStyle = "#130c33"; ctx.lineWidth = cs * .5; ctx.beginPath(); ctx.moveTo(cs * .8, cs / 2); ctx.lineTo(o[0], o[1]); ctx.stroke();
    ctx.strokeStyle = "#8fdcff"; ctx.lineWidth = cs * .28; ctx.beginPath(); ctx.moveTo(cs * .8, cs / 2); ctx.lineTo(o[0], o[1]); ctx.stroke(); ctx.restore();
    icon("tap", "💧", sc.x - .06, sc.y, .7);
    // 終點
    var tg = level.target; ctx.fillStyle = "#130c33"; ctx.fillRect(tg.x * cs, tg.y * cs, cs, cs); ctx.fillStyle = S.status === "won" ? "#35d08a" : "#ffd84a"; ctx.fillRect(tg.x * cs + 3, tg.y * cs + 3, cs - 6, cs - 6);
    isl ? icon(S.status === "won" ? "tank" : "tank0", "🛢️", tg.x, tg.y, .8) : icon("house", "🏠", tg.x, tg.y, .74);
    // 水管
    for (var k in S.pipes) {
      var pp = S.pipes[k], f = cellFill(pp.x, pp.y, p);
      ctx.save(); ctx.translate(pp.x * cs, pp.y * cs);
      drawPipe(ctx, cs, pp.type, pp.rot, f && f.fill, f && f.entry, 1); ctx.restore();
    }
    // 預覽（答題中）
    if (pending && pending.mode === "place") {
      ctx.save(); ctx.translate(pending.x * cs, pending.y * cs); drawPipe(ctx, cs, pending.type, pending.rot, null, null, 0.55); ctx.restore();
    }
    if (pending) { ctx.strokeStyle = "#ff7a00"; ctx.lineWidth = 4; ctx.strokeRect(pending.x * cs + 2, pending.y * cs + 2, cs - 4, cs - 4); }
    if (S.failure) icon("splash", "💦", S.failure.x, S.failure.y, .8);
    if (hit) { ctx.strokeStyle = "#d92743"; ctx.lineWidth = 4; ctx.strokeRect(hit.x * cs + 2, hit.y * cs + 2, cs - 4, cs - 4); if (now - hit.t > 600) hit = null; }
  }

  /* ---------- 介面更新 ---------- */
  function icons() {
    app.querySelectorAll("#pp_types button[data-t]").forEach(function (b) {
      var t = b.dataset.t, c = b.querySelector("canvas"), g = c.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 88, 88); drawPipe(g, 88, t, prot, null, null, 1);
      b.querySelector("b").textContent = "×" + S.inv[t]; b.classList.toggle("on", t === ptype && mode === "place"); b.disabled = false;
    });
    app.querySelectorAll(".modes button").forEach(function (b) { b.classList.toggle("on", b.dataset.m === mode); });
  }
  function hud() {
    if (S.status === "flow") {
      var rd = "第 " + (S.rounds + 1) + " 回合・";
      setTxt("pp_st", S.wait > 0 ? rd + "⏳ 水流 " + S.wait + " 回合後流出" : rd + "💧 答完一題，水流前進一格");
    } else setTxt("pp_st", S.status === "won" ? "🎉 成功！" : "💥 失敗");
    setTxt("pp_cnt", "水管 " + PE.counts(S) + " 根");
  }

  /* ---------- 答題 → 執行 ---------- */
  var LABEL = { place: "放水管", rotate: "轉水管", remove: "拆水管" };
  function closeModal() { $("#pp_ov").style.display = "none"; pending = null; qlock = false; }
  function run(act) {
    var r;
    if (act.mode === "place") r = PE.place(S, ME, act.x, act.y, act.type, act.rot, "o" + Date.now() + Math.random());
    else if (act.mode === "rotate") r = PE.rotate(S, ME, act.x, act.y, "o" + Date.now() + Math.random());
    else r = PE.remove(S, ME, act.x, act.y, "o" + Date.now() + Math.random());
    if (r.ok) { log("✅ " + LABEL[act.mode] + "（" + (act.x + 1) + "," + (act.y + 1) + "）"); say("成功！" + LABEL[act.mode]);
    }
    else { say("這步沒成功：" + (PP_ERR[r.err] || r.err)); log("⚠️ " + (PP_ERR[r.err] || r.err)); hit = { x: act.x, y: act.y, t: performance.now() }; }
    icons(); return r.ok;
  }
  function ask(act) {
    if (pending || ended) return; pending = act;
    var q = mk(shuf(bank)[0]);
    $("#pp_box").innerHTML = '<b>' + LABEL[act.mode] + '：答對才會執行</b><div class="q">' + esc(q.q) + '</div><div class="opts">' +
      q.opts.map(function (o) { return '<button data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join("") + '</div>' +
      '<div class="row"><button class="ghost" id="pp_cancel">取消</button></div>';
    $("#pp_ov").style.display = "flex"; qlock = false;
    $("#pp_cancel").onclick = closeModal;
    $("#pp_box").querySelectorAll("[data-o]").forEach(function (b) {
      b.onclick = function () {
        if (qlock || ended) return; qlock = true;
        var ok = b.dataset.o === q.a; b.classList.add(ok ? "ok" : "bad");
        var did = false;
        if (ok) { var a = pending; did = run(a); }
        else {
          $("#pp_box").querySelectorAll("[data-o]").forEach(function (x) { if (x.dataset.o === q.a) x.classList.add("ok"); });
          addWrong(sname || "本機", q.q, q.a, b.dataset.o); say("答錯了，這步取消"); log("❌ 答錯，" + LABEL[act.mode] + "取消");
        }
        setTimeout(function () { if (ended) return; closeModal(); if (ok ? did : true) endRound(); }, ok ? 350 : 1100);
      };
    });
  }

  /* ---------- 操作 ---------- */
  app.querySelectorAll(".modes button").forEach(function (b) { b.onclick = function () { mode = b.dataset.m; icons(); say(mode === "place" ? "選水管種類，點空格放下去" : "點自己的水管，拆掉還給水管庫"); }; });
  app.querySelectorAll("#pp_types button[data-t]").forEach(function (b) { b.onclick = function () { ptype = b.dataset.t; mode = "place"; icons(); }; });
  $("#pp_rot").onclick = function () { prot = (prot + 1) % 4; icons(); };
  cv.addEventListener("pointerdown", function (e) {
    if (ended || pending) return;
    var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / cs), y = Math.floor((e.clientY - r.top) / cs);
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    var k = x + "," + y, pipe = S.pipes[k], why = null;
    if (mode === "place") {
      if (pipe) why = "occupied"; else if (S.obst[k] || (x === level.source.x && y === level.source.y) || (x === level.target.x && y === level.target.y)) why = "blocked";
      else if (!(S.inv[ptype] > 0)) why = "no_stock";
    } else if (!pipe) why = "no_pipe"; else if (pipe.by !== ME) why = "not_owner"; else if (PE.isWet(S, x, y)) why = "locked";
    if (why) { say(PP_ERR[why]); hit = { x: x, y: y, t: performance.now() }; return; }
    ask({ mode: mode, x: x, y: y, type: ptype, rot: prot });
  });

  /* ---------- 迴圈與結算 ---------- */
  function finish() {
    ended = true; var won = S.status === "won";
    if (isl) {
      $("#pp_box").innerHTML = pxI(won ? "tank" : "splash", 96) + '<h2 style="margin:0 0 8px">' + (won ? "水箱修好了！" : "漏水了！") + '</h2><p>' +
        (won ? "水流到水箱裡了。" : S.failure.reason === "blocked" ? "水撞到機器的零件了！" : PP_FAIL[S.failure.reason]) + '</p><div class="row">' + (won ? "" : '<button id="pp_again">再試一次</button>') + '<button class="' + (won ? "" : "ghost") + '" id="pp_isl">回小島</button></div>';
      $("#pp_ov").style.display = "flex"; pending = null;
      if (!won) $("#pp_again").onclick = isl.again; $("#pp_isl").onclick = won ? isl.win : isl.quit; return;
    }
    addStat("pipe", sname || "本機", won ? 1 : 0, PE.counts(S));
    if (won && typeof awardBadge === "function") awardBadge("pipe_" + diff.id, { easy: "💧", mid: "🌊", hard: "🔧" }[diff.id] || "🔧", "水管工・" + diff.name + "通關");
    var st = S.stats[ME] || { place: 0, rotate: 0, remove: 0 };
    $("#pp_box").innerHTML = (typeof pxI === "function" ? pxI(won ? "trophy" : "splash", 96) : "") + '<h2 style="margin:0 0 8px">' + (won ? "🎉 水流到終點了！" : "💥 失敗了") + '</h2>' +
      '<p>' + (won ? "太棒了，管線接通！" : (PP_FAIL[S.failure && S.failure.reason] || "")) + '</p>' +
      '<p style="color:var(--mute)">放 ' + st.place + ' 次・拆 ' + st.remove + ' 次</p>' +
      '<div class="row"><button id="pp_again">再玩一次</button><button class="ghost" id="pp_home">回首頁</button></div>';
    $("#pp_ov").style.display = "flex"; pending = null;
    $("#pp_again").onclick = function () { go(pipePlay, di); }; $("#pp_home").onclick = function () { go(home); };
  }
  function endRound() {
    if (ended || S.status !== "flow") return;
    lastTick = performance.now();
    var ev = PE.tick(S);
    {
      ev.forEach(function (e) {
        if (e.t === "move") log("💧 水流到 (" + (e.x + 1) + "," + (e.y + 1) + ")");
        if (e.t === "fail") log("💥 " + PP_FAIL[e.reason]);
        if (e.t === "win") log("🎉 抵達終點");
      });
      if (S.status !== "flow") finish();
    }
    hud(); icons();
  }
  $("#pp_skip").onclick = function () { if (pending || ended) return; log("⏭ 跳過回合"); endRound(); };
  function loop(now) { raf = requestAnimationFrame(loop); hud(); draw(now); }
  layout(); icons(); hud();
  if (isl) {
    $("#pp_box").innerHTML = pxI("tank0", 96) + '<h2 style="margin:0 0 8px">修理水箱</h2><ul class="rule"><li>接好水管，讓水從水龍頭流到水箱。</li><li>選水管，再點格子。答對題目，水管才會裝上去。</li><li>每答一題，水就前進一格，要先想好！</li></ul><div class="row"><button id="pp_go">開始</button></div>';
    $("#pp_ov").style.display = "flex"; $("#pp_go").onclick = closeModal;
  }
  raf = requestAnimationFrame(loop);
}
