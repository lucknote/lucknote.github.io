/* Woofle — persistent profile (localStorage) */
(function (global) {
  'use strict';

  var KEY = 'woofle.profile.v1';

  var DEFAULTS = {
    sv: 4,
    lang: null,
    sound: false,        // v4: 효과음 기본 OFF ("소리가 어색하다" 피드백)
    bgm: true,           // v4: 잔잔한 어쿠스틱 BGM 기본 ON
    autoX: true,
    haptics: true,
    coins: 60,
    skin: 'classic',
    stages: {},          // "5-01": { stars: 2, best: 3 }
    daily: {},           // "2026-12-13": { stars: 2 }
    streak: { last: null, count: 0 },
    tutorialSeen: false,
    resume: null         // { id, dogs: {}, marks: {} }
  };

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function load() {
    var data = clone(DEFAULTS);
    var legacy = false;
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        for (var k in saved) {
          if (Object.prototype.hasOwnProperty.call(saved, k) && saved[k] != null) data[k] = saved[k];
        }
        // v4 마이그레이션: 예전 프로필이 켜 두었던 효과음을 한 번 꺼 준다.
        // (코인·별·스테이지 기록은 그대로 두고, 소리 설정만 새 기본값으로)
        if (saved.sv !== 4) legacy = true;
      }
    } catch (e) { /* private mode / quota — play on defaults */ }
    if (legacy) {
      data.sound = false;
      if (data.bgm == null) data.bgm = true;
    }
    data.sv = 4;
    if (!data.stages) data.stages = {};
    if (!data.daily) data.daily = {};
    if (!data.streak) data.streak = { last: null, count: 0 };
    return data;
  }

  var state = load();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function stars(stageId) {
    var s = state.stages[stageId];
    return s && s.stars ? s.stars : 0;
  }

  function setStars(stageId, n) {
    var prev = state.stages[stageId] || { stars: 0, clears: 0 };
    prev.stars = Math.max(prev.stars || 0, n);
    prev.clears = (prev.clears || 0) + 1;
    state.stages[stageId] = prev;
    save();
  }

  function totalStars() {
    var t = 0;
    for (var k in state.stages) t += state.stages[k].stars || 0;
    return t;
  }

  function solvedCount() {
    var n = 0;
    for (var k in state.stages) if ((state.stages[k].stars || 0) > 0) n++;
    return n;
  }

  function addCoins(n) {
    state.coins = Math.max(0, (state.coins || 0) + n);
    save();
    return state.coins;
  }

  function spendCoins(n) {
    if ((state.coins || 0) < n) return false;
    state.coins -= n;
    save();
    return true;
  }

  function todayKey(d) {
    var dt = d || new Date();
    var y = dt.getFullYear();
    var m = ('0' + (dt.getMonth() + 1)).slice(-2);
    var day = ('0' + dt.getDate()).slice(-2);
    return y + '-' + m + '-' + day;
  }

  function dailyRecord(key) {
    return state.daily[key] || null;
  }

  function setDaily(key, stars) {
    var rec = state.daily[key] || { stars: 0 };
    rec.stars = Math.max(rec.stars || 0, stars);
    state.daily[key] = rec;
    // streak: consecutive calendar days
    var last = state.streak.last;
    if (last !== key) {
      var prevDay = new Date(key + 'T12:00:00');
      prevDay.setDate(prevDay.getDate() - 1);
      var expected = todayKey(prevDay);
      state.streak.count = last === expected ? (state.streak.count || 0) + 1 : 1;
      state.streak.last = key;
    }
    save();
  }

  function setResume(r) {
    state.resume = r;
    save();
  }

  global.WoofleStore = {
    get: function () { return state; },
    save: save,
    stars: stars,
    setStars: setStars,
    totalStars: totalStars,
    solvedCount: solvedCount,
    addCoins: addCoins,
    spendCoins: spendCoins,
    todayKey: todayKey,
    dailyRecord: dailyRecord,
    setDaily: setDaily,
    setResume: setResume,
    reset: function () {
      state = clone(DEFAULTS);
      save();
    }
  };
})(window);
