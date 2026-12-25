/* The arcade inside the computer: five small games on one 960 x 720 canvas. Titles and rules are in profile.js (arcade).
   Each game has start, tick, draw and, when it needs them, down / move / up (pointer) and key. */
window.Games = (room, U) => {
  const { el } = U, W = 960, H = 720, PI = Math.PI, touch = matchMedia("(pointer:coarse)").matches;
  const RED = "#ff6a52", BLUE = "#4f95f0", BONE = "#f3e6d6", YEL = "#f2be2c", BG = "#0e1530", SOFT = "#a9b8e0", LINE = "#2a3a72";
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rand = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), cR = rgb(RED), cB = rgb(BLUE), cY = rgb(YEL), cO = rgb(BONE);
  const lerpC = (a, b, k) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k))).join()})`;
  const best = { get: k => { try { return JSON.parse(localStorage.getItem("arcade-" + k)); } catch { return null; } }, low(k, v) { const b = this.get(k); if (b == null || v < b) this.put(k, v); }, high(k, v) { const b = this.get(k); if (b == null || v > b) this.put(k, v); }, put(k, v) { try { localStorage.setItem("arcade-" + k, JSON.stringify(v)); } catch {} } };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const big = () => innerWidth < 860 ? 1.5 : 1;                           // larger lettering on phones
  const text = (c, s, x, y, z = 30, k = BONE, a = "left", f = room.BODY, w = 600) => { c.fillStyle = k; c.textAlign = a; c.textBaseline = "alphabetic"; c.font = `${f === room.DISP ? 400 : w} ${z * big()}px ${f}`; c.fillText(s, x, y); };
  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); };
  const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.stroke(); };
  let say = () => {};                                                     // status line in the panel, set by controls()

  /* ---------- 1. Hidden Charges: rebuild a potential map by placing charges ---------- */
  const field = (() => {
    const N = 80, S = 440, X = [26, 494], Y = 128, SETS = [[1], [1, -1], [1, 1, -1], [1, -1, -1], [1, -1, 1, -1]];
    const pic = () => { const c = document.createElement("canvas"); c.width = c.height = N; return { c, g: c.getContext("2d"), u: new Float32Array(N * N) }; }, A = pic(), B = pic(), zero = rgb("#18224e");
    let lv = 0, goal = [], mine = [], sel = 0, grab = -1, match = 0, time = 0, won = 0;
    const paint = (p, Q) => { const im = p.g.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0; for (const q of Q) v += q.q / Math.hypot((i + .5) / N - q.x, (j + .5) / N - q.y, .05); const u = Math.tanh(v * .2), k = j * N + i, a = Math.abs(u), e = u > 0 ? cR : cB; p.u[k] = u; for (let n = 0; n < 3; n++) im.data[k * 4 + n] = mix(zero[n], e[n], a); im.data[k * 4 + 3] = 255; } p.g.putImageData(im, 0, 0); };
    const compare = () => { let d = 0; for (let i = 0; i < N * N; i++) d += Math.abs(A.u[i] - B.u[i]); match = Math.exp(-d / (N * N) * 3.4); };
    function level() { const s = SETS[lv]; goal = []; for (const q of s) { let p, n = 0; do p = { q, x: rand(.14, .86), y: rand(.14, .86) }; while (n++ < 300 && goal.some(o => Math.hypot(o.x - p.x, o.y - p.y) < .3)); goal.push(p); } mine = s.map((q, i) => ({ q, x: (i + 1) / (s.length + 1), y: .5 })); sel = 0; grab = -1; won = 0; paint(A, goal); paint(B, mine); compare(); }
    const check = () => { if (!won && match > .905) { won = .001; mine.forEach(m => m.hit = 1); } };
    const place = (i, x, y) => { mine[i].x = clamp(x, .03, .97); mine[i].y = clamp(y, .03, .97); paint(B, mine); compare(); };
    const o = {
      name: "field", on: false, keys: [["Move", "Drag, or arrow keys"], ["Next charge", "Space"]],
      start() { lv = 0; time = 0; o.on = true; level(); }, prep() { lv = 1; level(); },
      tick(dt) { if (won) { won += dt; if (won > 1.7) { if (++lv < SETS.length) level(); else { lv--; o.on = false; best.low("field", Math.round(time)); o.end = ["All five maps rebuilt", `Time ${clock(time)}`]; } } } else time += dt; say(`Map ${lv + 1} of ${SETS.length}, match ${Math.round(match * 100)}%`); },
      draw(c) {
        text(c, "Target", X[0], 100, 32); text(c, "Yours", X[1], 100, 32); text(c, o.on ? clock(time) : "", W - 26, 100, 32, SOFT, "right");
        c.imageSmoothingEnabled = true; [A, B].forEach((p, i) => { c.save(); c.beginPath(); c.roundRect(X[i], Y, S, S, 16); c.clip(); c.drawImage(p.c, X[i], Y, S, S); c.restore(); });
        const draw = (x0, q, i, ghost) => { const x = x0 + q.x * S, y = Y + q.y * S; c.lineWidth = 5; c.strokeStyle = BONE; c.fillStyle = q.q > 0 ? "#c23525" : "#1d56a8"; const r = 24 * Math.min(1.25, big()); if (!ghost) disc(c, x, y, r); ring(c, x, y, r); c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + 10, y); if (q.q > 0) { c.moveTo(x, y - 10); c.lineTo(x, y + 10); } c.stroke(); if (!ghost && i === sel && o.on && !touch) { c.lineWidth = 2; ring(c, x, y, r + 8); } };
        mine.forEach((q, i) => draw(X[1], q, i)); if (won) goal.forEach(q => draw(X[0], q, -1, true));
        const y = 610; c.fillStyle = LINE; c.beginPath(); c.roundRect(X[0], y, W - 52, 26, 13); c.fill(); c.fillStyle = won ? YEL : lerpC(cB, cR, match); c.beginPath(); c.roundRect(X[0], y, Math.max(26, (W - 52) * match), 26, 13); c.fill();
        text(c, won ? "Rebuilt" : `Match ${Math.round(match * 100)}%`, X[0], 690, 32, won ? YEL : BONE); text(c, `${lv + 1} of ${SETS.length}`, W - 26, 690, 32, SOFT, "right");
      },
      down(x, y) { if (won) return; const p = mine.map((q, i) => [Math.hypot(X[1] + q.x * S - x, Y + q.y * S - y), i]).sort((a, b) => a[0] - b[0])[0]; if (p[0] < 70) { grab = sel = p[1]; o.move(x, y); } },
      move(x, y) { if (grab >= 0 && !won) place(grab, (x - X[1]) / S, (y - Y) / S); },
      up() { grab = -1; check(); },
      key(k, v, e) { const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k]; if (!v) return check(); if (won) return; if (k === "act" && !e.repeat) sel = (sel + 1) % mine.length; if (D) place(sel, mine[sel].x + D[0] * (e.repeat ? .02 : .01), mine[sel].y + D[1] * (e.repeat ? .02 : .01)); },
      debug: { solve() { goal.forEach((g, i) => { mine[i].x = g.x; mine[i].y = g.y; }); paint(B, mine); compare(); check(); }, off(d) { goal.forEach((g, i) => { mine[i].x = g.x + d; mine[i].y = g.y; }); paint(B, mine); compare(); return match; }, get match() { return match; } }
    }; return o;
  })();

  /* ---------- 2. Dark Scan: a maze seen only through a LiDAR ---------- */
  const scan = (() => {
    const SIZE = [[6, 4], [8, 6], [11, 8]], REACH = 4.2, RAYS = 190; let lv = 0, nx, ny, S, ox, oy, walls = [], pts = [], me, exit, seen, count = 0, time = 0, wave = 9, shot = 0, hold = null, held = 0, won = 0, go = {};
    function maze() {
      [nx, ny] = SIZE[lv]; S = Math.min(900 / nx, 600 / ny); ox = (W - nx * S) / 2; oy = 96 + (600 - ny * S) / 2; const id = (x, y) => y * nx + x, open = new Set(), key = (a, b) => a < b ? a + "_" + b : b + "_" + a, D = [[1, 0], [-1, 0], [0, 1], [0, -1]], vis = new Set([0]), st = [[0, 0]], ok = (x, y) => x >= 0 && y >= 0 && x < nx && y < ny;
      while (st.length) { const [x, y] = st[st.length - 1], n = D.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => ok(a, b) && !vis.has(id(a, b))); if (!n.length) { st.pop(); continue; } const m = n[Math.random() * n.length | 0]; open.add(key(id(x, y), id(...m))); vis.add(id(...m)); st.push(m); }
      walls = [[0, 0, nx, 0], [0, ny, nx, ny], [0, 0, 0, ny], [nx, 0, nx, ny]];
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { if (x + 1 < nx && !open.has(key(id(x, y), id(x + 1, y)))) if (Math.random() > .12) walls.push([x + 1, y, x + 1, y + 1]); else open.add(key(id(x, y), id(x + 1, y))); if (y + 1 < ny && !open.has(key(id(x, y), id(x, y + 1)))) if (Math.random() > .12) walls.push([x, y + 1, x + 1, y + 1]); else open.add(key(id(x, y), id(x, y + 1))); }
      const dist = new Map([[0, 0]]), q = [[0, 0]]; let far = [0, 0]; while (q.length) { const [x, y] = q.shift(); far = [x, y]; for (const [a, b] of D) if (ok(x + a, y + b) && open.has(key(id(x, y), id(x + a, y + b))) && !dist.has(id(x + a, y + b))) { dist.set(id(x + a, y + b), dist.get(id(x, y)) + 1); q.push([x + a, y + b]); } }
      me = { x: .5, y: .5, a: 0 }; exit = [far[0] + .5, far[1] + .5]; o.path = { open, id, key }; seen = false; pts = []; won = 0; hold = null; shoot(true);
    }
    const cast = (x, y, dx, dy, max) => { let b = max; for (const [x1, y1, x2, y2] of walls) { if (x1 === x2) { if (!dx) continue; const t = (x1 - x) / dx, v = y + dy * t; if (t > 0 && t < b && v >= y1 && v <= y2) b = t; } else { if (!dy) continue; const t = (y1 - y) / dy, v = x + dx * t; if (t > 0 && t < b && v >= x1 && v <= x2) b = t; } } return b; };
    function shoot(free) {
      if (won) return; if (!free) count++; wave = 0; shot++; for (let i = 0; i < RAYS; i++) { const a = (i + Math.random()) / RAYS * 2 * PI, dx = Math.cos(a), dy = Math.sin(a), d = cast(me.x, me.y, dx, dy, REACH); if (d < REACH) pts.push([me.x + dx * d + rand(-.018, .018), me.y + dy * d + rand(-.018, .018), d / REACH, d, shot]); }
      const ex = exit[0] - me.x, ey = exit[1] - me.y, l = Math.hypot(ex, ey); if (l < REACH && cast(me.x, me.y, ex / l, ey / l, l) >= l) seen = true;
    }
    const o = {
      name: "scan", on: false, pads: [["left", "Left"], ["up", "Up"], ["down", "Down"], ["right", "Right"], ["act", "Scan"]], keys: [["Move", "W A S D or arrow keys"], ["Scan", "Space, or click"], ["Touch", "Hold to walk there, tap to scan"]],
      start() { lv = count = time = 0; go = {}; o.on = true; maze(); }, prep() { lv = 1; maze(); wave = 9; },
      tick(dt) {
        wave += dt * 7; if (won) { won += dt; if (won > 1.5) { if (++lv < SIZE.length) maze(); else { lv--; o.on = false; best.low("scan", count); o.end = ["You found every exit", `${count} scans, ${clock(time)}`]; } } return; }
        time += dt; held += dt; let dx = (go.right ? 1 : 0) - (go.left ? 1 : 0), dy = (go.down ? 1 : 0) - (go.up ? 1 : 0); if (!dx && !dy && hold && held > .16) { dx = hold[0] - me.x; dy = hold[1] - me.y; if (Math.hypot(dx, dy) < .08) dx = dy = 0; }
        const l = Math.hypot(dx, dy); if (l) { me.a = Math.atan2(dy, dx); me.x += dx / l * dt * 2.5; me.y += dy / l * dt * 2.5; }
        const r = .2; for (let n = 0; n < 2; n++) for (const [x1, y1, x2, y2] of walls) { const px = clamp(me.x, x1, x2), py = clamp(me.y, y1, y2), ex = me.x - px, ey = me.y - py, e = Math.hypot(ex, ey); if (e < r && e > 1e-6) { me.x = px + ex / e * r; me.y = py + ey / e * r; if (l && Math.random() < .5) pts.push([px + rand(-.03, .03), py + rand(-.03, .03), 0, 0, 0]); } }
        const e = Math.hypot(exit[0] - me.x, exit[1] - me.y); if (e < 1.1 && cast(me.x, me.y, (exit[0] - me.x) / e, (exit[1] - me.y) / e, e) >= e) seen = true; if (e < .3) won = .001; if (pts.length > 9000) pts.splice(0, 1000);
        say(`Maze ${lv + 1} of ${SIZE.length}, ${count} ${count === 1 ? "scan" : "scans"}`);
      },
      draw(c) {
        text(c, `Maze ${lv + 1} of ${SIZE.length}`, 26, 62, 32); text(c, `Scans ${count}`, W - 26, 62, 32, SOFT, "right"); const q = Math.max(3.4, S * .034) * Math.min(1.3, big());
        if (won) { c.strokeStyle = LINE; c.lineWidth = 4; c.globalAlpha = clamp(won * 2); c.beginPath(); for (const [a, b, d, e] of walls) { c.moveTo(ox + a * S, oy + b * S); c.lineTo(ox + d * S, oy + e * S); } c.stroke(); c.globalAlpha = 1; }
        for (const [x, y, k, d, n] of pts) { if (n === shot && d > wave) continue; c.fillStyle = lerpC(cR, cB, k); c.fillRect(ox + x * S - q / 2, oy + y * S - q / 2, q, q); }
        if (wave < REACH) { c.strokeStyle = BONE; c.globalAlpha = .5 * (1 - wave / REACH); c.lineWidth = 3; ring(c, ox + me.x * S, oy + me.y * S, wave * S); c.globalAlpha = 1; }
        if (seen) { const x = ox + exit[0] * S, y = oy + exit[1] * S; c.fillStyle = YEL; disc(c, x, y, S * .13); c.strokeStyle = YEL; c.lineWidth = 4; ring(c, x, y, S * .22); }
        c.save(); c.translate(ox + me.x * S, oy + me.y * S); c.rotate(me.a); c.fillStyle = BONE; disc(c, 0, 0, S * .17); c.fillStyle = "#1b2550"; c.beginPath(); c.roundRect(S * .02, -S * .1, S * .1, S * .2, S * .03); c.fill(); c.restore();
        if (won) text(c, "Out", W / 2, 62, 36, YEL, "center");
      },
      down(x, y) { hold = [(x - ox) / S, (y - oy) / S]; held = 0; }, move(x, y) { if (hold) hold = [(x - ox) / S, (y - oy) / S]; }, up() { if (hold && held <= .22) shoot(); hold = null; },
      key(k, v, e) { if (k === "act") { if (v && !e?.repeat) shoot(); } else go[k] = v; }, blur() { go = {}; hold = null; },
      debug: { get s() { return { me, exit, seen, count, lv, won, pts: pts.length, walls: walls.length }; }, warp() { me.x = exit[0]; me.y = exit[1]; } }
    }; return o;
  })();

  /* ---------- 3. Left or Right: a two-choice task with a better side that switches ---------- */
  const ports = (() => {
    const N = 40, HI = .8, LO = .2; let plan = [], log = [], n = 0, pick = -1, t = 0, got = 0, mice = { x: 0, y: 0 }, showing = false, bot = 0, top = 0;
    function deal() { plan = []; let side = Math.random() < .5 ? 0 : 1, left = 0; for (let i = 0; i < N; i++) { if (!left--) { side = 1 - side; left = 7 + Math.random() * 5 | 0; } plan.push({ side, win: [0, 1].map(k => Math.random() < (k === side ? HI : LO)) }); } }
    /* the learner keeps a value for each side and nudges it toward what it just got */
    const learner = () => { let sum = 0; for (let r = 0; r < 300; r++) { const q = [.5, .5]; for (const p of plan) { const k = Math.random() < 1 / (1 + Math.exp(-(q[1] - q[0]) * 6)) ? 1 : 0, w = p.win[k] ? 1 : 0; q[k] += .45 * (w - q[k]); sum += w; } } return Math.round(sum / 300); };
    const o = {
      name: "ports", on: false, pads: [["left", "Left"], ["right", "Right"]], keys: [["Left", "Left arrow or A"], ["Right", "Right arrow or D"], ["Or", "Click a side"]],
      start() { deal(); log = []; n = got = t = 0; pick = -1; showing = false; o.on = true; }, prep() { deal(); log = []; n = got = 0; pick = -1; showing = false; },
      tick(dt) { if (pick >= 0) { t += dt; if (t > .95) { pick = -1; t = 0; if (++n >= N) { o.on = false; showing = true; bot = learner(); top = plan.filter(p => p.win[p.side]).length; best.high("ports", got); o.end = null; say(`You got ${got}. The simple learner averages ${bot}. Always knowing the better side: ${top}.`); return; } } } say(`Turn ${Math.min(n + 1, N)} of ${N}, water ${got}`); },
      choose(k) { if (!o.on || pick >= 0) return; pick = k; t = 0; const w = plan[n].win[k]; log.push([k, w]); if (w) got++; },
      draw(c) {
        text(c, showing ? "How you did" : `Turn ${Math.min(n + 1, N)} of ${N}`, 26, 62, 32); text(c, `Water ${got}`, W - 26, 62, 32, BLUE, "right");
        const P = [[230, 236], [730, 236]];
        if (!showing) {
          P.forEach(([x, y], k) => { const live = pick === k && t > .34; c.fillStyle = "#1a2654"; c.beginPath(); c.roundRect(x - 120, y - 134, 240, 204, 26); c.fill(); c.fillStyle = live ? (log[log.length - 1][1] ? BLUE : "#44507f") : "#2a3a72"; disc(c, x, y - 8, 44); c.fillStyle = BG; disc(c, x, y - 8, 26); text(c, k ? "Right" : "Left", x, y - 82, 32, SOFT, "center"); });
          const u = pick < 0 ? 0 : t < .34 ? t / .34 : t < .66 ? 1 : 1 - (t - .66) / .29, e = u * u * (3 - 2 * u), bx = W / 2, by = 480, tx = pick < 0 ? bx : P[pick][0] + (pick ? -26 : 26), ty = 326; mice.x = mix(bx, tx, e); mice.y = mix(by, ty, e); mouse(c, mice.x, mice.y, pick < 0 ? 0 : (pick ? 1 : -1) * .75 * Math.sin(Math.min(1, u * 1.2) * PI / 2)); if (pick >= 0 && t > .34 && log[log.length - 1][1]) { const u = clamp((t - .34) / .26), s = 30 * u, x = P[pick][0], y = P[pick][1] - 6 - 18 * u; c.fillStyle = "#b5d6ff"; c.beginPath(); c.moveTo(x, y - s * 1.4); c.bezierCurveTo(x + s * .5, y - s * .6, x + s, y - s * .1, x + s * .8, y + s * .4); c.bezierCurveTo(x + s * .5, y + s, x - s * .5, y + s, x - s * .8, y + s * .4); c.bezierCurveTo(x - s, y - s * .1, x - s * .5, y - s * .6, x, y - s * 1.4); c.fill(); }
        } else {
          [["You", got, YEL], ["Simple learner", bot, BLUE], ["Knowing the side", top, "#7f8fc4"]].forEach(([s, v, k], i) => { const y = 150 + i * 92; text(c, s, 26, y + 12, 32); c.fillStyle = k; const x = 370 + (big() > 1 ? 90 : 0), w = (W - 120 - x) * v / N; c.beginPath(); c.roundRect(x, y - 22, w, 46, 10); c.fill(); text(c, String(v), x + w + 16, y + 12, 32); });
          text(c, "Blocks: where the better side was. Dots: your choices.", 26, 508, big() > 1 ? 24 : 26, SOFT, "left", room.BODY, 400);
        }
        const x0 = 30, w = (W - 60) / N; if (showing) plan.forEach((p, i) => { c.fillStyle = "#2b478f"; c.fillRect(x0 + i * w, p.side ? 624 : 560, w, 52); }); else { c.fillStyle = "#151f47"; c.beginPath(); c.roundRect(x0, 556, W - 60, 124, 14); c.fill(); }
        log.forEach(([k, g], i) => { if (i === log.length - 1 && pick >= 0 && t < .34) return; const x = x0 + (i + .5) * w, y = k ? 650 : 586; c.fillStyle = c.strokeStyle = g ? "#9cc8ff" : "#8b97c4"; c.lineWidth = 3; g ? disc(c, x, y, 8) : ring(c, x, y, 7); });
        text(c, "L", x0 - 4, 545, 22, SOFT, "left"); text(c, "R", x0 - 4, 712, 22, SOFT, "left");
      },
      down(x) { o.choose(x > W / 2 ? 1 : 0); }, key(k, v, e) { if (v && !e?.repeat) { if (k === "left") o.choose(0); if (k === "right") o.choose(1); } },
      debug: { get plan() { return plan; }, get n() { return n; }, get got() { return got; } }
    };
    function mouse(c, x, y, r) {
      c.save(); c.translate(x, y); c.rotate(r); const f = "#c9cce4", d = "#aeb3d3", p = "#f2a9a0"; c.strokeStyle = p; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 74); c.bezierCurveTo(8, 118, -44, 108, -30, 150); c.stroke();
      c.fillStyle = d; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 34, 50, 13, 20, s * .5, 0, 7); c.fill(); } c.fillStyle = f; c.beginPath(); c.ellipse(0, 26, 42, 58, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { c.fillStyle = f; disc(c, s * 30, -38, 21); c.fillStyle = p; disc(c, s * 30, -38, 12); }
      c.fillStyle = f; c.beginPath(); c.moveTo(0, -92); c.bezierCurveTo(20, -88, 36, -50, 30, -24); c.bezierCurveTo(18, -8, -18, -8, -30, -24); c.bezierCurveTo(-36, -50, -20, -88, 0, -92); c.fill(); c.fillStyle = "#1b2550"; for (const s of [-1, 1]) disc(c, s * 14, -60, 5); c.fillStyle = p; disc(c, 0, -91, 6); c.restore();
    }
    return o;
  })();

  /* ---------- 4. Find the View: points that only make a picture from one direction ---------- */
  const view = (() => {
    const R = 270, cx = W / 2, cy = 374, l = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    const PIC = [
      ["Chair", c => { l(c, [70, 20], [70, 180]); l(c, [70, 104], [142, 104], [142, 180]); l(c, [70, 24], [58, 24]); c.fillRect(66, 96, 80, 16); c.fillRect(62, 18, 14, 82); }],
      ["Bicycle", c => { ring(c, 46, 134, 34); ring(c, 154, 134, 34); l(c, [46, 134], [78, 78], [134, 78], [98, 134], [46, 134]); l(c, [78, 78], [98, 134]); l(c, [154, 134], [130, 56], [148, 50]); l(c, [72, 62], [78, 78]); l(c, [60, 60], [86, 60]); }],
      ["Mouse", c => { c.beginPath(); c.ellipse(104, 122, 62, 40, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(60, 96); c.lineTo(12, 132); c.lineTo(64, 152); c.closePath(); c.fill(); disc(c, 68, 78, 22); c.lineWidth = 8; c.beginPath(); c.moveTo(162, 128); c.quadraticCurveTo(204, 118, 186, 66); c.stroke(); c.globalCompositeOperation = "destination-out"; disc(c, 44, 122, 6); disc(c, 68, 78, 10); c.globalCompositeOperation = "source-over"; }],
      ["Robot", c => { c.beginPath(); c.roundRect(38, 50, 124, 86, 26); c.fill(); l(c, [100, 50], [100, 26]); disc(c, 100, 22, 10); c.fillRect(24, 78, 12, 32); c.fillRect(164, 78, 12, 32); c.beginPath(); c.roundRect(66, 146, 68, 36, 10); c.fill(); c.globalCompositeOperation = "destination-out"; c.fillRect(66, 78, 16, 28); c.fillRect(118, 78, 16, 28); c.globalCompositeOperation = "source-over"; }],
      ["Microscope", c => { c.fillRect(44, 168, 116, 16); c.lineWidth = 16; c.beginPath(); c.arc(92, 108, 56, -.9, 1.35); c.stroke(); c.fillRect(56, 128, 66, 10); c.save(); c.translate(92, 66); c.rotate(-.42); c.fillRect(-14, -48, 28, 82); c.fillRect(-9, 34, 18, 18); c.restore(); }]
    ];
    let lv = 0, P = [], a = 0, b = 0, a0 = 0, b0 = 0, near = 0, won = 0, time = 0, drag = null, order = [], go = {};
    const basis = (a, b) => { const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); return [[ca, 0, -sa], [sa * sb, cb, ca * sb], [sa * cb, -sb, ca * cb]]; };
    function level() {
      const c = document.createElement("canvas"); c.width = c.height = 200; const g = c.getContext("2d", { willReadFrequently: true }); g.lineWidth = 11; g.lineCap = g.lineJoin = "round"; PIC[order[lv]][1](g); const d = g.getImageData(0, 0, 200, 200).data, on = []; for (let i = 0; i < 40000; i++) if (d[i * 4 + 3] > 128) on.push(i);
      a = b = 0; do { a0 = rand(-PI, PI); b0 = rand(-.7, .7); } while (Math.abs(Math.cos(a0) * Math.cos(b0)) > .62); const [r, u, f] = basis(a0, b0); P = [];
      for (let i = 0; i < 1100; i++) { const k = on[Math.random() * on.length | 0], x = (k % 200 + Math.random() - 100) / 100, y = -((k / 200 | 0) + Math.random() - 100) / 100, z = rand(-1, 1) * .95; P.push([0, 1, 2].map(n => r[n] * x + u[n] * y + f[n] * z)); } won = 0; drag = null; see();
    }
    const see = () => { const f = basis(a, b)[2], g = basis(a0, b0)[2]; near = Math.abs(f[0] * g[0] + f[1] * g[1] + f[2] * g[2]); if (!won && near > Math.cos(.075) && o.on) { won = .001; if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] < 0) { a0 += PI; b0 = -b0; } a0 += Math.round((a - a0) / (2 * PI)) * 2 * PI; } };
    const turn = (x, y) => { if (won) return; a += x; b = clamp(b + y, -1.35, 1.35); see(); };
    const o = {
      name: "view", on: false, keys: [["Turn", "Drag, or arrow keys"]],
      start() { order = PIC.map((_, i) => i).sort(() => Math.random() - .5); lv = time = 0; go = {}; o.on = true; level(); }, prep() { order = [0, 1, 2, 3, 4]; lv = 0; level(); },
      tick(dt) { if (won) { won += dt; const k = Math.min(1, dt * 7); a += (a0 - a) * k; b += (b0 - b) * k; near = 1; if (won > 1.9) { if (++lv < PIC.length) level(); else { lv--; o.on = false; best.low("view", Math.round(time)); o.end = ["Every picture found", `Time ${clock(time)}`]; } } } else { time += dt; const x = (go.right ? 1 : 0) - (go.left ? 1 : 0), y = (go.down ? 1 : 0) - (go.up ? 1 : 0); if (x || y) turn(x * dt * 1.1, y * dt * 1.1); } say(won ? `It's a ${PIC[order[lv]][0].toLowerCase()}` : `Picture ${lv + 1} of ${PIC.length}`); },
      draw(c) {
        const [r, u, f] = basis(a, b), h = won ? 1 : clamp((Math.acos(clamp(near)) - .08) / 1.1), col = won ? lerpC(cR, cY, clamp(won * 2)) : lerpC(cR, cB, h); c.strokeStyle = LINE; c.lineWidth = 3; ring(c, cx, cy, R * 1.12);
        c.fillStyle = col; const s = 6 * Math.min(1.3, big()); for (const p of P) { const x = p[0] * r[0] + p[1] * r[1] + p[2] * r[2], y = p[0] * u[0] + p[1] * u[1] + p[2] * u[2], z = p[0] * f[0] + p[1] * f[1] + p[2] * f[2], q = s * (won ? 1 : .8 + z * .25); c.globalAlpha = won ? 1 : .72 + z * .25; c.fillRect(cx + x * R - q / 2, cy - y * R - q / 2, q, q); } c.globalAlpha = 1;
        text(c, won ? PIC[order[lv]][0] : `Picture ${lv + 1} of ${PIC.length}`, 26, 62, 32, won ? YEL : BONE); text(c, o.on ? clock(time) : "", W - 26, 62, 32, SOFT, "right");
      },
      down(x, y) { drag = [x, y]; }, move(x, y) { if (drag) { turn(-(x - drag[0]) * .0052, (y - drag[1]) * .0052); drag = [x, y]; } }, up() { drag = null; }, key(k, v) { go[k] = v; }, blur() { go = {}; drag = null; },
      debug: { solve() { a = a0 + .03; b = b0; see(); }, peek(i) { order = [i, i, i, i, i]; level(); a = a0; b = b0; }, get near() { return near; } }
    }; return o;
  })();

  /* ---------- 5. Snake ---------- */
  const snake = (() => {
    const NX = 24, NY = 16, C = 38, ox = 24, oy = 92; let body = [], dir = [1, 0], turns = [], food = [0, 0], t = 0, score = 0, from = null;
    const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, drop = () => { do food = [Math.random() * NX | 0, Math.random() * NY | 0]; while (body.some(([x, y]) => x === food[0] && y === food[1])); };
    const steer = d => { const l = turns[turns.length - 1] || dir; if (d && l[0] !== -d[0] && l[0] !== d[0] && turns.length < 3) turns.push(d); };
    const o = {
      name: "snake", on: false, pads: [["left", "Left"], ["up", "Up"], ["down", "Down"], ["right", "Right"]], keys: [["Turn", "W A S D or arrow keys"], ["Touch", "Swipe"]],
      start() { body = [[7, 8], [6, 8], [5, 8], [4, 8]]; dir = [1, 0]; turns = []; score = t = 0; o.on = true; drop(); }, prep() { body = Array.from({ length: 12 }, (_, i) => i < 7 ? [14 - i, 6] : [8, i]); food = [18, 6]; score = 0; },
      tick(dt) { t += dt; const step = Math.max(.068, .145 - score * .0026); while (o.on && t > step) { t -= step; if (turns.length) dir = turns.shift(); const h = [body[0][0] + dir[0], body[0][1] + dir[1]], eat = h[0] === food[0] && h[1] === food[1]; if (h[0] < 0 || h[1] < 0 || h[0] >= NX || h[1] >= NY || body.some(([x, y], i) => i < body.length - (eat ? 0 : 1) && x === h[0] && y === h[1])) { o.on = false; if (score) best.high("snake", score); o.end = [`Score ${score}`, `Best ${best.get("snake") ?? score}`]; say(`Score ${score}, best ${best.get("snake") ?? score}`); return; } body.unshift(h); if (eat) { score++; drop(); } else body.pop(); } say(`Score ${score}`); },
      draw(c) { text(c, `Score ${score}`, 26, 62, 32); const b = best.get("snake"); if (b != null) text(c, `Best ${b}`, W - 26, 62, 32, SOFT, "right"); c.fillStyle = "#151f47"; c.beginPath(); c.roundRect(ox, oy, NX * C, NY * C, 14); c.fill(); c.fillStyle = YEL; disc(c, ox + (food[0] + .5) * C, oy + (food[1] + .5) * C, C * .34); c.lineCap = "round"; c.lineWidth = C * .72; for (let i = body.length - 1; i > 0; i--) { c.strokeStyle = lerpC(cR, cB, i / Math.max(8, body.length)); c.beginPath(); c.moveTo(ox + (body[i][0] + .5) * C, oy + (body[i][1] + .5) * C); c.lineTo(ox + (body[i - 1][0] + .5) * C, oy + (body[i - 1][1] + .5) * C); c.stroke(); } const [x, y] = body[0]; c.fillStyle = RED; disc(c, ox + (x + .5) * C, oy + (y + .5) * C, C * .42); c.fillStyle = BG; for (const s of [-1, 1]) disc(c, ox + (x + .5 + dir[0] * .14 - dir[1] * .17 * s) * C, oy + (y + .5 + dir[1] * .14 + dir[0] * .17 * s) * C, 4); c.lineCap = "butt"; },
      down(x, y) { from = [x, y]; }, move(x, y) { if (!from) return; const dx = x - from[0], dy = y - from[1]; if (Math.hypot(dx, dy) > 46) { steer(Math.abs(dx) > Math.abs(dy) ? D[dx > 0 ? "right" : "left"] : D[dy > 0 ? "down" : "up"]); from = [x, y]; } }, up() { from = null; }, key(k, v, e) { if (v && !e?.repeat) steer(D[k]); },
      debug: { get s() { return { body, dir, food, score }; }, steer: k => steer(D[k]) }
    }; return o;
  })();

  /* ---------- the screen, shared by all games ---------- */
  const ALL = { field, scan, ports, view, snake }, items = U.P.arcade; let cur = null, dirty = 0;
  const q = touch ? .75 : 1, tex = room.cv(W * q, H * q, c => { c.save(); c.scale(q, q); c.fillStyle = BG; c.fillRect(0, 0, W, H); if (cur) { cur.draw(c); if (!cur.on && !(cur === ports && ports.debug.n >= 40)) cover(c); } c.restore(); });
  function cover(c) { c.fillStyle = "#0e1530c8"; c.fillRect(0, 0, W, H); const it = items.find(i => i.id === cur.name), e = cur.end; text(c, e ? e[0] : it.title, W / 2, 330, 72, BONE, "center", room.DISP); text(c, e ? e[1] : touch ? "Tap to start" : "Click to start", W / 2, 400, 34, e ? YEL : SOFT, "center"); if (e) text(c, touch ? "Tap to play again" : "Click to play again", W / 2, 456, 28, SOFT, "center"); }
  function show(i) { const g = i >= 0 ? ALL[items[i].id] : null; if (g === cur) return; if (cur) { cur.on = false; cur.blur?.(); } cur = g; if (cur) { cur.end = null; cur.prep(); dirty = 3; was = false; } }
  function begin() { if (!cur) return; cur.end = null; cur.start(); label?.(); document.activeElement?.blur?.(); }
  let label = null, was = false, cool = 0;
  function tick(dt) { if (!cur) return; cool -= dt; if (cur.on) { cur.tick(dt); dirty = 2; } if (was !== cur.on) { was = cur.on; label?.(); if (!cur.on) cool = .6; } if (dirty > 0) { dirty--; tex.redraw(); } }
  const KEY = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", Space: "act" };
  function key(e, down) { const k = KEY[e.code]; if (!cur || !k || e.ctrlKey || e.metaKey || e.altKey) return false; if (!cur.on) { if (!down || k !== "act" || e.repeat || cool > 0 || document.activeElement?.tagName === "BUTTON") return false; e.preventDefault(); begin(); return true; } e.preventDefault(); cur.key?.(k, down, e); return true; }
  function pointer(type, x, y) { if (!cur) return; if (!cur.on) { if (type === "up" && cool <= 0) begin(); return; } cur[type]?.(x, y); }
  addEventListener("blur", () => cur?.blur?.());
  function controls(i) {
    const g = ALL[items[i].id], line = el("p", { className: "say" }), go = el("button", { type: "button", className: "main", onclick: () => begin() }); line.setAttribute("aria-live", "off"); const b = best.get(g.name); say = s => { if (line.textContent !== s) line.textContent = s; };
    label = () => { go.textContent = g.on ? "Restart" : g.end || was ? "Play again" : "Start"; }; go.textContent = "Start"; if (b != null) line.textContent = `Your best: ${{ field: clock(b), view: clock(b), scan: `${b} scans`, ports: `${b} drops of water`, snake: b }[g.name]}`;
    const pad = ([k, n]) => { const p = el("button", { type: "button", className: "pad", textContent: n }), f = v => e => { e.preventDefault(); p.classList.toggle("on", v); if (!g.on) return; g.key(k, v, {}); }; p.addEventListener("pointerdown", e => { p.setPointerCapture(e.pointerId); f(true)(e); }); for (const x of ["pointerup", "pointercancel"]) p.addEventListener(x, f(false)); p.addEventListener("contextmenu", e => e.preventDefault()); return p; };
    return el("div", { className: "ctl" }, el("div", { className: "row" }, go), line, touch && g.pads ? el("div", { className: "pads arc" }, ...g.pads.map(pad)) : null, touch ? null : el("dl", { className: "keys" }, ...g.keys.filter(k => k[0] !== "Touch").flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", { textContent: b })])));
  }
  return { tex, show, tick, key, pointer, controls, W, H, debug: ALL, get cur() { return cur; } };
};
