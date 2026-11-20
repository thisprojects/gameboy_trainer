import { BASE, EXTRA, CB } from './timing.js'
import { hex } from './format.js'

// Sharp SM83 CPU core (the Game Boy's processor, often called the LR35902). It is Z80-like but
// not a Z80: no IX/IY, shadow registers, DJNZ, IN/OUT or ED-prefix instructions, and only the
// Z N H C flags. Real SM83 opcode encoding; see docs/assembler.md for the supported subset.

// F is the high nibble only: Z N H C in bits 7 6 5 4.
export const FLAG = { Z: 0x80, N: 0x40, H: 0x20, C: 0x10 }

export class Sm83Cpu {
  // read(addr) and write(addr, value) are the memory bus (the machine supplies the Game Boy's
  // memory map); onCall(target) is told about every CALL so a test can require a subroutine.
  constructor({ memory, read, write, onCall = () => {} } = {}) {
    this.mem = memory || new Uint8Array(0x10000)
    this.rd = read || ((addr) => this.mem[addr & 0xffff])
    this.wr = write || ((addr, v) => { this.mem[addr & 0xffff] = v & 0xff })
    this.onCall = onCall
    this.reset()
  }

  reset() {
    // r is indexed by the register encoding: B C D E H L (unused: [HL]) A
    this.r = new Uint8Array(8)
    this.f = 0
    this.sp = 0xfffe
    this.pc = 0x0150
    this.halted = false
    this.stopped = false // STOP ends the program
    this.ime = false
    this.eiPending = false // EI takes effect after the next instruction
    this.haltBug = false // HALT with interrupts off and one pending: the next byte is read twice
    this.haltBugEnabled = false
    this.cycles = 0 // M-cycles used by the last instruction
  }

  // ----- register access -----
  get a() { return this.r[7] }
  set a(v) { this.r[7] = v & 0xff }
  get hl() { return (this.r[4] << 8) | this.r[5] }
  set hl(v) { this.r[4] = (v >> 8) & 0xff; this.r[5] = v & 0xff }
  get bc() { return (this.r[0] << 8) | this.r[1] }
  set bc(v) { this.r[0] = (v >> 8) & 0xff; this.r[1] = v & 0xff }
  get de() { return (this.r[2] << 8) | this.r[3] }
  set de(v) { this.r[2] = (v >> 8) & 0xff; this.r[3] = v & 0xff }
  get af() { return (this.a << 8) | this.f }

  getR(i) { return i === 6 ? this.rd(this.hl) : this.r[i] }
  setR(i, v) {
    if (i === 6) this.wr(this.hl, v & 0xff)
    else this.r[i] = v & 0xff
  }

  getRR(i) { return [this.bc, this.de, this.hl, this.sp][i] }
  setRR(i, v) {
    v &= 0xffff
    if (i === 0) this.bc = v
    else if (i === 1) this.de = v
    else if (i === 2) this.hl = v
    else this.sp = v
  }

  // ----- memory / stack helpers -----
  fetch() {
    const v = this.rd(this.pc)
    this.pc = (this.pc + 1) & 0xffff
    return v
  }
  fetch16() {
    const lo = this.fetch()
    return lo | (this.fetch() << 8)
  }
  read16(addr) { return this.rd(addr) | (this.rd((addr + 1) & 0xffff) << 8) }
  write16(addr, v) {
    this.wr(addr, v & 0xff)
    this.wr((addr + 1) & 0xffff, (v >> 8) & 0xff)
  }
  push(v) {
    this.sp = (this.sp - 2) & 0xffff
    this.write16(this.sp, v)
  }
  pop() {
    const v = this.read16(this.sp)
    this.sp = (this.sp + 2) & 0xffff
    return v
  }

  // ----- flag helpers -----
  flag(mask) { return (this.f & mask) !== 0 }
  setFlag(mask, on) { this.f = on ? this.f | mask : this.f & ~mask & 0xf0 }

  // Only four conditions exist: NZ, Z, NC, C.
  condition(cc) {
    switch (cc) {
      case 0: return !this.flag(FLAG.Z)
      case 1: return this.flag(FLAG.Z)
      case 2: return !this.flag(FLAG.C)
      default: return this.flag(FLAG.C)
    }
  }

