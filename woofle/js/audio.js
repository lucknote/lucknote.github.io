/* Woofle — audio: small preloaded MP3s, one shared AudioContext-free player.
   Sound files are CC0 recordings (see settings credits). */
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
      a.src = 'assets/sound/' + name + '.mp3?v=2';   // v2: 우드·마림바 사운드 + 캐시 무효화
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
