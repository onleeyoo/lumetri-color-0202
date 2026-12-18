/* 0202 Lumetri Color — panel UI (CEP).
   Recreates the Premiere Pro 26 Lumetri Color panel and drives the Lumetri Color effect of the target clip.
   Target = first selected video clip, else the topmost clip under the playhead.
   If the clip has no Lumetri yet, the panel shows defaults and adds the effect on the first change. */
(function () {
  "use strict";

  /* ---------------- host bridge ---------------- */
  var CEP = window.__adobe_cep__;
  function host(script) {
    return new Promise(function (res) {
      if (!CEP) { res(""); return; }
      CEP.evalScript(script, function (r) { res(r); });
    });
  }
  function q(s) { return JSON.stringify(s); }
  var lastErr = "";
  function infoNote(t) {
    try { var e = $("#infonote"); if (!e) { e = document.createElement("p"); e.id = "infonote"; e.className = "dimtxt"; e.style.color = "#e8a33d"; $("#reload2").parentNode.parentNode.insertBefore(e, $("#reload2").parentNode.nextSibling); } e.textContent = t; } catch (x) {}
  }
  /* self-heal for installs whose loader marks a good version "bad" when the panel reloads within 4s of starting
     (1.2.11–1.2.19 loaders: a panel docked behind another tab triggered that reload) → this keeps them updating */
  (function selfHeal() {
    try {
      sessionStorage.setItem("lc_blank", "1");               /* old loaders: don't do the 3s "blank panel" reload */
      var c = window.__adobe_cep__, f = window.cep && window.cep.fs, v = window.__APP_VER__;
      if (!c || !f || !v) return;
      var pp = function (x) { return decodeURIComponent(String(x).replace(/^file:\/\//, "")).replace(/^\/([A-Za-z]:)/, "$1"); };
      var root = pp(c.getSystemPath("userData")) + "/Adobe/CEP/LumetriColor0202" + (window.__LC_LANG__ === "ko" ? "ko" : "");
      var r = f.readFile(root + "/state.json"); if (!r || r.err !== 0) return;
      var st = JSON.parse(r.data), ch = false;
      if (String(window.__APP_DIR__ || "").indexOf(root) === 0 && st.booting === v) { st.booting = null; st.ok = v; ch = true; }
      if (st.bad && st.bad.length) { st.bad = []; ch = true; }   /* earlier "bad" marks were almost all this false alarm */
      if (ch) f.writeFile(root + "/state.json", JSON.stringify(st));
    } catch (e) {}
  })();
  /* plain-language reason when Lumetri can't be added to the clip */
  function addFailText(o) {
    var ko = window.__LC_LANG__ === "ko", r = o.reason || "", k = o.kind || "";
    if (r === "locked") return ko ? "트랙이 잠겨 있어서 Lumetri를 넣을 수 없어요. 트랙 잠금(자물쇠)을 풀어주세요." : "The track is locked, so Lumetri can't be added. Unlock the track.";
    if (r === "nofx") return ko ? "프리미어에서 Lumetri 효과를 찾지 못했어요. 정보 탭의 [진단 정보 복사]를 눌러 보내주세요." : "Couldn't find the Lumetri Color effect in Premiere. Use Info → Copy diagnostics and send it to us.";
    if (k === "nested" || k === "multicam" || k === "adjustment") return ko ? "이 클립(중첩·멀티캠·조정 레이어)에는 패널이 Lumetri를 넣지 못했어요. 효과 패널에서 Lumetri 색상을 한 번 직접 넣으면 그다음부터 패널로 조절할 수 있어요." : "The panel couldn't add Lumetri to this clip (nested / multicam / adjustment layer). Drag Lumetri Color onto it once from the Effects panel, then the panel can adjust it.";
    return ko ? "이 클립에 Lumetri를 넣지 못했어요. 효과 패널에서 Lumetri 색상을 한 번 직접 넣으면 그다음부터 패널로 조절할 수 있어요. 계속 그러면 정보 탭의 [진단 정보 복사]를 보내주세요." : "Couldn't add Lumetri to this clip. Drag Lumetri Color onto it once from the Effects panel, then the panel can adjust it. If it keeps happening, use Info → Copy diagnostics and send it to us.";
  }

  /* ---------------- language (Korean edition: the loader sets window.__LC_LANG__ = "ko") ----------------
     Only what is shown on screen changes. Text nodes are swapped by exact match (and a few prefixes for messages),
     so the logic keeps using the English keys. */
  var LANG = window.__LC_LANG__ === "ko" ? "ko" : "en";
  var KO = {
    "Edit": "편집", "Info": "정보", "Source": "소스", "Sequence": "시퀀스", "No clip selected": "선택된 클립 없음", "No sequence": "시퀀스 없음",
    "Lumetri Color": "Lumetri 색상", "Lumetri Color (added on first change)": "Lumetri 색상 (처음 조정할 때 추가)",
    "Basic Correction": "기본 교정", "Input LUT": "LUT 입력", "Auto": "자동", "Reset": "재설정", "Intensity": "강도",
    "Color": "색상", "White Balance": "흰색 균형", "Temperature": "온도", "Tint": "색조", "Saturation": "채도",
    "Light": "조명", "Exposure": "노출", "Contrast": "대비", "Highlights": "밝은 영역", "Shadows": "어두운 영역", "Whites": "흰색", "Blacks": "검정",
    "Creative": "크리에이티브", "Look": "룩", "Adjustments": "조정", "Faded Film": "바랜 필름", "Sharpen": "선명", "Vibrance": "활기", "Tint Balance": "색조 균형",
    "Curves": "곡선", "RGB Curves": "RGB 곡선", "Hue Saturation Curves": "색조 채도 곡선",
    "Hue vs Saturation": "색조 및 채도", "Hue vs Hue": "색조 및 색조", "Hue vs Luma": "색조 및 루마", "Luma vs Saturation": "루마 및 채도", "Saturation vs Saturation": "채도 및 채도",
    "Hue vs Sat": "색조 및 채도", "Luma vs Sat": "루마 및 채도", "Sat vs Sat": "채도 및 채도", "Selector": "선택기",
    "Master": "마스터", "Red": "빨강", "Green": "녹색", "Blue": "파랑",
    "Color Wheels & Match": "색상 휠 및 일치", "Color Wheels": "색상 휠", "Midtones": "미드톤",
    "HSL Secondary": "HSL 보조", "Key": "키", "Set color": "색상 설정", "Add color": "색상 추가", "Remove color": "색상 제거",
    "Show Mask": "마스크 표시", "Invert Mask": "마스크 반전", "Color/Gray": "색상/회색", "Color/Black": "색상/검정", "White/Black": "흰색/검정",
    "Refine": "다듬기", "Denoise": "노이즈 제거", "Blur": "흐림", "Correction": "교정",
    "Vignette": "비네팅", "Amount": "양", "Midpoint": "중간점", "Roundness": "원형률", "Feather": "페더",
    "None": "없음", "Browse…": "찾아보기…", "[Custom]": "[사용자 정의]", "Undo": "실행 취소", "Redo": "다시 실행", "Bypass": "무시",
    "Select a clip in the timeline.": "타임라인에서 클립을 선택하세요.",
    "Pick a color anywhere on screen (Esc to cancel)": "화면에서 색을 찍으세요 (Esc로 취소)",
    "Click a color anywhere on screen (Esc to cancel)": "화면에서 색을 찍으세요 (Esc로 취소)",
    "White balance picker isn't available from a panel": "흰색 균형 스포이드는 이 패널에서 쓸 수 없어요",
    "Auto: no change": "자동: 바뀐 값 없음",
    "Click to add · drag · ⌘/Ctrl-click deletes · double-click resets": "클릭해서 점 추가 · 드래그 · ⌘/Ctrl-클릭으로 삭제 · 더블클릭으로 초기화"
  };
  var KO_PRE = [["Could not apply (", "적용하지 못했어요 ("], ["Couldn't read the clip (", "클립을 읽지 못했어요 ("], ["Auto failed (", "자동 실패 ("],
    ["Couldn't add LUT: ", "LUT를 추가하지 못했어요: "], ["Color picker failed: ", "스포이드 실패: "], ["Panel error: ", "패널 오류: "],
    ["Host script failed to load: ", "스크립트를 불러오지 못했어요: "], ["Updating to v", "업데이트 중 v"]];
  function T(s) {
    if (LANG !== "ko" || typeof s !== "string") return s;
    var t = s.trim(); if (!t) return s;
    if (KO.hasOwnProperty(t)) return s.replace(t, KO[t]);
    for (var i = 0; i < KO_PRE.length; i++) { var k0 = KO_PRE[i][0].trim(); if (t.indexOf(k0) === 0) return s.replace(k0, KO_PRE[i][1].trim()); }
    return s;
  }
  function trNode(n) {
    if (n.nodeType === 3) { var v = n.nodeValue, w = T(v); if (w !== v) n.nodeValue = w; return; }
    if (n.nodeType !== 1 || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
    if (n.title) { var tt = T(n.title); if (tt !== n.title) n.title = tt; }
    for (var c = n.firstChild; c; c = c.nextSibling) trNode(c);
  }
  function startI18n() {
    if (LANG !== "ko") return;
    document.documentElement.lang = "ko";
    trNode(document.body);
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === "characterData") trNode(m.target);
          else for (var i = 0; i < m.addedNodes.length; i++) trNode(m.addedNodes[i]);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }

  /* make sure our host script is loaded in Premiere's (shared) ExtendScript engine */
  var hostOk = false, hostFresh = false;
  function extPath() {
    if (window.__APP_DIR__) return window.__APP_DIR__;   /* loader: folder of the version that is running (update or installed) */
    try { return decodeURIComponent(String(CEP.getSystemPath("extension")).replace(/^file:\/\//, "")).replace(/^\/([A-Za-z]:)/, "$1"); } catch (e) { return ""; }
  }
  function ensureHost(force) {
    if (!hostFresh) { hostFresh = true; force = true; }   /* first call of this panel load: always load our own host (an update may have changed it) */
    if (hostOk && !force) return Promise.resolve(true);
    return host("typeof LC0202").then(function (t) {
      if (t === "object" && !force) { hostOk = true; return true; }
      return host("try{$.evalFile(new File(" + q(extPath() + "/jsx/host.jsx") + "));typeof LC0202}catch(e){'ERR '+e}").then(function (r) {
        hostOk = r === "object";
        if (!hostOk) msg("Host script failed to load: " + r);
        return hostOk;
      });
    });
  }
  function safe(fn) { try { fn(); } catch (e) { console.error(e); setTimeout(function () { msg("Panel error: " + (e && e.message || e)); }, 0); } }
  window.addEventListener("error", function (e) { msg("Panel error: " + (e.message || e)); });
  /* Node (CEP --enable-nodejs) */
  function nreq(m) {
    try { if (typeof require === "function") return require(m); } catch (e) {}
    try { if (window.require) return window.require(m); } catch (e) {}
    try { if (window.cep_node && window.cep_node.require) return window.cep_node.require(m); } catch (e) {}
    return null;
  }
  var IS_WIN = /^win/i.test((typeof navigator !== "undefined" && navigator.platform) || "") || (function () { try { return nreq("os").platform() === "win32"; } catch (e) { return false; } })();
  function penv(k) { try { var pr = typeof process !== "undefined" ? process : nreq("process"); return pr.env[k] || ""; } catch (e) { return ""; } }
  function bad(r) { return !r || /^EvalScript error|^ERR /.test(r); }

  /* ---------------- constants ---------------- */
  var HUE_OFFSET = 90;       /* screen angle of red on the wheels (red on top, like Lumetri) */
  var HUE_CURVE_START = 180; /* hue (deg) at x=0 on hue curves — Lumetri: cyan at the left edge, red in the middle */

  var DEF = {
    basicOn: true, inLut: 0, lutIntensity: 50, temp: 0, tint: 0, sat: 100, exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0,
    creOn: true, look: 0, creIntensity: 100, faded: 0, cSharpen: 0, vibrance: 0, cSat: 100, tintBal: 0,
    curvesOn: true, rgbOn: true, hscOn: true,
    wheelsOn: true,
    hslOn: true, showMask: false, invMask: false, denoise: 0, blur: 0, hTemp: 0, hTint: 0, hContrast: 0, hSharpen: 0, hSat: 100,
    maskMode: 0, hslUseH: false, hslUseS: false, hslUseL: false,
    vigOn: true, vAmount: 0, vMid: 50, vRound: 0, vFeather: 50
  };
  var IDENT_RGB = { Master: [[0, 0], [1, 1]], Red: [[0, 0], [1, 1]], Green: [[0, 0], [1, 1]], Blue: [[0, 0], [1, 1]] };
  var HUE_CURVES = [
    { key: "Hue vs Sat", label: "Hue vs Saturation", bg: "hue", cyc: true },
    { key: "Hue vs Hue", label: "Hue vs Hue", bg: "hue", cyc: true },
    { key: "Hue vs Luma", label: "Hue vs Luma", bg: "hue", cyc: true },
    { key: "Luma vs Sat", label: "Luma vs Saturation", bg: "luma", cyc: false },
    { key: "Sat vs Sat", label: "Saturation vs Saturation", bg: "sat", cyc: false }
  ];

  /* ---------------- state ---------------- */
  var S = {
    v: clone(DEF),
    rgb: clone(IDENT_RGB),
    hc: {},             /* key -> [[x,y],...] */
    wheels: { Shadows: { a: 0, m: 0, l: 0.5 }, Midtones: { a: 0, m: 0, l: 0.5 }, Highlights: { a: 0, m: 0, l: 0.5 } },
    corr: { Shadows: { a: 0, m: 0, l: 0.5 }, Midtones: { a: 0, m: 0, l: 0.5 }, Highlights: { a: 0, m: 0, l: 0.5 } },
    hsl: "", hk: { H: [0.5, 0, 0], S: [0.5, 0, 0], L: [0.5, 0, 0] },
    has: false, count: 0, inst: -1, clipId: "", clip: "",
    chan: "Master",
    busy: 0, lastTouch: 0
  };
  HUE_CURVES.forEach(function (c) { S.hc[c.key] = []; });

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }

  /* ---------------- formats ---------------- */
  function f2(n) { return (Math.round(n * 10000) / 10000).toFixed(4); }
  function rgbToStr(c) {
    return ["Master", "Red", "Green", "Blue"].map(function (k) {
      var p = c[k];
      return k + ":" + p.length + ":" + p.map(function (pt) { return f2(pt[0]) + "," + f2(pt[1]) + ","; }).join("");
    }).join(";");
  }
  function strToRgb(s) {
    var out = clone(IDENT_RGB);
    if (!s) return out;
    s.split(";").forEach(function (part) {
      var m = /^(\w+):(\d+):(.*)$/.exec(part);
      if (!m || !out[m[1]]) return;
      var nums = m[3].split(",").filter(function (x) { return x !== ""; }).map(Number);
      var pts = [];
      for (var i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
      if (pts.length >= 2) out[m[1]] = pts;
    });
    return out;
  }
  /* hue curves: Lumetri stores x with red at 0, but draws them with red in the middle (cyan at the edges)
     → shift by half a turn between what is stored and what is drawn (checked by rendering in Premiere 27) */
  function hcFromData(def, pts) { return def.cyc ? pts.map(function (p) { return [((p[0] + 0.5) % 1 + 1) % 1, p[1]]; }) : pts; }
  function hcToData(def, pts) { return (def.cyc ? pts.map(function (p) { return [((p[0] + 0.5) % 1 + 1) % 1, p[1]]; }) : pts).sort(function (a, b) { return a[0] - b[0]; }); }
  function hcToStr(p) { return p.length + ":" + p.map(function (pt) { return f2(pt[0]) + "," + f2(pt[1]) + ","; }).join(""); }
  function strToHc(s) {
    var m = /^(\d+):(.*)$/.exec(s || "");
    if (!m) return [];
    var nums = m[2].split(",").filter(function (x) { return x !== ""; }).map(Number), pts = [];
    for (var i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
    return pts;
  }
  function wheelsToStr(w) {
    return ["Shadows", "Midtones", "Highlights"].map(function (k) {
      return k + ":" + w[k].a.toFixed(2) + "," + w[k].m.toFixed(4) + "," + w[k].l.toFixed(4);
    }).join(";");
  }
  function strToWheels(s) {
    var o = { Shadows: { a: 0, m: 0, l: 0.5 }, Midtones: { a: 0, m: 0, l: 0.5 }, Highlights: { a: 0, m: 0, l: 0.5 } };
    (s || "").split(";").forEach(function (part) {
      var m = /^(\w+):([-\d.]+),([-\d.]+),([-\d.]+)/.exec(part);
      if (m && o[m[1]]) o[m[1]] = { a: +m[2], m: +m[3], l: +m[4] };
    });
    return o;
  }

  /* ---------------- send queue ---------------- */
  var pend = { nums: {}, strs: {} }, sending = false, needState = false;
  function queueNum(k, v) { pend.nums[k] = v; gNum[k] = 1; S.lastTouch = Date.now(); flush(); scheduleGesture(); }
  function queueStr(k, v) { pend.strs[k] = v; gStr[k] = v; S.lastTouch = Date.now(); flush(); scheduleGesture(); }

  /* ---------------- Premiere undo ----------------
     While dragging, values go out live (not recorded). When the gesture ends (mouse up / short pause) the panel sends a
     "commit": Premiere gets the before→after change through QE, which IS recorded → one ⌘Z in Premiere = one panel change. */
  var COMM = { n: {}, s: {} }, gNum = {}, gStr = {}, gT = 0;
  /* while the mouse is still down, wait for the release (a commit mid-drag made the picture blink) */
  function scheduleGesture() { clearTimeout(gT); gT = setTimeout(function () { if (S.dragging) { scheduleGesture(); return; } endGesture(); }, 450); }
  function endGesture() {
    clearTimeout(gT);
    var c = {}, sc = {}, any = false;
    Object.keys(gNum).forEach(function (k) {
      var to = S.v[k], from = COMM.n[k];
      if (typeof to === "number" && typeof from === "number" && Math.abs(to - from) > 1e-9) { c[k] = { from: from, to: to }; any = true; }
      COMM.n[k] = to;
    });
    Object.keys(gStr).forEach(function (k) {
      var to = gStr[k], from = COMM.s[k];
      if (from !== undefined && from !== to) { sc[k] = { from: from, to: to }; any = true; }
      COMM.s[k] = to;
    });
    gNum = {}; gStr = {};
    if (!any) return;
    pend.commit = Object.assign(pend.commit || {}, c); pend.scommit = Object.assign(pend.scommit || {}, sc);
    flush();
  }
  window.addEventListener("mouseup", function () { if (Object.keys(gNum).length || Object.keys(gStr).length) setTimeout(endGesture, 30); });

  /* ---------------- history (undo) ----------------
     Premiere doesn't record scripted Lumetri value changes as undo steps, so ⌘Z in Premiere removes the
     whole effect we added. We keep our own per-clip history:
       • ⌘Z / ⇧⌘Z while the panel has focus → step back / forward through the panel's own history
       • ⌘Z in Premiere that removes the Lumetri effect → we put the effect back with the previous settings
         (only while there are earlier steps; at the very first step the removal is kept = "no Lumetri") */
  var HIST = {};            /* clipId -> { list: [snap], i: index } */
  var commitT = 0, restoring = false;
  function snap() {
    return JSON.stringify({ has: S.has, v: S.v, rgb: S.rgb, hc: S.hc, wheels: S.wheels, corr: S.corr, hsl: S.hsl });
  }
  function hist() { if (!S.clipId) return null; return HIST[S.clipId] || (HIST[S.clipId] = { list: [], i: -1 }); }
  function seedHistory() { var hh = hist(); if (hh && !hh.list.length) { hh.list.push(snap()); hh.i = 0; } }
  function scheduleCommit() {
    if (restoring) return;
    clearTimeout(commitT);
    commitT = setTimeout(commit, 450);
  }
  function commit() {
    var hh = hist(); if (!hh) return;
    var cur = snap(), cs = JSON.parse(cur); cs.has = true; cur = JSON.stringify(cs);
    if (hh.list[hh.i] === cur) return;
    hh.list = hh.list.slice(0, hh.i + 1); hh.list.push(cur);
    if (hh.list.length > 200) hh.list.shift();
    hh.i = hh.list.length - 1;
    redrawAll();
  }
  function applySnap(str, why) {
    var o = JSON.parse(str);
    restoring = true;
    S.v = o.v; S.rgb = o.rgb; S.hc = o.hc; S.wheels = o.wheels; S.corr = o.corr; S.hsl = o.hsl;
    Object.keys(S.v).forEach(function (k) { if (k in DEF) pend.nums[k] = S.v[k]; });
    pend.strs["RGB Curves"] = rgbToStr(S.rgb);
    HUE_CURVES.forEach(function (c) { pend.strs[c.key] = hcToStr(hcToData(c, S.hc[c.key] || [])); });
    pend.strs["Color Wheels"] = wheelsToStr(S.wheels);
    pend.strs["Correction"] = wheelsToStr(S.corr);
    if (S.hsl) pend.strs["HSL Secondary"] = S.hsl;
    S.lastTouch = Date.now();
    flush(); redrawAll();
    setTimeout(function () { restoring = false; }, 50);
    if (why) { msg(why); setTimeout(function () { if ($("#msg").textContent === T(why)) msg(""); }, 2200); }
  }
  function panelUndo(dir) {
    var hh = hist(); if (!hh) return;
    clearTimeout(commitT); commit();
    var ni = hh.i + dir;
    if (ni < 0 || ni >= hh.list.length) return;
    var o = JSON.parse(hh.list[ni]);
    hh.i = ni;
    if (!o.has) { /* back to "no Lumetri yet": just show defaults, keep the effect at default values */
      var d = JSON.parse(hh.list[ni]); d.v = clone(DEF); d.rgb = clone(IDENT_RGB); applySnap(JSON.stringify(d), "Undo"); return;
    }
    applySnap(hh.list[ni], dir < 0 ? "Undo" : "Redo");
  }
  /* undoing back to "before the panel touched it": values return to defaults, the effect stays (remove it with ⌘Z in Premiere) */
  /* ⌘Z / ⇧⌘Z are not taken by the panel: they go to Premiere, whose undo history now holds the panel's changes */
  function flush() {
    if (sending) return;
    var nk = Object.keys(pend.nums).length, sk = Object.keys(pend.strs).length, ck = !!(pend.commit || pend.scommit);
    if (!nk && !sk && !ck) { if (needState) { needState = false; pull(); } return; }
    var req = { inst: S.inst };
    if (pend._retry) req._retry = 1;
    if (nk) req.nums = pend.nums;
    if (sk) req.strs = pend.strs;
    if (pend.commit && Object.keys(pend.commit).length) req.commit = pend.commit;
    if (pend.scommit && Object.keys(pend.scommit).length) req.scommit = pend.scommit;
    pend = { nums: {}, strs: {} };
    sending = true;
    host("LC0202.set(" + q(JSON.stringify(req)) + ")").then(function (r) {
      sending = false;
      var o = null; try { o = JSON.parse(r); } catch (e) {}
      if (!o || !o.ok) {
        lastErr = r || "no response";
        /* a busy moment in Premiere can fail one call: try the same request once more quietly before saying anything */
        if (!req._retry && !(o && o.why === "addfail")) {
          req._retry = 1;
          if (req.nums) Object.keys(req.nums).forEach(function (k) { if (!(k in pend.nums)) pend.nums[k] = req.nums[k]; });
          if (req.strs) Object.keys(req.strs).forEach(function (k) { if (!(k in pend.strs)) pend.strs[k] = req.strs[k]; });
          if (req.commit) pend.commit = Object.assign({}, req.commit, pend.commit || {});
          if (req.scommit) pend.scommit = Object.assign({}, req.scommit, pend.scommit || {});
          pend._retry = 1;
          setTimeout(flush, 150); return;
        }
        msg(o && o.why === "noclip" ? "Select a clip in the timeline." : (o && o.why === "addfail") ? addFailText(o) : "Could not apply (" + (r || "no response") + ")");
      } else {
        msg("");
        if (o.added || !S.has) { S.has = true; S.inst = o.inst; S.count = o.count; needState = true; renderInst(); }
        if (o.resend) {   /* effect was just added → now send the values (newer edits in pend win) */
          if (req.nums) Object.keys(req.nums).forEach(function (k) { if (!(k in pend.nums)) pend.nums[k] = req.nums[k]; });
          if (req.strs) Object.keys(req.strs).forEach(function (k) { if (!(k in pend.strs)) pend.strs[k] = req.strs[k]; });
          if (req.commit) pend.commit = Object.assign({}, req.commit, pend.commit || {});
          if (req.scommit) pend.scommit = Object.assign({}, req.scommit, pend.scommit || {});
        }
      }
      flush();
    });
  }
  function msg(t) { $("#msg").textContent = t || ""; }

  /* ---------------- pull state ---------------- */
  var lastJson = "", readFails = 0;
  function pull(force) {
    return ensureHost().then(function () { return host("LC0202.state(" + (S.inst >= 0 ? S.inst : -1) + ")"); }).then(function (r) {
      /* reading can fail for a moment while Premiere is busy: only speak up if it keeps failing */
      if (bad(r)) { hostOk = false; if (++readFails >= 3) msg("Couldn't read the clip (" + (r || "no response") + ")"); return; }
      if (readFails >= 3) msg("");
      readFails = 0;
      if (!force && r === lastJson) return;
      lastJson = r;
      var o; try { o = JSON.parse(r); } catch (e) { return; }
      applyState(o);
    });
  }
  function applyState(o) {
    if (!o.ok) {
      S.clip = ""; S.clipId = ""; S.has = false; S.count = 0; S.inst = -1;
      $("#srcName").textContent = "Source"; $("#seqName").textContent = o.why === "noseq" ? "No sequence" : "No clip selected";
      document.getElementById("root").classList.add("dim");
      renderInst();
      return;
    }
    document.getElementById("root").classList.remove("dim");
    var changedClip = o.id !== S.clipId;
    S.clipId = o.id; S.clip = o.clip; S.count = o.count; S.has = o.count > 0; S.inst = o.inst;
    $("#srcName").textContent = "Source \u2022 " + (o.src || o.clip);
    $("#seqName").textContent = (o.seq || "Sequence") + " \u2022 " + o.clip;
    $("#seqChip").title = o.how === "playhead" ? "No clip selected \u2014 editing the clip under the playhead" : "";
    var v = clone(DEF);
    if (S.has) for (var k in o.v) { if (o.v.hasOwnProperty(k)) v[k] = o.v[k]; }
    S.v = v;
    S.rgb = S.has ? strToRgb(o.s["RGB Curves"]) : clone(IDENT_RGB);
    HUE_CURVES.forEach(function (c) { S.hc[c.key] = S.has ? hcFromData(c, strToHc(o.s[c.key])) : []; });
    S.wheels = strToWheels(S.has ? o.s["Color Wheels"] : "");
    S.corr = strToWheels(S.has ? o.s["Correction"] : "");
    S.hsl = S.has ? (o.s["HSL Secondary"] || "") : "";
    if (changedClip) msg("");
    if (!Object.keys(gNum).length && !Object.keys(gStr).length) {   /* baseline for the next gesture = what the effect holds now */
      COMM.n = clone(S.v);
      COMM.s = {};
      ["RGB Curves", "Color Wheels", "Correction", "HSL Secondary"].concat(HUE_CURVES.map(function (c) { return c.key; })).forEach(function (k) {
        COMM.s[k] = S.has ? (o.s[k] || "") : undefined;
      });
    }
    renderInst();
    redrawAll();
    if (changedClip) seedHistory();
  }

  /* ---------------- instance dropdown ---------------- */
  function renderInst() {
    var sel = $("#inst");
    sel.innerHTML = "";
    if (!S.clipId) { sel.appendChild(new Option("—", "-9")); sel.disabled = true; return; }
    sel.disabled = false;
    if (!S.count) sel.appendChild(new Option("Lumetri Color (added on first change)", "-1"));
    for (var i = 0; i < S.count; i++) sel.appendChild(new Option("Lumetri Color" + (S.count > 1 ? " (" + (i + 1) + ")" : ""), String(i)));
    if (S.count) sel.appendChild(new Option("+ Add Lumetri Color", "add"));
    sel.value = String(S.count ? S.inst : -1);
  }
  $("#inst").addEventListener("change", function (e) {
    var v = e.target.value;
    if (v === "add") {
      host("LC0202.set(" + q(JSON.stringify({ add: true })) + ")").then(function (r) {
        var o = null; try { o = JSON.parse(r); } catch (x) {}
        if (o && o.ok) S.inst = o.inst;
        pull(true);
      });
      return;
    }
    S.inst = +v; pull(true);
  });

  /* ---------------- generic widgets ---------------- */
  var redrawers = [];
  function redrawAll() { redrawers.forEach(function (f) { f(); }); }

  var CHEV = '<svg width="9" height="9" viewBox="0 0 10 10"><path d="M1.5 3l3.5 3.5L8.5 3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  function section(title, onKey, open) {
    var sec = h("div", "sec" + (open ? "" : " closed"));
    var hd = h("div", "sech");
    var tw = h("span", "tw"); tw.innerHTML = CHEV;
    hd.appendChild(tw);
    hd.appendChild(h("span", "ttl", title));
    if (onKey) hd.appendChild(toggle(onKey));
    hd.addEventListener("click", function (e) { if (e.target.closest(".tog")) return; sec.classList.toggle("closed"); setTimeout(redrawAll, 0); });
    var body = h("div", "secb");
    sec.appendChild(hd); sec.appendChild(body);
    $("#root").appendChild(sec);
    return body;
  }
  function subsec(parent, title, onKey, open) {
    var s = h("div", "subsec" + (open === false ? " closed" : ""));
    var hd = h("div", "subh");
    var tw = h("span", "tw"); tw.innerHTML = CHEV;
    hd.appendChild(tw);
    hd.appendChild(h("span", "ttl", title));
    if (onKey) hd.appendChild(toggle(onKey));
    hd.addEventListener("click", function (e) { if (e.target.closest(".tog")) return; s.classList.toggle("closed"); setTimeout(redrawAll, 0); });
    var b = h("div", "subb");
    s.appendChild(hd); s.appendChild(b);
    parent.appendChild(s);
    return b;
  }
  /* pill switch on the right of a section header (= the section's fx on/off) */
  function toggle(key) {
    var t = h("span", "tog"); t.appendChild(h("span", "knb"));
    t.addEventListener("click", function (e) {
      e.stopPropagation();
      S.v[key] = !S.v[key]; queueNum(key, !!S.v[key]); redrawAll();
    });
    redrawers.push(function () { t.classList.toggle("on", !!S.v[key]); });
    return t;
  }
  function fxBox(key) { return toggle(key); }
  function sub(parent, title) {
    var g = h("div", "grp");
    var hd = h("div", "grph");
    var tw = h("span", "tw"); tw.innerHTML = CHEV;
    hd.appendChild(tw); hd.appendChild(h("span", "", title));
    hd.addEventListener("click", function () { g.classList.toggle("closed"); setTimeout(redrawAll, 0); });
    var b = h("div", "grpb");
    g.appendChild(hd); g.appendChild(b);
    parent.appendChild(g);
    return b;
  }
  function check(parent, label, key) {
    var l = h("label", "chk"), cb = h("input"); cb.type = "checkbox";
    l.appendChild(cb); l.appendChild(document.createTextNode(label));
    cb.addEventListener("change", function () { S.v[key] = cb.checked; queueNum(key, cb.checked); });
    redrawers.push(function () { cb.checked = !!S.v[key]; });
    parent.appendChild(l);
  }

  /* slider: label | track | value. drag track or scrub value, click value to type, double-click to reset */
  function slider(parent, label, key, min, max, opt) {
    opt = opt || {};
    var dec = opt.dec === undefined ? 1 : opt.dec;
    var row = h("div", "row");
    var lab = h("div", "lab", label);
    var trk = h("div", "trk" + (opt.grad ? " grad" : ""));
    var bar = h("div", "bar"), knob = h("div", "knob");
    if (opt.grad) bar.style.background = opt.grad;
    trk.appendChild(bar); trk.appendChild(knob);
    var val = h("div", "val");
    row.appendChild(lab); row.appendChild(trk); row.appendChild(val);
    parent.appendChild(row);

    function get() { var v = S.v[key]; return typeof v === "number" ? v : DEF[key]; }
    function draw() {
      var v = get();
      knob.style.left = (clamp((v - min) / (max - min), 0, 1) * 100) + "%";
      if (!val.querySelector("input")) val.textContent = v.toFixed(dec);
    }
    function setV(v, send) {
      v = clamp(v, min, max);
      var p = Math.pow(10, Math.max(dec, 2)); v = Math.round(v * p) / p;
      S.v[key] = v; draw();
      if (send) queueNum(key, v);
    }
    function fromX(x) { var r = trk.getBoundingClientRect(); return min + clamp((x - r.left) / r.width, 0, 1) * (max - min); }

    trk.addEventListener("mousedown", function (e) {
      if (e.button) return;
      setV(fromX(e.clientX), true);
      drag(function (ev) { setV(fromX(ev.clientX), true); });
    });
    trk.addEventListener("dblclick", function () { setV(DEF[key], true); });
    lab.addEventListener("dblclick", function () { setV(DEF[key], true); });

    val.addEventListener("mousedown", function (e) {
      if (e.button || val.querySelector("input")) return;
      var x0 = e.clientX, v0 = get(), moved = false;
      var per = (max - min) / (opt.scrub || 300);
      drag(function (ev) {
        var dx = ev.clientX - x0;
        if (Math.abs(dx) > 2) moved = true;
        if (moved) setV(v0 + dx * per * (ev.shiftKey ? 0.1 : 1), true);
      }, function () {
        if (moved) return;
        var inp = h("input", "edit"); inp.value = get().toFixed(dec);
        val.textContent = ""; val.appendChild(inp); inp.focus(); inp.select();
        function done(ok) { var n = parseFloat(inp.value); val.removeChild(inp); if (ok && !isNaN(n)) setV(n, true); else draw(); }
        inp.addEventListener("keydown", function (k) { if (k.key === "Enter") done(true); else if (k.key === "Escape") done(false); k.stopPropagation(); });
        inp.addEventListener("blur", function () { if (inp.parentNode) done(true); });
      });
    });
    redrawers.push(draw);
    return row;
  }

  function drag(move, up) {
    S.dragging = true;
    function mm(e) { move(e); }
    function mu(e) { window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); S.dragging = false; if (up) up(e); S.lastTouch = Date.now(); }
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
  }

  function resetBtn(parent, keys, extra) {
    var row = h("div", "btnrow");
    var b = h("button", "btn sm", "Reset");
    b.addEventListener("click", function () {
      keys.forEach(function (k) { S.v[k] = DEF[k]; queueNum(k, DEF[k]); });
      if (extra) extra();
      redrawAll();
    });
    row.appendChild(b);
    parent.appendChild(row);
    return row;
  }

  /* ---------------- color helpers ---------------- */
  function hsv(hh, s, v) {
    hh = ((hh % 360) + 360) % 360 / 60;
    var i = Math.floor(hh), f = hh - i, p = v * (1 - s), qq = v * (1 - s * f), t = v * (1 - s * (1 - f));
    var r = [[v, t, p], [qq, v, p], [p, v, t], [p, qq, v], [t, p, v], [v, p, qq]][i % 6];
    return [Math.round(r[0] * 255), Math.round(r[1] * 255), Math.round(r[2] * 255)];
  }
  function hidpi(cv, w, hh) {
    var d = window.devicePixelRatio || 1;
    cv.width = Math.round(w * d); cv.height = Math.round(hh * d);
    cv.style.width = w + "px"; cv.style.height = hh + "px";
    var c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0);
    return c;
  }
  function avail(el) {
    var w = el.clientWidth || 240;
    try { var cs = getComputedStyle(el); w -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0); } catch (e) {}
    return Math.max(140, Math.min(420, w));
  }

  /* ---------------- screen colour picker (macOS NSColorSampler: magnifier eyedropper over the whole screen) ---------------- */
  var SAMPLER_JXA = [
    "ObjC.import('AppKit');",
    "$.NSApplication.sharedApplication.setActivationPolicy($.NSApplicationActivationPolicyAccessory);",
    "var out = null, done = false;",
    "var s = $.NSColorSampler.alloc.init;",
    "s.showSamplerWithSelectionHandler(function (c) { try { if (c && !c.isNil()) { var x = c.colorUsingColorSpace($.NSColorSpace.sRGBColorSpace); out = [x.redComponent, x.greenComponent, x.blueComponent]; } } catch (e) {} done = true; });",
    "var t0 = Date.now();",
    "while (!done && Date.now() - t0 < 60000) { $.NSRunLoop.currentRunLoop.runModeBeforeDate($.NSDefaultRunLoopMode, $.NSDate.dateWithTimeIntervalSinceNow(0.05)); }",
    "JSON.stringify(out);"
  ].join("\n");
  /* Windows: click anywhere on screen (Esc cancels) → colour of the pixel under the cursor */
  var SAMPLER_PS = [
    "Add-Type -AssemblyName System.Windows.Forms,System.Drawing;",
    "Add-Type -Namespace W -Name K -MemberDefinition '[DllImport(\"user32.dll\")] public static extern short GetAsyncKeyState(int k);';",
    "$t=[DateTime]::Now; while([W.K]::GetAsyncKeyState(1) -band 0x8000){Start-Sleep -m 20}",
    "while($true){ if([W.K]::GetAsyncKeyState(27) -band 0x8000){'null';exit}; if([W.K]::GetAsyncKeyState(1) -band 0x8000){break}; if(([DateTime]::Now-$t).TotalSeconds -gt 60){'null';exit}; Start-Sleep -m 15 }",
    "$p=[System.Windows.Forms.Cursor]::Position; $b=New-Object System.Drawing.Bitmap 1,1; $g=[System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($p.X,$p.Y,0,0,(New-Object System.Drawing.Size 1,1)); $c=$b.GetPixel(0,0);",
    "'['+$c.R+','+$c.G+','+$c.B+']'"
  ].join("\n");
  function sampleColor() {
    if (IS_WIN) return new Promise(function (res) {
      try {
        msg("Click a color anywhere on screen (Esc to cancel)");
        nreq("child_process").execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", SAMPLER_PS], { timeout: 65000, windowsHide: true }, function (err, out) {
          msg("");
          var c = null; try { c = JSON.parse(String(out).trim().split(/\r?\n/).pop()); } catch (e) {}
          res(c && c.length === 3 ? c.map(function (v) { return v / 255; }) : null);
        });
      } catch (e) { msg("Color picker failed: " + e); res(null); }
    });
    return new Promise(function (res) {
      try {
        var cp = nreq("child_process");
        cp.execFile("/usr/bin/osascript", ["-l", "JavaScript", "-e", SAMPLER_JXA], { timeout: 65000 }, function (err, out) {
          var c = null; try { c = JSON.parse(String(out).trim()); } catch (e) {}
          if (err && !c) msg("Color picker failed: " + (err.message || err));
          res(c && c.length === 3 ? c : null);
        });
      } catch (e) { msg("Color picker needs the desktop panel (Node) — " + e); res(null); }
    });
  }
  function rgb2hsl(c) {
    var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, hh = 0, ss = 0, d = mx - mn;
    if (d > 1e-6) {
      ss = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      hh *= 60;
    }
    return [hh, ss, l];
  }

  /* ---------------- spline (display only) ---------------- */
  function monotone(pts) {
    var n = pts.length, xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    if (n < 2) return function () { return n ? ys[0] : 0; };
    var d = [], m = [];
    for (var i = 0; i < n - 1; i++) { var dx = xs[i + 1] - xs[i]; d.push(dx > 0 ? (ys[i + 1] - ys[i]) / dx : 0); }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      var a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { var t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var k = 0; while (k < n - 2 && x > xs[k + 1]) k++;
      var hh = xs[k + 1] - xs[k], t = (x - xs[k]) / hh, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * hh * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * hh * m[k + 1];
    };
  }
  /* cyclic curve for hue graphs: wrap points around 0..1 */
  function cyclic(pts) {
    if (!pts.length) return function () { return 0; };
    var s = pts.slice().sort(function (a, b) { return a[0] - b[0]; });
    var ext = [[s[s.length - 1][0] - 1, s[s.length - 1][1]]].concat(s, [[s[0][0] + 1, s[0][1]]]);
    if (s.length === 1) ext = [[s[0][0] - 1, s[0][1]], s[0], [s[0][0] + 1, s[0][1]]];
    return monotone(ext);
  }
  function linearEnds(pts) {
    if (!pts.length) return function () { return 0; };
    var s = pts.slice().sort(function (a, b) { return a[0] - b[0]; });
    return monotone(s);
  }

  /* =========================================================
     BUILD UI
     ========================================================= */
  var GR = {
    temp: "linear-gradient(90deg,#3b6fe4 0,#3b6fe4 50%,#e8912c 50%,#e8912c 100%)",
    tint: "linear-gradient(90deg,#46c35a 0,#46c35a 50%,#c03ec6 50%,#c03ec6 100%)"
  };
  var ICON_WAND = '<svg width="13" height="13" viewBox="0 0 16 16"><path d="M2 14L10 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M11.5 1.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6zM5 1.5l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4zM14 8l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="currentColor"/></svg>';
  var ICON_DROP = '<svg width="15" height="15" viewBox="0 0 16 16"><path d="M10.6 2.2a1.8 1.8 0 012.6 2.6l-1.5 1.5.7.7-1 1-.7-.7-5.2 5.2-2.3.6.6-2.3 5.2-5.2-.7-.7 1-1 .7.7z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  /* Lumetri-style LUT dropdown: None / [Custom] / Browse… / ── / LUT list (macOS popup look) */
  var openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  document.addEventListener("mousedown", function (e) { if (openMenu && !openMenu.contains(e.target)) closeMenu(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  function lutSelect(parent, label, key, folder) {
    var row = h("div", "selrow");
    row.appendChild(h("div", "lab", label));
    var dd = h("div", "dd"), txt = h("span", "", "None");
    dd.appendChild(txt);
    dd.insertAdjacentHTML("beforeend", '<svg width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="#cfcfcf" stroke-width="1.5"/></svg>');
    row.appendChild(dd); parent.appendChild(row);
    var list = listLuts(folder);

    /* Lumetri's popup value: 0 = None, 1..3 = [Custom] / Browse… / separator, then the LUT list → list item i (0-based) = i + 4
       (checked in Premiere 27: value 10 = 7th LUT "D-21_delogC…") */
    var OFF = 4;
    function name() { var i = S.v[key] || 0; return i <= 0 ? "None" : (list[i - OFF] ? list[i - OFF].name : "[Custom]"); }
    redrawers.push(function () { txt.textContent = name(); });
    function choose(i) { S.v[key] = i; queueNum(key, i); redrawAll(); }

    dd.addEventListener("mousedown", function (e) {
      e.preventDefault(); e.stopPropagation();
      if (openMenu) { closeMenu(); return; }
      list = listLuts(folder);
      var cur = S.v[key] || 0;
      var m = h("div", "menu"), openedAt = Date.now(), moved = false, sx = e.clientX, sy = e.clientY;
      /* the release of the click that opened the menu must not pick the item that appears under the pointer */
      m.addEventListener("mousemove", function (ev) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) moved = true; });
      function item(t, isCur, fn) {
        var it = h("div", "mi" + (isCur ? " cur" : ""), t);
        it.addEventListener("mouseup", function () { if (!moved && Date.now() - openedAt < 600) return; closeMenu(); fn(); });
        m.appendChild(it); return it;
      }
      item("None", cur === 0, function () { choose(0); });
      item("[Custom]", cur > 0 && !list[cur - OFF], function () {});
      item("Browse…", false, function () {
        var added = addLut(folder);
        if (!added) return;
        list = listLuts(folder);
        var idx = -1; list.forEach(function (n, i) { if (n.name === added) idx = i + OFF; });
        if (idx > 0) choose(idx);
        msg("“" + added + "” added. If Lumetri doesn’t pick it up, restart Premiere once.");
      });
      m.appendChild(h("div", "sep"));
      var curEl = null;
      list.forEach(function (n, i) { var it = item(n.name, cur === i + OFF, function () { choose(i + OFF); }); if (cur === i + OFF) curEl = it; });
      document.body.appendChild(m);
      var r = dd.getBoundingClientRect(), vh = window.innerHeight;
      m.style.left = Math.max(4, r.left - 26) + "px";
      m.style.minWidth = (r.width + 26) + "px";
      m.style.maxWidth = (window.innerWidth - 8) + "px";
      var hgt = Math.min(m.scrollHeight, vh - 12);
      var top = r.top - 5 - (curEl ? curEl.offsetTop : 0);   /* like macOS: current item sits over the button */
      top = clamp(top, 6, vh - hgt - 6);
      m.style.top = top + "px"; m.style.maxHeight = hgt + "px";
      if (curEl && curEl.offsetTop > hgt - 40) m.scrollTop = curEl.offsetTop - hgt / 2;
      openMenu = m;
    });
    return row;
  }
  function lutUserDir(folder) {
    var os = nreq("os"), path = nreq("path");
    if (IS_WIN) return path.join(penv("APPDATA") || path.join(os.homedir(), "AppData", "Roaming"), "Adobe", "Common", "LUTs", folder);
    return path.join(os.homedir(), "Library", "Application Support", "Adobe", "Common", "LUTs", folder);
  }
  /* copy a .cube/.look/.3dl into the user LUT folder Premiere scans (it then shows up in Lumetri's list) */
  function addLut(folder) {
    try {
      var fs = nreq("fs"), path = nreq("path");
      var r = window.cep.fs.showOpenDialogEx(false, false, "Choose a LUT (.cube / .look / .3dl)", "", ["cube", "look", "3dl", "itx", "CUBE"]);
      var f = r && r.data && r.data[0];
      if (!f) return null;
      var dir = lutUserDir(folder);
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(f, path.join(dir, path.basename(f)));
      return path.basename(f).replace(/\.(cube|look|3dl|itx|ilut|lut|csp)$/i, "");
    } catch (e) { msg("Couldn't add LUT: " + e); return null; }
  }

  /* ---- Basic Correction ---- */
  safe(function () {
    var b = section("Basic Correction", "basicOn", true);
    lutSelect(b, "Input LUT", "inLut", "Technical");
    var r = h("div", "btnrow right");
    var auto = h("button", "btn"); auto.innerHTML = ICON_WAND + "<span>Auto</span>";
    var reset = h("button", "btn", "Reset");
    r.appendChild(auto); r.appendChild(reset); b.appendChild(r);
    var KEYS = ["temp", "tint", "sat", "exposure", "contrast", "highlights", "shadows", "whites", "blacks"];
    auto.addEventListener("click", function () { safe(autoTone); });
    /* Auto = Premiere's own Lumetri Auto (same values as pressing Auto in Effect Controls, one ⌘Z to undo) */
    var autoBusy = false;
    function autoTone() {
      if (autoBusy) return;
      if (!S.clipId) { msg("Select a clip in the timeline."); return; }
      autoBusy = true; auto.disabled = true;
      var before = JSON.stringify(KEYS.map(function (k) { return S.v[k]; }));
      function done(t) { autoBusy = false; auto.disabled = false; msg(t || ""); if (t) setTimeout(function () { if ($("#msg").textContent === T(t)) msg(""); }, 2600); }
      msg("Auto\u2026");
      ensureHost().then(function () { return host("LC0202.autoTone(" + S.inst + ")"); }).then(function (r) {
        if (r !== "ok") { done("Auto failed (" + (r || "no response") + ")"); return; }
        var tries = 0;
        (function wait() {   /* Premiere analyses the frame in the background → read back until the values arrive */
          pull(true).then(function () {
            var now = JSON.stringify(KEYS.map(function (k) { return S.v[k]; }));
            if ((now !== before && S.v.autoPressed) || ++tries > 20) {
              COMM.n = clone(S.v);
              done(now !== before ? "" : "Auto: no change");
            } else setTimeout(wait, 300);
          });
        })();
      });
    }
    reset.addEventListener("click", function () {
      KEYS.forEach(function (k) { S.v[k] = DEF[k]; queueNum(k, DEF[k]); });
      redrawAll();
    });
    redrawers.push(function () { reset.disabled = KEYS.every(function (k) { return Math.abs((S.v[k] || 0) - DEF[k]) < 1e-6; }); });
    var ir = slider(b, "Intensity", "lutIntensity", 0, 100);
    redrawers.push(function () { ir.classList.toggle("off", !S.v.autoPressed); });   /* Lumetri: Intensity of the Auto result, active once Auto was used */
    var c = sub(b, "Color");
    var wb = h("div", "row wbrow");
    wb.appendChild(h("div", "lab", "White Balance"));
    var dr = h("span", "ico"); dr.innerHTML = ICON_DROP; dr.title = "White balance picker isn't available from a panel";
    var wcell = h("div", ""); wcell.appendChild(dr); wb.appendChild(wcell); wb.appendChild(h("div", ""));
    c.appendChild(wb);
    slider(c, "Temperature", "temp", -100, 100, { grad: GR.temp });
    slider(c, "Tint", "tint", -100, 100, { grad: GR.tint });
    slider(c, "Saturation", "sat", 0, 200);
    var l = sub(b, "Light");
    slider(l, "Exposure", "exposure", -5, 5, { dec: 1 });
    slider(l, "Contrast", "contrast", -100, 100);
    slider(l, "Highlights", "highlights", -100, 100);
    slider(l, "Shadows", "shadows", -100, 100);
    slider(l, "Whites", "whites", -100, 100);
    slider(l, "Blacks", "blacks", -100, 100);
  });

  /* ---- Creative ---- */
  safe(function () {
    var b = section("Creative", "creOn", false);
    lutSelect(b, "Look", "look", "Creative");
    slider(b, "Intensity", "creIntensity", 0, 200);
    var a = sub(b, "Adjustments");
    slider(a, "Faded Film", "faded", 0, 100);
    slider(a, "Sharpen", "cSharpen", -100, 100);
    slider(a, "Vibrance", "vibrance", -100, 100);
    slider(a, "Saturation", "cSat", 0, 200);
    slider(a, "Tint Balance", "tintBal", -100, 100);
    resetBtn(b, ["look", "creIntensity", "faded", "cSharpen", "vibrance", "cSat", "tintBal"]);
  });

  /* Lumetri's dropdown = Premiere's bundled LUTs, then the user's LUT folders (order to be confirmed in Premiere) */
  function listLuts(folder) {
    try {
      var fs = nreq("fs"), path = nreq("path");
      if (!fs) return [];
      var rx = /\.(cube|look|3dl|itx|ilut|lut|csp)$/i, out = [], seen = {};
      function add(dir, user) {
        if (!fs.existsSync(dir)) return;
        fs.readdirSync(dir).filter(function (f) { return rx.test(f) && f[0] !== "."; }).forEach(function (f) {
          var n = f.replace(rx, ""); if (seen[n.toLowerCase()]) return; seen[n.toLowerCase()] = 1; out.push({ name: n, user: user });
        });
      }
      if (IS_WIN) {
        var pf = penv("ProgramFiles") || "C:\\Program Files";
        var adobe = path.join(pf, "Adobe");
        if (fs.existsSync(adobe)) fs.readdirSync(adobe).filter(function (d) { return /^Adobe Premiere Pro/.test(d); }).sort().reverse().slice(0, 1).forEach(function (d) {
          add(path.join(adobe, d, "Lumetri", "LUTs", folder), false);
        });
        add(lutUserDir(folder), true);
        add(path.join(adobe, "Common", "LUTs", folder), true);
      } else {
        fs.readdirSync("/Applications").filter(function (d) { return /^Adobe Premiere Pro/.test(d); }).sort().reverse().slice(0, 1).forEach(function (d) {
          var app = path.join("/Applications", d), inner = fs.readdirSync(app).filter(function (x) { return /\.app$/.test(x); })[0];
          add(path.join(app, inner || "", "Contents", "Lumetri", "LUTs", folder), false);
        });
        add(lutUserDir(folder), true);
        add(path.join("/Library/Application Support/Adobe/Common/LUTs", folder), true);
      }
      /* Premiere shows one list, sorted case-insensitively */
      return out.sort(function (a, b) { var x = a.name.toLowerCase(), y = b.name.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
    } catch (e) { return []; }
  }

  /* ---- Curves ---- */
  safe(function () {
    var b = section("Curves", "curvesOn", false);

    /* RGB curves */
    var rb = subsec(b, "RGB Curves", "rgbOn", true);
    var chans = h("div", "chans");
    var CH = [["Master", "#e6e6e6"], ["Red", "#e0453a"], ["Green", "#3dbb4c"], ["Blue", "#3f7fe6"]];
    CH.forEach(function (c) {
      var d = h("div", "chan"); d.style.background = c[1]; d.title = c[0];
      d.addEventListener("click", function () { S.chan = c[0]; redrawAll(); });
      redrawers.push(function () { d.classList.toggle("on", S.chan === c[0]); });
      chans.appendChild(d);
    });
    rb.appendChild(chans);
    var cv = h("canvas", "cv"); rb.appendChild(cv);
    rb.appendChild(h("div", "hint", "Click to add · drag · ⌘/Ctrl-click deletes · double-click resets"));
    var ctx, W = 0, drag1 = null;

    function size() { W = avail(rb) - 8; ctx = hidpi(cv, W, W); }
    function toPx(p) { return [p[0] * W, (1 - p[1]) * W]; }
    function fromPx(x, y) { return [clamp(x / W, 0, 1), clamp(1 - y / W, 0, 1)]; }
    function colorOf(ch) { for (var i = 0; i < CH.length; i++) if (CH[i][0] === ch) return CH[i][1]; return "#ddd"; }
    function draw() {
      if (!cv.isConnected || rb.offsetParent === null) return;
      if (cv.width !== Math.round(W * (window.devicePixelRatio || 1)) || !ctx || W !== avail(rb) - 8) size();
      ctx.clearRect(0, 0, W, W);
      ctx.fillStyle = "#161616"; ctx.fillRect(0, 0, W, W);
      ctx.strokeStyle = "#2c2c2c"; ctx.lineWidth = 1;
      for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * W / 4 + .5, 0); ctx.lineTo(i * W / 4 + .5, W); ctx.moveTo(0, i * W / 4 + .5); ctx.lineTo(W, i * W / 4 + .5); ctx.stroke(); }
      ctx.strokeStyle = "#333"; ctx.beginPath(); ctx.moveTo(0, W); ctx.lineTo(W, 0); ctx.stroke();
      /* other channels faint */
      ["Master", "Red", "Green", "Blue"].forEach(function (ch) {
        if (ch === S.chan) return;
        var pts = S.rgb[ch]; if (isIdent(pts)) return;
        curve(pts, colorOf(ch), 0.35);
      });
      curve(S.rgb[S.chan], colorOf(S.chan), 1);
      S.rgb[S.chan].forEach(function (p) {
        var q2 = toPx(p);
        ctx.fillStyle = "#161616"; ctx.strokeStyle = colorOf(S.chan); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(q2[0], q2[1], 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
    function isIdent(p) { return p.length === 2 && p[0][0] === 0 && p[0][1] === 0 && p[1][0] === 1 && p[1][1] === 1; }
    function curve(pts, col, alpha) {
      var f = monotone(pts.slice().sort(function (a, b2) { return a[0] - b2[0]; }));
      ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath();
      for (var x = 0; x <= W; x++) { var y = (1 - clamp(f(x / W), 0, 1)) * W; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    function send() { queueStr("RGB Curves", rgbToStr(S.rgb)); }
    function hit(x, y) {
      var pts = S.rgb[S.chan];
      for (var i = 0; i < pts.length; i++) { var q2 = toPx(pts[i]); if (Math.abs(q2[0] - x) < 7 && Math.abs(q2[1] - y) < 7) return i; }
      return -1;
    }
    cv.addEventListener("mousedown", function (e) {
      if (e.button) return;
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var pts = S.rgb[S.chan], i = hit(x, y);
      if (i >= 0 && (e.metaKey || e.ctrlKey)) {
        if (i > 0 && i < pts.length - 1) { pts.splice(i, 1); draw(); send(); }
        return;
      }
      if (i < 0) {
        var np = fromPx(x, y);
        pts.push(np); pts.sort(function (a, b2) { return a[0] - b2[0]; });
        i = pts.indexOf(np);
        draw(); send();
      }
      var idx = i;
      drag(function (ev) {
        var p = fromPx(ev.clientX - r.left, ev.clientY - r.top);
        var lo = idx > 0 ? pts[idx - 1][0] + 0.01 : 0, hi = idx < pts.length - 1 ? pts[idx + 1][0] - 0.01 : 1;
        pts[idx] = [clamp(p[0], lo, hi), p[1]];
        draw(); send();
      });
    });
    /* double-click anywhere (also on a moved point) clears every point of this channel */
    cv.addEventListener("dblclick", function () { S.rgb[S.chan] = [[0, 0], [1, 1]]; draw(); send(); });
    redrawers.push(draw);

    /* Hue Saturation Curves */
    var hb = subsec(b, "Hue Saturation Curves", "hscOn", true);
    HUE_CURVES.forEach(function (def, n) { hueCurve(hb, def, n === 0); });
  });

  function hueCurve(parent, def, open) {
    var box = subsec(parent, def.label, null, open);
    var tool = h("div", "seltool");
    var dropB = h("span", "ico", ""); dropB.innerHTML = ICON_DROP; dropB.title = "Pick a color anywhere on screen (Esc to cancel)";
    var sw = h("span", "swatch");
    tool.appendChild(h("span", "lab", "Selector")); tool.appendChild(dropB); tool.appendChild(sw);
    box.appendChild(tool);
    var cv = h("canvas", "cv"); box.appendChild(cv);
    dropB.addEventListener("click", function () {
      sampleColor().then(function (c) {
        if (!c) return;
        sw.style.background = "rgb(" + c.map(function (v) { return Math.round(v * 255); }) + ")";
        var hs = rgb2hsl(c), x;
        if (def.bg === "hue") x = (((hs[0] - HUE_CURVE_START) / 360) % 1 + 1) % 1;
        else if (def.bg === "luma") x = hs[2];
        else x = hs[1];
        x = clamp(x, 0.03, 0.97);
        /* like Lumetri's selector: a centre point at the picked colour + two anchors */
        var pts = S.hc[def.key].filter(function (p) { return Math.abs(p[0] - x) > 0.13; });
        pts.push([clamp(x - 0.1, 0.002, 0.998), 0], [x, 0], [clamp(x + 0.1, 0.002, 0.998), 0]);
        S.hc[def.key] = pts.sort(function (a, b) { return a[0] - b[0]; });
        draw(); send();
      });
    });
    var rr = h("div", "btnrow"); rr.style.justifyContent = "center";
    var rs = h("button", "btn sm", "Reset"); rr.appendChild(rs); box.appendChild(rr);
    var ctx, W = 0, H = 0;
    function size() { W = avail(box) - 8; H = Math.round(W * 1.05); ctx = hidpi(cv, W, H); }
    function yPx(v) { return H / 2 - v * (H / 2 - 6); }
    function yVal(py) { return clamp((H / 2 - py) / (H / 2 - 6), -1, 1); }
    /* colour of the curve line at x (like Lumetri: the neutral line is drawn in the spectrum it controls) */
    function lineColor(x) {
      if (def.bg === "hue") return hsv(HUE_CURVE_START + x * 360, 0.9, 1);
      if (def.bg === "luma") { var g = Math.round(40 + x * 215); return [g, g, g]; }
      return hsv(0, x * 0.9, 0.55 + 0.45 * x);
    }
    function draw() {
      if (!cv.isConnected || box.offsetParent === null) return;
      if (!ctx || W !== avail(box) - 8) size();
      var pts = S.hc[def.key];
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#262626"; ctx.lineWidth = 1; ctx.beginPath();
      for (var i = 1; i < 12; i++) { var gx = Math.round(i * W / 12) + .5; ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
      for (i = 1; i < 8; i++) { var gy = Math.round(i * H / 8) + .5; ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
      ctx.stroke();
      var f = def.cyc ? cyclic(pts) : linearEnds(pts);
      ctx.lineWidth = 2.2; ctx.lineCap = "round";
      var px = 0, py = yPx(clamp(f(0), -1, 1));
      for (var x = 1; x <= W; x++) {
        var y = yPx(clamp(f(x / W), -1, 1)), c = lineColor(x / W);
        ctx.strokeStyle = "rgb(" + c + ")"; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
        px = x; py = y;
      }
      pts.forEach(function (p) {
        ctx.fillStyle = "#000"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p[0] * W, yPx(p[1]), 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
    function send() {
      queueStr(def.key, hcToStr(hcToData(def, S.hc[def.key])));
    }
    function hit(x, y) {
      var pts = S.hc[def.key];
      for (var i = 0; i < pts.length; i++) if (Math.abs(pts[i][0] * W - x) < 7 && Math.abs(yPx(pts[i][1]) - y) < 7) return i;
      return -1;
    }
    cv.addEventListener("mousedown", function (e) {
      if (e.button) return;
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var pts = S.hc[def.key], i = hit(x, y);
      if (i >= 0 && (e.metaKey || e.ctrlKey)) { pts.splice(i, 1); draw(); send(); return; }
      var cur;
      if (i >= 0) cur = pts[i];
      else {
        var px = clamp(x / W, 0.005, 0.995);
        if (!pts.length) {
          /* like Lumetri: first click drops 3 points (the grabbed one + two anchors on the neutral line) */
          var sp = 0.12;
          pts.push([clamp(px - sp, 0.002, 0.998), 0]);
          pts.push([clamp(px + sp, 0.002, 0.998), 0]);
          cur = [px, 0];
        } else cur = [px, yVal(y)];
        pts.push(cur);
        draw(); send();
      }
      drag(function (ev) {
        var nx = clamp((ev.clientX - r.left) / W, 0.002, 0.998), ny = yVal(ev.clientY - r.top);
        cur[0] = nx; cur[1] = Math.abs(ny) < 0.015 ? 0 : ny;
        draw(); send();
      });
    });
    cv.addEventListener("dblclick", function () { S.hc[def.key] = []; draw(); send(); });
    rs.addEventListener("click", function () { S.hc[def.key] = []; draw(); send(); });
    redrawers.push(draw);
  }

  /* ---- Color Wheels (ring wheels + luma slider on the left, like Lumetri) ---- */
  /* size(): returns wheel diameter in px */
  function wheel(parent, label, getW, onChange, sizeFn, cls) {
    var w = h("div", "wheel" + (cls ? " " + cls : ""));
    var wb = h("div", "wb");
    var vs = h("div", "vsl"), vk = h("div", "arrow");
    vs.appendChild(vk);
    var cv = h("canvas");
    wb.appendChild(vs); wb.appendChild(cv); w.appendChild(wb);
    if (label) w.appendChild(h("div", "wl", label));
    parent.appendChild(w);
    var D = 0, ctx, img = null, imgD = 0, INNER = 0.58;

    function size() { D = sizeFn(); ctx = hidpi(cv, D, D); vs.style.height = D + "px"; img = null; }
    function bake() {
      var d = window.devicePixelRatio || 1, n = Math.round(D * d), id = ctx.createImageData(n, n), R = n / 2;
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var dx = x - R + .5, dy = R - y - .5, r = Math.sqrt(dx * dx + dy * dy) / R, o = (y * n + x) * 4;
        if (r > 1 || r < INNER - 0.02) { id.data[o + 3] = 0; continue; }
        var ang = Math.atan2(dy, dx) * 180 / Math.PI;
        var t = (r - INNER) / (1 - INNER);           /* 0 inner edge .. 1 outer edge */
        var c = hsv(ang - HUE_OFFSET, 0.55 + 0.45 * t, 0.98);
        id.data[o] = c[0]; id.data[o + 1] = c[1]; id.data[o + 2] = c[2];
        var aIn = clamp((r - (INNER - 0.02)) / 0.02, 0, 1), aOut = clamp((1 - r) / 0.012, 0, 1);
        id.data[o + 3] = Math.round(255 * Math.min(aIn, aOut));
      }
      img = id; imgD = D;
    }
    function draw() {
      if (w.offsetParent === null) return;
      if (!ctx || D !== sizeFn()) size();
      if (!img || imgD !== D) bake();
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.putImageData(img, 0, 0); ctx.restore();
      var v = getW(), R = D / 2, rad = (v.a + HUE_OFFSET) * Math.PI / 180, ir = R * INNER - 1;
      /* hole: dark, tinted by the current colour */
      ctx.beginPath(); ctx.arc(R, R, ir, 0, Math.PI * 2);
      var active = v.m > 0.0005;
      ctx.fillStyle = "#111"; ctx.fill();          /* the centre stays dark, like Lumetri */
      var px = R + Math.cos(rad) * v.m * (R - 4), py = R - Math.sin(rad) * v.m * (R - 4);
      ctx.strokeStyle = active ? "#fff" : "rgba(255,255,255,.5)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(px - 6, py); ctx.lineTo(px + 6, py); ctx.moveTo(px, py - 6); ctx.lineTo(px, py + 6); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.stroke();
      vk.style.top = ((1 - clamp(v.l, 0, 1)) * 100) + "%";
    }
    cv.addEventListener("mousedown", function (e) {
      if (e.button || e.detail >= 2) return;
      var r = cv.getBoundingClientRect(), R = D / 2, v0 = getW(), sx = e.clientX, sy = e.clientY;
      var a0 = v0.a, m0 = v0.m;
      var x0 = Math.cos((a0 + HUE_OFFSET) * Math.PI / 180) * m0, y0 = Math.sin((a0 + HUE_OFFSET) * Math.PI / 180) * m0;
      /* relative drag (like Lumetri): the puck moves with the mouse, shift = fine */
      drag(function (ev) {
        var k = ev.shiftKey ? 0.15 : 1;
        var nx = x0 + (ev.clientX - sx) / (R - 4) * k, ny = y0 - (ev.clientY - sy) / (R - 4) * k;
        var m = clamp(Math.sqrt(nx * nx + ny * ny), 0, 1);
        var a = ((Math.atan2(ny, nx) * 180 / Math.PI - HUE_OFFSET) % 360 + 360) % 360;
        var v = getW(); v.a = Math.round(a * 100) / 100; v.m = m < 0.004 ? 0 : m;
        draw(); onChange();
      });
    });
    cv.addEventListener("dblclick", function () { var v = getW(); v.a = 0; v.m = 0; draw(); onChange(); });
    vs.addEventListener("mousedown", function (e) {
      if (e.button || e.detail >= 2) return;
      var r = vs.getBoundingClientRect();
      function at(ev) { var v = getW(); v.l = Math.round(clamp(1 - (ev.clientY - r.top) / r.height, 0, 1) * 1000) / 1000; if (Math.abs(v.l - 0.5) < 0.012) v.l = 0.5; draw(); onChange(); }
      at(e); drag(at);
    });
    vs.addEventListener("dblclick", function () { getW().l = 0.5; draw(); onChange(); });
    redrawers.push(draw);
  }
  function three(el) { return clamp(Math.floor(((el.clientWidth || 300) - 2 * 22 - 20) / 2 * 0.78), 70, 190); }

  safe(function () {
    var b = section("Color Wheels & Match", "wheelsOn", false);
    var box = h("div", "wbox"); b.appendChild(box);
    var wrap = h("div", "wheels3"); box.appendChild(wrap);
    function sz() { return three(box); }
    function send() { queueStr("Color Wheels", wheelsToStr(S.wheels)); }
    wheel(wrap, "Shadows", function () { return S.wheels.Shadows; }, send, sz, "low");
    wheel(wrap, "Midtones", function () { return S.wheels.Midtones; }, send, sz, "high");
    wheel(wrap, "Highlights", function () { return S.wheels.Highlights; }, send, sz, "low");
    resetBtn(b, [], function () { S.wheels = strToWheels(""); send(); });
  });

  /* ---- HSL Secondary ---- */
  var HSL_DEF = { H: [0.5, 0, 0], S: [0.5, 0, 0], L: [0.5, 0, 0] };
  function strToHsl(s) {
    var o = clone(HSL_DEF);
    (s || "").split(";").forEach(function (part) {
      var m = /^([HSL]):([-\d.]+),([-\d.]+),([-\d.]+)/.exec(part);
      if (m) o[m[1]] = [+m[2], +m[3], +m[4]];
    });
    return o;
  }
  function hslToStr(o) { return ["H", "S", "L"].map(function (k) { return k + ":" + o[k].map(function (v) { return v.toFixed(4); }).join(","); }).join(";"); }

  safe(function () {
    var b = section("HSL Secondary", "hslOn", false);
    var keyB = sub(b, "Key");
    function sendKey() { S.hsl = hslToStr(S.hk); queueStr("HSL Secondary", S.hsl); drawBars(); }

    /* Set / Add / Remove colour eyedroppers */
    [["Set color", "set"], ["Add color", "add"], ["Remove color", "rem"]].forEach(function (d) {
      var row = h("div", "row droprow");
      row.appendChild(h("div", "lab", d[0]));
      var ic = h("span", "ico"); ic.innerHTML = ICON_DROP; ic.title = "Pick a color anywhere on screen (Esc to cancel)";
      var cell = h("div", ""); cell.appendChild(ic); row.appendChild(cell); row.appendChild(h("div", ""));
      keyB.appendChild(row);
      ic.addEventListener("click", function () {
        sampleColor().then(function (c) { if (c) { pickKey(d[1], rgb2hsl(c)); sendKey(); } });
      });
    });

    var box = h("div", "hslbox"); keyB.appendChild(box);
    var dots = h("div", "hdots"); box.appendChild(dots);
    /* preset colours (red, yellow, green, cyan, blue, magenta, gray) */
    [[0, "#8b1a14"], [60, "#7d7a1c"], [120, "#2f7a1f"], [180, "#2e7d80"], [240, "#1426e0"], [300, "#6e1a7d"], [-1, "#c9c9cf"]].forEach(function (p) {
      var dd = h("span", "hdot"); dd.style.background = p[1];
      dd.addEventListener("click", function () {
        /* same values Premiere writes for its own preset dots (read back from Premiere 27) */
        if (p[0] < 0) S.hk = { H: [0.5, 0.5, 0.5], S: [0.5, 0.5, 0.5], L: [0.5, 0, 0] };
        else S.hk = { H: [p[0] / 360, 0.08, 0.13], S: [0.5, 0.5, 0.5], L: [0.5, 0.5, 0.5] };
        sendKey();
      });
      dots.appendChild(dd);
    });
    var bars = {};
    [["H", "hue"], ["S", "sat"], ["L", "lum"]].forEach(function (d, n) {
      var row = h("div", "hbar");
      row.appendChild(h("span", "hl", d[0]));
      var cv = h("canvas"); row.appendChild(cv);
      var cb = h("input"); cb.type = "checkbox"; cb.className = "hcb"; row.appendChild(cb);
      var key = ["hslUseH", "hslUseS", "hslUseL"][n];
      /* Lumetri stores these as "off" flags: unchecked in the effect = channel used */
      cb.addEventListener("change", function () { S.v[key] = !cb.checked; queueNum(key, !cb.checked); });
      redrawers.push(function () { cb.checked = !S.v[key]; });
      box.appendChild(row);
      bars[d[0]] = { cv: cv, kind: d[1] };
      barEvents(d[0], cv);
    });

    function grad(kind, x) {
      if (kind === "hue") return hsv(x * 360, 1, 0.95);
      if (kind === "sat") { var c = [110, 110, 110], t = [90, 235, 245]; return c.map(function (v, i) { return Math.round(v + (t[i] - v) * x); }); }
      var g = x < 0.5 ? [Math.round(90 * x * 2), Math.round(235 * x * 2), Math.round(245 * x * 2)] : [Math.round(90 + 165 * (x - .5) * 2), Math.round(235 + 20 * (x - .5) * 2), Math.round(245 + 10 * (x - .5) * 2)];
      return g;
    }
    function geo(cv) { var W = cv._w; return { W: W, x0: 6, x1: W - 6 }; }
    function drawBar(k) {
      var B = bars[k], cv = B.cv;
      if (cv.offsetParent === null) return;
      var W = Math.max(120, (box.clientWidth || 260) - 54), H = 40;
      if (cv._w !== W) { cv._ctx = hidpi(cv, W, H); cv._w = W; }
      var c = cv._ctx, g = geo(cv), L = g.x1 - g.x0, v = S.hk[k];
      var YT = 9, YB = 26, YG = 27;   /* range shape top / bottom, gradient line */
      c.clearRect(0, 0, W, H);
      for (var x = 0; x <= L; x++) { var col = grad(B.kind, x / L); c.fillStyle = "rgb(" + col + ")"; c.fillRect(g.x0 + x, YG, 1, 3); }
      /* Lumetri: [centre, inner half-width (top ▼), outer half-width (bottom ▲)] — drawn like Premiere 26:
         a gray trapezoid (flat top = full selection, slanted sides = softness) sitting on the gradient */
      var cen = v[0], half = v[1], outer = Math.max(v[1], v[2]), hue = B.kind === "hue";
      if (!hue) cen = clamp(cen, 0, 1);
      var tl = cen - half, tr = cen + half, bl = cen - outer, br = cen + outer;
      if (!hue) { tl = clamp(tl, 0, 1); tr = clamp(tr, 0, 1); bl = clamp(bl, 0, 1); br = clamp(br, 0, 1); }
      function P(t) { return g.x0 + t * L; }
      var shifts = hue ? [-1, 0, 1] : [0];
      c.save(); c.beginPath(); c.rect(g.x0, 0, L, H); c.clip();
      if (br - bl > 1e-4) {
        c.fillStyle = "rgba(150,150,150,0.85)";
        shifts.forEach(function (s) {
          c.beginPath();
          c.moveTo(P(bl + s), YB); c.lineTo(P(tl + s), YT); c.lineTo(P(tr + s), YT); c.lineTo(P(br + s), YB);
          c.closePath(); c.fill();
        });
      }
      c.restore();
      c.fillStyle = "#6c6c6c";
      function triDown(x) { c.beginPath(); c.moveTo(x - 6, 0); c.lineTo(x + 6, 0); c.lineTo(x, YT); c.closePath(); c.fill(); }
      function triUp(x) { c.beginPath(); c.moveTo(x - 6, H - 1); c.lineTo(x + 6, H - 1); c.lineTo(x, YG + 1); c.closePath(); c.fill(); }
      shifts.forEach(function (s) {
        triDown(P(tl + s)); if (Math.abs(tr - tl) > 1e-4) triDown(P(tr + s));
        triUp(P(bl + s)); if (Math.abs(br - bl) > 1e-4) triUp(P(br + s));
        c.strokeStyle = "#f2f2f2"; c.lineWidth = 1.5; c.beginPath();
        var xc = Math.round(P(cen + s)) + .5; if (xc >= g.x0 && xc <= g.x1) { c.moveTo(xc, YT + 1); c.lineTo(xc, YB - 1); c.stroke(); }
      });
    }
    function drawBars() { ["H", "S", "L"].forEach(drawBar); }
    function barEvents(k, cv) {
      cv.addEventListener("mousedown", function (e) {
        if (e.button) return;
        var r = cv.getBoundingClientRect(), g = geo(cv), L = g.x1 - g.x0, v = S.hk[k];
        var t = (e.clientX - r.left - g.x0) / L, y = e.clientY - r.top;
        var half = v[1], soft = Math.max(v[1], v[2]);
        function dist(a, b2) { var d = Math.abs(a - b2); return k === "H" ? Math.min(d, 1 - d) : d; }
        var mode = "c";
        if (y < 10) mode = dist(t, v[0] - half) < 0.03 ? "tl" : dist(t, v[0] + half) < 0.03 ? "tr" : "c";
        else if (y > 29) mode = dist(t, v[0] - soft) < 0.03 ? "bl" : dist(t, v[0] + soft) < 0.03 ? "br" : "c";
        var t0 = t, c0 = v[0];
        drag(function (ev) {
          var tt = (ev.clientX - r.left - g.x0) / L;
          if (mode === "c") { var nc = c0 + (tt - t0); v[0] = k === "H" ? ((nc % 1) + 1) % 1 : clamp(nc, 0, 1); }
          else if (mode === "tl" || mode === "tr") { v[1] = clamp(Math.abs(tt - v[0]), 0, 0.5); if (v[2] < v[1]) v[2] = v[1]; }
          else v[2] = clamp(Math.max(v[1], Math.abs(tt - v[0])), 0, 0.5);
          sendKey();
        });
      });
      cv.addEventListener("dblclick", function () { S.hk[k] = clone(HSL_DEF[k]); sendKey(); });
    }
    function pickKey(mode, hsl) {
      var val = { H: hsl[0] / 360, S: hsl[1], L: hsl[2] }, IN = { H: 0.04, S: 0.15, L: 0.2 }, OUT = { H: 0.08, S: 0.3, L: 0.35 };
      ["H", "S", "L"].forEach(function (k) {
        var v = S.hk[k], x = val[k];
        if (mode === "set" || v[1] <= 0) { S.hk[k] = [x, IN[k], OUT[k]]; return; }
        var lo = v[0] - v[1], hi = v[0] + v[1], pad = v[2] - v[1];
        if (k === "H") { var d = x - v[0]; d = ((d + 0.5) % 1 + 1) % 1 - 0.5; x = v[0] + d; }
        if (mode === "add") { lo = Math.min(lo, x - 0.02); hi = Math.max(hi, x + 0.02); }
        else { if (x - lo < hi - x) lo = Math.min(hi, x + 0.02); else hi = Math.max(lo, x - 0.02); }
        var c = (lo + hi) / 2; c = k === "H" ? ((c % 1) + 1) % 1 : clamp(c, 0, 1);
        var half = clamp((hi - lo) / 2, 0, 0.5);
        S.hk[k] = [c, half, clamp(half + Math.max(pad, 0), 0, 0.5)];
      });
    }
    redrawers.push(function () { if (!S._hkDrag) S.hk = strToHsl(S.hsl); drawBars(); });

    /* Premiere 26 layout: [✓ show mask] [Color/Gray ▾] [invert] [Reset] on one row */
    var mrow = h("div", "maskrow");
    var smL = h("label", "mchk"), smCb = h("input"); smCb.type = "checkbox"; smL.title = "Show Mask"; smL.appendChild(smCb);
    smCb.addEventListener("change", function () { S.v.showMask = smCb.checked; queueNum("showMask", smCb.checked); });
    redrawers.push(function () { smCb.checked = !!S.v.showMask; });
    var MODES = ["Color/Gray", "Color/Black", "White/Black"];
    var mdd = h("div", "dd mdd"), mtxt = h("span", "", MODES[0]);
    mdd.appendChild(mtxt);
    mdd.insertAdjacentHTML("beforeend", '<svg width="10" height="6"><path d="M1 1l4 4 4-4" fill="none" stroke="#cfcfcf" stroke-width="1.5"/></svg>');
    redrawers.push(function () { mtxt.textContent = MODES[S.v.maskMode || 0] || MODES[0]; });
    mdd.addEventListener("mousedown", function (e) {
      e.preventDefault(); e.stopPropagation();
      if (openMenu) { closeMenu(); return; }
      var cur = S.v.maskMode || 0, m = h("div", "menu"), openedAt = Date.now(), moved = false, sx = e.clientX, sy = e.clientY, curEl = null;
      m.addEventListener("mousemove", function (ev) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) moved = true; });
      MODES.forEach(function (t, i) {
        var it = h("div", "mi" + (cur === i ? " cur" : ""), t);
        it.addEventListener("mouseup", function () { if (!moved && Date.now() - openedAt < 600) return; closeMenu(); S.v.maskMode = i; queueNum("maskMode", i); redrawAll(); });
        m.appendChild(it); if (cur === i) curEl = it;
      });
      document.body.appendChild(m);
      var r = mdd.getBoundingClientRect(), vh = window.innerHeight;
      m.style.left = Math.max(4, r.left - 26) + "px"; m.style.minWidth = (r.width + 26) + "px";
      var top = r.top - 5 - (curEl ? curEl.offsetTop : 0);
      m.style.top = clamp(top, 6, vh - m.scrollHeight - 6) + "px";
      openMenu = m;
    });
    var inv = h("span", "minv"); inv.title = "Invert Mask";
    inv.innerHTML = '<svg width="18" height="16" viewBox="0 0 18 16"><rect x="1" y="1" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M1 15L17 1V13a2 2 0 01-2 2z" fill="currentColor"/></svg>';
    inv.addEventListener("click", function () { S.v.invMask = !S.v.invMask; queueNum("invMask", S.v.invMask); redrawAll(); });
    redrawers.push(function () { inv.classList.toggle("on", !!S.v.invMask); });
    var kreset = h("button", "btn mreset", "Reset");
    kreset.addEventListener("click", function () {
      S.hk = clone(HSL_DEF); sendKey();
      ["showMask", "invMask", "maskMode", "hslUseH", "hslUseS", "hslUseL"].forEach(function (k) { S.v[k] = DEF[k]; queueNum(k, DEF[k]); });
      redrawAll();
    });
    mrow.appendChild(smL); mrow.appendChild(mdd); mrow.appendChild(inv); mrow.appendChild(kreset);
    keyB.appendChild(mrow);

    var rf = sub(b, "Refine");
    slider(rf, "Denoise", "denoise", 0, 100);
    slider(rf, "Blur", "blur", 0, 100);

    var cr = sub(b, "Correction");
    var tb = h("div", "wmode");
    var b1 = h("span", "wm on"); b1.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="4.5" fill="currentColor"/></svg>'; b1.title = "1 wheel";
    var b3 = h("span", "wm"); b3.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3.3" fill="currentColor"/><circle cx="5" cy="11" r="3.3" fill="currentColor" opacity=".85"/><circle cx="11" cy="11" r="3.3" fill="currentColor" opacity=".7"/></svg>'; b3.title = "3 wheels";
    tb.appendChild(b1); tb.appendChild(b3);
    var cbox = h("div", "wbox"); cbox.appendChild(tb); cr.appendChild(cbox);
    var w1 = h("div", "wheels1"), w3 = h("div", "wheels3");
    cbox.appendChild(w1); cbox.appendChild(w3); w3.style.display = "none";
    function sendC() { queueStr("Correction", wheelsToStr(S.corr)); }
    wheel(w1, "", function () { return S.corr.Midtones; }, sendC, function () { return clamp(Math.floor((cbox.clientWidth || 300) * 0.52), 90, 230); });
    wheel(w3, "Shadows", function () { return S.corr.Shadows; }, sendC, function () { return three(cbox); }, "low");
    wheel(w3, "Midtones", function () { return S.corr.Midtones; }, sendC, function () { return three(cbox); }, "high");
    wheel(w3, "Highlights", function () { return S.corr.Highlights; }, sendC, function () { return three(cbox); }, "low");
    function mode(t) { b1.classList.toggle("on", !t); b3.classList.toggle("on", t); w1.style.display = t ? "none" : ""; w3.style.display = t ? "" : "none"; redrawAll(); }
    b1.addEventListener("click", function () { mode(false); });
    b3.addEventListener("click", function () { mode(true); });
    slider(cr, "Temperature", "hTemp", -100, 100, { grad: GR.temp });
    slider(cr, "Tint", "hTint", -100, 100, { grad: GR.tint });
    slider(cr, "Contrast", "hContrast", -100, 100);
    slider(cr, "Sharpen", "hSharpen", -100, 100);
    slider(cr, "Saturation", "hSat", 0, 200);
    resetBtn(cr, ["denoise", "blur", "hTemp", "hTint", "hContrast", "hSharpen", "hSat"], function () { S.corr = strToWheels(""); sendC(); });
  });

  /* ---- Vignette ---- */
  safe(function () {
    var b = section("Vignette", "vigOn", false);
    slider(b, "Amount", "vAmount", -5, 5);
    slider(b, "Midpoint", "vMid", 0, 100);
    slider(b, "Roundness", "vRound", -100, 100);
    slider(b, "Feather", "vFeather", 0, 100);
    resetBtn(b, ["vAmount", "vMid", "vRound", "vFeather"]);
  });

  /* Info tab links → default browser */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".lnk");
    if (!a) return;
    e.preventDefault();
    var u = a.getAttribute("data-url");
    try { if (window.cep && window.cep.util && window.cep.util.openURLInDefaultBrowser) { window.cep.util.openURLInDefaultBrowser(u); return; } } catch (x) {}
    try { nreq("child_process").exec((IS_WIN ? 'start "" ' : "open ") + '"' + u + '"'); } catch (x2) {}
  });

  /* ---------------- header: tabs / fx / reset all ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (t) {
    t.addEventListener("click", function () {
      Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (x) { x.classList.toggle("on", x === t); });
      var ed = t.getAttribute("data-t") === "edit";
      $("#root").style.display = ed ? "" : "none"; $("#settings").style.display = ed ? "none" : "";
      $(".chips").style.display = ed ? "" : "none"; $(".instrow").style.display = ed ? "" : "none";
      if (ed) setTimeout(redrawAll, 0);
    });
  });
  try { $("#ver").textContent = "v" + (window.__APP_VER__ || "?") + (window.__INSTALLED_VER__ && window.__INSTALLED_VER__ !== window.__APP_VER__ ? " (설치본 v" + window.__INSTALLED_VER__ + ")" : ""); } catch (e) {}
  $("#undoB").addEventListener("click", function () { panelUndo(-1); });
  $("#redoB").addEventListener("click", function () { panelUndo(1); });
  redrawers.push(function () {
    var hh = S.clipId && HIST[S.clipId];
    $("#undoB").classList.toggle("off", !(hh && hh.i > 0));
    $("#redoB").classList.toggle("off", !(hh && hh.i < hh.list.length - 1));
  });
  /* clicking / coming back to the panel → re-read the clip (no Lumetri = all defaults, otherwise its values) */
  function refreshNow() { if (!sending && Date.now() - S.lastTouch > 300) pull(true); }
  window.addEventListener("focus", refreshNow);
  document.addEventListener("mouseenter", refreshNow);
  document.addEventListener("mousedown", function (e) { if (!e.target.closest || !e.target.closest("#root")) refreshNow(); }, true);
  var ON_KEYS = ["basicOn", "creOn", "curvesOn", "wheelsOn", "hslOn", "vigOn"];
  $("#fxAll").addEventListener("click", function () {
    var anyOn = ON_KEYS.some(function (k) { return S.v[k]; });
    ON_KEYS.forEach(function (k) { S.v[k] = !anyOn; queueNum(k, !anyOn); });
    redrawAll();
  });
  redrawers.push(function () { $("#fxAll").classList.toggle("off", !ON_KEYS.some(function (k) { return S.v[k]; })); });
  $("#resetAll").addEventListener("click", function () {
    if (!S.has) return;
    Object.keys(DEF).forEach(function (k) { S.v[k] = DEF[k]; pend.nums[k] = DEF[k]; });
    S.rgb = clone(IDENT_RGB); pend.strs["RGB Curves"] = rgbToStr(S.rgb);
    HUE_CURVES.forEach(function (c) { S.hc[c.key] = []; pend.strs[c.key] = "0:"; });
    S.wheels = strToWheels(""); pend.strs["Color Wheels"] = wheelsToStr(S.wheels);
    S.corr = strToWheels(""); pend.strs["Correction"] = wheelsToStr(S.corr);
    S.hsl = hslToStr(HSL_DEF); pend.strs["HSL Secondary"] = S.hsl;
    S.lastTouch = Date.now(); flush(); redrawAll();
  });
  try { $("#reload2").addEventListener("click", function () { $("#reload2").classList.add("spin"); $("#reload").click(); }); } catch (e) {}
  /* Info → copy diagnostics (panel / Premiere version, language, the effect name found, last error) */
  try {
    var dg = document.createElement("button"); dg.className = "btn"; dg.id = "diag";
    dg.textContent = window.__LC_LANG__ === "ko" ? "진단 정보 복사" : "진단 정보 복사 (Copy diagnostics)";
    $("#reload2").parentNode.appendChild(dg);
    dg.addEventListener("click", function () {
      ensureHost().then(function () { return host("LC0202.diag()"); }).then(function (d) {
        var L = window.__LOADER__ || {};
        var txt = "Lumetri Color(2027) " + (L.version || "?") + " / installed " + (L.installed || "?") + " / lang " + (window.__LC_LANG__ || "en") +
          " / " + navigator.platform + "\nPremiere: " + d + "\nLast error: " + (lastErr || "-");
        var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        dg.textContent = ok ? (window.__LC_LANG__ === "ko" ? "복사했어요 ✓" : "복사했어요 ✓ (Copied)") : txt;
        setTimeout(function () { dg.textContent = window.__LC_LANG__ === "ko" ? "진단 정보 복사" : "진단 정보 복사 (Copy diagnostics)"; }, 2500);
      });
    });
  } catch (e) {}
  /* refresh: reload the host script (jsx) and the panel itself */
  $("#reload").addEventListener("click", function () {
    var done = function () { location.reload(); };
    var L = window.__LOADER__;
    if (!L) { ensureHost(true).then(done, done); return; }
    $("#reload").classList.add("spin");
    msg("Checking for updates\u2026");
    L.check(function (st, v) {
      if (st === "reinstall") { infoNote("새 버전은 설치파일로 다시 설치해야 해요. 최신 설치파일을 받아 주세요."); $("#reload").classList.remove("spin"); $("#reload2").classList.remove("spin"); return; }
      if (st === "fail") {   /* stay on screen and say why instead of silently reloading */
        var why = (L.lastFail && L.lastFail()) || "인터넷 연결 또는 GitHub 접속을 확인해 주세요";
        lastErr = "update: " + why;
        infoNote("업데이트를 받지 못했어요 — " + why);
        $("#reload").classList.remove("spin"); $("#reload2").classList.remove("spin");
        ensureHost(true); return;
      }
      if (st === "ready") msg("Updating to v" + v + "\u2026");
      ensureHost(true).then(done, done);
    });
  });

  /* ---------------- polling ---------------- */
  var lastSig = "";
  var polling = false, nPoll = 0, idle = 0;
  /* "hot" = the panel was used in the last 8s (that's when ⌘Z usually follows) → poll fast.
     Otherwise back off while nothing changes: 0.2s → 0.4 → 0.8 → 1.5s. Hidden panel → no polling. */
  function hot() { return Date.now() - S.lastTouch < 8000 || Date.now() - S.lastHover < 8000; }
  function nextDelay() {
    if (document.hidden) return 1500;
    if (hot()) return 200;
    return Math.min(1500, 200 * Math.pow(2, Math.min(idle, 3)));
  }
  function loop() { if (!document.hidden) tick(); setTimeout(loop, nextDelay()); }
  function tick() {
    /* skip only while the user is actually working the panel (dragging / gesture not committed yet) */
    if (polling || sending || S.dragging || Object.keys(gNum).length || Object.keys(gStr).length || Date.now() - S.lastTouch < 150) return;
    polling = true; nPoll++;
    /* curves / wheels / HSL are read every time only while the panel is in use; otherwise every 3rd poll */
    var deep = hot() || nPoll % 3 === 0;
    ensureHost().then(function () { return host("LC0202.poll(" + q(lastSig) + "," + (S.inst >= 0 ? S.inst : -1) + "," + deep + ")"); }).then(function (r) {
      polling = false;
      if (bad(r)) { hostOk = false; return; }
      if (r === "=") { idle++; return; }
      idle = 0;
      var nl = r.indexOf("\n"), sig = nl < 0 ? r : r.slice(0, nl), js = nl < 0 ? "" : r.slice(nl + 1);
      var sameClip = lastSig.split("|")[0] === sig.split("|")[0];
      lastSig = sig;
      if (sig.split("|")[0] !== S.clipId) S.inst = -1;
      if (!sameClip || !js) { pull(true); return; }
      if (sending || S.dragging || Object.keys(gNum).length || Object.keys(gStr).length) return;   /* user touched it meanwhile */
      if (js === lastJson) return;
      lastJson = js;
      var o; try { o = JSON.parse(js); } catch (e) { return; }
      applyState(o);
    }, function () { polling = false; });
  }
  /* safety net only: the poll above already catches every change */
  function slowTick() { if (!document.hidden && !sending && Date.now() - S.lastTouch > 1500) pull(false); }
  S.lastHover = 0;
  document.addEventListener("mousemove", function () { S.lastHover = Date.now(); if (idle) { idle = 0; } }, true);
  setTimeout(loop, 200);
  setInterval(slowTick, 15000);
  window.addEventListener("resize", function () { redrawAll(); });

  /* CEP sometimes opens the panel without painting it (blank panel until resized) → nudge a repaint a few times */
  function repaint() {
    try {
      var b = document.body; b.style.opacity = "0.999"; void b.offsetHeight;
      requestAnimationFrame(function () { b.style.opacity = ""; redrawAll(); });
    } catch (e) {}
  }
  [200, 800, 2000, 4000].forEach(function (t) { setTimeout(repaint, t); });
  window.addEventListener("focus", repaint);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) repaint(); });

  if (LANG === "ko") {   /* Korean edition: Korean-only Info text and its own name */
    try {
      Array.prototype.forEach.call(document.querySelectorAll("#tab-info .en, .en"), function (e) { e.style.display = "none"; });
      Array.prototype.forEach.call(document.querySelectorAll(".sth"), function (e) { if (/Lumetri Color\(2027\)/.test(e.textContent)) e.textContent = "Lumetri 색상(2027)"; });
      var rb = document.querySelector("#reload2 span"); if (rb) rb.textContent = "새로고침 · 업데이트 확인";
    } catch (e) {}
  }
  startI18n();
  redrawAll();
  pull(true);
})();
