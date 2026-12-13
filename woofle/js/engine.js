/* Woofle — puzzle model & human-logic helper.
   Rules: one retriever per row, per column and per colour region; retrievers
   never touch, diagonals included. Every board shipped in puzzles.json was
   generated with a brute-force unique-solution check. */
(function (global) {
  'use strict';

  function decode(size, flat) {
    var rows = [];
    for (var r = 0; r < size; r++) {
      var row = [];
      for (var c = 0; c < size; c++) row.push(flat.charCodeAt(r * size + c) - 48);
      rows.push(row);
    }
    return rows;
  }

  function key(r, c) { return r + ',' + c; }
  function unkey(k) {
    var p = k.split(',');
    return { r: +p[0], c: +p[1] };
  }

  function valid(size, regions, dogs) {
    var seenCol = {}, seenReg = {};
    for (var r = 0; r < size; r++) {
      var c = dogs[r];
      if (c == null || c < 0) continue;
      if (seenCol[c]) return false;
      seenCol[c] = true;
      var reg = regions[r][c];
      if (seenReg[reg]) return false;
      seenReg[reg] = true;
      // only the row above can touch: two rows apart is always too far
      if (r > 0 && dogs[r - 1] != null && Math.abs(dogs[r - 1] - c) < 2) return false;
    }
    return true;
  }

  /** cells a dog would forbid (row, column, region, 8 neighbours) */
  function forbidden(size, regions, dogs) {
    var f = {};
    for (var r = 0; r < size; r++) {
      var c = dogs[r];
      if (c == null || c < 0) continue;
      for (var i = 0; i < size; i++) {
        f[key(r, i)] = 1;
        f[key(i, c)] = 1;
      }
      for (var rr = 0; rr < size; rr++) {
        for (var cc = 0; cc < size; cc++) {
          if (regions[rr][cc] === regions[r][c]) f[key(rr, cc)] = 1;
        }
      }
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          var nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size) f[key(nr, nc)] = 1;
        }
      }
    }
    return f;
  }

  /** Which units are satisfied by the current dogs. */
  function unitState(size, regions, dogs) {
    var rowsDone = new Array(size).fill(false);
    var colsDone = new Array(size).fill(false);
    var regsDone = new Array(size).fill(false);
    for (var r = 0; r < size; r++) {
      var c = dogs[r];
      if (c == null || c < 0) continue;
      rowsDone[r] = true;
      colsDone[c] = true;
      regsDone[regions[r][c]] = true;
    }
    return { rows: rowsDone, cols: colsDone, regs: regsDone };
  }

  /**
   * Find a cell a human can deduce for certain (a "single" in a row, column or
   * region). Returns {r,c,type,n} or null.
   */
  function findHint(size, regions, dogs, marks) {
    var blocked = forbidden(size, regions, dogs);
    var st = unitState(size, regions, dogs);
    var r, c, reg;
    for (r = 0; r < size; r++) {
      if (st.rows[r]) continue;
      var cells = [];
      for (c = 0; c < size; c++) {
        if (blocked[key(r, c)] || marks[key(r, c)]) continue;
        cells.push(c);
      }
      if (cells.length === 1) return { r: r, c: cells[0], type: 'row', n: r + 1 };
      if (cells.length === 0) return null;
    }
    for (c = 0; c < size; c++) {
      if (st.cols[c]) continue;
      var rs = [];
      for (r = 0; r < size; r++) {
        if (blocked[key(r, c)] || marks[key(r, c)]) continue;
        rs.push(r);
      }
      if (rs.length === 1) return { r: rs[0], c: c, type: 'col', n: c + 1 };
      if (rs.length === 0) return null;
    }
    for (reg = 0; reg < size; reg++) {
      if (st.regs[reg]) continue;
      var spots = [];
      for (r = 0; r < size; r++) {
        for (c = 0; c < size; c++) {
          if (regions[r][c] !== reg) continue;
          if (blocked[key(r, c)] || marks[key(r, c)]) continue;
          spots.push({ r: r, c: c });
        }
      }
      if (spots.length === 1) return { r: spots[0].r, c: spots[0].c, type: 'region', n: reg + 1 };
      if (spots.length === 0) return null;
    }
    return null;
  }

  function solved(size, dogs) {
    for (var r = 0; r < size; r++) if (dogs[r] == null || dogs[r] < 0) return false;
    return true;
  }

  function chapterOf(size) {
    return { 5: 'intro', 6: 'beginner', 7: 'intermediate', 8: 'advanced' }[size];
  }

  global.WoofleEngine = {
    decode: decode,
    key: key,
    unkey: unkey,
    valid: valid,
    forbidden: forbidden,
    findHint: findHint,
    solved: solved,
    chapterOf: chapterOf
  };
})(window);
