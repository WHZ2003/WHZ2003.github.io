/* Two battlebots in a walled square: rigid bodies, wheels, lifters, a computer driver and the match rules.
   No drawing here; lab/arena.js shows it. Sizes come from the team's CAD files (millimetres x K). */
window.Duel = (() => {
  "use strict";
  const K = .00175, STEP = 1 / 240, G = 9.8, SIDE = 1, PI = Math.PI;                 // K: robots stand 1.75 times life size in the room
  const { min, max, abs, sin, cos, hypot, atan2, sqrt } = Math, clamp = (v, a, b) => min(b, max(a, v));
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  /* ---------- the robot: x forward, y up, z to its right, measured from its centre of mass ---------- */
  const COM = [-10, 44, 0], P = (x, y, z) => [(x - COM[0]) * K, (y - COM[1]) * K, (z - COM[2]) * K];
  const BODY = [P(-107, 12, -79.5), P(100, 117, 79.5)], WHEELS = [P(-107, 1, -111), P(-53, 53, 111)], AXLE = [P(-80, 26.76, -97.85), P(-80, 26.76, 97.85)], RAD = 26.76 * K, RIM = 12 * K;
  const SKID = [P(135, .4, -60), P(135, .4, 60)], corners = ([a, b]) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [(i & 1 ? b : a)[0], (i & 2 ? b : a)[1], (i & 4 ? b : a)[2]]), HULL = corners(BODY);
  const RING = []; for (let i = 0; i < 6; i++) { const k = i / 5, [a, b] = BODY, x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k; RING.push([x, a[1], a[2]], [x, a[1], b[2]]); if (i && i < 5) RING.push([a[0], a[1], z], [b[0], a[1], z]); }
  const FEEL = [...HULL, ...RING.filter(p => !HULL.some(h => h.every((v, i) => v === p[i]))), ...corners(WHEELS)];       // points tested against the other robot
  const INERTIA = [.0125, .0205, .0145];                                              // unit mass
  /* lifter: hinge, the line of its top face, half width; angles in radians */
  const HINGE = P(59.8, 29.7, .85), REST = .077, TOP = .92, S1 = [15.6 * K, 3.8 * K], LEN = 94.5 * K, EDGE = [.901, -.433], FACE = [.433, .901], HALF = 27 * K, RISE = .085, HOLD = .13, FALL = 1.08, PUSH = 42, REAR = 7;             // REAR: the lifter gives way when it is not firing

  class Bot {
    constructor(i) { this.i = i; this.reset(); }
    reset(side = this.i ? 1 : -1) { this.p = [side * .62, COM[1] * K, 0]; this.q = side < 0 ? [0, 0, 0, 1] : [0, 1, 0, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.drive = 0; this.turn = 0; this.u = [0, 0]; this.spin = [0, 0]; this.lift = REST; this.lv = 0; this.t = -1; this.down = 0; this.trapped = 0; this.mind = { next: 0, back: 0, stuck: 0, side: Math.random() < .5 ? 1 : -1, luck: Math.random() * .8 }; this.frame(); }
    frame() { const [x, y, z, w] = this.q; this.X = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)]; this.Y = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)]; this.Z = [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]; }
    out(a) { const { X, Y, Z } = this; return [X[0] * a[0] + Y[0] * a[1] + Z[0] * a[2], X[1] * a[0] + Y[1] * a[1] + Z[1] * a[2], X[2] * a[0] + Y[2] * a[1] + Z[2] * a[2]]; }
    inn(a) { return [dot(this.X, a), dot(this.Y, a), dot(this.Z, a)]; }
    at(r) { return add(this.v, cross(this.w, r)); }
    turnBy(L) { const a = this.inn(L); return this.out([a[0] / INERTIA[0], a[1] / INERTIA[1], a[2] / INERTIA[2]]); }
    hit(r, n, j) { this.v = add(this.v, n, j); this.w = add(this.w, this.turnBy(cross(r, n)), j); }
    give(r, n) { const c = cross(r, n); return 1 + dot(c, this.turnBy(c)); }           // speed change per unit push
    fire() { if (this.t < 0 && this.Y[1] > .2) { this.t = 0; return true; } return false; }
    get ready() { return this.t < 0; }
    get yaw() { return atan2(-this.X[2], this.X[0]); }
    move(h) {                                                                         // motors and lifter
      const l = clamp(this.drive + this.turn * .55, -1.6, 1.6), r = clamp(this.drive - this.turn * .55, -1.6, 1.6), on = this.down ? 0 : 1;
      [l, r].forEach((c, k) => { this.u[k] += clamp(c * on - this.u[k], -9 * h, 9 * h); this.spin[k] += this.u[k] / RAD * h; });
      const was = this.lift; if (this.t >= 0) { this.t += h; const t = this.t; this.lift = t < RISE ? REST + (TOP - REST) * t / RISE : t < RISE + HOLD ? TOP : t < RISE + HOLD + FALL ? TOP - (TOP - REST) * (t - RISE - HOLD) / FALL : (this.t = -1, REST); } this.lv = (this.lift - was) / h;
    }
  }

  /* ---------- contacts ---------- */
  const hits = [];
  function touch(a, ra, b, rb, n, depth, o = {}) {
    const t1 = o.t1 || unit(cross(n, abs(n[0]) < .7 ? [1, 0, 0] : [0, 0, 1])), t2 = unit(cross(n, t1)), vr = (b ? add(a.at(ra), b.at(rb), -1) : a.at(ra)), vn = dot(vr, n);
    const m = d => 1 / (a.give(ra, d) + (b ? b.give(rb, d) : 0));
    hits.push({ a, ra, b, rb, n, t1, t2, mn: m(n), m1: m(t1), m2: m(t2), goal: max((o.push || 0) + min(6, max(0, depth - .002) * 30), vn < -.7 ? -vn * .22 : 0), roll: o.roll || 0, mu: o.mu ?? .3, cap: o.cap ?? 1e9, jn: 0, j1: 0, j2: 0, vn });
  }
  function solve(c) {
    const { a, ra, b, rb, n, t1, t2 } = c, vr = () => b ? add(a.at(ra), b.at(rb), -1) : a.at(ra), go = (d, j) => { a.hit(ra, d, j); if (b) b.hit(rb, d, -j); };
    let j = clamp(c.jn + (c.goal - dot(vr(), n)) * c.mn, 0, c.cap); go(n, j - c.jn); c.jn = j; const lim = c.mu * j;
    j = clamp(c.j1 + (c.roll - dot(vr(), t1)) * c.m1, -lim, lim); go(t1, j - c.j1); c.j1 = j;
    j = clamp(c.j2 - dot(vr(), t2) * c.m2, -lim, lim); go(t2, j - c.j2); c.j2 = j;
  }
  const UP = [0, 1, 0];
  function ground(b) {
    const y = b.p[1], floor = (r, mu, o) => { const d = -(y + r[1]); if (d > -.0015) touch(b, r, null, null, UP, d, { mu, ...o }); };
    AXLE.forEach((c, k) => {
      const ax = b.Z, s = sqrt(max(1e-6, 1 - ax[1] * ax[1])), dir = [ax[0] * ax[1] / s, (ax[1] * ax[1] - 1) / s, ax[2] * ax[1] / s], mid = b.out(c);   // lowest point of the wheel
      const fwd = unit(cross(UP, ax)), o = { t1: fwd, roll: b.u[k] }; for (const e of [-RIM, RIM]) floor(add(add(mid, dir, RAD), ax, e), 1.05, abs(ax[1]) < .6 ? o : {});
    });
    SKID.forEach(p => floor(b.out(p), .04)); HULL.forEach(p => floor(b.out(p), .32));
    for (const p of FEEL) { const r = b.out(p); for (const i of [0, 2]) { const v = b.p[i] + r[i], s = v < 0 ? -1 : 1, d = abs(v) - SIDE; if (d > 0) { const n = [0, 0, 0]; n[i] = -s; touch(b, r, null, null, n, d, { mu: .15 }); } } }
  }
  function inside(p, [a, b]) { let best = 1e9, n = null; for (let i = 0; i < 3; i++) { const lo = p[i] - a[i], hi = b[i] - p[i]; if (lo <= 0 || hi <= 0) return null; if (lo < best) { best = lo; n = [0, 0, 0]; n[i] = -1; } if (hi < best) { best = hi; n = [0, 0, 0]; n[i] = 1; } } return [n, best]; }
  /* where a point sits on the lifter: [distance along it from the hinge side, depth under its top face], or null */
  function onLift(b, l, slack = 0) { if (abs(l[2] - HINGE[2]) > HALF + 9 * K) return null; const x = l[0] - HINGE[0], y = l[1] - HINGE[1], c = cos(b.lift), s = sin(b.lift), u = x * c + y * s - S1[0], v = -x * s + y * c - S1[1], along = u * EDGE[0] + v * EDGE[1], deep = -(u * FACE[0] + v * FACE[1]); return along > 0 && along < LEN + 3 * K && deep > -slack && deep < 26 * K ? [along, deep] : null; }
  function pair(a, b) {
    for (const p of FEEL) {
      const ra = a.out(p), w = add(a.p, ra), rb = add(w, b.p, -1), l = b.inn(rb), on = onLift(b, l);
      if (on) { const c = cos(b.lift), s = sin(b.lift), n = [FACE[0] * c - FACE[1] * s, FACE[0] * s + FACE[1] * c, 0], x = l[0] - HINGE[0], y = l[1] - HINGE[1]; touch(a, ra, b, rb, b.out(n), on[1], { push: b.lv * (x * n[1] - y * n[0]), mu: b.lv > 0 ? .5 : .08, cap: (b.lv > 0 ? PUSH : REAR) * STEP }); continue; }
      const k = inside(l, BODY) || inside(l, WHEELS); if (k) touch(a, ra, b, rb, b.out(k[0]), k[1], { mu: .25 });
    }
  }
  /* two upright robots can never have their centres this close: push them straight apart */
  function apart(a, b) { const d = add(a.p, b.p, -1), L = hypot(d[0], d[2]), n = L > .001 ? [d[0] / L, 0, d[2] / L] : [1, 0, 0], O = [0, 0, 0]; if (a.Y[1] < .8 || b.Y[1] < .8) return; if (abs(d[1]) > .09) { if (L < .32) touch(a, O, b, O, n, 0, { mu: 0, push: .7, cap: .05 }); } else if (L < .27) touch(a, O, b, O, n, .27 - L, { mu: 0 }); }   // one on the other's back slides off
  /* how far the lifter reaches under the other robot, 0 to about 1 */
  function bite(b, foe) { let k = 0; for (const p of FEEL) { const on = onLift(b, b.inn(add(add(foe.p, foe.out(p)), b.p, -1)), 14 * K); if (on) k = max(k, 1 - on[0] / LEN); } return k; }

  /* ---------- the computer driver ---------- */
  function think(b, foe, dt, keen) {
    const m = b.mind; m.next -= dt; m.back -= dt; const d = [foe.p[0] - b.p[0], foe.p[2] - b.p[2]], L = hypot(...d) || 1, f = [b.X[0], b.X[2]], slow = hypot(b.v[0], b.v[2]) < .07;
    const deep = b.ready ? bite(b, foe) : 0; if (deep > .2) m.aim = (m.aim || 0) + dt * (deep > .38 ? 1 : .22); else m.aim = 0; if (m.aim > .04 + (1 - keen) * .25) { m.aim = 0; const end = abs(foe.X[0] * d[0] + foe.X[2] * d[1]) / L > .85; if (!end || Math.random() < .3) { b.fire(); m.hold = .3; } m.back = .45 + Math.random() * .3; if (end) m.bend = Math.random() < .5 ? -1 : 1; }   // wait until the lifter is well under, then push on while it rises; nose to nose or from behind it rarely works, so mostly back off
    m.hold = max(0, (m.hold || 0) - dt); if (m.hold) return void (b.drive = keen, b.turn = 0);
    if (abs(b.drive) > .3 && slow) m.stuck += dt; else m.stuck = max(0, m.stuck - dt * 2); if (m.stuck > .55) { m.stuck = 0; m.back = .35 + Math.random() * .4; m.bend = Math.random() < .5 ? -1 : 1; m.side = -m.side; }
    if (L < .55 && b.ready && !m.aim) m.dance = (m.dance || 0) + dt; else m.dance = 0; if (m.dance > .9 + m.luck) { m.dance = 0; m.luck = Math.random() * .8; m.back = .3 + Math.random() * .5; m.bend = Math.random() * 2 - 1; m.side = -m.side; }   // circling each other: break off and come again
    if (m.back > 0) { b.drive = -.75 * keen; b.turn = (m.bend || 0) * .5; return; } m.bend = 0;
    if (m.next <= 0) { m.next = .07 + (1 - keen) * .2 + Math.random() * .05; if (Math.random() < .04) m.side = -m.side;
      const look = -(foe.X[0] * d[0] + foe.X[2] * d[1]) / L, away = !b.ready, lead = min(.35, L * .3); let to = [foe.p[0] + foe.v[0] * lead, foe.p[2] + foe.v[2] * lead];   // look: 1 when the other robot faces me
      if (away) to = [b.p[0] - d[0] / L * .5 + d[1] / L * m.side * .5, b.p[2] - d[1] / L * .5 - d[0] / L * m.side * .5]; else if (abs(look) > .6 && L > .43) { const r = .5 * ((d[0] * foe.Z[0] + d[1] * foe.Z[2]) / L > .15 ? -1 : (d[0] * foe.Z[0] + d[1] * foe.Z[2]) / L < -.15 ? 1 : m.side); to = [foe.p[0] + foe.Z[0] * r, foe.p[2] + foe.Z[2] * r]; }   // the sides tip most easily: go round to one
      m.to = to.map(v => clamp(v, -SIDE + .28, SIDE - .28)); m.away = away; }
    const g = [m.to[0] - b.p[0], m.to[1] - b.p[2]], gl = hypot(...g) || 1, c = (f[0] * g[0] + f[1] * g[1]) / gl, s = (f[0] * g[1] - f[1] * g[0]) / gl, e = atan2(s, c); if (gl < .07) return void (b.drive = 0, b.turn = clamp(e, -1, 1));
    b.turn = clamp(e * 2.2, -1, 1); b.drive = keen * 1.15 * (c > .2 ? .35 + .65 * c : c < -.6 && m.away ? (b.turn = clamp((e > 0 ? e - PI : e + PI) * 2.2, -1, 1), -.8) : .05);
  }

  /* ---------- the match ---------- */
  function match(on = {}) {
    const bots = [new Bot(0), new Bot(1)], S = { bots, score: [0, 0], solo: [true, true], keen: [.8, .8], state: "ready", clock: 1, last: null, champ: null, best: 3 };
    let left = 0;
    function round() { bots.forEach(b => b.reset()); S.state = "ready"; S.clock = 1.1; S.last = null; }
    S.start = () => { S.score = [0, 0]; S.champ = null; round(); };
    function step(h) {
      if (S.state === "fight") bots.forEach((b, i) => S.solo[i] && think(b, bots[1 - i], h, S.keen[i]));
      if (S.state === "ready") bots.forEach(b => { b.drive = b.turn = 0; });
      bots.forEach(b => { b.move(h); b.v[1] -= G * h; b.frame(); }); hits.length = 0;
      bots.forEach(ground); if (hypot(...add(bots[0].p, bots[1].p, -1)) < .62) { pair(bots[0], bots[1]); pair(bots[1], bots[0]); apart(...bots); }
      for (let i = 0; i < 9; i++) for (const c of hits) solve(c);
      let bang = 0, at = null; for (const c of hits) if (c.b && c.vn < -.45 && -c.vn > bang) { bang = -c.vn; at = add(c.a.p, c.ra); } else if (!c.b && c.n[1] && c.vn < -1.1 && -c.vn * .6 > bang) { bang = -c.vn * .6; at = add(c.a.p, c.ra); } if (bang) on.bang?.(bang, at);
      for (const b of bots) {
        const s = hypot(...b.w); if (s > 16) b.w = b.w.map(v => v * 16 / s); b.v = b.v.map(v => clamp(v, -5, 5) * (1 - .15 * h)); b.w = b.w.map(v => v * (1 - .5 * h));
        b.p = add(b.p, b.v, h); const [x, y, z, w] = b.q, [a, c, e] = b.w.map(v => v * h / 2), q = [x + a * w + c * z - e * y, y - a * z + c * w + e * x, z + a * y - c * x + e * w, w - a * x - c * y - e * z], l = hypot(...q); b.q = q.map(v => v / l); b.frame();
        b.down = b.Y[1] < .3 ? b.down + h : 0;
      }
      S.clock -= h;
      if (S.state === "ready" && S.clock <= 0) { S.state = "fight"; S.clock = 40; on.go?.(); }
      else if (S.state === "fight") { const out = bots.map(b => b.down > 1.1); if (out[0] || out[1] || S.clock <= 0) { S.last = out[0] === out[1] ? -1 : out[0] ? 1 : 0; if (S.last >= 0 && ++S.score[S.last] >= S.best) S.champ = S.last; S.state = "over"; S.clock = S.champ == null ? 1.7 : 3.4; on.over?.(S.last, S.champ); } }
      else if (S.state === "over" && S.clock <= 0) { if (S.champ == null) round(); else if (S.loop) S.start(); else { S.clock = 0; S.state = "done"; on.done?.(); } }
    }
    S.tick = dt => { left = min(left + dt, .1); while (left >= STEP) { left -= STEP; step(STEP); } };
    S.bite = i => bite(bots[i], bots[1 - i]); S.step = step; S.round = round; round(); return S;
  }
  return { match, K, COM, HINGE, REST, AXLE, SIDE, STEP };
})();
