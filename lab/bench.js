/* The FPGA bench: what the monitor shows, the lights on the board, and the controls in the panel.
   Three programs share one screen: 0 the fighting game, 1 the 16-bit CPU, 2 the RISC-V OS.
   Nothing here touches the camera or the room itself. */
window.Bench = (room, U) => {
  "use strict";
  const { el, $ } = U, B = room.bench, touch = matchMedia("(pointer:coarse)").matches, still = matchMedia("(prefers-reduced-motion:reduce)").matches, MONO = 'ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace', DISP = room.DISP;
  const hex = (v, n = 4) => (v >>> 0).toString(16).toUpperCase().padStart(n, "0"), { Fight, SLC3 } = window;
  let mode = null, ui = {}, sound = false, dirty = true, io = "";
  const button = (text, onclick, cls = "") => el("button", { type: "button", textContent: text, onclick: e => { onclick(e); }, className: cls });
  const choice = (label, names, get, set) => { const g = el("div", { className: "seg" }), paint = () => [...g.children].forEach((b, i) => b.setAttribute("aria-pressed", get() === i)); g.setAttribute("role", "group"); g.setAttribute("aria-label", label); g.append(...names.map((n, i) => button(n, () => { set(i); paint(); }))); paint(); return g; };
  const toStage = () => { if (!touch) $("#stage").focus({ preventScroll: true }); };

  /* ---------- 0: the fighting game ---------- */
  const sheet = new Image(), game = Fight.match(sheet); let clock = 0, rest = 0, shown = 0, ready = false;
  game.touch = touch; sheet.onload = () => { ready = true; dirty = true; }; sheet.src = "lab/fight.png";
  const drawGame = t => B.game.redraw(g => ready ? game.draw(g, t) : (g.fillStyle = "#0b0a24", g.fillRect(0, 0, 640, 480)));
  function begin() { game.start(); if (sound) game.sound(true); toStage(); paintGame(); }
  const KEYS = { KeyA: [0, "left"], KeyD: [0, "right"], KeyW: [0, "up"], KeyF: [0, "attack"], KeyJ: [0, "attack"], Space: [0, "attack"], ArrowLeft: [1, "left"], ArrowRight: [1, "right"], ArrowUp: [1, "up"], ArrowDown: [1, ""], Slash: [1, "attack"], Numpad1: [1, "attack"] };
  function gameKey(e, down) {
    if (e.code === "Enter" || e.code === "NumpadEnter") { if (down && !e.repeat && !game.on) begin(); return true; }
    const k = KEYS[e.code]; if (!k) return false; if (k[1]) game.key(game.solo ? 0 : k[0], k[1], down); return true;
  }
  function gameUI() {
    const pad = (label, name, icon) => { const b = el("button", { type: "button", className: "pad " + name }); b.setAttribute("aria-label", label); b.innerHTML = icon ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>` : label; const go = v => e => { e.preventDefault(); b.classList.toggle("on", v); if (v && !game.on) return begin(); game.key(0, name, v); }; b.addEventListener("pointerdown", e => { b.setPointerCapture(e.pointerId); go(true)(e); }); for (const x of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(x, go(false)); b.addEventListener("contextmenu", e => e.preventDefault()); return b; };
    ui.keys = el("dl", { className: "keys" }); ui.start = button("Start", begin, "main"); ui.sound = button("Sound", () => { sound = !sound; game.sound(sound); ui.sound.setAttribute("aria-pressed", sound); toStage(); });
    ui.sound.setAttribute("aria-pressed", sound);
    const row = el("div", { className: "row" }, ui.start, ui.sound), who = choice("Players", ["1 player", "2 players"], () => game.solo ? 0 : 1, i => { game.solo = !i; game.reset(); paintGame(); toStage(); });
    paintGame(); return touch ? [el("div", { className: "pads" }, pad("Left", "left", "M15 5l-7 7 7 7"), pad("Right", "right", "M9 5l7 7-7 7"), pad("Jump", "up"), pad("Hit", "attack")), row] : [row, who, ui.keys];
  }
  function paintGame() {
    dirty = true; if (!ui.keys) return; ui.start.textContent = game.on ? "Restart" : "Start";
    const rows = game.solo ? [["Move", "A D or ← →"], ["Jump", "W or ↑"], ["Hit", "J or Space"]] : [["Left fighter", "A D move, W jump, F hit"], ["Right fighter", "← → move, ↑ jump, / hit"]];
    ui.keys.replaceChildren(...rows.flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", { textContent: b })]));
  }

  /* ---------- 1: the CPU ---------- */
  const SPEED = [3, 160, 40000]; let prog = 0, cpu = null, running = true, speed = 1, due = 0, since = 0;
  function load(i = prog) { prog = i; const sw = cpu?.sw ?? 12 << 8 | 13, p = SLC3.PROGRAMS[i]; cpu = new SLC3.CPU(p.words); cpu.sw = sw; if (p.name === "Sort") for (let k = 0; k < 8; k++) cpu.mem[p.tag.data + k] = 5 + Math.random() * 95 | 0; dirty = true; }
  load();
  function cpuUI() {
    const run = button("", () => { running = !running; paint(); }, "main"), paint = () => { run.textContent = running ? "Pause" : "Run"; dirty = true; }, sw = el("div", { className: "sws" }), again = button("Restart", () => { load(); }), stop = f => () => { running = false; paint(); f(); };
    const bits = () => { sw.hidden = prog !== 1; sw.replaceChildren(...["A", "B"].map((n, k) => el("div", {}, el("span", { textContent: `${n} = ${cpu.sw >> (k ? 0 : 8) & 255}` }), ...Array.from({ length: 8 }, (_, i) => { const bit = (k ? 7 : 15) - i, b = button("", () => { flip(bit); ui.bits?.(); sw.querySelectorAll("button")[15 - bit].focus({ preventScroll: true }); }); b.setAttribute("role", "switch"); b.setAttribute("aria-checked", !!(cpu.sw >> bit & 1)); b.setAttribute("aria-label", `Switch ${n}, value ${2 ** (bit % 8)}`); return b; })))); };
    ui.bits = bits; bits(); paint();
    return [choice("Program", SLC3.PROGRAMS.map(p => p.name), () => prog, i => { load(i); again.textContent = i === 2 ? "New numbers" : "Restart"; bits(); }),
      el("div", { className: "row" }, run, button("1 clock", stop(() => cpu.clock())), button("1 instruction", stop(() => cpu.instruction()))), sw,
      el("div", { className: "row" }, choice("Speed", ["Slow", "Medium", "Fast"], () => speed, i => { speed = i; due = 0; }), again)];
  }
  const flip = i => { cpu.sw ^= 1 << i; dirty = true; };
  function drawCPU(g) {
    const BG = "#14112e", BOX = "#231d4a", LINE = "#4d4487", INK = "#fff1e0", SOFT = "#bcaedb", DRIVE = "#ff8560", LOAD = "#4fd1c0", READ = "#ffd98a";
    g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, 640, 480); g.textBaseline = "middle"; g.lineJoin = "round";
    const { c, a, b, alu, addr, dr, sr1, bus } = cpu.wires(), p = SLC3.PROGRAMS[prog];
    const txt = (s, x, y, z, col = INK, al = "left", f = MONO, w = "") => { g.font = `${w} ${z}px ${f}`; g.textAlign = al; g.fillStyle = col; g.fillText(s, x, y); };
    const box = (x, y, w, h, col, fill = BOX) => { g.beginPath(); g.roundRect(x, y, w, h, 7); g.fillStyle = fill; g.fill(); g.lineWidth = col ? 3 : 1.5; g.strokeStyle = col || LINE; g.stroke(); };
    const tri = (x, y, up, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - 9, y + (up ? 10 : 0)); g.lineTo(x + 9, y + (up ? 10 : 0)); g.lineTo(x, y + (up ? 0 : 10)); g.fill(); };
    txt(cpu.note, 16, 30, 27, INK, "left", DISP); txt(`${cpu.state}   clock ${cpu.clocks}`, 624, 31, 16, SOFT, "right");
    const off = c.pcmux === 2 ? "+ offset" : c.pcmux === 1 ? "from bus" : "+ 1";
    [["PC", cpu.pc, c.gate_pc, c.ld_pc, off, c.pcmux === 1], ["IR", cpu.ir, 0, c.ld_ir, "from bus", 1], ["MAR", cpu.mar, 0, c.ld_mar, "from bus", 1], ["MDR", cpu.mdr, c.gate_mdr, c.ld_mdr, c.mio_en ? "from memory" : "from bus", !c.mio_en]].forEach(([n, v, out, load, how, viaBus], i) => {
      const x = 16 + i * 154; box(x, 54, 146, 64, out ? DRIVE : load ? LOAD : 0); txt(n, x + 10, 71, 17, SOFT); txt(hex(v), x + 73, 97, 27, INK, "center", MONO, "700"); if (load) txt(how, x + 138, 71, 13.5, LOAD, "right");
      if (out) tri(x + 40, 122, false, DRIVE); if (load && viaBus) tri(x + 106, 122, true, LOAD);
    });
    const live = c.gate_pc || c.gate_mdr || c.gate_alu || c.gate_marmux; g.beginPath(); g.roundRect(16, 135, 608, 24, 6); g.fillStyle = live ? DRIVE : "#372e68"; g.fill(); txt(live ? `Bus  ${hex(bus)}` : "Bus", 320, 148, 17, live ? "#2a1230" : SOFT, "center", MONO, "700");
    for (let i = 0; i < 8; i++) { const x = 16 + (i >> 2) * 116, y = 174 + (i & 3) * 38, wr = c.ld_reg && dr === i, rd = (c.gate_alu || c.addr1mux) && sr1 === i || c.gate_alu && (c.aluk || 0) < 2 && !c.sr2mux && (cpu.ir & 7) === i; box(x, y, 108, 32, wr ? LOAD : rd ? READ : 0); txt("R" + i, x + 9, y + 17, 16, SOFT); txt(hex(cpu.r[i]), x + 99, y + 17, 20, INK, "right", MONO, "700"); }
    const useA = c.gate_alu, useM = c.gate_marmux || c.pcmux === 2; box(252, 174, 146, 108, useA || c.gate_marmux ? DRIVE : useM ? LOAD : 0); txt(useM ? "Address adder" : "ALU", 262, 192, 16, SOFT);
    if (useA) { const o = c.aluk || 0; txt(o === 3 ? "pass" : o === 2 ? `not ${hex(a)}` : hex(a), 388, 214, 17, INK, "right"); if (o < 2) txt(`${o ? "and" : "+"} ${hex(b)}`, 388, 236, 17, INK, "right"); txt(hex(alu), 388, 263, 23, DRIVE, "right", MONO, "700"); }
    else if (useM) { txt(hex(c.addr1mux ? a : cpu.pc), 388, 214, 17, INK, "right"); txt(`+ ${hex(addr - (c.addr1mux ? a : cpu.pc) & 65535)}`, 388, 236, 17, INK, "right"); txt(hex(addr), 388, 263, 23, c.gate_marmux ? DRIVE : LOAD, "right", MONO, "700"); }
    if (useA || c.gate_marmux) tri(325, 162, true, DRIVE);
    ["N", "Z", "P"].forEach((n, i) => { const v = cpu.nzp >> 2 - i & 1; box(252 + i * 50, 290, 46, 32, c.ld_cc ? LOAD : 0, v ? "#ffd98a" : BOX); txt(n, 275 + i * 50, 307, 18, v ? "#2a1230" : SOFT, "center", MONO, "700"); });
    box(410, 174, 214, 290, 0); const rows = 10, at = cpu.state === "s_18" ? cpu.pc : cpu.at, first = Math.max(0, Math.min(p.rows.length - rows, at - 4)); for (let i = 0; i < Math.min(rows, p.rows.length); i++) { const n = first + i, y = 193 + i * 28, me = n === at; if (me) { g.fillStyle = "#ffd98a"; g.beginPath(); g.roundRect(415, y - 13, 204, 26, 5); g.fill(); } txt(hex(n, 2), 422, y + 1, 15.5, me ? "#5a4326" : "#8f82b8"); txt(p.rows[n][0] === "." ? `data ${hex(cpu.mem[n])}` : p.rows[n].replace(/\s+/g, " "), 449, y + 1, 15.5, me ? "#2a1230" : INK); }
    box(16, 338, 382, 126, 0);
    if (prog === 2) { const d = p.tag.data, i = cpu.r[3] - d; for (let k = 0; k < 8; k++) { const v = cpu.mem[d + k], h = v * .74, x = 30 + k * 45; g.fillStyle = cpu.pc !== p.tag.done && (k === i || k === i + 1) && cpu.r[3] ? READ : LOAD; g.fillRect(x, 440 - h, 38, h); txt(v, x + 19, 452, 15, INK, "center"); } }
    else { const x = 207; if (prog === 1) txt(`${cpu.sw >> 8} × ${cpu.sw & 255} = ${cpu.made === cpu.sw ? cpu.hex : "…"}`, x, 372, 34, INK, "center", DISP); else txt(`Counted to ${cpu.hex}`, x, 372, 34, INK, "center", DISP); txt("Hex display", 34, 429, 16, SOFT); txt(hex(cpu.hex), 384, 428, 50, "#ff5a4a", "right", MONO, "700"); }
  }

  /* ---------- 2: the operating system ---------- */
  const COLS = 58, ROWS = 21; let vm = null, now = 0, lines = [""], col = 0, booting = null, failed = false, woken = false, blink = 0, last = "";
  function put(n, c) { dirty = true; if (c === 13) col = 0; else if (c === 10) { lines.push(""); if (lines.length > 200) lines.shift(); } else if (c === 8) col = Math.max(0, col - 1); else if (c > 31 && c < 127) { const l = lines.pop().padEnd(col); lines.push(l.slice(0, col) + String.fromCharCode(c) + l.slice(col + 1)); col++; } }
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), script = src => new Promise((ok, no) => document.head.append(el("script", { src, onload: ok, onerror: no })));
  function boot() {
    lines = [""]; col = 0; vm = null; failed = woken = false; dirty = true;
    booting = Promise.all([window.RV64 || script("lab/rv64.js"), window.OS391 || script("lab/os.js")]).then(() => { now = 0; vm = window.RV64({ kernel: bytes(window.OS391.kernel), disk: bytes(window.OS391.disk), clock: () => now, output: put }); }).catch(() => { failed = true; booting = null; dirty = true; });
  }
  const send = s => { if (vm && !vm.halted) { vm.type(1, s); dirty = true; } };
  /* The game asks for different things, so the quick buttons follow the question on screen */
  const n = (...a) => a.map(v => [String(v), String(v)]), ASK = [
    [/Command\? *$/, [["Look around", "srs"], ["Long-range scan", "lrs"], ["Fly", "nav"], ["Phasers", "pha"], ["Torpedo", "tor"], ["Shields", "shi"], ["Damage", "dam"], ["Computer", "com"], ["Give up", "xxx"]]],
    [/Course.*: *$/, [["1 →", "1"], ["2 ↗", "2"], ["3 ↑", "3"], ["4 ↖", "4"], ["5 ←", "5"], ["6 ↙", "6"], ["7 ↓", "7"], ["8 ↘", "8"]]], [/Warp.*: *$/, n(.2, .4, .6, 1, 2, 4)], [/units.*: *$/, n(200, 500, 800, 1200)],
    [/command: *$/, [["Galaxy record", "0"], ["Status", "1"], ["Torpedo data", "2"], ["Starbase", "3"], ["Distances", "4"], ["Region names", "5"]]], [/y\/N.*$/, [["No", "n"], ["Yes", "y"]]], [/'aye': *$/, [["Aye", "aye"], ["No", "no"]]], [/coordinate: *$/, n(1, 2, 3, 4, 5, 6, 7, 8)], [/nter/, [["Enter", ""]]]];
  function osUI() {
    const field = el("input", { type: "text", autocomplete: "off", autocapitalize: "none", spellcheck: false, placeholder: "Type a command", enterKeyHint: "send" }); field.setAttribute("aria-label", "Type a command");
    ui.quick = el("div", { className: "chips" }); last = null; if (!vm && !booting) boot();
    return [ui.quick, el("form", { className: "row", onsubmit: e => { e.preventDefault(); send(field.value + "\r"); field.value = ""; } }, field, el("button", { type: "submit", textContent: "Send" }), button("Reboot", () => { boot(); toStage(); }))];
  }
  function quick() { if (!ui.quick) return; const l = lines[lines.length - 1], a = !vm || vm.halted ? [] : ASK.find(([r]) => r.test(l))?.[1] || (/nter/.test(lines.slice(-3).join()) ? [["Enter", ""]] : []), k = a.map(x => x[0]).join(); if (k === last) return; last = k; if (!a.length && ui.quick.firstChild && vm && !vm.halted) return [...ui.quick.children].forEach(b => b.disabled = true);   // still printing: keep the old buttons in place
    ui.quick.replaceChildren(...a.map(([t, s]) => button(t, () => { send(s + "\r"); toStage(); }))); }
  function osKey(e, down) { if (!vm || vm.halted) return false; const s = e.key === "Enter" ? "\r" : e.key === "Backspace" ? "\b" : e.key.length === 1 ? e.key : ""; if (!s) return false; if (down) send(s); return true; }
  function drawOS(g) {
    g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = "#0c1a17"; g.fillRect(0, 0, 640, 480); g.font = `100px ${MONO}`; const z = 612 / COLS / g.measureText("M").width * 100, cw = 612 / COLS; g.font = `${z}px ${MONO}`; g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = "#c4f5d2";
    const out = []; for (let i = Math.max(0, lines.length - ROWS); i < lines.length; i++) { let l = lines[i].trimEnd(); if (i === lines.length - 1) l = lines[i]; while (l.length > COLS) { let c = l.lastIndexOf(" ", COLS); if (c < 20) c = COLS; out.push(l.slice(0, c)); l = l.slice(c).trimStart(); } out.push(l); }
    const see = out.slice(-ROWS); if (failed) see.push("Could not load the system. Check your connection,", "then press Reboot."); else if (!vm) see.push("Loading the kernel..."); else if (vm.halted) see.push("", "The program has ended. Press Reboot to play again."); const v = see.slice(-ROWS);
    v.forEach((l, i) => g.fillText(l, 14, 20 + i * 22)); if (vm && !vm.halted && (blink % 1 < .6 || still)) g.fillRect(14 + Math.min(COLS, v[v.length - 1].length) * cw, 11 + (v.length - 1) * 22, cw, 18);
  }

  /* ---------- the board: eight hex digits, sixteen lights, sixteen switches ---------- */
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", A: "abcefg", B: "cdefg", C: "adef", D: "bcdeg", E: "adefg", F: "aefg" }, BAR = { a: [6, 2, 20, 5], b: [25, 6, 5, 19], c: [25, 31, 5, 19], d: [6, 49, 20, 5], e: [2, 31, 5, 19], f: [2, 6, 5, 19], g: [6, 25, 20, 5] };
  function board() {
    let digits = "        ", leds = 0; if (mode === 1) { digits = hex(cpu.ir) + hex(cpu.hex); leds = cpu.ir; } else if (mode < 1) { const f = v => String(Math.max(0, v)).padStart(4), k = v => 255 << 8 - Math.ceil(Math.max(0, v) / 12.5) & 255; digits = f(game.a.hp) + f(game.b.hp); leds = k(game.a.hp) << 8 | k(game.b.hp); }
    const key = digits + leds; if (key === io) return; io = key;
    B.io.redraw((g, w, h) => { g.fillStyle = "#17332c"; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = 34 + i * 54 + (i > 3 ? 18 : 0); if (i % 4 === 0) { g.fillStyle = "#100d1c"; g.fillRect(x - 12, 6, 220, 74); } const on = SEG[digits[i]] || ""; for (const s in BAR) { const [a, b, c, d] = BAR[s]; g.fillStyle = on.includes(s) ? "#ff4a38" : "#2c1420"; g.fillRect(x + a, 14 + b, c, d); } } for (let i = 0; i < 16; i++) { g.fillStyle = leds >> 15 - i & 1 ? "#a4ff7a" : "#27483a"; g.fillRect(28 + i * 29.6, 98, 15, 22); } });
  }
  const ROW = ["`1234567890-=", "\tqwertyuiop[]", "\0asdfghjkl;'\n", "\0zxcvbnm,./"], spot = {}; ROW.forEach((r, y) => [...r].forEach((c, x) => spot[c] = y * 14 + x)); Object.assign(spot, { " ": 60, ArrowLeft: 67, ArrowUp: 54, ArrowRight: 69, ArrowDown: 68, Enter: 40, Backspace: 13 });

  /* ---------- used by studio.js and ui.js ---------- */
  function show(i) {
    if (i === mode) return; if (mode === 0) { game.sound(false); game.release(); } const was = mode; mode = i; if (i < 0) ui = {}; dirty = true; io = "";
    if (i < 1) { game.demo = i < 0; if (was !== i) { game.reset(); if (i < 0) game.on = true; } if (i === 0) paintGame(); }
    B.screen.material.map = i > 0 ? B.text : B.game;
  }
  function key(e, down) {
    if (mode < 0 || e.ctrlKey || e.metaKey || e.altKey) return false; const tag = e.target?.tagName; if (tag === "INPUT" || (tag === "BUTTON" || tag === "A") && (e.key === "Enter" || e.key === " ")) return false;
    B.press(spot[e.key] ?? spot[e.key?.toLowerCase?.()], down); const used = mode === 0 ? gameKey(e, down) : mode === 2 ? osKey(e, down) : false; if (used) e.preventDefault(); return used;
  }
  function tick(dt, t, ptr) {
    if (mode < 1) {
      if (still && mode < 0) { if (dirty && ready) { dirty = false; drawGame(t); board(); } return; }
      clock = Math.min(clock + dt, .1); let n = 0; const was = game.on; while (clock >= 1 / 60) { clock -= 1 / 60; game.tick(); n++; }
      if (mode < 0) { if (!game.on && (rest += dt) > 1.6) { rest = 0; game.start(); } } else if (was !== game.on) { paintGame(); if (!game.on) game.sound(false); }
      shown += dt; if (n && (mode === 0 ? game.on || shown > .1 || dirty : shown > .06)) { shown = 0; dirty = false; drawGame(t); board(); }
    } else if (mode === 1) {
      if (running) { due += SPEED[speed] * dt; let n = Math.min(4000, due | 0); due -= due | 0; if (n) { while (n--) cpu.clock(); dirty = true; } }
      since += dt; if (dirty && since > (speed === 2 ? .07 : .03)) { since = 0; dirty = false; B.text.redraw(drawCPU); board(); }
    } else {
      now += dt * 1000; if (vm && !vm.halted) { const end = performance.now() + 9; while (performance.now() < end) { const idle = vm.run(60000) > 0; if (idle && !woken) { woken = true; vm.type(1, "\r"); } else if (idle || vm.halted) break; } }   // the game waits for one Enter before it prints anything
      const b = blink % 1 < .6; blink += dt; if (b !== blink % 1 < .6) dirty = true; since += dt; if (dirty && since > .04) { since = 0; dirty = false; B.text.redraw(drawOS); quick(); board(); }
    }
    B.switches.forEach((s, i) => { const v = mode === 1 && cpu.sw >> 15 - i & 1 ? -1 : 1; s.position.z += (B.swz + v * .006 - s.position.z) * Math.min(1, dt * 18); });
    if (ptr) { B.mouse.position.x += (B.mx + ptr.x * .035 - B.mouse.position.x) * Math.min(1, dt * 10); B.mouse.position.z += (B.mz - ptr.y * .03 - B.mouse.position.z) * Math.min(1, dt * 10); }
  }
  return { show, key, tick, controls: i => { ui = {}; return el("div", { className: "ctl" }, ...[gameUI, cpuUI, osUI][i]()); }, click() { if (mode === 0 && !game.on) begin(); else toStage(); }, flip(i) { if (mode === 1) { flip(i); ui.bits?.(); return true; } return false; }, debug: { game, get cpu() { return cpu; }, get vm() { return vm; }, get lines() { return lines; } } };
};
