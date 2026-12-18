/* 0202 Lumetri Color — host script (ExtendScript, Premiere Pro)
   Reads / writes the Lumetri Color effect on the target clip.
   Numeric + bool params: DOM component properties.
   Curves / wheels / HSL ranges: QE component text params (getParamValue / setParamValue). */

/* Premiere's ExtendScript engine has no JSON unless another panel happened to load one → bring our own */
if (typeof JSON !== "object" || !JSON || typeof JSON.stringify !== "function") {
    JSON = {};
}
if (typeof JSON.stringify !== "function") {
    JSON.stringify = function (v) {
        function q(str) {
            return '"' + String(str).replace(/[\\"\u0000-\u001f\u2028\u2029]/g, function (c) {
                var m = { '"': '\\"', "\\": "\\\\", "\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t" }[c];
                return m || "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4);
            }) + '"';
        }
        function ser(x) {
            if (x === null || x === undefined) return "null";
            var t = typeof x;
            if (t === "number") return isFinite(x) ? String(x) : "null";
            if (t === "boolean") return x ? "true" : "false";
            if (t === "string") return q(x);
            if (x instanceof Array) { var a = []; for (var i = 0; i < x.length; i++) a.push(ser(x[i])); return "[" + a.join(",") + "]"; }
            if (t === "object") { var o = []; for (var k in x) { if (x.hasOwnProperty(k) && x[k] !== undefined && typeof x[k] !== "function") o.push(q(k) + ":" + ser(x[k])); } return "{" + o.join(",") + "}"; }
            return "null";
        }
        return ser(v);
    };
}
if (typeof JSON.parse !== "function") {
    JSON.parse = function (t) { return eval("(" + t + ")"); };
}

