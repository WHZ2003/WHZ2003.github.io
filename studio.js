/* Camera, input, tour, scan, music */
(() => { const begin = async () => {
  const U = window.UI, T = window.THREE, { $, t, Z } = U, body = document.body, cvs = $("#stage");
  if (!T) return U.no3d();
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: cvs, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { return U.no3d(); }
  const touch = matchMedia("(pointer:coarse)").matches, still = matchMedia("(prefers-reduced-motion:reduce)").matches, PI = Math.PI;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? 1.6 : 2));
  const rest = () => new Promise(r => setTimeout(r));                        // the room is built in steps, so that a click on the résumé is never kept waiting
  const room = window.buildRoom(renderer, U), { scene, R } = room; await rest(); const inner = buildInner(); await rest(); const bench = window.Bench(room, U); await rest(); const arena = window.Arena(room, U); await rest(); const sky = window.Sky(room, U); await rest();
  const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const cam = new T.PerspectiveCamera(30, 1, .05, 220), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

  /* ---------- state ---------- */
  const S = { mode: "orbit", back: "orbit", zone: null, idx: -1, dir: -1, hero: true, tour: null, scan: false, night: 1, nightTo: 1 };
  const orb = { th: PI / 4, ph: .98, zoom: 1, tth: PI / 4, tph: .98, tz: 1 }, me = { x: .3, z: 2.55, yaw: .1, pitch: -.06, goal: null };
  const now = { p: v3(16, 12, 16), l: v3(0, 1.4, 0), f: 30 }, from = { p: v3(), l: v3(), f: 30 }; let k = 1, dur = 1, off = { x: 0, y: 0 }, W = 1, H = 1, idle = 0, busy = false;
  let free0 = [.4, .9];                                                      // phones: the strip between the introduction and the navigation, where the room goes
  const low = () => H <= 480 && W >= 560, wide = () => W > 860 || low(), tan = f => Math.tan(f * PI / 360);
  const fly = (s = 1.15) => { from.p.copy(now.p); from.l.copy(now.l); from.f = now.f; k = 0; dur = still ? .01 : s; };

  function frameTo({ c, n, w, h }, f) {
    const open = body.dataset.panel === "1", pw = open && wide() ? (low() ? Math.min(356, W * .46 + 16) : 410) / W : 0, fw = (1 - pw) * .88, fh = open && !wide() ? .4 : S.tour ? .62 : .72;
    const d = Math.max(w / 2 / (tan(f) * cam.aspect * fw), h / 2 / (tan(f) * fh));
    return { p: c.clone().addScaledVector(n.clone().normalize(), d), l: c, f, ox: -pw / 2, oy: open && !wide() ? -.2 : S.tour ? -.08 : -.02 };
  }
  function goal() {
    if (S.mode === "walk") { const p = v3(me.x, 1.72, me.z); return { p, l: p.clone().add(v3(-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch))), f: wide() ? 60 : 72, ox: 0, oy: 0 }; }
    if (S.mode === "focus") return frameTo(room.VIEW[S.zone](S.idx), 38);
    if (S.mode === "inner") return S.dir >= 0 ? frameTo(inner.files.view(S.dir, S.idx), 44) : S.idx >= 0 ? frameTo(inner.view(S.idx), 44) : inner.home();
    const hero = S.hero, f = 30, fw = hero && wide() ? (W < 1150 && !low() || W < 740 ? .56 : .6) : .95, fh = hero ? (wide() ? .76 : clamp((free0[1] - free0[0]) * .95, .25, .6)) : .74;
    const r = Math.max(7.2 / (tan(f) * cam.aspect * fw), 5.3 / (tan(f) * fh)) * orb.zoom, c = v3(0, 1.45, 0);
    return { p: v3(Math.sin(orb.th) * Math.sin(orb.ph), Math.cos(orb.ph), Math.cos(orb.th) * Math.sin(orb.ph)).multiplyScalar(r).add(c), l: c, f, ox: hero && wide() ? (low() ? .24 : W < 1150 ? .205 : .185) : 0, oy: hero ? (wide() ? -.035 : (free0[0] + free0[1]) / 2 - .51) : -.04 };
  }

  const playing = () => S.mode === "inner" && S.dir === U.ARC && S.idx >= 0;

  /* ---------- switching views ---------- */
  const here = () => S.tour ? "" : S.mode === "inner" ? (S.dir === U.ARC ? U.path("arcade", S.idx) : U.path("exp", S.dir < 0 ? S.idx : -1)) : S.zone ? U.path(S.zone, S.idx) : S.scan ? U.path("scan") : "";
  function sync() {
    if (body.dataset.ready && $("#text").hidden) U.at(here());
    $("#tip").hidden = true; look = mx >= 0;                              // the view is about to change: look again once it has settled
    body.dataset.mode = S.mode; body.dataset.hero = S.hero ? 1 : 0; body.dataset.tour = S.tour ? 1 : 0;
    U.mark(S.zone && S.mode !== "orbit" ? S.zone : S.scan ? "scan" : S.mode === "orbit" ? "home" : "");
    $("#back").hidden = S.mode !== "inner"; $("#bWalk").setAttribute("aria-pressed", S.mode === "walk"); $("#joy").hidden = !(touch && S.mode === "walk");
    const h = { walk: touch ? "Stick to move, drag to look, tap objects" : "WASD to move, drag to look, click the floor to walk, Esc to leave", inner: `${wide() && !low() ? "You are inside the screen. " : ""}Pick a chapter, a folder or a game.` }[S.mode];
    U.hint(U.cur || S.tour ? null : S.scan && S.mode === "orbit" ? "The room as a LiDAR sees it. Press Scan again to restore it." : h);
    inner.files.games.show(playing() ? S.idx : -1);
    bench.show(S.mode === "focus" && S.zone === "fpga" ? S.idx : -1); arena.show(S.mode === "focus" && S.zone === "bots" && S.idx >= 0);
    bot.to(room.STOP[S.zone] || (S.mode === "walk" ? [1.55, .5] : null) || (S.scan && S.mode === "orbit" ? room.STOP.scan : room.STOP.home));
  }
  function open(z, i = -1) {
    if (busy) return;
    if (z === "home") return home();
    if (z === "scan") { if (S.tour) endTour(true); return scan(); }
    if (z === "exp") return S.mode === "inner" ? chapter(i) : enter(i);
    if (z === "arcade") return S.mode === "inner" ? folder(U.ARC, i) : enter(-1, () => folder(U.ARC, i));
    if (z === "dir") return i === S.dir && S.idx < 0 ? close() : folder(i);
    if (z === "crs") return folder(S.dir, i);
    if (S.mode === "inner") return leave(() => open(z, i));
    if (S.tour) endTour(true); if (S.scan) scan(false);
    if (S.mode !== "focus") S.back = S.mode;
    if (z !== "about" && i < 0 && Z[z].items.length === 1) i = 0;
    S.mode = "focus"; S.zone = z; S.idx = i; S.hero = false; me.goal = null; U.panel(z, i); sync(); fly();
  }
  function close() {
    if (busy) return;
    if (S.tour) return endTour();
    if (S.mode === "inner") { if (S.idx >= 0 || S.dir >= 0) { S.idx = S.dir = -1; U.closePanel(); sync(); return fly(.9); } return leave(); }
    if (S.mode === "focus") { S.mode = S.back; S.zone = null; S.idx = -1; U.closePanel(); sync(); return fly(1); }
    if (S.mode === "walk") { S.mode = "orbit"; sync(); fly(1.2); }
  }
  function home() {
    if (S.mode === "inner") return leave(home);
    endTour(true); U.closePanel(); if (S.scan) scan(false); Object.assign(S, { mode: "orbit", back: "orbit", zone: null, idx: -1, hero: true }); Object.assign(orb, { tth: PI / 4, tph: .98, tz: 1 }); orb.th = ((orb.th + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; sync(); fly(1.2);
  }
  function overview() { endTour(true); U.closePanel(); Object.assign(S, { mode: "orbit", back: "orbit", zone: null, idx: -1, hero: false }); sync(); fly(1.2); }

  /* into and out of the screen */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function enter(i = -1, then) {
    endTour(true); if (S.mode !== "focus") S.back = S.mode; U.closePanel(); S.mode = "focus"; S.zone = "exp"; S.idx = -1; S.hero = false; sync(); fly(.9); busy = true;
    await wait(still ? 0 : 820); $("#flash").classList.add("on"); await wait(still ? 0 : 320);
    S.mode = "inner"; S.idx = S.dir = -1; k = 1; busy = false; sync(); $("#flash").classList.remove("on"); if (i >= 0) chapter(i); then?.();
  }
  async function leave(then) {
    busy = true; $("#flash").classList.add("on"); await wait(still ? 0 : 320); U.closePanel(); S.mode = "focus"; S.zone = "exp"; S.idx = S.dir = -1; k = 1; tick0(); S.mode = S.back === "inner" ? "orbit" : S.back; S.zone = null; busy = false; sync(); fly(1.1); $("#flash").classList.remove("on"); then?.();
  }
  function folder(d, i = -1) { S.dir = d; S.idx = i; S.zone = "exp"; Object.assign(Z.crs, { n: U.dirs[d].title, items: U.dirs[d].items, intro: U.dirs[d].intro || "Pick a sheet to see what the course covers." }); U.panel("crs", i); sync(); fly(i < 0 ? 1.1 : .8); }
  function chapter(i) { S.dir = -1; S.idx = i; S.zone = "exp"; if (i < 0) U.closePanel(); else U.panel("exp", i); sync(); fly(.9); }
  function tick0() { const g = goal(); now.p.copy(g.p); now.l.copy(g.l); now.f = g.f; }

  /* scan */
  function scan(v = !S.scan) {
    if (S.mode === "inner") return leave(() => scan(true));
    S.scan = v; document.documentElement.dataset.scan = v ? 1 : 0; if (v && !room.cloud) { room.buildCloud(touch ? 130000 : 280000); size(); }
    if (v && (S.mode === "focus" || S.hero)) { S.scan = v; const tr = S.tour; if (tr) { U.closePanel(); Object.assign(S, { mode: "orbit", zone: null, idx: -1, hero: false }); sync(); fly(1.2); } else overview(); } else sync();
  }
  function walk(x, z) {
    if (S.mode === "walk") return close();
    const go = () => { endTour(true); U.closePanel(); Object.assign(S, { mode: "walk", back: "walk", zone: null, idx: -1, hero: false }); if (x != null && free(x, z)) { me.x = x; me.z = z; me.yaw = Math.atan2(x - 0, z + 1); } else { me.x = .75; me.z = 2.5; me.yaw = .1; } me.pitch = -.06; me.goal = null; sync(); fly(1.4); };
    S.mode === "inner" ? leave(go) : go();
  }
  const free = (x, z) => Math.abs(x) < R - .3 && Math.abs(z) < R - .3 && !room.BLOCK.some(([a, b, c, d]) => x > a - .28 && x < b + .28 && z > c - .28 && z < d + .28);

  /* tour */
  const LINE = {
    exp: "Start with the computer. Inside the screen are my schools, my courses and a small arcade.", lab: "Four models for four research projects.", next: "This little arm looks at the same box again and again. I want its model to remember what it saw, and to learn from it.", play: "And when the work is done: three games.", paper: "Coffee table reading: a published paper on hearing, tinnitus and the ageing brain.", work: "Each box is a project. The microscope belongs to Z Agent.", fpga: "This bench is switched on. Play the fighting game, step through a CPU, or boot an operating system.", bots: "Two copies of my senior design battlebot. They fight on their own, or you can drive one.",
    wall: "Real inputs and outputs, including a point-cloud map of a campus.", tool: "The drawer holds the tools I use most.", teach: "I helped teach two courses: algorithms, and C programming.", scan: "Last stop: the room through a LiDAR's eyes."
  };
  const ROUTE = [["The full tour", ["exp", "lab", "work", "fpga", "bots", "wall", "tool", "play", "paper", "next", "teach", "scan"]], ["Just the research", ["lab", "wall", "paper", "next", "scan"]], ["Get to know me", ["exp", "work", "fpga", "bots", "tool", "play", "teach"]]];
  const say = (msg, btns) => { const s = $("#say"); s.hidden = !msg; if (msg) s.replaceChildren(U.el("p", { textContent: t(msg) }), U.el("div", {}, ...btns.map(([l, f, m]) => U.el("button", { textContent: t(l), onclick: f, className: m ? "main" : "" })))); };
  function menu() { if (S.mode === "inner") return leave(menu); if (S.mode === "focus" || S.hero) overview(); S.tour = { menu: true }; body.dataset.tour = 1; U.hint(null); bot.wave = 2; const show = () => say("Hi, I'll show you around. Where to first?", [...ROUTE.map(([a, r], i) => [a, () => tour(r), !i]), ["Short on time? The résumé", () => location.href = U.P.resume], ["Not now", () => endTour()]]); S.tour.show = show; show(); }
  function tour(r, i = 0) {
    if (i >= r.length) return endTour();
    const z = r[i]; S.tour = { r, i, look: true, show: () => tour.say(z, r, i) }; if (S.mode !== "focus") S.back = "orbit"; U.closePanel();
    if (z === "scan") { Object.assign(S, { mode: "orbit", zone: null, idx: -1, hero: false }); scan(true); sync(); fly(1.3); } else { S.mode = "focus"; S.zone = z; S.idx = -1; S.hero = false; sync(); fly(1.4); } S.tour.show();
  }
  tour.say = (z, r, i) => say(LINE[z], [...(z === "scan" ? [] : [["Open it", () => { endTour(true); open(z); }]]), [i + 1 < r.length ? "Next stop" : "Done", () => tour(r, i + 1), true], ...(i + 1 < r.length ? [["End tour", () => endTour()]] : [])]);
  function endTour(quiet) { if (!S.tour) return; S.tour = null; say(null); if (!quiet) { if (S.mode === "focus") { S.mode = "orbit"; S.zone = null; S.idx = -1; fly(1.1); } sync(); } }

  /* ---------- robot ---------- */
  const bot = (() => { const { g, bob, head, eyes, arms } = room.bot, goalP = v3(g.position.x, 0, g.position.z); return { wave: 0, to([x, z]) { goalP.set(x, 0, z); }, tick(dt, tm) {
    const d = goalP.clone().sub(g.position), L = d.length(); let yaw; if (L > .04) { g.position.addScaledVector(d, Math.min(1, dt * 3.4 / Math.max(L, .3))); yaw = Math.atan2(d.x, d.z); } else yaw = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z);
    if (S.mode !== "inner") { let a = yaw - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 5); } bob.position.y = still ? 0 : Math.sin(tm * 2.2) * .025; bob.rotation.x = L > .3 ? .12 : 0; head.rotation.z = still ? 0 : Math.sin(tm * .9) * .05; const b = tm % 4.3 < .13 ? .1 : 1; eyes.forEach(e => e.scale.y = b);
    this.wave = Math.max(0, this.wave - dt); arms[1].rotation.z = this.wave > 0 ? 2.3 + Math.sin(tm * 14) * .35 : .12; arms[0].rotation.z = -.12; } }; })();

  /* ---------- the space inside the screen ---------- */
  function buildInner() {
    const sc = new T.Scene(); sc.fog = new T.Fog("#0a1230", 9, 34); const J = U.P.journey, L = room.rnd;
    const grid = new T.GridHelper(80, 80, "#3f6fd0", "#1c3268"); grid.position.y = -2.2; sc.add(grid);
    const a = [], c = [], C = ["#7fd6ff", "#c7b3ff", "#ff9a80", "#ffffff"].map(x => new T.Color(x)); for (let i = 0; i < 1500; i++) { a.push((L() - .5) * 44, (L() - .4) * 22, -L() * 36); C[L() * 4 | 0].toArray(c, i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(a, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); const dust = new T.Points(g, new T.PointsMaterial({ size: .07, vertexColors: true, map: room.halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); dust.raycast = () => {}; sc.add(dust);
    const win = Array.from({ length: 9 }, (_, i) => { const x = room.cv(320, 220, (q, w, h) => { q.fillStyle = "#171a44"; q.fillRect(0, 0, w, h); q.fillStyle = "#2a2f70"; q.fillRect(0, 0, w, 26); for (let n = 0; n < 8; n++) { let X = 18 + (n % 3) * 16; for (let m = 0; m < 3; m++) { const l = 22 + L() * 60; q.fillStyle = ["#7fd6ff", "#c7b3ff", "#ff9a80", "#8ff0c0"][L() * 4 | 0]; q.fillRect(X, 44 + n * 21, l, 8); X += l + 8; } } }), m = new T.Mesh(new T.PlaneGeometry(2.6, 1.8), new T.MeshBasicMaterial({ map: x, transparent: true, opacity: .5 })); const s = i % 2 ? 1 : -1; m.position.set(s * (3 + L() * 8), -.6 + L() * 6, -5 - i * 1.7); m.rotation.y = -s * .35; m.raycast = () => {}; sc.add(m); return m; });
    const doors = J.map((it, i) => { const d = new T.Group(), draw = (q, w, h) => {
      q.fillStyle = it.color; q.fillRect(0, 0, w, h); q.save(); q.beginPath(); q.rect(0, 0, w, h * .7); q.clip(); q.globalAlpha = .28; q.strokeStyle = "#fff4e4"; q.lineWidth = 3;
      if (i === 0) for (let r = 20; r < 700; r += 26) { q.beginPath(); q.arc(w * .82, h * .12, r, 0, 7); q.stroke(); } else for (let x = -10; x <= 10; x++) { q.beginPath(); q.moveTo(w / 2 + x * 26, h * .16); q.lineTo(w / 2 + x * 110, h * .7); q.stroke(); const y = h * .16 + Math.pow((x + 10) / 20, 2) * h * .54; q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); }
      q.restore(); q.fillStyle = "#fff8ee"; q.textAlign = "left"; q.textBaseline = "alphabetic"; let z = 190; do q.font = `${z -= 4}px ${room.DISP}`; while (q.measureText(it.short).width > w - 90); q.fillText(it.short, 44, h * .4); q.fillStyle = "#171433"; q.fillRect(0, h * .63, w, h * .37);
      // school, then the degree in two bold lines, then the dates
      const fit = (ls, z, b, y, c) => { do q.font = `${b} ${z -= 2}px ${room.BODY}`; while (Math.max(...ls.map(s => q.measureText(s).width)) > w - 80); q.fillStyle = c; ls.forEach((s, k) => q.fillText(s, 44, y + k * 54)); }; fit([it.sub], 42, 500, h * .4 + 66, "#fff8ee"); fit(it.degree, 50, 700, h * .63 + 66, "#fff8ee"); fit([it.when], 40, 400, h * .63 + 182, "#c9cdf2"); };
      const x = room.cv(720, 640, draw); d.add(new T.Mesh(new T.PlaneGeometry(2.7, 2.4), new T.MeshBasicMaterial({ map: x, toneMapped: false, fog: false }))); const rim = new T.Mesh(new T.PlaneGeometry(2.84, 2.54), new T.MeshBasicMaterial({ color: "#aeb8ff", fog: false })); rim.position.z = -.02; d.add(rim); const ha = new T.Sprite(new T.SpriteMaterial({ map: room.halo, color: it.color, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending })); ha.scale.set(7, 6, 1); ha.position.z = -.4; ha.raycast = () => {}; d.add(ha); d.userData.hot = { zone: "exp", i, label: () => t(it.title) }; d.userData.tex = x; sc.add(d); return d; });
    const n = J.length, files = window.Folders(room, U); let tall = false, fade = 0; sc.add(files.root, new T.HemisphereLight("#e6edff", "#38437a", 1.7)); { const l = new T.DirectionalLight("#fff6ea", 2.3); l.position.set(3, 5, 7); sc.add(l); } doors.forEach(d => d.children.forEach(m => { m.material.transparent = true; m.userData.o = m.material.opacity; }));
    function lay() { tall = W / H < .85; grid.position.y = tall ? -3.6 : -2.2; doors.forEach((d, i) => { const u = i - (n - 1) / 2; d.scale.setScalar(tall ? .78 : 1); if (tall) { d.position.set(0, 1.14 - u * 3.02, 0); d.rotation.y = 0; } else { d.position.set(u * 3.5, 1.3, Math.abs(u) * .75); d.rotation.y = -u * .3; } }); files.lay(tall, doors, tall ? 1.86 : 2.2); }
    return { sc, doors, lay, win, dust, files, hits: () => playing() ? [] : S.dir >= 0 ? files.hits(S.dir) : [...doors, ...files.hits(-1)], redraw() { doors.forEach(d => d.userData.tex.redraw()); files.redraw(); },
      tick(dt, tm) { files.tick(dt, tm, S.dir, S.idx); const to = S.dir >= 0 ? 1 : 0; if (fade !== to) { fade = still || Math.abs(to - fade) < .01 ? to : fade + (to - fade) * Math.min(1, dt * 6); doors.forEach(d => { d.visible = fade < 1; d.children.forEach(m => m.material.opacity = m.userData.o * (1 - fade)); }); } if (still) return; dust.rotation.y = Math.sin(tm * .05) * .08; win.forEach((m, i) => m.position.y += Math.sin(tm * .6 + i) * dt * .06); doors.forEach((d, i) => d.children[0].position.y = d.children[1].position.y = Math.sin(tm * .9 + i * 1.3) * .035); },
      home() { const f = 44, w = tall ? 3.3 : n * 3.5 + .2, h = tall ? 5.95 : 3.7, d = Math.max(w / 2 / (tan(f) * cam.aspect * .92), h / 2 / (tan(f) * (tall ? .74 : .72))); return { p: v3(ptr.x * .5, .98 + ptr.y * .25, d + .7), l: v3(0, .84, 0), f, ox: 0, oy: tall ? -.07 : -.02 }; },
      view(i) { const d = doors[i]; return { c: d.position.clone().add(v3(0, tall ? -.4 : -.47, 0)), n: v3(Math.sin(d.rotation.y), 0, Math.cos(d.rotation.y)), w: 3.2, h: tall ? 2.95 : 3.7 }; } };
  }

  /* ---------- pointer and keyboard ---------- */
  const ptr = { x: 0, y: 0 }, ray = new T.Raycaster(), pts = new Map(), keys = {}; let moved = 0, pinch = 0, hover = null, look = false, mx = -1, my = -1;
  function pick(x, y) { ray.setFromCamera(new T.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const list = S.mode === "inner" ? inner.hits() : scene.children; for (const h of ray.intersectObjects(list, true)) { if (h.object.isMesh && h.face && h.object.material.side === T.FrontSide && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(ray.ray.direction) > 0) continue; for (let o = h.object; o; o = o.parent) { if (o.userData.hot) return { hot: o.userData.hot, o, p: h.point }; if (o.userData.floor) return { floor: true, p: h.point }; } return null; } return null; }
  let gaming = false;                                                      // a finger or button is down on a game
  function toGame(type, e) { if (!playing()) return gaming = false; if (type === "down") gaming = true; else if (!gaming) return false; ray.setFromCamera(new T.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam); const p = ray.ray.intersectPlane(inner.files.plane, v3()); if (p) inner.files.games.pointer(type, ...inner.files.toScreen(p)); if (type === "up") gaming = false; return true; }
  function tap(h) {
    if (!h) return; idle = 0;
    if (h.floor) { if (S.mode === "walk") me.goal = [h.p.x, h.p.z]; else if (S.mode === "orbit" && !S.hero && !S.tour) walk(h.p.x, h.p.z); return; }
    const a = h.hot; if (a.zone) return open(a.zone, a.i ?? -1);
    if (a.act === "screen") return S.zone === "fpga" && S.idx >= 0 ? bench.click() : open("fpga", S.zone === "fpga" ? 0 : -1);
    if (a.act === "switch") return S.zone === "fpga" && bench.flip(a.i) || open("fpga", 1);
    if (a.act === "bot") return menu();
    if (a.act === "coffee") { room.puff(); return flashHint("Careful, it's hot."); }
    if (a.act === "city") return flashHint(room.nextCity());
    if (a.act === "music") return music();
  }
  let hintT; function flashHint(s) { U.hint(s); clearTimeout(hintT); hintT = setTimeout(sync, 2200); }
  cvs.addEventListener("pointerdown", e => { cvs.setPointerCapture(e.pointerId); toGame("down", e); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pinch = 0; cvs.classList.add("grab"); });
  cvs.addEventListener("pointermove", e => {
    mx = e.clientX; my = e.clientY; ptr.x = mx / W * 2 - 1; ptr.y = 1 - my / H * 2; look = true; const q = pts.get(e.pointerId); if (!q) return; if (toGame("move", e)) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); idle = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && S.mode === "orbit") orb.tz = clamp(orb.tz * pinch / d, .32, 1.6); pinch = d; moved = 99; return; }
    moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return;
    if (S.mode === "orbit") { orb.tth -= dx * .006; orb.tph = clamp(orb.tph - dy * .005, .25, 1.5); } else if (S.mode === "walk") { me.yaw += dx * .0042; me.pitch = clamp(me.pitch + dy * .0036, -1.1, 1.1); }
  });
  const up = e => { const was = pts.delete(e.pointerId); if (was && toGame("up", e)) { if (!pts.size) cvs.classList.remove("grab"); return; } if (!pts.size) cvs.classList.remove("grab"); if (was && e.type === "pointerup" && moved < 6 && !pts.size) tap(pick(e.clientX, e.clientY)); if (e.pointerType !== "mouse") { hover = null; $("#tip").hidden = true; } };
  cvs.addEventListener("pointerup", up); cvs.addEventListener("pointercancel", up); cvs.addEventListener("pointerleave", () => { $("#tip").hidden = true; hover = null; look = false; mx = -1; });
  cvs.addEventListener("wheel", e => { e.preventDefault(); idle = 0; if (S.mode === "orbit") orb.tz = clamp(orb.tz * Math.exp(e.deltaY * .0011), .32, 1.6); }, { passive: false });
  const MOVE = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
  addEventListener("keydown", e => { if (!$("#text").hidden || U.cur || !MOVE[e.code]) return; keys[e.code] = true; if (S.mode === "walk") { e.preventDefault(); me.goal = null; } else if (S.mode === "orbit" && document.activeElement === cvs) { orb.tth += (e.code === "ArrowLeft" ? .15 : e.code === "ArrowRight" ? -.15 : 0); orb.tph = clamp(orb.tph + (e.code === "ArrowUp" ? -.1 : e.code === "ArrowDown" ? .1 : 0), .25, 1.5); } });
  addEventListener("keyup", e => keys[e.code] = false); addEventListener("blur", () => Object.keys(keys).forEach(a => keys[a] = false));
  const joy = { x: 0, y: 0 }, jo = $("#joy"), nub = jo.firstElementChild; const jm = e => { const r = jo.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; nub.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; me.goal = null; }, je = () => { joy.x = joy.y = 0; nub.style.transform = ""; };
  jo.addEventListener("pointerdown", e => { jo.setPointerCapture(e.pointerId); jm(e); }); jo.addEventListener("pointermove", e => { if (jo.hasPointerCapture(e.pointerId)) jm(e); }); jo.addEventListener("pointerup", je); jo.addEventListener("pointercancel", je);

  function stroll(dt) {
    let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, dx = -Math.sin(me.yaw) * f + Math.cos(me.yaw) * s, dz = -Math.cos(me.yaw) * f - Math.sin(me.yaw) * s;
    if (me.goal) { dx = me.goal[0] - me.x; dz = me.goal[1] - me.z; if (Math.hypot(dx, dz) < .12) return me.goal = null; }
    const l = Math.hypot(dx, dz); if (l < .05) return; const v = 2.6 * dt / Math.max(1, l) * (me.goal ? Math.max(1, l) / l : 1), nx = me.x + dx * v, nz = me.z + dz * v, a = free(nx, me.z), b = free(me.x, nz); if (a) me.x = nx; if (b && free(me.x, nz)) me.z = nz; if (!a && !b) me.goal = null;
  }

  /* ---------- music: slow chords, synthesized live ---------- */
  let au = null; function music() {
    const on = !(au?.on); $("#bMusic").setAttribute("aria-pressed", on);
    if (!au) { const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(), lp = A.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; out.gain.value = 0; const an = A.createAnalyser(); an.fftSize = 1024; const buf = new Uint8Array(512); out.connect(lp).connect(an).connect(A.destination); au = { A, out, n: 0, next: 0 }; room.signal.data = () => { an.getByteTimeDomainData(buf); return buf; }; const hz = m => 440 * 2 ** ((m - 69) / 12), CH = [[50, 57, 61, 64, 66], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 55, 61, 64]]; const note = (m, at, len, g, type) => { const o = A.createOscillator(), e = A.createGain(); o.type = type; o.frequency.value = hz(m); o.detune.value = Math.random() * 8 - 4; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + (type === "sine" ? .02 : .6)); e.gain.exponentialRampToValueAtTime(.0004, at + len); o.connect(e).connect(out); o.start(at); o.stop(at + len + .1); };
      setInterval(() => { if (!au.on) return; if (au.next < A.currentTime) au.next = A.currentTime + .05; while (au.next < A.currentTime + 1.2) { const c = CH[(au.n >> 3) % 4]; if (au.n % 8 === 0) c.forEach(m => note(m, au.next, 4.6, .035, "triangle")); if (Math.random() < .62) note(c[1 + Math.random() * 4 | 0] + 12, au.next + (au.n % 2 ? .06 : 0), 1.5, .06, "sine"); au.next += .52; au.n++; } }, 300); }
    au.on = room.signal.on = on; au.A.resume(); au.out.gain.setTargetAtTime(on ? .8 : 0, au.A.currentTime, .4); flashHint(on ? "Music on" : "Music off");
  }

  /* ---------- every frame ---------- */
  let last = performance.now(), tm = 0, cutV = 0;
  function size() { W = innerWidth; H = innerHeight; const b = $("#hero").getBoundingClientRect(); free0 = [b.bottom / H, $("#nav").getBoundingClientRect().top / H]; renderer.setSize(W, H, false); cam.aspect = W / H; sky.size(W, H, renderer.getPixelRatio(), wide(), wide() ? b.right / W : 1 - b.bottom / H); if (room.cloud) room.cloud.material.uniforms.uPx.value = H * renderer.getPixelRatio() / 2 / tan(30); inner.lay(); }
  function frame(t1) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t1 - last) / 1000); last = t1; tm += dt; idle += dt;
    if (!$("#text").hidden) return;
    orb.th += (orb.tth - orb.th) * Math.min(1, dt * 7); orb.ph += (orb.tph - orb.ph) * Math.min(1, dt * 7); orb.zoom += (orb.tz - orb.zoom) * Math.min(1, dt * 7); if (S.mode === "orbit" && S.hero && idle > 2 && !still) orb.tth += Math.cos(tm * .25) * dt * .035;
    if (S.mode === "walk" && k >= 1) stroll(dt);
    const g = goal(); if (k < 1) { k = Math.min(1, k + dt / dur); const e = ease(k); now.p.lerpVectors(from.p, g.p, e); now.l.lerpVectors(from.l, g.l, e); now.f = from.f + (g.f - from.f) * e; } else { now.p.copy(g.p); now.l.copy(g.l); now.f = g.f; }
    const q = k < 1 ? Math.min(1, dt * 6) : Math.min(1, dt * 9); off.x += (g.ox - off.x) * q; off.y += (g.oy - off.y) * q;
    cam.fov = now.f; cam.near = clamp(now.p.distanceTo(now.l) * .04, .05, 1); cam.position.copy(now.p); cam.lookAt(now.l); cam.setViewOffset(W, H, -off.x * W, -off.y * H, W, H);
    if (S.night !== S.nightTo) { S.night += clamp(S.nightTo - S.night, -dt * 1.6, dt * 1.6); room.setNight(S.night); room.stars.material.opacity = S.night; }
    const ct = S.scan ? 15 : 0; if (cutV !== ct) { cutV = still ? ct : S.scan ? Math.min(ct, cutV + dt * (2.2 + cutV * .55)) : Math.max(0, cutV - dt * 11); room.cut.value = cutV; const vis = cutV < 1; room.shades.opacity = vis ? 1 : Math.max(0, 1 - cutV / 6); room.halos.forEach(h => h.visible = cutV < 5); if (room.cloud) room.cloud.visible = cutV > 0; }
    room.drawer.position.z += ((S.zone === "tool" ? .56 : 0) - room.drawer.position.z) * Math.min(1, dt * 5);
    room.books.forEach((b, i) => { const s = S.zone === "work" && S.idx === i; b.position.z += (b.userData.home + (s ? .3 : 0) - b.position.z) * Math.min(1, dt * 6); b.rotation.x += ((s ? .1 : 0) - b.rotation.x) * Math.min(1, dt * 6); });
    room.exhibits.forEach((x, i) => { const m = x.userData.model, s = S.zone === "lab" && S.idx === i; m.rotation.y = s ? m.rotation.y + dt * .6 : m.rotation.y * (1 - Math.min(1, dt * 4)); m.position.y += ((s ? .04 : 0) - m.position.y) * Math.min(1, dt * 5); });
    room.tools.forEach((x, i) => { const s = S.zone === "tool" && S.idx === i; x.position.y += ((s ? .06 : -.1) - x.position.y) * Math.min(1, dt * 6); x.rotation.y = s ? x.rotation.y + dt : 0; });
    room.frames.forEach((x, i) => { const s = S.zone === "wall" && S.idx === i ? 1.05 : 1; x.scale.setScalar(x.scale.x + (s - x.scale.x) * Math.min(1, dt * 6)); });
    bot.tick(dt, tm); room.tick(still ? 0 : dt, tm); inner.tick(dt, tm); if (S.mode !== "inner") { bench.tick(dt, tm, touch ? null : ptr); arena.tick(dt); sky.tick(dt, { hero: S.hero && S.mode === "orbit", scan: S.scan, close: S.mode === "focus", night: S.night, to: S.nightTo }); }
    if (look && !touch && !pts.size && k >= 1) { look = false; const h = pick(mx, my), a = h?.hot, tip = $("#tip"); hover = a; cvs.classList.toggle("hit", !!a); const s = a && document.elementFromPoint(mx, my) === cvs ? (a.label ? a.label() : t(Z[a.zone].spot)) : ""; tip.hidden = !s; if (s) { tip.textContent = s; tip.style.transform = `translate(${Math.min(mx + 16, W - tip.offsetWidth - 10)}px,${Math.min(my + 18, H - 44)}px)`; } }
    renderer.render(S.mode === "inner" ? inner.sc : scene, cam);
  }

  /* ---------- wiring ---------- */
  Object.assign(U.on, { go: open, close, here, key: e => bench.key(e, true) || arena.key(e, true) || inner.files.games.key(e, true), extra: (z, i) => z === "fpga" ? bench.controls(i) : z === "bots" ? arena.controls() : z === "crs" && playing() ? inner.files.games.controls(i) : null }); addEventListener("keyup", e => { bench.key(e, false); arena.key(e, false); inner.files.games.key(e, false); });
  $("#enter").onclick = () => { S.hero = false; sync(); fly(1.3); }; $("#guide").onclick = menu; $("#back").onclick = () => leave(); $("#bWalk").onclick = () => walk(); $("#bMusic").onclick = music;
  $("#bTime").onclick = () => { S.nightTo = 1 - S.nightTo; document.documentElement.dataset.time = S.nightTo ? "night" : "day"; try { localStorage.setItem("studio-time", S.nightTo); } catch {} };
  try { if (localStorage.getItem("studio-time") === "0") { S.night = S.nightTo = 0; document.documentElement.dataset.time = "day"; } } catch {}
  cvs.addEventListener("webglcontextlost", e => { e.preventDefault(); U.no3d(); });
  addEventListener("resize", size); room.setNight(S.night); room.stars.material.opacity = S.night; size();

  const bar = v => $("#lBar").style.width = v + "%"; bar(35); let n = 0; room.loads.forEach(p => p.then(() => bar(35 + ++n / room.loads.length * 45)));
  const sheet = $("#fonts"), letters = new Promise(r => { if (!sheet || sheet.media === "all") r(); else for (const e of ["load", "error"]) sheet.addEventListener(e, () => setTimeout(r)); }).then(() => Promise.all([document.fonts.load(`80px "ZCOOL QingKe HuangYou"`, U.P.sign + "CS 374"), document.fonts.load(`700 40px "Sofia Sans"`, "Harvard")])).catch(() => {}), fonts = Promise.race([letters, wait(3500)]);
  Promise.all([Promise.race([Promise.all(room.loads), wait(6000)]), fonts]).then(() => { room.refont(); inner.redraw(); bar(92); tick0(); sync(); renderer.compile(scene, cam); requestAnimationFrame(t0 => { last = t0; frame(t0); bar(100); $("#load").classList.add("off"); body.dataset.ready = 1;
    const to = U.route(location.hash); if (U.later) U.later(); else if (!S.hero) sync(); else if (to) open(...to); else if (!still) { now.p.multiplyScalar(1.35); fly(1.8); } }); });
  addEventListener("hashchange", () => { if (location.hash === "#text") return U.showText(true); const to = U.route(location.hash); if (to) open(...to); });
  letters.then(() => document.fonts.ready).then(() => { room.refont(); inner.redraw(); size(); });   // late fonts: draw the signs again
};
  /* the words first, then the room */
  let go = () => { go = () => {}; begin().catch(e => { console.error(e); window.UI.no3d(); }); }; requestAnimationFrame(() => setTimeout(() => go())); setTimeout(() => go(), 500);
})();