  // ----- ALU -----
  add8(v, carry) {
    const a = this.a
    const res = a + v + carry
    const r8 = res & 0xff
    this.setFlag(FLAG.Z, r8 === 0)
    this.setFlag(FLAG.N, false)
    this.setFlag(FLAG.H, (a & 0xf) + (v & 0xf) + carry > 0xf)
    this.setFlag(FLAG.C, res > 0xff)
    return r8
  }

  sub8(v, carry) {
    const a = this.a
    const res = a - v - carry
    const r8 = res & 0xff
    this.setFlag(FLAG.Z, r8 === 0)
    this.setFlag(FLAG.N, true)
    this.setFlag(FLAG.H, (a & 0xf) - (v & 0xf) - carry < 0)
    this.setFlag(FLAG.C, res < 0)
    return r8
  }

  logic(res, half) {
    this.a = res
    this.setFlag(FLAG.Z, res === 0)
    this.setFlag(FLAG.N, false)
    this.setFlag(FLAG.H, half)
    this.setFlag(FLAG.C, false)
  }

  alu(op, v) {
    const carry = this.flag(FLAG.C) ? 1 : 0
    switch (op) {
      case 0: this.a = this.add8(v, 0); break
      case 1: this.a = this.add8(v, carry); break
      case 2: this.a = this.sub8(v, 0); break
      case 3: this.a = this.sub8(v, carry); break
      case 4: this.logic(this.a & v, true); break
      case 5: this.logic(this.a ^ v, false); break
      case 6: this.logic(this.a | v, false); break
      default: this.sub8(v, 0) // CP: flags only
    }
  }

  inc8(v) {
    const res = (v + 1) & 0xff
    this.setFlag(FLAG.Z, res === 0)
    this.setFlag(FLAG.N, false)
    this.setFlag(FLAG.H, (v & 0xf) === 0xf)
    return res
  }

  dec8(v) {
    const res = (v - 1) & 0xff
    this.setFlag(FLAG.Z, res === 0)
    this.setFlag(FLAG.N, true)
    this.setFlag(FLAG.H, (v & 0xf) === 0)
    return res
  }

  // ADD HL,rr: N H C change, Z is left alone.
  addHL(v) {
    const hl = this.hl
    const res = hl + v
    this.setFlag(FLAG.N, false)
    this.setFlag(FLAG.H, (hl & 0xfff) + (v & 0xfff) > 0xfff)
    this.setFlag(FLAG.C, res > 0xffff)
    this.hl = res & 0xffff
  }

  // SP plus a signed byte (ADD SP,e and LD HL,SP+e). Z and N clear; H and C come from the low byte.
  spPlus(e) {
    const sp = this.sp
    this.setFlag(FLAG.Z, false)
    this.setFlag(FLAG.N, false)
    this.setFlag(FLAG.H, (sp & 0xf) + (e & 0xf) > 0xf)
    this.setFlag(FLAG.C, (sp & 0xff) + (e & 0xff) > 0xff)
    return (sp + e) & 0xffff
  }

  // DAA: adjust A after a BCD add or subtract.
  daa() {
    let a = this.a
    let carry = this.flag(FLAG.C)
    if (!this.flag(FLAG.N)) {
      if (carry || a > 0x99) { a += 0x60; carry = true }
      if (this.flag(FLAG.H) || (a & 0xf) > 9) a += 6
    } else {
      if (carry) a -= 0x60
      if (this.flag(FLAG.H)) a -= 6
    }
    a &= 0xff
    this.a = a
    this.setFlag(FLAG.Z, a === 0)
    this.setFlag(FLAG.H, false)
    this.setFlag(FLAG.C, carry)
  }

