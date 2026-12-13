/* Woofle — audio: small preloaded MP3s, one shared AudioContext-free player.
   Sound files: Kenney Interface Sounds(CC0) 원음 + 일부 마림바/칼림바 합성.
   v3에서 배치·클리어·탭·X 표시음은 합성 없이 원음 한 개로 교체(tools/build_sfx.py). */
(function (global) {
  'use strict';

  var FILES = ['tap', 'mark', 'place', 'wrong', 'win', 'hint', 'unlock', 'coin', 'ui', 'over', 'pop'];
  var pool = {};
  var enabled = true;
  var lastPlayed = {};

  function preload() {
    FILES.forEach(function (name) {
      var a = new Audio();
      a.preload = 'auto';
      a.src = 'assets/sound/' + name + '.mp3?v=3';   // v3: 배치·클리어를 Kenney 원음 하나로(겹치 합성 제거)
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
  }

  function vibrate(ms) {
    if (!enabled) return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }

  global.WoofleAudio = {
    preload: preload,
    play: play,
    setEnabled: setEnabled,
    vibrate: vibrate
  };
})(window);
