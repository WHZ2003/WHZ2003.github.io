/* The battlebot arena: moves the two robots, sparks, scoreboard, sounds and the controls in the panel.
   lab/duel.js holds the physics and the rules. Nothing here touches the camera or the room itself. */
window.Arena = (room, U) => {
  "use strict";
  const { el, $ } = U, A = room.pit, T = room.T, D = window.Duel, touch = matchMedia("(pointer:coarse)").matches, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const NAME = ["Orange", "Teal"], PACE = [.55, .85, 1.2];
  let open = false, who = 0, pace = 1, live = false, sound = false, ui = {}, note = "", held = [{}, {}];
  const m = D.match({ bang, go() { tone(880, .25, "square", .05); say(); }, over(w) { tone(w < 0 ? 330 : 660, .5, "square", .05); say(); }, done() { live = false; say(); } }); m.loop = true;
  const button = (text, onclick, cls = "") => el("button", { type: "button", textContent: text, onclick, className: cls });
  const choice = (label, names, get, set) => { const g = el("div", { className: "seg" }), paint = () => [...g.children].forEach((b, i) => b.setAttribute("aria-pressed", get() === i)); g.setAttribute("role", "group"); g.setAttribute("aria-label", label); g.append(...names.map((n, i) => button(n, () => { set(i); paint(); }))); paint(); g.paint = paint; return g; };
  const toStage = () => { if (!touch) $("#stage").focus({ preventScroll: true }); };

  /* ---------- sound: short synthesized knocks and motor whirrs ---------- */
  let au = null, heard = 0;
  const audio = () => { au ||= new (window.AudioContext || window.webkitAudioContext)(); au.resume(); return au; };
  function tone(f, len, type, g, to) { if (!sound || !open) return; const a = audio(), o = a.createOscillator(), e = a.createGain(), t = a.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(e).connect(a.destination); o.start(t); o.stop(t + len); }
  function knock(k) { if (!sound || !open || performance.now() - heard < 60) return; heard = performance.now(); const a = audio(), n = a.sampleRate * .16 | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = 500 + Math.random() * 700; f.Q.value = 1.4; g.gain.value = Math.min(.5, k * .28); s.connect(f).connect(g).connect(a.destination); s.start(); tone(150, .12, "sine", Math.min(.3, k * .16), 60); }

  /* ---------- sparks ---------- */
  const N = 48, sp = Array.from({ length: N }, () => ({ t: 0, p: [0, -9, 0], v: [0, 0, 0] })), pos = new Float32Array(N * 3).fill(-9), sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3)); let nx = 0;
  const pts = new T.Points(sg, new T.PointsMaterial({ color: "#ffd27a", size: .055, map: room.halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; pts.raycast = () => {}; pts.userData.nocloud = true; A.floor.add(pts);
  function bang(k, at) { knock(k); if (k < .6 || still) return; for (let i = 0; i < Math.min(9, k * 5); i++) { const s = sp[nx++ % N], a = Math.random() * 6.3, r = Math.random() * k * .9; s.t = .25 + Math.random() * .25; s.p = [...at]; s.v = [Math.cos(a) * r, .5 + Math.random() * 1.4, Math.sin(a) * r]; } }

  /* ---------- scoreboard ---------- */
  let shown = "";
  function board() {
    const sec = Math.ceil(m.clock), mid = m.state === "ready" ? "Ready" : m.state === "fight" ? String(sec) : m.champ != null ? `${NAME[m.champ]} wins` : m.last < 0 ? "Draw" : `${NAME[m.last]} scores`, key = m.score + mid; if (key === shown) return; shown = key;
    A.board.redraw((g, w, h) => { g.fillStyle = "#17132e"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; [["#ff8f45", 0], ["#38c4b6", 1]].forEach(([c, i]) => { const x = i ? w - 105 : 105; g.fillStyle = c; g.beginPath(); g.roundRect(x - 85, 24, 170, h - 48, 22); g.fill(); g.fillStyle = "#17132e"; g.font = `150px ${room.DISP}`; g.fillText(m.score[i], x, h / 2 + 8); });
      g.fillStyle = "#fff1e0"; let z = m.state === "fight" ? 120 : 76; do g.font = `${z -= 4}px ${room.DISP}`; while (g.measureText(mid).width > w - 440); g.fillText(mid, w / 2, h / 2 + 4); });
  }

  /* ---------- players ---------- */
  function begin() { live = true; m.loop = false; m.solo = [false, who === 0]; m.keen = [.8, .62]; held = [{}, {}]; m.start(); toStage(); say(); }
  function idle() { live = false; m.loop = true; m.solo = [true, true]; m.keen = [.8, .8]; m.start(); shown = ""; say(); }
  function press(i, k, down) {
    if (k === "lift") { if (down && live && m.state === "fight" && m.bots[i].fire()) tone(180, .16, "sawtooth", .07, 520); return; }
    held[i][k] = down;
  }
  function steer(i) { const h = held[i], b = m.bots[i]; b.drive = ((h.up ? 1 : 0) - (h.down ? 1 : 0)) * PACE[pace]; b.turn = ((h.right ? 1 : 0) - (h.left ? 1 : 0)) * (h.up || h.down ? .85 : .75 + pace * .2); }
  addEventListener("blur", () => { held = [{}, {}]; });
  const KEYS = { KeyW: [0, "up"], KeyS: [0, "down"], KeyA: [0, "left"], KeyD: [0, "right"], Space: [0, "lift"], KeyP: [0, "lift"], KeyF: [0, "lift"], ArrowUp: [1, "up"], ArrowDown: [1, "down"], ArrowLeft: [1, "left"], ArrowRight: [1, "right"], Slash: [1, "lift"], Numpad0: [1, "lift"] };
  function key(e, down) {
    if (!open || e.ctrlKey || e.metaKey || e.altKey) return false; const tag = e.target?.tagName; if ((tag === "BUTTON" || tag === "A") && (e.key === "Enter" || e.key === " ")) return false;
    let used = true; const n = "123".indexOf(e.key), k = KEYS[e.code];
    if (e.code === "Enter" || e.code === "NumpadEnter") { if (down && !e.repeat && !live) begin(); } else if (e.key.length === 1 && n >= 0 && !e.code.startsWith("Numpad")) { if (down) { pace = n; ui.pace?.paint(); } } else if (k) { if (!e.repeat) press(who === 0 ? 0 : k[0], k[1], down); } else used = false;
    if (used) e.preventDefault(); return used;
  }

  /* ---------- the panel ---------- */
  function say() {
    note = !live && m.champ != null && !m.loop ? `${NAME[m.champ]} wins ${Math.max(...m.score)} to ${Math.min(...m.score)}.` : !live ? `Two computers are fighting. Press Start to ${who ? "take over both robots" : "take the orange robot"}.` : m.state === "over" ? (m.last < 0 ? "Nobody scores." : `${NAME[m.last]} scores.`) : who ? "First to three flips wins." : "You drive the orange robot. First to three flips wins.";
    if (!ui.note) return; if (ui.note.textContent !== note) ui.note.textContent = note; ui.start.textContent = live ? "Restart" : m.champ != null && !m.loop ? "Play again" : "Start";
  }
  function controls() {
    const ICON = { left: "M9 4L4 9l5 5M4 9h9a6 6 0 0 1 6 6v4", right: "M15 4l5 5-5 5M20 9h-9a6 6 0 0 0-6 6v4", up: "M12 20V5M5 12l7-7 7 7", down: "M12 4v15M5 12l7 7 7-7" };
    const pad = (label, name) => { const b = el("button", { type: "button", className: "pad p-" + name }); b.setAttribute("aria-label", label); b.innerHTML = ICON[name] ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg>` : label; const go = v => e => { e.preventDefault(); b.classList.toggle("on", v); if (v && !live) return begin(); press(0, name, v); }; b.addEventListener("pointerdown", e => { b.setPointerCapture(e.pointerId); go(true)(e); }); for (const x of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(x, go(false)); b.addEventListener("contextmenu", e => e.preventDefault()); return b; };
    ui = { note: el("p", { className: "say" }), start: button("Start", begin, "main"), keys: el("dl", { className: "keys" }) }; ui.note.setAttribute("role", "status");
    const snd = button("Sound", () => { sound = !sound; if (sound) audio(); snd.setAttribute("aria-pressed", sound); toStage(); }); snd.setAttribute("aria-pressed", sound);
    const keys = () => ui.keys.replaceChildren(...(who ? [["Orange", "W A S D drive, F lift"], ["Teal", "arrow keys drive, / lift"]] : [["Drive", "W A S D or arrow keys"], ["Lift", "Space or P"], ["Speed", "1, 2, 3"]]).flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", { textContent: b })]));
    ui.pace = choice("Speed", ["Slow", "Medium", "Fast"], () => pace, i => { pace = i; toStage(); }); keys(); say();
    const row = el("div", { className: "row" }, ui.start, snd);
    return el("div", { className: "ctl" }, ...(touch ? [el("div", { className: "pads drive" }, pad("Turn left", "left"), pad("Forward", "up"), pad("Turn right", "right"), pad("Lift", "lift"), pad("Back", "down")), ui.note, row, ui.pace] : [row, ui.note, choice("Players", ["1 player", "2 players"], () => who, i => { who = i; keys(); idle(); toStage(); }), ui.pace, ui.keys]));
  }

  /* ---------- every frame ---------- */
  function pose() {
    m.bots.forEach((b, i) => { const r = A.bots[i]; r.g.position.set(...b.p); r.g.quaternion.set(...b.q); r.lift.rotation.z = b.lift; r.wheels.forEach((w, k) => w.rotation.z = -b.spin[k]); }); board();
  }
  function tick(dt) {
    if (still && !live) { if (shown === "" || m.state === "done") pose(); return; }
    if (live) for (let i = 0; i < 2; i++) if (!m.solo[i]) steer(i); m.tick(dt); pose();
    sp.forEach((s, i) => { if (s.t <= 0) return; s.t -= dt; s.v[1] -= 6 * dt; for (let k = 0; k < 3; k++) { s.p[k] += s.v[k] * dt; pos[i * 3 + k] = s.t > 0 ? s.p[k] : -9; } if (s.p[1] < .01) s.v[1] = Math.abs(s.v[1]) * .4; sg.attributes.position.needsUpdate = true; });
  }
  function show(v) { if (v === open) return; open = v; if (!v) { ui = {}; if (!m.loop) idle(); } else say(); }
  return { show, key, tick, controls, debug: m };
};
