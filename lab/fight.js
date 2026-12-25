/* The ECE 385 fighting game. step() follows square_1.sv and square_2.sv frame by
   frame; draw() follows Color_Mapper.sv. The computer player, the walls and the
   "one key press, one hit" rule are extra and only change the keys that go in. */
((root, make) => { if (typeof module === "object") module.exports = make(); else root.Fight = make(); })(this, () => {
  "use strict";
  const FLOOR = 359, X10 = 1023;
  const reset = x => ({ st: "start", r: true, x, y: FLOOR, vy: 0, ny: 0, hp: 100, dead: false });
  const isRight = f => f.st !== "start" && f.r, hits = f => f.st === "attack2_1";

  /* next state from the current one, the keys and what happened this frame */
  function next(f, k, hurt) {
    const { st, r } = f, ground = f.y >= FLOOR, to = (s, right = r) => [s, right], walk = /^walk/.test(st);
    if (st === "start") return to("stand", true);
    if (st === "halt") return to("halt");
    if (st === "hurt") return to(f.dead ? "halt" : ground ? "stand" : "air");
    if (st === "attack2_1") return to(ground ? "stand" : "air");
    if (st[0] === "a" && st !== "air") return hurt ? to("hurt") : to(st === "attack1" ? r ? "attack1_1" : "attack2" : st === "attack1_1" ? "attack2" : "attack2_1");
    if (st === "stand" || walk) {
      if (hurt) return to("hurt");
      if (k.right) return to(walk && r ? cycle(st) : "walk1", true); if (k.left) return to(walk && !r ? cycle(st) : "walk1", false);
      return to(k.up ? "jump" : k.attack ? "attack1" : "stand");
    }
    if (st === "jump") return hurt ? to("hurt") : k.right ? to("glide", true) : k.left ? to("glide", false) : to(k.attack ? "attack1" : ground ? "stand" : "air");
    if (st === "glide") return (r ? k.left : k.right) ? to("glide", !r) : to(ground ? "stand" : "glide"); // keeps drifting until it lands
    return k.right ? to("glide", true) : k.left ? to("glide", false) : to(ground ? "stand" : "air"); // air
  }
  const WALK = ["walk1", "walk1_1", "walk2", "walk2_1", "walk3", "walk3_1", "walk4", "walk4_1"], cycle = s => WALK[(WALK.indexOf(s) + 1) % 8];

  function advance(f, k, hurt) {
    const [st, r] = next(f, k, hurt), ground = f.y >= FLOOR, vx = f.st[0] === "w" || f.st === "glide" ? f.r ? 2 : -2 : 0;
    return { st, r, x: f.x + vx & X10, y: f.y > FLOOR ? FLOOR : f.y + f.ny & X10, vy: f.ny, ny: (ground ? f.st === "jump" ? -20 : 0 : f.vy + 1) & X10, hp: hurt && f.hp >= 0 ? f.hp - 10 : Math.max(0, f.hp), dead: f.hp <= 0 };
  }
  /* one 60 Hz frame for both players */
  function step(a, b, ka, kb) {
    const d = a.x - b.x, near = f => d > 0 && d < 100 && isRight(f) || d < 0 && d > -100 && !isRight(f), nearA = d < 0 && d > -100 && isRight(a) || d > 0 && d < 100 && !isRight(a);
    return [advance(a, ka, hits(b) && near(b)), advance(b, kb, hits(a) && nearA)];
  }
  const sprite = f => ({ hurt: "hurt", halt: "hurt", attack1: "attack1", attack1_1: "attack1", attack2: "attack2", attack2_1: "attack2", jump: "jump", air: "jump", glide: "jump" })[f.st] || (f.st[0] === "w" ? f.st.slice(0, 5) : "standing");

  /* ---------- a match: keys in, picture out ---------- */
  const PACE = [7, 15];   // frames the computer waits before a hit
  const NAMES = ["standing", "attack1", "attack2", "walk1", "walk2", "walk3", "walk4", "hurt", "jump"], AT = { face1: [160, 400, 40, 40], face2: [200, 400, 40, 40], back: [0, 500, 320, 240] };
  [...NAMES.slice(0, 8).map(n => 1 + n), ...NAMES.map(n => 2 + n)].forEach((n, i) => AT[n] = [i % 4 * 160, (i >> 2) * 100, 160, 100]);
  // music_font.sv: 480 notes, f is a rest
  const NOTE = [261, 293, 329, 349, 392, 440, 493, 523, 587, 659, 698, 783, 880, 987], TUNE = "ffff24555556777778666654455524555556777778666654455524555557888889aaaa98955556777788955557666677666624555556777778666654455524555556777778666654455524555557888889aaaa98955556777788955557666654555566777788999964222222aaaa75333333666677666666999999a99999888888899999999999a99999887766555556777789887766778899888878999987667766555564555556777767887788998877555556778899aa558877f86655f65599ffffaaffff99999998ffff88ffff77ffff66776665f56799f567aaf5679999bb98ffff88ffff77ffff66776655ffff";
  function match(img) {
    const m = { a: reset(100), b: reset(380), on: false, over: null, solo: true, demo: false, frame: 0 }, held = [{}, {}], hit = [0, 0], plan = [{ until: 0 }, { until: 0 }]; let shake = 0, music = null;
    m.start = () => { m.reset(); m.on = true; };
    m.reset = () => { m.a = reset(100); m.b = reset(380); m.on = false; m.over = null; m.frame = 0; hit.fill(0); plan[0] = { until: 0 }; plan[1] = { until: 0 }; m.release(); };
    m.key = (p, name, down) => { if (name === "attack") { if (down && !held[p].attack) hit[p] = 10; held[p].attack = down; } else held[p][name] = down; };
    m.release = () => { held[0] = {}; held[1] = {}; };
    // a waiting hit goes first, because the hardware reads the direction keys before the attack key
    function input(p, f) {
      const h = held[p]; if (p && m.frame < 4) return { left: true };   // player 2 starts by turning round
      if (hit[p] > 0) { hit[p]--; if (f.st[0] === "a" && f.st !== "air") hit[p] = 0; else return { attack: f.st === "stand" || f.st[0] === "w" }; }
      return { left: h.left && f.x > 2 && f.x < 700, right: h.right && (f.x < 478 || f.x > 700), up: h.up };
    }
    function computer(p, f, foe) {
      const h = held[p], gap = foe.x - f.x, dist = Math.abs(gap), side = gap > 0, to = side ? "right" : "left"; let q = plan[p];
      if (m.frame >= q.until) { const r = Math.random(); q = plan[p] = dist > 92 ? { go: to, until: m.frame + 8 + r * 14 } : r < .1 ? { go: side ? "left" : "right", until: m.frame + 10 + r * 160 } : r < .15 ? { up: true, go: to, until: m.frame + 20 } : { until: m.frame + PACE[0] + Math.random() * PACE[1], hit: true }; }
      h.left = q.go === "left"; h.right = q.go === "right"; h.up = !!q.up && f.y >= FLOOR;
      if (q.hit && m.frame + 1 >= q.until && dist < 100) { if (f.r === side) hit[p] = 8; else { h[to] = true; plan[p] = { go: to, until: m.frame + 3 }; } }
    }
    m.tick = () => {
      if (!m.on) return; m.frame++; if (m.solo || m.demo) computer(1, m.b, m.a); if (m.demo) computer(0, m.a, m.b);
      const hp = m.a.hp + m.b.hp; [m.a, m.b] = step(m.a, m.b, input(0, m.a), input(1, m.b)); if (m.a.hp + m.b.hp < hp) shake = 5;
      if (m.a.dead || m.b.dead) { m.on = false; m.over = m.a.dead && m.b.dead ? "draw" : m.b.dead ? 0 : 1; m.release(); }
    };
    m.draw = (g, tm) => {
      g.imageSmoothingEnabled = false; const put = (n, x, y, flip, s = 1) => { const [sx, sy, w, h] = AT[n]; g.save(); g.translate(x + (flip ? w * s : 0), y); g.scale(flip ? -s : s, s); g.drawImage(img, sx, sy, w, h, 0, 0, w, h); g.restore(); };
      const wob = shake > 0 ? (shake-- % 2 ? 2 : -2) : 0; g.fillStyle = "#000"; g.fillRect(0, 0, 640, 480); put("back", wob, 0, false, 2);
      const who = [[m.b, "2"], [m.a, "1"]]; for (const [f, n] of who) { const x = f.x > 700 ? f.x - 1024 : f.x; put(n + (n === "1" && sprite(f) === "jump" ? "walk1" : sprite(f)), x, f.y, !isRight(f) && f.st !== "start" || f.st === "start" && n === "2"); }
      g.fillStyle = "#ff0000"; g.fillRect(0, 35, 41 + Math.max(0, m.a.hp) * 2, 21); const w = Math.max(0, m.b.hp) * 2; g.fillRect(600 - w, 35, 40 + w, 21); put("face1", 0, 35); put("face2", 600, 35, true);
      if (m.on || m.demo) return;
      const mid = (s, y, z, c = "#fff") => { g.font = `${z}px "ZCOOL QingKe HuangYou", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = z / 6; g.strokeStyle = "#0b0a24"; g.lineJoin = "round"; g.strokeText(s, 320, y); g.fillStyle = c; g.fillText(s, 320, y); };
      g.fillStyle = "rgba(8,6,30,.55)"; g.fillRect(0, 0, 640, 480);
      if (m.over == null) mid("Ready to fight?", 190, 80); else mid(m.over === "draw" ? "Double K.O." : m.solo ? m.over === 0 ? "You win" : "You lose" : `Player ${m.over + 1} wins`, 190, 84, m.over === 1 && m.solo ? "#ff8a78" : "#ffd98a");
      if (tm % 1.2 < .8) mid(`${m.touch ? "Tap" : "Click or press Enter"} to ${m.over == null ? "start" : "play again"}`, 292, 32);
    };
    /* the tune from music_font.sv: one note every 90 ms, square wave */
    m.sound = on => {
      if (on && !music) { const A = new (window.AudioContext || window.webkitAudioContext)(), o = A.createOscillator(), v = A.createGain(); o.type = "square"; v.gain.value = 0; o.connect(v).connect(A.destination); o.start(); music = { A, o, v, i: 0, at: 0 }; music.timer = setInterval(() => { if (!music.on) return; if (music.at < A.currentTime) music.at = A.currentTime + .03; while (music.at < A.currentTime + .4) { const n = parseInt(TUNE[music.i], 16), hz = NOTE[n]; if (hz && n !== 15) o.frequency.setValueAtTime(hz, music.at); v.gain.setValueAtTime(n === 15 ? 0 : .028, music.at); music.i = (music.i + 1) % TUNE.length; music.at += .09; } }, 120); }
      if (music) { music.on = on; if (on) music.A.resume(); else { music.v.gain.cancelScheduledValues(0); music.v.gain.value = 0; music.at = 0; } }
    };
    return m;
  }
  return { reset, step, sprite, isRight, match };
});
