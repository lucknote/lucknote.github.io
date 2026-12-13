/* 부자 DNA 연구소 — 공유 진입 CTA · 결과 이미지 카드 저장 · 내비 스크롤 */
(function () {
  "use strict";

  var CARD_W = 1080;
  var CARD_H = 1350;
  var FONT = '"Apple SD Gothic Neo","Pretendard","Malgun Gothic","Noto Sans KR",-apple-system,BlinkMacSystemFont,sans-serif';
  var SITE_URL = "lucknote.github.io";

  function $(id) { return document.getElementById(id); }

  function txt(id) {
    var el = $(id);
    if (!el) { return ""; }
    return String(el.textContent || "").replace(/\s+/g, " ").trim();
  }

  function firstItem(id) {
    var box = $(id);
    if (!box) { return ""; }
    if (box.querySelector) {
      var li = box.querySelector("li");
      if (li) { return String(li.textContent || "").replace(/\s+/g, " ").trim(); }
    }
    return txt(id);
  }

  /* ---------------------------------------------------------------- 토스트 */
  var toastTimer = null;
  function toast(message) {
    var el = $("toast");
    if (!el) { return; }
    el.textContent = message;
    el.classList.add("show");
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2800);
  }

  /* ---------------------------------------------------------------- 문장 다듬기 */
  function clip(text, max) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    if (s.length <= max) { return s; }
    var cut = s.slice(0, max);
    var marks = [". ", "다. ", "요. ", "죠. ", ", "];
    var at = -1;
    for (var i = 0; i < marks.length; i++) {
      var idx = cut.lastIndexOf(marks[i]);
      if (idx > at) { at = idx; }
    }
    if (at > max * 0.45) { return cut.slice(0, at + 1).trim(); }
    return cut.replace(/\s+\S*$/, "") + "…";
  }

  /* ---------------------------------------------------------------- 페이지별 카드 내용 */
  function pageLayout() {
    if ($("pair-name")) {
      return {
        label: "2027 띠별 궁합",
        emoji: "💞",
        title: txt("pair-name"),
        sub: txt("rel-badge"),
        badge: "2027 호흡 점수 " + (txt("score-num") || "0") + "%",
        lines: [txt("element-text"), txt("money-text"), txt("work-text")]
      };
    }
    if ($("hex-name")) {
      return {
        label: "2027 토정비결",
        emoji: "📜",
        title: txt("hex-name"),
        sub: txt("hex-no"),
        badge: "2027 정미년 · 64괘",
        lines: [txt("gist-text"), txt("money-text"), txt("advice-text")]
      };
    }
    if ($("draw-name")) {
      return {
        label: "오늘의 금전운 타로",
        emoji: "🃏",
        title: txt("draw-name"),
        sub: txt("draw-label"),
        badge: (txt("score-stars") || "★★★★★") + " 금전 지수",
        lines: [txt("advice-text"), txt("avoid-text"), txt("position-text")]
      };
    }
    if ($("res-name")) {
      return {
        label: "2027 띠별 신년운세",
        emoji: $("res-emoji") ? String($("res-emoji").textContent || "🔮").trim() : "🔮",
        title: txt("res-name"),
        sub: txt("rel-pill"),
        badge: "2027 종합 운세 " + (txt("total-num") || "0") + "점",
        lines: [txt("summary"), txt("money-text"), txt("tip-text")]
      };
    }
    if ($("result-name")) {
      if ($("luck-score")) {
        return {
          label: "2027 재물운 테스트",
          emoji: $("result-emoji") ? String($("result-emoji").textContent || "🍀").trim() : "🍀",
          title: txt("result-name"),
          sub: txt("result-en"),
          badge: txt("luck-score"),
          lines: [txt("result-tagline"), firstItem("list-caution"), firstItem("list-action")]
        };
      }
      return {
        label: "내 안의 부자 DNA",
        emoji: $("result-emoji") ? String($("result-emoji").textContent || "🧬").trim() : "🧬",
        title: txt("result-name"),
        sub: txt("result-en"),
        badge: txt("match-pill"),
        lines: [txt("result-tagline"), firstItem("list-strength"), firstItem("list-tip")]
      };
    }
    return null;
  }

  /* ---------------------------------------------------------------- 캔버스 그리기 */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var words = String(text || "").split(/\s+/);
    var lines = [];
    var current = "";
    for (var i = 0; i < words.length; i++) {
      var next = current ? current + " " + words[i] : words[i];
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = words[i];
      } else {
        current = next;
      }
    }
    if (current) { lines.push(current); }
    return lines;
  }

  function fitSize(ctx, text, maxWidth, start, min, weight) {
    var size = start;
    while (size > min) {
      ctx.font = weight + " " + size + "px " + FONT;
      if (ctx.measureText(text).width <= maxWidth) { break; }
      size -= 4;
    }
    ctx.font = weight + " " + size + "px " + FONT;
    return size;
  }

  function drawCard(data) {
    var canvas = document.createElement("canvas");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    var ctx = canvas.getContext("2d");

    /* 배경 */
    var bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
    bg.addColorStop(0, "#12121c");
    bg.addColorStop(0.48, "#0b0b12");
    bg.addColorStop(1, "#08080e");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    var glow = ctx.createRadialGradient(CARD_W / 2, -120, 40, CARD_W / 2, -120, 760);
    glow.addColorStop(0, "rgba(247,201,72,0.42)");
    glow.addColorStop(1, "rgba(247,201,72,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CARD_W, 900);

    var glow2 = ctx.createRadialGradient(CARD_W + 60, CARD_H - 40, 30, CARD_W + 60, CARD_H - 40, 520);
    glow2.addColorStop(0, "rgba(120,90,255,0.28)");
    glow2.addColorStop(1, "rgba(120,90,255,0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, CARD_H - 700, CARD_W, 700);

    /* 테두리 */
    ctx.strokeStyle = "rgba(247,201,72,0.32)";
    ctx.lineWidth = 3;
    roundRect(ctx, 36, 36, CARD_W - 72, CARD_H - 72, 44);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /* 브랜드 */
    ctx.fillStyle = "#f7c948";
    ctx.font = "800 27px " + FONT;
    ctx.fillText("부자 DNA 연구소", CARD_W / 2, 128);

    ctx.strokeStyle = "rgba(247,201,72,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CARD_W / 2 - 110, 162);
    ctx.lineTo(CARD_W / 2 + 110, 162);
    ctx.stroke();

    /* 라벨 */
    ctx.fillStyle = "#a8a4b6";
    ctx.font = "700 26px " + FONT;
    ctx.fillText(data.label || "", CARD_W / 2, 210);

    /* 이모지 */
    ctx.font = "86px " + FONT;
    ctx.fillText(data.emoji || "✨", CARD_W / 2, 300);

    /* 제목 */
    var titleSize = fitSize(ctx, data.title || "", 860, 68, 40, "900");
    var titleLines = wrapLines(ctx, data.title || "", 880);
    if (titleLines.length > 2) {
      titleLines = titleLines.slice(0, 2);
      titleLines[1] = titleLines[1].replace(/\s*\S*$/, "") + "…";
    }
    var goldGrad = ctx.createLinearGradient(160, 0, CARD_W - 160, 0);
    goldGrad.addColorStop(0, "#ffe9a8");
    goldGrad.addColorStop(0.5, "#f7c948");
    goldGrad.addColorStop(1, "#e0a53a");
    ctx.fillStyle = goldGrad;
    ctx.font = "900 " + titleSize + "px " + FONT;
    var titleY = 420;
    for (var t = 0; t < titleLines.length; t++) {
      ctx.fillText(titleLines[t], CARD_W / 2, titleY + t * (titleSize + 12));
    }
    var afterTitle = titleY + (titleLines.length - 1) * (titleSize + 12) + titleSize * 0.9;

    /* 부제 */
    if (data.sub) {
      ctx.fillStyle = "#c9c5d6";
      ctx.font = "700 30px " + FONT;
      var subs = wrapLines(ctx, clip(data.sub, 90), 840);
      for (var s = 0; s < Math.min(subs.length, 2); s++) {
        ctx.fillText(subs[s], CARD_W / 2, afterTitle + 18 + s * 42);
      }
      afterTitle += 18 + (Math.min(subs.length, 2) - 1) * 42;
    }

    /* 배지 */
    if (data.badge) {
      var badgeText = clip(data.badge, 40);
      var badgeSize = 30;
      ctx.font = "800 " + badgeSize + "px " + FONT;
      var bw = ctx.measureText(badgeText).width + 64;
      if (bw > 880) {
        badgeSize = 24;
        ctx.font = "800 " + badgeSize + "px " + FONT;
        bw = ctx.measureText(badgeText).width + 56;
      }
      var by = afterTitle + 66;
      var badgeGrad = ctx.createLinearGradient(CARD_W / 2 - bw / 2, 0, CARD_W / 2 + bw / 2, 0);
      badgeGrad.addColorStop(0, "#ffe9a8");
      badgeGrad.addColorStop(1, "#f7c948");
      ctx.fillStyle = badgeGrad;
      roundRect(ctx, CARD_W / 2 - bw / 2, by - 30, bw, 60, 30);
      ctx.fill();
      ctx.fillStyle = "#241a02";
      ctx.fillText(badgeText, CARD_W / 2, by + 2);
      afterTitle = by + 30;
    }

    /* 핵심 요약 3줄 */
    var items = [];
    for (var i = 0; i < (data.lines || []).length; i++) {
      var value = clip(data.lines[i], 62);
      if (value) { items.push(value); }
    }
    if (!items.length) { items.push("오늘도 나만의 속도로, 한 걸음."); }

    ctx.font = "700 30px " + FONT;
    var wrappedItems = [];
    var textH = 0;
    for (var w0 = 0; w0 < items.length; w0++) {
      var wl = wrapLines(ctx, items[w0], 790);
      if (wl.length > 2) {
        wl = wl.slice(0, 2);
        wl[1] = wl[1].replace(/\s*\S*$/, "") + "…";
      }
      wrappedItems.push(wl);
      textH += wl.length * 42;
    }
    textH += (wrappedItems.length - 1) * 30;

    var boxBottom = 1120;
    var boxTop = Math.max(afterTitle + 52, 660);
    if (boxBottom - boxTop < textH + 100) { boxTop = Math.max(afterTitle + 40, 620); }
    var boxH = boxBottom - boxTop;

    ctx.fillStyle = "rgba(255,255,255,0.055)";
    roundRect(ctx, 86, boxTop, CARD_W - 172, boxH, 34);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "left";
    var lineY = boxTop + (boxH - textH) / 2 + 21;
    for (var l = 0; l < wrappedItems.length; l++) {
      ctx.fillStyle = "#f7c948";
      ctx.beginPath();
      ctx.arc(136, lineY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0eef6";
      ctx.font = "700 30px " + FONT;
      for (var w = 0; w < wrappedItems[l].length; w++) {
        ctx.fillText(wrappedItems[l][w], 168, lineY + w * 42);
      }
      lineY += wrappedItems[l].length * 42 + 30;
    }
    ctx.textAlign = "center";

    /* 푸터 */
    ctx.fillStyle = "#f7c948";
    ctx.font = "800 30px " + FONT;
    ctx.fillText("부자 DNA 연구소", CARD_W / 2, 1176);
    ctx.fillStyle = "#b8b4c6";
    ctx.font = "600 26px " + FONT;
    ctx.fillText(SITE_URL, CARD_W / 2, 1222);
    ctx.fillStyle = "#8f8b9e";
    ctx.font = "500 21px " + FONT;
    ctx.fillText("재미로 보는 콘텐츠 · 투자 권유나 재무 자문이 아닙니다", CARD_W / 2, 1276);

    return canvas;
  }

  /* ---------------------------------------------------------------- 저장 / 공유 */
  function download(blob, filename) {
    if (!window.URL || !window.URL.createObjectURL) {
      toast("이 브라우저에서는 저장이 지원되지 않아요");
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) { /* 무시 */ }
    }, 4000);
  }

  function deliver(canvas, data) {
    var filename = "money-dna-" + Date.now() + ".png";
    var shareText = (data.title || "내 결과") + " · 부자 DNA 연구소";

    function fallback(blob) {
      download(blob, filename);
      toast("결과 이미지를 저장했어요 📸");
    }

    if (!canvas.toBlob) {
      toast("이 브라우저에서는 이미지 저장이 어려워요");
      return;
    }
    canvas.toBlob(function (blob) {
      if (!blob) {
        toast("이미지를 만들지 못했어요");
        return;
      }
      var file = null;
      try {
        file = new File([blob], filename, { type: "image/png" });
      } catch (err) {
        file = null;
      }
      var nav = navigator || {};
      if (file && nav.share && nav.canShare && nav.canShare({ files: [file] })) {
        nav.share({ files: [file], title: "내 결과 이미지", text: shareText })
          .catch(function () { fallback(blob); });
        return;
      }
      fallback(blob);
    }, "image/png");
  }

  /* ---------------------------------------------------------------- 초기화 */
  function initSaveCard() {
    var btn = $("save-card-btn");
    if (!btn) { return; }
    btn.addEventListener("click", function () {
      var data = pageLayout();
      if (!data || !data.title) {
        toast("결과를 먼저 확인해 주세요");
        return;
      }
      btn.disabled = true;
      try {
        deliver(drawCard(data), data);
      } catch (err) {
        toast("이미지를 만들지 못했어요");
      }
      setTimeout(function () { btn.disabled = false; }, 900);
    });
  }

  function initShareCta() {
    var box = $("share-cta");
    if (!box) { return; }
    var ok = /[?&](r|z|b|a|d|p)=/.test(location.search || "");
    if (!ok) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var btn = $("share-cta-btn");
    if (!btn) { return; }
    btn.addEventListener("click", function () {
      var target = $("restart-btn") || $("again-btn");
      if (target) { target.click(); }
      try {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        window.scrollTo(0, 0);
      }
    });
  }

  function alignNav() {
    var nav = document.querySelector ? document.querySelector(".site-nav") : null;
    if (!nav) { return; }
    var active = nav.querySelector('a[aria-current="page"]');
    if (!active || !nav.getBoundingClientRect) { return; }
    try {
      var first = nav.querySelector("a");
      if (active === first) {
        nav.scrollLeft = 0;
        return;
      }
      if (nav.scrollWidth <= nav.clientWidth) { return; }
      var navRect = nav.getBoundingClientRect();
      var aRect = active.getBoundingClientRect();
      var viewLeft = aRect.left - navRect.left;
      if (viewLeft < 0 || viewLeft + aRect.width > nav.clientWidth) {
        nav.scrollLeft = Math.max(0, nav.scrollLeft + viewLeft - 12);
      }
    } catch (err) { /* 무시 */ }
  }

  /* ================================================================ PWA
   * 서비스워커 등록 · 설치 배너 · 하단 앱 탭바
   * ================================================================ */
  var TAB_ITEMS = [
    { key: "home", href: "/index.html", ico: "🏠", label: "홈", match: ["/", "/index.html"] },
    { key: "luck", href: "/zodiac-2027.html", ico: "🔮", label: "운세",
      match: ["/zodiac-2027.html", "/tojeong-2027.html", "/tarot-today.html", "/synergy-2027.html", "/luck-2026.html", "/types.html"] },
    { key: "cal", href: "/calendar-2027.html", ico: "📅", label: "캘린더", match: ["/calendar-2027.html"] },
    { key: "g2048", href: "/game-2048.html", ico: "🧩", label: "2048", match: ["/game-2048.html"] },
    { key: "defense", href: "/game-defense.html", ico: "🏰", label: "디펜스", match: ["/game-defense.html"] },
    { key: "block", href: "/game-block.html", ico: "🧱", label: "블록", match: ["/game-block.html"] }
  ];
  var GAME_PATHS = ["/game-2048.html", "/game-defense.html", "/game-block.html"];
  var INSTALL_KEY = "ln-install-dismissed";

  var pwa = { deferredPrompt: null, bar: null, banner: null, modal: null };

  function currentPath() {
    var p = location.pathname || "/";
    if (p.length > 1) { p = p.replace(/\/$/, ""); }
    return p === "" ? "/" : p;
  }

  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) { return true; }
      if (window.matchMedia && window.matchMedia("(display-mode: fullscreen)").matches) { return true; }
    } catch (err) { /* 무시 */ }
    return !!window.navigator.standalone;
  }

  function isGamePage() {
    var p = currentPath();
    for (var i = 0; i < GAME_PATHS.length; i++) {
      if (p === GAME_PATHS[i]) { return true; }
    }
    return false;
  }

  function injectStyles() {
    if (document.getElementById("ln-pwa-style")) { return; }
    var css = [
      ".ln-tabbar{position:fixed;left:0;right:0;bottom:0;z-index:66;display:none;align-items:stretch;",
      "height:calc(58px + env(safe-area-inset-bottom,0px));padding-bottom:env(safe-area-inset-bottom,0px);",
      "background:rgba(10,10,16,.93);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);",
      "border-top:1px solid rgba(247,201,72,.16);box-shadow:0 -12px 30px rgba(0,0,0,.5);}",
      ".ln-tabbar a{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;",
      "justify-content:center;gap:3px;text-decoration:none;color:#8b8798;",
      "font-size:11px;font-weight:800;letter-spacing:-.02em;line-height:1;padding:6px 2px;",
      "-webkit-tap-highlight-color:transparent;transition:color .15s ease;}",
      ".ln-tabbar a .ln-ico{font-size:19px;line-height:1;filter:grayscale(.6) opacity(.8);transition:filter .15s ease,transform .15s ease;}",
      ".ln-tabbar a[aria-current=\"page\"]{color:#f7c948;}",
      ".ln-tabbar a[aria-current=\"page\"] .ln-ico{filter:none;transform:translateY(-1px) scale(1.08);}",
      ".ln-tabbar a:active .ln-ico{transform:scale(.94);}",
      "@media (max-width:860px){",
      ".ln-tabbar{display:flex;}",
      "body.ln-has-tabbar{padding-bottom:calc(58px + env(safe-area-inset-bottom,0px));}",
      "body.ln-has-tabbar #toast,body.ln-has-tabbar .toast{bottom:calc(72px + env(safe-area-inset-bottom,0px)) !important;}",
      "}",
      "body.ln-game-tabbar .ln-tabbar{height:calc(46px + env(safe-area-inset-bottom,0px));}",
      "body.ln-game-tabbar .ln-tabbar a{font-size:9.5px;gap:1px;padding:3px 2px;}",
      "body.ln-game-tabbar .ln-tabbar a .ln-ico{font-size:15px;}",
      "@media (max-width:860px){body.ln-game-tabbar{padding-bottom:calc(46px + env(safe-area-inset-bottom,0px));}}",
      ".ln-install{position:fixed;left:50%;bottom:calc(74px + env(safe-area-inset-bottom,0px));",
      "transform:translate(-50%,14px);z-index:67;display:none;align-items:center;gap:10px;",
      "width:min(94vw,420px);padding:10px 12px 10px 14px;border-radius:16px;",
      "background:rgba(18,19,30,.96);border:1px solid rgba(247,201,72,.34);",
      "box-shadow:0 14px 38px rgba(0,0,0,.6);opacity:0;transition:opacity .28s ease,transform .34s cubic-bezier(.22,.9,.28,1);}",
      ".ln-install.show{display:flex;opacity:1;transform:translate(-50%,0);}",
      ".ln-install .ic{font-size:20px;line-height:1;}",
      ".ln-install .tx{flex:1 1 auto;min-width:0;text-align:left;}",
      ".ln-install .tx b{display:block;font-size:13.5px;font-weight:900;color:#f6f5f2;letter-spacing:-.02em;}",
      ".ln-install .tx span{display:block;margin-top:2px;font-size:11.5px;font-weight:700;color:#b9b6c2;}",
      ".ln-install button{flex:0 0 auto;border:0;border-radius:11px;font-family:inherit;",
      "font-size:12.5px;font-weight:900;padding:9px 13px;cursor:pointer;}",
      ".ln-install .go{background:linear-gradient(135deg,#ffe9a8,#f7c948);color:#241a02;}",
      ".ln-install .no{background:transparent;color:#8b8798;padding:9px 6px;font-weight:800;}",
      "body.no-tabbar .ln-install{bottom:calc(18px + env(safe-area-inset-bottom,0px));}",
      "@media (max-width:860px){body.ln-has-tabbar .ln-install{bottom:calc(70px + env(safe-area-inset-bottom,0px));}}",
      ".ln-modal{position:fixed;inset:0;z-index:95;display:none;align-items:center;justify-content:center;",
      "padding:22px;background:rgba(4,4,8,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}",
      ".ln-modal.show{display:flex;}",
      ".ln-modal .box{width:min(94vw,380px);border-radius:20px;padding:22px 20px 18px;",
      "background:linear-gradient(180deg,#15161f,#0c0d14);border:1px solid rgba(247,201,72,.3);",
      "box-shadow:0 24px 60px rgba(0,0,0,.7);text-align:center;}",
      ".ln-modal h3{margin:0 0 6px;font-size:17px;font-weight:900;color:#f6f5f2;letter-spacing:-.02em;}",
      ".ln-modal .sub{margin:0 0 14px;font-size:12.5px;font-weight:700;color:#b9b6c2;line-height:1.5;}",
      ".ln-modal ol{margin:0 0 16px;padding:0 0 0 2px;list-style:none;text-align:left;}",
      ".ln-modal li{position:relative;padding:9px 0 9px 34px;font-size:13.5px;font-weight:700;",
      "color:#e9e7f0;line-height:1.45;border-bottom:1px solid rgba(255,255,255,.07);}",
      ".ln-modal li:last-child{border-bottom:0;}",
      ".ln-modal li .n{position:absolute;left:0;top:9px;width:22px;height:22px;border-radius:50%;",
      "display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:900;",
      "background:linear-gradient(135deg,#ffe9a8,#f7c948);color:#241a02;}",
      ".ln-modal .close{display:block;width:100%;border:0;border-radius:12px;padding:12px;",
      "background:rgba(255,255,255,.07);color:#f6f5f2;font-family:inherit;font-size:14px;font-weight:900;cursor:pointer;}",
      ".ln-modal .close:hover{background:rgba(247,201,72,.16);}"
    ].join("");
    var st = document.createElement("style");
    st.id = "ln-pwa-style";
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  function buildTabBar() {
    if (document.querySelector && document.querySelector(".ln-tabbar")) { return document.querySelector(".ln-tabbar"); }
    var bar = document.createElement("nav");
    bar.className = "ln-tabbar";
    bar.setAttribute("aria-label", "앱 하단 메뉴");
    var here = currentPath();
    for (var i = 0; i < TAB_ITEMS.length; i++) {
      var it = TAB_ITEMS[i];
      var a = document.createElement("a");
      a.href = it.href;
      var active = false;
      for (var m = 0; m < it.match.length; m++) {
        if (here === it.match[m]) { active = true; }
      }
      if (active) { a.setAttribute("aria-current", "page"); }
      var ico = document.createElement("span");
      ico.className = "ln-ico";
      ico.textContent = it.ico;
      ico.setAttribute("aria-hidden", "true");
      var lb = document.createElement("span");
      lb.className = "ln-lbl";
      lb.textContent = it.label;
      a.appendChild(ico);
      a.appendChild(lb);
      bar.appendChild(a);
    }
    document.body.appendChild(bar);
    document.body.classList.add("ln-has-tabbar");
    if (isGamePage()) { document.body.classList.add("ln-game-tabbar"); }
    return bar;
  }

  function guideSteps() {
    var ua = navigator.userAgent || "";
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (ua.indexOf("Macintosh") > -1 && "ontouchend" in window);
    var isSamsung = /SamsungBrowser/i.test(ua);
    var isFirefox = /Firefox|FxiOS/i.test(ua);
    if (isIOS) {
      return {
        title: "아이폰 · 아이패드에 설치하기",
        sub: "Safari(사파리)에서 열었다면 아래 순서대로 홈 화면에 추가할 수 있어요.",
        steps: ["하단 가운데 <b>공유</b> 버튼(□↑)을 눌러요", "목록을 내려 <b>‘홈 화면에 추가’</b>를 선택해요", "오른쪽 위 <b>‘추가’</b>를 누르면 끝!"]
      };
    }
    if (isSamsung) {
      return {
        title: "삼성 인터넷에 설치하기",
        sub: "삼성 인터넷은 아래 메뉴에서 홈 화면에 추가할 수 있어요.",
        steps: ["오른쪽 아래 <b>≡ 메뉴</b>를 눌러요", "<b>‘홈 화면에 추가’</b>를 선택해요", "<b>‘추가’</b>를 누르면 럭노트 앱이 생겨요"]
      };
    }
    if (isFirefox) {
      return {
        title: "파이어폭스에 설치하기",
        sub: "파이어폭스는 브라우저 메뉴에서 추가할 수 있어요.",
        steps: ["오른쪽 위 <b>⋮ 메뉴</b>를 눌러요", "<b>‘홈 화면에 추가’</b> 또는 <b>‘앱 설치’</b>를 선택해요", "<b>‘추가’</b>를 누르면 끝!"]
      };
    }
    return {
      title: "럭노트 앱으로 설치하기",
      sub: "브라우저 메뉴에서 홈 화면에 추가하면 앱처럼 전체화면으로 열려요.",
      steps: ["주소창 오른쪽 <b>⋮ 메뉴</b>를 눌러요", "<b>‘앱 설치’</b> 또는 <b>‘홈 화면에 추가’</b>를 선택해요", "<b>‘설치’</b>를 누르면 끝!"]
    };
  }

  function showGuide() {
    var steps = guideSteps();
    if (!pwa.modal) {
      var modal = document.createElement("div");
      modal.className = "ln-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.innerHTML = '<div class="box"><h3></h3><p class="sub"></p><ol></ol>' +
        '<button class="close" type="button">확인했어요</button></div>';
      modal.addEventListener("click", function (e) {
        if (e.target === modal || (e.target.className || "").indexOf("close") > -1) {
          modal.classList.remove("show");
        }
      });
      document.body.appendChild(modal);
      pwa.modal = modal;
    }
    var md = pwa.modal;
    md.querySelector("h3").textContent = steps.title;
    md.querySelector(".sub").textContent = steps.sub;
    var ol = md.querySelector("ol");
    ol.innerHTML = "";
    for (var i = 0; i < steps.steps.length; i++) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="n">' + (i + 1) + "</span>" + steps.steps[i];
      ol.appendChild(li);
    }
    md.classList.add("show");
  }

  function dismissInstall() {
    try { localStorage.setItem(INSTALL_KEY, "1"); } catch (err) { /* 무시 */ }
    if (pwa.banner) { pwa.banner.classList.remove("show"); }
  }

  function showBanner() {
    if (!pwa.banner || isStandalone()) { return; }
    try { if (localStorage.getItem(INSTALL_KEY) === "1") { return; } } catch (err) { /* 무시 */ }
    pwa.banner.classList.add("show");
  }

  function buildBanner() {
    var el = document.createElement("div");
    el.className = "ln-install";
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", "럭노트 앱 설치 안내");
    el.innerHTML = '<span class="ic" aria-hidden="true">🍀</span>' +
      '<div class="tx"><b>럭노트를 앱처럼 설치</b><span>홈 화면에 두고 전체화면으로 열어요</span></div>' +
      '<button class="go" type="button">설치</button>' +
      '<button class="no" type="button" aria-label="설치 안내 닫기">✕</button>';
    el.querySelector(".go").addEventListener("click", function () {
      if (pwa.deferredPrompt) {
        var promptEvent = pwa.deferredPrompt;
        pwa.deferredPrompt = null;
        try { promptEvent.prompt(); } catch (err) { /* 무시 */ }
        promptEvent.userChoice.then(function (choice) {
          if (choice && choice.outcome === "accepted") {
            if (pwa.banner) { pwa.banner.classList.remove("show"); }
          } else {
            dismissInstall();
          }
        }).catch(function () { dismissInstall(); });
        return;
      }
      showGuide();
    });
    el.querySelector(".no").addEventListener("click", dismissInstall);
    document.body.appendChild(el);
    pwa.banner = el;
  }

  function scheduleBanner(delay) {
    if (pwa.bannerScheduled) { return; }
    pwa.bannerScheduled = true;
    if (isGamePage()) {
      // 게임 화면은 가리지 않는다: 조작 없이 한참 머무른 경우에만, 늦게 한 번 띄운다.
      var interacted = false;
      var mark = function () { interacted = true; };
      document.addEventListener("pointerdown", mark, true);
      document.addEventListener("keydown", mark, true);
      document.addEventListener("touchstart", mark, true);
      setTimeout(function () { if (!interacted) { showBanner(); } }, 14000);
      return;
    }
    setTimeout(showBanner, delay || 4200);
  }

  function initPwa() {
    if (!document.body) { return; }
    injectStyles();
    if (!isStandalone()) {
      buildTabBar();
    } else {
      document.body.classList.add("no-tabbar");
    }
    buildBanner();

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      pwa.deferredPrompt = e;
      scheduleBanner(1200);
    });
    window.addEventListener("appinstalled", function () {
      pwa.deferredPrompt = null;
      if (pwa.banner) { pwa.banner.classList.remove("show"); }
      try { localStorage.setItem(INSTALL_KEY, "1"); } catch (err) { /* 무시 */ }
      toast("럭노트 앱을 설치했어요 🍀");
    });

    // beforeinstallprompt가 없는 환경(Safari·삼성인터넷 등)도 잠시 뒤 안내 배너를 조용히 띄운다.
    scheduleBanner(4200);

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () { /* 조용히 무시 */ });
      });
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (pwa.reloaded) { return; }
        pwa.reloaded = true;
      });
    }
  }

  function boot() {
    alignNav();
    initShareCta();
    initSaveCard();
    initPwa();
    if (window.addEventListener) {
      window.addEventListener("load", alignNav);
    }
    var delays = [120, 300, 600, 1000, 1600, 2400];
    for (var i = 0; i < delays.length; i++) { setTimeout(alignNav, delays[i]); }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* 테스트용 노출 */
  window.SiteV2 = {
    drawCard: drawCard, pageLayout: pageLayout, clip: clip, toast: toast, deliver: deliver,
    pwa: pwa, isStandalone: isStandalone, showGuide: showGuide, isGamePage: isGamePage
  };
})();
