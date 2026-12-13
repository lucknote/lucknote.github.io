/* Woofle — audio: preloaded SFX + one seamless, memory-resident BGM loop.
   SFX: Kenney Interface Sounds(CC0) 원음 위주(tools/build_sfx.py) — HTML5 Audio 풀.
   BGM(v5): Web Audio API. bgm.mp3 를 한 번만 받아 decodeAudioData 로 PCM 버퍼에 올리고
            AudioBufferSourceNode(loop=true) 로 메모리에서 반복 재생한다.
            · <audio> 스트리밍은 모바일에서 버퍼링·디코딩 지연으로 중간중간 끊겼다.
            · 루프 파일 자체도 tools/build_bgm_loop.py 로 이음매 크로스페이드해 다시 만들었고,
              디코더가 LAME gapless 태그를 무시하는 브라우저를 위해 앞뒤 인코더 지연을 잘라낸다.
   폴백: AudioContext 가 없거나 디코드가 실패하면 기존 <audio loop> 방식으로 동작한다.
   공개 API(setBgm·isBgmOn·isPlaying·bgmVolume·bgmTime·unlock·setUnlocked·duck …)는 v4 그대로. */
(function (global) {
  'use strict';

  var FILES = ['tap', 'mark', 'place', 'wrong', 'win', 'hint', 'unlock', 'coin', 'ui', 'over', 'pop'];
  var pool = {};
  var enabled = false;          // 효과음(SFX) — 기본 OFF
  var lastPlayed = {};

  function preload() {
    FILES.forEach(function (name) {
      if (pool[name]) return;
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

  /* ================================================================ BGM */

  var BGM_URL = 'assets/sound/bgm.mp3?v=5';
  var BGM_VOL = 0.32;
  var DUCK_LEVEL = BGM_VOL * 0.35;

  var bgmOn = true;             // 배경 음악 — 기본 ON (첫 터치에서 재생)
  var unlocked = false;         // 첫 사용자 제스처를 지났는가
  var ducked = false;           // 시트/광고 위에 떠 있는 동안 작게
  var pageHidden = false;

  var CtxCtor = global.AudioContext || global.webkitAudioContext;
  var ctx = null;
  var master = null;            // GainNode — 모든 BGM 볼륨 제어
  var loopBuf = null;           // 디코드된 PCM 루프
  var src = null;               // 현재 재생 중인 AudioBufferSourceNode
  var loadPromise = null;
  var loadFailed = false;
  var offset = 0;               // 멈춰 있을 때의 트랙 위치(초)
  var startedAt = 0;            // 현재 source 가 시작된 ctx.currentTime
  var elementMode = false;      // <audio> 폴백 중인가

  /* ---- element fallback (v4 방식) ---------------------------------- */
  var el = null;
  var elTimer = null;

  /* ---- 상태 계산 ---------------------------------------------------- */
  function targetGain() {
    if (!bgmOn) return 0;
    return ducked ? DUCK_LEVEL : BGM_VOL;
  }

  function wantPlaying() {
    return bgmOn && unlocked && !pageHidden;
  }

  function position() {
    if (elementMode) return el ? el.currentTime : offset;
    if (!src || !ctx) return offset;
    var dur = loopBuf ? loopBuf.duration : 0;
    var t = ctx.currentTime - startedAt;
    if (t < 0) t = 0;
    return dur > 0 ? t % dur : t;
  }

  /* ---- AudioContext / 버퍼 ------------------------------------------ */
  function ensureCtx() {
    if (ctx || elementMode) return ctx;
    if (!CtxCtor) { useElement(); return null; }
    try {
      ctx = new CtxCtor();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
      master = null;
      useElement();
    }
    return ctx;
  }

  function decodePcm(ab) {
    var c = ctx;
    return new Promise(function (res, rej) {
      var done = false;
      function ok(b) { if (!done) { done = true; res(b); } }
      function no(e) { if (!done) { done = true; rej(e || new Error('decodeAudioData failed')); } }
      try {
        var p = c.decodeAudioData(ab, ok, no);
        if (p && p.then) p.then(ok, no);
      } catch (e) { no(e); }
    });
  }

  /* 루프 앞뒤의 인코더 지연·패딩을 잘라낸다(브라우저가 gapless 태그를 무시할 때의 안전장치).
     이미 잘려 있으면 그대로 돌려준다. */
  function trimLoop(buf) {
    var ch = buf.numberOfChannels;
    var sr = buf.sampleRate;
    var thr = 5e-4;
    var scan = Math.min(buf.length, Math.round(sr * 0.08));
    var head = 0, tail = buf.length, i, c, v;
    for (i = 0; i < scan; i++) {
      v = 0;
      for (c = 0; c < ch; c++) v = Math.max(v, Math.abs(buf.getChannelData(c)[i]));
      if (v > thr) { head = i; break; }
    }
    for (i = buf.length - 1; i > buf.length - 1 - scan; i--) {
      v = 0;
      for (c = 0; c < ch; c++) v = Math.max(v, Math.abs(buf.getChannelData(c)[i]));
      if (v > thr) { tail = i + 1; break; }
    }
    var len = tail - head;
    if (head < sr * 0.001 && buf.length - tail < sr * 0.001) return buf;   // 손댈 것 없음
    if (len < sr * 1) return buf;                                          // 이상 감지 → 원본
    var out = ctx.createBuffer(ch, len, sr);
    for (c = 0; c < ch; c++) out.getChannelData(c).set(buf.getChannelData(c).subarray(head, tail));
    return out;
  }

  function load() {
    if (loopBuf || loadFailed) return loadPromise || Promise.reject(new Error('bgm unavailable'));
    if (loadPromise) return loadPromise;
    if (!ensureCtx()) return Promise.reject(new Error('no AudioContext'));
    loadPromise = fetch(BGM_URL, { cache: 'force-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('BGM HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .then(decodePcm)
      .then(function (buf) {
        loopBuf = trimLoop(buf);
        loadPromise = null;
        return loopBuf;
      })
      .catch(function (err) {
        loadFailed = true;
        loadPromise = null;
        useElement();
        throw err;
      });
    return loadPromise;
  }

  /* 페이지 로드 직후 미리 받아 디코드해 둔다 — 첫 터치에 바로 소리가 나도록 */
  function warm() {
    if (elementMode || loopBuf || loadPromise || loadFailed) return;
    try {
      load().catch(function () {});
    } catch (e) {}
  }

  /* ---- 볼륨 램프 ---------------------------------------------------- */
  function gainNow() {
    if (!master) return 0;
    try { return master.gain.value; } catch (e) { return 0; }
  }

  function rampTo(target, ms) {
    if (!master || !ctx) return;
    var now = ctx.currentTime;
    var g = master.gain;
    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(gainNow(), now);
      g.linearRampToValueAtTime(target, now + Math.max(0.02, ms / 1000));
    } catch (e) {
      try { g.value = target; } catch (e2) {}
    }
  }

  function setGain(v) {
    if (!master || !ctx) return;
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.value = v;
    } catch (e) {}
  }

  /* ---- 재생/정지 ---------------------------------------------------- */
  function startLoop(fadeMs) {
    if (!ctx || !loopBuf) return false;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    stopLoop(0);
    var s = ctx.createBufferSource();
    s.buffer = loopBuf;
    s.loop = true;
    s.connect(master);
    var off = offset % loopBuf.duration;
    if (!isFinite(off) || off < 0) off = 0;
    try {
      s.start(0, off);
    } catch (e) {
      return false;
    }
    src = s;
    startedAt = ctx.currentTime - off;
    if (fadeMs > 0) {
      setGain(0);
      rampTo(targetGain(), fadeMs);
    } else {
      setGain(targetGain());
    }
    return true;
  }

  /* fadeMs 동안 볼륨을 줄인 뒤 source 를 멈춘다(위치는 기억). */
  function stopLoop(fadeMs) {
    var s = src;
    if (!s) return;
    offset = position();
    src = null;
    if (fadeMs > 0 && master && ctx) {
      rampTo(0, fadeMs);
      setTimeout(function () {
        try { s.stop(); } catch (e) {}
      }, fadeMs + 30);
    } else {
      try { s.stop(); } catch (e) {}
      setGain(0);
    }
  }

  /* ---- <audio> 폴백 -------------------------------------------------- */
  function useElement() {
    if (elementMode) return;
    elementMode = true;
    if (ctx) { try { ctx.close(); } catch (e) {} }
    ctx = null;
    master = null;
    src = null;
    loopBuf = null;
    var keep = offset;
    if (el && !el.paused) keep = el.currentTime;
    offset = keep;
    if (wantPlaying()) elStart();
  }

  function elEnsure() {
    if (el) return el;
    el = new Audio();
    el.src = 'assets/sound/bgm.mp3?v=5';
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    return el;
  }

  function elFadeTo(target, ms) {
    var a = elEnsure();
    if (elTimer) { clearInterval(elTimer); elTimer = null; }
    var from = a.volume;
    var steps = Math.max(1, Math.round(ms / 60));
    var i = 0;
    if (Math.abs(target - from) < 0.01) {
      a.volume = target;
      if (target === 0) { try { a.pause(); } catch (e) {} }
      return;
    }
    elTimer = setInterval(function () {
      i++;
      a.volume = Math.max(0, Math.min(1, from + (target - from) * (i / steps)));
      if (i >= steps) {
        clearInterval(elTimer);
        elTimer = null;
        if (target === 0) { try { a.pause(); } catch (e) {} }
      }
    }, 60);
  }

  function elStart() {
    var a = elEnsure();
    try {
      var dur = a.duration;
      if (offset > 0 && isFinite(dur) && dur > 0) a.currentTime = offset % dur;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    elFadeTo(targetGain(), 1200);
  }

  function elStop(ms) {
    if (!el) return;
    elFadeTo(0, ms || 500);
  }

  /* ---- 공개 동작 ----------------------------------------------------- */
  function startBgm(fadeMs) {
    if (!bgmOn || pageHidden) return;
    if (elementMode) { elStart(); return; }
    if (loopBuf) { startLoop(fadeMs == null ? 1200 : fadeMs); return; }
    load().then(function () {
      if (wantPlaying() && !src) startLoop(fadeMs == null ? 1200 : fadeMs);
    }).catch(function () {});
  }

  function stopBgm() {
    if (elementMode) { elStop(500); return; }
    stopLoop(500);
  }

  function setBgm(v) {
    bgmOn = !!v;
    if (!bgmOn) { stopBgm(); return true; }
    if (unlocked) startBgm(1200);
    return true;
  }

  /* first user gesture unlocks playback (mobile browser policy) */
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (elementMode) { if (bgmOn && !pageHidden) elStart(); return; }
    ensureCtx();
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    if (bgmOn && !pageHidden) startBgm(1200);
  }

  function setUnlocked(v) {
    unlocked = !!v;
    if (unlocked) warm();
  }

  /* quiet the music while a sheet/ad is on top */
  function duck(v) {
    ducked = !!v;
    if (!bgmOn) return;
    if (elementMode) {
      if (!el) { if (wantPlaying()) elStart(); return; }
      if (el.paused) { if (wantPlaying()) elStart(); else return; }
      elFadeTo(targetGain(), 250);
      return;
    }
    if (!src) {
      if (wantPlaying()) startBgm(600);
      return;
    }
    rampTo(targetGain(), 250);
  }

  /* 백그라운드로 가면 멈추고, 돌아오면 이어서 재생 — 배터리·끊김 방지 */
  function onVisibility() {
    var hidden = !!document.hidden;
    if (hidden === pageHidden) return;
    pageHidden = hidden;
    if (elementMode) {
      if (hidden) {
        if (el) { offset = el.currentTime; try { el.pause(); } catch (e) {} }
      } else if (wantPlaying()) {
        elStart();
      }
      return;
    }
    if (hidden) {
      if (src) {
        offset = position();
        var s = src;
        src = null;
        try { s.stop(); } catch (e) {}
        setGain(0);
      }
    } else if (wantPlaying() && !src) {
      startLoop(400);
    }
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', onVisibility, false);
  }

  global.WoofleAudio = {
    preload: preload,
    play: play,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; },
    vibrate: vibrate,
    setBgm: function (v) {
      var r = setBgm(v);
      if (v) { if (unlocked) warm(); else setTimeout(warm, 600); }
      return r;
    },
    isBgmOn: function () { return bgmOn; },
    isPlaying: function () {
      if (elementMode) return el ? !el.paused : false;
      return !!src && !!ctx && ctx.state === 'running';
    },
    bgmVolume: function () {
      if (elementMode) return el ? el.volume : 0;
      return master ? gainNow() : 0;
    },
    bgmTime: position,
    unlock: unlock,
    setUnlocked: setUnlocked,
    duck: duck,
    /* 진단용(테스트): 실제 사용하는 재생 엔진과 버퍼 길이 */
    engine: function () { return elementMode ? 'element' : 'webaudio'; },
    bgmDuration: function () { return loopBuf ? loopBuf.duration : (el && el.duration) || 0; }
  };
})(window);
