import { Sm83Cpu } from './cpu.js'
import { renderLine, WIDTH, HEIGHT } from './ppu.js'
import { IO } from './registers.js'
import { hex } from './format.js'

// The Game Boy's memory map, as far as the trainer models it:
//   0000-7FFF  cartridge ROM (read-only; no memory bank controller)
//   8000-9FFF  video RAM: tile data and the background maps
//   C000-DFFF  work RAM (WRAM), echoed at E000-FDFF
//   FE00-FE9F  sprite attribute memory (OAM)
//   FF00-FF7F  hardware registers (I/O)
//   FF80-FFFE  high RAM (HRAM), reached with the short LDH instruction
//   FFFF       interrupt enable register
//
// Text output uses the serial port, the way Game Boy test ROMs print: put a character in SB (0xFF01),
// then write 0x81 to SC (0xFF02) to send it. Character code 10 is a newline.
//
// Time is counted in clock ticks ("T-cycles", 4,194,304 a second; an M-cycle is 4 of them). The screen draws 154
// lines of 456 ticks (70,224 ticks a frame): 80 ticks scanning sprites (mode 2), about 172 drawing (mode 3), then
// resting (mode 0), and lines 144-153 are vertical blank (mode 1). LY, STAT, the interrupts, DIV and the timer all
// follow that clock. Not modelled: sound, memory bank controllers, and the finer points of the picture processor
// (mode 3 always lasts 172 ticks, and there are no OAM-corruption bugs or mid-line register timing).
export { IO }
export const DEFAULT_MAX_STEPS = 200000
export const MAX_OUTPUT = 20000 // characters kept; a runaway print loop cannot flood the page
export const TRUNCATED_MARK = '\n[output truncated]'
export const TICKS_PER_LINE = 456
export const LINES_PER_FRAME = 154 // LY counts 0-143 while drawing, then 144-153 in vertical blank
export const TICKS_PER_FRAME = TICKS_PER_LINE * LINES_PER_FRAME
const VBLANK_START = 144 * TICKS_PER_LINE
const MODE3_START = 80
const MODE0_START = 252
const TIMER_PERIOD = [1024, 16, 64, 256] // ticks per TIMA increment, chosen by TAC bits 0-1
const TIMER_BIT = [9, 3, 5, 7] // the DIV counter bit whose falling edge counts TIMA
const SERIAL_TICKS = 4096 // eight bits at 8192 Hz
const DMA_TICKS = 640 // 160 machine cycles

// Joypad bits, as the lessons name them. A "button" is read through P1 bit 5 and a direction through bit 4.
export const BUTTONS = { A: 0, B: 1, SELECT: 2, START: 3 }
export const DIRECTIONS = { RIGHT: 0, LEFT: 1, UP: 2, DOWN: 3 }

const REG_NAMES = ['B', 'C', 'D', 'E', 'H', 'L', null, 'A']
const hex4 = (n) => hex(n, 4)

// A CPU + 64K address space with the trainer's serial text output and the timed hardware attached.
// `cartridge: true` runs a real 32 KB ROM instead of a trainer program: execution starts at $0100 with the
// registers a DMG's boot ROM leaves, writes to ROM are ignored rather than reported, and so is anything else a
// real console would silently ignore.
export class Machine {
  constructor({ cartridge = false } = {}) {
    this.cartridge = cartridge
    this.output = ''
    this.truncated = false
    this.callCounts = new Map() // CALL target address -> times called
    this.memory = new Uint8Array(0x10000)
    this.clock = 0 // ticks since the program started
    // The tick at which line 0 of the current frame began. A trainer program starts 90 ticks into line 0, while the
    // screen is already drawing it, so video memory is not free at the start and a program must wait for vertical blank.
    this.lcdOrigin = cartridge ? 0 : -90
    this.counterOffset = 0 // the internal 16-bit counter (whose top byte is DIV) is clock + this
    this.pressed = { buttons: 0, directions: 0 } // bit set = held down
    this.dmaEnd = 0 // the tick at which OAM DMA finishes
    this.serialIrqAt = null
    this.statLine = false
    this.windowState = { windowLine: 0 }
    this.screen = new Uint8Array(WIDTH * HEIGHT) // the frame being drawn
    this.lastFrame = null // the last complete frame
    this.frames = 0 // complete frames drawn
    this.cpu = new Sm83Cpu({
      memory: this.memory,
      read: (addr) => this.read(addr),
      write: (addr, value) => this.write(addr, value),
      onCall: (target) => this.callCounts.set(target, (this.callCounts.get(target) ?? 0) + 1),
    })
    this.cpu.haltBugEnabled = cartridge
    // What the console's boot ROM leaves behind (there is no boot ROM here).
    const m = this.memory
    m[IO.P1] = 0x30
    m[IO.LCDC] = 0x91
    m[IO.BGP] = 0xfc
    m[IO.OBP0] = 0xff
    m[IO.OBP1] = 0xff
    m[IO.IF] = 0xe1
    m[IO.STAT] = 0x85
    if (cartridge) {
      m[IO.P1] = 0x30
      m[IO.TAC] = 0xf8
      this.counterOffset = 0xabcc
      this.lcdOrigin = -(145 * TICKS_PER_LINE) // a boot ROM hands over during vertical blank
      Object.assign(this.cpu, { pc: 0x100, sp: 0xfffe })
      this.cpu.a = 0x01
      this.cpu.f = 0xb0
      this.cpu.bc = 0x0013
      this.cpu.de = 0x00d8
      this.cpu.hl = 0x014d
    }
  }