  // CB-prefix rotate/shift/SWAP: sets Z N H C and returns the result.
  shift(op, v) {
    const c = this.flag(FLAG.C) ? 1 : 0
    let res
    let out
    switch (op) {
      case 0: out = v >> 7; res = ((v << 1) | out) & 0xff; break // RLC
      case 1: out = v & 1; res = ((v >> 1) | (out << 7)) & 0xff; break // RRC
      case 2: out = v >> 7; res = ((v << 1) | c) & 0xff; break // RL
      case 3: out = v & 1; res = ((v >> 1) | (c << 7)) & 0xff; break // RR
      case 4: out = v >> 7; res = (v << 1) & 0xff; break // SLA
      case 5: out = v & 1; res = (v >> 1) | (v & 0x80); break // SRA
      case 6: out = 0; res = ((v << 4) | (v >> 4)) & 0xff; break // SWAP (the Z80's SLL slot)
      default: out = v & 1; res = v >> 1 // SRL
    }
    this.setFlag(FLAG.Z, res === 0)
    this.setFlag(FLAG.N, false)
    this.setFlag(FLAG.H, false)
    this.setFlag(FLAG.C, out)
    return res
  }

  execCB() {
    const op = this.fetch()
    this.cycles = CB[op]
    const reg = op & 7
    const bit = (op >> 3) & 7
    const group = op >> 6
    const v = this.getR(reg)
    if (group === 0) this.setR(reg, this.shift(bit, v))
    else if (group === 1) { // BIT
      this.setFlag(FLAG.Z, (v & (1 << bit)) === 0)
      this.setFlag(FLAG.N, false)
      this.setFlag(FLAG.H, true)
    } else this.setR(reg, group === 2 ? v & ~(1 << bit) : v | (1 << bit))
  }

  invalid(op, start) {
    throw new Error(`${hex(op)} at ${hex(start, 4)} is not a Game Boy instruction (the CPU would lock up)`)
  }

  // Execute one instruction.
  step() {
    if (this.halted) return
    const enableInterrupts = this.eiPending
    this.eiPending = false
    const start = this.pc
    const op = this.fetch()
    this.cycles = BASE[op]
    if (this.haltBug) { this.pc = (this.pc - 1) & 0xffff; this.haltBug = false } // the byte after HALT is read twice
    const x = op >> 6
    const y = (op >> 3) & 7
    const z = op & 7
    const p = y >> 1

    if (x === 1) {
      if (op === 0x76) {
        // The HALT bug: with interrupts off and one already pending, the CPU does not stop and re-reads the next byte.
        if (this.haltBugEnabled && !this.ime && (this.rd(0xff0f) & this.rd(0xffff) & 0x1f)) this.haltBug = true
        else this.halted = true
      }
      else this.setR(y, this.getR(z))
    } else if (x === 2) this.alu(y, this.getR(z))
    else if (x === 0) this.execX0(y, z, p)
    else this.execX3(op, y, z, p, start)
    if (enableInterrupts) this.ime = true
  }

  signed() { return (this.fetch() << 24) >> 24 }

  execX0(y, z, p) {
    switch (z) {
      case 0:
        if (y === 0) return // NOP
        if (y === 1) { this.write16(this.fetch16(), this.sp); return } // LD [nn],SP
        if (y === 2) { this.fetch(); this.halted = true; this.stopped = true; return } // STOP (followed by a 0 byte)
        {
          const d = this.signed() // JR / JR cc
          if (y === 3 || this.condition(y - 4)) {
            this.pc = (this.pc + d) & 0xffff
            if (y !== 3) this.cycles += 1 // a taken JR cc takes one more cycle
          }
        }
        return
      case 1:
        if (y & 1) this.addHL(this.getRR(p))
        else this.setRR(p, this.fetch16())
        return
      case 2:
        switch (y) {
          case 0: this.wr(this.bc, this.a); return
          case 1: this.a = this.rd(this.bc); return
          case 2: this.wr(this.de, this.a); return
          case 3: this.a = this.rd(this.de); return
          case 4: this.wr(this.hl, this.a); this.hl = this.hl + 1; return // LD [HL+],A
          case 5: this.a = this.rd(this.hl); this.hl = this.hl + 1; return // LD A,[HL+]
          case 6: this.wr(this.hl, this.a); this.hl = this.hl - 1; return // LD [HL-],A
          default: this.a = this.rd(this.hl); this.hl = this.hl - 1; return // LD A,[HL-]
        }
      case 3:
        this.setRR(p, this.getRR(p) + (y & 1 ? -1 : 1))
        return
      case 4: this.setR(y, this.inc8(this.getR(y))); return
      case 5: this.setR(y, this.dec8(this.getR(y))); return
      case 6: this.setR(y, this.fetch()); return
      default: // z === 7
        return this.execAccumulatorOps(y)
    }
  }

