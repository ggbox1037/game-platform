/* 國字小書法家・平台版：把原作當獨立頁面（calligraphy.html）嵌進平台，避免全域變數與樣式互相干擾。
 * 溝通：iframe → 平台 'ready'（載入進度）、'save'（存進度）、'level'（通關 → 發徽章＋記成績）。
 * 進度依學生姓名存在本機。使用平台全域：app、topbar、bindBack、ls、sname、addStat、awardBadge */
function calligraphyGame() {
  var KEY = "cg_" + (sname || "guest"), loaded = false;
  var BADGE = { 1: ["🖌️", "控筆"], 2: ["✍️", "筆順"], 3: ["🧩", "結構"], 4: ["🏆", "寫得好看"] };
  app.innerHTML = topbar("🖌️ 國字小書法家") +
    '<iframe id="cg_f" src="calligraphy.html" title="國字小書法家" style="width:100%;height:calc(100vh - 96px);height:calc(100dvh - 96px);min-height:520px;border:0;border-radius:12px;background:#fff"></iframe>';
  bindBack();
  var fr = document.getElementById("cg_f");
  function onMsg(e) {
    if (!fr || e.source !== fr.contentWindow) return;
    var d = e.data; if (!d || d.src !== "calligraphy") return;
    if (d.type === "ready") {
      var data = null; try { data = JSON.parse(ls(KEY) || "null"); } catch (x) {}
      loaded = true; fr.contentWindow.postMessage({ src: "platform", type: "load", data: data }, "*");
    } else if (d.type === "save" && loaded && d.data) { ls(KEY, JSON.stringify(d.data)); }
    else if (d.type === "level" && BADGE[d.level]) {
      var b = BADGE[d.level];
      if (awardBadge("cg" + d.level, b[0], "國字小書法家・第" + d.level + "關 " + b[1])) addStat("calligraphy", sname || "本機", Math.min(15, d.stars | 0), 15);
    }
  }
  window.addEventListener("message", onMsg);
  cleanup = function () { window.removeEventListener("message", onMsg); };
}
