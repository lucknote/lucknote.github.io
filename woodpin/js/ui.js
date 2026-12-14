/* WoodPin — screens, canvas renderer, input. */
(function () {
  'use strict';

  var Board = window.WoodPinBoard;
  var I18N = window.WoodPinI18N;
  var T = I18N.t;
  var LEVELS = window.WOODPIN_LEVELS;

  /* ------------------------------------------------------------------ util */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* --------------------------------------------------------------- storage */
  var KEY = 'woodpin.v1';
  var DEF = {
    lang: 'ko', sound: false, vibe: true, coins: 0, unlocked: 1,
    stars: {}, skin: 'oak', skins: ['oak'], daily: { date: '', done: false, streak: 0 }
  };
  var S = load();

  function load() {
    var base = JSON.parse(JSON.stringify(DEF));
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        for (var k in o) if (o.hasOwnProperty(k)) base[k] = o[k];
        if (!base.daily) base.daily = { date: '', done: false, streak: 0 };
        if (!base.stars) base.stars = {};
      }
    } catch (e) {}
    return base;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }

  /* ----------------------------------------------------------------- audio */
  var actx = null;
  function audio() {
    if (!actx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      actx = new C();
    }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  // ultra-minimal single-tone wood tap — only when the player turns sound on
  function blip(freq, dur, gain) {
    if (!S.sound) return;
    var ac = audio();
    if (!ac) return;
    var t0 = ac.currentTime;
    var o = ac.createOscillator();
    var g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 0.82, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function buzz(ms) {
    if (!S.vibe) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ----------------------------------------------------------------- skins */
  var SKINS = [
    { id: 'oak', name: { ko: '원목 공방', en: 'Oak Workshop' }, price: 0,
      bg: ['#FBF2DF', '#E9D4AE'], wall: '#C9A275', panel: '#6B4426', panelHi: '#B98A5C', rail: '#7A5233',
      accent: '#C98A3C', sw: 'linear-gradient(145deg,#D9A868,#A9703A)' },
    { id: 'walnut', name: { ko: '월넛 작업대', en: 'Walnut Bench' }, price: 150,
      bg: ['#F2E5CF', '#DCC49E'], wall: '#B98F63', panel: '#6E452A', panelHi: '#8A5A36', rail: '#4F3018',
      accent: '#B57A34', sw: 'linear-gradient(145deg,#9A6A44,#5B3720)' },
    { id: 'cherry', name: { ko: '벚꽃 공방', en: 'Cherry Blossom' }, price: 300,
      bg: ['#FFF1EF', '#F2D3CF'], wall: '#D3A79E', panel: '#A9635A', panelHi: '#C4837A', rail: '#7E4A44',
      accent: '#D2787A', sw: 'linear-gradient(145deg,#E5A79E,#B4685F)' },
    { id: 'night', name: { ko: '밤의 공방', en: 'Night Workshop' }, price: 600,
      bg: ['#33303B', '#191721'], wall: '#4A4148', panel: '#4A3A34', panelHi: '#5E4A40', rail: '#2A201C',
      accent: '#E0B25A', sw: 'linear-gradient(145deg,#5A4A46,#231C22)', dark: true }
  ];
  function skin() {
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === S.skin) return SKINS[i];
    return SKINS[0];
  }

  /* -------------------------------------------------------------- textures */
  var TONE = ['#D9B074', '#8C5E3A', '#B87458', '#E8D2A6', '#CBAF7E'];
  var TONE_DARK = ['#8E6A38', '#4E301E', '#7A4130', '#B39C6C', '#9B8350'];
  var texCache = {};

  function woodTexture(base, seed) {
    var S = 512;
    var c = document.createElement('canvas');
    c.width = c.height = S;
    var x = c.getContext('2d');
    var rnd = mulberry(seed);
    x.fillStyle = base;
    x.fillRect(0, 0, S, S);
    var D = 'rgba(62,33,10,', L = 'rgba(255,238,200,';

    // latewood bands — broad, soft, wavy
    for (var b = 0; b < 11; b++) {
      var yb = rnd() * S, hb = 5 + rnd() * 30, ph = rnd() * 10, amp = 2 + rnd() * 5;
      x.beginPath();
      for (var px = 0; px <= S; px += 6) {
        var py = yb + Math.sin(px / 72 + ph) * amp + Math.sin(px / 21 + ph * 2) * 1.1;
        if (px === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      for (var px2 = S; px2 >= 0; px2 -= 6) {
        var py2 = yb + hb + Math.sin(px2 / 72 + ph) * amp + Math.sin(px2 / 21 + ph * 2) * 1.1;
        x.lineTo(px2, py2);
      }
      x.closePath();
      x.fillStyle = D + (0.035 + rnd() * 0.075).toFixed(3) + ')';
      x.fill();
    }

    // fine grain
    for (var i = 0; i < 105; i++) {
      var y = rnd() * S, amp2 = 0.5 + rnd() * 2.6, ph2 = rnd() * 14;
      var a = 0.05 + rnd() * 0.15;
      x.strokeStyle = (rnd() < 0.72 ? D : L) + a.toFixed(3) + ')';
      x.lineWidth = 0.9 + rnd() * 3.2;
      x.beginPath();
      for (var q = 0; q <= S; q += 5) {
        var qy = y + Math.sin(q / 58 + ph2) * amp2 + Math.sin(q / 16 + ph2 * 1.7) * 0.8;
        if (q === 0) x.moveTo(q, qy); else x.lineTo(q, qy);
      }
      x.stroke();
    }

    // cathedral arches
    var arcs = 1 + Math.floor(rnd() * 2);
    for (var k = 0; k < arcs; k++) {
      var cx = rnd() * S, cy = rnd() * S;
      for (var rr = 5; rr < 78; rr += 5) {
        x.beginPath();
        x.ellipse(cx, cy, rr * 2.1, rr * 0.5, (rnd() - 0.5) * 0.1, 0, Math.PI * 2);
        x.strokeStyle = D + (0.10 - rr * 0.0009).toFixed(3) + ')';
        x.lineWidth = 1 + rnd();
        x.stroke();
      }
    }

    // knots
    var knots = rnd() < 0.75 ? 1 : 0;
    for (var n = 0; n < knots; n++) {
      var kx = rnd() * S, ky = rnd() * S, kr = 5 + rnd() * 10;
      for (var ring = 0; ring < 7; ring++) {
        x.beginPath();
        x.ellipse(kx, ky, kr + ring * 3.2, (kr + ring * 3.2) * 0.55, 0.2, 0, Math.PI * 2);
        x.strokeStyle = D + (0.16 - ring * 0.018).toFixed(3) + ')';
        x.lineWidth = 1.2;
        x.stroke();
      }
      x.beginPath();
      x.ellipse(kx, ky, kr * 0.45, kr * 0.26, 0.2, 0, Math.PI * 2);
      x.fillStyle = D + '0.4)';
      x.fill();
    }

    // speckle
    for (var m = 0; m < 2200; m++) {
      x.fillStyle = rnd() < 0.5 ? 'rgba(60,32,10,.13)' : 'rgba(255,240,206,.11)';
      x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 1.5, 1);
    }

    // surface sheen
    var lg = x.createLinearGradient(0, 0, 0, S);
    lg.addColorStop(0, 'rgba(255,242,214,.18)');
    lg.addColorStop(0.3, 'rgba(255,242,214,0)');
    lg.addColorStop(0.8, 'rgba(48,24,6,0)');
    lg.addColorStop(1, 'rgba(48,24,6,.14)');
    x.fillStyle = lg;
    x.fillRect(0, 0, S, S);
    return c;
  }

  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function tex(tone) {
    if (!texCache[tone]) texCache[tone] = woodTexture(TONE[tone], 1000 + tone * 77);
    return texCache[tone];
  }

  /* ------------------------------------------------------------ main state */
  var canvas = $('#board');
  var ctx = canvas.getContext('2d');
  var wrap = $('#board-wrap');
  var board = new Board();
  var dpr = 1, W = 360, H = 700;
  var bgCanvas = null;
  var patterns = {};
  var particles = [];
  var screenName = 'home';
  var current = null;          // {def, kind:'stage'|'daily'}
  var clearShown = false;
  var hammerMode = false;
  var hintTimer = 0, toastTimer = 0;
  var lastT = 0;
  var pulseOut = {};
  var flash = {};
  var PATTERN_TONES = 5;

  function getPattern(tone) {
    if (!patterns[tone]) {
      var p = ctx.createPattern(tex(tone), 'repeat');
      try { p.setTransform(new DOMMatrix([1.3, 0, 0, 1.3, 0, 0])); } catch (e) {}
      patterns[tone] = p;
    }
    return patterns[tone];
  }

  /* ------------------------------------------------------------- background */
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * k)));
    var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * k)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * k)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function buildBg() {
    var sk = skin();
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(W * dpr));
    c.height = Math.max(1, Math.round(H * dpr));
    var x = c.getContext('2d');
    x.scale(dpr, dpr);
    var g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sk.bg[0]);
    g.addColorStop(1, sk.bg[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);

    // the workshop wall: soft vertical boards, barely there
    var rnd = mulberry(4242);
    var pw = Math.max(46, Math.round(W / 4.4));
    x.globalAlpha = sk.dark ? 0.6 : 0.52;
    for (var i = -1; i * pw < W + pw; i++) {
      var px = i * pw;
      var k = 0.9 + rnd() * 0.2;
      x.fillStyle = shade(sk.wall, k);
      x.fillRect(px, 0, pw - 1, H);
      x.save();
      x.beginPath(); x.rect(px, 0, pw - 1, H); x.clip();
      for (var q = 0; q < 8; q++) {
        var gx = px + rnd() * pw;
        x.strokeStyle = 'rgba(96,62,28,' + (0.05 + rnd() * 0.09).toFixed(3) + ')';
        x.lineWidth = 1 + rnd() * 1.6;
        x.beginPath();
        for (var yy = 0; yy <= H; yy += 16) {
          var xx = gx + Math.sin(yy / 70 + q * 1.7) * 2.6;
          if (yy === 0) x.moveTo(xx, yy); else x.lineTo(xx, yy);
        }
        x.stroke();
      }
      x.restore();
      x.fillStyle = 'rgba(74,44,18,.20)';
      x.fillRect(px + pw - 1.8, 0, 1.8, H);
      x.fillStyle = 'rgba(255,242,214,.18)';
      x.fillRect(px, 0, 1, H);
    }
    x.globalAlpha = 1;

    // warm pool of light from above the bench
    var r = x.createRadialGradient(W * 0.5, -H * 0.08, 8, W * 0.5, H * 0.24, H * 0.95);
    r.addColorStop(0, sk.dark ? 'rgba(255,214,150,.22)' : 'rgba(255,252,238,.72)');
    r.addColorStop(0.45, 'rgba(255,255,255,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, W, H);

    // vignette
    var v = x.createRadialGradient(W * 0.5, H * 0.42, Math.min(W, H) * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, sk.dark ? 'rgba(0,0,0,.5)' : 'rgba(86,52,20,.20)');
    x.fillStyle = v;
    x.fillRect(0, 0, W, H);
    bgCanvas = c;
  }

  /* --------------------------------------------------------------- resizing */
  function resize() {
    var r = wrap.getBoundingClientRect();
    W = Math.max(240, Math.round(r.width));
    H = Math.max(280, Math.round(r.height));
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    buildBg();
    if (board.stage) { board.setViewport(W, H); }
    else { board.W = W; board.H = H; }
    render();
  }

  /* --------------------------------------------------------------- geometry */
  function panelRect() {
    var b = board, s = b.s;
    return {
      x: b.ox - 0.54 * s, y: b.oy - 0.5 * s,
      w: b.gridW + 1.08 * s, h: b.gridH + 1.02 * s,
      r: Math.min(26, s * 0.42)
    };
  }
  function railRect() {
    var b = board, s = b.s;
    return {
      x: b.ox - 0.3 * s, y: b.oy + b.gridH + 0.62 * s,
      w: b.gridW + 0.6 * s, h: 1.72 * s,
      r: Math.min(18, s * 0.3)
    };
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---------------------------------------------------------------- drawing */
  function panelRect() {
    var b = board, s = b.s;
    var w = Math.min(W - 14, b.gridW + 1.0 * s);
    return { x: (W - w) / 2, y: b.oy - 0.5 * s, w: w, h: b.gridH + 1.0 * s, r: Math.min(24, s * 0.34) };
  }
  function railRect() {
    var b = board, s = b.s, p = panelRect();
    var w = p.w - 0.62 * s;
    return { x: (W - w) / 2, y: b.oy + b.gridH + 0.52 * s, w: w, h: 1.3 * s, r: Math.min(16, s * 0.24) };
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawPanel() {
    var sk = skin();
    var p = panelRect(), rl = railRect();

    // ---- tool tray under the board
    ctx.save();
    ctx.shadowColor = 'rgba(44,24,8,.42)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    rr(rl.x, rl.y, rl.w, rl.h, rl.r);
    var rpat = ctx.createPattern(tex(1), 'repeat');
    ctx.fillStyle = rpat;
    ctx.fill();
    ctx.restore();
    ctx.save();
    rr(rl.x, rl.y, rl.w, rl.h, rl.r);
    ctx.clip();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = sk.rail;
    ctx.fillRect(rl.x, rl.y, rl.w, rl.h);
    ctx.globalAlpha = 1;
    var rg = ctx.createLinearGradient(0, rl.y, 0, rl.y + rl.h);
    rg.addColorStop(0, 'rgba(255,246,222,.22)');
    rg.addColorStop(0.25, 'rgba(255,246,222,0)');
    rg.addColorStop(1, 'rgba(24,12,2,.34)');
    ctx.fillStyle = rg;
    ctx.fillRect(rl.x, rl.y, rl.w, rl.h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(46,24,8,.55)';
    ctx.lineWidth = 1.6;
    rr(rl.x + 0.8, rl.y + 0.8, rl.w - 1.6, rl.h - 1.6, rl.r);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,206,.22)';
    ctx.lineWidth = 1;
    rr(rl.x + 2.6, rl.y + 2.6, rl.w - 5.2, rl.h - 5.2, rl.r - 2);
    ctx.stroke();

    // ---- main board
    ctx.save();
    ctx.shadowColor = 'rgba(40,20,4,.5)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 14;
    rr(p.x, p.y, p.w, p.h, p.r);
    ctx.fillStyle = ctx.createPattern(tex(1), 'repeat');
    ctx.fill();
    ctx.restore();

    ctx.save();
    rr(p.x, p.y, p.w, p.h, p.r);
    ctx.clip();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = sk.panel;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.globalAlpha = 1;
    var lg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    lg.addColorStop(0, 'rgba(255,246,220,.22)');
    lg.addColorStop(0.22, 'rgba(255,246,220,0)');
    lg.addColorStop(0.78, 'rgba(26,12,2,0)');
    lg.addColorStop(1, 'rgba(26,12,2,.34)');
    ctx.fillStyle = lg;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // inner shadow so the surface reads as recessed
    ctx.shadowColor = 'rgba(30,14,2,.55)';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(30,14,2,.28)';
    rr(p.x + 6, p.y + 6, p.w - 12, p.h - 12, p.r - 4);
    ctx.stroke();
    ctx.restore();

    // rim
    ctx.strokeStyle = 'rgba(38,18,4,.62)';
    ctx.lineWidth = 2.4;
    rr(p.x + 1.2, p.y + 1.2, p.w - 2.4, p.h - 2.4, p.r);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,208,.3)';
    ctx.lineWidth = 1.2;
    rr(p.x + 4, p.y + 4, p.w - 8, p.h - 8, p.r - 3);
    ctx.stroke();

    // frame screws
    var inset = Math.max(12, board.s * 0.24);
    var pts = [[p.x + inset, p.y + inset], [p.x + p.w - inset, p.y + inset],
               [p.x + inset, p.y + p.h - inset], [p.x + p.w - inset, p.y + p.h - inset]];
    for (var i = 0; i < pts.length; i++) drawScrew(pts[i][0], pts[i][1], Math.max(3.6, board.s * 0.068), 0.42);
  }

  function drawScrew(x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(30,14,2,.4)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.4, r * 1.05, r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.15);
    g.addColorStop(0, '#F7E4AE');
    g.addColorStop(0.6, '#B98F44');
    g.addColorStop(1, '#6A4816');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(56,32,6,.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(52,30,6,.8)';
    ctx.lineWidth = Math.max(1, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.5, y - r * 0.5); ctx.lineTo(x + r * 0.5, y + r * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawHoles() {
    var b = board, s = b.s;
    var hr = clamp(s * 0.145, 7, 12.5);
    for (var i = 0; i < b.holes.length; i++) {
      var h = b.holes[i];
      if (h.rail) {
        // brass collar sunk into the tray
        var cg = ctx.createRadialGradient(h.x - hr * 0.35, h.y - hr * 0.45, hr * 0.3, h.x, h.y, hr * 1.62);
        cg.addColorStop(0, 'rgba(250,228,168,.98)');
        cg.addColorStop(0.5, 'rgba(198,152,76,.95)');
        cg.addColorStop(0.86, 'rgba(126,88,30,.95)');
        cg.addColorStop(1, 'rgba(60,40,12,.95)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(h.x, h.y, hr * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(48,28,6,.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      var g = ctx.createRadialGradient(h.x, h.y + hr * 0.38, hr * 0.12, h.x, h.y, hr * 1.06);
      g.addColorStop(0, '#0E0703');
      g.addColorStop(0.55, '#231609');
      g.addColorStop(0.86, '#3E2814');
      g.addColorStop(1, h.rail ? '#5A3A1E' : '#54381E');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(h.x, h.y, hr, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(h.x, h.y, hr, 0, Math.PI * 2); ctx.clip();
      var sg = ctx.createLinearGradient(h.x, h.y - hr, h.x, h.y + hr);
      sg.addColorStop(0, 'rgba(0,0,0,.62)');
      sg.addColorStop(0.55, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(h.x - hr, h.y - hr, hr * 2, hr * 2);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,226,178,.38)';
      ctx.lineWidth = Math.max(0.9, hr * 0.15);
      ctx.beginPath();
      ctx.arc(h.x, h.y, hr * 0.93, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
  }

  function drawHighlights() {
    var b = board;
    if (clearShown) return;
    var t = b.time;
    var hr = clamp(b.s * 0.145, 7, 12.5);
    if (b.held) {
      var free = b.freeHoles();
      for (var i = 0; i < free.length; i++) {
        var h = b.holeAt(free[i]);
        var ph = (Math.sin(t * 3.1 + i * 0.6) + 1) / 2;
        var gr = hr + 8 + ph * 5;
        var g = ctx.createRadialGradient(h.x, h.y, hr * 0.35, h.x, h.y, gr);
        g.addColorStop(0, 'rgba(255,228,150,' + (0.5 + ph * 0.3).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(255,190,70,' + (0.22 + ph * 0.16).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,170,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(h.x, h.y, gr, 0, Math.PI * 2); ctx.fill();
        // the empty hole itself warms up
        ctx.fillStyle = 'rgba(255,206,110,' + (0.16 + ph * 0.12).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(h.x, h.y, hr * 0.92, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,226,150,' + (0.6 + ph * 0.35).toFixed(3) + ')';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(h.x, h.y, hr + 4 + ph * 1.6, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(140,80,20,' + (0.3 + ph * 0.2).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(h.x, h.y, hr + 5.6 + ph * 1.6, 0, Math.PI * 2); ctx.stroke();
      }
      var sh = b.holeAt(b.held.hole);
      if (sh) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -t * 18;
        ctx.strokeStyle = free.length ? 'rgba(255,236,180,.95)' : 'rgba(232,140,110,.95)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(sh.x, sh.y, hr + 6.5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    if (hammerMode) {
      for (var j = 0; j < b.holes.length; j++) {
        var hh = b.holes[j];
        if (!b.boltPlank.has(hh.idx)) continue;
        var ph2 = (Math.sin(t * 4 + j) + 1) / 2;
        ctx.strokeStyle = 'rgba(226,124,86,' + (0.45 + ph2 * 0.45).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hh.x, hh.y, hr + 5 + ph2 * 3.4, 0, Math.PI * 2); ctx.stroke();
      }
    }
    for (var k in flash) {
      var hf = b.holeAt(+k);
      if (!hf) { delete flash[k]; continue; }
      var f = flash[k];
      if (f <= 0) { delete flash[k]; continue; }
      ctx.strokeStyle = 'rgba(255,242,196,' + (f * 0.85).toFixed(3) + ')';
      ctx.lineWidth = 3 * f;
      ctx.beginPath(); ctx.arc(hf.x, hf.y, hr + 4 + (1 - f) * 18, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function partQuad(part) {
    var v = part.vertices;
    var cx = 0, cy = 0, i;
    for (i = 0; i < v.length; i++) { cx += v[i].x; cy += v[i].y; }
    cx /= v.length; cy /= v.length;
    var a = Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x);
    var w = Math.hypot(v[1].x - v[0].x, v[1].y - v[0].y);
    var h = Math.hypot(v[3].x - v[0].x, v[3].y - v[0].y);
    return { cx: cx, cy: cy, a: a, w: w, h: h };
  }

  function drawPlanks() {
    var b = board;
    var list = b.planks.slice().sort(function (p, q) { return (p.layer - q.layer) || (p.id - q.id); });

    // cast shadows (world space, light from above)
    ctx.save();
    ctx.fillStyle = 'rgba(52,28,8,.34)';
    ctx.shadowColor = 'rgba(52,28,8,.34)';
    ctx.shadowBlur = 12;
    ctx.translate(0, 6);
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p.body) continue;
      var parts = p.body.parts.length > 1 ? p.body.parts.slice(1) : [p.body];
      ctx.beginPath();
      for (var j = 0; j < parts.length; j++) {
        var v = parts[j].vertices;
        ctx.moveTo(v[0].x, v[0].y);
        for (var k = 1; k < v.length; k++) ctx.lineTo(v[k].x, v[k].y);
        ctx.closePath();
      }
      ctx.fill();
    }
    ctx.restore();

    for (var n = 0; n < list.length; n++) {
      var pl = list[n];
      if (!pl.body) continue;
      var ps = pl.body.parts.length > 1 ? pl.body.parts.slice(1) : [pl.body];
      var loose = pl.state === 'loose';
      for (var m = 0; m < ps.length; m++) {
        var q = partQuad(ps[m]);
        var rad = Math.min(q.h / 2 - 0.5, 12);
        if (rad < 1) rad = 1;
        var hw = q.w / 2, hh = q.h / 2;
        ctx.save();
        ctx.translate(q.cx, q.cy);
        ctx.rotate(q.a);
        ctx.beginPath();
        ctx.moveTo(-hw + rad, -hh);
        ctx.lineTo(hw - rad, -hh);
        ctx.quadraticCurveTo(hw, -hh, hw, -hh + rad);
        ctx.lineTo(hw, hh - rad);
        ctx.quadraticCurveTo(hw, hh, hw - rad, hh);
        ctx.lineTo(-hw + rad, hh);
        ctx.quadraticCurveTo(-hw, hh, -hw, hh - rad);
        ctx.lineTo(-hw, -hh + rad);
        ctx.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
        ctx.closePath();

        ctx.fillStyle = getPattern(pl.tone);
        ctx.fill();

        ctx.save();
        ctx.clip();
        // matte wood: bright chamfer on the top edge, shadow at the bottom
        var eg = ctx.createLinearGradient(0, -hh, 0, -hh + Math.min(5, hh * 0.6));
        eg.addColorStop(0, 'rgba(255,250,232,.42)');
        eg.addColorStop(1, 'rgba(255,250,232,0)');
        ctx.fillStyle = eg;
        ctx.fillRect(-hw, -hh, q.w, Math.min(6, hh * 0.7));
        var bg = ctx.createLinearGradient(0, hh - Math.min(7, hh * 0.8), 0, hh);
        bg.addColorStop(0, 'rgba(34,16,4,0)');
        bg.addColorStop(1, 'rgba(34,16,4,.34)');
        ctx.fillStyle = bg;
        ctx.fillRect(-hw, hh - Math.min(8, hh * 0.9), q.w, Math.min(8, hh * 0.9));
        // gentle end shading
        var sg = ctx.createLinearGradient(-hw, 0, -hw + Math.min(26, q.w * 0.22), 0);
        sg.addColorStop(0, 'rgba(40,20,6,.22)');
        sg.addColorStop(1, 'rgba(40,20,6,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(-hw, -hh, Math.min(28, q.w * 0.24), q.h);
        var sg2 = ctx.createLinearGradient(hw, 0, hw - Math.min(26, q.w * 0.22), 0);
        sg2.addColorStop(0, 'rgba(40,20,6,.22)');
        sg2.addColorStop(1, 'rgba(40,20,6,0)');
        ctx.fillStyle = sg2;
        ctx.fillRect(hw - Math.min(28, q.w * 0.24), -hh, Math.min(28, q.w * 0.24), q.h);
        // soft inner rim
        ctx.strokeStyle = 'rgba(58,30,8,.34)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-hw + rad, -hh);
        ctx.lineTo(hw - rad, -hh);
        ctx.quadraticCurveTo(hw, -hh, hw, -hh + rad);
        ctx.lineTo(hw, hh - rad);
        ctx.quadraticCurveTo(hw, hh, hw - rad, hh);
        ctx.lineTo(-hw + rad, hh);
        ctx.quadraticCurveTo(-hw, hh, -hw, hh - rad);
        ctx.lineTo(-hw, -hh + rad);
        ctx.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
        ctx.closePath();
        ctx.stroke();
        if (loose) {
          ctx.fillStyle = 'rgba(20,10,2,.10)';
          ctx.fillRect(-hw, -hh, q.w, q.h);
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(52,28,8,.66)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();
      }
      if (loose && pl.bolts.length === 1) {
        var hh2 = b.holeAt(pl.bolts[0]);
        if (hh2) {
          var sh = ctx.createRadialGradient(hh2.x, hh2.y + 2, 1, hh2.x, hh2.y + 3, 12);
          sh.addColorStop(0, 'rgba(20,10,2,.4)');
          sh.addColorStop(1, 'rgba(20,10,2,0)');
          ctx.fillStyle = sh;
          ctx.beginPath(); ctx.ellipse(hh2.x, hh2.y + 3, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  function drawBoltAt(x, y, r, spin, alpha, glow) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    // contact shadow
    var shg = ctx.createRadialGradient(x, y + r * 0.42, r * 0.15, x, y + r * 0.42, r * 1.45);
    shg.addColorStop(0, 'rgba(34,16,2,.5)');
    shg.addColorStop(0.7, 'rgba(34,16,2,.16)');
    shg.addColorStop(1, 'rgba(34,16,2,0)');
    ctx.fillStyle = shg;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.4, r * 1.45, r * 0.95, 0, 0, Math.PI * 2); ctx.fill();

    if (glow) {
      var gg = ctx.createRadialGradient(x, y, r * 0.35, x, y, r * 2.2);
      gg.addColorStop(0, 'rgba(255,224,150,.55)');
      gg.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // head
    var g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.08, x + r * 0.1, y + r * 0.16, r * 1.2);
    g.addColorStop(0, '#FFF3D2');
    g.addColorStop(0.34, '#E5BE6C');
    g.addColorStop(0.68, '#C08E3A');
    g.addColorStop(0.92, '#96681F');
    g.addColorStop(1, '#7C5418');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

    // hex socket
    var sr = r * 0.44;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.beginPath();
    for (var k = 0; k < 6; k++) {
      var ang = (k / 6) * Math.PI * 2 - Math.PI / 2;
      var px = Math.cos(ang) * sr, py = Math.sin(ang) * sr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    var ig = ctx.createLinearGradient(0, -sr, 0, sr);
    ig.addColorStop(0, '#2A1806');
    ig.addColorStop(1, '#6B4715');
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,158,.55)';
    ctx.lineWidth = Math.max(0.8, r * 0.075);
    ctx.stroke();
    ctx.restore();

    // rim + specular
    ctx.strokeStyle = 'rgba(88,56,14,.6)';
    ctx.lineWidth = Math.max(1, r * 0.085);
    ctx.beginPath(); ctx.arc(x, y, r - 0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,242,.75)';
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.84, Math.PI * 1.02, Math.PI * 1.46);
    ctx.stroke();
    ctx.restore();
  }

  function drawBolts() {
    var b = board;
    var r = clamp(b.s * 0.185, 9.5, 16);
    var t = b.time;
    var flyingHole = b.flying ? b.flying.hole : null;
    for (var i = 0; i < b.holes.length; i++) {
      var h = b.holes[i];
      var isHeld = b.held && b.held.hole === h.idx;
      if (!isHeld && !(b.boltPlank.has(h.idx) || b.parked.has(h.idx))) continue;
      if (h.idx === flyingHole) continue;
      if (isHeld) {
        var bob = Math.sin(t * 4.2) * 1.6;
        // soft beam so the held bolt reads as lifted out of the board
        ctx.strokeStyle = 'rgba(255,226,150,.5)';
        ctx.lineWidth = 1.6;
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(h.x, h.y - 4);
        ctx.lineTo(h.x, h.y - 10);
        ctx.stroke();
        ctx.restore();
        drawBoltAt(h.x, h.y - 15 + bob, r * 1.1, t * 1.2, 1, true);
      } else {
        drawBoltAt(h.x, h.y, r, 0, 1, false);
      }
    }
    if (b.flying) {
      var f = b.flying;
      var kk = clamp(f.t / f.dur, 0, 1);
      var e = easeOut(kk);
      var mx = (f.fromX + f.toX) / 2;
      var my = Math.min(f.fromY, f.toY) - 44;
      var x = (1 - e) * (1 - e) * f.fromX + 2 * (1 - e) * e * mx + e * e * f.toX;
      var y = (1 - e) * (1 - e) * (f.fromY - 12) + 2 * (1 - e) * e * my + e * e * f.toY;
      drawBoltAt(x, y, r * (1.06 - 0.06 * e), kk * Math.PI * 2.6, 1, false);
    }
  }

  /* ------------------------------------------------------------- particles */
  function spawnChips(p) {
    if (!p.body) return;
    var cx = p.body.position.x, cy = p.body.position.y;
    var tone = TONE[p.tone] || TONE[0];
    for (var i = 0; i < 14; i++) {
      particles.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 160,
        vy: -40 - Math.random() * 120,
        life: 0.9 + Math.random() * 0.6,
        max: 1.5,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 12,
        w: 2 + Math.random() * 5,
        h: 1.4 + Math.random() * 2.6,
        color: tone,
        type: 'chip'
      });
    }
    for (var j = 0; j < 7; j++) {
      particles.push({
        x: cx + (Math.random() - 0.5) * 30,
        y: cy + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 70,
        life: 0.5 + Math.random() * 0.5,
        max: 1,
        rot: 0, vr: 0,
        w: 1.6 + Math.random() * 2.2, h: 1.6,
        color: '#FFE3A0',
        type: 'spark'
      });
    }
  }

  function spawnBurst(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
      particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.45 + Math.random() * 0.45, max: 0.9, rot: 0, vr: 0,
        w: 2 + Math.random() * 2.6, h: 2,
        color: color || '#FFD98A', type: 'spark'
      });
    }
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 620 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.type === 'chip' && p.y > H + 40) { particles.splice(i, 1); }
    }
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var a = clamp(p.life / (p.max * 0.7), 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.type === 'chip') {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ render */
  function render() {
    if (!bgCanvas) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    if (!board.stage) return;
    drawPanel();
    drawHoles();
    drawHighlights();
    drawPlanks();
    drawBolts();
    drawParticles();
    board.dirty = false;
  }

  /* -------------------------------------------------------------- game loop */
  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
    lastT = ts;
    if (screenName !== 'game') return;

    board.update(dt);
    updateParticles(dt);
    var animOn = board.anyMoving() || particles.length > 0 || board.held || hammerMode;
    for (var k in flash) { flash[k] -= dt * 2.2; if (flash[k] <= 0) delete flash[k]; animOn = true; }
    if (animOn) board.dirty = true;
    if (board.dirty || animOn) render();

    if (board.complete && !clearShown) {
      clearShown = true;
      setTimeout(onStageClear, 460);
    }
  }

  /* ------------------------------------------------------------------ hints */
  var hintEl = $('#board-hint');
  function hint(text, ms) {
    hintEl.textContent = text;
    hintEl.classList.add('show');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { hintEl.classList.remove('show'); }, ms || 2400);
  }
  var toastEl = $('#toast');
  function toast(text, ms) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 1500);
  }

  /* ----------------------------------------------------------------- screens */
  function showScreen(name) {
    screenName = name;
    ['home', 'game', 'stages'].forEach(function (n) {
      var el = $('#screen-' + n);
      el.classList.toggle('is-active', n === name);
    });
    if (name === 'home') refreshHome();
    if (name === 'stages') renderStageGrid();
    if (name === 'game') requestAnimationFrame(resize);
  }

  function refreshHome() {
    var total = LEVELS.stages.length;
    var done = 0, stars = 0;
    for (var i = 1; i <= total; i++) {
      if (S.stars[i]) { done++; stars += S.stars[i]; }
    }
    $('#home-progress').textContent = done ? T('home.progress', { done: done, total: total, stars: stars }) : T('home.fresh');
    var play = $('#btn-play span');
    play.textContent = done ? T('home.cont') : T('home.play');
    $$('[data-coin]').forEach(function (el) { el.textContent = S.coins; });
  }

  /* ------------------------------------------------------------- stage flow */
  function stageById(id) {
    for (var i = 0; i < LEVELS.stages.length; i++) if (LEVELS.stages[i].id === id) return LEVELS.stages[i];
    return null;
  }

  function currentDaily() {
    var d = new Date();
    var day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    var list = LEVELS.daily;
    return list[day % list.length];
  }

  function startStage(def, kind) {
    current = { def: def, kind: kind || 'stage' };
    clearShown = false;
    hammerMode = false;
    particles.length = 0;
    flash = {};
    showScreen('game');
    resize();
    board.setStage(def);
    board.onFell = spawnChips;
    var label = kind === 'daily' ? T('hud.daily') : T('hud.stage', { n: def.id });
    $('#hud-stage').textContent = label;
    $('#hud-name').textContent = def.name[S.lang] || def.name.ko;
    pulseOut = {};
    updateTools();
    render();
    if (kind === 'daily') hint(T('tip.pick'), 3000);
    else if (def.id === 1) hint(T('tip.pick'), 3200);
  }

  function updateTools() {
    var undo = $('[data-tool="undo"]');
    var hole = $('[data-tool="hole"]');
    var hammer = $('[data-tool="hammer"]');
    undo.classList.toggle('disabled', !board.history.length && !board.held);
    hole.classList.toggle('disabled', board.extraHoles >= 3);
    hammer.classList.toggle('disabled', board.boltsLeft() === 0);
    hammer.classList.toggle('on', hammerMode);
    hammer.style.borderColor = hammerMode ? '#D08A3A' : '';
  }

  function onStageClear() {
    var def = current.def;
    var kind = current.kind;
    var stars = 3;
    if (board.boostUsed > 0) stars = 1;
    else if (board.undoUsed > 0) stars = 2;

    var first = false;
    if (kind === 'stage') {
      var prev = S.stars[def.id] || 0;
      if (!prev) first = true;
      if (stars > prev) S.stars[def.id] = stars;
      if (def.id >= S.unlocked) S.unlocked = Math.min(LEVELS.stages.length, def.id + 1);
    }
    var base = 10 + (def.tier || 1) * 3;
    if (kind === 'daily') base = 30;
    var coins = first ? base * 2 : base;
    S.coins += coins;

    if (kind === 'daily') {
      var today = todayKey();
      if (S.daily.date !== today) { S.daily.date = today; S.daily.done = true; }
      else S.daily.done = true;
      S.daily.streak = (S.daily.streak || 0) + 1;
    }
    save();

    // modal
    $('#clear-sub').textContent = kind === 'daily' ? T('clear.subDaily') : T('clear.sub', { n: def.id });
    $$('#clear-stars .star').forEach(function (el, i) {
      el.classList.remove('is-on');
      if (i < stars) {
        setTimeout(function () { el.classList.add('is-on'); }, 120 + i * 130);
      }
    });
    $('#clear-coins').textContent = T('clear.coins', { n: coins });
    var nextBtn = $('#btn-clear-next');
    var hasNext = kind === 'stage' && def.id < LEVELS.stages.length;
    nextBtn.textContent = hasNext ? T('clear.next') : T('clear.home');
    nextBtn.dataset.next = hasNext ? String(def.id + 1) : '';
    openModal('clear');
    blip(523, 0.16, 0.05);
    setTimeout(function () { blip(659, 0.22, 0.05); }, 130);
    buzz([12, 40, 22]);
    refreshHome();
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ----------------------------------------------------------------- modals */
  var modalRoot = $('#modal-root');
  function openModal(id) {
    modalRoot.hidden = false;
    $$('.modal', modalRoot).forEach(function (m) {
      m.classList.toggle('is-open', m.id === 'modal-' + id);
    });
  }
  function closeModal() {
    modalRoot.hidden = true;
    $$('.modal', modalRoot).forEach(function (m) { m.classList.remove('is-open'); });
  }

  /* ------------------------------------------------------------------ input */
  function localPoint(ev) {
    var r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function onTap(ev) {
    if (screenName !== 'game' || !board.stage) return;
    if (modalRoot.hidden === false) return;
    var pt = localPoint(ev);
    var b = board;
    var touchR = Math.max(26, b.s * 0.52);

    if (hammerMode) {
      var bolt = b.nearestBolt(pt.x, pt.y, touchR);
      if (bolt != null) {
        var hole = b.holeAt(bolt);
        if (b.hammer(bolt)) {
          spawnBurst(hole.x, hole.y, 10, '#FFD98A');
          blip(300, 0.1, 0.06);
          buzz(18);
          hammerMode = false;
          updateTools();
          if (b.complete) { /* loop picks it up */ }
          board.dirty = true;
          return;
        }
      }
      hammerMode = false;
      updateTools();
      board.dirty = true;
      return;
    }

    if (b.held) {
      var hit = b.nearestHole(pt.x, pt.y, touchR);
      if (hit == null) { hint(T('tip.edge'), 1400); return; }
      if (hit === b.held.hole) {
        b.cancelHeld();
        blip(360, 0.06, 0.04);
        updateTools();
        board.dirty = true;
        return;
      }
      if (b.isFreeHole(hit)) {
        var th = b.holeAt(hit);
        b.place(hit);
        flash[hit] = 1;
        spawnBurst(th.x, th.y, 8, '#FFE6AE');
        blip(430, 0.07, 0.05);
        buzz(12);
        updateTools();
        board.dirty = true;
      } else if (b.occupied(hit)) {
        hint(T('tip.occupied'), 1400);
        buzz(8);
      } else {
        hint(T('tip.covered'), 1500);
        buzz(8);
      }
      return;
    }

    // nothing held: try to unscrew
    var bolt2 = b.nearestBolt(pt.x, pt.y, touchR);
    if (bolt2 != null) {
      if (b.pickup(bolt2)) {
        blip(520, 0.06, 0.045);
        buzz(10);
        updateTools();
        board.dirty = true;
        var free = b.freeHoles().length;
        if (free === 0) hint(T('tip.held'), 2600);
        else if (free === 1) hint(T('tip.place'), 2200);
        else hint(T('tip.placeMany', { n: free }), 1600);
      }
      return;
    }
    var empty = b.nearestHole(pt.x, pt.y, touchR);
    if (empty != null) {
      if (b.occupied(empty)) hint(T('tip.occupied'), 1400);
      else if (b.coveredBy(empty) >= 0) hint(T('tip.covered'), 1500);
      else hint(T('tip.pick'), 1400);
    }
  }

  canvas.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    onTap(ev);
  }, { passive: false });

  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ------------------------------------------------------------- tool clicks */
  $$('.tool').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (screenName !== 'game' || clearShown) return;
      var tool = btn.dataset.tool;
      if (btn.classList.contains('disabled')) return;
      if (tool === 'undo') {
        if (!board.undo()) { hint(T('tip.undoEmpty'), 1200); return; }
        blip(380, 0.06, 0.04);
        buzz(10);
        updateTools();
        board.dirty = true;
        render();
      } else if (tool === 'restart') {
        board.reset();
        board.onFell = spawnChips;
        clearShown = false;
        particles.length = 0;
        hammerMode = false;
        flash = {};
        updateTools();
        hint(T('tip.restart'), 1600);
        board.dirty = true;
        render();
      } else if (tool === 'hole') {
        if (board.extraHoles >= 3) return;
        openAd('hole');
      } else if (tool === 'hammer') {
        if (board.boltsLeft() === 0) return;
        openAd('hammer');
      }
    });
  });

  /* ------------------------------------------------------------------ ad demo */
  var adPurpose = null, adTimer = null, adResolve = null;
  function openAd(purpose) {
    adPurpose = purpose;
    $('#ad-copy').textContent = purpose === 'hole' ? T('ad.copyHole') : T('ad.copyHammer');
    var n = 5;
    $('#ad-count').textContent = n;
    var claim = $('#btn-ad-claim');
    claim.disabled = true;
    claim.textContent = T('ad.claim');
    openModal('ad');
    var p = new Promise(function (res) { adResolve = res; });
    clearInterval(adTimer);
    adTimer = setInterval(function () {
      n--;
      $('#ad-count').textContent = Math.max(0, n);
      if (n <= 0) {
        clearInterval(adTimer);
        claim.disabled = false;
        claim.textContent = T('ad.claim') + '  ✓';
      }
    }, 620);
    adPending = p;
    window.WoodPinAds.setDemoPlayer(function () { return adPending; });
    return p;
  }
  var adPending = Promise.resolve({ rewarded: false });

  function grantAd() {
    closeModal();
    if (adPurpose === 'hole') {
      var h = board.addHole();
      if (h) {
        spawnBurst(h.x, h.y, 14, '#FFE6AE');
        hint(T('tip.adhole'), 1800);
      }
    } else if (adPurpose === 'hammer') {
      hammerMode = true;
      hint(T('tip.adhammer'), 1800);
    }
    updateTools();
    board.dirty = true;
  }

  $('#btn-ad-claim').addEventListener('click', function () {
    if (this.disabled) return;
    clearInterval(adTimer);
    if (adResolve) { adResolve({ rewarded: true }); adResolve = null; }
    blip(560, 0.08, 0.05);
    grantAd();
  });

  // real rewarded-ad entry point used by the toolbar when running natively
  function askAd(purpose) {
    return window.WoodPinAds.showRewarded(purpose).then(function (res) {
      if (res && res.rewarded) grantAd();
      return res;
    });
  }

  /* ----------------------------------------------------------------- buttons */
  $('#btn-play').addEventListener('click', function () {
    var id = Math.min(S.unlocked, LEVELS.stages.length);
    var def = stageById(id) || LEVELS.stages[0];
    startStage(def, 'stage');
  });
  $('#btn-stages').addEventListener('click', function () { showScreen('stages'); });
  $('#btn-stages-back').addEventListener('click', function () { showScreen('home'); });
  $('#btn-back').addEventListener('click', function () { showScreen('home'); });
  $('#btn-daily').addEventListener('click', function () {
    var def = currentDaily();
    var today = todayKey();
    var done = S.daily.date === today && S.daily.done;
    $('#daily-sub').textContent = done ? T('daily.done') : T('daily.sub', { date: today });
    $('#daily-name').textContent = def.name[S.lang] || def.name.ko;
    $('#btn-daily-start').textContent = done ? T('daily.play') : T('daily.start');
    openModal('daily');
  });
  $('#btn-daily-start').addEventListener('click', function () {
    closeModal();
    startStage(currentDaily(), 'daily');
  });

  $('#btn-skins').addEventListener('click', function () {
    renderSkins();
    openModal('skins');
  });
  $('#btn-settings').addEventListener('click', function () {
    $('#sw-sound').setAttribute('aria-checked', String(!!S.sound));
    $('#sw-vibe').setAttribute('aria-checked', String(!!S.vibe));
    $$('#seg-lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === S.lang); });
    openModal('settings');
  });
  $('#btn-sound').addEventListener('click', function () {
    S.sound = !S.sound;
    save();
    this.classList.toggle('on', S.sound);
    if (S.sound) blip(520, 0.07, 0.05);
    toast(S.sound ? T('settings.sound') + ' ON' : T('settings.sound') + ' OFF', 1100);
  });

  $$('[data-close]').forEach(function (b) { b.addEventListener('click', closeModal); });
  $('#scrim').addEventListener('click', function () {
    if ($('#modal-ad').classList.contains('is-open')) return;
    if ($('#modal-clear').classList.contains('is-open')) return;
    closeModal();
  });

  $('#sw-sound').addEventListener('click', function () {
    S.sound = !S.sound;
    save();
    this.setAttribute('aria-checked', String(!!S.sound));
    $('#btn-sound').classList.toggle('on', S.sound);
    if (S.sound) blip(520, 0.07, 0.05);
  });
  $('#sw-vibe').addEventListener('click', function () {
    S.vibe = !S.vibe;
    save();
    this.setAttribute('aria-checked', String(!!S.vibe));
    if (S.vibe) buzz(12);
  });
  $$('#seg-lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      S.lang = b.dataset.lang;
      save();
      applyLang();
      $$('#seg-lang button').forEach(function (x) { x.classList.toggle('on', x.dataset.lang === S.lang); });
    });
  });
  $('#btn-reset').addEventListener('click', function () {
    if (!window.confirm(T('settings.resetAsk'))) return;
    S = JSON.parse(JSON.stringify(DEF));
    S.lang = I18N.get();
    save();
    closeModal();
    applyLang();
    refreshHome();
    toast(T('settings.resetDone'), 1500);
  });

  $('#btn-clear-next').addEventListener('click', function () {
    var next = this.dataset.next ? parseInt(this.dataset.next, 10) : 0;
    closeModal();
    if (next) {
      var def = stageById(next);
      if (def) { startStage(def, 'stage'); return; }
    }
    showScreen('home');
  });
  $('#btn-clear-home').addEventListener('click', function () {
    closeModal();
    showScreen('home');
  });

  /* ------------------------------------------------------------- stage grid */
  function renderStageGrid() {
    var grid = $('#stage-grid');
    grid.innerHTML = '';
    LEVELS.stages.forEach(function (st) {
      var b = document.createElement('button');
      var stars = S.stars[st.id] || 0;
      var locked = st.id > S.unlocked;
      b.className = 'stage-cell' + (locked ? ' locked' : '') + (stars ? ' done' : '') +
        (st.id === Math.min(S.unlocked, LEVELS.stages.length) && !stars ? ' current' : '');
      var sthtml = '';
      for (var i = 0; i < 3; i++) sthtml += '<span class="' + (i < stars ? 'on' : '') + '">★</span>';
      b.innerHTML = '<span class="n">' + st.id + '</span>' +
        (locked
          ? '<span class="lock-badge"><svg class="ic"><use href="#i-lock"/></svg></span>'
          : '<span class="st">' + sthtml + '</span>');
      b.setAttribute('data-tier', st.tier);
      b.addEventListener('click', function () {
        if (locked) { toast(T('stages.locked'), 1200); return; }
        startStage(st, 'stage');
      });
      grid.appendChild(b);
    });
    $$('[data-coin]').forEach(function (el) { el.textContent = S.coins; });
  }

  /* ------------------------------------------------------------------ skins */
  function renderSkins() {
    var list = $('#skin-list');
    list.innerHTML = '';
    SKINS.forEach(function (sk) {
      var owned = S.skins.indexOf(sk.id) >= 0 || sk.price === 0;
      var el = document.createElement('div');
      el.className = 'skin-card' + (S.skin === sk.id ? ' on' : '') + (owned ? '' : ' locked');
      el.innerHTML =
        '<div class="sw" style="background:' + sk.sw + '"></div>' +
        '<div class="nm"><span>' + (sk.name[S.lang] || sk.name.ko) + '</span></div>' +
        '<div class="pr">' + (S.skin === sk.id ? T('skins.using')
          : owned ? T('skins.use')
          : '<svg class="ic"><use href="#i-coin"/></svg>' + T('skins.buy', { n: sk.price })) + '</div>';
      el.addEventListener('click', function () {
        if (S.skin === sk.id) return;
        if (owned || S.coins >= sk.price) {
          if (!owned) {
            S.coins -= sk.price;
            S.skins.push(sk.id);
            toast(T('skins.bought'), 1500);
          }
          S.skin = sk.id;
          save();
          buildBg();
          renderSkins();
          board.dirty = true;
          render();
          blip(480, 0.08, 0.05);
        } else {
          toast(T('skins.need', { n: sk.price - S.coins }), 1600);
        }
      });
      list.appendChild(el);
    });
    $$('[data-coin]').forEach(function (el) { el.textContent = S.coins; });
  }

  /* ------------------------------------------------------------- language */
  function applyLang() {
    I18N.setLang(S.lang);
    I18N.apply();
    document.title = S.lang === 'en' ? 'WoodPin' : 'WoodPin · 우드핀';
    if (screenName === 'home') refreshHome();
    if (screenName === 'stages') renderStageGrid();
    if (screenName === 'game' && current) {
      $('#hud-name').textContent = current.def.name[S.lang] || current.def.name.ko;
      $('#hud-stage').textContent = current.kind === 'daily' ? T('hud.daily') : T('hud.stage', { n: current.def.id });
    }
  }

  /* ------------------------------------------------------------------- boot */
  function boot() {
    S.lang = S.lang || 'ko';
    try { I18N.setLang(S.lang); } catch (e) {}
    I18N.apply();
    $('#btn-sound').classList.toggle('on', !!S.sound);

    if (!LEVELS || !LEVELS.stages || !LEVELS.stages.length) {
      console.error('WoodPin: levels missing');
    }

    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (screenName === 'game') resize();
      }).observe(wrap);
    } else {
      window.addEventListener('resize', function () { if (screenName === 'game') resize(); });
    }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!modalRoot.hidden) { closeModal(); return; }
        if (screenName === 'game') showScreen('home');
        else if (screenName === 'stages') showScreen('home');
      }
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && screenName === 'game') { board.undo(); updateTools(); board.dirty = true; }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { lastT = 0; }
    });

    showScreen('home');
    requestAnimationFrame(loop);

    // debug/test hook --------------------------------------------------------
    window.WoodPinDebug = {
      board: board,
      levels: LEVELS,
      stage: function () { return current && current.def; },
      start: function (id) { var d = stageById(id); if (d) startStage(d, 'stage'); return !!d; },
      startDaily: function () { startStage(currentDaily(), 'daily'); },
      holes: function () { return board.holes.map(function (h) { return { idx: h.idx, x: h.x, y: h.y, c: h.c, r: h.r, rail: h.rail, extra: h.extra }; }); },
      bolts: function () {
        return board.holes.filter(function (h) { return board.boltPlank.has(h.idx); })
          .map(function (h) { return { hole: h.idx, x: h.x, y: h.y, plank: board.boltPlank.get(h.idx) }; });
      },
      state: function () {
        return {
          screen: screenName, stageId: current ? current.def.id : null, kind: current ? current.kind : null,
          held: board.held, free: board.freeHoles(), boltsLeft: board.boltsLeft(),
          complete: board.complete, planks: board.planks.map(function (p) { return p.state; }),
          extra: board.extraHoles, moves: board.moves, undoUsed: board.undoUsed, coins: S.coins, unlocked: S.unlocked
        };
      },
      tap: function (x, y) { onTap({ clientX: x + canvas.getBoundingClientRect().left, clientY: y + canvas.getBoundingClientRect().top, preventDefault: function () {} }); },
      solveStep: function (fromHole, toHole) { /* used by the e2e script */ },
      S: function () { return S; },
      modal: function () { var m = $$('.modal.is-open'); return m.length ? m[0].id : null; }
    };

    if (location.search.indexOf('stage=') >= 0) {
      var id = parseInt(location.search.split('stage=')[1], 10);
      if (id) setTimeout(function () { var d = stageById(id); if (d) startStage(d, 'stage'); }, 60);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
