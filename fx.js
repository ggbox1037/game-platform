/* 特效與音效（所有遊戲都可以用）
 * 圖：fx.png，取自 8way-pixel-effects（CC0，可自由使用）。要和 index.html 放在同一層。
 * 用法：FX.load() 進遊戲時呼叫一次；FX.play("cut",元素,{size:1.2,x:.5,y:.5,delay:0})；FX.snd("ok")；FX.stop() 離開時呼叫。
 * 平板設定「減少動態效果」時不播特效；圖沒載入時遊戲照常進行。 */
var FX = (function () {
  // 名稱: [圖上的 y, 每格寬, 每格高, 格數, 每秒幾格]
  var A = { cut: [0, 62, 88, 8, 20], crit: [88, 66, 114, 16, 22], claw: [202, 42, 40, 8, 20], stars: [242, 88, 80, 16, 16],
    shield: [322, 100, 76, 16, 20], item: [398, 106, 101, 16, 18], level: [499, 52, 93, 16, 18], chest: [592, 66, 89, 16, 16], fire: [681, 101, 103, 16, 18] };
  // 音效: 每個音 [頻率, 開始秒, 長度秒, 波形, 音量, 滑到的頻率]
  var N = {
    ok: [[660, 0, .09, "square", .05], [880, .09, .16, "square", .05]],
    hit: [[320, 0, .14, "sawtooth", .07, 90]],
    crit: [[520, 0, .1, "sawtooth", .07, 160], [180, .08, .22, "square", .07, 60]],
    bad: [[260, 0, .14, "triangle", .12], [196, .14, .24, "triangle", .12]],
    hurt: [[200, 0, .2, "sawtooth", .07, 70]],
    block: [[1200, 0, .06, "square", .05], [1600, .05, .16, "triangle", .1]],
    item: [[784, 0, .08, "square", .05], [1047, .08, .08, "square", .05], [1319, .16, .16, "square", .05]],
    down: [[440, 0, .1, "square", .05], [330, .1, .1, "square", .05], [587, .22, .2, "square", .05]],
    meet: [[220, 0, .1, "square", .05], [277, .12, .1, "square", .05], [330, .24, .2, "square", .05]],
    level: [[523, 0, .08, "square", .05], [659, .08, .08, "square", .05], [784, .16, .08, "square", .05], [1047, .24, .24, "square", .05]],
    chest: [[392, 0, .12, "triangle", .12], [523, .14, .12, "triangle", .12], [784, .28, .3, "triangle", .12]],
    win: [[523, 0, .14, "square", .05], [523, .16, .1, "square", .05], [659, .28, .14, "square", .05], [784, .44, .14, "square", .05], [1047, .6, .45, "square", .05]],
    lose: [[392, 0, .2, "triangle", .12], [330, .22, .2, "triangle", .12], [262, .44, .45, "triangle", .12]]
  };
  var img = null, ac = null, live = [];
  function muted() { return ls("snd_v1") === "0"; }
  function wake() { // 平板規定：要在按下畫面時才能開聲音
    if (muted()) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume().catch(function () {}); } catch (e) { ac = null; }
  }
  ["pointerup", "keydown"].forEach(function (e) { document.addEventListener(e, function () { if (ac && ac.state !== "running") wake(); }, true); });
  function load() { if (!img) { img = new Image(); img.onerror = function () { img = null; }; img.src = "fx.png"; } wake(); }
  function snd(n) {
    if (muted() || !ac || ac.state !== "running" || !N[n]) return;
    var t0 = ac.currentTime + .01;
    N[n].forEach(function (s) {
      var o = ac.createOscillator(), g = ac.createGain(), t = t0 + s[1], end = t + s[2];
      o.type = s[3]; o.frequency.setValueAtTime(s[0], t); if (s[5]) o.frequency.exponentialRampToValueAtTime(s[5], end);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s[4], t + .008); g.gain.exponentialRampToValueAtTime(.0005, end);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(end + .02);
    });
  }
  function calm() { return !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches); }
  /* 在元素上播一次特效；size 是特效高度相對於元素高度的倍數。回傳播放毫秒數，沒有播就是 0 */
  function play(n, el, o) {
    var a = A[n]; o = o || {};
    if (!a || !el || !img || !img.complete || !img.naturalWidth || calm()) return 0;
    var L = { on: true, d: null }, wait = o.delay || 0, t0 = performance.now() + wait, k = 1;
    live.push(L);
    function end() { L.on = false; if (L.d && L.d.parentNode) L.d.parentNode.removeChild(L.d); live = live.filter(function (x) { return x !== L; }); }
    L.end = end;
    function tick(t) {
      if (!L.on) return;
      if (t < t0) { requestAnimationFrame(tick); return; }
      if (!L.d) {
        var r = el.getBoundingClientRect(); if (!r.width || !r.height) { end(); return; }
        k = r.height * (o.size || 1) / a[2]; var d = L.d = document.createElement("div"), w = a[1] * k, h = a[2] * k;
        d.className = "fxs"; d.setAttribute("aria-hidden", "true");
        d.style.cssText = "position:fixed;pointer-events:none;z-index:101;image-rendering:pixelated;background:url(fx.png) no-repeat;width:" + w + "px;height:" + h + "px;left:" +
          (r.left + r.width * (o.x === undefined ? .5 : o.x) - w / 2) + "px;top:" + (r.top + r.height * (o.y === undefined ? .5 : o.y) - h / 2) + "px;background-size:" + img.naturalWidth * k + "px " + img.naturalHeight * k + "px";
        document.body.appendChild(d);
      }
      var f = Math.floor((t - t0) / 1000 * a[4]);
      if (f >= a[3]) { end(); return; }
      L.d.style.backgroundPosition = -f * a[1] * k + "px " + -a[0] * k + "px";
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return wait + a[3] / a[4] * 1000;
  }
  function stop() { live.slice().forEach(function (x) { x.end(); }); }
  /* 音效開關按鈕，放進上方工具列；選擇記在這台平板 */
  function button(bar) {
    if (!bar) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "ghost"; b.id = "fx_snd";
    function show() { b.textContent = "音效：" + (muted() ? "關" : "開"); b.setAttribute("aria-pressed", String(!muted())); }
    b.onclick = function () { ls("snd_v1", muted() ? "1" : "0"); show(); if (!muted()) { wake(); snd("ok"); } };
    show(); bar.appendChild(b);
  }
  return { load: load, play: play, snd: snd, stop: stop, button: button };
})();