  execAccumulatorOps(y) {
    const a = this.a
    const c = this.flag(FLAG.C) ? 1 : 0
    let out
    switch (y) {
      case 0: out = a >> 7; this.a = ((a << 1) | out) & 0xff; break // RLCA
      case 1: out = a & 1; this.a = (a >> 1) | (out << 7); break // RRCA
      case 2: out = a >> 7; this.a = ((a << 1) | c) & 0xff; break // RLA
      case 3: out = a & 1; this.a = (a >> 1) | (c << 7); break // RRA
      case 5: // CPL
        this.a = ~a & 0xff
        this.setFlag(FLAG.H, true)
        this.setFlag(FLAG.N, true)
        return
      case 6: // SCF
        this.setFlag(FLAG.C, true)
        this.setFlag(FLAG.H, false)
        this.setFlag(FLAG.N, false)
        return
      case 7: // CCF
        this.setFlag(FLAG.H, false)
        this.setFlag(FLAG.C, c === 0)
        this.setFlag(FLAG.N, false)
        return
      default: this.daa(); return // y = 4
    }
    // RLCA RRCA RLA RRA always clear Z on the SM83
    this.setFlag(FLAG.Z, false)
    this.setFlag(FLAG.C, out)
    this.setFlag(FLAG.H, false)
    this.setFlag(FLAG.N, false)
  }

  execX3(op, y, z, p, start) {
    switch (z) {
      case 0:
        switch (y) {
          case 4: this.wr(0xff00 + this.fetch(), this.a); return // LDH [n],A
          case 5: this.sp = this.spPlus(this.signed()); return // ADD SP,e
          case 6: this.a = this.rd(0xff00 + this.fetch()); return // LDH A,[n]
          case 7: this.hl = this.spPlus(this.signed()); return // LD HL,SP+e
          default: // RET cc
            if (this.condition(y)) { this.pc = this.pop(); this.cycles += EXTRA[op] }
            return
        }
      case 1:
        if (!(y & 1)) {
          const v = this.pop()
          if (p === 3) { this.a = v >> 8; this.f = v & 0xf0 } else this.setRR(p, v)
        } else if (p === 0) this.pc = this.pop() // RET
        else if (p === 1) { this.pc = this.pop(); this.ime = true } // RETI
        else if (p === 2) this.pc = this.hl // JP HL
        else this.sp = this.hl // LD SP,HL
        return
      case 2:
        switch (y) {
          case 4: this.wr(0xff00 + this.r[1], this.a); return // LD [C],A
          case 5: this.wr(this.fetch16(), this.a); return // LD [nn],A
          case 6: this.a = this.rd(0xff00 + this.r[1]); return // LD A,[C]
          case 7: this.a = this.rd(this.fetch16()); return // LD A,[nn]
          default: { // JP cc,nn
            const nn = this.fetch16()
            if (this.condition(y)) { this.pc = nn; this.cycles += EXTRA[op] }
            return
          }
        }
      case 3:
        if (y === 0) this.pc = this.fetch16() // JP nn
        else if (y === 1) this.execCB()
        else if (y === 6) this.ime = false // DI
        else if (y === 7) this.eiPending = true // EI: IME is set after the next instruction
        else this.invalid(op, start)
        return
      case 4: {
        if (y > 3) this.invalid(op, start)
        const nn = this.fetch16()
        if (this.condition(y)) { this.callTo(nn); this.cycles += EXTRA[op] }
        return
      }
      case 5:
        if (!(y & 1)) this.push(p === 3 ? this.af : this.getRR(p))
        else if (p === 0) this.callTo(this.fetch16()) // CALL nn
        else this.invalid(op, start)
        return
      case 6: this.alu(y, this.fetch()); return
      default: // RST
        this.push(this.pc)
        this.pc = y * 8
    }
  }

  callTo(nn) {
    this.push(this.pc)
    this.pc = nn
    this.onCall(nn)
  }
}
