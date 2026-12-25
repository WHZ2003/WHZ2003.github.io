/* The SLC-3, the 16-bit processor from ECE 385 lab 5, one clock at a time.
   Control signals and state order follow control.sv, the datapath follows cpu.sv. */
((root, make) => { if (typeof module === "object") module.exports = make(); else root.SLC3 = make(); })(this, () => {
  "use strict";
  const RD = { mio_en: 1, mem_mem_ena: 1 }, WR = { mio_en: 1, mem_mem_ena: 1, mem_wr_ena: 1 }, ALU = { gate_alu: 1, ld_reg: 1, ld_cc: 1, sr1mux: 1 }, ADR = { sr1mux: 1, addr1mux: 1, addr2mux: 1, gate_marmux: 1, ld_mar: 1 };
  // state: [signals, what it does, next state]
  const STATE = {
    halted: [{}, "Stopped", c => c.run ? "s_18" : "halted"],
    s_18: [{ gate_pc: 1, ld_mar: 1, ld_pc: 1 }, "MAR = PC, then PC + 1", "s_33_1"],
    s_33_1: [{ ...RD, ld_mdr: 1 }, "Fetch from memory", "s_33_2"], s_33_2: [{ ...RD, ld_mdr: 1 }, "Fetch from memory", "s_33_3"], s_33_3: [{ ...RD, ld_mdr: 1 }, "Fetch from memory", "s_35"],
    s_35: [{ gate_mdr: 1, ld_ir: 1 }, "IR = MDR", "s_32"],
    s_32: [{ ld_ben: 1 }, "Decode the instruction", c => ({ 1: "s_01", 5: "s_05", 9: "s_09", 0: "s_00", 12: "s_12", 4: "s_04", 6: "s_06", 7: "s_07", 13: "pause_ir1" })[c.ir >> 12] || "s_18"],
    pause_ir1: [{ ld_led: 1 }, "Wait for Continue", c => c.cont ? "pause_ir2" : "pause_ir1"], pause_ir2: [{ ld_led: 1 }, "Wait for Continue", c => c.cont ? "pause_ir2" : "s_18"],
    s_01: [c => ({ ...ALU, sr2mux: c.ir >> 5 & 1 }), "Add", "s_18"], s_05: [c => ({ ...ALU, sr2mux: c.ir >> 5 & 1, aluk: 1 }), "And", "s_18"], s_09: [{ ...ALU, aluk: 2 }, "Not", "s_18"],
    s_00: [{}, "Take the branch?", c => c.ben ? "s_22" : "s_18"], s_22: [{ addr2mux: 2, ld_pc: 1, pcmux: 2 }, "Branch: PC + offset", "s_18"],
    s_12: [{ sr1mux: 1, aluk: 3, pcmux: 1, ld_pc: 1, gate_alu: 1, addr1mux: 1 }, "Jump to a register", "s_18"],
    s_04: [{ gate_pc: 1, drmux: 1, ld_reg: 1 }, "Save PC in R7", "s_21"], s_21: [{ addr2mux: 3, pcmux: 2, ld_pc: 1 }, "Call: PC + offset", "s_18"],
    s_06: [ADR, "Load: work out address", "s_25_1"], s_25_1: [RD, "Read memory", "s_25_2"], s_25_2: [RD, "Read memory", "s_25_3"], s_25_3: [{ ...RD, ld_mdr: 1 }, "Read memory", "s_27"], s_27: [{ gate_mdr: 1, ld_reg: 1, ld_cc: 1 }, "Register = MDR", "s_18"],
    s_07: [{ ...ADR, ld_mdr: 1 }, "Store: work out address", "s_23"], s_23: [{ ld_mdr: 1, gate_alu: 1, aluk: 3 }, "MDR = register", "s_16_1"], s_16_1: [WR, "Write memory", "s_16_2"], s_16_2: [WR, "Write memory", "s_16_3"], s_16_3: [WR, "Write memory", "s_18"]
  };
  const sext = (v, n) => (v << 32 - n >> 32 - n) & 65535;

  class CPU {
    constructor(words = []) { this.words = words; this.sw = 0; this.run = true; this.cont = false; this.reset(); }
    reset() { this.mem = new Uint16Array(1024); this.mem.set(this.words); Object.assign(this, { r: new Uint16Array(8), pc: 0, at: 0, ir: 0, mar: 0, mdr: 0, nzp: 0, ben: 0, bus: 0, hex: 0, seen: -1, made: -1, q1: 0, q2: 0, state: "halted", clocks: 0, count: 0 }); }
    get signals() { const s = STATE[this.state][0]; return typeof s === "function" ? s(this) : s; }
    get note() { return STATE[this.state][1]; }
    /* values on the wires during the current clock */
    wires() {
      const c = this.signals, { ir, r, pc } = this, sr1 = c.sr1mux ? ir >> 6 & 7 : ir >> 9 & 7, a = r[sr1], b = c.sr2mux ? sext(ir, 5) : r[ir & 7];
      const alu = [a + b, a & b, ~a, a][c.aluk || 0] & 65535, addr = (c.addr1mux ? a : pc) + [0, sext(ir, 6), sext(ir, 9), sext(ir, 11)][c.addr2mux || 0] & 65535;
      return { c, sr1, a, b, alu, addr, dr: c.drmux ? 7 : ir >> 9 & 7, bus: c.gate_alu ? alu : c.gate_marmux ? addr : c.gate_mdr ? this.mdr : c.gate_pc ? pc : this.bus };
    }
    clock() {
      const { c, alu, addr, dr, bus } = this.wires(), io = this.mar === 65535, go = STATE[this.state][2];
      if (c.ld_ben) this.ben = this.nzp & this.ir >> 9 & 7 ? 1 : 0;
      const next = typeof go === "function" ? go(this) : go, old = { mar: this.mar, mdr: this.mdr, pc: this.pc, q1: this.q1, q2: this.q2 };
      this.bus = bus; if (this.state === "s_18") this.at = old.pc;
      if (c.ld_mdr) { if (c.mio_en && io) this.seen = this.sw; this.mdr = c.mio_en ? io ? this.sw : old.q2 : bus; }
      if (c.ld_mar) this.mar = bus; if (c.ld_ir) this.ir = bus; if (c.ld_reg) this.r[dr] = bus; if (c.ld_cc) this.nzp = bus & 32768 ? 4 : bus ? 1 : 2;
      if (c.ld_pc) this.pc = [old.pc + 1, bus, addr, old.pc + 1][c.pcmux || 0] & 65535;
      if (c.mem_mem_ena) { if (io) { if (c.mem_wr_ena) { this.hex = old.mdr; this.made = this.seen; } } else { this.q2 = old.q1; this.q1 = this.mem[old.mar & 1023]; if (c.mem_wr_ena) this.mem[old.mar & 1023] = old.mdr; } }
      if (next === "s_18" && this.state !== "halted") this.count++; this.state = next; this.clocks++;
    }
    /* finish the current instruction */
    instruction() { let n = 0; do this.clock(); while (this.state !== "s_18" && !/halted|pause/.test(this.state) && ++n < 40); }
  }

  /* ---------- a tiny assembler ---------- */
  const num = s => s[0] === "#" ? +s.slice(1) : s[0] === "x" ? parseInt(s.slice(1), 16) : NaN;
  function assemble(src) {
    const rows = [], tag = {}; for (const raw of src.split("\n")) { let s = raw.replace(/;.*/, "").trim(); const m = s.match(/^(\w+):\s*/); if (m) { tag[m[1]] = rows.length; s = s.slice(m[0].length); } if (s) rows.push(s); }
    const words = rows.map((s, at) => {
      const [op, ...a] = s.split(/[\s,]+/), R = i => { if (!/^R[0-7]$/.test(a[i])) throw Error(`register? ${s}`); return +a[i][1]; };
      const fit = (v, n) => { if (!(v >= -(2 ** (n - 1)) && v < 2 ** (n - 1))) throw Error(`out of range: ${s}`); return v & 2 ** n - 1; }, val = i => a[i] in tag ? tag[a[i]] : num(a[i]), rel = (i, n) => fit(tag[a[i]] - at - 1, n), last = i => a[i][0] === "R" ? R(i) : 32 | fit(num(a[i]), 5);
      if (/^BRn?z?p?$/.test(op)) { const f = op.slice(2) || "nzp"; return (f.includes("n") ? 2048 : 0) | (f.includes("z") ? 1024 : 0) | (f.includes("p") ? 512 : 0) | rel(0, 9); }
      switch (op) { case "ADD": return 1 << 12 | R(0) << 9 | R(1) << 6 | last(2); case "AND": return 5 << 12 | R(0) << 9 | R(1) << 6 | last(2); case "NOT": return 9 << 12 | R(0) << 9 | R(1) << 6 | 63; case "LDR": return 6 << 12 | R(0) << 9 | R(1) << 6 | fit(val(2), 6); case "STR": return 7 << 12 | R(0) << 9 | R(1) << 6 | fit(val(2), 6); case "JMP": return 12 << 12 | R(0) << 6; case "JSR": return 4 << 12 | 2048 | rel(0, 11); case "PSE": return 13 << 12 | num(a[0]) & 4095; case ".FILL": return val(0) & 65535; }
      throw Error(`unknown: ${s}`);
    });
    return { words, tag, rows };
  }
  /* one instruction back to text */
  function read(w) {
    const d = w >> 9 & 7, s = w >> 6 & 7, i5 = w >> 5 & 1 ? "#" + (w << 27 >> 27) : "R" + (w & 7), o6 = "#" + (w << 26 >> 26);
    switch (w >> 12) { case 1: return `ADD R${d}, R${s}, ${i5}`; case 5: return `AND R${d}, R${s}, ${i5}`; case 9: return `NOT R${d}, R${s}`; case 0: return d ? `BR${d === 7 ? "" : (d & 4 ? "n" : "") + (d & 2 ? "z" : "") + (d & 1 ? "p" : "")} ${(w << 23 >> 23) >= 0 ? "+" : ""}${w << 23 >> 23}` : "no operation"; case 12: return `JMP R${s}`; case 4: return `JSR ${w << 21 >> 21}`; case 6: return `LDR R${d}, R${s}, ${o6}`; case 7: return `STR R${d}, R${s}, ${o6}`; case 13: return "PSE"; } return "no operation";
  }

  /* Three programs written for this page. Address xFFFF is the switches when read and the hex display when written. */
  const PROGRAMS = [
    { name: "Count", src: `
        AND R1, R1, #0
        AND R0, R0, #0
loop:   ADD R0, R0, #1
        STR R0, R1, #-1     ; x0000 - 1 = xFFFF, the display
        BR  loop` },
    { name: "Multiply", src: `
        AND R1, R1, #0
again:  LDR R0, R1, #-1     ; switches: A in the top half, B below
        LDR R2, R1, low
        AND R2, R0, R2      ; B
        LDR R3, R1, top     ; lowest bit of A
        AND R4, R4, #0      ; product
bit:    AND R5, R0, R3
        BRz skip
        ADD R4, R4, R2
skip:   ADD R2, R2, R2      ; B doubles
        ADD R3, R3, R3      ; next bit of A
        BRnp bit
        STR R4, R1, #-1
        BR  again
low:    .FILL x00FF
top:    .FILL x0100` },
    { name: "Sort", src: `
        AND R1, R1, #0
        ADD R2, R1, #7      ; pairs to compare in this pass
pass:   LDR R3, R1, first
        ADD R4, R2, #0
next:   LDR R5, R3, #0
        LDR R6, R3, #1
        STR R5, R1, #-1     ; show it
        NOT R0, R6
        ADD R0, R0, #1
        ADD R0, R5, R0      ; left - right
        BRnz ok
        STR R6, R3, #0      ; swap
        STR R5, R3, #1
ok:     ADD R3, R3, #1
        ADD R4, R4, #-1
        BRp next
        ADD R2, R2, #-1
        BRp pass
done:   BR  done
first:  .FILL data
data:   .FILL x0040
        .FILL x0013
        .FILL x0058
        .FILL x0007
        .FILL x0031
        .FILL x0062
        .FILL x001C
        .FILL x0025` }
  ].map(p => ({ ...p, ...assemble(p.src) }));
  return { CPU, STATE, assemble, read, PROGRAMS };
});
