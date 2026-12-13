/* Woofle i18n — every string in the game, Korean + English. */
(function (global) {
  'use strict';

  var dict = {
    ko: {
      app: {
        name: 'Woofle',
        korean: '우플',
        tagline: '리트리버 탐정단의 두뇌 퍼즐'
      },
      home: {
        greeting: '안녕, 탐정님',
        continue: '이어서 하기',
        start: '시작하기',
        stage: '스테이지 {n}',
        chapterOf: '{chapter}',
        progress: '진행도 {done}/{total}',
        daily: '오늘의 퍼즐',
        dailySub: '{date} · {size}×{size}',
        dailyDone: '완료 · {streak}일 연속',
        dailyNew: '하루 한 판, 새로운 보드',
        chapters: '챕터',
        chapter: { intro: '입문', beginner: '초급', intermediate: '중급', advanced: '고급' },
        chapterDesc: { intro: '5×5 · 하나씩 익혀요', beginner: '6×6 · 감을 잡아요', intermediate: '7×7 · 진짜 추리', advanced: '8×8 · 탐정의 경지' },
        starsOf: '{have}/{max} 별',
        collection: '도감',
        settings: '설정',
        howto: '규칙'
      },
      map: {
        title: '챕터',
        hint: '스테이지를 골라 시작하세요',
        locked: '잠김',
        starsTotal: '{have}/{max} 별',
        best: '최고 {n}별'
      },
      game: {
        hint: '힌트',
        mark: 'X 표시',
        place: '배치',
        restart: '다시',
        restartAsk: '이 퍼즐을 처음부터 다시 시작할까요?',
        leaveAsk: '퍼즐을 나갈까요? 지금까지 놓은 칸은 저장돼요.',
        resume: '계속하기',
        leave: '나가기',
        restartYes: '다시 시작',
        cancel: '취소',
        heartsLeft: '하트 {n}',
        autoOn: '자동 X 켜짐',
        autoOff: '자동 X 꺼짐',
        tapDog: '탭해서 리트리버를 놓으세요',
        tapMark: '드래그해서 X를 그으세요',
        hintTitle: '힌트',
        hintRow: '{n}번째 행을 보세요. 리트리버가 들어갈 수 있는 칸이 여기 하나뿐이에요.',
        hintCol: '{n}번째 열을 보세요. 리트리버가 들어갈 수 있는 칸이 여기 하나뿐이에요.',
        hintRegion: '{n}번 구역을 보세요. 리트리버가 들어갈 수 있는 칸이 여기 하나뿐이에요.',
        hintReveal: '여기를 보세요. 이 칸은 반드시 리트리버가 들어가야 해요.',
        hintNone: '아직 확실한 칸이 보이지 않아요. X 표시를 지우고 다시 볼까요?',
        hintAd: '광고 보고 받기',
        hintCoin: '코인 {n}개로 받기',
        hintLater: '나중에',
        dailyLabel: '오늘의 퍼즐',
        ruleFoot: '행·열·구역마다 한 마리 · 서로 붙지 않게',
        treat: '간식',
        treatAria: '간식 게이지',
        streakHint: '한 번도 틀리지 않고 3마리 연속 → 간식 보너스',
        unitRow: '{n}행 완성',
        unitCol: '{n}열 완성',
        unitRegion: '{n}구역 완성',
        time: '시간 {time}'
      },
      win: {
        title: '퍼즐 완성!',
        sub: '리트리버 {n}마리를 모두 찾았어요',
        perfect: '완벽해요!',
        coins: '+{n} 코인',
        next: '다음 스테이지',
        replay: '다시 풀기',
        home: '홈',
        lastStage: '마지막 스테이지였어요!',
        allClear: '모든 스테이지를 완료했어요',
        base: '기본 보상',
        firstBonus: '첫 클리어',
        perfectBonus: '무실점',
        speedBonus: '스피드',
        treatBonus: '간식 ×{n}',
        total: '이번 판 +{n}'
      },
      treat: {
        title: '간식 타임!',
        sub: '연속 정답 3마리 · +{n} 코인',
        streak1: '좋아요! 한 마리 더',
        streak2: '한 마리만 더!'
      },
      over: {
        title: '하트가 다 떨어졌어요',
        sub: '광고를 보면 하트 3개를 채워 드려요',
        refill: '광고 보고 하트 충전',
        retry: '다시 도전',
        home: '홈으로'
      },
      collection: {
        title: '리트버 도감',
        titleReal: '리트리버 도감',
        equipped: '장착 중',
        equip: '장착하기',
        locked: '별 {n}개를 모으면 해금',
        progress: '{have}/{need} 별',
        total: '{have}/{max} 별',
        equippedToast: '{name} 스킨을 장착했어요',
        needStars: '별이 조금 더 필요해요'
      },
      skins: {
        classic: { name: '클래식', desc: '언제나 함께하는 첫 번째 친구' },
        detective: { name: '탐정 모자', desc: '체크 모자를 눌러쓰고 단서를 찾아요' },
        glasses: { name: '동글 안경', desc: '작은 단서도 놓치지 않는 분석가' },
        hood: { name: '보송 후드', desc: '토끼 귀가 달린 민트색 니트 후드' },
        scarf: { name: '민트 스카프', desc: '바람 부는 날의 산책 친구' },
        noir: { name: '누아르', desc: '붉은 베레와 체크 목도리의 탐정' },
        raincoat: { name: '노란 우비', desc: '비 오는 날에도 씩씩하게' },
        cushion: { name: '구름 방석', desc: '폭신한 방석 위에서 한숨 돌리기' }
      },
      settings: {
        title: '설정',
        sound: '효과음',
        soundDesc: '배치·버튼 소리 (기본 꺼짐)',
        bgm: '배경 음악',
        bgmDesc: '잔잔한 어쿠스틱 피아노·기타',
        autoX: '자동 X 표시',
        autoXDesc: '리트리버를 놓으면 같은 줄·구역·주변을 자동으로 표시해요',
        language: '언어',
        howto: '플레이 방법',
        privacy: '개인정보 처리방침',
        privacyDesc: '광고와 기기 저장 정보에 대한 안내',
        reset: '진행 초기화',
        resetDesc: '별, 코인, 스테이지 기록을 모두 지워요',
        resetAsk: '모든 별과 스테이지 기록을 지울까요? 되돌릴 수 없어요.',
        on: '켜짐',
        off: '꺼짐',
        version: '버전',
        credits: '사운드 크레딧',
        creditsBody: '효과음: Kenney (CC0) · Woofle synth. 배경 음악: Woofle. 폰트: Baloo 2, Jua (SIL OFL).',
        close: '닫기'
      },
      tutorial: {
        step: '{n}/{total}',
        oneTitle: '한 줄에 한 마리',
        oneBody: '모든 행과 열에 리트리버가 정확히 한 마리씩 들어가요.',
        regionTitle: '구역마다 한 마리',
        regionBody: '같은 색으로 이어진 구역에도 한 마리씩만 들어갈 수 있어요.',
        touchTitle: '서로 붙을 수 없어요',
        touchBody: '리트리버끼리 상하좌우는 물론 대각선으로도 이웃할 수 없어요.',
        markTitle: 'X로 지워 보세요',
        markBody: '확실히 빈 칸은 X로 표시하세요. 드래그하면 여러 칸을 한 번에 그을 수 있어요.',
        next: '다음',
        done: '알겠어요!'
      },
      ad: {
        title: '광고',
        demo: '보상형 광고 · 체험',
        countdown: '{n}초 뒤에 보상을 받을 수 있어요',
        claim: '보상 받기',
        close: '닫기',
        hintReward: '힌트를 받았어요',
        heartReward: '하트 3개를 채웠어요'
      },
      toast: {
        locked: '이전 스테이지를 먼저 클리어해 주세요',
        noCoins: '코인이 부족해요',
        noStars: '별이 조금 더 필요해요',
        dailyMissing: '오늘의 퍼즐을 준비 중이에요',
        dailyDone: '오늘의 퍼즐은 이미 완료했어요'
      },
      common: {
        ok: '확인',
        cancel: '취소',
        close: '닫기',
        back: '뒤로'
      }
    },
    en: {
      app: {
        name: 'Woofle',
        korean: 'Woofle',
        tagline: 'Logic puzzles with the retriever detectives'
      },
      home: {
        greeting: 'Welcome back, detective',
        continue: 'Continue',
        start: 'Start playing',
        stage: 'Stage {n}',
        chapterOf: '{chapter}',
        progress: '{done}/{total} solved',
        daily: 'Daily puzzle',
        dailySub: '{date} · {size}×{size}',
        dailyDone: 'Solved · {streak}-day streak',
        dailyNew: 'One fresh board a day',
        chapters: 'Chapters',
        chapter: { intro: 'Intro', beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' },
        chapterDesc: { intro: '5×5 · learn the ropes', beginner: '6×6 · find your rhythm', intermediate: '7×7 · real deduction', advanced: '8×8 · master detective' },
        starsOf: '{have}/{max} stars',
        collection: 'Collection',
        settings: 'Settings',
        howto: 'How to play'
      },
      map: {
        title: 'Chapter',
        hint: 'Pick a stage to begin',
        locked: 'Locked',
        starsTotal: '{have}/{max} stars',
        best: 'Best {n} stars'
      },
      game: {
        hint: 'Hint',
        mark: 'Mark X',
        place: 'Place',
        restart: 'Restart',
        restartAsk: 'Restart this puzzle from the beginning?',
        leaveAsk: 'Leave the puzzle? Your placements are saved.',
        resume: 'Keep playing',
        leave: 'Leave',
        restartYes: 'Restart',
        cancel: 'Cancel',
        heartsLeft: '{n} hearts',
        autoOn: 'Auto marks on',
        autoOff: 'Auto marks off',
        tapDog: 'Tap to place a retriever',
        tapMark: 'Drag to draw X marks',
        hintTitle: 'Hint',
        hintRow: 'Look at row {n}. Only one cell can hold a retriever.',
        hintCol: 'Look at column {n}. Only one cell can hold a retriever.',
        hintRegion: 'Look at region {n}. Only one cell can hold a retriever.',
        hintReveal: 'Look here — this cell must hold a retriever.',
        hintNone: 'No certain cell yet. Try clearing some X marks.',
        hintAd: 'Watch an ad',
        hintCoin: 'Use {n} coins',
        hintLater: 'Later',
        dailyLabel: 'Daily puzzle',
        ruleFoot: 'One per row, column and region · never touching',
        treat: 'Treat',
        treatAria: 'Treat meter',
        streakHint: 'Three correct in a row with no mistakes → treat bonus',
        unitRow: 'Row {n} done',
        unitCol: 'Column {n} done',
        unitRegion: 'Region {n} done',
        time: 'Time {time}'
      },
      win: {
        title: 'Puzzle solved!',
        sub: 'You found all {n} retrievers',
        perfect: 'Perfect!',
        coins: '+{n} coins',
        next: 'Next stage',
        replay: 'Play again',
        home: 'Home',
        lastStage: 'That was the last stage!',
        allClear: 'Every stage is complete',
        base: 'Base',
        firstBonus: 'First clear',
        perfectBonus: 'No mistakes',
        speedBonus: 'Speed',
        treatBonus: 'Treat ×{n}',
        total: 'This round +{n}'
      },
      treat: {
        title: 'Treat time!',
        sub: 'Three in a row · +{n} coins',
        streak1: 'Nice! One more',
        streak2: 'Just one more!'
      },
      over: {
        title: 'Out of hearts',
        sub: 'Watch a short ad to refill 3 hearts',
        refill: 'Refill with an ad',
        retry: 'Try again',
        home: 'Home'
      },
      collection: {
        title: 'Retriever collection',
        titleReal: 'Retriever collection',
        equipped: 'Equipped',
        equip: 'Equip',
        locked: 'Unlocks at {n} stars',
        progress: '{have}/{need} stars',
        total: '{have}/{max} stars',
        equippedToast: '{name} equipped',
        needStars: 'You need a few more stars'
      },
      skins: {
        classic: { name: 'Classic', desc: 'The very first friend, always by your side' },
        detective: { name: 'Detective cap', desc: 'Tweed cap on, sniffing out clues' },
        glasses: { name: 'Round glasses', desc: 'Never misses the smallest detail' },
        hood: { name: 'Bunny hood', desc: 'A mint knit hood with bunny ears' },
        scarf: { name: 'Mint scarf', desc: 'Your walking buddy on breezy days' },
        noir: { name: 'Noir', desc: 'Red beret and a checked scarf' },
        raincoat: { name: 'Yellow raincoat', desc: 'Cheerful even in the rain' },
        cushion: { name: 'Cloud cushion', desc: 'A soft pillow for a long sigh' }
      },
      settings: {
        title: 'Settings',
        sound: 'Sound effects',
        soundDesc: 'Placement and button sounds (off by default)',
        bgm: 'Background music',
        bgmDesc: 'Soft acoustic piano and guitar',
        autoX: 'Auto X marks',
        autoXDesc: 'Placing a retriever marks its row, column, region and neighbours',
        language: 'Language',
        howto: 'How to play',
        privacy: 'Privacy policy',
        privacyDesc: 'How ads and on-device data work',
        reset: 'Reset progress',
        resetDesc: 'Erases stars, coins and stage records',
        resetAsk: 'Delete all stars and stage records? This cannot be undone.',
        on: 'On',
        off: 'Off',
        version: 'Version',
        credits: 'Sound credits',
        creditsBody: 'SFX: Kenney (CC0) · Woofle synth. Music: Woofle. Fonts: Baloo 2, Jua (SIL OFL).',
        close: 'Close'
      },
      tutorial: {
        step: '{n}/{total}',
        oneTitle: 'One per line',
        oneBody: 'Every row and every column holds exactly one retriever.',
        regionTitle: 'One per region',
        regionBody: 'Each coloured region also holds exactly one.',
        touchTitle: 'No touching',
        touchBody: 'Retrievers never sit next to each other — not even diagonally.',
        markTitle: 'Mark with X',
        markBody: 'Mark cells you have ruled out. Drag to cross several at once.',
        next: 'Next',
        done: 'Got it!'
      },
      ad: {
        title: 'Ad',
        demo: 'Rewarded ad · demo',
        countdown: 'Reward in {n}s',
        claim: 'Claim reward',
        close: 'Close',
        hintReward: 'Hint added',
        heartReward: '3 hearts refilled'
      },
      toast: {
        locked: 'Clear the previous stage first',
        noCoins: 'Not enough coins',
        noStars: 'You need a few more stars',
        dailyMissing: "Today's puzzle is coming soon",
        dailyDone: "Today's puzzle is already solved"
      },
      common: {
        ok: 'OK',
        cancel: 'Cancel',
        close: 'Close',
        back: 'Back'
      }
    }
  };

  var current = 'ko';

  function pick(lang) {
    return dict[lang] ? lang : 'ko';
  }

  function get(path, params) {
    var parts = path.split('.');
    var node = dict[current];
    for (var i = 0; i < parts.length; i++) {
      if (node == null) return path;
      node = node[parts[i]];
    }
    if (node == null) {
      // fall back to Korean, then the key itself
      node = dict.ko;
      for (var j = 0; j < parts.length; j++) {
        if (node == null) break;
        node = node[parts[j]];
      }
    }
    if (typeof node !== 'string') return path;
    if (params) {
      node = node.replace(/\{(\w+)\}/g, function (m, k) {
        return params[k] != null ? params[k] : m;
      });
    }
    return node;
  }

  function setLang(lang) {
    current = pick(lang);
    global.document.documentElement.lang = current;
    global.document.documentElement.setAttribute('data-lang', current);
    return current;
  }

  function detect() {
    var nav = (navigator.language || 'ko').toLowerCase();
    return nav.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  global.WoofleI18n = {
    get: get,
    setLang: setLang,
    lang: function () { return current; },
    detect: detect,
    dict: dict
  };
})(window);
