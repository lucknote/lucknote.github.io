/* WoodPin — board model + Matter.js physics.
   ---------------------------------------------------------------------------
   Rule set (kept deliberately simple so that the solver in
   tools/gen_levels.py models the real game exactly):

     RIGID plank (2+ bolts)  -> static body, BLOCKS every hole it covers
     LOOSE plank (1 bolt)    -> dynamic body pinned by a Matter.Constraint to
                                that bolt; swings under gravity; does NOT block
                                holes (the player pushes it aside)
     GONE plank (0 bolts)    -> falls off the bottom, wood chips fly

   Hole blocking therefore never depends on how far a swing has progressed,
   which is what keeps the puzzle fair while the board moves.

   Collision: every plank part shares collision group -1, so planks in any
   Z-layer pass cleanly through each other instead of exploding on spawn.
   ------------------------------------------------------------------------- */
(function (global) {
  'use strict';

  var M = global.Matter;
  var EPS = 0.14;
  var STEP = 1000 / 60;

  function Board() {
    this.engine = M.Engine.create();
    this.engine.gravity.x = 0;
    this.engine.gravity.y = 1.05;
    this.engine.positionIterations = 10;
    this.engine.velocityIterations = 8;

    this.stage = null;
    this.planks = [];
    this.holes = [];
    this.parked = new Set();
    this.boltPlank = new Map();
    this.held = null;
    this.history = [];
    this.moves = 0;
    this.undoUsed = 0;
    this.boostUsed = 0;
    this.extraHoles = 0;
    this.complete = false;

    this.s = 60; this.ox = 0; this.oy = 0;
    this.gridW = 0; this.gridH = 0;
    this.W = 360; this.H = 700;
    this.acc = 0; this.time = 0;

    this.vis = new Map();
    this.flying = null;
    this.dirty = true;

    this.onPlankGone = null;
    this.onFell = null;
  }

  /* ---------------------------------------------------------------- layout */
  Board.prototype.setViewport = function (W, H) {
    this.W = W; this.H = H;
    if (this.stage) { this.layout(); this.respawn(); }
  };

  Board.prototype.layout = function () {
    var st = this.stage;
    if (!st) return;
    var padX = 12, padY = 6;
    var spanR = st.rows + 2.55;
    var sW = (this.W - padX * 2) / (st.cols + 0.95);
    var sH = (this.H - padY * 2) / spanR;
    this.s = Math.max(34, Math.min(sW, sH, 84));
    this.gridW = st.cols * this.s;
    this.gridH = st.rows * this.s;
    this.ox = (this.W - this.gridW) / 2;
    this.oy = (this.H - spanR * this.s) / 2 + 0.5 * this.s;
    for (var i = 0; i < this.holes.length; i++) this.placeHole(this.holes[i]);
  };

  Board.prototype.placeHole = function (h) {
    if (h.extra) {
      h.x = this.ox + (h.c + 0.5) * (this.gridW / 3);
      h.y = this.oy + h.r * this.s;
    } else {
      h.x = this.ox + h.c * this.s;
      h.y = this.oy + h.r * this.s;
    }
  };

  /* ----------------------------------------------------------- stage build */
  Board.prototype.setStage = function (stage) {
    this.clearWorld();
    this.stage = stage;
    this.extraHoles = 0;
    this.parked = new Set();
    this.boltPlank = new Map();
    this.held = null;
    this.history = [];
    this.moves = 0;
    this.undoUsed = 0;
    this.boostUsed = 0;
    this.complete = false;
    this.vis = new Map();
    this.flying = null;
    this.time = 0;
    this.acc = 0;

    var self = this;
    this.holes = [];
    stage.holes.forEach(function (h) {
      self.holes.push({ idx: self.holes.length, c: h.c, r: h.r, rail: false, extra: false, x: 0, y: 0 });
    });
    stage.rail.forEach(function (h) {
      self.holes.push({ idx: self.holes.length, c: h.c, r: h.r, rail: true, extra: false, x: 0, y: 0 });
    });
    this.planks = stage.planks.map(function (def, i) {
      return {
        id: i, tone: def.tone % 5, layer: def.layer || 0,
        parts: def.parts, bolts: def.bolts.slice(),
        state: 'rigid', body: null, pivot: null, anchor: null
      };
    });

    this.layout();
    this.rebuildRectCache();
    this.respawn();
    this.dirty = true;
  };

  /** (re)create every body from the logical state at its rest pose */
  Board.prototype.respawn = function () {
    var self = this;
    this.clearWorld();
    this.planks.forEach(function (p) {
      if (p.state === 'gone') return;
      self.buildPlankBody(p);
    });
    this.planks.forEach(function (p) {
      if (p.state === 'gone' || !p.body) return;
      p.bolts.forEach(function (h) { self.boltPlank.set(h, p.id); });
      self.settleState(p);
    });
    this.dirty = true;
  };

  Board.prototype.buildPlankBody = function (p) {
    var s = this.s, ox = this.ox, oy = this.oy;
    var parts = p.parts.map(function (pt) {
      var w = Math.max(10, pt.w * s);
      var h = Math.max(10, pt.h * s);
      return M.Bodies.rectangle(ox + pt.x * s, oy + pt.y * s, w, h, {
        angle: pt.a || 0,
        frictionAir: 0.02,
        // one shared negative group: plank-vs-plank collisions are off, so
        // overlapping Z-layers can never jitter or explode on spawn
        collisionFilter: { group: -1, category: 1, mask: 0 }
      });
    });
    var body = parts.length === 1 ? parts[0] : M.Body.create({ parts: parts });
    body.plugin = { plankId: p.id };
    p.body = body;
    p.pivot = null;
    p.anchor = null;
    M.Composite.add(this.engine.world, body);
  };

  /** put a freshly built body into the state its bolt count calls for */
  Board.prototype.settleState = function (p) {
    if (!p.body) return;
    if (p.bolts.length >= 2) {
      this.unpin(p);
      M.Body.setStatic(p.body, true);
      p.state = 'rigid';
    } else if (p.bolts.length === 1) {
      M.Body.setStatic(p.body, false);
      this.pin(p, p.bolts[0], true);
    }
  };

  Board.prototype.rebuildRectCache = function () {
    var s = this.s, ox = this.ox, oy = this.oy;
    this.planks.forEach(function (p) {
      p.rects = p.parts.map(function (pt) {
        return {
          cx: ox + pt.x * s, cy: oy + pt.y * s,
          hw: (pt.w * s) / 2 + EPS * s, hh: (pt.h * s) / 2 + EPS * s,
          ca: Math.cos(-(pt.a || 0)), sa: Math.sin(-(pt.a || 0))
        };
      });
    });
  };

  Board.prototype.clearWorld = function () {
    M.Composite.clear(this.engine.world, false, true);
  };

  /* ---------------------------------------------------------------- pivot */
  Board.prototype.pin = function (p, holeIdx, fromRest) {
    var h = this.holes[holeIdx];
    if (!h || !p.body) return;
    this.unpin(p);
    var anchor = M.Bodies.circle(h.x, h.y, 1, {
      isStatic: true, collisionFilter: { group: -2, mask: 0 }, render: { visible: false }
    });
    M.Composite.add(this.engine.world, anchor);
    var c = M.Constraint.create({
      bodyA: p.body,
      pointA: { x: h.x - p.body.position.x, y: h.y - p.body.position.y },
      bodyB: anchor,
      pointB: { x: 0, y: 0 },
      length: 0,
      stiffness: 1,
      render: { visible: false }
    });
    M.Composite.add(this.engine.world, c);
    p.anchor = anchor;
    p.pivot = c;
    p.state = 'loose';
    p.body.frictionAir = 0.03;
    if (fromRest) {
      p.body.angularVelocity += (Math.random() < 0.5 ? -1 : 1) * 0.02;
    }
  };

  Board.prototype.unpin = function (p) {
    if (p.pivot) { M.Composite.remove(this.engine.world, p.pivot); p.pivot = null; }
    if (p.anchor) { M.Composite.remove(this.engine.world, p.anchor); p.anchor = null; }
  };

  Board.prototype.refreshPlank = function (p) {
    if (p.state === 'gone') return;
    if (p.bolts.length >= 2) {
      this.unpin(p);
      M.Body.setStatic(p.body, true);
      p.state = 'rigid';
    } else if (p.bolts.length === 1) {
      M.Body.setStatic(p.body, false);
      this.pin(p, p.bolts[0], false);
    } else {
      this.dropPlank(p);
    }
    this.dirty = true;
  };

  Board.prototype.dropPlank = function (p) {
    this.unpin(p);
    p.state = 'falling';
    M.Body.setStatic(p.body, false);
    M.Sleeping.set(p.body, false);
    p.body.frictionAir = 0.004;
    p.body.angularVelocity += (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.05);
    p.body.velocity.x += (Math.random() - 0.5) * 1.4;
    this.dirty = true;
    if (this.onFell) this.onFell(p);
  };

  /* --------------------------------------------------------------- queries */
  Board.prototype.holeAt = function (h) {
    for (var i = 0; i < this.holes.length; i++) if (this.holes[i].idx === h) return this.holes[i];
    return null;
  };

  Board.prototype.occupied = function (h) {
    return this.boltPlank.has(h) || this.parked.has(h);
  };

  Board.prototype.coveredBy = function (h) {
    var hole = this.holeAt(h);
    if (!hole) return -1;
    for (var i = 0; i < this.planks.length; i++) {
      var p = this.planks[i];
      if (p.state !== 'rigid') continue;
      var rs = p.rects;
      for (var j = 0; j < rs.length; j++) {
        var r = rs[j];
        var dx = hole.x - r.cx, dy = hole.y - r.cy;
        var lx = dx * r.ca - dy * r.sa;
        var ly = dx * r.sa + dy * r.ca;
        if (Math.abs(lx) <= r.hw && Math.abs(ly) <= r.hh) return p.id;
      }
    }
    return -1;
  };

  Board.prototype.isFreeHole = function (h) {
    if (this.occupied(h)) return false;
    return this.coveredBy(h) < 0;
  };

  Board.prototype.freeHoles = function () {
    var out = [];
    for (var i = 0; i < this.holes.length; i++) {
      if (this.isFreeHole(this.holes[i].idx)) out.push(this.holes[i].idx);
    }
    return out;
  };

  Board.prototype.boltsLeft = function () {
    var n = 0;
    for (var i = 0; i < this.planks.length; i++) n += this.planks[i].bolts.length;
    return n;
  };

  Board.prototype.alivePlanks = function () {
    return this.planks.filter(function (p) { return p.state !== 'gone'; });
  };

  Board.prototype.nearestBolt = function (x, y, maxD) {
    var best = null, bd = maxD * maxD;
    for (var i = 0; i < this.holes.length; i++) {
      var h = this.holes[i];
      if (!this.boltPlank.has(h.idx)) continue;
      var d = (h.x - x) * (h.x - x) + (h.y - y) * (h.y - y);
      if (d <= bd) { bd = d; best = h.idx; }
    }
    return best;
  };

  Board.prototype.nearestHole = function (x, y, maxD) {
    var best = null, bd = maxD * maxD;
    for (var i = 0; i < this.holes.length; i++) {
      var h = this.holes[i];
      var d = (h.x - x) * (h.x - x) + (h.y - y) * (h.y - y);
      if (d <= bd) { bd = d; best = h.idx; }
    }
    return best;
  };

  /* ---------------------------------------------------------------- actions */
  Board.prototype.snapshot = function (keepPos) {
    return {
      planks: this.planks.map(function (p) {
        return {
          bolts: p.bolts.slice(),
          state: p.state,
          x: p.body ? p.body.position.x : 0,
          y: p.body ? p.body.position.y : 0,
          a: p.body ? p.body.angle : 0
        };
      }),
      parked: Array.from(this.parked),
      held: this.held ? { plank: this.held.plank, hole: this.held.hole } : null,
      extra: this.extraHoles
    };
  };

  Board.prototype.restore = function (snap) {
    var self = this;
    this.clearWorld();
    this.boltPlank = new Map();
    this.parked = new Set(snap.parked);
    this.held = snap.held ? { plank: snap.held.plank, hole: snap.held.hole } : null;
    this.extraHoles = snap.extra || 0;
    this.syncExtraHoles();
    this.planks.forEach(function (p, i) {
      var st = snap.planks[i];
      p.bolts = st.bolts.slice();
      p.pivot = null;
      p.anchor = null;
      if (st.state === 'gone') {
        p.body = null;
        p.state = 'gone';
        return;
      }
      self.buildPlankBody(p);
      var body = p.body;
      M.Body.setPosition(body, { x: st.x, y: st.y });
      M.Body.setAngle(body, st.a);
      M.Body.setVelocity(body, { x: 0, y: 0 });
      M.Body.setAngularVelocity(body, 0);
      p.bolts.forEach(function (h) { self.boltPlank.set(h, p.id); });
      if (p.bolts.length >= 2) {
        M.Body.setStatic(body, true);
        p.state = 'rigid';
      } else if (p.bolts.length === 1) {
        M.Body.setStatic(body, false);
        var h = self.holes[p.bolts[0]];
        var anchor = M.Bodies.circle(h.x, h.y, 1, {
          isStatic: true, collisionFilter: { group: -2, mask: 0 }, render: { visible: false }
        });
        M.Composite.add(self.engine.world, anchor);
        var c = M.Constraint.create({
          bodyA: body,
          pointA: { x: h.x - body.position.x, y: h.y - body.position.y },
          bodyB: anchor, pointB: { x: 0, y: 0 }, length: 0, stiffness: 1,
          render: { visible: false }
        });
        M.Composite.add(self.engine.world, c);
        p.anchor = anchor;
        p.pivot = c;
        p.state = 'loose';
        body.frictionAir = 0.03;
      }
    });
    this.rebuildRectCache();
    this.dirty = true;
  };

  Board.prototype.pickup = function (holeIdx) {
    if (this.complete || this.held) return false;
    var pid = this.boltPlank.get(holeIdx);
    if (pid == null) return false;
    var p = this.planks[pid];
    if (!p || p.state === 'gone') return false;
    this.history.push(this.snapshot());
    if (this.history.length > 60) this.history.shift();
    this.held = { plank: pid, hole: holeIdx };
    this.boltPlank.delete(holeIdx);
    var bi = p.bolts.indexOf(holeIdx);
    if (bi >= 0) p.bolts.splice(bi, 1);
    this.refreshPlank(p);
    this.moves++;
    this.dirty = true;
    return true;
  };

  Board.prototype.cancelHeld = function () {
    if (!this.held) return false;
    var snap = this.history.pop();
    this.held = null;
    if (snap) this.restore(snap);
    this.dirty = true;
    return true;
  };

  Board.prototype.place = function (holeIdx) {
    if (!this.held) return false;
    if (!this.isFreeHole(holeIdx)) return false;
    var from = this.held.hole;
    var fromHole = this.holeAt(from), toHole = this.holeAt(holeIdx);
    this.held = null;
    this.parked.add(holeIdx);
    this.moves++;
    this.flying = { fromX: fromHole.x, fromY: fromHole.y, toX: toHole.x, toY: toHole.y, t: 0, dur: 0.24, hole: holeIdx };
    this.dirty = true;
    this.checkComplete();
    return true;
  };

  Board.prototype.undo = function () {
    if (this.held) { this.undoUsed++; return this.cancelHeld(); }
    if (!this.history.length) return false;
    var snap = this.history.pop();
    this.restore(snap);
    this.complete = false;
    this.undoUsed++;
    return true;
  };

  Board.prototype.addHole = function () {
    if (this.extraHoles >= 3) return null;
    var k = this.extraHoles;
    this.extraHoles++;
    var h = {
      idx: this.holes.length, c: k, r: this.stage.rows + 1.78,
      rail: true, extra: true, x: 0, y: 0, born: this.time
    };
    this.holes.push(h);
    this.placeHole(h);
    this.dirty = true;
    return h;
  };

  Board.prototype.syncExtraHoles = function () {
    var self = this;
    this.holes = this.holes.filter(function (h) { return !h.extra || h.c < self.extraHoles; });
    var have = this.holes.filter(function (h) { return h.extra; }).length;
    for (var k = have; k < this.extraHoles; k++) {
      var h = {
        idx: this.holes.length, c: k, r: this.stage.rows + 1.78,
        rail: true, extra: true, x: 0, y: 0
      };
      this.holes.push(h);
      this.placeHole(h);
    }
    this.holes.forEach(function (h, i) { h.idx = i; });
  };

  Board.prototype.hammer = function (holeIdx) {
    var pid = this.boltPlank.get(holeIdx);
    if (pid == null) return false;
    var p = this.planks[pid];
    this.history.push(this.snapshot());
    this.boltPlank.delete(holeIdx);
    var bi = p.bolts.indexOf(holeIdx);
    if (bi >= 0) p.bolts.splice(bi, 1);
    this.refreshPlank(p);
    this.boostUsed++;
    this.dirty = true;
    this.checkComplete();
    return true;
  };

  Board.prototype.checkComplete = function () {
    if (this.complete) return true;
    var left = this.boltsLeft();
    var alive = 0;
    for (var i = 0; i < this.planks.length; i++) if (this.planks[i].state !== 'gone') alive++;
    if (left === 0 && alive === 0) {
      this.complete = true;
      return true;
    }
    return false;
  };

  Board.prototype.anyMoving = function () {
    if (this.flying) return true;
    for (var i = 0; i < this.planks.length; i++) {
      var s = this.planks[i].state;
      if (s === 'loose' || s === 'falling') return true;
    }
    return false;
  };

  /* ---------------------------------------------------------------- update */
  Board.prototype.update = function (dt) {
    this.time += dt;
    this.acc += dt * 1000;
    var guard = 0;
    while (this.acc >= STEP && guard < 4) {
      M.Engine.update(this.engine, STEP);
      this.acc -= STEP;
      guard++;
    }
    if (guard >= 4) this.acc = 0;

    for (var i = 0; i < this.planks.length; i++) {
      var p = this.planks[i];
      if (p.state !== 'falling' || !p.body) continue;
      if (p.body.position.y > this.H + 190 ||
          p.body.position.x < -300 || p.body.position.x > this.W + 300) {
        p.state = 'gone';
        M.Composite.remove(this.engine.world, p.body);
        p.body = null;
        this.dirty = true;
        this.checkComplete();
      }
    }

    if (this.flying) {
      this.flying.t += dt;
      if (this.flying.t >= this.flying.dur) this.flying = null;
      else this.dirty = true;
    }
  };

  Board.prototype.reset = function () {
    var st = this.stage;
    this.setStage(st);
  };

  global.WoodPinBoard = Board;
})(window);