  // Loads a ROM image (up to 32 KB, so no memory bank controller) for cartridge mode.
  loadCartridge(rom) {
    if (rom.length > 0x8000) throw new Error('Only ROMs without a memory bank controller (32 KB) are supported')
    this.memory.set(rom, 0)
  }

  print(text) {
    if (this.truncated) return
    if (this.output.length + text.length > MAX_OUTPUT) {
      this.output = this.output.slice(0, MAX_OUTPUT) + TRUNCATED_MARK
      this.truncated = true
    } else this.output += text
  }

  // A byte sent over the serial port. Code 10 is a newline; other non-printable codes show as "?".
  printSerialChar(code) {
    if (code === 10) this.print('\n')
    else if (code >= 32 && code <= 126) this.print(String.fromCharCode(code))
    else this.print('?')
  }

  // ----- the screen clock -----
  get lcdOn() { return (this.memory[IO.LCDC] & 0x80) !== 0 }

  // The line being drawn: 0-143 while drawing, 144-153 in vertical blank. 0 when the LCD is off.
  get ly() {
    return this.lcdOn ? Math.floor(this.frameTick / TICKS_PER_LINE) : 0
  }

  // How far into the current frame the screen is, in ticks (the origin can be negative, so keep the result positive).
  get frameTick() {
    return (((this.clock - this.lcdOrigin) % TICKS_PER_FRAME) + TICKS_PER_FRAME) % TICKS_PER_FRAME
  }

  get lineTick() {
    return this.frameTick % TICKS_PER_LINE
  }

  // The picture processor's mode: 0 resting between lines, 1 vertical blank, 2 scanning sprites, 3 drawing.
  get mode() {
    if (!this.lcdOn) return 0
    if (this.ly >= 144) return 1
    const t = this.lineTick
    return t < MODE3_START ? 2 : t < MODE0_START ? 3 : 0
  }

  // Ticks from now until the next start of vertical blank (a frame's line 144).
  ticksToVBlank() {
    const into = this.frameTick
    return into < VBLANK_START ? VBLANK_START - into : VBLANK_START + TICKS_PER_FRAME - into
  }

  // Ticks until the picture processor next changes mode or starts a line.
  ticksToPpuEvent() {
    if (!this.lcdOn) return Infinity
    const t = this.lineTick
    for (const edge of [MODE3_START, MODE0_START, TICKS_PER_LINE]) if (t < edge) return edge - t
    return TICKS_PER_LINE
  }

  // Called when the clock has just reached the start of a line, of mode 3, or of mode 0.
  ppuBoundary() {
    const t = this.lineTick
    const ly = this.ly
    if (t === 0) {
      if (ly === 144) {
        this.lastFrame = this.screen.slice()
        this.frames++
        this.memory[IO.IF] |= 0x01 // the vertical-blank interrupt
      } else if (ly === 0) this.windowState = { windowLine: 0 }
    } else if (t === MODE3_START && ly < 144) {
      renderLine(this.memory, ly, this.windowState, this.screen)
    }
    this.updateStat()
  }

