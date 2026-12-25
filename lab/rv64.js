/* A small RISC-V computer (RV64GC) for the browser: CPU, Sv39 paging, timer,
   interrupt controller, three serial ports and one disk, laid out like QEMU's
   "virt" machine. It is enough to boot the ECE 391 kernel unchanged.

   64-bit values are kept as two 32-bit halves (lo, hi). Every address this
   kernel uses is below 4 GB, so addresses are plain unsigned numbers. */
((root, make) => { if (typeof module === "object") module.exports = make(); else root.RV64 = make(); })(this, () => {
  "use strict";
  const RAM = 0x80000000, TRAP = { trap: true }, T32 = 4294967296;

  /* ---------- 16-bit instructions are expanded to their 32-bit form ---------- */
  const I = (op, rd, f3, rs1, imm) => (imm << 20 | rs1 << 15 | f3 << 12 | rd << 7 | op) | 0;
  const RR = (op, rd, f3, rs1, rs2, f7) => (f7 << 25 | rs2 << 20 | rs1 << 15 | f3 << 12 | rd << 7 | op) | 0;
  const ST = (op, f3, rs1, rs2, imm) => ((imm >> 5 & 127) << 25 | rs2 << 20 | rs1 << 15 | f3 << 12 | (imm & 31) << 7 | op) | 0;
  const BR = (f3, rs1, imm) => ((imm >> 12 & 1) << 31 | (imm >> 5 & 63) << 25 | rs1 << 15 | f3 << 12 | (imm >> 1 & 15) << 8 | (imm >> 11 & 1) << 7 | 0x63) | 0;
  const JAL = (rd, imm) => ((imm >> 20 & 1) << 31 | (imm >> 1 & 1023) << 21 | (imm >> 11 & 1) << 20 | (imm >> 12 & 255) << 12 | rd << 7 | 0x6f) | 0;
  function expand(w) {
    const f3 = w >> 13, rd = w >> 7 & 31, r2 = w >> 2 & 31, a = (w >> 7 & 7) + 8, b = (w >> 2 & 7) + 8, s6 = (w >> 12 & 1) * -32 + r2;
    const lw = (w >> 10 & 7) << 3 | (w >> 6 & 1) << 2 | (w >> 5 & 1) << 6, ldi = (w >> 10 & 7) << 3 | (w >> 5 & 3) << 6;
    switch ((w & 3) << 3 | f3) {
      case 0: { const n = (w >> 11 & 3) << 4 | (w >> 7 & 15) << 6 | (w >> 6 & 1) << 2 | (w >> 5 & 1) << 3; return n ? I(0x13, b, 0, 2, n) : 0; }
      case 1: return I(0x07, b, 3, a, ldi);
      case 2: return I(0x03, b, 2, a, lw);
      case 3: return I(0x03, b, 3, a, ldi);
      case 5: return ST(0x27, 3, a, b, ldi);
      case 6: return ST(0x23, 2, a, b, lw);
      case 7: return ST(0x23, 3, a, b, ldi);
      case 8: return I(0x13, rd, 0, rd, s6);
      case 9: return rd ? I(0x1b, rd, 0, rd, s6) : 0;
      case 10: return I(0x13, rd, 0, 0, s6);
      case 11: if (rd === 2) { const n = (w >> 12 & 1) * -512 + ((w >> 6 & 1) << 4 | (w >> 5 & 1) << 6 | (w >> 3 & 3) << 7 | (w >> 2 & 1) << 5); return n ? I(0x13, 2, 0, 2, n) : 0; }
        return s6 ? (s6 << 12 | rd << 7 | 0x37) | 0 : 0;
      case 12: { const k = w >> 10 & 3, sh = (w >> 12 & 1) << 5 | r2;
        if (k === 0) return I(0x13, a, 5, a, sh); if (k === 1) return I(0x13, a, 5, a, sh | 1024); if (k === 2) return I(0x13, a, 7, a, s6);
        const q = w >> 5 & 3; if (w >> 12 & 1) return q > 1 ? 0 : RR(0x3b, a, 0, a, b, q ? 0 : 32); return RR(0x33, a, [0, 4, 6, 7][q], a, b, q ? 0 : 32); }
      case 13: return JAL(0, (w >> 12 & 1) * -2048 + ((w >> 11 & 1) << 4 | (w >> 9 & 3) << 8 | (w >> 8 & 1) << 10 | (w >> 7 & 1) << 6 | (w >> 6 & 1) << 7 | (w >> 3 & 7) << 1 | (w >> 2 & 1) << 5));
      case 14: case 15: return BR(f3 & 1, a, (w >> 12 & 1) * -256 + ((w >> 10 & 3) << 3 | (w >> 5 & 3) << 6 | (w >> 3 & 3) << 1 | (w >> 2 & 1) << 5));
      case 16: return I(0x13, rd, 1, rd, (w >> 12 & 1) << 5 | r2);
      case 17: return I(0x07, rd, 3, 2, (w >> 12 & 1) << 5 | (w >> 5 & 3) << 3 | (w >> 2 & 7) << 6);
      case 18: return rd ? I(0x03, rd, 2, 2, (w >> 12 & 1) << 5 | (w >> 4 & 7) << 2 | (w >> 2 & 3) << 6) : 0;
      case 19: return rd ? I(0x03, rd, 3, 2, (w >> 12 & 1) << 5 | (w >> 5 & 3) << 3 | (w >> 2 & 7) << 6) : 0;
      case 20: if (!(w >> 12 & 1)) return r2 ? RR(0x33, rd, 0, 0, r2, 0) : rd ? I(0x67, 0, 0, rd, 0) : 0; return r2 ? RR(0x33, rd, 0, rd, r2, 0) : rd ? I(0x67, 1, 0, rd, 0) : 0x00100073;
      case 21: return ST(0x27, 3, 2, r2, (w >> 10 & 7) << 3 | (w >> 7 & 7) << 6);
      case 22: return ST(0x23, 2, 2, r2, (w >> 9 & 15) << 2 | (w >> 7 & 3) << 6);
      case 23: return ST(0x23, 3, 2, r2, (w >> 10 & 7) << 3 | (w >> 7 & 7) << 6);
    }
    return 0;
  }

  return function machine({ kernel, disk, ram = 8 << 20, clock, output }) {
    const buf = new ArrayBuffer(ram), u8 = new Uint8Array(buf), u16 = new Uint16Array(buf), i32 = new Int32Array(buf);
    u8.set(kernel);
    const L = new Int32Array(32), H = new Int32Array(32), fb = new ArrayBuffer(256), FD = new Float64Array(fb), FI = new Int32Array(fb), FF = new Float32Array(fb), cache = new Int32Array(65536);
    const cl = new Int32Array(4096), ch = new Int32Array(4096); // CSRs
    let pc = RAM, npc = 0, priv = 3, rl = 0, rh = 0, brk = false, hold = false, count = 0, halted = null, resLo = -1, idle = false;
    cl[0x301] = 0x14112d; ch[0x301] = 2 << 30; cl[0x300] = 0; ch[0x300] = 10;

    /* ---------- time: 10 MHz, as on QEMU ---------- */
    let tOff = 0, tCmp = Infinity; const mtime = () => Math.floor(clock() * 1e4) + tOff;

    /* ---------- devices ---------- */
    const uart = [0, 1, 2].map(n => ({ n, rx: [], ier: 0, lcr: 0, dll: 0, dlm: 0, mcr: 0, scr: 0 }));
    const uIrq = u => (u.ier & 1 && u.rx.length) || u.ier & 2 ? 1 : 0;
    function uRead(u, r) {
      const dl = u.lcr & 128;
      switch (r) { case 0: return dl ? u.dll : u.rx.length ? u.rx.shift() : 0; case 1: return dl ? u.dlm : u.ier; case 2: return u.ier & 1 && u.rx.length ? 4 : u.ier & 2 ? 2 : 1; case 3: return u.lcr; case 4: return u.mcr; case 5: return 0x60 | (u.rx.length ? 1 : 0); case 6: return 0xb0; default: return u.scr; }
    }
    function uWrite(u, r, v) {
      const dl = u.lcr & 128; brk = true;
      if (r === 0) dl ? u.dll = v : output(u.n, v); else if (r === 1) dl ? u.dlm = v : u.ier = v & 15; else if (r === 3) u.lcr = v; else if (r === 4) u.mcr = v; else if (r === 7) u.scr = v;
    }
    const vb = { sel: 0, dsel: 0, status: 0, num: 0, ready: 0, desc: 0, avail: 0, used: 0, last: 0, isr: 0 }, sectors = disk.length >> 9;
    function vRead(slot, o) {
      if (o === 0) return 0x74726976; if (o === 4) return 2; if (o === 12) return 0x554d4551; if (slot !== 7) return 0;
      switch (o) { case 8: return 2; case 0x10: return vb.dsel === 0 ? 1 << 28 | 1 << 6 | 1 << 9 : vb.dsel === 1 ? 1 | 1 << 8 : 0; case 0x34: return 1024; case 0x44: return vb.ready; case 0x60: return vb.isr; case 0x70: return vb.status; case 0x100: return sectors; case 0x114: return 512; }
      return 0;
    }
    function vWrite(slot, o, v) {
      if (slot !== 7) return; brk = true;
      switch (o) {
        case 0x14: vb.dsel = v; break; case 0x38: vb.num = v; break; case 0x44: vb.ready = v & 1; if (v) vb.live = true; break; case 0x64: vb.isr &= ~v; break;
        case 0x70: vb.status = v; if (!v) Object.assign(vb, { ready: 0, live: false, last: 0, isr: 0 }); break;
        case 0x80: vb.desc = v >>> 0; break; case 0x90: vb.avail = v >>> 0; break; case 0xa0: vb.used = v >>> 0; break; case 0x50: serve(); break;
      }
    }
    const P = a => (a >>> 0) - RAM, r32 = a => i32[P(a) >> 2], r16 = a => u16[P(a) >> 1];
    // Like QEMU, requests are served once the queue has been set up, whatever its ready bit says later.
    function serve() {
      while (vb.live && vb.last !== r16(vb.avail + 2)) {
        const head = r16(vb.avail + 4 + 2 * (vb.last % vb.num)), chain = []; let tab = vb.desc, i = head;
        for (let guard = 0; guard < 32; guard++) { const d = tab + 16 * i, f = r16(d + 12); if (f & 4) { tab = r32(d) >>> 0; i = 0; continue; } chain.push([r32(d) >>> 0, r32(d + 8), f]); if (!(f & 1)) break; i = r16(d + 14); }
        const [h] = chain[0], type = r32(h), st = chain[chain.length - 1]; let at = (r32(h + 8) >>> 0) * 512, done = 1, ok = 0;
        for (const [a, n] of chain.slice(1, -1)) { if (at + n > disk.length) { ok = 1; break; } if (type === 0) { u8.set(disk.subarray(at, at + n), P(a)); done += n; } else if (type === 1) disk.set(u8.subarray(P(a), P(a) + n), at); else ok = 2; at += n; }
        u8[P(st[0])] = ok; const slot = vb.used + 4 + 8 * (vb.last % vb.num); i32[P(slot) >> 2] = head; i32[P(slot + 4) >> 2] = done; vb.last = vb.last + 1 & 65535; u16[P(vb.used + 2) >> 1] = vb.last; vb.isr |= 1;
      }
    }
    const prio = new Uint8Array(1024), en = [0, 0], thr = [0, 0]; let busy = 0;
    const lines = () => (vb.isr ? 1 << 8 : 0) | uIrq(uart[0]) << 10 | uIrq(uart[1]) << 11 | uIrq(uart[2]) << 12;
    function best(c) { let p = lines() & ~busy & en[c], b = 0; for (let i = 1; p >> i; i++) if (p >> i & 1 && prio[i] > thr[c] && prio[i] > (b ? prio[b] : 0)) b = i; return b; }
    function ioRead(a, n) {
      if (a >= 0x10000000 && a < 0x10000300) return uRead(uart[a >> 8 & 3], a & 7);
      if (a >= 0x10001000 && a < 0x10009000) return vRead((a >> 12 & 15) - 1, a & 0xfff);
      if (a === 0x0200bff8) { const t = mtime(); if (n === 8) rh = Math.floor(t / T32) | 0; return t % T32 | 0; }
      if (a === 0x0200bffc) return Math.floor(mtime() / T32) | 0;
      if (a === 0x02004000) { const t = Math.min(tCmp, 2 ** 53); if (n === 8) rh = Math.floor(t / T32) | 0; return t % T32 | 0; }
      if (a >= 0x0c000000 && a < 0x0c001000) return prio[a >> 2 & 1023];
      if (a === 0x0c001000) return lines() & ~busy;
      if (a === 0x0c002000 || a === 0x0c002080) return en[a >> 7 & 1];
      if ((a & ~0x1004) === 0x0c200000) { const c = a >> 12 & 1; if (!(a & 4)) return thr[c]; const i = best(c); if (i) busy |= 1 << i; brk = true; return i; }
      return 0;
    }
    function ioWrite(a, v, hi, n) {
      if (a >= 0x10000000 && a < 0x10000300) return uWrite(uart[a >> 8 & 3], a & 7, v & 255);
      if (a >= 0x10001000 && a < 0x10009000) return vWrite((a >> 12 & 15) - 1, a & 0xfff, v);
      if (a >= 0x0c000000 && a < 0x0c001000) { prio[a >> 2 & 1023] = v; brk = true; return; }
      if (a === 0x0c002000 || a === 0x0c002080) { en[a >> 7 & 1] = v; brk = true; return; }
      if ((a & ~0x1004) === 0x0c200000) { if (a & 4) busy &= ~(1 << v); else thr[a >> 12 & 1] = v; brk = true; return; }
      const big = (hi >>> 0) * T32 + (v >>> 0);
      if (a === 0x0200bff8 && n === 8) { tOff += big - mtime(); brk = true; } else if (a === 0x02004000 && n === 8) { tCmp = big; brk = true; }
      else if (a === 0x100000) { halted = v === 0x5555 ? "ok" : "failed"; brk = true; }
    }

    /* ---------- address translation with a small TLB per access type ---------- */
    const tag = [0, 1, 2].map(() => new Int32Array(1024).fill(-1)), page = [0, 1, 2].map(() => new Int32Array(1024)), [, tR, tW] = tag, [, pR, pW] = page;
    let fv = -1, fp = 0; const flush = () => { fv = -1; tag.forEach(t => t.fill(-1)); };
    function fault(kind, lo, hi) { raise([12, 13, 15][kind], lo, hi); }
    function walk(lo, hi, kind) { // returns a physical address
      const mode = ch[0x180] >>> 28; let p = priv; if (kind && cl[0x300] >> 17 & 1) p = cl[0x300] >> 11 & 3;
      if (p === 3 || !mode) return lo >>> 0;
      if (hi) fault(kind, lo, hi);
      let t = (cl[0x180] & 0xfffff) * 4096;
      for (let lv = 2; lv >= 0; lv--) {
        const sh = 12 + 9 * lv, at = t + (lo >>> sh & 511) * 8; if (at < RAM || at >= RAM + ram) fault(kind, lo, hi);
        const e = i32[at - RAM >> 2]; if (!(e & 1) || (e & 6) === 4) fault(kind, lo, hi);
        const ppn = e >>> 10 & 0xfffff; if (!(e & 14)) { t = ppn * 4096; continue; }
        const usr = e & 16, sum = cl[0x300] >> 18 & 1, mxr = cl[0x300] >> 19 & 1;
        if (p === 0 ? !usr : usr && (kind === 0 || !sum)) fault(kind, lo, hi);
        if (kind === 0 ? !(e & 8) : kind === 1 ? !(e & 2 || mxr && e & 8) : !(e & 4)) fault(kind, lo, hi);
        const m = 2 ** sh; if (ppn * 4096 % m) fault(kind, lo, hi);
        i32[at - RAM >> 2] = e | 64 | (kind === 2 ? 128 : 0);
        return ppn * 4096 + (lo >>> 0) % m;
      }
      fault(kind, lo, hi);
    }
    function look(lo, hi, kind) { const a = walk(lo, hi, kind), o = a - RAM; if (o >= 0 && o < ram && !hi) { const v = lo >>> 12, k = v & 1023; tag[kind][k] = v; page[kind][k] = o & ~4095; } return a; }
    function load(lo, hi, n) { // sets rl/rh, zero-extended; the slow path covers misses, devices and unaligned access
      if (hi === 0 && (lo & n - 1) === 0) { const v = lo >>> 12, k = v & 1023; if (tR[k] === v) { const p = pR[k] + (lo & 4095); rh = 0; if (n === 4) rl = i32[p >> 2]; else if (n === 8) { rl = i32[p >> 2]; rh = i32[(p >> 2) + 1]; } else rl = n === 1 ? u8[p] : u16[p >> 1]; return; } }
      if (lo & n - 1) { let a = 0, b = 0; for (let i = 0; i < n; i++) { load(lo + i | 0, hi, 1); if (i < 4) a |= rl << 8 * i; else b |= rl << 8 * i - 32; } rl = a; rh = b; return; }
      const a = look(lo, hi, 1), o = a - RAM; rh = 0;
      if (o >= 0 && o < ram) { if (n === 8) { rl = i32[o >> 2]; rh = i32[(o >> 2) + 1]; } else rl = n === 4 ? i32[o >> 2] : n === 2 ? u16[o >> 1] : u8[o]; } else if (o >= 0 || a < 0x100000) raise(5, lo, hi); else rl = ioRead(a, n);
    }
    function store(lo, hi, n, v, w) {
      if (hi === 0 && (lo & n - 1) === 0) { const q = lo >>> 12, k = q & 1023; if (tW[k] === q) { const p = pW[k] + (lo & 4095); if (n === 4) i32[p >> 2] = v; else if (n === 8) { i32[p >> 2] = v; i32[(p >> 2) + 1] = w; } else if (n === 1) u8[p] = v; else u16[p >> 1] = v; return; } }
      if (lo & n - 1) { for (let i = 0; i < n; i++) store(lo + i | 0, hi, 1, (i < 4 ? v >> 8 * i : w >> 8 * i - 32) & 255, 0); return; }
      const a = look(lo, hi, 2), o = a - RAM;
      if (o >= 0 && o < ram) { if (n === 8) { i32[o >> 2] = v; i32[(o >> 2) + 1] = w; } else if (n === 4) i32[o >> 2] = v; else if (n === 2) u16[o >> 1] = v; else u8[o] = v; } else if (o >= 0 || a < 0x100000) raise(7, lo, hi); else ioWrite(a, v, w, n);
    }

    /* ---------- traps and CSRs ---------- */
    function enter(cause, intr, lo, hi) {
      const s = priv < 3 && (cl[intr ? 0x303 : 0x302] >> cause & 1), b = s ? 0x100 : 0x300, st = cl[0x300];
      cl[b + 0x41] = pc; ch[b + 0x41] = 0; cl[b + 0x42] = cause; ch[b + 0x42] = intr ? 1 << 31 : 0; cl[b + 0x43] = lo; ch[b + 0x43] = hi;
      if (s) { cl[0x300] = st & ~0x122 | (st & 2) << 4 | (priv & 1) << 8; priv = 1; } else { cl[0x300] = st & ~0x1888 | (st & 8) << 4 | priv << 11; priv = 3; }
      pc = (cl[b + 5] & ~3) >>> 0; if (intr && cl[b + 5] & 1) pc += 4 * cause; flush(); brk = true;
    }
    function raise(cause, lo = 0, hi = 0) { enter(cause, false, lo, hi); throw TRAP; }
    const ill = w => raise(2, w, 0);
    function pending() { let p = cl[0x344] & 0x222; if (mtime() >= tCmp) p |= 128; if (best(1)) p |= 512; if (best(0)) p |= 2048; return p; }
    function interrupt() {
      const p = pending() & cl[0x304]; if (!p) return;
      const st = cl[0x300], m = p & ~cl[0x303], s = p & cl[0x303], go = m && (priv < 3 || st & 8) ? m : s && (priv < 1 || priv === 1 && st & 2) ? s : 0;
      if (go) { for (const c of [11, 3, 7, 9, 1, 5]) if (go >> c & 1) return enter(c, true, 0, 0); }
    }
    const SST = 0x800de762 | 0;
    function csrR(n) {
      if ((n >> 8 & 3) > priv) return false; rh = 0;
      switch (n) {
        case 0x100: rl = cl[0x300] & SST; rh = ch[0x300] & 3; return true; case 0x104: rl = cl[0x304] & cl[0x303]; return true; case 0x144: rl = pending() & cl[0x303]; return true; case 0x344: rl = pending(); return true;
        case 0xc00: case 0xc02: case 0xb00: case 0xb02: rl = count % T32 | 0; rh = Math.floor(count / T32); return true; case 0xc01: { const t = mtime(); rl = t % T32 | 0; rh = Math.floor(t / T32); return true; }
        case 1: rl = cl[3] & 31; return true; case 2: rl = cl[3] >> 5 & 7; return true;
      }
      rl = cl[n]; rh = ch[n]; return true;
    }
    function csrW(n, lo, hi) {
      if (n === 0x141) { cl[n] = lo; ch[n] = hi; hold = true; return; } brk = true;
      switch (n) {
        case 0x100: cl[0x300] = cl[0x300] & ~SST | lo & SST; hold = false; flush(); return; case 0x300: cl[0x300] = lo & 0x7e79aa; flush(); return;
        case 0x104: cl[0x304] = cl[0x304] & ~cl[0x303] | lo & cl[0x303]; return; case 0x144: cl[0x344] = cl[0x344] & ~2 | lo & 2 & cl[0x303]; return; case 0x344: cl[0x344] = lo & 0x222; return;
        case 1: cl[3] = cl[3] & ~31 | lo & 31; return; case 2: cl[3] = cl[3] & 31 | (lo & 7) << 5; return; case 3: cl[3] = lo & 255; return;
        case 0x180: if (hi >>> 28 && hi >>> 28 !== 8) return; cl[n] = lo; ch[n] = hi; flush(); return; case 0x301: return;
      }
      cl[n] = lo; ch[n] = hi;
    }

    /* ---------- 64-bit helpers ---------- */
    const big = (lo, hi) => BigInt.asIntN(64, BigInt(hi) << 32n | BigInt(lo >>> 0)), ubig = (lo, hi) => BigInt(hi >>> 0) << 32n | BigInt(lo >>> 0);
    const setBig = v => { rl = Number(BigInt.asIntN(32, v)); rh = Number(BigInt.asIntN(32, v >> 32n)); };
    function mul(al, ah, bl, bh) { const a0 = al & 65535, a1 = al >>> 16, b0 = bl & 65535, b1 = bl >>> 16, x = a0 * b0, y = a1 * b0 + (x >>> 16), z = a0 * b1 + (y % 65536); rl = Math.imul(al, bl); rh = a1 * b1 + Math.floor(y / 65536) + Math.floor(z / 65536) + Math.imul(al, bh) + Math.imul(ah, bl) | 0; }
    function div(f, al, ah, bl, bh) {
      const zero = !(bl | bh); if (f & 1) { if (zero) { if (f & 2) { rl = al; rh = ah; } else rl = rh = -1; return; } if (!ah && !bh) { const a = al >>> 0, b = bl >>> 0; rh = 0; rl = f & 2 ? a % b : a / b >>> 0; return; } const a = ubig(al, ah), b = ubig(bl, bh); return setBig(f & 2 ? a % b : a / b); }
      if (zero) { if (f & 2) { rl = al; rh = ah; } else rl = rh = -1; return; } if (ah === al >> 31 && bh === bl >> 31 && al !== -2147483648) { rl = f & 2 ? al % bl : al / bl | 0; rh = rl >> 31; return; } const a = big(al, ah), b = big(bl, bh); setBig(f & 2 ? a % b : a / b);
    }
    const round = (v, rm) => { if (rm === 7) rm = cl[3] >> 5; if (rm === 1) return Math.trunc(v); if (rm === 2) return Math.floor(v); if (rm === 3) return Math.ceil(v); const r = Math.round(v); return rm === 4 ? Math.sign(v) * Math.round(Math.abs(v)) : Math.abs(v % 1) === .5 && r % 2 ? r - 1 : r; };
    function toInt(v, k) { // k: 0 w, 1 wu, 2 l, 3 lu
      if (k < 2) { const lo = k ? 0 : -2147483648, hi = k ? 4294967295 : 2147483647; rl = (v !== v ? hi : v < lo ? lo : v > hi ? hi : v) | 0; rh = rl >> 31; return; }
      const lo = k === 3 ? 0 : -(2 ** 63), hi = k === 3 ? 2 ** 64 : 2 ** 63; if (v !== v || v >= hi) { rl = -1; rh = k === 3 ? -1 : 2147483647; return; } if (v < lo) v = lo; const h = Math.floor(v / T32); rl = v - h * T32 | 0; rh = h | 0;
    }
    const setD = (d, v) => { FD[d] = v; }, setS = (d, v) => { FF[2 * d] = v; FI[2 * d + 1] = -1; }, getS = s => FI[2 * s + 1] === -1 ? FF[2 * s] : NaN;
    function fclass(v, sub) { if (v !== v) return 512; const n = v < 0 || Object.is(v, -0); if (Math.abs(v) === Infinity) return n ? 1 : 128; if (v === 0) return n ? 8 : 16; return Math.abs(v) < sub ? n ? 4 : 32 : n ? 2 : 64; }

    /* ---------- floating point ---------- */
    function fp53(w) {
      const f7 = w >>> 25, dbl = f7 & 1, d = w >>> 7 & 31, a = w >>> 15 & 31, b = w >>> 20 & 31, rm = w >>> 12 & 7, x = dbl ? FD[a] : getS(a), y = dbl ? FD[b] : getS(b), put = dbl ? setD : setS, wr = () => { if (d) { L[d] = rl; H[d] = rh; } };
      switch (f7 >> 2) {
        case 0: return put(d, x + y); case 1: return put(d, x - y); case 2: return put(d, x * y); case 3: return put(d, x / y); case 11: return put(d, Math.sqrt(x));
        case 4: { const i = dbl ? 2 * a + 1 : 2 * a, j = dbl ? 2 * b + 1 : 2 * b, s = rm === 0 ? FI[j] : rm === 1 ? ~FI[j] : FI[i] ^ FI[j], top = FI[i] & 0x7fffffff | s & 1 << 31, lo = FI[2 * a]; if (dbl) { FI[2 * d] = lo; FI[2 * d + 1] = top; } else { FI[2 * d] = top; FI[2 * d + 1] = -1; } return; }
        case 5: return put(d, x !== x ? y : y !== y ? x : rm ? Math.max(x, y) : Math.min(x, y));
        case 8: return dbl ? setD(d, getS(a)) : setS(d, FD[a]);
        case 20: rl = (rm === 2 ? x === y : rm === 1 ? x < y : x <= y) ? 1 : 0; rh = 0; return wr();
        case 24: toInt(round(x, rm), b & 3); return wr();
        case 26: { const lo = L[a], hi = H[a], k = b & 3; return put(d, k === 0 ? lo : k === 1 ? lo >>> 0 : k === 2 ? hi * T32 + (lo >>> 0) : (hi >>> 0) * T32 + (lo >>> 0)); }
        case 28: if (rm === 1) { rl = fclass(x, dbl ? 2 ** -1022 : 2 ** -126); rh = 0; } else { rl = FI[2 * a]; rh = dbl ? FI[2 * a + 1] : rl >> 31; } return wr();
        case 30: FI[2 * d] = L[a]; FI[2 * d + 1] = dbl ? H[a] : -1; return;
      }
      ill(w);
    }

    /* ---------- the interpreter ---------- */
    function steps(n) {
      while (n-- > 0) {
        const v = pc >>> 12; if (v !== fv) { const a = look(pc | 0, 0, 0) - RAM; if (a < 0 || a >= ram) raise(1, pc | 0, 0); fv = v; fp = a & ~4095; }
        const at = fp + (pc & 4095) >> 1; let w = u16[at];
        if ((w & 3) !== 3) { let e = cache[w]; if (!e) { e = expand(w); if (!e) ill(w); cache[w] = e; } w = e; npc = pc + 2; }
        else { if ((pc & 4095) === 4094) { const a = look(pc + 2 | 0, 0, 0) - RAM; if (a < 0 || a >= ram) raise(1, pc + 2 | 0, 0); w |= u16[a >> 1] << 16; } else w |= u16[at + 1] << 16; npc = pc + 4; }
        const d = w >>> 7 & 31, f3 = w >>> 12 & 7, a = w >>> 15 & 31, b = w >>> 20 & 31, al = L[a], ah = H[a]; let lo = 0, hi = 0;
        switch (w >>> 2 & 31) {
          case 0: { // loads
            const im = w >> 20, t = al + im | 0, c = (t >>> 0) < (al >>> 0) ? 1 : 0, th = ah + (im >> 31) + c | 0;
            switch (f3) { case 0: load(t, th, 1); lo = rl << 24 >> 24; hi = lo >> 31; break; case 1: load(t, th, 2); lo = rl << 16 >> 16; hi = lo >> 31; break; case 2: load(t, th, 4); lo = rl; hi = lo >> 31; break; case 3: load(t, th, 8); lo = rl; hi = rh; break; case 4: load(t, th, 1); lo = rl; break; case 5: load(t, th, 2); lo = rl; break; case 6: load(t, th, 4); lo = rl; break; default: ill(w); }
            break; }
          case 8: { // stores
            const im = (w >> 25) << 5 | d, t = al + im | 0, c = (t >>> 0) < (al >>> 0) ? 1 : 0; if (f3 > 3) ill(w); store(t, ah + (im >> 31) + c | 0, 1 << f3, L[b], H[b]); pc = npc; if (brk) return; continue; }
          case 4: { // register and immediate
            const im = w >> 20, ih = im >> 31;
            switch (f3) {
              case 0: lo = al + im | 0; hi = ah + ih + ((lo >>> 0) < (al >>> 0) ? 1 : 0) | 0; break;
              case 1: { const s = im & 63; if (s === 0) { lo = al; hi = ah; } else if (s < 32) { lo = al << s; hi = ah << s | al >>> 32 - s; } else hi = al << s - 32; break; }
              case 2: lo = ah < ih || ah === ih && (al >>> 0) < (im >>> 0) ? 1 : 0; break; case 3: lo = (ah >>> 0) < (ih >>> 0) || ah === ih && (al >>> 0) < (im >>> 0) ? 1 : 0; break;
              case 4: lo = al ^ im; hi = ah ^ ih; break; case 6: lo = al | im; hi = ah | ih; break; case 7: lo = al & im; hi = ah & ih; break;
              case 5: { const s = im & 63; if (im & 1024) { if (s === 0) { lo = al; hi = ah; } else if (s < 32) { lo = al >>> s | ah << 32 - s; hi = ah >> s; } else { lo = ah >> s - 32; hi = ah >> 31; } } else if (s === 0) { lo = al; hi = ah; } else if (s < 32) { lo = al >>> s | ah << 32 - s; hi = ah >>> s; } else lo = ah >>> s - 32; }
            } break; }
          case 12: { // register and register
            const bl = L[b], bh = H[b], f7 = w >>> 25;
            if (f7 === 1) { switch (f3) { case 0: mul(al, ah, bl, bh); break; case 1: setBig(big(al, ah) * big(bl, bh) >> 64n); break; case 2: setBig(big(al, ah) * ubig(bl, bh) >> 64n); break; case 3: setBig(ubig(al, ah) * ubig(bl, bh) >> 64n); break; default: div(f3, al, ah, bl, bh); } lo = rl; hi = rh; break; }
            const s = bl & 63;
            switch (f3) {
              case 0: if (f7) { lo = al - bl | 0; hi = ah - bh - ((al >>> 0) < (bl >>> 0) ? 1 : 0) | 0; } else { lo = al + bl | 0; hi = ah + bh + ((lo >>> 0) < (al >>> 0) ? 1 : 0) | 0; } break;
              case 1: if (s === 0) { lo = al; hi = ah; } else if (s < 32) { lo = al << s; hi = ah << s | al >>> 32 - s; } else hi = al << s - 32; break;
              case 2: lo = ah < bh || ah === bh && (al >>> 0) < (bl >>> 0) ? 1 : 0; break; case 3: lo = (ah >>> 0) < (bh >>> 0) || ah === bh && (al >>> 0) < (bl >>> 0) ? 1 : 0; break;
              case 4: lo = al ^ bl; hi = ah ^ bh; break; case 6: lo = al | bl; hi = ah | bh; break; case 7: lo = al & bl; hi = ah & bh; break;
              case 5: if (s === 0) { lo = al; hi = ah; } else if (s < 32) { lo = al >>> s | ah << 32 - s; hi = f7 ? ah >> s : ah >>> s; } else if (f7) { lo = ah >> s - 32; hi = ah >> 31; } else lo = ah >>> s - 32;
            } break; }
          case 6: { const im = w >> 20; lo = f3 === 0 ? al + im | 0 : f3 === 1 ? al << (im & 31) : f3 === 5 ? im & 1024 ? al >> (im & 31) : al >>> (im & 31) : ill(w); lo |= 0; hi = lo >> 31; break; }
          case 14: { const bl = L[b], f7 = w >>> 25, s = bl & 31;
            if (f7 === 1) switch (f3) { case 0: lo = Math.imul(al, bl); break; case 4: lo = bl ? al / bl | 0 : -1; break; case 5: lo = bl ? (al >>> 0) / (bl >>> 0) | 0 : -1; break; case 6: lo = bl ? al % bl | 0 : al; break; case 7: lo = bl ? (al >>> 0) % (bl >>> 0) | 0 : al; break; default: ill(w); }
            else lo = f3 === 0 ? f7 ? al - bl | 0 : al + bl | 0 : f3 === 1 ? al << s : f3 === 5 ? f7 ? al >> s : al >>> s | 0 : ill(w); hi = lo >> 31; break; }
          case 13: lo = w & ~4095; hi = lo >> 31; break;
          case 5: { const im = w & ~4095; lo = pc + im | 0; hi = 0; break; }
          case 24: { const bl = L[b], bh = H[b]; let y; switch (f3) { case 0: y = al === bl && ah === bh; break; case 1: y = al !== bl || ah !== bh; break; case 4: y = ah < bh || ah === bh && (al >>> 0) < (bl >>> 0); break; case 5: y = !(ah < bh || ah === bh && (al >>> 0) < (bl >>> 0)); break; case 6: y = (ah >>> 0) < (bh >>> 0) || ah === bh && (al >>> 0) < (bl >>> 0); break; case 7: y = !((ah >>> 0) < (bh >>> 0) || ah === bh && (al >>> 0) < (bl >>> 0)); break; default: ill(w); }
            pc = y ? pc + ((w >> 31) << 12 | (w >>> 7 & 1) << 11 | (w >>> 25 & 63) << 5 | (w >>> 8 & 15) << 1) >>> 0 : npc; continue; }
          case 27: if (d) { L[d] = npc; H[d] = 0; } pc = pc + ((w >> 31) << 20 | (w >>> 12 & 255) << 12 | (w >>> 20 & 1) << 11 | (w >>> 21 & 1023) << 1) >>> 0; continue;
          case 25: { const t = al + (w >> 20) & ~1; if (d) { L[d] = npc; H[d] = 0; } pc = t >>> 0; continue; }
          case 3: if (f3 === 1) flush(); pc = npc; continue;
          case 11: { // atomics
            const n = f3 === 2 ? 4 : f3 === 3 ? 8 : ill(w), op = w >>> 27, bl = L[b], bh = H[b];
            if (op === 3) { if (resLo === al) { store(al, ah, n, bl, bh); lo = 0; } else lo = 1; resLo = -1; break; }
            load(al, ah, n); let ol = rl, oh = n === 4 ? rl >> 31 : rh; lo = ol; hi = oh; if (op === 2) { resLo = al; break; }
            let xl = bl, xh = n === 4 ? bl >> 31 : bh; const lt = oh < xh || oh === xh && (ol >>> 0) < (xl >>> 0), ltu = (oh >>> 0) < (xh >>> 0) || oh === xh && (ol >>> 0) < (xl >>> 0);
            switch (op) { case 1: break; case 0: { const q = ol + xl | 0; xh = oh + xh + ((q >>> 0) < (ol >>> 0) ? 1 : 0) | 0; xl = q; break; } case 4: xl ^= ol; xh ^= oh; break; case 12: xl &= ol; xh &= oh; break; case 8: xl |= ol; xh |= oh; break; case 16: if (lt) { xl = ol; xh = oh; } break; case 20: if (!lt) { xl = ol; xh = oh; } break; case 24: if (ltu) { xl = ol; xh = oh; } break; case 28: if (!ltu) { xl = ol; xh = oh; } break; default: ill(w); }
            store(al, ah, n, xl, xh); break; }
          case 28: { // system
            if (f3 === 0) {
              if (w === 0x73) raise(8 + priv); if (w === 0x100073) raise(3, pc | 0, 0);
              if (w === 0x10500073) { pc = npc; idle = true; return; }
              if (w === 0x10200073) { if (priv < 1) ill(w); const st = cl[0x300]; priv = st >> 8 & 1; cl[0x300] = st & ~0x122 | st >> 4 & 2 | 32; pc = cl[0x141] >>> 0; flush(); return; }
              if (w === 0x30200073) { if (priv < 3) ill(w); const st = cl[0x300], pp = st >> 11 & 3; priv = pp; cl[0x300] = st & ~0x1888 & (pp < 3 ? ~0x20000 : -1) | st >> 4 & 8 | 128; pc = cl[0x341] >>> 0; flush(); return; }
              if (w >>> 25 === 9) { flush(); pc = npc; continue; } ill(w);
            }
            const n = w >>> 20, k = f3 & 3, vl = f3 & 4 ? a : al, vh = f3 & 4 ? 0 : ah; if (!csrR(n)) ill(w); lo = rl; hi = rh; if (n === 0x344) rl = cl[n];
            if (k === 1) csrW(n, vl, vh); else if (a) csrW(n, k === 2 ? rl | vl : rl & ~vl, k === 2 ? rh | vh : rh & ~vh); break; }
          case 1: { const im = w >> 20, t = al + im | 0; load(t, ah + (im >> 31) + ((t >>> 0) < (al >>> 0) ? 1 : 0) | 0, 1 << f3); FI[2 * d] = rl; FI[2 * d + 1] = f3 === 2 ? -1 : rh; pc = npc; continue; }
          case 9: { const im = (w >> 25) << 5 | d, t = al + im | 0; store(t, ah + (im >> 31) + ((t >>> 0) < (al >>> 0) ? 1 : 0) | 0, 1 << f3, FI[2 * b], FI[2 * b + 1]); pc = npc; continue; }
          case 20: fp53(w); pc = npc; continue;
          case 16: case 17: case 18: case 19: { const D = w >>> 25 & 1, c = w >>> 27, g = r => D ? FD[r] : getS(r), k = w >>> 2 & 3, x = g(a) * g(b) * (k > 1 ? -1 : 1), z = g(c) * (k === 1 || k === 3 ? -1 : 1); (D ? setD : setS)(d, x + z); pc = npc; continue; }
          default: ill(w);
        }
        if (d) { L[d] = lo; H[d] = hi; } pc = npc; if (brk) return;
      }
    }

    return {
      /* Runs up to n instructions. Returns the wait in ms when the CPU is asleep, otherwise 0. */
      run(n) {
        while (n > 0 && !halted) {
          // The kernel restores sepc a moment before it masks interrupts. A timer tick right there would send it
          // back to the wrong address, so finish that restore before taking the next interrupt.
          brk = false; const c = hold ? 4 : Math.min(n, 2000); if (hold) hold = false; else interrupt(); n -= c; count += c;
          try { steps(c); } catch (e) { if (e !== TRAP) throw e; }
          if (idle) { idle = false; if (!(pending() & cl[0x304])) return Math.max(.1, Math.min(1000, (tCmp - mtime()) / 1e4)); }
        }
        return 0;
      },
      type(port, text) { for (const c of text) uart[port].rx.push(c.charCodeAt(0) & 255); },
      get halted() { return halted; }, get count() { return count; }, get pc() { return pc; }, get priv() { return priv; }, regs: { L, H, cl, ch }
    };
  };
});
