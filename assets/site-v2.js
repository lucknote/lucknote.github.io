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

  function boot() {
    alignNav();
    initShareCta();
    initSaveCard();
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
  window.SiteV2 = { drawCard: drawCard, pageLayout: pageLayout, clip: clip, toast: toast, deliver: deliver };
})();