  // STAT's interrupt line is the OR of whatever conditions are enabled; the interrupt fires when it goes high.
  updateStat() {
    const stat = this.memory[IO.STAT]
    const mode = this.mode
    const coincidence = this.lcdOn && this.ly === this.memory[IO.LYC]
    const line = this.lcdOn && ((mode === 0 && (stat & 0x08)) || (mode === 1 && (stat & 0x10)) || (mode === 2 && (stat & 0x20)) || (coincidence && (stat & 0x40)))
    if (line && !this.statLine) this.memory[IO.IF] |= 0x02
    this.statLine = !!line
  }

  // ----- the timer -----
  get counter() { return this.clock + this.counterOffset }

  timerSignal(counter = this.counter, tac = this.memory[IO.TAC]) {
    return (tac & 0x04) && ((counter >> TIMER_BIT[tac & 3]) & 1) ? 1 : 0
  }

  incrementTima() {
    if (this.memory[IO.TIMA] === 0xff) {
      this.memory[IO.TIMA] = this.memory[IO.TMA]
      this.memory[IO.IF] |= 0x04
    } else this.memory[IO.TIMA]++
  }

  timerAdvance(dt) {
    const tac = this.memory[IO.TAC]
    if (!(tac & 0x04)) return
    const period = TIMER_PERIOD[tac & 3]
    const c = this.counter
    const falls = Math.floor((c + dt) / period) - Math.floor(c / period)
    for (let i = 0; i < falls; i++) this.incrementTima()
  }

  ticksToTimerOverflow() {
    const tac = this.memory[IO.TAC]
    if (!(tac & 0x04)) return Infinity
    const period = TIMER_PERIOD[tac & 3]
    const toNext = period - (this.counter % period)
    return toNext + (0x100 - this.memory[IO.TIMA] - 1) * period
  }

  // Moves the clock on, step by step across every point where something happens.
  advance(ticks) {
    let left = ticks
    while (left > 0) {
      const dt = Math.min(left, this.ticksToPpuEvent())
      this.timerAdvance(dt)
      this.clock += dt
      left -= dt
      if (this.serialIrqAt !== null && this.clock >= this.serialIrqAt) {
        this.memory[IO.IF] |= 0x08
        this.serialIrqAt = null
      }
      if (this.lcdOn) {
        const t = this.lineTick
        if (t === 0 || t === MODE3_START || t === MODE0_START) this.ppuBoundary()
      }
    }
  }

  pending() { return this.memory[IO.IF] & this.memory[IO.IE] & 0x1f }

  // Ticks until something that could raise an enabled interrupt happens, or Infinity if nothing can.
  ticksToNextInterrupt() {
    const enabled = this.memory[IO.IE] & 0x1f
    let best = Infinity
    if ((enabled & 0x01) && this.lcdOn) best = Math.min(best, this.ticksToVBlank())
    if ((enabled & 0x02) && this.lcdOn) best = Math.min(best, this.ticksToPpuEvent())
    if (enabled & 0x04) best = Math.min(best, this.ticksToTimerOverflow())
    if ((enabled & 0x08) && this.serialIrqAt !== null) best = Math.min(best, Math.max(this.serialIrqAt - this.clock, 1))
    return best
  }

  // ----- the memory bus -----
  dmaActive() { return this.clock < this.dmaEnd }

  // Whether the picture processor currently owns video or sprite memory.
  videoBusy(addr) {
    if (!this.lcdOn || this.ly >= 144) return false
    const t = this.lineTick
    if (addr >= 0x8000 && addr < 0xa000) return t >= MODE3_START && t < MODE0_START
    if (addr >= 0xfe00 && addr < 0xfea0) return t < MODE0_START
    return false
  }

  padNibble() {
    const select = this.memory[IO.P1] & 0x30
    let low = 0x0f
    if (!(select & 0x20)) low &= ~this.pressed.buttons
    if (!(select & 0x10)) low &= ~this.pressed.directions
    return low & 0x0f
  }

