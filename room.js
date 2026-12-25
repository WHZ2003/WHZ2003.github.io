/* The room: geometry, materials, lights, point cloud. Returns handles for studio.js.
   Units are about 1 metre. Right wall at z=-R, left wall at x=-R, camera looks in from +x +z. */
window.buildRoom = function (renderer, UI) {
  const T = THREE, P = UI.P, R = 4.6, H = 4.3, PI = Math.PI;
  const scene = new T.Scene(), hots = [], ticks = [];
  const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- materials: surfaces inside the scan radius disappear and reveal the point cloud ---------- */
  const lidarAt = v3(2.95, 1.62, 2.75), cut = { value: 0 }, origin = { value: lidarAt };
  function cuttable(m) {
    m.userData.cut = true;
    m.onBeforeCompile = s => {
      s.uniforms.uCut = cut; s.uniforms.uO = origin;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <project_vertex>",
        "#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=(modelMatrix*wq).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;uniform vec3 uO;uniform float uCut;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(distance(vWp,uO)<uCut)discard;");
    };
    return m;
  }
  const mats = {};
  const M = (c, o = {}) => mats[c + JSON.stringify(o)] ||= cuttable(new T.MeshStandardMaterial({ color: c, roughness: .72, envMapIntensity: .45, ...o }));
  const solid = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .5, envMapIntensity: .6, ...o });   // never scanned away (robot, LiDAR)
  const glow = (c, k = 1.6) => M(c, { emissive: c, emissiveIntensity: k, roughness: .4 });
  const texMat = (map, o = {}) => cuttable(new T.MeshStandardMaterial({ map, roughness: .8, envMapIntensity: .3, ...o }));
  const screenMat = (map, k = .85) => cuttable(new T.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k, roughness: .3, envMapIntensity: .3 }));

  const WOOD = "#8b4e33", OAK = "#b8734a", DARK = "#4b2a2c", CREAM = "#f6e7d2", WALL = "#6d5a92", TRIM = "#4c3a66", CORAL = "#e2604a", TEAL = "#2f9c93", INK = "#262038", BRASS = "#d9a24c";

  /* ---------- helpers ---------- */
  const geos = {}, G = (k, f) => geos[k] ||= f();
  function rbox(w, h, d, r = .04, s = 2) {
    return G(["rb", w, h, d, r, s].join(), () => {
      r = Math.min(r, w / 2, h / 2, d / 2); const n = s * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal, a = v3(), hs = .5 / n;
      for (let i = 0; i < p.count; i++) {
        a.fromBufferAttribute(p, i); const sx = Math.sign(a.x), sy = Math.sign(a.y), sz = Math.sign(a.z);
        a.x -= sx * hs; a.y -= sy * hs; a.z -= sz * hs; a.normalize();
        p.setXYZ(i, (w / 2 - r) * sx + a.x * r, (h / 2 - r) * sy + a.y * r, (d / 2 - r) * sz + a.z * r); q.setXYZ(i, a.x, a.y, a.z);
      } return g;
    });
  }
  const box = (w, h, d) => G(["b", w, h, d].join(), () => new T.BoxGeometry(w, h, d));
  const cyl = (a, b, h, n = 24) => G(["c", a, b, h, n].join(), () => new T.CylinderGeometry(a, b, h, n));
  const sph = (r, n = 24) => G(["s", r, n].join(), () => new T.SphereGeometry(r, n, Math.ceil(n * .7)));
  const tor = (r, t, n = 40) => G(["t", r, t, n].join(), () => new T.TorusGeometry(r, t, 10, n));
  function put(par, geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true;
    if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s); if (o.nc) m.userData.nocloud = true;
    par.add(m); return m;
  }
  const grp = (par, x = 0, y = 0, z = 0, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g); return g; };
  function rod(par, a, b, r, mat) { const A = v3(...a), B = v3(...b), m = put(par, cyl(r, r, 1, 10), mat); m.position.copy(A).add(B).multiplyScalar(.5); m.scale.y = A.distanceTo(B); m.quaternion.setFromUnitVectors(v3(0, 1, 0), B.sub(A).normalize()); return m; }
  function cv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; x.redraw = d => { g.clearRect(0, 0, w, h); (d || draw)(g, w, h); x.needsUpdate = true; }; x.redraw(); return x; }
  const hot = (o, d) => { o.userData.hot = d; hots.push(o); return o; };
  const proxy = (par, r, x, y, z) => { const m = new T.Mesh(sph(r, 8), new T.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData.nocloud = true; par.add(m); return m; };
  const DISP = '"ZCOOL QingKe HuangYou","Microsoft YaHei",sans-serif', BODY = '"Sofia Sans","Segoe UI",sans-serif';
  const halo = cv(128, 128, (g, w) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, "#fff"); a.addColorStop(.25, "rgba(255,255,255,.45)"); a.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = a; g.fillRect(0, 0, w, w); });
  const halos = [];
  function flare(par, c, s, x, y, z, k = .5) { const m = new T.Sprite(new T.SpriteMaterial({ map: halo, color: c, transparent: true, opacity: k, depthWrite: false, blending: T.AdditiveBlending })); m.scale.setScalar(s); m.position.set(x, y, z); m.raycast = () => {}; m.userData.k = k; par.add(m); halos.push(m); return m; }
  const shade = cv(128, 128, (g, w) => { const a = g.createRadialGradient(64, 64, 8, 64, 64, 64); a.addColorStop(0, "rgba(20,6,30,.6)"); a.addColorStop(1, "rgba(20,6,30,0)"); g.fillStyle = a; g.fillRect(0, 0, w, w); });
  const shadeMat = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }), shades = [];
  function under(x, z, w, d, ry = 0) { const m = new T.Mesh(new T.PlaneGeometry(w, d), shadeMat); m.rotation.set(-PI / 2, 0, ry); m.position.set(x, .012, z); m.raycast = () => {}; m.userData.nocloud = true; scene.add(m); shades.push(m); }

  /* Red-blue scale matching the electric-field image */
  function field(v) { const c = v < 0 ? [[247, 231, 214], [47, 111, 176], [24, 58, 118]] : [[247, 231, 214], [217, 84, 66], [150, 24, 44]], k = Math.min(1, Math.abs(v)) * 2, i = Math.min(1, k | 0), f = k - i; return `rgb(${c[i].map((a, j) => a + (c[i + 1][j] - a) * f | 0)})`; }

  /* ---------- shell ---------- */
  const plank = cv(1024, 1024, (g, w, h) => {
    g.fillStyle = "#6e3d28"; g.fillRect(0, 0, w, h); const n = 11, ph = h / n;
    for (let i = 0; i < n; i++) for (let x = -rnd() * 300; x < w;) { const l = 240 + rnd() * 280, L = 47 + rnd() * 9; g.fillStyle = `hsl(${22 + rnd() * 5} 47% ${L}%)`; g.fillRect(x, i * ph, l - 2, ph - 3); g.strokeStyle = `hsl(20 45% ${L - 6}% / .5)`; for (let k = 0; k < 4; k++) { const y = i * ph + 10 + rnd() * (ph - 20); g.beginPath(); g.moveTo(x + 4, y); g.bezierCurveTo(x + l * .3, y + rnd() * 10 - 5, x + l * .6, y + rnd() * 10 - 5, x + l - 6, y); g.stroke(); } x += l; }
  });
  const base = grp(scene);
  put(base, rbox(2 * R + .9, .5, 2 * R + .9, .16, 3), M(DARK), 0, -.42, 0);
  put(base, box(2 * R + .5, .2, 2 * R + .5), M(WOOD), 0, -.1, 0);
  put(base, box(2 * R + .56, .05, 2 * R + .56), glow("#ff9a62", 1.3), 0, -.165, 0, { cast: false });
  const floor = put(base, G("floor", () => new T.PlaneGeometry(2 * R + .5, 2 * R + .5)), texMat(plank, { roughness: .55 }), 0, .003, 0, { r: [-PI / 2, 0, 0], cast: false });
  floor.userData.floor = true;

  const wallA = grp(scene, 0, 0, -R), wallB = grp(scene, -R, 0, 0, PI / 2);   // wallB: local x = -world z, local z = distance from the wall
  const WIN = { x: 2.2, y: 2.65, w: 2.3, h: 1.9 };
  put(wallA, new T.PlaneGeometry(2 * R, H), M(WALL, { roughness: .95 }), 0, H / 2, 0, { cast: false });
  { const s = new T.Shape(); s.moveTo(-R, 0); s.lineTo(R, 0); s.lineTo(R, H); s.lineTo(-R, H); s.closePath(); const a = WIN.x - WIN.w / 2, b = WIN.x + WIN.w / 2, c = WIN.y - WIN.h / 2, d = WIN.y + WIN.h / 2, o = new T.Path(); o.moveTo(a, c); o.lineTo(a, d); o.lineTo(b, d); o.lineTo(b, c); o.closePath(); s.holes.push(o); put(wallB, new T.ShapeGeometry(s), M(WALL, { roughness: .95 }), 0, 0, 0, { cast: false }); }
  for (const w of [wallA, wallB]) {
    put(w, box(2 * R, 1.05, .05), M(TRIM, { roughness: .85 }), 0, .525, .025); put(w, box(2 * R, .07, .1), M(WOOD), 0, 1.07, .05); put(w, box(2 * R, .16, .08), M(DARK), 0, .08, .04);
    put(w, box(2 * R + .24, .12, .24), M(WOOD), w === wallA ? -.06 : .06, H + .05, -.08);
    put(w, box(.16, H, .2), M(WOOD), w === wallA ? R + .06 : -R - .06, H / 2, -.08);
  }

  /* Outside the window: Cambridge and Urbana */
  const CITY = ["Cambridge, on the Charles", "Urbana, corn country"];
  let city = 0, night = 1;
  function drawCity(g, w, h) {
    const n = night > .5, sky = g.createLinearGradient(0, 0, 0, h * .8);
    (n ? ["#141a4a", "#4a3f8f", "#c96a7a"] : ["#7cc6e6", "#bfe6ee", "#ffe3bd"]).forEach((c, i) => sky.addColorStop(i / 2, c)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    let s = 11 + city; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
    if (n) { g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { g.globalAlpha = .3 + r() * .7; g.fillRect(r() * w, r() * h * .45, 2, 2); } g.globalAlpha = 1; }
    g.fillStyle = n ? "#fff3cf" : "#fffbe6"; g.beginPath(); g.arc(w * .74, h * .2, n ? 26 : 34, 0, 7); g.fill();
    const lit = (x, y, bw, bh) => { for (let a = x + 6; a < x + bw - 6; a += 13) for (let b = y + 8; b < y + bh - 8; b += 16) { g.fillStyle = n ? (r() > .4 ? "#ffd98a" : "#2c2350") : "#ffffff88"; g.fillRect(a, b, 6, 8); } };
    if (city === 0) {
      const y = h * .66, brick = n ? "#5e2f45" : "#b5593f"; for (let x = -10; x < w;) { const bw = 50 + r() * 60, bh = 50 + r() * 60; g.fillStyle = r() > .5 ? brick : (n ? "#46305e" : "#cf7d55"); g.fillRect(x, y - bh, bw, bh); lit(x, y - bh, bw, bh); x += bw + 3; }
      const tx = w * .36; g.fillStyle = brick; g.fillRect(tx - 24, y - 140, 48, 140); g.fillStyle = n ? "#d8d0ea" : "#fffaf0"; g.fillRect(tx - 18, y - 176, 36, 38); g.fillStyle = n ? "#3f6d86" : "#3d8a86"; g.beginPath(); g.arc(tx, y - 176, 20, PI, 0); g.fill(); g.fillRect(tx - 2, y - 222, 4, 30);
      g.fillStyle = n ? "#27306e" : "#5fa9c9"; g.fillRect(0, y, w, h); g.fillStyle = n ? "#6a5b8e" : "#e7d3b5"; g.fillRect(0, y + 16, w, 14); for (let x = 20; x < w; x += 104) { g.fillRect(x, y + 28, 16, 46); g.beginPath(); g.moveTo(x + 16, y + 74); g.arc(x + 60, y + 74, 44, PI, 0); g.lineTo(x + 104, y + 28); g.lineTo(x + 16, y + 28); g.fill(); }
      g.fillStyle = n ? "#ffd98a66" : "#ffffff88"; for (let i = 0; i < 26; i++) g.fillRect(r() * w, y + 84 + r() * (h - y - 90), 20 + r() * 34, 3);
    } else {
      const y = h * .62; g.fillStyle = n ? "#3f3a72" : "#8fb57a"; g.fillRect(0, y - 14, w, 20); g.fillStyle = n ? "#8b86b5" : "#d5dbe0"; g.fillRect(w * .2, y - 92, 40, 84); g.fillRect(w * .2 + 44, y - 74, 40, 66); g.beginPath(); g.arc(w * .2 + 20, y - 92, 20, PI, 0); g.arc(w * .2 + 64, y - 74, 20, PI, 0); g.fill(); g.fillStyle = n ? "#7d3148" : "#c2452f"; g.beginPath(); g.moveTo(w * .41, y - 8); g.lineTo(w * .41, y - 48); g.lineTo(w * .47, y - 74); g.lineTo(w * .53, y - 48); g.lineTo(w * .53, y - 8); g.fill();
      const tx = w * .68; g.strokeStyle = g.fillStyle = n ? "#b9b3dc" : "#eef2f4"; g.lineWidth = 5; for (const d of [-22, 0, 22]) { g.beginPath(); g.moveTo(tx + d * .7, y - 92); g.lineTo(tx + d, y - 6); g.stroke(); } g.beginPath(); g.ellipse(tx, y - 108, 36, 24, 0, 0, 7); g.fill();
      for (let i = 0; i < 9; i++) { const yy = y + i * i * 2.6; g.fillStyle = i % 2 ? (n ? "#2e4a4c" : "#5f9a3f") : (n ? "#3d5f55" : "#86b84a"); g.fillRect(0, yy, w, h); g.fillStyle = n ? "#c9a05a" : "#f2cf55"; for (let x = (i % 2) * 14; x < w; x += 22 + i * 3) g.fillRect(x, yy - 5 - i, 3 + i * .5, 7 + i); }
    }
  }
  const cityTex = cv(560, 460, drawCity);
  const win = grp(wallB, WIN.x, WIN.y, 0);
  hot(win, { act: "city", label: () => UI.t(CITY[city]) });
  put(win, new T.PlaneGeometry(WIN.w + .5, WIN.h + .4), screenMat(cityTex, .8), 0, 0, -.12, { cast: false, recv: false });
  for (const [w, h, x, y] of [[WIN.w + .2, .12, 0, WIN.h / 2 + .03], [WIN.w + .2, .12, 0, -WIN.h / 2 - .03], [.12, WIN.h + .1, WIN.w / 2 + .03, 0], [.12, WIN.h + .1, -WIN.w / 2 - .03, 0], [.05, WIN.h, 0, 0], [WIN.w, .05, 0, .28]]) put(win, box(w, h, .14), M(CREAM), x, y, .04);
  put(win, rbox(WIN.w + .5, .09, .34, .03), M(CREAM), 0, -WIN.h / 2 - .1, .16);
  rod(win, [-1.65, 1.2, .2], [1.65, 1.2, .2], .025, M(BRASS, { metalness: .8, roughness: .3 }));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(win, cyl(.075, .095, 2.35, 10), M(CORAL, { roughness: .95 }), s * (1.18 + i * .105), .02, .2 + (i % 2) * .05);

  /* String lights */
  for (const w of [wallA, wallB]) for (let i = 0; i <= 26; i++) { const u = i / 26, x = -R + .1 + u * (2 * R - .2), y = H - .12 - Math.abs(Math.sin(u * PI * 4)) * .26; put(w, sph(.035, 8), glow("#ffd59a", 2.4), x, y, .1, { cast: false }); if (i % 3 === 1) flare(w, "#ffb060", .5, x, y, .14, .35); }

  /* ---------- rug: a 2D electric-field pattern ---------- */
  const rug = cv(1024, 1024, (g, w) => { g.beginPath(); g.arc(512, 512, 510, 0, 7); g.clip(); for (let r = 512; r > 0; r -= 6) { g.fillStyle = r > 490 ? "#f3dcc0" : field(Math.cos(r * .034 + .5) * (.35 + .65 * Math.min(1, r / 330))); g.beginPath(); for (let a = 0; a <= 90; a++) { const q = a / 90 * 2 * PI, k = r + (r > 490 ? 0 : Math.sin(q * 7 + r * .05) * 3 + Math.sin(q * 13 - r * .03) * 2); g.lineTo(512 + Math.cos(q) * k, 512 + Math.sin(q) * k); } g.fill(); } g.globalAlpha = .1; g.strokeStyle = "#2a1030"; for (let y = 0; y < w; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  put(scene, cyl(1.82, 1.84, .035, 72), M("#f3dcc0", { roughness: 1 }), .55, .02, .75);
  put(scene, new T.CircleGeometry(1.81, 72), texMat(rug, { roughness: 1 }), .55, .04, .75, { r: [-PI / 2, 0, 0], cast: false }).userData.floor = true;

  /* ---------- desk and computer ---------- */
  const desk = grp(wallA, -.3, 0, .78); under(-.3, -R + .85, 4.2, 2.2);
  put(desk, rbox(3.4, .1, 1.3, .035), M(OAK, { roughness: .5 }), 0, 1.2, 0);
  put(desk, rbox(.95, 1.1, 1.1, .03), M(WOOD), -1.15, .6, 0); for (let i = 0; i < 3; i++) { put(desk, rbox(.8, .28, .04, .02), M(OAK), -1.15, .27 + i * .33, .56); put(desk, sph(.03, 10), M(BRASS, { metalness: .8, roughness: .3 }), -1.15, .27 + i * .33, .6); }
  for (const z of [-.5, .5]) put(desk, rbox(.09, 1.15, .09, .02), M(WOOD), 1.55, .58, z);
  const code = cv(1024, 600, (g, w, h) => {
    g.fillStyle = "#10122c"; g.fillRect(0, 0, w, h); g.fillStyle = "#1c2048"; g.fillRect(0, 0, w, 46); ["#ff6f61", "#ffc857", "#4fd1a5"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(30 + i * 30, 23, 9, 0, 7); g.fill(); });
    const C = ["#ff8f7a", "#7fd6ff", "#c7b3ff", "#8ff0c0", "#ffd98a"]; for (let i = 0; i < 15; i++) { let x = 36 + [0, 1, 1, 2, 2, 3, 2, 1, 0, 1, 2, 2, 1, 1, 0][i] * 34; for (let k = 0; k < 2 + rnd() * 3; k++) { const l = 30 + rnd() * 110; g.fillStyle = C[rnd() * 5 | 0]; g.globalAlpha = .9; g.beginPath(); g.roundRect(x, 74 + i * 34, l, 14, 7); g.fill(); x += l + 14; } }
    g.globalAlpha = 1; g.fillStyle = "#0b0d22"; g.fillRect(610, 70, 384, 500); g.strokeStyle = "#7fd6ff"; g.lineWidth = 2;   // a wireframe sphere on the right
    for (let i = 0; i < 9; i++) { const a = (i - 4) / 4.5; g.beginPath(); g.ellipse(802, 320 + a * 150, Math.sqrt(1 - a * a) * 150, Math.sqrt(1 - a * a) * 42, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(802, 320, Math.abs(Math.cos(i / 9 * PI)) * 150, 150, 0, 0, 7); g.stroke(); }
  });
  const pc = grp(desk, 0, 1.25, -.2); hot(pc, { zone: "exp" });
  put(pc, rbox(1.72, 1.02, .08, .04), M(INK, { roughness: .35 }), 0, .78, 0); const screen = put(pc, new T.PlaneGeometry(1.6, .9), screenMat(code, 1), 0, .78, .043, { cast: false });
  put(pc, rbox(.12, .34, .08, .02), M(INK), 0, .16, -.03); put(pc, rbox(.62, .035, .34, .015), M(INK), 0, .02, .04);
  put(desk, rbox(1.05, .035, .36, .015), M("#ece3f2"), 0, 1.27, .34); { const k = new T.InstancedMesh(rbox(.056, .03, .056, .01, 1), M("#ffffff", { roughness: .6 }), 60), m = new T.Matrix4(); for (let i = 0; i < 60; i++) { k.setMatrixAt(i, m.makeTranslation(-.46 + (i % 15) * .0657, 1.298, .23 + (i / 15 | 0) * .072)); k.setColorAt(i, new T.Color(i === 14 || i === 59 ? CORAL : i % 15 === 0 ? TEAL : "#fff8ee")); } k.receiveShadow = true; desk.add(k); }
  put(desk, sph(.075, 16), M("#ece3f2"), .72, 1.27, .36, { s: [.8, .5, 1.2] });
  { const l = grp(desk, 1.18, 1.25, .08, -.35); put(l, rbox(.74, .03, .5, .012), M("#b9b4cc", { metalness: .5, roughness: .35 }), 0, .02, .1); const s = grp(l, 0, .03, -.15); s.rotation.x = -.28; put(s, rbox(.74, .5, .025, .012), M("#b9b4cc", { metalness: .5, roughness: .35 }), 0, .25, 0); const lt = cv(400, 260, (g, w, h) => { g.fillStyle = "#0d1030"; g.fillRect(0, 0, w, h); for (let x = 0; x < 20; x++) for (let y = 0; y < 13; y++) { g.fillStyle = field(Math.cos(Math.hypot(x - 10, y - 6.5) * 1.05)); g.fillRect(x * 20 + 1, y * 20 + 1, 18, 18); } }); put(s, new T.PlaneGeometry(.68, .44), screenMat(lt, .7), 0, .25, .014, { cast: false }); }
  { const l = grp(desk, -1.45, 1.25, -.3); put(l, cyl(.14, .16, .04), M(TEAL), 0, .02, 0); rod(l, [0, .03, 0], [-.12, .5, 0], .017, M(BRASS, { metalness: .8, roughness: .3 })); rod(l, [-.12, .5, 0], [.16, .78, .05], .017, M(BRASS, { metalness: .8, roughness: .3 })); put(l, cyl(.06, .16, .18), M(TEAL), .2, .74, .06, { r: [0, 0, .5] }); put(l, sph(.05, 12), glow("#ffdca0", 3), .23, .69, .06, { cast: false }); flare(l, "#ffbf70", 1, .24, .68, .08, .5); }
  { const c = grp(scene, .85, 0, -2.75, .5); under(.85, -2.75, 1.5, 1.5); put(c, rbox(.78, .13, .74, .06, 3), M(TEAL, { roughness: .9 }), 0, .7, 0); put(c, rbox(.74, .86, .12, .06, 3), M(TEAL, { roughness: .9 }), 0, 1.24, .36, { r: [.12, 0, 0] }); put(c, cyl(.04, .04, .5, 12), M(INK), 0, .4, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; rod(c, [0, .14, 0], [Math.cos(a) * .36, .08, Math.sin(a) * .36], .025, M(INK)); put(c, sph(.045, 10), M(INK), Math.cos(a) * .36, .045, Math.sin(a) * .36); } }

  /* Pictures as textures, cropped to the frame; a plain colour stays if loading fails */
  const loads = [];
  function photo(src, w, h, bg, fit) { const x = cv(Math.round(w * 640), Math.round(h * 640), (g, W, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W, H2); }); if (location.protocol !== "file:") loads.push(new Promise(ok => { const im = new Image(); im.onload = () => { x.redraw((g, W, H2) => { g.fillStyle = bg; g.fillRect(0, 0, W, H2); const s = (fit ? Math.min : Math.max)(W / im.width, H2 / im.height); g.drawImage(im, (W - im.width * s) / 2, (H2 - im.height * s) * (fit ? .5 : .4), im.width * s, im.height * s); }); ok(); }; im.onerror = ok; im.src = src; })); return x; }

  { const f = grp(desk, -.98, 1.25, .28, .3); hot(f, { zone: "about" }); f.rotation.x = -.12; put(f, rbox(.42, .54, .04, .015), M(BRASS, { metalness: .6, roughness: .35 }), 0, .28, 0); put(f, new T.PlaneGeometry(.35, .46), texMat(photo(P.portrait, .7, .92, "#fff")), 0, .28, .022, { cast: false }); put(f, box(.04, .3, .02), M(WOOD), 0, .15, -.09, { r: [-.5, 0, 0] }); }

  /* ---------- results wall ---------- */
  const frames = P.results.slice(0, 6).map((it, i) => { const g = grp(wallA, -1.62 + (i % 3) * 1.12, i < 3 ? 3.55 : 2.83, .03); hot(g, { zone: "wall", i, label: () => UI.t(it.title) }); put(g, rbox(1.02, .68, .05, .015), M(i % 2 ? OAK : CREAM), 0, 0, 0); put(g, new T.PlaneGeometry(.9, .56), texMat(photo(it.photo, .9, .56, "#15122a"), { roughness: .5 }), 0, 0, .027, { cast: false }); return g; });

  /* Neon sign */
  const neon = cv(1024, 220, (g, w, h) => { g.textAlign = "center"; g.textBaseline = "middle"; g.font = `118px ${DISP}`; const k = Math.min(1, 940 / g.measureText(P.sign).width); g.font = `${118 * k}px ${DISP}`; g.shadowColor = "#ff6a5a"; for (const b of [46, 22]) { g.shadowBlur = b; g.fillStyle = "#ff9a80"; g.fillText(P.sign, w / 2, h / 2); } g.shadowBlur = 0; g.fillStyle = "#fff0e2"; g.fillText(P.sign, w / 2, h / 2); });
  const neonMat = cuttable(new T.MeshBasicMaterial({ map: neon, transparent: true, toneMapped: false })); { const m = put(wallA, new T.PlaneGeometry(2.7, .58), neonMat, 3.12, 3.62, .07, { cast: false, recv: false }); m.userData.nocloud = true; flare(wallA, "#ff6a5a", 3, 3.12, 3.62, .2, .22); }

  /* ---------- bookshelf ---------- */
  const shelf = grp(wallA, 3.35, 0, .32); under(3.35, -R + .4, 2.9, 1.5); hot(shelf, { zone: "work" });
  put(shelf, box(2.06, 3, .04), M(DARK), 0, 1.5, -.27); for (const x of [-1.03, 1.03]) put(shelf, rbox(.07, 3.06, .58, .02), M(WOOD), x, 1.53, 0); for (let i = 0; i < 6; i++) put(shelf, rbox(2.06, .06, .56, .015), M(WOOD), 0, .1 + i * .588, 0);
  const lv = i => .13 + i * .588;
  { const list = [], C = ["#c9533f", "#2f6fb0", "#e0a53c", "#3f9f86", "#8a5fb5", "#f0d9bb", "#3d346f", "#d98a6a"]; for (const l of [0, 1, 3, 4]) { let x = -.95; const end = l === 1 ? .3 : l === 3 ? .95 : l === 4 ? .1 : .95, from = l === 3 ? .05 : -.95; x = from; while (x < end) { const w = .05 + rnd() * .07, h = .32 + rnd() * .16; list.push([x + w / 2, lv(l) + h / 2, -.02 + rnd() * .06, w - .006, h, .36, C[rnd() * C.length | 0]]); x += w; } } const m = new T.InstancedMesh(box(1, 1, 1), M("#ffffff", { roughness: .85 }), list.length), a = new T.Matrix4(); list.forEach((b, i) => { m.setMatrixAt(i, a.makeScale(b[3], b[4], b[5]).setPosition(b[0], b[1], b[2])); m.setColorAt(i, new T.Color(b[6])); }); m.castShadow = m.receiveShadow = true; shelf.add(m); }
  put(shelf, cyl(.13, .1, .2), M(CREAM), .7, lv(1) + .1, 0); for (let i = 0; i < 9; i++) put(shelf, sph(.09, 10), M(i % 2 ? "#4f9a54" : "#3b7f4c"), .7 + (rnd() - .5) * .3, lv(1) + .26 + rnd() * .14, (rnd() - .5) * .2, { s: [1, .7, 1] });
  const zi = P.projects.findIndex(p => p.microscope), scope = grp(shelf, -.64, lv(3), .04); if (zi >= 0) hot(scope, { zone: "work", i: zi, label: () => UI.t(P.projects[zi].title) });
  { const W = M("#fff1de", { roughness: .35 }), K = M(INK, { roughness: .35 }), A = M("#5b6ee0", { roughness: .4 }); proxy(scope, .25, 0, .25, 0); put(scope, rbox(.32, .04, .22, .015), K, 0, .02, 0); rod(scope, [-.11, .04, 0], [-.13, .22, 0], .032, W); rod(scope, [-.13, .22, 0], [-.07, .37, 0], .03, W); rod(scope, [-.07, .37, 0], [.05, .36, 0], .028, W); put(scope, sph(.032, 14), W, -.13, .22, 0); put(scope, sph(.03, 14), W, -.07, .37, 0);
    rod(scope, [.05, .23, 0], [.05, .39, 0], .04, W); rod(scope, [.05, .385, 0], [-.03, .475, 0], .028, K); rod(scope, [.05, .17, 0], [.05, .235, 0], .02, M(BRASS, { metalness: .8, roughness: .3 })); put(scope, rbox(.22, .02, .19, .006), K, .03, .135, 0); put(scope, box(.13, .006, .05), glow("#6fe3d2", 1.6), .05, .149, .02, { cast: false }); put(scope, cyl(.034, .034, .17, 20), A, -.125, .16, 0, { r: [PI / 2, 0, 0] }); put(scope, sph(.024, 12), glow("#ffd98a", 1.8), .05, .055, 0, { cast: false }); }
  { const k = put(shelf, new T.TorusKnotGeometry(.12, .035, 90, 10), M(CORAL, { roughness: .3 }), .55, lv(4) + .24, 0); put(shelf, cyl(.13, .15, .04), M(INK), .55, lv(4) + .02, 0); }
  put(shelf, box(1.96, .025, .03), glow("#ffc98a", 1.4), 0, lv(3) - .07, .24, { cast: false, nc: true });
  const books = P.projects.slice(0, 10).map((it, i, all) => { const w = Math.min(.26, 1.93 / all.length - .035), g = grp(shelf, (i - (all.length - 1) / 2) * (w + .035), lv(2) + .25, .02); hot(g, { zone: "work", i, label: () => UI.t(it.title) }); const s = cv(128, 256, (c, W, H2) => { c.fillStyle = it.color; c.fillRect(0, 0, W, H2); c.fillStyle = "#fff5e6"; c.fillRect(0, 16, W, 5); c.fillRect(0, H2 - 21, W, 5); c.save(); c.translate(W / 2, H2 / 2); c.rotate(PI / 2); c.textAlign = "center"; c.textBaseline = "middle"; let z = 58; do c.font = `${z -= 2}px ${DISP}`; while (c.measureText(it.spine).width > 196); c.fillText(it.spine, 0, 4); c.restore(); }); const side = M(it.color, { roughness: .7 }); const b = put(g, box(w, .5, .42), [side, M("#fff3df"), M("#fff3df"), M("#fff3df"), texMat(s, { roughness: .6 }), side]); g.userData.tex = s; g.userData.home = g.position.z; return g; });

  /* ---------- research cabinet ---------- */
  const cab = grp(wallB, -.55, 0, .36); under(-R + .5, .55, 1.6, 2.9); hot(cab, { zone: "lab" });
  put(cab, box(2.06, 2.9, .04), M(TRIM), 0, 1.5, -.3); for (const x of [-1.05, 0, 1.05]) put(cab, rbox(.07, 2.95, .64, .02), M(OAK), x, 1.5, 0); for (const y of [.12, .82, 1.88, 2.95]) put(cab, rbox(2.12, .07, .66, .02), M(OAK), 0, y, 0);
  for (const x of [-.53, .53]) { put(cab, rbox(.94, .6, .04, .015), M(WOOD), x, .47, .31); put(cab, sph(.03, 10), M(BRASS, { metalness: .8, roughness: .3 }), x * .3, .5, .35); for (const y of [1.83, 2.9]) put(cab, box(.9, .02, .04), glow("#ffd9a0", 2), x, y, .22, { cast: false, nc: true }); }
  const TERRA = M("#d27a52", { roughness: .6 }), STEEL = M("#c9cfdd", { metalness: .7, roughness: .25 }), RED = M("#cf3b3f"), BLUE = M("#2c6cb4");
  const MODEL = {
    chair(g) { for (let i = 0; i < 5; i++) put(g, tor(.1 + i * .07, .011, 48), i % 2 ? BLUE : RED, 0, .03, 0, { r: [-PI / 2, 0, 0] }); const c = grp(g, 0, .04, 0, .5), a = .14, s = .26, t = .6, k = .013, r = (p, q) => rod(c, p, q, k, TERRA); for (const x of [-a, a]) for (const z of [-a, a]) { r([x, 0, z], [x, s, z]); put(c, sph(.02, 8), TERRA, x, s, z); } for (const z of [-a, 0, a]) r([-a, s, z], [a, s, z]); for (const x of [-a, 0, a]) r([x, s, -a], [x, s, a]); for (const x of [-a, a]) r([x, s, -a], [x, t, -a * 1.35]); for (const y of [.38, .49, .6]) r([-a, y, -a * (1 + (y - s))], [a, y, -a * (1 + (y - s))]); return c; },
    lidar(g) { const c = grp(g, 0, 0, 0); put(c, cyl(.045, .055, .24), M(INK), 0, .12, 0); put(c, rbox(.34, .1, .24, .02), M("#3a4668"), 0, .29, 0); put(c, cyl(.1, .11, .08), STEEL, -.05, .38, 0); put(c, sph(.1, 20), M("#1b2440", { roughness: .1, metalness: .4 }), -.05, .42, 0, { s: [1, .8, 1] }); put(c, rbox(.11, .11, .14, .015), M(INK), .1, .4, .03); put(c, cyl(.035, .035, .07), STEEL, .1, .4, .12, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI, y = .5 + Math.sin(i * 2.4) * .09; put(c, sph(.011, 6), glow(i % 3 ? "#7fe0ff" : "#ffb27a", 1.6), Math.cos(a) * .3, y, Math.sin(a) * .22, { cast: false }); } return c; },
    bike(g) { const c = grp(g, .02, .19, 0, .35), F = M("#8c3d2b", { roughness: .4 }); for (const x of [-.2, .2]) { put(c, tor(.15, .016), M("#f1ebe0"), x, 0, 0); put(c, tor(.168, .008), M(INK), x, 0, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * PI; rod(c, [x - Math.cos(a) * .15, -Math.sin(a) * .15, 0], [x + Math.cos(a) * .15, Math.sin(a) * .15, 0], .003, STEEL); } } const r = (a, b) => rod(c, [...a, 0], [...b, 0], .012, F); r([-.2, 0], [-.02, -.02]); r([-.2, 0], [-.08, .22]); r([-.02, -.02], [-.09, .27]); r([-.08, .22], [.14, .23]); r([-.02, -.02], [.15, .2]); r([.2, 0], [.13, .3]); put(c, rbox(.11, .03, .05, .014), M(INK), -.09, .29, 0); rod(c, [.13, .3, -.08], [.13, .3, .08], .009, STEEL); put(g, sph(.09), M("#8a4a2e"), -.3, .1, .17); const b = grp(g, .22, 0, .2, -.3); put(b, rbox(.17, .2, .1, .04), M("#dcc191"), 0, .11, 0); put(b, rbox(.12, .09, .04, .02), M("#c7a670"), 0, .08, .06); return c; },
    mouse(g) { const c = grp(g, 0, 0, 0, .35), F = M("#d9cfd0", { roughness: .95 }), K = M("#eda5a0"); put(c, sph(.17), F, 0, .15, -.04, { s: [.85, .85, 1.25] }); put(c, sph(.11), F, 0, .2, .18, { s: [.9, .9, 1.15] }); put(c, sph(.02, 10), K, 0, .2, .31); for (const x of [-1, 1]) { put(c, sph(.065, 14), F, x * .085, .31, .13, { s: [1, 1, .35] }); put(c, sph(.045, 12), K, x * .085, .31, .147, { s: [1, 1, .3] }); put(c, sph(.016, 8), M(INK, { roughness: .1 }), x * .055, .235, .275); put(c, sph(.035, 8), K, x * .07, .025, .12, { s: [1, .6, 1.4] }); } put(c, new T.TubeGeometry(new T.CatmullRomCurve3([v3(0, .1, -.24), v3(.1, .05, -.34), v3(.26, .04, -.28), v3(.34, .1, -.16)]), 24, .012, 8), K); put(g, cyl(.05, .05, .05), glow("#e2503f", .7), -.33, .025, .2); put(g, cyl(.05, .05, .05), glow("#3b8be0", .7), .33, .025, .2); return c; }
  };
  const exhibits = P.research.slice(0, 4).map((it, i) => { const g = grp(cab, i % 2 ? .53 : -.53, i < 2 ? 1.915 : .855, .02); hot(g, { zone: "lab", i, label: () => UI.t(it.title) }); proxy(g, .42, 0, .35, 0); const m = grp(g, 0, 0, 0); MODEL[it.model](m); m.scale.setScalar(1.22); const tag = cv(320, 72, (c, w, h) => { c.fillStyle = "#f3dcae"; c.fillRect(0, 0, w, h); c.fillStyle = "#4b2a2c"; c.font = `46px ${DISP}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(it.tag, w / 2, h / 2 + 3); }); put(g, box(.44, .1, .02), [M(BRASS), M(BRASS), M(BRASS), M(BRASS), texMat(tag), M(BRASS)], 0, -.035, .34); g.userData.model = m; g.userData.tex = tag; return g; });
  put(cab, cyl(.16, .12, .24), M(CORAL), -.7, 3.1, 0); for (let i = 0; i < 12; i++) { const a = i * 2.4; put(cab, sph(.12, 10), M(i % 2 ? "#4f9a54" : "#3b7f4c"), -.7 + Math.cos(a) * .2, 3.28 + (i % 4) * .05, Math.sin(a) * .15, { s: [1.2, .35, .6], r: [0, a, .4] }); }

  /* Wall clock showing the visitor's local time */
  const clock = grp(wallB, -.95, 3.72, .06); put(clock, cyl(.32, .32, .07, 40), M(WOOD), 0, 0, 0, { r: [PI / 2, 0, 0] }); put(clock, cyl(.27, .27, .08, 40), M(CREAM), 0, 0, .005, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; put(clock, box(.012, .04, .01), M(INK), Math.sin(a) * .22, Math.cos(a) * .22, .05, { r: [0, 0, -a], cast: false }); }
  const hand = (l, w, c) => { const g = grp(clock, 0, 0, .055); put(g, box(w, l, .01), M(c), 0, l / 2 - .02, 0, { cast: false }); return g; }, hh = hand(.14, .022, INK), mh = hand(.2, .015, CORAL);
  ticks.push(() => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; mh.rotation.z = -m / 60 * 2 * PI; hh.rotation.z = -(d.getHours() % 12 + m / 60) / 12 * 2 * PI; });

  /* ---------- chest, drawer, record player ---------- */
  const chest = grp(wallB, 2.2, 0, .5); under(-R + .55, -2.2, 1.7, 2.6);
  put(chest, rbox(1.96, .1, .92, .03), M(OAK), 0, 1.16, 0); put(chest, box(1.86, .1, .82), M(WOOD), 0, .16, 0); for (const x of [-.93, .93]) put(chest, box(.05, 1, .82), M(WOOD), x, .64, 0); put(chest, box(1.86, 1, .04), M(WOOD), 0, .64, -.39); for (const x of [-.8, .8]) for (const z of [-.3, .3]) put(chest, cyl(.04, .03, .12, 12), M(BRASS), x, .06, z);
  const front = (g, w, h) => { put(g, rbox(w, h, .05, .02), M(CORAL, { roughness: .6 }), 0, 0, .41); put(g, sph(.035, 12), M(BRASS, { metalness: .8, roughness: .25 }), 0, 0, .46); };
  for (const [x, y] of [[-.46, .4], [.46, .4], [.46, .86]]) front(grp(chest, x, y, 0), .88, .42);
  const drawer = grp(chest, -.46, .86, 0); hot(drawer, { zone: "tool" }); front(drawer, .88, .42);
  put(drawer, box(.82, .03, .72), M(OAK), 0, -.17, .03); for (const x of [-.41, .41]) put(drawer, box(.025, .26, .72), M(OAK), x, -.05, .03); put(drawer, box(.82, .26, .025), M(OAK), 0, -.05, -.33);
  const tools = P.skills.slice(0, 4).map((it, i) => { const g = grp(drawer, i % 2 ? .2 : -.2, -.1, i < 2 ? -.14 : .2); hot(g, { zone: "tool", i, label: () => UI.t(it.title) }); proxy(g, .15, 0, .06, 0);
    if (i === 0) { put(g, rbox(.24, .05, .17, .015), M(INK), 0, 0, 0); for (let k = 0; k < 12; k++) put(g, box(.03, .02, .03), k % 5 ? M("#fff3df") : TERRA, -.085 + (k % 4) * .056, .033, -.05 + (k / 4 | 0) * .048); }
    if (i === 1) { const L = [[-.1, 3], [0, 4], [.1, 2]], q = L.map(([x, n]) => Array.from({ length: n }, (_, k) => [x, .04, (k - (n - 1) / 2) * .06])); q.flat().forEach((p, k) => put(g, sph(.021, 10), glow(k % 2 ? "#7fd6ff" : "#ff9a7a", .8), ...p)); for (let l = 0; l < 2; l++) for (const a of q[l]) for (const b of q[l + 1]) rod(g, a, b, .003, STEEL); }
    if (i === 2) { const m = put(g, G("ico", () => new T.IcosahedronGeometry(.1, 1)), M("#3f9f86", { flatShading: true, roughness: .35 }), 0, .07, 0); }
    if (i === 3) { put(g, rbox(.2, .03, .04, .012), STEEL, 0, 0, 0, { r: [0, .6, 0] }); for (const s of [-1, 1]) put(g, tor(.032, .013, 16), STEEL, s * .1, 0, -s * .068, { r: [PI / 2, 0, 0] }); put(g, rbox(.12, .02, .12, .008), M("#2e7d5b"), .03, -.02, .02); }
    return g; });
  const player = grp(chest, .4, 1.21, 0); hot(player, { act: "music", label: () => "Record player" }); put(player, rbox(.74, .14, .6, .03), M(TEAL), 0, .07, 0); const disc = grp(player, -.08, .155, 0); put(disc, cyl(.24, .24, .02, 40), M("#17132a", { roughness: .25 })); put(disc, cyl(.08, .08, .024, 24), M(CORAL)); put(disc, box(.05, .004, .012), M(CREAM), .05, .014, 0); for (const r of [.13, .17, .21]) put(disc, tor(r, .002, 40), M("#463d66"), 0, .011, 0, { r: [PI / 2, 0, 0], cast: false }); const arm = grp(player, .27, .17, -.2); put(arm, cyl(.03, .035, .06, 12), STEEL); put(arm, rbox(.02, .02, .36, .008), STEEL, 0, .03, .17); arm.rotation.y = .1;
  put(chest, cyl(.07, .1, .26), M("#e8b44f", { roughness: .4 }), -.62, 1.34, -.05); for (let i = 0; i < 6; i++) { const a = i * 1.05; rod(chest, [-.62, 1.44, -.05], [-.62 + Math.cos(a) * .14, 1.72 + (i % 3) * .07, -.05 + Math.sin(a) * .1], .008, M("#4f9a54")); put(chest, sph(.055, 10), M(i % 2 ? "#f08a7a" : "#fff0de"), -.62 + Math.cos(a) * .14, 1.74 + (i % 3) * .07, -.05 + Math.sin(a) * .1, { s: [1, .7, 1] }); }

  /* ---------- sofa, table, coffee ---------- */
  const sofa = grp(wallB, -3.2, 0, .74); under(-R + .8, 3.2, 2.2, 3.1); const SF = M(CORAL, { roughness: .95 });
  put(sofa, rbox(2.3, .42, 1.1, .12, 3), SF, 0, .36, 0); put(sofa, rbox(2.3, .82, .32, .14, 3), SF, 0, .82, -.42); for (const x of [-1.08, 1.08]) put(sofa, rbox(.28, .66, 1.1, .12, 3), SF, x, .52, 0); for (const x of [-.48, .48]) put(sofa, rbox(.93, .2, .84, .09, 3), M("#ee7a60", { roughness: .95 }), x, .62, .1); put(sofa, rbox(.46, .44, .16, .08, 3), M("#f2c066", { roughness: 1 }), -.68, .9, -.12, { r: [-.3, .25, .1] }); put(sofa, rbox(.42, .42, .15, .08, 3), M("#3b77b8", { roughness: 1 }), .68, .9, -.12, { r: [-.3, -.2, -.1] }); for (const x of [-1, 1]) for (const z of [-.42, .42]) put(sofa, cyl(.04, .03, .16, 10), M(WOOD), x, .08, z);
  const tab = grp(scene, -2.05, 0, 3.25); under(-2.05, 3.25, 1.6, 1.6); put(tab, cyl(.58, .56, .07, 48), M(OAK, { roughness: .45 }), 0, .56, 0); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .4; rod(tab, [Math.cos(a) * .22, .54, Math.sin(a) * .22], [Math.cos(a) * .42, 0, Math.sin(a) * .42], .03, M(WOOD)); }
  const paper = grp(tab, -.19, .612, .1, .1); hot(paper, { zone: "paper" });
  { const it = P.papers[0], c = cv(660, 860, (g, W, H2) => {
      g.fillStyle = "#fff6e6"; g.fillRect(0, 0, W, H2); g.fillStyle = "#2c6cb4"; g.fillRect(0, 0, W, 116); g.fillStyle = "#fff6e6"; g.textBaseline = "middle"; g.font = `50px ${DISP}`; g.fillText(it.cover, 44, 62);
      g.fillStyle = "#2a2140"; g.font = `700 39px ${BODY}`; let line = "", y = 172; for (const w of it.title.split(" ")) { if (g.measureText(line + w).width > W - 88) { g.fillText(line.trim(), 44, y); y += 47; line = ""; } line += w + " "; } g.fillText(line.trim(), 44, y);
      g.save(); g.beginPath(); g.rect(0, y + 44, W, H2); g.clip(); g.lineWidth = 17; for (let i = 0; i < 10; i++) { g.strokeStyle = i % 2 ? "#e2604a" : "#3b77b8"; g.globalAlpha = 1 - i * .08; g.beginPath(); g.arc(W / 2, H2 - 20, 34 + i * 38, 0, 7); g.stroke(); } g.restore(); });
    const page = M("#fff3df"); put(paper, box(.43, .034, .56), [page, page, texMat(c, { roughness: .7 }), page, page, page]); proxy(paper, .24, 0, 0, 0); }
  const cup = grp(tab, .2, .6, -.08); hot(cup, { act: "coffee", label: () => "A hot coffee" }); proxy(cup, .2, 0, .1, 0); put(cup, cyl(.15, .12, .02, 28), M(CREAM), 0, .01, 0); put(cup, cyl(.095, .07, .16, 28), M(TEAL, { roughness: .35 }), 0, .1, 0); put(cup, cyl(.083, .083, .01, 24), M("#4a2416", { roughness: .2 }), 0, .178, 0); put(cup, tor(.045, .014, 20), M(TEAL, { roughness: .35 }), .11, .1, 0);
  const steam = Array.from({ length: 9 }, (_, i) => { const s = flare(cup, "#ffe9d8", .2, 0, .2, 0, 0); s.userData.steam = i / 9; return s; }); let hotCup = 0; const puff = () => hotCup = 7;
  ticks.push((dt, t) => { hotCup = Math.max(0, hotCup - dt); const k = Math.min(1, hotCup); steam.forEach(s => { const u = (s.userData.steam + t * .22) % 1; s.position.set(Math.sin(u * 7 + s.userData.steam * 9) * .06 * u, .22 + u * .85, Math.cos(u * 5) * .04); s.scale.setScalar(.12 + u * .34); s.material.opacity = Math.sin(u * PI) * (.1 + .34 * k); }); });

  /* ---------- game posters above the sofa, controller on the seat ---------- */
  const POSTER = {
    endfield(g, W, H2) { g.fillStyle = "#e9e4d4"; g.fillRect(0, 0, W, H2); g.strokeStyle = "#b9b29c"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); for (let a = 0; a <= 64; a++) { const q = a / 64 * 2 * PI, r = 40 + i * 42 + Math.sin(q * 3 + i * .5) * 14 + Math.cos(q * 5) * 8; g.lineTo(W * .62 + Math.cos(q) * r, H2 * .36 + Math.sin(q) * r * .8); } g.stroke(); }
      g.fillStyle = "#f4d11f"; g.beginPath(); g.moveTo(0, H2 * .74); g.lineTo(W, H2 * .5); g.lineTo(W, H2 * .58); g.lineTo(0, H2 * .82); g.fill(); g.fillStyle = "#23252b"; for (let i = 0; i < 12; i++) { const x = i * 58, y = H2 * .775 - x / W * H2 * .24; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 24, y - 2); g.lineTo(x + 10, y + 34); g.lineTo(x - 14, y + 44); g.fill(); }
      g.fillStyle = "#2c2f37"; for (const [x, y, w, h] of [[60, 330, 90, 210], [170, 250, 70, 260], [260, 380, 120, 100], [410, 300, 60, 150]]) { g.fillRect(x, y, w, h); g.fillStyle = "#f4d11f"; g.fillRect(x + 12, y + 18, w - 24, 8); g.fillStyle = "#2c2f37"; } g.lineWidth = 12; g.strokeStyle = "#2c2f37"; g.beginPath(); g.moveTo(205, 250); g.lineTo(330, 130); g.lineTo(440, 170); g.lineTo(440, 240); g.stroke(); return ["#23252b", "#e9e4d4", "Arknights:", "Endfield"]; },
    zenless(g, W, H2) { g.fillStyle = "#15161a"; g.fillRect(0, 0, W, H2); g.fillStyle = "#d6f03c"; g.save(); g.translate(W / 2, H2 * .38); g.rotate(-.12); g.fillRect(-W, -150, W * 2, 300); g.restore(); g.fillStyle = "#15161a"; for (let y = 0; y < 14; y++) for (let x = 0; x < 20; x++) { g.beginPath(); g.arc(x * 30 + (y % 2) * 15, 70 + y * 30, Math.max(0, 7 - y * .5), 0, 7); g.fill(); }
      g.save(); g.translate(W / 2, H2 * .38); g.rotate(.05); g.fillStyle = "#f05a28"; g.beginPath(); g.roundRect(-170, -130, 340, 260, 34); g.fill(); g.fillStyle = "#15161a"; g.beginPath(); g.roundRect(-140, -102, 230, 204, 26); g.fill(); ["#fff6e6", "#f7d23e", "#4fd0d8", "#5fd36a", "#e85fb0", "#f05a28", "#4b6bff"].forEach((c, i) => { g.fillStyle = c; g.fillRect(-124 + i * 28.4, -86, 29, 172); }); g.fillStyle = "#fff6e6"; for (const y of [-70, -10]) { g.beginPath(); g.arc(130, y, 18, 0, 7); g.fill(); } g.fillRect(112, 40, 36, 8); g.fillRect(112, 58, 36, 8); g.lineWidth = 12; g.strokeStyle = "#f05a28"; g.beginPath(); g.moveTo(-70, -210); g.lineTo(0, -130); g.lineTo(90, -220); g.stroke(); g.restore(); return ["#d6f03c", "#15161a", "Zenless", "Zone Zero"]; },
    rail(g, W, H2) { const b = g.createLinearGradient(0, 0, 0, H2); b.addColorStop(0, "#0e1238"); b.addColorStop(.6, "#3a2f86"); b.addColorStop(1, "#0e1238"); g.fillStyle = b; g.fillRect(0, 0, W, H2); for (let i = 0; i < 120; i++) { g.fillStyle = i % 5 ? "#ffffffaa" : "#ffd98a"; g.beginPath(); g.arc(rnd() * W, rnd() * H2, rnd() * 3.200 + .5, 0, 7); g.fill(); }
      const p = g.createRadialGradient(W * .62, 210, 10, W * .7, 240, 170); p.addColorStop(0, "#ffe3b0"); p.addColorStop(.6, "#e08a78"); p.addColorStop(1, "#6a3f92"); g.fillStyle = p; g.beginPath(); g.arc(W * .68, 230, 130, 0, 7); g.fill(); g.strokeStyle = "#ffe3b0"; g.lineWidth = 7; g.beginPath(); g.ellipse(W * .68, 230, 220, 46, -.3, 0, 7); g.stroke();
      const at2 = u => [W * (.05 + .9 * u), H2 * (.72 - .36 * Math.sin(u * 2.300)) + 40]; g.strokeStyle = "#cfd6ff"; for (const o of [0, 26]) { g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at2(i / 40); g.lineTo(x, y + o); } g.stroke(); } g.lineWidth = 5; for (let i = 0; i <= 26; i++) { const [x, y] = at2(i / 26); g.beginPath(); g.moveTo(x - 5, y - 6); g.lineTo(x + 5, y + 34); g.stroke(); }
      for (let i = 0; i < 4; i++) { const u = .22 + i * .15, [x, y] = at2(u), [x2, y2] = at2(u + .02); g.save(); g.translate(x, y - 30); g.rotate(Math.atan2(y2 - y, x2 - x)); g.fillStyle = i === 3 ? "#e8b44f" : "#1c2050"; g.beginPath(); g.roundRect(-36, -30, 74, 54, i === 3 ? [8, 28, 10, 8] : 8); g.fill(); g.fillStyle = "#ffe9b8"; for (const k of [-24, -2, 20]) g.fillRect(k, -18, 14, 16); g.restore(); } return ["#ffe3b0", "#0e1238", "Honkai:", "Star Rail"]; }
  };
  const posters = (P.games || []).slice(0, 3).map((it, i) => { const g = grp(wallB, -3.200 + (i - 1) * .86, 2.34, .03); hot(g, { zone: "play", i, label: () => UI.t(it.title) }); put(g, rbox(.76, 1.06, .04, .012), M(i % 2 ? CREAM : OAK), 0, 0, 0); const c = cv(560, 800, (x, W, H2) => { const say = it.line ? UI.t(it.line).split(" / ") : [], up = say.length ? 34 + say.length * 46 : 0; x.save(); x.translate(0, -up * .55); const [ink, bg, a, b] = POSTER[it.poster](x, W, H2); x.restore(); x.fillStyle = bg; x.fillRect(0, H2 - 214 - up, W, 214 + up); x.fillStyle = ink; x.textBaseline = "alphabetic"; let z = 104; do x.font = `${z -= 2}px ${DISP}`; while (x.measureText(b).width > W - 80); x.fillText(b, 40, H2 - 46 - up); x.font = `46px ${DISP}`; x.fillText(a, 42, H2 - 56 - z - up); if (up) { x.fillRect(42, H2 - up - 12, W - 84, 3); x.font = `42px ${DISP}`; say.forEach((l, k) => x.fillText(l, 42, H2 - up + 38 + k * 46)); } }); put(g, new T.PlaneGeometry(.68, .97), texMat(c, { roughness: .55 }), 0, 0, .023, { cast: false }); return g; });
  { const p = grp(sofa, .02, .755, .2, .35); hot(p, { zone: "play" }); proxy(p, .2, 0, 0, 0); const B = M("#f4eef6", { roughness: .4 }), K = M(INK, { roughness: .4 }); put(p, rbox(.26, .055, .13, .025), B, 0, 0, 0); for (const s of [-1, 1]) { put(p, rbox(.075, .055, .16, .025), B, s * .115, -.004, .05, { r: [0, s * .3, 0] }); put(p, cyl(.021, .024, .03, 16), K, s * .055, .036, .035); } put(p, box(.05, .012, .016), K, -.09, .03, -.02); put(p, box(.016, .012, .05), K, -.09, .03, -.02); [["#e2604a", .115, -.02], ["#2f9c93", .07, -.02], ["#e8b44f", .0925, -.043], ["#4b6bff", .0925, .003]].forEach(([c, x, z]) => put(p, cyl(.0105, .0105, .014, 12), M(c), x, .03, z)); }

  /* ---------- robot arm that picks its own viewpoint ---------- */
  const eyeArm = grp(scene, -.35, 0, 3.15); under(-.35, 3.15, 1.500, 1.500); hot(eyeArm, { zone: "next" }); proxy(eyeArm, .46, 0, .86, 0); put(eyeArm, cyl(.46, .46, .05, 48), M(OAK, { roughness: .45 }), 0, .5, 0); put(eyeArm, cyl(.07, .09, .48, 20), M(WOOD), 0, .25, 0); put(eyeArm, cyl(.27, .3, .04, 36), M(WOOD), 0, .02, 0);
  { const tx = .16, ty = .6, tz = .08, WH = solid("#fff1de"), CO = solid(CORAL), IK = solid(INK, { roughness: .3 }), LENS = solid("#8ff3ff", { emissive: "#5fe4ff", emissiveIntensity: 2 }), own = m => { m.userData.nocloud = true; return m; };
    put(eyeArm, rbox(.17, .15, .17, .015), M(TEAL), tx, ty, tz); for (const s of [-1, 1]) put(eyeArm, box(.018, .004, .05), M(INK), tx + s * .025, ty + .077, tz); own(put(eyeArm, cyl(.1, .12, .07, 28), IK, -.2, .56, -.12)); const base = v3(-.2, .6, -.12), el = v3(), hd = v3(), tg = v3(tx, ty + .06, tz), UP = v3(0, 1, 0), d = v3();
    const bar = (r, m) => own(put(eyeArm, cyl(r, r, 1, 16), m)), l1 = bar(.038, WH), l2 = bar(.03, CO), j0 = own(put(eyeArm, sph(.055, 18), CO)), j1 = own(put(eyeArm, sph(.048, 18), IK)), cam = own(grp(eyeArm)); own(put(cam, rbox(.1, .08, .13, .015), WH, 0, 0, .02)); own(put(cam, cyl(.032, .036, .05, 20), IK, 0, 0, .1, { r: [PI / 2, 0, 0] })); own(put(cam, cyl(.024, .024, .006, 20), LENS, 0, 0, .127, { r: [PI / 2, 0, 0], cast: false })); j0.position.copy(base);
    const cone = own(put(eyeArm, new T.ConeGeometry(.15, 1, 28, 1, true), new T.MeshBasicMaterial({ color: "#7feaff", transparent: true, opacity: .17, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, { cast: false })); cone.raycast = () => {};
    const span = (m, a, b) => { d.subVectors(b, a); m.position.copy(a).addScaledVector(d, .5); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
    const SPOT = [[2.500, .36], [3.700, .5], [5.100, .3], [4.300, .62]]; let a = SPOT[0][0], h = SPOT[0][1];
    ticks.push((dt, t) => { const [ga, gh] = SPOT[(t / 2.600 | 0) % SPOT.length], k = Math.min(1, dt * 2.400); a += (ga - a) * k; h += (gh - h) * k; hd.set(tx + Math.cos(a) * .34, ty + h, tz + Math.sin(a) * .34); el.addVectors(base, hd).multiplyScalar(.5); el.y += .2; el.x -= .1; span(l1, base, el); span(l2, el, hd); j1.position.copy(el); cam.position.copy(hd); cam.lookAt(eyeArm.localToWorld(d.copy(tg))); span(cone, tg, hd); }); }

  /* Plant and floor lamp */
  { const p = grp(scene, -R + .62, 0, -R + .62); under(-R + .62, -R + .62, 1.4, 1.4); put(p, cyl(.3, .22, .5, 28), M(CREAM), 0, .25, 0); put(p, cyl(.27, .27, .02, 24), M(DARK), 0, .5, 0); const leaf = G("leaf", () => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.26, .12, .24, .5, 0, .72); s.bezierCurveTo(-.24, .5, -.26, .12, 0, 0); const g = new T.ShapeGeometry(s, 10), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, -a.getY(i) * a.getY(i) * .5 + Math.abs(a.getX(i)) * .35); g.computeVertexNormals(); return g; }); for (let i = 0; i < 13; i++) { const a = i * 2.4, h = .85 + (i % 5) * .27, r = .16 + (i % 3) * .1, x = Math.cos(a) * r, z = Math.sin(a) * r; rod(p, [0, .5, 0], [x, h, z], .014, M("#3b7f4c")); const l = put(p, leaf, M(i % 2 ? "#4f9a54" : "#37784a", { side: T.DoubleSide, roughness: .6 }), x, h, z); l.rotation.set(.55, PI / 2 - a, 0, "YXZ"); l.scale.setScalar(.72); } }
  { const l = grp(scene, 1.95, 0, -R + .6); under(1.95, -R + .6, 1, 1); put(l, cyl(.24, .26, .05, 28), M(INK), 0, .03, 0); put(l, cyl(.022, .022, 2.2, 12), M(BRASS, { metalness: .8, roughness: .3 }), 0, 1.12, 0); put(l, G("shade", () => new T.CylinderGeometry(.22, .38, .46, 36, 1, true)), M("#ffd9a6", { emissive: "#ffb265", emissiveIntensity: .9, side: T.DoubleSide }), 0, 2.34, 0, { cast: false }); flare(l, "#ffb265", 2.6, 0, 2.3, .1, .42); }

  /* ---------- whiteboard: dynamic programming ---------- */
  const board = cv(1024, 640, (g, w, h) => {
    g.fillStyle = "#fbf6ec"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a2140"; g.font = `62px ${DISP}`; g.fillText("CS 374", 46, 84); g.font = `34px ${DISP}`; g.fillStyle = "#c23a4b"; g.fillText("LCS(i, j)", 300, 80);
    const A = " GRAPH", B = " MAPS", c = 62, X = 60, Y = 130; g.lineWidth = 3; g.textAlign = "center"; g.textBaseline = "middle"; const D = [];
    for (let i = 0; i < B.length; i++) { D[i] = []; for (let j = 0; j < A.length; j++) { D[i][j] = !i || !j ? 0 : A[j] === B[i] ? D[i - 1][j - 1] + 1 : Math.max(D[i - 1][j], D[i][j - 1]); const x = X + (j + 1) * c, y = Y + (i + 1) * c; if (i && j && A[j] === B[i]) { g.fillStyle = "#ffd7a8"; g.fillRect(x, y, c, c); } g.strokeStyle = "#2f6fb0"; g.strokeRect(x, y, c, c); g.fillStyle = "#2a2140"; g.font = `32px ${DISP}`; g.fillText(D[i][j], x + c / 2, y + c / 2); } }
    g.fillStyle = "#2f6fb0"; for (let j = 1; j < A.length; j++) g.fillText(A[j], X + (j + 1.5) * c, Y + c * .5); for (let i = 1; i < B.length; i++) g.fillText(B[i], X + c * .5, Y + (i + 1.5) * c);
    const V = [[680, 190], [820, 130], [830, 290], [960, 210], [700, 350], [930, 380]]; g.strokeStyle = "#3f9f86"; g.lineWidth = 5; for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3], [0, 4], [4, 2], [4, 5], [3, 5]]) { g.beginPath(); g.moveTo(...V[a]); g.lineTo(...V[b]); g.stroke(); } V.forEach((p, i) => { g.fillStyle = i === 0 || i === 5 ? "#e2604a" : "#fbf6ec"; g.beginPath(); g.arc(...p, 25, 0, 7); g.fill(); g.strokeStyle = "#2a2140"; g.lineWidth = 4; g.stroke(); g.fillStyle = "#2a2140"; g.font = `28px ${DISP}`; g.fillText("sabcdt"[i], p[0], p[1] + 1); });
    g.textAlign = "left"; g.fillStyle = "#2a2140"; g.font = `30px ${DISP}`; g.fillText("match: LCS(i-1, j-1) + 1", 60, 540); g.fillText("else: max( LCS(i-1, j), LCS(i, j-1) )", 60, 586); g.fillStyle = "#2a2140"; g.font = `44px ${DISP}`; g.fillText("ECE 220", 668, 500); g.lineWidth = 4; g.font = `30px ${DISP}`; ["7", "2", "0"].forEach((n, k) => { const x = 668 + k * 112; g.strokeStyle = "#2f6fb0"; g.strokeRect(x, 532, 76, 46); g.beginPath(); g.moveTo(x + 46, 532); g.lineTo(x + 46, 578); g.stroke(); g.fillText(n, x + 15, 556); g.strokeStyle = "#c23a4b"; g.beginPath(); if (k < 2) { g.moveTo(x + 61, 555); g.lineTo(x + 108, 555); g.moveTo(x + 98, 547); g.lineTo(x + 108, 555); g.lineTo(x + 98, 563); } else { g.moveTo(x + 50, 574); g.lineTo(x + 72, 536); } g.stroke(); });
  });
  const wb = grp(scene, 3.52, 0, 1.28, .75); under(3.52, 1.28, 2.6, 1.4, .75); hot(wb, { zone: "teach" });
  put(wb, rbox(2, 1.28, .07, .03), M("#c9cfdd", { metalness: .5, roughness: .4 }), 0, 1.6, 0); put(wb, new T.PlaneGeometry(1.88, 1.16), texMat(board, { roughness: .35, emissive: 0xffffff, emissiveMap: board, emissiveIntensity: .22 }), 0, 1.6, .042, { cast: false }); put(wb, rbox(1.3, .04, .13, .015), STEEL, 0, .95, .08); for (const [x, c] of [[-.3, "#c23a4b"], [-.1, "#2f6fb0"], [.1, "#3f9f86"]]) put(wb, cyl(.017, .017, .15, 10), M(c), x, .985, .09, { r: [0, 0, PI / 2] });
  for (const x of [-.86, .86]) { rod(wb, [x, .1, 0], [x, 1.1, 0], .03, STEEL); rod(wb, [x, .1, -.34], [x, .1, .34], .028, STEEL); for (const z of [-.34, .34]) put(wb, sph(.06, 12), M(INK), x, .06, z); }

  /* ---------- FPGA bench: board, monitor, keyboard and mouse. lab/bench.js runs what is on the screen ---------- */
  const fpga = grp(scene, 1.75, 0, 3.66, .6); under(1.75, 3.66, 2.5, 1.7, .6); hot(fpga, { zone: "fpga" });
  put(fpga, rbox(1.62, .07, .78, .025), M("#e3cfb4", { roughness: .6 }), 0, .9, 0); put(fpga, rbox(1.46, .04, .6, .015), M("#e3cfb4", { roughness: .6 }), 0, .3, 0); for (const x of [-.74, .74]) for (const z of [-.33, .33]) rod(fpga, [x, 0, z], [x, .88, z], .024, STEEL);
  put(fpga, rbox(.5, .26, .36, .03), M(TEAL, { roughness: .7 }), -.4, .45, 0); put(fpga, rbox(.16, .05, .02, .008), M(CREAM), -.4, .48, .185); put(fpga, tor(.11, .022, 32), M(INK), .3, .345, .02, { r: [PI / 2, 0, 0] }); put(fpga, tor(.1, .02, 32), M("#3b77b8"), .32, .385, .01, { r: [PI / 2, 0, 0] });
  const gameTex = cv(640, 480, (g, w, h) => { g.fillStyle = "#0b0a24"; g.fillRect(0, 0, w, h); }), textTex = cv(1280, 960, () => {}), ioTex = cv(512, 128, () => {});
  const mon = grp(fpga, -.22, .935, -.14); put(mon, rbox(1.06, .82, .07, .03), M(INK, { roughness: .35 }), 0, .56, 0); put(mon, rbox(.7, .5, .06, .04), M(INK, { roughness: .5 }), 0, .56, -.05); put(mon, rbox(.12, .2, .06, .015), M(INK), 0, .1, -.05); put(mon, rbox(.42, .025, .26, .012), M(INK), 0, .012, -.02); put(mon, box(.03, .006, .006), glow("#7dffb0", 2), .46, .172, .036, { cast: false, nc: true });
  const tube = put(mon, new T.PlaneGeometry(.96, .72), cuttable(new T.MeshBasicMaterial({ map: gameTex, toneMapped: false })), 0, .565, .037, { cast: false, recv: false }); hot(tube, { act: "screen", label: () => "Play on the FPGA bench" });
  const pcb = grp(fpga, .46, .95, .13, -.1); pcb.rotation.x = .16; for (const x of [-.2, .2]) for (const z of [-.13, .13]) put(pcb, cyl(.009, .009, z < 0 ? .09 : .04, 8), STEEL, x, z < 0 ? 0 : .02, z);
  { const art = cv(960, 680, (g, w, h) => { g.fillStyle = "#1f5a49"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2f7d65"; g.lineWidth = 5; for (let i = 0; i < 15; i++) { const y = 235 + i * 15; g.beginPath(); g.moveTo(60 + i * 9, y); g.lineTo(300, y); g.lineTo(360, 300 + i * 6); g.stroke(); g.beginPath(); g.moveTo(600, 300 + i * 6); g.lineTo(680, y); g.lineTo(900 - i * 9, y); g.stroke(); } g.fillStyle = "#d9a24c"; for (let i = 0; i < 22; i++) { g.fillRect(40, 210 + i * 14, 16, 8); g.fillRect(w - 56, 210 + i * 14, 16, 8); } g.fillStyle = "#eaf5e6"; g.font = `44px ${DISP}`; g.textAlign = "center"; g.fillText("ECE 385", 480, 500); g.font = `26px ${BODY}`; for (let i = 0; i < 16; i++) g.fillText(15 - i, 62 + i * 55.6, 655); for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); } });
    const P2 = M("#1f5a49"); put(pcb, box(.48, .012, .34), [P2, P2, texMat(art, { roughness: .45 }), P2, P2, P2], 0, .045, 0); put(pcb, rbox(.1, .014, .1, .004), M("#15131f", { roughness: .3 }), 0, .057, -.005); put(pcb, box(.06, .002, .06), STEEL, 0, .065, -.005, { cast: false }); for (const [x, z, w, d] of [[-.15, -.01, .05, .036], [.15, -.02, .045, .045], [.155, .045, .035, .02]]) put(pcb, box(w, .01, d), M("#15131f"), x, .056, z);
    put(pcb, new T.PlaneGeometry(.4, .1), cuttable(new T.MeshBasicMaterial({ map: ioTex, toneMapped: false })), 0, .0535, -.107, { r: [-PI / 2, 0, 0], cast: false, recv: false }); put(pcb, rbox(.075, .03, .05, .004), STEEL, -.15, .066, -.165); put(pcb, rbox(.06, .03, .05, .004), STEEL, .13, .066, -.165); for (let i = 0; i < 4; i++) { put(pcb, box(.026, .012, .026), M("#c9c6d6"), -.075 + i * .05, .057, .087); put(pcb, cyl(.008, .008, .012, 12), M(i ? "#262038" : CORAL), -.075 + i * .05, .067, .087); } }
  const switches = Array.from({ length: 16 }, (_, i) => { const x = -.209 + i * .0278, s = put(pcb, box(.011, .014, .012), M(CREAM), x, .061, .136); put(pcb, box(.016, .01, .032), M("#15131f"), x, .055, .13); hot(proxy(pcb, .014, x, .06, .13), { act: "switch", i: 15 - i, label: () => `Switch ${15 - i}` }); return s; });
  const kb = grp(fpga, -.36, .935, .24, .03); put(kb, rbox(.6, .024, .2, .01), M("#3a3357"), 0, .012, 0); const caps = new T.InstancedMesh(rbox(.035, .018, .038, .006, 1), M("#ffffff", { roughness: .55 }), 70), capM = new T.Matrix4(), capAt = (i, d) => { caps.setMatrixAt(i, capM.makeTranslation(-.272 + (i % 14) * .0418, .032 - d, -.075 + (i / 14 | 0) * .0385)); caps.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < 70; i++) { capAt(i, 0); caps.setColorAt(i, new T.Color(i === 40 ? CORAL : i % 14 === 0 || i % 14 === 13 || i > 55 ? "#b9adcf" : "#f6ecdf")); } caps.castShadow = caps.receiveShadow = true; caps.frustumCulled = false; kb.add(caps);
  const mice = grp(fpga, .06, .935, .24); put(mice, sph(.05, 18), M("#f6ecdf", { roughness: .4 }), 0, .012, 0, { s: [.68, .5, 1.05] }); put(mice, box(.006, .012, .02), M(CORAL), 0, .034, -.022);
  const wire = (pts, c, r = .008) => put(fpga, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => v3(...p))), 30, r, 8), M(c, { roughness: .6 })); wire([[.33, 1.035, -.04], [.35, 1.06, -.2], [.33, .96, -.33], [.1, .95, -.36], [-.1, 1.05, -.3], [-.18, 1.3, -.2]], INK, .011); wire([[.6, 1.035, -.03], [.63, 1.03, -.2], [.48, .945, -.3], [.2, .945, -.14], [.1, .945, .08], [-.08, .95, .13]], "#3b77b8"); wire([[.06, .95, .2], [.08, .945, .1], [.15, .945, -.02], [.22, .945, -.1]], INK, .006);

  /* ---------- battlebot arena: a taped-off square, clear walls, two robots made of the team's CAD parts. lab/arena.js moves them ---------- */
  const pit = grp(scene, 3.3, 0, -2.05); under(3.3, -2.05, 3.1, 3.1); hot(pit, { zone: "bots" });
  const mat = cv(1024, 1024, (g, w) => {
    g.fillStyle = "#f2b632"; g.fillRect(0, 0, w, w); g.fillStyle = "#221b38"; for (let i = -w; i < w * 2; i += 76) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 38, 0); g.lineTo(i + 38 - w, w); g.lineTo(i - w, w); g.fill(); } g.fillStyle = "#4a4468"; g.fillRect(42, 42, w - 84, w - 84);
    g.strokeStyle = "#5a547b"; g.lineWidth = 3; for (let i = 1; i < 6; i++) { const p = 42 + i * (w - 84) / 6; g.beginPath(); g.moveTo(p, 42); g.lineTo(p, w - 42); g.moveTo(42, p); g.lineTo(w - 42, p); g.stroke(); }
    g.strokeStyle = "#e9e0f5"; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, w / 2, 128, 0, 7); g.stroke(); for (const [x, c] of [[-1, "#ff8f45"], [1, "#38c4b6"]]) { g.strokeStyle = c; g.lineWidth = 12; g.strokeRect(w / 2 + x * 292 - 118, w / 2 - 118, 236, 236); }
  });
  { const E2 = M("#2c2446", { roughness: .8 }); put(pit, box(2.12, .03, 2.12), [E2, E2, texMat(mat, { roughness: .85 }), E2, E2, E2], 0, .015, 0, { cast: false }); }
  { const GL = M("#bfe4ff", { transparent: true, opacity: .13, roughness: .1, depthWrite: false }), RL = M("#ffd9a0", { roughness: .5 }); for (const [x, z, r] of [[0, 1.05, 0], [0, -1.05, 0], [1.05, 0, PI / 2], [-1.05, 0, PI / 2]]) { const s = grp(pit, x, .03, z, r); put(s, box(2.08, .23, .012), GL, 0, .115, 0, { cast: false, recv: false, nc: true }); put(s, rbox(2.1, .022, .03, .008), RL, 0, .235, 0); } for (const x of [-1.05, 1.05]) for (const z of [-1.05, 1.05]) put(pit, rbox(.06, .28, .06, .012), E3(), x, .14, z); function E3() { return M(CORAL); } }
  const tally = cv(960, 240, () => {});
  { const s = grp(pit, -.1, 0, -1.3, .12); for (const x of [-.42, .42]) rod(s, [x, 0, 0], [x, .5, 0], .016, STEEL); for (const x of [-.42, .42]) rod(s, [x, .015, -.13], [x, .015, .13], .016, STEEL); put(s, rbox(1.12, .33, .06, .025), M(INK), 0, .58, 0); put(s, new T.PlaneGeometry(1.06, .265), cuttable(new T.MeshBasicMaterial({ map: tally, toneMapped: false })), 0, .58, .032, { cast: false, recv: false }); }
  const cage = grp(pit, 0, .031, 0); cage.userData.nocloud = true;
  const cad = k => G("cad" + k, () => { const [p, t] = window.BOTCAD[k].map(s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), a = Float32Array.from(new Int16Array(p), v => v * .02 * Duel.K), g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(t), 1)); const n = g.toNonIndexed(); n.computeVertexNormals(); return n; });
  const battlers = ["#e2620f", "#0a8a94"].map(c => {
    const K = Duel.K, g = grp(cage), h = grp(g, -Duel.COM[0] * K, -Duel.COM[1] * K, 0), BL = solid("#2a2736", { roughness: .6 }), TP = solid(c, { roughness: .62, envMapIntensity: .3 }), BU = solid("#2f63dd", { roughness: .4 }), TY = solid("#15131c", { roughness: .85 }), seen = m => { m.raycast = () => {}; return m; };
    seen(put(h, cad("base"), BL)); seen(put(h, cad("top"), TP)); const lift = grp(g, ...Duel.HINGE); seen(put(lift, cad("lift"), BU));
    const wheels = Duel.AXLE.map((a, i) => { const w = grp(g, ...a); const hub = seen(put(w, cad("wheel"), BU)); if (!i) hub.rotation.x = PI; seen(put(w, G("tape", () => new T.CylinderGeometry(27.6 * K, 27.6 * K, 25 * K, 40, 1, true)), TY, 0, 0, 0, { r: [PI / 2, 0, 0] })); for (const s of [-1, 1]) seen(put(w, G("lip", () => new T.RingGeometry(23.4 * K, 27.6 * K, 40)), TY, 0, 0, s * 13.6 * K, { r: [0, s < 0 ? PI : 0, 0], cast: false })); return w; });
    return { g, lift, wheels };
  });

  /* ---------- LiDAR ---------- */
  const rig = grp(scene, lidarAt.x, 0, lidarAt.z); under(lidarAt.x, lidarAt.z, 1.6, 1.6); hot(rig, { zone: "scan" }); proxy(rig, .42, 0, 1.55, 0); proxy(rig, .4, 0, .8, 0);
  const DK = solid(INK, { roughness: .35 }), SL = solid("#d5dae6", { metalness: .7, roughness: .25 }), OR = solid(CORAL);
  { const leg = (a, b, r, m) => { const o = rod(rig, a, b, r, m); o.userData.nocloud = true; }; for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .5; leg([Math.cos(a) * .05, 1.24, Math.sin(a) * .05], [Math.cos(a) * .5, .02, Math.sin(a) * .5], .022, SL); leg([Math.cos(a) * .3, .55, Math.sin(a) * .3], [Math.cos(a) * .5, .02, Math.sin(a) * .5], .028, DK); } }
  const N = { nc: true }; put(rig, cyl(.07, .09, .12), DK, 0, 1.27, 0, N); put(rig, rbox(.5, .15, .34, .035), DK, 0, 1.4, 0, N); put(rig, rbox(.5, .03, .35, .01), OR, 0, 1.4, 0, N); const puck = grp(rig, -.08, 1.48, 0); put(puck, cyl(.15, .16, .1, 36), SL, 0, .05, 0, N); put(puck, sph(.148, 28), solid("#141c3c", { metalness: .5, roughness: .08 }), 0, .11, 0, { s: [1, .82, 1], nc: true }); const eye = put(puck, box(.03, .05, .02), solid("#ff8a5c", { emissive: "#ff6a3c", emissiveIntensity: 2.4 }), 0, .05, .155, N);
  put(rig, rbox(.14, .15, .2, .02), DK, .16, 1.55, .02, N); put(rig, cyl(.05, .05, .1, 24), SL, .16, 1.55, .15, { r: [PI / 2, 0, 0], nc: true }); put(rig, cyl(.038, .038, .012, 24), solid("#24407e", { roughness: .05 }), .16, 1.55, .205, { r: [PI / 2, 0, 0], nc: true });
  const ring = new T.Mesh(new T.RingGeometry(.96, 1, 72), new T.MeshBasicMaterial({ color: "#7fe6ff", transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); ring.rotation.x = -PI / 2; ring.position.set(lidarAt.x, .06, lidarAt.z); ring.raycast = () => {}; ring.userData.nocloud = true; scene.add(ring);
  ticks.push((dt, t) => { puck.rotation.y += dt * (cut.value > 0 ? 9 : 1.6); const u = (t * .35) % 1; ring.scale.setScalar(.3 + u * 1.5); ring.material.opacity = (1 - u) * (cut.value > 0 ? 0 : .5); });

  /* ---------- guide robot ---------- */
  const bot = grp(scene, .75, 0, .95, PI / 4), W = solid("#fff1de"), BK = solid("#1b1734", { roughness: .15 }), EY = solid("#8ff3ff", { emissive: "#5fe4ff", emissiveIntensity: 2.2 }); hot(bot, { act: "bot", label: () => "Ask me for a tour" }); bot.userData.nocloud = true;
  const bob = grp(bot); put(bot, cyl(.23, .23, .16, 32), BK, 0, .23, 0, { r: [0, 0, PI / 2] }); put(bot, cyl(.1, .1, .175, 24), OR, 0, .23, 0, { r: [0, 0, PI / 2] });
  put(bob, rbox(.56, .52, .46, .17, 4), W, 0, .68, 0); put(bob, rbox(.26, .16, .03, .012), OR, 0, .7, .225); const head = grp(bob, 0, 1.2, 0); put(head, rbox(.72, .5, .5, .19, 4), W); put(head, rbox(.58, .34, .1, .05, 3), BK, 0, -.01, .22); const eyes = [-.13, .13].map(x => put(head, rbox(.085, .13, .03, .014, 3), EY, x, 0, .272, { cast: false })); for (const x of [-.38, .38]) put(head, cyl(.1, .1, .07, 24), OR, x, 0, 0, { r: [0, 0, PI / 2] }); put(head, cyl(.012, .012, .2, 8), SL, 0, .34, 0); put(head, sph(.045, 14), solid("#ffb265", { emissive: "#ff8a4a", emissiveIntensity: 1.8 }), 0, .46, 0);
  const arms = [-1, 1].map(s => { const a = grp(bob, s * .32, .8, 0); put(a, G("cap", () => new T.CapsuleGeometry(.05, .2, 6, 12)), W, 0, -.13, 0); put(a, sph(.066, 14), OR, 0, -.28, 0); return a; });

  /* ---------- lights ---------- */
  const env = new T.Scene(); env.background = new T.Color("#5a4a86"); for (const [c, x, y, z, s] of [["#ffd2a0", 4, 5, 3, 3], ["#8fb0ff", -5, 3, -2, 3], ["#ffffff", 0, 7, 0, 3]]) { const m = new T.Mesh(new T.BoxGeometry(s, s, s), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); env.add(m); }
  { const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(env, .035).texture; p.dispose(); }
  const hemi = new T.HemisphereLight("#c4b8ff", "#7a4632", 1), sun = new T.DirectionalLight("#ffe0bf", 1), lamp = (c, x, y, z, d) => { const l = new T.PointLight(c, 1, d, 1.8); l.position.set(x, y, z); scene.add(l); return l; };
  sun.position.set(6.5, 10.5, 7.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(matchMedia("(pointer:coarse)").matches ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 30 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; scene.add(hemi, sun, sun.target);
  const lamps = [[lamp("#ffac5e", 1.95, 2.2, -3.6, 9), 22], [lamp("#ffc27a", -1.35, 2, -3.7, 5), 6], [lamp("#ffbf78", -3.5, 2.3, .55, 5), 9], [lamp("#9db4ff", -3.6, 2.7, -2.2, 6), 6], [lamp("#ff7a62", 3.1, 3.4, -3.8, 5), 6], [lamp("#ffb87a", -1.6, 2.6, 3, 7), 9]];
  function setNight(n) {
    const was = night > .5; night = n; hemi.intensity = 1.9 - 1.05 * n; hemi.color.set("#fff3e0").lerp(new T.Color("#cdb4ee"), n); sun.intensity = 3 - 1.9 * n; sun.color.set("#fff0d8").lerp(new T.Color("#d9c2ff"), n);
    for (const [l, k] of lamps) l.intensity = k * (.15 + .85 * n); halos.forEach(h => { if (h.userData.steam == null) h.material.opacity = h.userData.k * (.15 + .85 * n); });
    if (was !== n > .5) cityTex.redraw();
  }

  /* Stars */
  const starG = new T.BufferGeometry(); { const a = []; for (let i = 0; i < 420; i++) { const u = rnd() * 2 * PI, y = (rnd() - .35) * 34, r = 26 + rnd() * 22; a.push(Math.cos(u) * r, y, Math.sin(u) * r); } starG.setAttribute("position", new T.Float32BufferAttribute(a, 3)); }
  const stars = new T.Points(starG, new T.PointsMaterial({ color: "#ffe9d6", size: 2.2, sizeAttenuation: false, transparent: true, map: halo, depthWrite: false })); stars.raycast = () => {}; stars.userData.nocloud = true; scene.add(stars);

  /* ---------- point cloud: sample every visible surface by area ---------- */
  let cloud = null;
  const px = new Map();
  function pixels(tex) { if (!px.has(tex)) { let d = null; try { const c = document.createElement("canvas"); c.width = c.height = 160; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(tex.image, 0, 0, 160, 160); d = g.getImageData(0, 0, 160, 160).data; } catch { } px.set(tex, d); } return px.get(tex); }
  function buildCloud(count) {
    scene.updateMatrixWorld(true); const jobs = []; let total = 0;
    const A = v3(), B = v3(), C = v3(), e = v3(), f = v3(), mm = new T.Matrix4();
    const skip = o => { for (; o; o = o.parent) if (o.userData.nocloud) return true; return false; };
    scene.traverse(o => { if (!o.isMesh || skip(o)) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; if (!ms[0].userData.cut) return; const g = o.geometry, p = g.attributes.position, ix = g.index, n = (ix ? ix.count : p.count) / 3;
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { mm.copy(o.matrixWorld); if (o.isInstancedMesh) { const im = new T.Matrix4(); o.getMatrixAt(k, im); mm.multiply(im); } const V = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).applyMatrix4(mm).toArray(V, i * 3); } const ar = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { const a = ix ? ix.getX(i * 3) : i * 3, b = ix ? ix.getX(i * 3 + 1) : i * 3 + 1, c = ix ? ix.getX(i * 3 + 2) : i * 3 + 2; A.fromArray(V, a * 3); e.fromArray(V, b * 3).sub(A); f.fromArray(V, c * 3).sub(A); s += ar[i] = e.cross(f).length() / 2; } const w = s > 6 ? 1.15 : s > .6 ? 2 : 4; total += s * w; jobs.push({ o, g, ix, V, ar, w, ms, k }); } });
    const pos = [], col = [], c0 = new T.Color(), c1 = new T.Color(), nn = v3(), sunDir = v3(.5, .75, .45).normalize(); let acc = 0;
    for (const j of jobs) { const uv = j.g.attributes.uv, inst = j.o.instanceColor; for (let i = 0; i < j.ar.length; i++) { acc += j.ar[i] * j.w / total * count; if (acc < 1) continue; const id = [0, 1, 2].map(q => j.ix ? j.ix.getX(i * 3 + q) : i * 3 + q); A.fromArray(j.V, id[0] * 3); B.fromArray(j.V, id[1] * 3); C.fromArray(j.V, id[2] * 3); nn.copy(e.copy(B).sub(A)).cross(f.copy(C).sub(A)).normalize(); const m = j.ms[j.ms.length > 1 ? (j.g.groups.find(q => i * 3 >= q.start && i * 3 < q.start + q.count) || { materialIndex: 0 }).materialIndex : 0], tex = m.emissiveMap || m.map, d = tex && pixels(tex), lit = m.emissiveIntensity > .3 && m.emissive.getHex() ? 1.15 : .5 + .6 * Math.max(0, nn.dot(sunDir));
        c0.copy(m.emissiveMap ? m.emissive : m.color); if (inst) c0.multiply(c1.fromArray(inst.array, j.k * 3));
        while (acc >= 1) { acc--; let a = Math.random(), b = Math.random(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const s = 1 - a - b; pos.push(A.x * s + B.x * a + C.x * b, A.y * s + B.y * a + C.y * b, A.z * s + B.z * a + C.z * b); c1.copy(c0); if (d && uv) { const u = uv.getX(id[0]) * s + uv.getX(id[1]) * a + uv.getX(id[2]) * b, v = uv.getY(id[0]) * s + uv.getY(id[1]) * a + uv.getY(id[2]) * b, q = (Math.min(159, Math.max(0, (1 - v) * 160 | 0)) * 160 + Math.min(159, Math.max(0, u * 160 | 0))) * 4; c1.setRGB(d[q] / 255, d[q + 1] / 255, d[q + 2] / 255, T.SRGBColorSpace); } col.push(c1.r * lit, c1.g * lit, c1.b * lit); } } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("tint", new T.Float32BufferAttribute(col, 3));
    cloud = new T.Points(g, new T.ShaderMaterial({ uniforms: { uCut: cut, uO: origin, uPx: { value: 1 } }, vertexShader: "attribute vec3 tint;uniform float uCut,uPx;uniform vec3 uO;varying vec3 vC;varying float vF;void main(){float d=distance(position,uO);vF=smoothstep(.9,0.,uCut-d);vC=tint;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=d<uCut?projectionMatrix*m:vec4(2.,2.,2.,1.);gl_PointSize=max(1.4,uPx*(.024+.022*vF)/-m.z);}", fragmentShader: "varying vec3 vC;varying float vF;void main(){gl_FragColor=vec4(mix(vC*1.35+.012,vec3(.35,1.4,1.9),vF),1.);\n#include <colorspace_fragment>\n}" }));
    cloud.frustumCulled = false; cloud.raycast = () => {}; scene.add(cloud); return pos.length / 3;
  }

  const at = (o, x = 0, y = 0, z = 0) => () => o.localToWorld(v3(x, y, z)), nB = v3(1, .1, 0), nA = v3(0, .06, 1);
  /* Framing per area: c centre, n towards the camera, w/h size to fit */
  const VIEW = {
    exp: () => ({ c: screen.getWorldPosition(v3()), n: nA, w: 1.75, h: 1.05 }), about: () => ({ c: v3(-1.25, 1.62, -R + 1.06), n: v3(.32, .12, 1), w: .95, h: .85 }),
    lab: i => i >= 0 && exhibits[i] ? { c: at(exhibits[i], 0, .33, 0)(), n: v3(1, .14, .12), w: 1.05, h: .95 } : { c: at(cab, 0, 1.75, 0)(), n: nB, w: 2.4, h: 2.7 },
    work: i => i >= 0 && books[i] ? { c: at(shelf, books[i].position.x * .6, i === zi ? 1.84 : 1.6, 0)(), n: v3(-.18, .1, 1), w: 1.5, h: i === zi ? 1.4 : 1.05 } : { c: at(shelf, 0, 1.6, 0)(), n: v3(-.45, .1, 1), w: 2.5, h: 2.7 },
    play: i => i >= 0 && posters[i] ? { c: at(posters[i])(), n: nB, w: 1.150, h: 1.250 } : { c: at(sofa, 0, 1.850, 0)(), n: v3(1, innerWidth > 1200 ? .12 : .34, .1), w: 3, h: 2.300 },
    fpga: i => i >= 0 ? innerWidth > 860 ? { c: at(fpga, -.1, 1.4, 0)(), n: v3(Math.sin(.6), .09, Math.cos(.6)), w: 1.2, h: .95 } : { c: at(mon, 0, .565, .04)(), n: v3(Math.sin(.6), 0, Math.cos(.6)), w: .9, h: .74 } : { c: at(fpga, 0, 1.2, 0)(), n: v3(Math.sin(.5), .3, Math.cos(.5)), w: 1.9, h: 1.5 },
    bots: () => ({ c: at(pit, 0, .16, -.08)(), n: v3(.86, 1.2, .66), w: 3, h: 2.62 }),
    next: () => ({ c: at(eyeArm, 0, .84, 0)(), n: v3(.34, .42, 1), w: 1.350, h: 1.100 }),
    paper: () => ({ c: at(paper)(), n: v3(.07, 1, .7), w: .95, h: .8 }),
    wall: i => i >= 0 && frames[i] ? { c: at(frames[i])(), n: nA, w: 1.2, h: .82 } : { c: v3(-.5, 3.19, -R), n: v3(0, 0, 1), w: 3.6, h: 1.6 },
    tool: () => ({ c: at(chest, -.46, .82, .62)(), n: v3(.62, 1, .06), w: 1.05, h: .9 }), teach: () => ({ c: at(wb, 0, 1.6, 0)(), n: v3(Math.sin(.75), .05, Math.cos(.75)), w: 2.15, h: 1.35 })
  };
  const STOP = { home: [.75, .95], exp: [1.35, -2.1], about: [1.35, -2.1], lab: [-2.7, -.95], work: [.9, -1.6], fpga: [1.35, 1.4], bots: [1.5, -2.95], paper: [-.95, 2.1], play: [-2.95, 1.6], next: [-1.9, 1.9], wall: [1.4, -2.2], tool: [-2.55, -.75], teach: [2.15, 2.15], scan: [1.75, 2.5] };
  /* First-person obstacles [x0,x1,z0,z1] */
  const BLOCK = [[-2.05, 1.45, -R, -3.1], [2.25, R, -R, -3.95], [-R, -3.85, -.55, 1.65], [-R, -3.6, -3.2, -1.2], [-R, -3.25, 2, 4.4], [-2.65, -1.45, 2.65, 3.85], [-.85, .15, 2.65, 3.65], [2.7, 4.35, .55, 2.05], [2.6, 3.3, 2.4, 3.1], [.95, 1.7, 3.45, 4.5], [1.4, 2.25, 3.1, 4.2], [1.9, 2.6, 2.95, 3.8], [.45, 1.25, -3.15, -2.35], [-R, -3.4, -R, -3.4], [1.65, 2.25, -R, -3.7], [2.1, 4.5, -3.5, -.85]];

  return {
    T, R, H, scene, hots, floor, cut, screen, drawer, books, exhibits, frames, tools, disc, arm, bench: { game: gameTex, text: textTex, io: ioTex, screen: tube, switches, swz: .13, mouse: mice, mx: .06, mz: .24, press(i, d) { if (i >= 0) capAt(i, d ? .008 : 0); } }, bot: { g: bot, bob, head, eyes, arms }, pit: { floor: cage, bots: battlers, board: tally }, stars, shades: shadeMat, halos, ring, VIEW, STOP, BLOCK, CITY, lidarAt, loads, eye, neonMat, setNight, puff, buildCloud, get cloud() { return cloud; }, cv, field, DISP, BODY, halo, rnd,
    nextCity() { city = (city + 1) % CITY.length; cityTex.redraw(); return CITY[city]; },
    refont() { neon.redraw(); board.redraw(); books.forEach(b => b.userData.tex.redraw()); exhibits.forEach(b => b.userData.tex.redraw()); },
    tick(dt, t) { for (const f of ticks) f(dt, t); }
  };
};
