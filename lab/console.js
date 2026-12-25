/* The game console next to the course folders: white shells around a black body, blue light, and a controller. Height 1, front faces +z. */
window.GameConsole = (room) => {
  const T = window.THREE, D = .62, g = new T.Group(), body = new T.Group(), pad = new T.Group(); g.add(body, pad);
  const white = new T.MeshStandardMaterial({ color: "#f4f5f8", roughness: .42, side: T.DoubleSide, fog: false }), black = new T.MeshStandardMaterial({ color: "#0b0d14", roughness: .22, metalness: .35, fog: false }), matte = new T.MeshStandardMaterial({ color: "#14171f", roughness: .6, fog: false }), glow = new T.MeshBasicMaterial({ color: "#6db4ff", toneMapped: false, fog: false });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; }, pos = x => Math.max(0, x);

  /* half width at height v: tight at the waist, opening toward the top */
  const wide = v => .088 + .088 * Math.pow(pos((v - .22) / .78), 2) + .022 * Math.pow(pos((.22 - v) / .22), 2);
  const shell = side => {
    const NS = 28, NV = 44, P = [], I = [], n = (NS + 1) * (NV + 1);
    for (const skin of [.02, 0]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NS; i++) {
      const v = (1 - Math.cos(j / NV * Math.PI)) / 2, s = -Math.cos(i / NS * Math.PI), top = pos((v - .86) / .14), low = pos((.1 - v) / .1), dz = D / 2 - .1 * (1 - Math.sqrt(1 - top * top)) - .07 * (1 - Math.sqrt(1 - low * low));
      P.push(side * (wide(v) + skin + (.012 + .03 * v * v) * Math.pow(Math.abs(s), 5)), .02 + v * .96 + .035 * v * v * s * s, s * dz);
    }
    const q = (a, b, c, d) => I.push(a, b, c, b, d, c), at = (k, i, j) => k * n + j * (NS + 1) + i;
    for (let k = 0; k < 2; k++) for (let j = 0; j < NV; j++) for (let i = 0; i < NS; i++) q(at(k, i, j), at(k, i + 1, j), at(k, i, j + 1), at(k, i + 1, j + 1));
    for (let j = 0; j < NV; j++) for (const i of [0, NS]) q(at(0, i, j), at(1, i, j), at(0, i, j + 1), at(1, i, j + 1)); for (let i = 0; i < NS; i++) for (const j of [0, NV]) q(at(0, i, j), at(0, i + 1, j), at(1, i, j), at(1, i + 1, j));
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); add(body, geo, white);
  };
  shell(1); shell(-1);
  { const s = new T.Shape(), K = 30; for (let i = 0; i <= K; i++) { const v = .02 + i / K * .9; s[i ? "lineTo" : "moveTo"](wide(v) - .006, .02 + v * .96); } for (let i = K; i >= 0; i--) { const v = .02 + i / K * .9; s.lineTo(-(wide(v) - .006), .02 + v * .96); } const d = D * .84; add(body, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), black, 0, 0, -d / 2 - .01); }
  const F = D * .42 - .005;                                               // z of the black front
  for (const s of [-1, 1]) { const c = new T.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const v = .4 + i / 13 * .52; return new T.Vector3(s * (wide(v) - .008), .02 + v * .96, F); })); add(body, new T.TubeGeometry(c, 30, .0062, 6), glow); }
  add(body, new T.BoxGeometry(.004, .62, .004), matte, 0, .56, F); add(body, new T.BoxGeometry(.034, .013, .006), new T.MeshStandardMaterial({ color: "#5b6274", roughness: .4, fog: false }), 0, .235, F); add(body, new T.BoxGeometry(.02, .008, .006), new T.MeshStandardMaterial({ color: "#5b6274", roughness: .4, fog: false }), 0, .2, F);
  add(body, new T.BoxGeometry(.006, .2, .02), black, .1 + .026, .24, D * .47);   // disc slot on the right shell
  add(body, new T.CylinderGeometry(.17, .18, .03, 40), matte, 0, .015, 0);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: room.halo, color: "#4b9bff", transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, fog: false })); halo.scale.set(1.1, 1.3, 1); halo.position.set(0, .68, -.45); halo.raycast = () => {}; body.add(halo);

  /* controller, 1 wide before scaling */
  { const s = new T.Shape(); s.moveTo(-.26, .25); s.lineTo(.26, .25); s.bezierCurveTo(.38, .25, .42, .2, .445, .08); s.bezierCurveTo(.48, -.06, .5, -.16, .5, -.26); s.bezierCurveTo(.5, -.38, .39, -.39, .345, -.3); s.bezierCurveTo(.31, -.23, .28, -.14, .2, -.13); s.lineTo(-.2, -.13); s.bezierCurveTo(-.28, -.14, -.31, -.23, -.345, -.3); s.bezierCurveTo(-.39, -.39, -.5, -.38, -.5, -.26); s.bezierCurveTo(-.5, -.16, -.48, -.06, -.445, .08); s.bezierCurveTo(-.42, .2, -.38, .25, -.26, .25);
    add(pad, new T.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelThickness: .045, bevelSize: .03, bevelSegments: 6, curveSegments: 20 }), white, 0, 0, -.03); const Z = .077;
    const m = new T.Shape(); m.moveTo(-.2, .05); m.lineTo(.2, .05); m.bezierCurveTo(.27, .04, .27, -.05, .25, -.1); m.bezierCurveTo(.23, -.16, .2, -.16, .16, -.158); m.lineTo(-.16, -.158); m.bezierCurveTo(-.2, -.16, -.23, -.16, -.25, -.1); m.bezierCurveTo(-.27, -.05, -.27, .04, -.2, .05); add(pad, new T.ExtrudeGeometry(m, { depth: .006, bevelEnabled: false, curveSegments: 14 }), black, 0, 0, Z - .002);
    const box = (w, h, r) => { const q = new T.Shape(), x = -w / 2, y = -h / 2; q.moveTo(x + r, y); q.lineTo(x + w - r, y); q.quadraticCurveTo(x + w, y, x + w, y + r); q.lineTo(x + w, y + h - r); q.quadraticCurveTo(x + w, y + h, x + w - r, y + h); q.lineTo(x + r, y + h); q.quadraticCurveTo(x, y + h, x, y + h - r); q.lineTo(x, y + r); q.quadraticCurveTo(x, y, x + r, y); return new T.ExtrudeGeometry(q, { depth: .01, bevelEnabled: false }); };
    add(pad, box(.346, .19, .03), glow, 0, .152, Z - .006); add(pad, box(.32, .2, .028), white, 0, .152, Z - .001);
    const grey = new T.MeshStandardMaterial({ color: "#c3c8d4", roughness: .5, fog: false });
    for (const x of [-.135, .135]) { const a = add(pad, new T.CylinderGeometry(.066, .066, .02, 30), matte, x, -.06, Z + .01); a.rotation.x = Math.PI / 2; const b = add(pad, new T.CylinderGeometry(.05, .042, .045, 30), black, x, -.06, Z + .036); b.rotation.x = Math.PI / 2; }
    for (const [x, y] of [[0, .046], [0, -.046], [.046, 0], [-.046, 0]]) { add(pad, box(x ? .042 : .034, x ? .034 : .042, .008), grey, -.32 + x, .1 + y, Z); const b = add(pad, new T.CylinderGeometry(.021, .021, .014, 22), grey, .32 + x * 1.1, .1 + y * 1.1, Z + .004); b.rotation.x = Math.PI / 2; } }
  return { g, body, pad, tick(tm) { halo.material.opacity = .46 + Math.sin(tm * 1.6) * .1; } };
};