  read(addr) {
    addr &= 0xffff
    if (this.dmaActive() && addr < 0xff80) {
      if (!this.cartridge) {
        throw new Error(`The CPU read ${hex4(addr)} while OAM DMA was copying (it takes 160 cycles). During DMA only high RAM ($FF80-$FFFE) can be used, so the wait loop must run from there`)
      }
      return 0xff
    }
    if (addr >= 0xe000 && addr < 0xfe00) addr -= 0x2000 // echo RAM
    if (this.videoBusy(addr)) return 0xff
    switch (addr) {
      case IO.LY: return this.ly
      case IO.DIV: return (this.counter >> 8) & 0xff
      case IO.P1: return 0xc0 | (this.memory[IO.P1] & 0x30) | this.padNibble()
      case IO.STAT: return 0x80 | (this.memory[IO.STAT] & 0x78) | (this.lcdOn && this.ly === this.memory[IO.LYC] ? 4 : 0) | this.mode
      case IO.SC: return 0x7e | (this.memory[IO.SC] & 0x81)
      case IO.IF: return 0xe0 | this.memory[IO.IF]
      default: return this.memory[addr]
    }
  }

  write(addr, value) {
    addr &= 0xffff
    value &= 0xff
    if (this.dmaActive() && addr < 0xff80) {
      if (!this.cartridge) {
        throw new Error(`The CPU wrote ${hex4(addr)} while OAM DMA was copying (it takes 160 cycles). During DMA only high RAM ($FF80-$FFFE) can be used`)
      }
      return
    }
    if (addr < 0x8000) {
      // A cartridge with no memory bank controller ignores writes to ROM, so the data would be lost.
      // The trainer stops the program instead of silently doing nothing, because it is almost always a bug.
      if (this.cartridge) return
      throw new Error(`Cannot write to ${hex4(addr)}: that is ROM, which is read-only. Keep variables in work RAM (SECTION "vars", WRAM0 and DS)`)
    }
    if (addr >= 0xe000 && addr < 0xfe00) addr -= 0x2000 // echo RAM
    if (this.videoBusy(addr)) {
      if (this.cartridge) return // a real console ignores the write
      const what = addr < 0xa000 ? `video RAM (${hex4(addr)})` : `sprite memory (${hex4(addr)})`
      throw new Error(`Cannot write ${what} while the screen is being drawn: a real Game Boy ignores the write. Wait for vertical blank (LY = 144) or turn the LCD off first`)
    }
    switch (addr) {
      case IO.LY: return // read-only
      case IO.DIV:
        if (this.timerSignal()) this.incrementTima() // resetting the counter drops a high timer bit: a falling edge
        this.counterOffset = -this.clock
        return
      case IO.TAC: {
        const before = this.timerSignal()
        this.memory[IO.TAC] = value
        if (before && !this.timerSignal()) this.incrementTima()
        return
      }
      case IO.P1: {
        const before = this.padNibble()
        this.memory[IO.P1] = value & 0x30
        if (before & ~this.padNibble()) this.memory[IO.IF] |= 0x10 // a button line went from high to low
        return
      }
      case IO.LCDC: {
        const wasOn = this.lcdOn
        if (wasOn && !(value & 0x80) && this.ly < 144 && !this.cartridge) {
          throw new Error('The LCD was turned off while the screen was still being drawn (LY below 144). On a real Game Boy that can damage the screen: wait for vertical blank (LY = 144) first')
        }
        this.memory[IO.LCDC] = value
        if (!wasOn && (value & 0x80)) {
          this.lcdOrigin = this.clock // the screen restarts at line 0
          this.windowState = { windowLine: 0 }
        }
        if (wasOn && !(value & 0x80)) this.screen.fill(0)
        this.updateStat()
        return
      }
      case IO.STAT:
        this.memory[IO.STAT] = (value & 0x78) | (this.memory[IO.STAT] & 0x07)
        this.updateStat()
        return
      case IO.LYC:
        this.memory[IO.LYC] = value
        this.updateStat()
        return
      case IO.DMA: {
        // OAM DMA: copy 160 bytes from value*256 to sprite memory. The copy is immediate here, but the bus is
        // busy for 160 cycles afterwards: only high RAM can be used until it ends.
        const from = Math.min(value, 0xdf) << 8
        this.memory.copyWithin(0xfe00, from, from + 0xa0)
        this.memory[IO.DMA] = value
        this.dmaEnd = this.clock + DMA_TICKS
        return
      }
      case IO.IF: this.memory[IO.IF] = value & 0x1f; return
      default:
    }
    this.memory[addr] = value
    if (addr === IO.SC && (value & 0x81) === 0x81) {
      this.printSerialChar(this.memory[IO.SB])
      this.memory[IO.SC] = value & 0x7f // transfer complete at once, so a program may poll bit 7
      this.serialIrqAt = this.clock + SERIAL_TICKS // the serial interrupt follows after eight bit times
    }
  }

