/* Course folders and the arcade inside the computer screen. A folder opens into one sheet per course, the arcade into one card per game.
   Text is in profile.js (journey folders, arcade). */
window.Folders = (room, U) => {
  const T = window.THREE, { t, dirs } = U, PI = Math.PI, INK = "#1b2550", W = .95, H = .7, F = .56, SW = .95, SH = 1.15, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = x => Math.min(1, Math.max(0, x)), ease = x => x * x * (3 - 2 * x);

  /* ---------- one small drawing per course, 200 x 200, a = folder color ---------- */
  const line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const dot = (c, x, y, r, fill = 1) => { c.beginPath(); c.arc(x, y, r, 0, 7); fill ? c.fill() : c.stroke(); };
  const ink = (c, k, w) => { c.strokeStyle = c.fillStyle = k; if (w) c.lineWidth = w; };
  const curve = (c, f, a = 10, b = 190) => line(c, ...Array.from({ length: 61 }, (_, i) => { const x = a + (b - a) * i / 60; return [x, f(x)]; }));
  const tip = (c, x, y, r, s = 13) => { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.moveTo(0, 0); c.lineTo(-s * 1.5, -s * .8); c.lineTo(-s * 1.5, s * .8); c.closePath(); c.fill(); c.restore(); };
  const arrow = (c, a, b) => { const r = Math.atan2(b[1] - a[1], b[0] - a[0]); line(c, a, [b[0] - Math.cos(r) * 12, b[1] - Math.sin(r) * 12]); tip(c, ...b, r); };
  const DRAW = {
    "ECE 494": (c, a) => { c.globalAlpha = .28; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 5 + j * 3) % 4) c.fillRect(8 + i * 21, 38 + j * 21, 18, 18); c.globalAlpha = 1; ink(c, a, 8); c.strokeRect(48, 78, 63, 63); ink(c, INK, 4); line(c, [111, 78], [160, 92]); line(c, [111, 141], [160, 124]); ink(c, a); c.fillRect(160, 90, 34, 34); },
    "CS 441": (c, a) => { [[34, 60], [58, 36], [64, 84], [30, 104], [92, 52], [82, 112]].forEach(p => dot(c, ...p, 10)); ink(c, a); [[118, 168], [150, 132], [172, 168], [168, 96], [132, 92 + 14], [84, 172]].forEach(p => dot(c, ...p, 10)); ink(c, INK, 6); curve(c, x => 176 - 150 / (1 + Math.exp(-(x - 100) / 22)), 22, 184); },
    "ECE 364": (c, a) => { arrow(c, [44, 44], [88, 82]); arrow(c, [44, 152], [88, 114]); arrow(c, [118, 98], [156, 98]); dot(c, 30, 34, 18); dot(c, 30, 162, 18); ink(c, a); dot(c, 102, 98, 22); ink(c, INK); dot(c, 174, 98, 18); ink(c, "#fff", 5); line(c, [92, 98], [112, 98]); line(c, [102, 88], [102, 108]); ink(c, a, 5); c.setLineDash([9, 9]); c.beginPath(); c.moveTo(172, 126); c.quadraticCurveTo(140, 190, 62, 168); c.stroke(); c.setLineDash([]); tip(c, 54, 165, PI + .2, 11); },
    "ECE 310": (c, a) => { const f = x => 100 - Math.sin((x - 10) / 180 * 2 * PI) * 66; line(c, [6, 100], [194, 100]); c.globalAlpha = .35; curve(c, f); c.globalAlpha = 1; ink(c, a, 6); for (let i = 0; i <= 10; i++) { const x = 10 + i * 18; line(c, [x, 100], [x, f(x)]); dot(c, x, f(x), 8); } },
    "ECE 313": (c, a) => { const f = x => 162 - 124 * Math.exp(-(((x - 100) / 36) ** 2)); ink(c, a); c.beginPath(); c.moveTo(122, 162); for (let x = 122; x <= 190; x += 2) c.lineTo(x, f(x)); c.lineTo(190, 162); c.closePath(); c.fill(); ink(c, INK, 7); curve(c, f); line(c, [6, 164], [194, 164]); },
    "MATH 257": (c, a) => { c.globalAlpha = .32; c.lineWidth = 4; const p = (u, v) => [44 + u * 34 + v * 13, 160 - v * 32 - u * 9]; for (let i = -1; i < 5; i++) { line(c, p(i, -1), p(i, 4)); if (i < 5) line(c, p(-1, i), p(4, i)); } c.globalAlpha = 1; c.lineWidth = 8; arrow(c, p(0, 0), p(3, 0)); ink(c, a); arrow(c, p(0, 0), p(0, 3.4)); },
    "CS 357": (c, a) => { const f = x => 150 - ((x - 28) / 150) ** 2 * 140 + 24; line(c, [6, 128], [194, 128]); curve(c, f, 20, 186); ink(c, a, 6); const x = 170, y = f(x), m = -2 * (x - 28) / 22500 * 140, z = x + (128 - y) / m; line(c, [x, y], [z - 10, 128 + -10 * m]); c.setLineDash([8, 8]); line(c, [x, y], [x, 128]); line(c, [z, 128], [z, f(z)]); c.setLineDash([]); dot(c, x, y, 9); dot(c, z, f(z), 9); },
    "ECE 385": (c, a) => { line(c, [8, 58], [48, 58]); line(c, [8, 98], [48, 98]); c.beginPath(); c.moveTo(48, 38); c.lineTo(82, 38); c.arc(82, 78, 40, -PI / 2, PI / 2); c.lineTo(48, 118); c.closePath(); c.stroke(); line(c, [122, 78], [150, 78], [150, 122]); ink(c, a); c.beginPath(); c.moveTo(124, 126); c.lineTo(176, 126); c.lineTo(150, 168); c.closePath(); c.fill(); dot(c, 150, 178, 9); line(c, [150, 186], [150, 198]); },
    "ECE 391": (c, a) => { const L = [18, 56, 94, 132], to = [2, 0, 3, 1]; L.forEach((y, i) => { c.lineWidth = 6; c.strokeRect(10, y + 12, 52, 30); }); L.forEach((y, i) => { ink(c, i % 2 ? INK : a); c.fillRect(138, y + 12, 52, 30); }); ink(c, INK, 5); to.forEach((j, i) => { ink(c, j % 2 ? INK : a); arrow(c, [66, L[i] + 27], [134, L[j] + 27]); }); },
    "ECE 374": (c, a) => { const P = [[34, 126], [100, 126], [166, 126]]; arrow(c, [54, 126], [78, 126]); arrow(c, [120, 126], [140, 126]); c.beginPath(); c.arc(100, 82, 26, .75 * PI, .25 * PI); c.stroke(); tip(c, 116, 107, 2.2, 11); c.beginPath(); c.moveTo(160, 152); c.quadraticCurveTo(98, 196, 46, 154); c.stroke(); tip(c, 40, 148, -2.4, 11); dot(c, ...P[0], 19, 0); dot(c, ...P[1], 19, 0); ink(c, a); dot(c, ...P[2], 15); ink(c, INK, 5); dot(c, ...P[2], 24, 0); },
    "CS 225": (c, a) => { const V = [[100, 32], [54, 88], [146, 88], [28, 150], [80, 150], [120, 150], [172, 150]]; for (const [i, j] of [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]]) line(c, V[i], V[j]); V.forEach((p, i) => { ink(c, [0, 2, 5].includes(i) ? a : INK); dot(c, ...p, 16); }); },
    "CS 411": (c, a) => { const tab = (x, y, k) => { ink(c, k); c.fillRect(x, y, 80, 22); ink(c, INK, 5); c.strokeRect(x, y, 80, 88); line(c, [x, y + 44], [x + 80, y + 44]); line(c, [x, y + 66], [x + 80, y + 66]); line(c, [x + 28, y + 22], [x + 28, y + 88]); }; tab(8, 18, INK); tab(112, 94, a); ink(c, a, 6); line(c, [88, 51], [150, 51], [150, 90]); dot(c, 88, 51, 8); dot(c, 150, 90, 8); },
    "CS 415": (c, a) => { c.lineWidth = 6; const q = [[20, 104], [66, 84], [112, 104], [66, 126]], d = 54; line(c, ...q, q[0]); line(c, q[0], [20, 104 + d], [66, 126 + d], [112, 104 + d], q[2]); line(c, q[3], [66, 126 + d]); ink(c, a, 5); c.setLineDash([9, 9]); c.beginPath(); c.moveTo(66, 78); c.quadraticCurveTo(116, -34, 164, 140); c.stroke(); c.setLineDash([]); dot(c, 166, 156, 18); },
    "APMTH 207": (c, a) => { c.save(); c.translate(100, 100); c.rotate(-.5); c.lineWidth = 5; [[88, 52], [62, 35], [36, 19]].forEach(([x, y], i) => { c.globalAlpha = .4 + i * .3; c.beginPath(); c.ellipse(0, 0, x, y, 0, 0, 7); c.stroke(); }); c.restore(); c.globalAlpha = 1; ink(c, a, 5); const P = [[22, 40], [52, 62], [44, 104], [78, 124], [92, 92], [122, 106], [112, 74], [138, 62], [104, 112]]; line(c, ...P); P.forEach(p => dot(c, ...p, 7)); },
    "COMPSCI 1750": (c, a) => { const e = [14, 116], N = [[72, 82], [72, 146]], X = [[176, 26], [176, 188]]; c.lineWidth = 5; line(c, X[0], e, X[1]); c.strokeRect(166, 26, 20, 162); ink(c, a); c.beginPath(); c.moveTo(134, 70); c.lineTo(152, 142); c.lineTo(112, 132); c.closePath(); c.fill(); ink(c, INK, 6); line(c, ...N); c.setLineDash([6, 7]); c.lineWidth = 3; line(c, e, [134, 70]); line(c, e, [112, 132]); c.setLineDash([]); dot(c, ...e, 12); },
    "APCOMP 215": (c, a) => { const box = (x, y, k) => { ink(c, k); c.beginPath(); c.roundRect(x, y, 52, 36, 5); c.fill(); ink(c, "#fff", 3); for (let i = 1; i < 4; i++) line(c, [x + i * 13, y + 8], [x + i * 13, y + 28]); }; box(16, 150, INK); box(74, 150, a); box(132, 150, INK); box(45, 108, a); box(103, 108, INK); ink(c, INK, 7); c.beginPath(); c.arc(66, 60, 22, .6 * PI, 1.5 * PI); c.arc(100, 40, 28, 1.12 * PI, 1.86 * PI); c.arc(138, 58, 24, 1.4 * PI, .42 * PI); c.closePath(); c.stroke(); ink(c, a, 7); arrow(c, [100, 102], [100, 52]); },
    "COMPSCI 1066": (c, a) => { c.beginPath(); c.roundRect(10, 22, 132, 88, 16); c.stroke(); line(c, [38, 110], [34, 140], [70, 110]); c.lineWidth = 8; line(c, [54, 48], [36, 66], [54, 84]); line(c, [98, 48], [116, 66], [98, 84]); line(c, [84, 44], [68, 88]); ink(c, a); c.beginPath(); c.roundRect(98, 126, 92, 60, 14); c.fill(); ink(c, "#fff", 8); line(c, [124, 156], [138, 170], [164, 142]); }
  };

  Object.assign(DRAW, {
    field: (c, a) => { for (let r = 5; r > 0; r--) { c.globalAlpha = .13; ink(c, "#e0513f"); dot(c, 66, 78, r * 13); ink(c, "#2f74c4"); dot(c, 142, 126, r * 13); } c.globalAlpha = 1; for (const [x, y, k, p] of [[66, 78, "#c23525", 1], [142, 126, "#1d56a8", 0]]) { ink(c, k); dot(c, x, y, 20); ink(c, "#fff", 6); line(c, [x - 9, y], [x + 9, y]); if (p) line(c, [x, y - 9], [x, y + 9]); } },
    scan: () => {}, ports: c => { for (const x of [44, 156]) { ink(c, "#2a3a72"); c.beginPath(); c.roundRect(x - 34, 20, 68, 60, 12); c.fill(); ink(c, x < 99 ? "#7fb6ff" : "#0e1530"); dot(c, x, 50, 15); } ink(c, "#f2a9a0", 6); c.beginPath(); c.moveTo(100, 172); c.quadraticCurveTo(126, 196, 150, 178); c.stroke(); ink(c, "#8f97c6"); c.beginPath(); c.ellipse(100, 146, 26, 34, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { ink(c, "#8f97c6"); dot(c, 100 + s * 19, 106, 13); ink(c, "#f2a9a0"); dot(c, 100 + s * 19, 106, 7); } ink(c, "#8f97c6"); c.beginPath(); c.moveTo(100, 76); c.quadraticCurveTo(124, 104, 116, 122); c.lineTo(84, 122); c.quadraticCurveTo(76, 104, 100, 76); c.fill(); ink(c, INK); dot(c, 92, 100, 3.4); dot(c, 108, 100, 3.4); },
    view: c => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { ink(c, i % 3 ? "#2f74c4" : "#7fa8dc"); c.fillRect(14 + r() * 172, 14 + r() * 172, 6, 6); } ink(c, "#e0513f"); for (let i = 0; i < 46; i++) { c.fillRect(68 + r() * 7, 34 + i * 3, 7, 7); if (i < 26) c.fillRect(72 + i * 2.6, 100 + r() * 9, 7, 7); if (i > 22) c.fillRect(132 + r() * 6, 34 + i * 3, 7, 7); } },
    snake: c => { c.lineWidth = 20; const P = [[34, 160], [34, 104], [90, 104], [90, 52], [146, 52]]; for (let i = 0; i < 4; i++) { c.strokeStyle = ["#2f74c4", "#7a6bb0", "#b85f78", "#e0513f"][i]; line(c, P[i], P[i + 1]); } ink(c, "#e0513f"); dot(c, 148, 52, 15); ink(c, "#fff"); dot(c, 152, 47, 3.5); dot(c, 152, 57, 3.5); ink(c, "#f2b01c"); dot(c, 158, 132, 13); }
  });
  DRAW.scan = c => { ink(c, INK); c.beginPath(); c.roundRect(12, 12, 176, 176, 14); c.fill(); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, W = [[[30, 40], [150, 40]], [[150, 40], [150, 96]], [[30, 40], [30, 160]], [[80, 90], [80, 160]], [[80, 90], [112, 90]], [[30, 160], [110, 164]]]; for (const [a, b] of W) for (let i = 0; i < 26; i++) { const u = r(), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, d = Math.min(1, Math.hypot(x - 56, y - 116) / 110); c.fillStyle = `rgb(${255 - d * 176 | 0},${106 + d * 43 | 0},${82 + d * 158 | 0})`; c.fillRect(x - 2 + r() * 4, y - 2 + r() * 4, 4.4, 4.4); } ink(c, "#f3e6d6"); dot(c, 56, 116, 9); ink(c, "#f2be2c", 4); dot(c, 142, 140, 7); dot(c, 142, 140, 14, 0); };

  /* ---------- shapes ---------- */
  const rounded = (w, h, r, x0 = -w / 2, y0 = 0) => { const s = new T.Shape(), x1 = x0 + w, y1 = y0 + h; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
  const flat = (s, w, h, x0 = -w / 2, y0 = 0) => { const g = new T.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h); return g; };
  const tab = (() => { const s = new T.Shape(), x = -W / 2, r = .05; s.moveTo(x + r, 0); s.lineTo(-x - r, 0); s.quadraticCurveTo(-x, 0, -x, r); s.lineTo(-x, H - r); s.quadraticCurveTo(-x, H, -x - r, H); s.lineTo(x + .44, H); s.lineTo(x + .37, H + .085); s.lineTo(x + r, H + .085); s.quadraticCurveTo(x, H + .085, x, H + .085 - r); s.lineTo(x, r); s.quadraticCurveTo(x, 0, x + r, 0); return new T.ShapeGeometry(s, 8); })();
  const FRONT = flat(rounded(W, F, .05), W, F), SHEET = flat(rounded(SW, SH, .05, -SW / 2, -SH / 2), SW, SH, -SW / 2, -SH / 2);
  const mat = o => new T.MeshBasicMaterial({ toneMapped: false, fog: false, ...o });
  const wrap = (c, s, w) => { const out = [""]; for (const k of s.split(" ")) { const j = (out[out.length - 1] + " " + k).trim(); c.measureText(j).width > w && out[out.length - 1] ? out.push(k) : out[out.length - 1] = j; } return out; };
  const shade = (k, d) => "#" + new T.Color(k).offsetHSL(0, 0, d).getHexString();

  /* a game on the console's home screen: a dark cover with a light edge */
  const DARK = { field: ["#3b2a66", "#16183f"], scan: ["#22407a", "#0f1736"], ports: ["#24668a", "#122a52"], view: ["#4a3d8c", "#171a45"], snake: ["#1f6a63", "#10263f"] };
  function cover(c, w, h, it) {
    const [a, b] = DARK[it.id], q = c.createLinearGradient(0, 0, w * .4, h); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2 - 185, 34); c.scale(1.85, 1.85); c.lineCap = c.lineJoin = "round"; ink(c, "#f3e6d6", 7); DRAW[it.id](c); c.restore();
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "alphabetic"; let z = 78; do c.font = `${z -= 2}px ${room.DISP}`; while (c.measureText(t(it.title)).width > w - 72); c.fillText(t(it.title), 36, h - 46);
    c.strokeStyle = "#dfe8ff"; c.lineWidth = 9; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.stroke();
  }

  /* ---------- folders and sheets ---------- */
  const root = new T.Group(), texs = [];
  let ps = null, sign = null; function stand(g) {                          // the console, its controller and its name
    ps = window.GameConsole(room); ps.body.scale.setScalar(.86); ps.body.position.set(-.23, 0, 0); ps.body.rotation.y = -.5; ps.pad.scale.setScalar(.56); ps.pad.position.set(.27, .2, .16); ps.pad.rotation.set(-.32, -.16, .05); g.add(ps.g);
    const x = room.cv(400, 200, (c, w, h) => { c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#fff8ee"; c.font = `96px ${room.DISP}`; c.fillText("Arcade", 6, 92); c.fillStyle = "#c3cdf0"; c.font = `600 50px ${room.BODY}`; c.fillText(`${U.P.arcade.length} games`, 8, 160); }); texs.push(x);
    sign = new T.Mesh(new T.PlaneGeometry(.56, .28), mat({ map: x, transparent: true, depthWrite: false })); sign.position.set(.32, .58, .1); g.add(sign); const hit = new T.Mesh(new T.PlaneGeometry(1.04, .9), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.set(.03, .44, .3); g.add(hit);
  }
  const all = dirs.map((d, k) => {
    const g = new T.Group(), hinge = new T.Group(), dark = d.ink || "#fff8ee"; root.add(g);
    if (d.arcade) stand(g); else g.add(new T.Mesh(tab, mat({ color: shade(d.color, -.13), side: T.DoubleSide }))); hinge.position.set(0, 0, .09); hinge.visible = !d.arcade; g.add(hinge);
    const face = room.cv(640, 378, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, shade(d.color, .05)); q.addColorStop(1, d.color); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = dark; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = `700 76px ${room.BODY}`; const l = wrap(c, t(d.title), w - 80); l.forEach((s, i) => c.fillText(s, 40, 100 + i * 84)); c.globalAlpha = .85; c.font = `400 50px ${room.BODY}`; c.fillText(`${d.items.length} courses`, 40, h - 40); c.globalAlpha = 1; });
    texs.push(face); hinge.add(new T.Mesh(FRONT, mat({ map: face, side: T.DoubleSide }))); g.userData.hot = { zone: "dir", i: k, label: () => `Open ${t(d.title)}` };
    const sheets = d.items.map((it, i) => {
      const x = room.cv(480, 581, (c, w, h) => {
        if (d.arcade) return cover(c, w, h, it);
        c.fillStyle = "#fdf8f0"; c.fillRect(0, 0, w, h); c.globalAlpha = .16; c.fillStyle = d.color; c.fillRect(0, 0, w, 322); c.globalAlpha = 1;
        c.save(); c.translate(w / 2 - 130, 32); c.scale(1.3, 1.3); c.lineCap = c.lineJoin = "round"; ink(c, INK, 7); DRAW[it.code]?.(c, d.pen || d.color); c.restore();
        c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "alphabetic"; let z = 70; do c.font = `${z -= 2}px ${room.DISP}`; while (c.measureText(it.code).width > w - 64); c.fillText(it.code, 32, 402); c.fillStyle = "#46507c"; c.font = `600 40px ${room.BODY}`; wrap(c, t(it.title), w - 60).forEach((s, n) => c.fillText(s, 32, 458 + n * 46));
      });
      texs.push(x); const m = new T.Mesh(SHEET, mat({ map: x, side: T.DoubleSide })); m.userData.hot = { zone: "crs", i, label: () => t(it.title) }; m.userData.lean = d.arcade ? 0 : (i * 37 % 7 - 3) * .009; root.add(m); return m;
    });
    return { d, g, hinge, sheets, home: v3(), ry: 0, size: 1, open: 0, hide: 0, play: 0 };
  });
  /* the screen a game runs on */
  const GX = 2.4, GY = 1.8, GC = v3(0, .62, 2.3), screen = new T.Group(), games = window.Games(room, U); texs.push(games.tex); screen.position.copy(GC); screen.visible = false; root.add(screen);
  screen.add(new T.Mesh(flat(rounded(GX + .1, GY + .1, .09, -GX / 2 - .05, -GY / 2 - .05), GX + .1, GY + .1), mat({ color: "#05070f" }))); { const m = new T.Mesh(flat(rounded(GX, GY, .05, -GX / 2, -GY / 2), GX, GY, -GX / 2, -GY / 2), mat({ map: games.tex })); m.position.z = .01; screen.add(m); const back = new T.Sprite(new T.SpriteMaterial({ map: room.halo, color: "#3f86ff", transparent: true, opacity: .6, depthWrite: false, blending: T.AdditiveBlending, fog: false })); back.scale.set(GX * 1.9, GY * 2, 1); back.position.z = -.3; screen.add(back); const foot = new T.Mesh(new T.ShapeGeometry(rounded(.8, .035, .015)), mat({ color: "#3a4468" })); foot.position.set(0, -GY / 2 - .16, .02); const neck = new T.Mesh(new T.PlaneGeometry(.12, .12), mat({ color: "#262e4c" })); neck.position.set(0, -GY / 2 - .1, -.01); screen.add(foot, neck); }
  const toScreen = p => [((p.x - GC.x) / GX + .5) * games.W, (.5 - (p.y - GC.y) / GY) * games.H];

  /* ---------- where things go ---------- */
  const STAGE = v3(0, -1.22, 1.6); let tall = false;
  const cols = n => n > 4 ? 3 : tall && n === 4 ? 2 : n;
  const cell = (n, i) => { const c = cols(n), rows = Math.ceil(n / c); const row = Math.min(c, n - (i / c | 0) * c); return v3((i % c - (row - 1) / 2) * 1.06, .5 + (rows - 1 - (i / c | 0)) * 1.25, 1.6); };
  function lay(isTall, doors, low) {                                     // low = how far below a card's center its folders sit
    tall = isTall; all.forEach(f => { const o = doors[f.d.s], u = f.d.n - (f.d.of - 1) / 2; f.ry = o.rotation.y; f.home.set(u * 1.04, -low, .12).applyAxisAngle(v3(0, 1, 0), f.ry).add(o.position); });
  }
  const a = v3(), away = v3(), SIDE = v3(GC.x - GX / 2 - .16, GC.y - GY / 2 - .16, GC.z);
  function tick(dt, tm, dir, idx) {
    games.tick(dt);
    all.forEach((f, k) => {
      const go = (x, y, s) => still ? y : Math.abs(y - x) < .001 ? y : x + (y - x) * Math.min(1, dt * s); f.open = go(f.open, dir === k ? 1 : 0, 4.2); f.hide = go(f.hide, dir >= 0 && dir !== k ? 1 : 0, 7);
      if (f.d.arcade) { f.play = go(f.play, dir === k && idx >= 0 ? 1 : 0, 6); screen.visible = f.play > .02; screen.scale.setScalar(Math.max(.001, ease(f.play))); }
      const p = ease(f.play), gone = 1 - p, e = ease(f.open), s = (1 + e * .28) * (1 - f.hide) * (tall ? gone : 1 - .22 * p); f.g.visible = s > .02; f.g.position.lerpVectors(f.home, STAGE, e); if (!still) f.g.position.y += Math.sin(tm * 1.1 + k * 1.7) * .018 * (1 - e); f.g.rotation.y = f.ry * (1 - e); f.g.scale.setScalar(Math.max(.001, s)); if (f.d.arcade) { if (!tall) f.g.position.lerp(SIDE, p); ps.tick(tm); if (!still) ps.body.rotation.y = -.5 + Math.sin(tm * .7) * .07; ps.pad.scale.setScalar(Math.max(.001, .56 * gone)); sign.scale.setScalar(Math.max(.001, gone)); } f.hinge.rotation.x = .14 + e * .3; f.g.updateMatrixWorld();
      f.sheets.forEach((m, i) => { m.material.color.setScalar(go(m.material.color.r, dir === k && idx >= 0 && idx !== i ? .3 : 1, 7)); const n = f.sheets.length, u = ease(clamp(f.open * (1 + n * .07) - i * .07)); a.set((i - (n - 1) / 2) * .03, .44 + (i % 3) * .022, .02 + .055 * (i + 1) / n); f.g.localToWorld(a); away.copy(cell(n, i)); m.visible = f.g.visible && (!f.d.arcade || u > .01); m.position.lerpVectors(a, away, u); m.position.z += Math.sin(u * PI) * .35; m.rotation.set(0, f.g.rotation.y * (1 - u), m.userData.lean * (1 + (1 - u) * 2)); m.scale.setScalar(Math.max(.001, (f.d.arcade ? .1 : .6 * s) * (1 - u) + u * gone)); });
    });
  }
  function view(k, i) {
    const n = all[k].sheets.length; if (i >= 0 && all[k].d.arcade) return tall ? { c: GC.clone(), n: v3(0, 0, 1), w: GX + .16, h: GY + .16 } : { c: v3(GC.x - .3, GC.y - .05, GC.z), n: v3(0, 0, 1), w: GX + .8, h: GY + .3 };
    if (i >= 0) return { c: cell(n, i), n: v3(0, 0, 1), w: 1.35, h: 1.55 };
    const top = cell(n, 0).y + SH / 2, low = STAGE.y - .08; return { c: v3(0, (top + low) / 2, 1.6), n: v3(0, 0, 1), w: Math.max(2, cols(n) * 1.06 + .06), h: top - low + .1 };
  }
  return { games, toScreen, plane: new T.Plane(v3(0, 0, 1), -GC.z), root, lay, tick, view, all, hits: k => k >= 0 ? [...all[k].sheets, all[k].g] : all.map(f => f.g), redraw: () => texs.forEach(x => x.redraw()) };
};
