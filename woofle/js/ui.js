/* Woofle — screens, game loop, sheets. */
(function (global) {
  'use strict';

  var I = global.WoofleI18n;
  var S = global.WoofleStore;
  var E = global.WoofleEngine;
  var A = global.WoofleAudio;
  var Ads = global.WoofleAds;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var SKINS = [
    { key: 'classic', need: 0 },
    { key: 'detective', need: 8 },
    { key: 'glasses', need: 18 },
    { key: 'hood', need: 30 },
    { key: 'scarf', need: 44 },
    { key: 'noir', need: 60 },
    { key: 'raincoat', need: 78 },
    { key: 'cushion', need: 98 }
  ];

  var HINT_COST = 30;
  var TREAT_NEED = 3;      // 연속 정답 3마리 = 간식
  var TREAT_COINS = 15;    // 간식 보너스 코인
  var data = null;
  var stages = [];
  var byId = {};
  var screen = 'home';
  var lastScreen = 'home';
  var mapChapter = 0;
  var game = null;
  var saveTimer = null;
  var boardRO = null;

  /* ---------------------------------------------------------------- helpers */

  function t(path, params) { return I.get(path, params); }

  function starSVG(on) {
    return '<svg class="' + (on ? 'on' : '') + '" viewBox="0 0 24 24"><use href="#i-star"/></svg>';
  }

  function starPending(on) {
    return '<svg class="pending' + (on ? ' on' : '') + '" viewBox="0 0 24 24"><use href="#i-star"/></svg>';
  }

  function heartsHTML(n, max) {
    var out = '';
    for (var i = 0; i < max; i++) out += '<svg class="' + (i < n ? '' : 'off') + '" viewBox="0 0 24 24"><use href="#i-heart"/></svg>';
    return out;
  }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }

  function monthLabel(d) {
    return I.lang() === 'ko' ? (d.getMonth() + 1) + '월' : d.toLocaleString('en', { month: 'short' });
  }

  function chapterName(key) { return t('home.chapter.' + key); }

  function stageOrderIndex(id) {
    for (var i = 0; i < stages.length; i++) if (stages[i].id === id) return i;
    return -1;
  }

  function stageUnlocked(id) {
    var i = stageOrderIndex(id);
    if (i < 0) return false;
    if (i === 0) return true;
    return S.stars(stages[i - 1].id) > 0;
  }

  function currentStage() {
    var resume = S.get().resume;
    if (resume && byId[resume.id] && !S.stars(resume.id) && stageUnlocked(resume.id)) return byId[resume.id];
    for (var i = 0; i < stages.length; i++) {
      if (S.stars(stages[i].id) === 0) return stages[i];
    }
    var resume2 = S.get().resume;
    if (resume2 && byId[resume2.id]) return byId[resume2.id];
    return stages[stages.length - 1];
  }

  function stageLabel(st) {
    return t('home.stage', { n: +st.id.split('-')[1] });
  }

  function totalStarsPossible() { return stages.length * 3; }

  /* ---------------------------------------------------------------- boot */

  function boot() {
    var st = S.get();
    I.setLang(st.lang || I.detect());
    A.setEnabled(st.sound === true);       // v4: 효과음 기본 OFF
    A.setBgm(st.bgm !== false);            // v4: BGM 기본 ON (첫 터치에서 재생)
    A.preload();

    fetch('assets/data/puzzles.json', { cache: 'force-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('puzzle data ' + r.status);
        return r.json();
      })
      .then(function (json) {
        data = json;
        buildIndex();
        renderHome();
        renderSettings();
        bindGlobal();
        show('home', true);
        if (boardRO && 'ResizeObserver' in global) {
          // set up once the board exists
        }
      })
      .catch(function (err) {
        $('#heroStage').textContent = '데이터를 불러오지 못했어요';
        console.error(err);
      });
  }

  function buildIndex() {
    stages = data.stages.map(function (s) {
      return {
        id: s.id,
        size: s.size,
        regionsFlat: s.regions,
        regions: E.decode(s.size, s.regions),
        solution: s.solution,
        logic: !!s.logic,
        chapter: E.chapterOf(s.size)
      };
    });
    byId = {};
    stages.forEach(function (s) { byId[s.id] = s; });
  }

  /* ---------------------------------------------------------------- router */

  function show(name, instant) {
    if (name === screen && !instant) return;
    var from = $('.screen.active');
    var next = $('[data-screen="' + name + '"]');
    if (!next) return;
    if (from && !instant) {
      from.classList.add('leaving');
      setTimeout(function () { from.classList.remove('leaving', 'active'); }, 160);
    } else if (from) {
      from.classList.remove('active');
    }
    lastScreen = screen;
    screen = name;
    next.classList.add('active');
    if (name === 'home') renderHome();
    else if (name === 'map') renderMap();
    else if (name === 'collection') renderCollection();
    else if (name === 'settings') renderSettings();
  }

  function goBack() {
    if (screen === 'game') return askLeave();
    if (screen === 'map' || screen === 'collection' || screen === 'settings') {
      show(lastScreen === 'game' ? 'home' : 'home');
      return;
    }
    show('home');
  }

  /* ---------------------------------------------------------------- home */

  function renderHome() {
    var st = S.get();
    var cur = currentStage();
    var solved = S.solvedCount();
    $('#heroEyebrow').textContent = t('home.progress', { done: solved, total: stages.length });
    $('#heroStage').textContent = stageLabel(cur);
    $('#heroSub').textContent = chapterName(cur.chapter) + ' · ' + cur.size + '×' + cur.size;
    $('#heroDog').src = 'assets/img/cut-' + (st.skin || 'classic') + '.png';
    $('#heroBtnLabel').textContent = solved === 0 && !(st.resume && byId[st.resume.id]) ? t('home.start') : t('home.continue');

    var now = new Date();
    $('#dailyDay').textContent = now.getDate();
    $('#dailyMon').textContent = monthLabel(now);
    var today = S.todayKey(now);
    var rec = S.dailyRecord(today);
    var puzzle = data.daily[today];
    var card = $('#dailyCard');
    card.classList.toggle('done', !!rec);
    $('#dailySub').textContent = rec
      ? t('home.dailyDone', { streak: st.streak.count || 1 })
      : (puzzle ? t('home.dailySub', { date: now.getMonth() + 1 + '/' + now.getDate(), size: puzzle.size }) : t('home.dailyNew'));

    // chapters
    var list = $('#chapterList');
    list.innerHTML = '<span class="eyebrow">' + t('home.chapters') + '</span>';
    data.chapters.forEach(function (ch, idx) {
      var inChapter = stages.filter(function (s) { return s.chapter === ch.key; });
      var done = inChapter.filter(function (s) { return S.stars(s.id) > 0; }).length;
      var stars = inChapter.reduce(function (a, s) { return a + S.stars(s.id); }, 0);
      var max = inChapter.length * 3;
      var unlocked = inChapter.length && stageUnlocked(inChapter[0].id);
      var row = document.createElement('button');
      row.className = 'chapter-row' + (unlocked ? '' : ' locked');
      row.innerHTML =
        '<span class="dot" style="background:' + chapterColor(idx) + '">' + (idx + 1) + '</span>' +
        '<span class="meta"><b>' + chapterName(ch.key) + '</b><span>' + t('home.chapterDesc.' + ch.key) + '</span></span>' +
        '<span class="pill" style="font-size:11px;padding:4px 8px"><svg viewBox="0 0 24 24"><use href="#i-star"/></svg>' + stars + '/' + max + '</span>' +
        '<span class="bar"><i style="width:' + Math.round((done / inChapter.length) * 100) + '%"></i></span>';
      row.addEventListener('click', function () {
        if (!unlocked) return toast(t('toast.locked'));
        mapChapter = idx;
        show('map');
        A.play('ui');
      });
      list.appendChild(row);
    });

    // flag on the language button
    var use = $('.lang-btn .flag use');
    if (use) use.setAttribute('href', I.lang() === 'ko' ? '#i-flag-kr' : '#i-flag-us');
    $('.lang-btn .lang-label').textContent = I.lang() === 'ko' ? 'KO' : 'EN';

    renderBgmBtn();

    // brand subtitle uses the current language
    $('.brand p').textContent = t('app.tagline');
    $('.brand small').textContent = I.lang() === 'ko' ? '우플' : '';
    $('.brand small').style.display = I.lang() === 'ko' ? '' : 'none';
    $$('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
  }

  function chapterColor(i) {
    return ['#e49a72', '#6fbfa8', '#9a86d4', '#d8a54a'][i % 4];
  }

  /* ---------------------------------------------------------------- map */

  function renderMap() {
    var ch = data.chapters[mapChapter];
    var inChapter = stages.filter(function (s) { return s.chapter === ch.key; });
    $('#mapTitle').textContent = chapterName(ch.key);
    $('#mapSub').textContent = ch.size + '×' + ch.size + ' · ' + inChapter.length + (I.lang() === 'ko' ? ' 스테이지' : ' stages');
    var stars = inChapter.reduce(function (a, s) { return a + S.stars(s.id); }, 0);
    $('#mapStars').querySelector('span').textContent = stars + '/' + (inChapter.length * 3);

    var grid = $('#stageGrid');
    grid.style.gridTemplateColumns = 'repeat(' + Math.min(4, inChapter.length) + ', 1fr)';
    grid.innerHTML = '';
    inChapter.forEach(function (st, i) {
      var unlocked = stageUnlocked(st.id);
      var got = S.stars(st.id);
      var cur = currentStage() && currentStage().id === st.id;
      var b = document.createElement('button');
      b.className = 'stage-btn' + (unlocked ? '' : ' locked') + (cur && unlocked ? ' current' : '');
      b.innerHTML =
        (unlocked
          ? '<span class="num">' + (i + 1) + '</span>'
          : '<svg width="16" height="16" style="opacity:.6"><use href="#i-lock"/></svg>') +
        '<span class="stars">' + starSVG(got > 0) + starSVG(got > 1) + starSVG(got > 2) + '</span>';
      b.addEventListener('click', function () {
        if (!unlocked) return toast(t('toast.locked'));
        A.play('tap');
        startStage(st.id);
      });
      grid.appendChild(b);
    });
  }

  /* ---------------------------------------------------------------- audio/ads */

  function buzz(pattern) {
    if (S.get().haptics === false) return;
    A.vibrate(pattern);
  }

  function playTap() { A.play('tap', { volume: 0.5 }); }
  function playMark() { A.play('mark', { volume: 0.35, throttle: 55 }); }
  function playPlace() { A.play('place', { volume: 0.55 }); }

  Ads.setDemoPlayer(function (purpose) {
    return new Promise(function (resolve) {
      var settled = false;
      var finish = function (ok) {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      var secs = 2;
      openSheet(
        '<div class="ad-box"><span class="wave"></span><b>' + t('ad.title') + '</b><span>' + t('ad.demo') + '</span></div>' +
        '<p id="adCount" style="margin-top:6px">' + t('ad.countdown', { n: secs }) + '</p>' +
        '<div class="actions"><button class="btn primary wide" data-sheet="claim" disabled>' + t('ad.claim') + '</button></div>',
        function (sheet) {
          var left = secs;
          var btn = sheet.querySelector('[data-sheet="claim"]');
          var txt = sheet.querySelector('#adCount');
          var iv = setInterval(function () {
            left--;
            if (left > 0) {
              txt.textContent = t('ad.countdown', { n: left });
            } else {
              clearInterval(iv);
              txt.textContent = t('ad.countdown', { n: 0 });
              btn.removeAttribute('disabled');
              A.play('unlock', { volume: 0.4 });
            }
          }, 1000);
          btn.addEventListener('click', function () {
            finish(true);
            closeSheet();
          });
          sheet._timer = iv;
        },
        function () { finish(false); }
      );
    });
  });

  /* ---------------------------------------------------------------- game */

  function startStage(id) {
    var st = byId[id];
    if (!st) return;
    var resume = S.get().resume;
    var restore = resume && resume.id === id ? resume : null;
    game = {
      id: id,
      stage: st,
      daily: false,
      size: st.size,
      regions: st.regions,
      solution: st.solution,
      dogs: new Array(st.size).fill(-1),
      marks: {},
      hearts: 3,
      maxHearts: 3,
      mistakes: 0,
      mode: 'mark',
      finished: false,
      hintCell: null,
      drag: null,
      lastTap: null,
      streak: 0,
      treats: 0,
      startedAt: Date.now()
    };
    if (restore && restore.dogs && restore.dogs.length === st.size) {
      game.dogs = restore.dogs.slice();
      game.marks = restore.marks || {};
      game.hearts = Math.max(1, restore.hearts || 3);
      game.mistakes = restore.mistakes || 0;
      game.startedAt = Date.now();   // 이어하기는 시간 보너스 새로 시작
    }
    var banner = $('#treatBanner');
    if (banner) banner.classList.remove('show');
    $('#gameTitle').textContent = stageLabel(st);
    $('#gameSub').textContent = chapterName(st.chapter) + ' · ' + st.size + '×' + st.size;
    setHintStrip('');
    $('#trayLabel').textContent = 'STAGE ' + (+id.split('-')[1]) + ' · ' + st.size + '×' + st.size;
    buildBoard();
    syncHud();
    show('game');
    A.play('ui', { volume: 0.4 });
    if (!S.get().tutorialSeen) setTimeout(openTutorial, 320);
    else if (!restore) setHintStrip(t('game.tapMark'));
  }

  function startDaily() {
    var today = S.todayKey();
    var pz = data.daily[today];
    if (!pz) return toast(t('toast.dailyMissing'));
    var rec = S.dailyRecord(today);
    if (rec) return toast(t('toast.dailyDone'));
    game = {
      id: 'daily-' + today,
      stage: { id: 'daily', size: pz.size, regions: E.decode(pz.size, pz.regions), solution: pz.solution, chapter: E.chapterOf(pz.size) },
      daily: true,
      dailyKey: today,
      size: pz.size,
      regions: E.decode(pz.size, pz.regions),
      solution: pz.solution,
      dogs: new Array(pz.size).fill(-1),
      marks: {},
      hearts: 3,
      maxHearts: 3,
      mistakes: 0,
      mode: 'mark',
      finished: false,
      hintCell: null,
      drag: null,
      lastTap: null,
      streak: 0,
      treats: 0,
      startedAt: Date.now()
    };
    var banner0 = $('#treatBanner');
    if (banner0) banner0.classList.remove('show');
    $('#gameTitle').textContent = t('game.dailyLabel');
    $('#gameSub').textContent = new Date().getMonth() + 1 + '/' + new Date().getDate() + ' · ' + pz.size + '×' + pz.size;
    $('#trayLabel').textContent = 'DAILY · ' + pz.size + '×' + pz.size;
    buildBoard();
    syncHud();
    show('game');
    A.play('ui', { volume: 0.4 });
  }

  function buildBoard() {
    var size = game.size;
    var board = $('#board');
    board.innerHTML = '';
    board.style.gridTemplateColumns = 'repeat(' + size + ', 1fr)';
    var frag = document.createDocumentFragment();
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        var cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.style.setProperty('--cell', 'var(--c' + (game.regions[r][c] + 1) + ')');
        var mark = document.createElement('span');
        mark.className = 'mark';
        cell.appendChild(mark);
        frag.appendChild(cell);
      }
    }
    board.appendChild(frag);
    layoutBoard();
    renderBoard();
    if (!board._bound) {
      board.addEventListener('pointerdown', onPointerDown);
      board.addEventListener('pointermove', onPointerMove);
      board.addEventListener('pointerup', onPointerUp);
      board.addEventListener('pointercancel', onPointerUp);
      board.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      board._bound = true;
    }
    if ('ResizeObserver' in global && !boardRO) {
      boardRO = new ResizeObserver(function () { layoutBoard(); });
      boardRO.observe($('#boardArea'));
    }
  }

  function layoutBoard() {
    if (!game) return;
    var area = $('#boardArea');
    var shell = $('#boardShell');
    var w = area.clientWidth - 18;   // tray padding + border
    var h = area.clientHeight - 134 - 66; // tray chrome(간식 게이지 포함) + toolbar
    var pad = 12 + 2;                // shell padding + border
    var avail = Math.min(w, h) - pad;
    var size = Math.max(180, Math.min(360, Math.floor(avail)));
    var board = $('#board');
    board.style.width = size + 'px';
    board.style.height = size + 'px';
    shell.style.width = size + pad + 'px';
    shell.style.height = size + pad + 'px';
    var gap = size > 330 ? 5 : 4;
    board.style.setProperty('--gap', gap + 'px');
    board.style.setProperty('--radius', Math.round(size / game.size / 3.4) + 'px');
    // X 표시는 칸 크기에 맞춰 두께를 조절한다(작은 8×8 칸에서 뭉개지지 않게).
    var cellPx = (size - gap * (game.size - 1)) / game.size;
    board.style.setProperty('--markw', Math.min(3.8, Math.max(2.6, cellPx * 0.06)).toFixed(2) + 'px');
  }

  function cellEl(r, c) {
    return $('#board').children[r * game.size + c];
  }

  function autoForbidden() {
    return E.forbidden(game.size, game.regions, game.dogs);
  }

  function renderBoard() {
    if (!game) return;
    var size = game.size;
    var forbid = S.get().autoX !== false ? autoForbidden() : {};
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        var el = cellEl(r, c);
        if (!el) continue;
        var k = E.key(r, c);
        var hasDog = game.dogs[r] === c;
        el.classList.toggle('manual-x', !!game.marks[k] && !hasDog);
        el.classList.toggle('auto-x', !hasDog && !game.marks[k] && !!forbid[k]);
        el.classList.toggle('hint-cell', !!game.hintCell && game.hintCell.r === r && game.hintCell.c === c);
        var img = el.querySelector('.dog');
        if (hasDog && !img) {
          img = document.createElement('img');
          img.className = 'dog';
          img.alt = '';
          img.src = 'assets/img/token-' + (S.get().skin || 'classic') + '.png';
          el.appendChild(img);
        } else if (!hasDog && img) {
          img.parentNode.removeChild(img);
        }
      }
    }
    syncHud();
    scheduleSave();
  }

  function syncHud() {
    if (!game) return;
    var pips = '';
    for (var i = 0; i < game.size; i++) {
      pips += '<svg class="' + (game.dogs[i] >= 0 ? 'on' : '') + '" viewBox="0 0 24 24"><use href="#i-dog"/></svg>';
    }
    $('#pawPips').innerHTML = pips;
    $('#hearts').innerHTML = heartsHTML(game.hearts, game.maxHearts);
    $('#coinCount').textContent = S.get().coins;
    $$('#modeSwitch button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.mode === game.mode);
    });
    renderTreat();
  }

  function renderTreat() {
    var bar = $('#treatBar');
    if (!bar) return;
    var n = game ? Math.max(0, Math.min(TREAT_NEED, game.streak)) : 0;
    $$('#treatBar .tb-slot').forEach(function (el, i) {
      el.classList.toggle('on', i < n);
    });
    bar.setAttribute('aria-label', t('game.treatAria') + ' ' + n + '/' + TREAT_NEED);
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    if (!game || game.daily || game.finished) return;
    saveTimer = setTimeout(function () {
      S.setResume({
        id: game.id,
        dogs: game.dogs.slice(),
        marks: game.marks,
        hearts: game.hearts,
        mistakes: game.mistakes
      });
    }, 250);
  }

  /* ------------------------------------------------------------ pointer */

  function cellFromPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el) return null;
    var cell = el.closest ? el.closest('.cell') : null;
    if (!cell || !cell.dataset || cell.dataset.r == null) return null;
    if (cell.parentNode !== $('#board')) return null;
    return cell;
  }

  function onPointerDown(ev) {
    if (!game || game.finished) return;
    var cell = cellFromPoint(ev.clientX, ev.clientY);
    if (!cell) return;
    ev.preventDefault();
    try { $('#board').setPointerCapture(ev.pointerId); } catch (e) {}
    var r = +cell.dataset.r, c = +cell.dataset.c;
    var k = E.key(r, c);
    var now = Date.now();

    // double tap in mark mode = place a retriever
    if (game.mode === 'mark' && game.lastTap && game.lastTap.key === k && now - game.lastTap.time < 340) {
      game.lastTap = null;
      if (game.dogs[r] !== c) {
        game.marks[k] = false;
        renderBoard();
        placeDog(r, c);
      }
      return;
    }

    game.lastTap = { key: k, time: now };

    if (game.mode === 'dog') {
      game.drag = { mode: 'dog', key: k };
      if (game.dogs[r] === c) removeDog(r, c);
      else placeDog(r, c);
      return;
    }

    var erasing = !!game.marks[k];
    game.drag = { mode: erasing ? 'erase' : 'paint', key: k, moved: false };
    paintCell(r, c, erasing ? 'erase' : 'paint');
  }

  function onPointerMove(ev) {
    if (!game || !game.drag || game.finished) return;
    if (game.drag.mode === 'dog') return;
    var cell = cellFromPoint(ev.clientX, ev.clientY);
    if (!cell) return;
    var k = cell.dataset.r + ',' + cell.dataset.c;
    if (k === game.drag.key) return;
    game.drag.key = k;
    game.drag.moved = true;
    paintCell(+cell.dataset.r, +cell.dataset.c, game.drag.mode);
  }

  function onPointerUp() {
    if (!game) return;
    game.drag = null;
  }

  function paintCell(r, c, mode) {
    if (game.dogs[r] === c) return;
    var k = E.key(r, c);
    if (mode === 'erase') {
      if (!game.marks[k]) return;
      delete game.marks[k];
    } else {
      if (game.marks[k]) return;
      game.marks[k] = true;
    }
    playMark();
    renderBoard();
  }

  function placeDog(r, c) {
    if (!game || game.finished) return;
    if (game.dogs[r] === c) return;
    var right = game.solution[r] === c;
    if (!right) {
      wrongShake(r, c);
      return;
    }
    var size = game.size;
    var autoX = S.get().autoX !== false;
    var beforeF = autoX ? E.forbidden(size, game.regions, game.dogs) : {};
    game.dogs[r] = c;
    delete game.marks[E.key(r, c)];
    game.hintCell = null;

    // 🦴 퍼펙트 스트릭: 정답을 연속 3마리 맞히면 간식 보너스 (스포일러 0%)
    game.streak = Math.min(TREAT_NEED, game.streak + 1);
    var served = game.streak >= TREAT_NEED && !game.treatPending;

    playPlace();
    buzz(12);
    renderBoard();
    setHintStrip('');

    var afterF = autoX ? E.forbidden(size, game.regions, game.dogs) : {};
    var el = cellEl(r, c);
    if (el) burst(el, { count: 7, spread: el.offsetWidth * 0.62, size: 10 });
    scanUnits(r, c);
    if (autoX) settledCells(r, c, beforeF, afterF);

    if (served) {
      // 게이지가 3칸 다 찬 모습을 잠깐 보여 준 뒤 간식 타임
      game.treatPending = true;
      setTimeout(function () {
        if (!game) return;
        serveTreat();                       // 게이지는 3칸 그대로 둔 채 축하 연출
        setTimeout(function () {
          if (!game) return;
          game.streak = 0;
          game.treatPending = false;
          renderTreat();
        }, 800);
      }, 320);
    }

    if (E.solved(game.size, game.dogs) && E.valid(game.size, game.regions, game.dogs)) {
      finishWin();
    }
  }

  /* ------------------------------------------------ hand-feel FX helpers */

  function rectIn(el) {
    var shell = $('#boardShell');
    if (!shell) return null;
    var a = el.getBoundingClientRect();
    var b = shell.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }

  function burst(el, opts) {
    var fx = $('#fx');
    if (!fx || !el) return;
    opts = opts || {};
    var b = rectIn(el);
    if (!b) return;
    var n = opts.count || 7;
    var kinds = ['paw', 'star', 'heart', 'star', 'paw', 'star', 'bone'];
    for (var i = 0; i < n; i++) {
      var kind = opts.kind || kinds[i % kinds.length];
      var p = document.createElement('span');
      var size = Math.round((opts.size || 10) * (0.7 + Math.random() * 0.7));
      p.className = 'p ' + kind;
      p.style.width = size + 'px';
      p.style.height = size + 'px';
      var cx = b.x + b.w / 2 - size / 2;
      var cy = b.y + b.h / 2 - size / 2;
      var ang = (Math.PI * 2 * i) / n + (Math.random() * 0.7 - 0.35);
      var dist = (opts.spread || 34) * (0.5 + Math.random() * 0.8);
      p.style.setProperty('--x', cx.toFixed(1) + 'px');
      p.style.setProperty('--y', cy.toFixed(1) + 'px');
      p.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      p.style.setProperty('--dy', (Math.sin(ang) * dist - b.h * 0.16).toFixed(1) + 'px');
      p.style.setProperty('--s', (0.7 + Math.random() * 0.5).toFixed(2));
      p.style.setProperty('--rot', Math.round(-170 + Math.random() * 340) + 'deg');
      p.innerHTML = '<svg viewBox="0 0 24 24"><use href="#i-' + kind + '"/></svg>';
      fx.appendChild(p);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 840);
      })(p);
    }
  }

  /** 완성된 행·열을 금빛 밴드로 한 번 훑는다 */
  function scanUnits(r, c) {
    var fx = $('#fx');
    var size = game.size;
    var rowA = cellEl(r, 0), rowB = cellEl(r, size - 1);
    var colA = cellEl(0, c), colB = cellEl(size - 1, c);
    var ra, rb, ca, cb;
    if (rowA && rowB) {
      ra = rectIn(rowA); rb = rectIn(rowB);
      if (ra && rb) {
        var band = document.createElement('div');
        band.className = 'scan r';
        band.style.left = ra.x + 'px';
        band.style.top = ra.y + 'px';
        band.style.width = (rb.x + rb.w - ra.x) + 'px';
        band.style.height = ra.h + 'px';
        band.style.setProperty('--ox', (((c + 0.5) / size) * 100).toFixed(1) + '%');
        fx.appendChild(band);
        setTimeout(function () { if (band.parentNode) band.parentNode.removeChild(band); }, 640);
      }
    }
    if (colA && colB) {
      ca = rectIn(colA); cb = rectIn(colB);
      if (ca && cb) {
        var band2 = document.createElement('div');
        band2.className = 'scan c';
        band2.style.left = ca.x + 'px';
        band2.style.top = ca.y + 'px';
        band2.style.width = ca.w + 'px';
        band2.style.height = (cb.y + cb.h - ca.y) + 'px';
        band2.style.setProperty('--oy', (((r + 0.5) / size) * 100).toFixed(1) + '%');
        fx.appendChild(band2);
        setTimeout(function () { if (band2.parentNode) band2.parentNode.removeChild(band2); }, 640);
      }
    }
  }

  /** 방금 확정된(자동 X가 새로 생긴) 칸을 가까운 순서로 차례로 반짝 */
  function settledCells(r, c, beforeF, afterF) {
    var size = game.size;
    var list = [];
    for (var rr = 0; rr < size; rr++) {
      for (var cc = 0; cc < size; cc++) {
        if (game.dogs[rr] === cc) continue;
        var k = E.key(rr, cc);
        if (afterF[k] && !beforeF[k]) {
          list.push({ r: rr, c: cc, d: Math.abs(rr - r) + Math.abs(cc - c) });
        }
      }
    }
    list.sort(function (a, b) { return a.d - b.d; });
    list.forEach(function (it, i) {
      var el = cellEl(it.r, it.c);
      if (!el) return;
      setTimeout(function () {
        if (!game) return;
        el.classList.remove('settled');
        void el.offsetWidth;
        el.classList.add('settled');
        setTimeout(function () { el.classList.remove('settled'); }, 700);
      }, i * 26);
    });
    // 구역이 한 번에 여러 칸 정리되면 구역 테두리도 금빛으로
    if (list.length >= 2) {
      var reg = game.regions[r][c];
      for (var a = 0; a < size; a++) {
        for (var b = 0; b < size; b++) {
          if (game.regions[a][b] !== reg) continue;
          var cell = cellEl(a, b);
          if (!cell) continue;
          cell.classList.remove('reg-done');
          void cell.offsetWidth;
          cell.classList.add('reg-done');
          (function (node) { setTimeout(function () { node.classList.remove('reg-done'); }, 950); })(cell);
        }
      }
    }
  }

  function fmtTime(sec) {
    var m = Math.floor(sec / 60);
    var s2 = sec % 60;
    return m + ':' + (s2 < 10 ? '0' + s2 : s2);
  }

  /** 🦴 간식 타임 — 게이지가 다 차면 +15 코인 */
  function serveTreat() {
    if (!game) return;
    game.treats++;
    S.addCoins(TREAT_COINS);
    var bar = $('#treatBar');
    if (bar) {
      bar.classList.remove('ring');
      void bar.offsetWidth;
      bar.classList.add('ring');
    }
    var coins = $('#coinCount');
    if (coins) {
      coins.textContent = S.get().coins;
      var pill = coins.closest('.coin-pill') || coins.parentNode;
      if (pill && pill.classList) {
        pill.classList.remove('bump');
        void pill.offsetWidth;
        pill.classList.add('bump');
        setTimeout(function () { pill.classList.remove('bump'); }, 620);
      }
    }
    var banner = $('#treatBanner');
    var bcoin = $('#treatBannerCoin');
    if (bcoin) bcoin.textContent = '+' + TREAT_COINS;
    if (banner) {
      banner.classList.add('show');
      clearTimeout(banner._t);
      banner._t = setTimeout(function () { banner.classList.remove('show'); }, 1600);
    }
    burst(bar || $('#boardShell'), { kind: 'bone', count: 8, spread: 52, size: 13 });
    burst(bar || $('#boardShell'), { kind: 'star', count: 6, spread: 70, size: 9 });
    A.play('coin', { volume: 0.5 });
    buzz([10, 26, 10]);
  }

  function removeDog(r, c) {
    if (game.dogs[r] !== c) return;
    game.dogs[r] = -1;
    A.play('pop', { volume: 0.4 });
    renderBoard();
  }

  function wrongShake(r, c) {
    var el = cellEl(r, c);
    if (el) {
      el.classList.add('wrong');
      setTimeout(function () { el.classList.remove('wrong'); }, 460);
    }
    var shell = $('#boardShell');
    if (shell) {
      shell.classList.remove('shake');
      void shell.offsetWidth;
      shell.classList.add('shake');
      setTimeout(function () { shell.classList.remove('shake'); }, 470);
    }
    var flash = $('#boardFlash');
    if (flash) {
      flash.classList.remove('on');
      void flash.offsetWidth;
      flash.classList.add('on');
    }
    game.streak = 0;                    // 한 번 틀리면 간식 게이지는 처음부터
    game.hearts = Math.max(0, game.hearts - 1);
    game.mistakes++;
    A.play('wrong', { volume: 0.5 });
    buzz([30, 40, 30]);
    var heartEls = $$('#hearts svg');
    var idx = game.hearts;
    if (heartEls[idx]) heartEls[idx].classList.add('hit');
    setTimeout(syncHud, 320);
    if (game.hearts <= 0) setTimeout(openGameOver, 620);
  }

  /* ------------------------------------------------------------ finish */

  function finishWin() {
    if (!game || game.finished) return;
    game.finished = true;
    var stars = Math.max(1, Math.min(3, game.hearts));
    var firstClear = !game.daily && S.stars(game.id) === 0;
    var base = 10 + stars * 5;
    var first = firstClear ? 15 : 0;
    var perfect = game.mistakes === 0 ? 10 : 0;          // 정확도 보너스
    var elapsed = Math.max(0, Math.round((Date.now() - (game.startedAt || Date.now())) / 1000));
    var par = Math.round(game.size * game.size * 1.75);  // 5×5 ≈ 44초, 8×8 ≈ 112초
    var speed = elapsed <= par ? 5 : 0;                  // 타임 보너스
    var coins = base + first + perfect + speed;
    var meta = { base: base, first: first, perfect: perfect, speed: speed, elapsed: elapsed, treats: game.treats || 0 };
    S.addCoins(coins);
    if (game.daily) {
      S.setDaily(game.dailyKey, stars);
    } else {
      S.setStars(game.id, stars);
      S.setResume(null);
    }
    confetti();
    A.play('win', { volume: 0.7 });
    buzz([12, 30, 12, 30, 24]);
    $$('#board .dog').forEach(function (img, i) {
      var el = img.parentNode;
      el.style.animationDelay = (i * 45) + 'ms';
      el.classList.add('win-pop');
    });
    setHintStrip('<strong>' + t('win.perfect') + '</strong>');
    setTimeout(function () { openWin(stars, coins, firstClear, meta); }, 720);
  }

  function confetti() {
    var area = $('#boardArea');
    var box = document.createElement('div');
    box.className = 'confetti';
    var colors = ['#f6a08c', '#8fd3c1', '#b7a8e8', '#f4d97a', '#8fbee8', '#f3b98a'];
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('i');
      s.style.left = (5 + Math.random() * 90) + '%';
      s.style.top = (Math.random() * 20) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.35) + 's';
      s.style.animationDuration = (1.1 + Math.random() * 0.7) + 's';
      box.appendChild(s);
    }
    area.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 2200);
  }

  /* ------------------------------------------------------------ sheets */

  function openSheet(html, onMount, onClose, opts) {
    var veil = $('#veil');
    var closable = !opts || opts.closable !== false;
    veil.innerHTML = '<div class="sheet">' + (closable ? '<button class="close-x" data-sheet="close">✕</button>' : '') + html + '</div>';
    void veil.offsetHeight;
    requestAnimationFrame(function () { veil.classList.add('show'); });
    veil._onClose = onClose || null;
    A.duck(true);
    var sheet = veil.querySelector('.sheet');
    if (onMount) onMount(sheet);
    veil.onclick = function (ev) {
      var action = ev.target.closest('[data-sheet]');
      if (action) {
        var a = action.dataset.sheet;
        if (a === 'close') closeSheet();
        return;
      }
      if (ev.target === veil && closable) closeSheet();
    };
  }

  function closeSheet() {
    var veil = $('#veil');
    var sheet = veil.querySelector('.sheet');
    if (sheet && sheet._timer) clearInterval(sheet._timer);
    veil.classList.remove('show');
    veil.innerHTML = '';
    var cb = veil._onClose;
    veil._onClose = null;
    veil.onclick = null;
    A.duck(false);
    if (cb) cb();
  }

  function bonusChip(icon, label, gold) {
    return '<span class="bonus-chip' + (gold ? ' gold' : '') + '">' +
      '<svg viewBox="0 0 24 24"><use href="#i-' + icon + '"/></svg>' + label + '</span>';
  }

  function openWin(stars, coins, firstClear, meta) {
    var st = game.stage;
    var next = null;
    if (!game.daily) {
      var idx = stageOrderIndex(game.id);
      next = idx >= 0 && idx + 1 < stages.length ? stages[idx + 1] : null;
    }
    var starHTML = '';
    for (var i = 0; i < 3; i++) starHTML += starPending(false);

    var body =
      '<img class="art" src="assets/img/avatar-' + (S.get().skin || 'classic') + '.png" alt="" />' +
      '<h2>' + t('win.title') + '</h2>' +
      '<p>' + (stars === 3 ? t('win.perfect') + ' ' : '') + t('win.sub', { n: st.size }) + '</p>' +
      '<div class="star-row">' + starHTML + '</div>' +
      '<span class="reward-chip"><svg viewBox="0 0 24 24"><use href="#i-coin"/></svg>' + t('win.coins', { n: coins }) + '</span>' +
      (meta
        ? '<div class="bonus-row">' +
            bonusChip('coin', t('win.base') + ' +' + meta.base, false) +
            (meta.first ? bonusChip('coin', t('win.firstBonus') + ' +' + meta.first, true) : '') +
            (meta.perfect ? bonusChip('star', t('win.perfectBonus') + ' +' + meta.perfect, true) : '') +
            (meta.speed ? bonusChip('play', t('win.speedBonus') + ' +' + meta.speed, true) : '') +
            (meta.treats ? bonusChip('bone', t('win.treatBonus', { n: meta.treats }), false) : '') +
          '</div>' +
          '<span class="win-time">' + t('game.time', { time: fmtTime(meta.elapsed) }) + '</span>'
        : '') +
      '<div class="actions">' +
      (game.daily
        ? '<button class="btn primary wide" data-sheet="home">' + t('win.home') + '</button>'
        : (next
          ? '<button class="btn primary wide" data-sheet="next">' + t('win.next') + '</button>'
          : '<button class="btn primary wide" data-sheet="home">' + t('win.home') + '</button>')) +
      '<div class="row-actions">' +
      '<button class="btn ghost" data-sheet="replay">' + t('win.replay') + '</button>' +
      '<button class="btn ghost" data-sheet="home">' + t('win.home') + '</button>' +
      '</div></div>';

    openSheet(body, function (sheet) {
      // pop the stars in one after another
      var els = Array.prototype.slice.call(sheet.querySelectorAll('.star-row svg'));
      els.forEach(function (el, i) {
        setTimeout(function () {
          el.classList.remove('pending');
          if (i < stars) {
            el.classList.add('on');
            A.play('coin', { volume: 0.35 });
          }
        }, 260 + i * 200);
      });
      sheet.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-sheet]');
        if (!btn) return;
        var a = btn.dataset.sheet;
        if (a === 'close') return;
        if (a === 'next' && next) {
          closeSheet();
          startStage(next.id);
        } else if (a === 'replay') {
          closeSheet();
          startStage(game.id);
        } else if (a === 'home') {
          closeSheet();
          show('home');
        }
      });
    });
  }

  function openGameOver() {
    if (!game) return;
    var body =
      '<img class="art" src="assets/img/avatar-' + (S.get().skin || 'classic') + '.png" alt="" style="filter:grayscale(.3) brightness(1.02)" />' +
      '<h2>' + t('over.title') + '</h2>' +
      '<p>' + t('over.sub') + '</p>' +
      '<div class="actions">' +
      '<button class="btn primary wide" data-sheet="refill">' + t('over.refill') + '</button>' +
      '<div class="row-actions">' +
      '<button class="btn ghost" data-sheet="retry">' + t('over.retry') + '</button>' +
      '<button class="btn ghost" data-sheet="home">' + t('over.home') + '</button>' +
      '</div></div>';
    openSheet(body, function (sheet) {
      sheet.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-sheet]');
        if (!btn) return;
        var a = btn.dataset.sheet;
        if (a === 'refill') {
          closeSheet();
          Ads.showRewarded('hearts').then(function (res) {
            if (res.rewarded) {
              game.hearts = game.maxHearts;
              syncHud();
              toast(t('ad.heartReward'));
              A.play('unlock', { volume: 0.5 });
            }
          });
        } else if (a === 'retry') {
          closeSheet();
          restartStage();
        } else if (a === 'home') {
          closeSheet();
          S.setResume(null);
          show('home');
        }
      });
    }, null, { closable: false });
  }

  /* 힌트 안내줄: 기본 문구는 조용히, 힌트가 켜지면 골드 배지로 또렷하게 */
  function setHintStrip(html) {
    var strip = $('#hintStrip');
    if (!strip) return;
    strip.classList.remove('hint-active');
    strip.style.animation = '';
    strip.innerHTML = html || '';
  }

  function showHintStrip(msg) {
    var strip = $('#hintStrip');
    if (!strip) return;
    strip.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-hint"/></svg><span>' + msg + '</span>';
    strip.classList.add('hint-active');
    strip.style.animation = 'none';
    void strip.offsetWidth;          // 같은 힌트를 다시 받아도 등장 애니메이션이 재생되게
    strip.style.animation = '';
  }

  function openHint() {
    if (!game || game.finished) return;
    var coins = S.get().coins;
    var body =
      '<h2>' + t('game.hintTitle') + '</h2>' +
      '<p>' + (I.lang() === 'ko' ? '막혔을 때 확실한 칸을 알려 드려요.' : 'A certain cell, explained.') + '</p>' +
      '<div class="actions">' +
      '<button class="hint-option" data-sheet="ad"><svg class="ico" width="20" height="20" style="color:var(--wood)"><use href="#i-ad"/></svg><b>' + t('game.hintAd') + '</b><span>' + t('ad.demo') + '</span></button>' +
      '<button class="hint-option" data-sheet="coin" ' + (coins < HINT_COST ? 'disabled' : '') + '><svg class="ico" width="20" height="20"><use href="#i-coin"/></svg><b>' + t('game.hintCoin', { n: HINT_COST }) + '</b><span class="bal"><svg viewBox="0 0 24 24"><use href="#i-coin"/></svg>' + coins + '</span></button>' +
      '<button class="btn ghost wide" data-sheet="close">' + t('game.hintLater') + '</button>' +
      '</div>';
    openSheet(body, function (sheet) {
      sheet.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-sheet]');
        if (!btn) return;
        var a = btn.dataset.sheet;
        if (a === 'ad') {
          closeSheet();
          Ads.showRewarded('hint').then(function (res) { if (res.rewarded) giveHint(); });
        } else if (a === 'coin') {
          if (!S.spendCoins(HINT_COST)) return toast(t('toast.noCoins'));
          closeSheet();
          syncHud();
          giveHint();
        }
      });
    }, null, { closable: true });
  }

  function giveHint() {
    if (!game) return;
    // X 표시는 사용자의 추측이므로 힌트 계산에서 제외한다(배치된 리트리버는 항상 검증된 정답).
    var hint = E.findHint(game.size, game.regions, game.dogs, {});
    var msg;
    if (hint) {
      game.hintCell = { r: hint.r, c: hint.c };
      msg = t('game.hint' + hint.type.charAt(0).toUpperCase() + hint.type.slice(1), { n: hint.n });
    } else {
      // no logic single left: reveal one correct cell
      for (var r = 0; r < game.size; r++) {
        if (game.dogs[r] < 0) {
          game.hintCell = { r: r, c: game.solution[r] };
          msg = t('game.hintReveal');
          break;
        }
      }
      if (!msg) msg = t('game.hintNone');
    }
    if (game.hintCell) {
      // 힌트 칸에 X 표시가 남아 있으면 강조가 가려지므로 지운다.
      delete game.marks[E.key(game.hintCell.r, game.hintCell.c)];
    }
    showHintStrip(msg);
    A.play('hint', { volume: 0.5 });
    renderBoard();
    setTimeout(function () {
      if (game && game.hintCell) {
        game.hintCell = null;
        renderBoard();
        setHintStrip(game.mode === 'dog' ? t('game.tapDog') : '');
      }
    }, 9000);
  }

  function askLeave() {
    if (!game || game.finished) { show('home'); return; }
    openSheet(
      '<h2>' + t('game.restart') + '</h2>' +
      '<p>' + t('game.leaveAsk') + '</p>' +
      '<div class="row-actions" style="width:100%">' +
      '<button class="btn ghost" data-sheet="stay">' + t('game.resume') + '</button>' +
      '<button class="btn primary" data-sheet="leave">' + t('game.leave') + '</button>' +
      '</div>',
      function (sheet) {
        sheet.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-sheet]');
          if (!btn) return;
          if (btn.dataset.sheet === 'stay') closeSheet();
          if (btn.dataset.sheet === 'leave') {
            closeSheet();
            show('home');
          }
        });
      }
    );
  }

  function askRestart() {
    if (!game || game.finished) return;
    openSheet(
      '<h2>' + t('game.restart') + '</h2>' +
      '<p>' + t('game.restartAsk') + '</p>' +
      '<div class="row-actions" style="width:100%">' +
      '<button class="btn ghost" data-sheet="cancel">' + t('game.cancel') + '</button>' +
      '<button class="btn primary" data-sheet="yes">' + t('game.restartYes') + '</button>' +
      '</div>',
      function (sheet) {
        sheet.addEventListener('click', function (ev) {
          var btn = ev.target.closest('.btn');
          if (!btn) return;
          if (btn.dataset.sheet === 'cancel') closeSheet();
          if (btn.dataset.sheet === 'yes') {
            closeSheet();
            restartStage();
          }
        });
      }
    );
  }

  function restartStage() {
    if (!game) return;
    if (game.daily) startDaily();
    else startStage(game.id);
  }

  /* ------------------------------------------------------------ tutorial */

  var tutStep = 0;
  var TUT = [
    { title: 'tutorial.oneTitle', body: 'tutorial.oneBody', board: 'row' },
    { title: 'tutorial.regionTitle', body: 'tutorial.regionBody', board: 'region' },
    { title: 'tutorial.touchTitle', body: 'tutorial.touchBody', board: 'touch' },
    { title: 'tutorial.markTitle', body: 'tutorial.markBody', board: 'mark' }
  ];

  function miniBoard(kind) {
    var g = [[0, 0, 1, 1, 1], [0, 0, 0, 1, 1], [2, 2, 0, 0, 3], [2, 2, 2, 3, 3], [2, 4, 4, 4, 3]];
    var colors = ['#f6a08c', '#8fd3c1', '#b7a8e8', '#f4d97a', '#8fbee8'];
    var out = '<div class="mini-board" style="grid-template-columns:repeat(5,1fr)">';
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 5; c++) {
        var bg = colors[g[r][c]];
        var inner = '';
        var opacity = 1;
        if (kind === 'row') {
          if (r === 1 && c === 2) inner = '<img src="assets/img/token-classic.png" style="width:100%;height:100%;object-fit:contain"/>';
          else if (r === 2 || r === 0) opacity = 0.35;
        } else if (kind === 'region') {
          if (g[r][c] === 0 && r === 1 && c === 1) inner = '<img src="assets/img/token-classic.png" style="width:100%;height:100%;object-fit:contain"/>';
          else if (g[r][c] === 0) opacity = 0.4;
        } else if (kind === 'touch') {
          if (r === 2 && c === 2) inner = '<img src="assets/img/token-classic.png" style="width:100%;height:100%;object-fit:contain"/>';
          if (Math.abs(r - 2) <= 1 && Math.abs(c - 2) <= 1 && !(r === 2 && c === 2)) {
            inner = '<svg viewBox="0 0 24 24" style="width:60%;height:60%;color:#c66"><use href="#i-close"/></svg>';
            opacity = 0.55;
          }
        } else if (kind === 'mark') {
          if (r === 0 && c === 0) inner = '<svg viewBox="0 0 24 24" style="width:70%;height:70%;color:#7a5b42;opacity:.6"><use href="#i-pencil"/></svg>';
          if (r === 4 && c === 4) inner = '<img src="assets/img/token-classic.png" style="width:100%;height:100%;object-fit:contain"/>';
        }
        out += '<i style="background:' + bg + ';display:grid;place-items:center;opacity:' + opacity + '">' + inner + '</i>';
      }
    }
    out += '</div>';
    return out;
  }

  function openTutorial(step) {
    tutStep = step || 0;
    var cur = TUT[tutStep];
    var dots = TUT.map(function (_x, i) { return '<i class="' + (i === tutStep ? 'on' : '') + '"></i>'; }).join('');
    var body =
      '<span class="eyebrow">' + t('tutorial.step', { n: tutStep + 1, total: TUT.length }) + '</span>' +
      '<div class="tut-rule">' + miniBoard(cur.board) + '</div>' +
      '<h2>' + t(cur.title) + '</h2>' +
      '<p>' + t(cur.body) + '</p>' +
      '<div class="tut-dots">' + dots + '</div>' +
      '<div class="actions"><button class="btn primary wide" data-sheet="next">' +
      (tutStep + 1 < TUT.length ? t('tutorial.next') : t('tutorial.done')) + '</button></div>';
    var wasVisible = $('#veil').classList.contains('show');
    openSheet(body, function (sheet) {
      sheet.addEventListener('click', function (ev) {
        var btn = ev.target.closest('[data-sheet]');
        if (!btn || btn.dataset.sheet !== 'next') return;
        if (tutStep + 1 < TUT.length) {
          openTutorial(tutStep + 1);
        } else {
          closeSheet();
          S.get().tutorialSeen = true;
          S.save();
          setHintStrip(t('game.tapMark'));
        }
      });
    }, null, { closable: false });
    if (!wasVisible) A.play('ui', { volume: 0.4 });
  }

  /* ------------------------------------------------------------ collection */

  function renderCollection() {
    var st = S.get();
    var stars = S.totalStars();
    $('#colStars').textContent = stars;
    $('#colSub').textContent = t('collection.total', { have: stars, max: totalStarsPossible() });
    var nextNeed = null;
    SKINS.forEach(function (sk) { if (stars < sk.need && nextNeed === null) nextNeed = sk; });
    $('#colHint').textContent = nextNeed
      ? (I.lang() === 'ko'
          ? '별을 모아 새 리트리버를 만나 보세요 · 다음 해금까지 ' + (nextNeed.need - stars) + '별'
          : 'Collect stars to meet new retrievers · ' + (nextNeed.need - stars) + ' to go')
      : (I.lang() === 'ko' ? '모든 리트리버를 만났어요!' : 'You met every retriever!');

    var grid = $('#skinGrid');
    grid.innerHTML = '';
    SKINS.forEach(function (s) {
      var unlocked = stars >= s.need;
      var equipped = st.skin === s.key;
      var card = document.createElement('button');
      card.className = 'skin-card' + (unlocked ? '' : ' locked') + (equipped ? ' equipped' : '');
      card.innerHTML =
        '<img src="assets/img/avatar-' + s.key + '.png" alt="" />' +
        '<span class="nm">' + t('skins.' + s.key + '.name') + '</span>' +
        '<span class="req">' + (unlocked ? (equipped ? t('collection.equipped') : t('collection.equip')) : t('collection.progress', { have: Math.min(stars, s.need), need: s.need })) + '</span>' +
        (equipped ? '<span class="badge">✓</span>' : '') +
        (unlocked ? '' : '<span class="lockicon"><svg viewBox="0 0 24 24"><use href="#i-lock"/></svg></span>');
      card.addEventListener('click', function () {
        if (!unlocked) return toast(t('toast.noStars'));
        openSkin(s);
      });
      grid.appendChild(card);
    });
  }

  function openSkin(s) {
    var st = S.get();
    var equipped = st.skin === s.key;
    openSheet(
      '<img class="art" src="assets/img/avatar-' + s.key + '.png" alt="" style="width:132px;height:132px" />' +
      '<h2>' + t('skins.' + s.key + '.name') + '</h2>' +
      '<p>' + t('skins.' + s.key + '.desc') + '</p>' +
      '<div class="actions">' +
      (equipped
        ? '<button class="btn ghost wide" data-sheet="close">' + t('collection.equipped') + '</button>'
        : '<button class="btn primary wide" data-sheet="equip">' + t('collection.equip') + '</button>') +
      '</div>',
      function (sheet) {
        sheet.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-sheet]');
          if (!btn) return;
          if (btn.dataset.sheet === 'equip') {
            st.skin = s.key;
            S.save();
            closeSheet();
            renderCollection();
            A.play('unlock', { volume: 0.5 });
            toast(t('collection.equippedToast', { name: t('skins.' + s.key + '.name') }));
          }
        });
      }
    );
  }

  /* ------------------------------------------------------------ settings */

  function renderSettings() {
    if (!data) return;
    var st = S.get();
    var list = $('#settingsList');
    list.innerHTML = '';

    list.innerHTML =
      rowToggle('settings.bgm', 'settings.bgmDesc', st.bgm !== false, 'bgm') +
      rowToggle('settings.sound', 'settings.soundDesc', st.sound === true, 'sound') +
      rowToggle('settings.autoX', 'settings.autoXDesc', st.autoX !== false, 'autoX') +
      '<div class="setting-row">' +
        '<div class="txt"><b>' + t('settings.language') + '</b><span>한국어 / English</span></div>' +
        '<div class="seg"><button data-lang="ko" class="' + (I.lang() === 'ko' ? 'on' : '') + '">한국어</button>' +
        '<button data-lang="en" class="' + (I.lang() === 'en' ? 'on' : '') + '">EN</button></div>' +
      '</div>' +
      '<div class="setting-row" style="cursor:pointer" data-act="howto">' +
        '<div class="txt"><b>' + t('settings.howto') + '</b><span>' + (I.lang() === 'ko' ? '규칙을 다시 볼 수 있어요' : 'See the rules again') + '</span></div>' +
        '<svg width="18" height="18" style="color:var(--ink-faint)"><use href="#i-chev"/></svg>' +
      '</div>' +
      '<a class="setting-row" href="privacy.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;cursor:pointer">' +
        '<div class="txt"><b>' + t('settings.privacy') + '</b><span>' + t('settings.privacyDesc') + '</span></div>' +
        '<svg width="18" height="18" style="color:var(--ink-faint)"><use href="#i-chev"/></svg>' +
      '</a>' +
      '<div class="setting-row" style="cursor:pointer" data-act="reset">' +
        '<div class="txt"><b>' + t('settings.reset') + '</b><span>' + t('settings.resetDesc') + '</span></div>' +
        '<svg width="18" height="18" style="color:var(--ink-faint)"><use href="#i-chev"/></svg>' +
      '</div>';

    $('#versionNote').textContent = t('settings.version') + ' 1.0.0 · ' + t('settings.creditsBody');

    $$('#settingsList .switch').forEach(function (sw) {
      sw.addEventListener('click', function () {
        var key = sw.dataset.key;
        var cur = key === 'sound' ? S.get().sound === true : S.get()[key] !== false;
        var next = !cur;
        S.get()[key] = next;
        S.save();
        sw.classList.toggle('on', next);
        if (key === 'sound') A.setEnabled(next);
        if (key === 'bgm') { A.setBgm(next); renderBgmBtn(); }
        A.play('ui', { volume: 0.4 });
      });
    });
    $$('#settingsList [data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.dataset.lang); });
    });
    var howto = $('#settingsList [data-act="howto"]');
    if (howto) howto.addEventListener('click', function () { openTutorial(0); });
    var reset = $('#settingsList [data-act="reset"]');
    if (reset) reset.addEventListener('click', askReset);
  }

  function rowToggle(title, desc, on, key) {
    return '<div class="setting-row">' +
      '<div class="txt"><b>' + t(title) + '</b><span>' + t(desc) + '</span></div>' +
      '<button class="switch ' + (on ? 'on' : '') + '" data-key="' + key + '" aria-label="' + t(title) + '"></button>' +
      '</div>';
  }

  function askReset() {
    openSheet(
      '<h2>' + t('settings.reset') + '</h2>' +
      '<p>' + t('settings.resetAsk') + '</p>' +
      '<div class="row-actions" style="width:100%">' +
      '<button class="btn ghost" data-sheet="close">' + t('common.cancel') + '</button>' +
      '<button class="btn primary" data-sheet="yes">' + t('common.ok') + '</button>' +
      '</div>',
      function (sheet) {
        sheet.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-sheet]');
          if (!btn || btn.dataset.sheet !== 'yes') return;
          S.reset();
          closeSheet();
          renderSettings();
          renderHome();
          toast(t('common.ok'));
        });
      }
    );
  }

  /* ------------------------------------------------------------ BGM */

  function renderBgmBtn() {
    var btn = $('#bgmBtn');
    if (!btn) return;
    var on = S.get().bgm !== false;
    btn.classList.toggle('off', !on);
    btn.classList.toggle('playing', on);
    btn.setAttribute('aria-label', on ? 'BGM ON' : 'BGM OFF');
    btn.setAttribute('title', on ? t('settings.bgm') + ' · ' + t('settings.on') : t('settings.bgm') + ' · ' + t('settings.off'));
  }

  function toggleBgm() {
    var next = !(S.get().bgm !== false);
    S.get().bgm = next;
    S.save();
    A.setBgm(next);
    renderBgmBtn();
    A.play('ui', { volume: 0.4 });
    toast(t('settings.bgm') + ' · ' + (next ? t('settings.on') : t('settings.off')));
  }

  /* ------------------------------------------------------------ language */

  function setLang(lang) {
    S.get().lang = lang;
    S.save();
    I.setLang(lang);
    $$('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    if (screen === 'home') renderHome();
    else if (screen === 'map') renderMap();
    else if (screen === 'collection') renderCollection();
    else if (screen === 'settings') renderSettings();
    else if (screen === 'game' && game) {
      // re-render titles that carry copy
      $('#gameTitle').textContent = game.daily ? t('game.dailyLabel') : stageLabel(game.stage);
      $('#gameSub').textContent = game.daily
        ? (game.size + '×' + game.size)
        : chapterName(game.stage.chapter) + ' · ' + game.size + '×' + game.size;
      if (!game.finished && !game.hintCell) setHintStrip(game.mode === 'dog' ? t('game.tapDog') : '');
    }
    A.play('ui', { volume: 0.4 });
  }

  /* ------------------------------------------------------------ global events */

  function bindGlobal() {
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]');
      if (!el) return;
      var act = el.dataset.act;
      if (act === 'continue') {
        A.play('tap', { volume: 0.5 });
        startStage(currentStage().id);
      } else if (act === 'daily') {
        A.play('tap', { volume: 0.5 });
        startDaily();
      } else if (act === 'collection') {
        A.play('tap', { volume: 0.5 });
        show('collection');
      } else if (act === 'settings') {
        A.play('tap', { volume: 0.5 });
        show('settings');
      } else if (act === 'back') {
        A.play('tap', { volume: 0.5 });
        goBack();
      } else if (act === 'leave') {
        askLeave();
      } else if (act === 'restart') {
        askRestart();
      } else if (act === 'hint') {
        A.play('tap', { volume: 0.5 });
        openHint();
      } else if (act === 'lang') {
        setLang(I.lang() === 'ko' ? 'en' : 'ko');
      } else if (act === 'bgm') {
        toggleBgm();
      }
    });

    // 모바일 브라우저 정책: 첫 터치·키 입력에서 BGM 재생 시작
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, function () { A.unlock(); }, { once: true, capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', function () {
      A.duck(document.hidden || $('#veil').classList.contains('show'));
    });

    $$('#modeSwitch button').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!game) return;
        game.mode = b.dataset.mode;
        A.play('ui', { volume: 0.4 });
        syncHud();
        setHintStrip(game.mode === 'dog' ? t('game.tapDog') : t('game.tapMark'));
      });
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if ($('#veil').classList.contains('show')) closeSheet();
        else if (screen !== 'home') goBack();
      }
    });

    // keep the board square when the viewport changes
    global.addEventListener('resize', function () { layoutBoard(); });
    global.addEventListener('orientationchange', function () { setTimeout(layoutBoard, 120); });
  }

  /* ------------------------------------------------------------ start */

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