  // Test setup: which buttons are held down, e.g. ['A', 'LEFT'].
  setButtons(names = []) {
    const before = this.padNibble()
    this.pressed = { buttons: 0, directions: 0 }
    for (const raw of names) {
      const n = String(raw).toUpperCase()
      if (n in BUTTONS) this.pressed.buttons |= 1 << BUTTONS[n]
      else if (n in DIRECTIONS) this.pressed.directions |= 1 << DIRECTIONS[n]
      else throw new Error(`Unknown button "${raw}"`)
    }
    if (before & ~this.padNibble()) this.memory[IO.IF] |= 0x10
  }

  load(program) {
    for (const seg of program.segments) this.memory.set(seg.bytes, seg.addr)
    this.cpu.pc = program.entry
  }

  // Test setup: writes straight into memory, ROM included (a test is "the data the program is given").
  poke(addr, bytes) {
    this.memory.set(bytes, addr)
  }

  setRegisters(regs = {}) {
    const cpu = this.cpu
    for (const [name, value] of Object.entries(regs)) {
      const key = name.toUpperCase()
      if (key === 'BC') cpu.bc = value
      else if (key === 'DE') cpu.de = value
      else if (key === 'HL') cpu.hl = value
      else if (key === 'SP') cpu.sp = value & 0xffff
      else if (key === 'F') cpu.f = value & 0xf0
      else if (REG_NAMES.includes(key)) cpu.r[REG_NAMES.indexOf(key)] = value & 0xff
      else throw new Error(`Unknown register "${name}"`)
    }
  }

  getRegisters() {
    const cpu = this.cpu
    const out = {}
    REG_NAMES.forEach((n, i) => { if (n) out[n] = cpu.r[i] })
    return { ...out, BC: cpu.bc, DE: cpu.de, HL: cpu.hl, SP: cpu.sp, F: cpu.f, AF: cpu.af, PC: cpu.pc }
  }

  // Calls the handler for the highest-priority pending, enabled interrupt (the CPU's master switch must be on).
  serviceInterrupt() {
    const cpu = this.cpu
    const pending = this.pending()
    const n = Math.log2(pending & -pending)
    this.memory[IO.IF] &= ~(1 << n)
    cpu.ime = false
    cpu.halted = false
    cpu.push(cpu.pc)
    cpu.pc = 0x40 + 8 * n
    this.advance(5 * 4)
  }

  // Runs until the program ends, `untilClock` is reached, or the step limit. The program ends at STOP, or at HALT
  // when no handler could ever run (interrupts are off, or nothing enabled can happen); a HALT with a handler to
  // wait for sleeps until it fires. (In cartridge mode a HALT is just a sleep until anything pending.)
  // Returns { halted, steps, timedOut }, where halted means "the program has ended".
  run(maxSteps = DEFAULT_MAX_STEPS, untilClock = Infinity) {
    const cpu = this.cpu
    let steps = 0
    let ended = false
    while (steps < maxSteps && this.clock < untilClock) {
      if (cpu.stopped) { ended = true; break }
      if (cpu.ime && this.pending()) { this.serviceInterrupt(); steps++; continue }
      if (cpu.halted) {
        if (!this.cartridge && !cpu.ime) { ended = true; break } // a trainer program ends at HALT with interrupts off
        if (this.pending()) { cpu.halted = false; continue } // a real console wakes (the handler, if any, runs next pass)
        const wait = this.ticksToNextInterrupt()
        if (wait === Infinity) { ended = true; break }
        this.advance(Math.max(1, Math.min(wait, untilClock - this.clock)))
        steps++
        continue
      }
      cpu.step()
      this.advance(cpu.cycles * 4)
      steps++
    }
    return { halted: ended, steps, timedOut: !ended && steps >= maxSteps }
  }

  // The picture the screen last finished drawing (or a blank one if it has not drawn a frame yet).
  currentFrame() {
    return { on: this.lcdOn, pixels: this.lastFrame ?? this.screen }
  }
}
