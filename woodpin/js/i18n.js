/* WoodPin i18n — every string the game shows, Korean + English. */
(function (global) {
  'use strict';

  var STR = {
    ko: {
      app: { name: 'WoodPin', korean: '우드핀' },
      home: {
        tagline: '나사를 풀어 판자를 떨어뜨리는 원목 퍼즐',
        play: '시작하기',
        cont: '이어서 하기',
        stages: '스테이지',
        daily: '오늘의 도전',
        skins: '공방 꾸미기',
        progress: '{done} / {total} 완료 · 별 {stars}개',
        fresh: '48개의 판자가 기다려요'
      },
      hud: { stage: '스테이지 {n}', daily: '오늘의 도전' },
      tool: { undo: '되돌리기', hole: '구멍 +1', hammer: '나사 빼기', restart: '다시하기' },
      tip: {
        pick: '나사를 눌러 빼 보세요',
        place: '빛나는 빈 구멍을 눌러 끼우세요',
        placeMany: '빈 구멍 {n}곳 중 한 곳을 누르세요',
        held: '나사를 끼울 구멍이 없어요 · 되돌리기로 취소할 수 있어요',
        covered: '판자에 가려진 구멍이에요',
        occupied: '이미 나사가 있는 구멍이에요',
        rigid: '이 판자는 아직 단단히 고정돼 있어요',
        edge: '구멍을 정확히 눌러 주세요',
        nospace: '빈 구멍이 모자라요 · 왼쪽 나사를 풀어 공간을 만드세요',
        undoEmpty: '되돌릴 동작이 없어요',
        restart: '판자를 처음 상태로 되돌렸어요',
        adhole: '구멍 하나를 더 뚫었어요',
        adhammer: '나사를 하나 뽑았어요',
        answered: '이미 이 스테이지를 깼어요'
      },
      clear: {
        title: '판자가 모두 떨어졌어요!',
        sub: '스테이지 {n} 클리어',
        subDaily: '오늘의 도전 클리어',
        home: '공방으로',
        next: '다음 스테이지',
        coins: '+{n}',
        stars: '{n}별',
        last: '48개 스테이지 전부 클리어!'
      },
      stages: { title: '스테이지', locked: '아직 잠겨 있어요', done: '{n}/{total} 완료', current: '여기부터' },
      settings: {
        title: '설정', sound: '효과음', lang: '언어', vibrate: '진동', reset: '기록 초기화',
        note: 'WoodPin v1.0 · 광고는 보상형만 사용합니다.',
        resetAsk: '진행도, 별, 코인을 모두 지울까요?', resetDone: '기록을 지웠어요',
        cancel: '취소', ok: '지우기'
      },
      skins: {
        title: '공방 꾸미기', use: '사용', using: '사용 중', buy: '{n}', bought: '새 공방을 열었어요!', need: '코인이 {n}개 더 필요해요',
        note: '스테이지를 깨면 코인이 쌓여요'
      },
      ad: {
        badge: '보상형 광고', claim: '보상 받기', note: '웹 버전은 광고 데모입니다. 앱에서는 AdMob 보상형 광고가 표시됩니다.',
        copyHole: '빈 구멍 하나를 더 뚫어 드릴게요', copyHammer: '나사 하나를 뽑아 드릴게요', done: '보상 지급 완료!'
      },
      daily: {
        title: '오늘의 도전', start: '도전 시작', sub: '{date} · 매일 새 퍼즐', done: '오늘은 이미 완료했어요',
        streak: '{n}일 연속', play: '다시 도전', locked: '내일 또 만나요'
      },
      common: { close: '닫기', cancel: '취소', ok: '확인' }
    },
    en: {
      app: { name: 'WoodPin', korean: 'WOODPIN' },
      home: {
        tagline: 'Unscrew the pins and let the boards fall',
        play: 'Play',
        cont: 'Continue',
        stages: 'Stages',
        daily: 'Daily',
        skins: 'Workshop',
        progress: '{done} / {total} done · {stars} stars',
        fresh: '48 boards are waiting'
      },
      hud: { stage: 'Stage {n}', daily: 'Daily challenge' },
      tool: { undo: 'Undo', hole: '+1 Hole', hammer: 'Hammer', restart: 'Restart' },
      tip: {
        pick: 'Tap a bolt to unscrew it',
        place: 'Tap a glowing empty hole to screw it in',
        placeMany: 'Tap one of the {n} free holes',
        held: 'No free hole to screw into · use Undo to cancel',
        covered: 'That hole is under a board',
        occupied: 'That hole already holds a bolt',
        rigid: 'This board is still bolted down',
        edge: 'Tap right on the hole',
        nospace: 'Out of free holes · unscrew another board first',
        undoEmpty: 'Nothing to undo',
        restart: 'Board reset',
        adhole: 'A new hole is drilled',
        adhammer: 'One bolt removed',
        answered: 'Stage already cleared'
      },
      clear: {
        title: 'Every board is down!',
        sub: 'Stage {n} cleared',
        subDaily: 'Daily challenge cleared',
        home: 'Workshop',
        next: 'Next stage',
        coins: '+{n}',
        stars: '{n} stars',
        last: 'All 48 stages cleared!'
      },
      stages: { title: 'Stages', locked: 'Locked', done: '{n}/{total} cleared', current: 'You are here' },
      settings: {
        title: 'Settings', sound: 'Sound', lang: 'Language', vibrate: 'Haptics', reset: 'Reset progress',
        note: 'WoodPin v1.0 · rewarded ads only.',
        resetAsk: 'Erase progress, stars and coins?', resetDone: 'Progress cleared',
        cancel: 'Cancel', ok: 'Erase'
      },
      skins: {
        title: 'Workshop skins', use: 'Use', using: 'In use', buy: '{n}', bought: 'New workshop unlocked!', need: '{n} more coins',
        note: 'Earn coins by clearing stages'
      },
      ad: {
        badge: 'Rewarded ad', claim: 'Claim reward', note: 'This is a demo ad on the web. The app shows an AdMob rewarded ad.',
        copyHole: 'Here is one extra empty hole', copyHammer: 'One bolt taken out for you', done: 'Reward added!'
      },
      daily: {
        title: 'Daily challenge', start: 'Start', sub: '{date} · a fresh puzzle every day', done: 'Already cleared today',
        streak: '{n}-day streak', play: 'Play again', locked: 'See you tomorrow'
      },
      common: { close: 'Close', cancel: 'Cancel', ok: 'OK' }
    }
  };

  var lang = 'ko';

  function pick(dict, key) {
    var parts = key.split('.');
    var cur = dict;
    for (var i = 0; i < parts.length; i++) {
      if (!cur || typeof cur !== 'object') return null;
      cur = cur[parts[i]];
    }
    return cur == null ? null : cur;
  }

  function t(key, vars) {
    var s = pick(STR[lang], key);
    if (s == null) s = pick(STR.ko, key);
    if (s == null) return key;
    if (vars) {
      s = String(s).replace(/\{(\w+)\}/g, function (m, k) {
        return vars[k] != null ? vars[k] : m;
      });
    }
    return s;
  }

  function setLang(next) {
    lang = STR[next] ? next : 'ko';
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('data-lang', lang);
    return lang;
  }

  function apply(root) {
    (root || document).querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
  }

  global.WoodPinI18N = { t: t, setLang: setLang, apply: apply, get: function () { return lang; } };
})(window);
