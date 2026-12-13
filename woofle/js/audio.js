/* Woofle — audio: preloaded SFX + one looped BGM track.
   SFX: Kenney Interface Sounds(CC0) 원음 위주(tools/build_sfx.py).
   BGM: 직접 생성한 어쿠스틱 힐링 루프(45.5초, 96kbps, 이음매 크로스페이드).
   v4: 효과음 기본 OFF + 배경 음악(BGM) 분리 제어. 첫 터치에서 BGM 재생. */
(function (global) {
  'use strict';

  var FILES = ['tap', 'mark', 'place', 'wrong', 'win', 'hint', 'unlock', 'coin', 'ui', 'over', 'pop'];
  var pool = {};
  var enabled = false;          // 효과음(SFX) — 기본 OFF
  var lastPlayed = {};

  var bgmEl = null;
  var bgmOn = true;             // 배경 음악 — 기본 ON (첫 터치에서 재생)
  var bgmVol = 0.32;
  var bgmTimer = null;
  var unlocked = false;
  var ducked = false;

  function preload() {
    FILES.forEach(function (name) {
      var a = new Audio();
      a.preload = 'auto';
      a.src = 'assets/sound/' + name + '.mp3?v=3';
      a.volume = 0.85;
      pool[name] = a;
    });
  }

  function play(name, opts) {
    if (!enabled) return;
    opts = opts || {};
    var base = pool[name];
    if (!base) return;
    var now = Date.now();
    if (opts.throttle && lastPlayed[name] && now - lastPlayed[name] < opts.throttle) return;
    lastPlayed[name] = now;
    try {
      var node = base.cloneNode(true);
      node.volume = (opts.volume != null ? opts.volume : 0.85);
      if (opts.rate) node.playbackRate = opts.rate;
      var p = node.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function setEnabled(v) {
    enabled = !!v;
    if (enabled) preload();
  }

  /* haptics are independent from the SFX switch (silent play still feels good) */
  function vibrate(ms) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ BGM */

  function ensureBgm() {
    if (bgmEl) return bgmEl;
    bgmEl = new Audio();
    bgmEl.src = 'assets/sound/bgm.mp3?v=4';
    bgmEl.loop = true;
    bgmEl.preload = 'auto';
    bgmEl.volume = 0;
    return bgmEl;
  }

  function fadeTo(target, ms) {
    var el = ensureBgm();
    if (bgmTimer) clearInterval(bgmTimer);
    var from = el.volume;
    var steps = Math.max(1, Math.round(ms / 60));
    var i = 0;
    if (Math.abs(target - from) < 0.01) {
      el.volume = target;
      if (target === 0) { try { el.pause(); } catch (e) {} }
      return;
    }
    bgmTimer = setInterval(function () {
      i++;
      el.volume = Math.max(0, Math.min(1, from + (target - from) * (i / steps)));
      if (i >= steps) {
        clearInterval(bgmTimer);
        bgmTimer = null;
        if (target === 0) { try { el.pause(); } catch (e) {} }
      }
    }, 60);
  }

  function startBgm() {
    if (!bgmOn) return;
    var el = ensureBgm();
    try {
      var p = el.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    fadeTo(ducked ? bgmVol * 0.35 : bgmVol, 1200);
  }

  function stopBgm() {
    if (!bgmEl) return;
    fadeTo(0, 500);
  }

  function setBgm(v) {
    bgmOn = !!v;
    if (!bgmOn) { stopBgm(); return true; }
    if (unlocked) startBgm();
    return true;
  }

  /* first user gesture unlocks playback (mobile browser policy) */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (bgmOn) startBgm();
  }

  function setUnlocked(v) { unlocked = !!v; }

  /* quiet the music while a sheet/ad is on top */
  function duck(v) {
    ducked = !!v;
    if (!bgmEl || !bgmOn) return;
    if (ducked) fadeTo(bgmVol * 0.35, 250);
    else if (bgmEl.paused && unlocked && bgmOn) startBgm();
    else fadeTo(bgmVol, 250);
  }

  global.WoofleAudio = {
    preload: preload,
    play: play,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; },
    vibrate: vibrate,
    setBgm: setBgm,
    isBgmOn: function () { return bgmOn; },
    isPlaying: function () { return bgmEl ? !bgmEl.paused : false; },
    bgmVolume: function () { return bgmEl ? bgmEl.volume : 0; },
    bgmTime: function () { return bgmEl ? bgmEl.currentTime : 0; },
    unlock: unlock,
    setUnlocked: setUnlocked,
    duck: duck
  };
})(window);
