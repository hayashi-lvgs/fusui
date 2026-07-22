/* ==========================================================================
   方位のいえ — 共通スクリプト
   - トップ：方位盤・八方位グリッド・部屋グリッドを生成
   - 詳細：?slug= から room / direction ページを描画
   ========================================================================== */
(function () {
  "use strict";
  var DIRECTIONS = window.DIRECTIONS || [];
  var ROOMS = window.ROOMS || [];
  var bySlug = function (arr, s) { for (var i = 0; i < arr.length; i++) if (arr[i].slug === s) return arr[i]; return null; };
  var qs = function (name) { return new URLSearchParams(location.search).get(name); };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
  var css = function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); };

  /* ---------- reveal-on-scroll ---------- */
  function initReveal() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.14 });
    document.querySelectorAll(".reveal").forEach(function (n) { io.observe(n); });
  }

  /* ---------- shared compass renderer ---------- */
  function compass(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var S = canvas.width, C = S / 2;
    var start = -Math.PI / 2;                    // 北 at top
    var current = opts.current || null;          // highlighted kanji
    var animate = opts.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function draw(rot) {
      rot = rot || 0;
      ctx.clearRect(0, 0, S, S);
      var line = css("--line"), ink = css("--sumi"), ai = css("--ai"), soft = css("--sumi-soft"), washi = css("--washi");

      ctx.strokeStyle = line; ctx.lineWidth = S > 400 ? 1.4 : 1.2;
      var rings = S > 400 ? [C - 20, C - 96, C - 168] : [C - 14, C - 64];
      rings.forEach(function (r) { ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke(); });

      // rotating tick ring (large compass only)
      if (S > 400) {
        ctx.save(); ctx.translate(C, C); ctx.rotate(rot); ctx.translate(-C, -C);
        for (var i = 0; i < 72; i++) {
          var a = (i / 72) * Math.PI * 2, major = i % 9 === 0;
          var r1 = C - 20, r2 = C - (major ? 40 : 30);
          ctx.strokeStyle = major ? ai : line; ctx.lineWidth = major ? 1.8 : 1;
          ctx.beginPath();
          ctx.moveTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1);
          ctx.lineTo(C + Math.cos(a) * r2, C + Math.sin(a) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var dr = S > 400 ? C - 96 : C - 40;
      var lr = S > 400 ? C - 62 : C - 40;
      for (var d = 0; d < 8; d++) {
        var ang = start + (d / 8) * Math.PI * 2, dot = DIRECTIONS[d], cur = current && dot.kanji === current;
        if (S > 400) {
          ctx.strokeStyle = line; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(C, C);
          ctx.lineTo(C + Math.cos(ang) * (C - 100), C + Math.sin(ang) * (C - 100)); ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(C + Math.cos(ang) * dr, C + Math.sin(ang) * dr, cur ? 15 : (S > 400 ? 12 : 8), 0, Math.PI * 2);
        ctx.fillStyle = dot.color; ctx.fill();
        if (cur) { ctx.strokeStyle = ai; ctx.lineWidth = 2.5; ctx.stroke(); }
        if (S > 400) {
          ctx.fillStyle = ink;
          ctx.font = '600 42px ' + '"Hiragino Mincho ProN","Yu Mincho",serif';
          ctx.fillText(dot.kanji, C + Math.cos(ang) * lr, C + Math.sin(ang) * lr);
        }
      }

      var cr = S > 400 ? 60 : 30;
      ctx.beginPath(); ctx.arc(C, C, cr, 0, Math.PI * 2); ctx.fillStyle = ai; ctx.fill();
      ctx.fillStyle = washi;
      ctx.font = '500 ' + (S > 400 ? 58 : 28) + 'px "Hiragino Mincho ProN","Yu Mincho",serif';
      ctx.fillText("氣", C, C + (S > 400 ? 3 : 2));
    }

    var rot = 0, last = 0;
    function frame(t) { if (!last) last = t; var dt = (t - last) / 1000; last = t; rot += dt * 0.05; draw(rot); requestAnimationFrame(frame); }
    if (animate) requestAnimationFrame(frame); else draw(0);

    new MutationObserver(function () { if (!animate) draw(rot); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (!animate) draw(rot); });
  }

  /* ---------- home page ---------- */
  function initHome() {
    var cnv = document.getElementById("compass");
    if (cnv) compass(cnv, { animate: true });

    var dg = document.getElementById("dirGrid");
    if (dg) DIRECTIONS.forEach(function (d) {
      var a = document.createElement("a");
      a.className = "dir reveal"; a.href = "direction.html?slug=" + d.slug;
      a.innerHTML = '<div class="top"><span class="kanji">' + d.kanji + '</span>' +
        '<span class="dot" style="background:' + d.color + '"></span></div>' +
        '<div class="fortune">' + esc(d.fortune) + '</div>' +
        '<div class="color">' + esc(d.luckyColors) + '</div>';
      dg.appendChild(a);
    });

    var rg = document.getElementById("roomGrid");
    if (rg) ROOMS.forEach(function (r) {
      var a = document.createElement("a");
      a.className = "room reveal"; a.href = "room.html?slug=" + r.slug;
      a.style.setProperty("--swatch", r.color);
      a.innerHTML = '<span class="rname">' + r.name + ' <small>' + r.en + '</small></span>' +
        '<p>' + esc(shortDesc(r)) + '</p>';
      rg.appendChild(a);
    });
  }
  function shortDesc(r) { return r.summary.split("。")[0] + "。"; }

  /* ---------- shared partials ---------- */
  function paletteHTML(pal) {
    return '<div class="palette">' + pal.map(function (p) {
      return '<div class="swatch"><div class="sq" style="background:' + p[0] + '"></div><small>' + esc(p[1]) + '</small></div>';
    }).join("") + '</div>';
  }
  function listHTML(cls, items) {
    return '<ul>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join("") + '</ul>';
  }
  function doDont(item) {
    return '<div class="do-dont">' +
      '<div class="box good"><h3>やるとよいこと</h3>' + listHTML("good", item.do) + '</div>' +
      '<div class="box bad"><h3>避けたいこと</h3>' + listHTML("bad", item.dont) + '</div></div>';
  }
  function todayHTML(t) {
    return '<div class="today"><span class="badge">今日の一歩</span><div>' +
      '<h2>' + esc(t.title) + '</h2><p>' + esc(t.body) + '</p></div></div>';
  }

  /* ---------- room detail ---------- */
  function renderRoom() {
    var r = bySlug(ROOMS, qs("slug")) || ROOMS[0];
    document.documentElement.style.setProperty("--accent", r.color);
    document.title = r.name + "｜部屋別ガイド｜方位のいえ";
    var m = document.getElementById("app");
    m.innerHTML =
      '<div class="wrap"><nav class="crumb"><a href="index.html">ホーム</a><span>›</span>' +
        '<a href="index.html#rooms">部屋別ガイド</a><span>›</span>' + r.name + '</nav></div>' +
      '<div class="wrap art-hero"><div class="kicker"><span class="sw"></span>' +
        '<span class="eyebrow">Room guide — ' + r.en + '</span></div>' +
        '<h1>' + r.name + '<small>' + r.en + ' ／ ' + esc(r.subtitle) + '</small></h1>' +
        '<p class="summary">' + esc(r.summary) + '</p>' +
        '<dl class="facts">' +
          fact("基調カラー", r.baseColors, r.chips) +
          fact("高まる運気", r.fortune) +
          fact("相性のよい方位", r.goodDirs) +
        '</dl></div>' +
      '<div class="narrow"><article class="body">' +
        sec("01", "この部屋の役割", '<p class="lead">' + esc(r.role[0]) + '</p><p>' + esc(r.role[1]) + '</p>') +
        sec("02", "基調となる色", '<p>' + r.colorText + '</p>' + paletteHTML(r.palette)) +
        sec("03", "おすすめのアイテム", '<p>' + r.items + '</p>') +
        sec("04", "やること・避けること", doDont(r)) +
        '<section class="reveal">' + todayHTML(r.today) + '</section>' +
      '</article></div>' +
      related("ほかの部屋も見る", ROOMS, r.slug, "room");
    initReveal();
  }

  /* ---------- direction detail ---------- */
  function renderDirection() {
    var d = bySlug(DIRECTIONS, qs("slug")) || DIRECTIONS[0];
    document.documentElement.style.setProperty("--accent", d.color);
    document.title = d.kanji + "｜八方位ガイド｜方位のいえ";
    var m = document.getElementById("app");
    m.innerHTML =
      '<div class="wrap"><nav class="crumb"><a href="index.html">ホーム</a><span>›</span>' +
        '<a href="index.html#dirs">八方位</a><span>›</span>' + d.kanji + '</nav></div>' +
      '<div class="wrap art-hero"><div class="hero-split"><div>' +
        '<div class="kicker"><span class="sw"></span>' +
        '<span class="eyebrow">Direction — ' + d.en + '</span></div>' +
        '<h1>' + d.kanji + '<small>' + d.en + ' ／ ' + esc(d.element) + 'の気</small></h1>' +
        '<p class="summary">' + esc(d.summary) + '</p></div>' +
        '<canvas id="mini" width="400" height="400" role="img" aria-label="' + d.kanji + 'の方位を示した方位盤"></canvas>' +
      '</div>' +
        '<dl class="facts" style="--fcols:4">' +
          fact("ラッキーカラー", d.luckyColors) +
          fact("司る運気", d.fortune) +
          fact("五行", d.element + "（" + elementYomi(d.element) + "）") +
          fact("相性の部屋", d.rooms) +
        '</dl></div>' +
      '<div class="narrow"><article class="body">' +
        sec("01", "この方位が司るもの", '<p class="lead">' + esc(d.role[0]) + '</p><p>' + esc(d.role[1]) + '</p>') +
        sec("02", "ラッキーカラー", '<p>' + d.colorText + '</p>' + paletteHTML(d.palette)) +
        sec("03", "取り入れ方", '<p>' + esc(d.howto) + '</p>') +
        sec("04", "やること・避けること", doDont(d)) +
        '<section class="reveal">' + todayHTML(d.today) + '</section>' +
      '</article></div>' +
      '<div class="related"><div class="wrap"><h2>ほかの方位を見る</h2><div class="dir-nav">' +
        DIRECTIONS.map(function (x) {
          return '<a class="dn' + (x.slug === d.slug ? ' cur' : '') + '" href="direction.html?slug=' + x.slug + '">' +
            '<span class="dk"><span class="dd2" style="background:' + x.color + '"></span>' + x.kanji + '</span>' +
            '<small>' + esc(x.fortune) + '</small></a>';
        }).join("") +
      '</div></div></div>';

    var mini = document.getElementById("mini");
    if (mini) compass(mini, { current: d.kanji });
    initReveal();
  }

  function elementYomi(e) { return { "水": "すい", "木": "もく", "火": "か", "土": "ど", "金": "きん" }[e] || ""; }

  function fact(dt, dd, chips) {
    var c = chips ? '<div class="chips">' + chips.map(function (x) { return '<span class="chip" style="background:' + x + '"></span>'; }).join("") + '</div>' : '';
    return '<div class="fact"><dt>' + esc(dt) + '</dt><dd>' + esc(dd) + '</dd>' + c + '</div>';
  }
  function sec(idx, title, inner) {
    return '<section class="reveal"><h2><span class="idx">' + idx + '</span>' + esc(title) + '</h2>' + inner + '</section>';
  }
  function related(title, arr, curSlug, kind) {
    var others = arr.filter(function (x) { return x.slug !== curSlug; }).slice(0, 3);
    return '<div class="related"><div class="wrap"><h2>' + esc(title) + '</h2><div class="rel-grid">' +
      others.map(function (x) {
        var name = kind === "room" ? x.name : x.kanji;
        var desc = kind === "room" ? shortDesc(x) : x.fortune + "を司る方位。";
        return '<a class="rel" href="' + kind + '.html?slug=' + x.slug + '" style="--sw:' + x.color + '">' +
          '<span class="rn">' + name + '</span><p>' + esc(desc) + '</p></a>';
      }).join("") +
    '</div></div></div>';
  }

  /* ---------- boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    var page = document.body.getAttribute("data-page");
    if (page === "room") renderRoom();
    else if (page === "direction") renderDirection();
    else initHome();
    initReveal();
  });
})();