var LC0202 = (function () {
    var LUMI = "Lumetri Color";

    /* key: [DOM index (Premiere 27 layout), displayName, nth occurrence of that name] */
    var MAP = {
        basicOn: [3, "Active", 0],
        hdr: [1, "High Dynamic Range", 0],
        hdrWhite: [8, "HDR White", 0],
        inLut: [6, "Input LUT", 0],
        lutIntensity: [11, "Intensity", 0],
        temp: [14, "Temperature", 0],
        tint: [15, "Tint", 0],
        sat: [16, "Saturation", 0],
        exposure: [19, "Exposure", 0],
        contrast: [20, "Contrast", 0],
        highlights: [21, "Highlights", 0],
        shadows: [22, "Shadows", 0],
        whites: [23, "Whites", 0],
        blacks: [24, "Blacks", 0],
        creOn: [31, "Active", 1],
        look: [34, "Look", 0],
        creIntensity: [38, "Intensity", 1],
        faded: [40, "Faded Film", 0],
        cSharpen: [41, "Sharpen", 0],
        vibrance: [42, "Vibrance", 0],
        cSat: [43, "Saturation", 1],
        tintBal: [45, "Tint Balance", 0],
        curvesOn: [49, "Active", 2],
        rgbOn: [51, "Active", 3],
        hscOn: [56, "Active", 4],
        wheelsOn: [74, "Active", 9],
        hslOn: [82, "Active", 10],
        showMask: [88, "Show Mask", 0],
        maskMode: [89, " ", -1],
        invMask: [90, "Invert Mask", 0],
        hslUseH: [91, " ", -1],
        hslUseS: [92, " ", -1],
        hslUseL: [93, " ", -1],
        denoise: [95, "Denoise", 0],
        blur: [96, "Blur", 0],
        hTemp: [101, "Temperature", 1],
        hTint: [102, "Tint", 1],
        hContrast: [103, "Contrast", 1],
        hSharpen: [104, "Sharpen", 1],
        hSat: [105, "Saturation", 2],
        vigOn: [109, "Active", 11],
        vAmount: [110, "Amount", 0],
        vMid: [111, "Midpoint", 0],
        vRound: [112, "Roundness", 0],
        vFeather: [113, "Feather", 0]
    };
    /* keys whose QE name is the FIRST param with that name → QE setParamValue reaches the right one.
       QE writes are recorded in Premiere's undo history; DOM setValue writes are not. */
    var QN = { temp: "Temperature", tint: "Tint", sat: "Saturation", exposure: "Exposure", contrast: "Contrast", highlights: "Highlights",
        shadows: "Shadows", whites: "Whites", blacks: "Blacks", lutIntensity: "Intensity", faded: "Faded Film", cSharpen: "Sharpen",
        vibrance: "Vibrance", tintBal: "Tint Balance", denoise: "Denoise", blur: "Blur", vAmount: "Amount", vMid: "Midpoint",
        vRound: "Roundness", vFeather: "Feather" };
    var QPOP = { look: "Look", inLut: "Input LUT" };
    var QSTR = ["RGB Curves", "Hue vs Sat", "Hue vs Hue", "Hue vs Luma", "Luma vs Sat", "Sat vs Sat", "Color Wheels", "HSL Secondary", "Correction"];

    function seq() { return app.project.activeSequence; }

    function isLumi(c) {
        try { if (c.matchName && /Lumetri/i.test(c.matchName)) return true; } catch (e) {}
        try { return c.displayName.indexOf("Lumetri") >= 0; } catch (e2) {}
        return false;
    }

    /* ---------- target clip ---------- */
    function findTrackPos(s, clip) {
        for (var t = 0; t < s.videoTracks.numTracks; t++) {
            var tr = s.videoTracks[t];
            for (var i = 0; i < tr.clips.numItems; i++) if (tr.clips[i].nodeId === clip.nodeId) return { t: t, i: i };
        }
        return null;
    }

    var force = null;   /* test hook: {t, i} */
    function target() {
        var s = seq();
        if (!s) return null;
        if (force) { try { var fc = s.videoTracks[force.t].clips[force.i]; if (fc) return { seq: s, clip: fc, t: force.t, i: force.i, how: "test" }; } catch (ef) {} }
        var sel = [];
        try { sel = s.getSelection(); } catch (e) {}
        for (var k = 0; k < sel.length; k++) {
            var c = sel[k];
            if (c && c.mediaType === "Video") {
                var p = findTrackPos(s, c);
                if (p) return { seq: s, clip: c, t: p.t, i: p.i, how: "sel" };
            }
        }
        /* nothing selected: topmost enabled video clip under the playhead (like the old Lumetri panel) */
        var now = Number(s.getPlayerPosition().ticks);
        for (var t = s.videoTracks.numTracks - 1; t >= 0; t--) {
            var tr = s.videoTracks[t];
            try { if (tr.isMuted && tr.isMuted()) continue; } catch (e3) {}
            for (var i = 0; i < tr.clips.numItems; i++) {
                var cl = tr.clips[i];
                if (Number(cl.start.ticks) <= now && Number(cl.end.ticks) > now) {
                    try { if (cl.disabled) continue; } catch (e4) {}
                    return { seq: s, clip: cl, t: t, i: i, how: "playhead" };
                }
            }
        }
        return null;
    }

    function lumis(clip) {
        var out = [], cs = clip.components;
        for (var i = 0; i < cs.numItems; i++) if (isLumi(cs[i])) out.push(cs[i]);
        return out;
    }

    /* ---------- QE ---------- */
    function tpf(s) { try { return Number(s.getSettings().videoFrameRate.ticks) || 10584000000; } catch (e) { return 10584000000; } }

    function qeItem(tg) {
        app.enableQE();
        var qs = qe.project.getActiveSequence();
        var qt = qs.getVideoTrackAt(tg.t);
        var st = Number(tg.clip.start.ticks), f = tpf(tg.seq), best = null;
        for (var k = 0; k < qt.numItems; k++) {
            var it = qt.getItemAt(k);
            if (!it || it.type === "Empty") continue;
            var d = Math.abs(Number(it.start.ticks) - st);
            if (d < f / 2) {
                if (it.name === tg.clip.name) return it;
                if (!best) best = it;
            }
        }
        return best;
    }

    function qeLumis(it) {
        var out = [];
        for (var i = 0; i < it.numComponents; i++) {
            var c = it.getComponentAt(i);
            if (c && c.name && c.name.indexOf("Lumetri") >= 0) out.push(c);
        }
        return out;
    }

    /* effect names are localized (e.g. Korean Premiere) → find Lumetri in the effect list if the English name fails */
    var lumiName = null;
    function lumiFx() {
        app.enableQE();
        /* real names from Premiere's own effect list first, then known names */
        var names = lumiName ? [lumiName] : [];
        try {
            var l = qe.project.getVideoEffectList();
            for (var i = 0; l && i < l.length; i++) if (/lumetri/i.test(String(l[i]))) names.push(String(l[i]));
        } catch (e) {}
        names = names.concat([LUMI, "Lumetri \uC0C9\uC0C1", "Lumetri-Farbe", "Couleur Lumetri", "Color Lumetri", "Lumetri \u30AB\u30E9\u30FC"]);
        for (var j = 0; j < names.length; j++) {
            var fx = null;
            try { fx = qe.project.getVideoEffectByName(names[j]); } catch (e2) {}
            if (fx && (fx.name === undefined || /lumetri/i.test(String(fx.name)))) { lumiName = names[j]; return fx; }
        }
        return null;
    }
    function addLumetri(tg) {
        try { if (tg.seq.videoTracks[tg.t].isLocked()) throw new Error("locked"); } catch (eL) { if (eL.message === "locked") throw eL; }
        var it = qeItem(tg);
        if (!it) throw new Error("noqe");
        var fx = lumiFx();
        if (!fx) throw new Error("nofx");
        it.addVideoEffect(fx);
    }
    /* why adding failed, for the panel's message and the Info tab's diagnostics */
    function addFailInfo(tg, err) {
        var a = [];
        try { for (var i = 0; i < tg.clip.components.numItems; i++) a.push(tg.clip.components[i].displayName); } catch (e) {}
        var kind = "";
        try { var pi = tg.clip.projectItem; kind = !pi ? "noitem" : (pi.isSequence && pi.isSequence()) ? "nested" : (pi.isMulticamClip && pi.isMulticamClip()) ? "multicam" : (pi.isAdjustmentLayer && pi.isAdjustmentLayer()) ? "adjustment" : "media"; } catch (e2) {}
        return { ok: false, why: "addfail", reason: err || "notadded", kind: kind, fx: lumiName, comps: a.join(","), track: "V" + (tg.t + 1), pp: app.version, loc: $.locale };
    }
    function diag() {
        var o = { pp: app.version, build: app.build, loc: $.locale, os: $.os, fx: null, seq: null, target: null };
        try { var f = lumiFx(); o.fx = f ? lumiName : "NOT FOUND"; } catch (e) { o.fx = "err " + e; }
        try { var s = seq(); o.seq = s ? s.name : null; } catch (e2) {}
        try { var tg = target(); if (tg) o.target = { name: tg.clip.name, track: "V" + (tg.t + 1), how: tg.how, lumetri: lumis(tg.clip).length }; } catch (e3) {}
        return JSON.stringify(o);
    }
    /* after adding, the DOM can lag a moment (and the clip object can be stale) → look again */
    function lumisAfterAdd(tg) {
        for (var r = 0; r < 6; r++) {
            var ls = lumis(tg.clip);
            if (ls.length) return ls;
            try { var t2 = target(); if (t2) { tg.clip = t2.clip; ls = lumis(tg.clip); if (ls.length) return ls; } } catch (e) {}
            $.sleep(60);
        }
        return [];
    }

    /* ---------- props ---------- */
    function prop(comp, key) {
        var m = MAP[key], ps = comp.properties;
        if (!m) return null;
        try { if (m[0] < ps.numItems && ps[m[0]].displayName === m[1]) return ps[m[0]]; } catch (e) {}
        var n = 0;
        for (var i = 0; i < ps.numItems; i++) {
            if (ps[i].displayName === m[1]) { if (n === m[2]) return ps[i]; n++; }
        }
        /* localized Premiere: names differ but the layout is the same → trust the index */
        if (localized(comp) && m[0] < ps.numItems) return ps[m[0]];
        return null;
    }
    function localized(comp) {
        try { var ps = comp.properties; return ps.numItems > 113 && ps[8].displayName !== "HDR White"; } catch (e) { return false; }
    }
    /* QE name of a text param (curves, wheels, HSL) on localized Premiere:
       bilingual UI shows "RGB 곡선 (RGB Curves)", Korean-only shows "RGB 곡선" */
    var KO = { "RGB Curves": ["RGB \uACE1\uC120"],
        "Hue vs Sat": ["\uC0C9\uC870 \uBC0F \uCC44\uB3C4", "\uC0C9\uC870 \uB300 \uCC44\uB3C4"],
        "Hue vs Hue": ["\uC0C9\uC870 \uBC0F \uC0C9\uC870", "\uC0C9\uC870 \uB300 \uC0C9\uC870"],
        "Hue vs Luma": ["\uC0C9\uC870 \uBC0F \uB8E8\uB9C8", "\uC0C9\uC870 \uB300 \uB8E8\uB9C8"],
        "Luma vs Sat": ["\uB8E8\uB9C8 \uBC0F \uCC44\uB3C4", "\uB8E8\uB9C8 \uB300 \uCC44\uB3C4"],
        "Sat vs Sat": ["\uCC44\uB3C4 \uBC0F \uCC44\uB3C4", "\uCC44\uB3C4 \uB300 \uCC44\uB3C4"],
        "Color Wheels": ["\uC0C9\uC0C1 \uD720"], "HSL Secondary": ["HSL \uBCF4\uC870"], "Correction": ["\uAD50\uC815", "\uBCF4\uC815"] };
    var qsCache = {};
    function qstr(comp, eng) {
        if (!localized(comp)) return eng;
        if (qsCache[eng]) return qsCache[eng];
        var ps = comp.properties, cands = KO[eng] || [], i, dn;
        for (i = 0; i < ps.numItems; i++) { try { dn = ps[i].displayName; } catch (e) { continue; } if (dn === eng || dn.indexOf("(" + eng + ")") >= 0) return (qsCache[eng] = dn); }
        for (var c = 0; c < cands.length; c++) for (i = 0; i < ps.numItems; i++) { try { dn = ps[i].displayName; } catch (e2) { continue; } if (dn === cands[c]) return (qsCache[eng] = dn); }
        return eng;
    }
    /* QE param name for a key: English, or the localized DOM name at the same place */
    function qname(comp, k) {
        if (!localized(comp)) return QN[k];
        try { return comp.properties[MAP[k][0]].displayName; } catch (e) { return QN[k]; }
    }

    function pick(list, inst) {
        if (!list.length) return null;
        if (inst === undefined || inst === null || inst < 0 || inst >= list.length) return list[list.length - 1];
        return list[inst];
    }

    function refresh(comp) {
        /* QE text params change the stored value but Premiere only re-renders (and only invalidates its
           frame cache) when a DOM param changes to a NEW value. HDR White only matters in HDR mode, so a
           unique tiny offset there forces a fresh render without touching the look. */
        var p = prop(comp, "hdrWhite");
        if (!p) return;
        try { p.setValue(100 + ((new Date().getTime() % 99991) + 1) * 1e-7, true); } catch (e) {}
    }

    /* ---------- API ---------- */
    function state(inst) {
        var tg = target();
        if (!tg) return JSON.stringify({ ok: false, why: seq() ? "noclip" : "noseq" });
        var ls = lumis(tg.clip);
        var r = { ok: true, seq: tg.seq.name, src: (function () { try { return tg.clip.projectItem.name; } catch (e) { return tg.clip.name; } })(), clip: tg.clip.name, id: tg.clip.nodeId, how: tg.how, count: ls.length, inst: ls.length ? (inst >= 0 && inst < ls.length ? inst : ls.length - 1) : -1, v: {}, s: {} };
        if (!ls.length) return JSON.stringify(r);
        var comp = ls[r.inst];
        for (var k in MAP) {
            if (!MAP.hasOwnProperty(k)) continue;
            var p = prop(comp, k);
            if (!p) continue;
            try { r.v[k] = p.getValue(); } catch (e) {}
        }
        try {
            var aps = comp.properties;
            for (var ai = aps.numItems - 1; ai >= 0; ai--) if (aps[ai].displayName === "Auto Tone Analytics Data" || (ai === 126 && localized(comp))) { r.v.autoPressed = /"mAutoTonePressed"\s*:\s*true/.test(String(aps[ai].getValue())); break; }
        } catch (eA) {}
        try {
            var it = qeItem(tg), ql = it ? qeLumis(it) : [];
            var qc = ql[r.inst];
            if (qc) for (var j = 0; j < QSTR.length; j++) { try { r.s[QSTR[j]] = String(qc.getParamValue(qstr(comp, QSTR[j]))); } catch (e2) {} }
            /* numbers changed by ⌘Z in Premiere (undo of a QE commit) can still read old through the DOM → take the QE value */
            if (qc) for (var qk in QN) {
                if (!QN.hasOwnProperty(qk)) continue;
                try { var qv = parseFloat(String(qc.getParamValue(qname(comp, qk)))); if (!isNaN(qv) && isFinite(qv)) r.v[qk] = qv; } catch (e6) {}
            }
        } catch (e3) { r.qeErr = String(e3); }
        return JSON.stringify(r);
    }

    /* req: {inst, nums:{key:val}, strs:{name:text}, nudge:bool, add:bool} */
    function set(reqText) {
        var req = eval("(" + reqText + ")");
        var tg = target();
        if (!tg) return JSON.stringify({ ok: false, why: "noclip" });
        var ls = lumis(tg.clip), added = false;
        if (!ls.length || req.add) {
            try { addLumetri(tg); } catch (eA) { return JSON.stringify(addFailInfo(tg, eA.message)); }
            ls = lumisAfterAdd(tg);
            if (!ls.length) return JSON.stringify(addFailInfo(tg, ""));
            added = true;
            /* adding the effect is its own step (its own undo entry in Premiere); the panel sends the values in a second call */
            if (req.nums || req.strs || req.commit || req.scommit) return JSON.stringify({ ok: true, n: 0, added: true, resend: true, inst: ls.length - 1, count: ls.length });
        }
        var idx = added ? ls.length - 1 : (req.inst >= 0 && req.inst < ls.length ? req.inst : ls.length - 1);
        var comp = ls[idx];
        var k, n = 0, popQE = false;
        if (req.nums) for (k in req.nums) {
            if (!req.nums.hasOwnProperty(k)) continue;
            /* Look / Input LUT: a DOM write only changes the visible popup; the next QE write (any slider commit)
               puts it back to None. Through QE both copies are set, it sticks, and it is one undo step. */
            if (QPOP[k]) {
                try {
                    var itp = qeItem(tg), qcp = itp ? qeLumis(itp)[idx] : null;
                    var pn = localized(comp) ? comp.properties[MAP[k][0]].displayName : QPOP[k];
                    if (qcp) { qcp.setParamValue(pn, String(req.nums[k])); n++; popQE = true; continue; }
                } catch (eP) {}
            }
            var p = prop(comp, k);
            if (!p) continue;
            try { p.setValue(req.nums[k], true); n++; } catch (e) {}
        }
        var touchedQE = popQE;
        if (req.strs) {
            var it = qeItem(tg), qc = it ? qeLumis(it)[idx] : null;
            if (qc) for (k in req.strs) {
                if (!req.strs.hasOwnProperty(k)) continue;
                try { qc.setParamValue(qstr(comp, k), req.strs[k]); touchedQE = true; n++; } catch (e2) {}
            }
        }
        /* commit = end of a gesture: put back the value from before the gesture (not recorded, and without a redraw so the
           picture doesn't blink back), then write the final
           value through QE so ONE undo step in Premiere goes back to where the gesture started */
        if (req.commit || req.scommit) {
            var it2 = qeItem(tg), qc2 = it2 ? qeLumis(it2)[idx] : null;
            if (req.commit) for (k in req.commit) {
                if (!req.commit.hasOwnProperty(k) || !QN[k] || !qc2) continue;
                var c = req.commit[k], p2 = prop(comp, k);
                try { if (p2) p2.setValue(c.from, false); qc2.setParamValue(qname(comp, k), String(c.to)); n++; } catch (e3) { try { if (p2) p2.setValue(c.to, true); } catch (e4) {} }
            }
            if (req.scommit && qc2) for (k in req.scommit) {
                if (!req.scommit.hasOwnProperty(k)) continue;
                try { var qk2 = qstr(comp, k); qc2.setParamValue(qk2, req.scommit[k].from); qc2.setParamValue(qk2, req.scommit[k].to); touchedQE = true; n++; } catch (e5) {}
            }
        }
        if (touchedQE && req.nudge !== false) refresh(comp);
        return JSON.stringify({ ok: true, n: n, added: added, inst: idx, count: ls.length });
    }

    /* Lumetri's own Auto: the unnamed button right after the first "HDR White" (index 9 in Premiere 27).
       Setting it true makes Premiere run its Auto Tone and write the Basic Correction values itself
       → identical to pressing Auto in Effect Controls, and ONE undo step. */
    function autoTone(inst) {
        var tg = target();
        if (!tg) return "noclip";
        var ls = lumis(tg.clip);
        if (!ls.length) { try { addLumetri(tg); } catch (eA) { return "addfail"; } ls = lumisAfterAdd(tg); if (!ls.length) return "addfail"; }
        var comp = pick(ls, inst), ps = comp.properties, bi = -1;
        for (var i = 0; i < ps.numItems; i++) { if (ps[i].displayName === "HDR White") { bi = i + 1; break; } }
        if (bi < 0 || bi >= ps.numItems) bi = 9;
        try { ps[bi].setValue(true, true); } catch (e) { return "err " + e; }
        return "ok";
    }

    function setColor(key, r, g, b, inst) {
        var tg = target();
        if (!tg) return "noclip";
        var ls = lumis(tg.clip);
        if (!ls.length) { addLumetri(tg); ls = lumisAfterAdd(tg); }
        var comp = pick(ls, inst);
        var ps = comp.properties, idx = { setColor: 84, addColor: 85, remColor: 86, wb: 13 }[key];
        try { ps[idx].setColorValue(255, r, g, b, true); } catch (e) { return "err " + e; }
        var out = "";
        try { var it = qeItem(tg); var qc = qeLumis(it)[ls.length - 1]; out = String(qc.getParamValue(qstr(comp, "HSL Secondary"))); } catch (e2) {}
        return out;
    }

    function resetAll(inst) {
        var tg = target();
        if (!tg) return "noclip";
        return "ok";
    }

    /* Auto tone: export the frame at the playhead as PNG (the panel analyses it) */
    function frame(path) {
        var s = seq();
        if (!s) return "noseq";
        app.enableQE();
        var qs = qe.project.getActiveSequence();
        if (!qs) return "noseq";
        qs.exportFramePNG(qs.CTI.timecode, path);
        return "ok";
    }

    /* one round trip per tick: the fingerprint, plus the full state only when it changed */
    /* deep = also fingerprint curves / wheels / HSL (QE, heavier). A light poll keeps the last deep part. */
    function poll(last, inst, deep) {
        var g = sig(deep);
        if (!deep) { var lp = String(last).split("|"), gp = g.split("|"); if (gp.length === 4 && lp.length === 4 && lp[0] === gp[0]) { gp[3] = lp[3]; g = gp.join("|"); } }
        if (g === last) return "=";
        return g + "\n" + state(inst);
    }
    function sig(deep) {
        var tg = target();
        if (!tg) return seq() ? "noclip" : "noseq";
        var L = lumis(tg.clip), h = 0;
        /* cheap fingerprint of every Lumetri value → the panel notices ⌘Z in Premiere right away */
        for (var j = 0; j < L.length; j++) {
            var p = L[j].properties;
            for (var k = 0; k < p.numItems; k++) {
                var v; try { v = p[k].getValue(); } catch (e) { continue; }
                var x;
                if (typeof v === "number") x = Math.round(v * 10000);
                else if (v === true || v === false) x = v ? 1 : 2;
                else { var t = String(v); x = t.length; for (var c = 0; c < t.length && c < 64; c++) x = (x * 31 + t.charCodeAt(c)) | 0; }
                h = (h * 31 + x) | 0;
            }
        }
        /* curves / wheels / HSL live only in QE text params → include them, so ⌘Z on those shows up right away too */
        var h2 = "-";
        if (L.length && deep) try {
            h2 = 0;
            var it = qeItem(tg), ql = it ? qeLumis(it) : [];
            for (var qi = 0; qi < ql.length; qi++) for (var qj = 0; qj < QSTR.length; qj++) {
                var qt; try { qt = String(ql[qi].getParamValue(qstr(L[Math.min(qi, L.length - 1)], QSTR[qj]))); } catch (eq) { continue; }
                var y = qt.length; for (var qc = 0; qc < qt.length; qc++) y = (y * 31 + qt.charCodeAt(qc)) | 0;
                h2 = (h2 * 31 + y) | 0;
            }
        } catch (eQ) {}
        return tg.clip.nodeId + "|" + L.length + "|" + h + "|" + h2;
    }

    return { diag: diag, poll: poll, state: state, set: set, sig: sig, frame: frame, setColor: setColor, autoTone: autoTone, _force: function (t, i) { force = (t === null || t === undefined) ? null : { t: t, i: i }; return "ok"; } };
})();
