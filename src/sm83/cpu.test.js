import { describe, it, expect } from 'vitest'
import { runProgram } from './runner.js'
import { Sm83Cpu, FLAG } from './cpu.js'

const run = (src, setup) => runProgram(src, setup).machine
const regs = (src, setup) => run(src, setup).getRegisters()

describe('SM83 instructions', () => {
  it('adds and subtracts with the right flags (Z N H C only)', () => {
    expect(regs('ld a,$0F\nadd a,1\nhalt').F).toBe(FLAG.H) // half-carry
    expect(regs('ld a,$FF\ninc a\nhalt').F).toBe(FLAG.Z | FLAG.H) // INC keeps carry (0 here)
    expect(regs('ld a,0\nsub 1\nhalt')).toMatchObject({ A: 0xff, F: FLAG.N | FLAG.H | FLAG.C })
    expect(regs('scf\nld a,5\nadc a,5\nhalt').A).toBe(11)
    expect(regs('scf\nld a,5\nsbc a,5\nhalt')).toMatchObject({ A: 0xff, F: FLAG.N | FLAG.H | FLAG.C })
    expect(regs('ld a,3\ncp 3\nhalt').F).toBe(FLAG.Z | FLAG.N)
    expect(regs('ld a,$F0\nand $3C\nhalt')).toMatchObject({ A: 0x30, F: FLAG.H })
    expect(regs('ld a,$F0\nxor $FF\nhalt')).toMatchObject({ A: 0x0f, F: 0 })
    expect(regs('ld a,$F0\nor $0F\nhalt').A).toBe(0xff)
    expect(regs('ld a,3\ndec a\ndec a\ndec a\nhalt').F & FLAG.Z).toBe(FLAG.Z)
  })
  it('handles 16-bit values: ADD HL, INC, DEC, ADD SP and LD HL,SP+e', () => {
    expect(regs('ld hl,$0FFF\nld de,1\nadd hl,de\nhalt')).toMatchObject({ HL: 0x1000, F: FLAG.H })
    expect(regs('ld hl,$FFFF\nadd hl,hl\nhalt')).toMatchObject({ HL: 0xfffe, F: FLAG.H | FLAG.C })
    expect(regs('ld bc,$FFFF\ninc bc\nhalt')).toMatchObject({ BC: 0, F: 0 })
    expect(regs('ld de,0\ndec de\nhalt').DE).toBe(0xffff)
    expect(regs('ld sp,$FFF8\nadd sp,-2\nhalt').SP).toBe(0xfff6)
    expect(regs('ld sp,$00FF\nadd sp,1\nhalt')).toMatchObject({ SP: 0x0100, F: FLAG.H | FLAG.C })
    expect(regs('ld sp,$1000\nld hl,sp+4\nhalt').HL).toBe(0x1004)
    expect(regs('ld hl,$1234\nld sp,hl\nhalt').SP).toBe(0x1234)
  })
  it('rotates, shifts and swaps', () => {
    expect(regs('ld a,$81\nrlca\nhalt')).toMatchObject({ A: 0x03, F: FLAG.C })
    expect(regs('ld a,$01\nrrca\nhalt')).toMatchObject({ A: 0x80, F: FLAG.C })
    expect(regs('scf\nld a,$80\nrla\nhalt')).toMatchObject({ A: 0x01, F: FLAG.C })
    expect(regs('scf\nld a,$01\nrra\nhalt')).toMatchObject({ A: 0x80, F: FLAG.C })
    expect(regs('xor a\nrlca\nhalt').F).toBe(0) // RLCA never sets Z
    expect(regs('ld b,$85\nrlc b\nhalt')).toMatchObject({ B: 0x0b, F: FLAG.C })
    expect(regs('ld c,$01\nrrc c\nhalt')).toMatchObject({ C: 0x80, F: FLAG.C })
    expect(regs('ld d,$80\nrl d\nhalt')).toMatchObject({ D: 0, F: FLAG.Z | FLAG.C })
    expect(regs('scf\nld e,$00\nrr e\nhalt').E).toBe(0x80)
    expect(regs('ld h,$C1\nsla h\nhalt')).toMatchObject({ H: 0x82, F: FLAG.C })
    expect(regs('ld l,$81\nsra l\nhalt').L).toBe(0xc0)
    expect(regs('ld a,$81\nsrl a\nhalt')).toMatchObject({ A: 0x40, F: FLAG.C })
    expect(regs('ld a,$F0\nswap a\nhalt')).toMatchObject({ A: 0x0f, F: 0 })
    expect(regs('xor a\nswap a\nhalt').F).toBe(FLAG.Z)
  })
  it('tests, sets and clears bits, including in memory', () => {
    expect(regs('ld a,$80\nbit 7,a\nhalt').F).toBe(FLAG.H)
    expect(regs('ld a,$7F\nbit 7,a\nhalt').F).toBe(FLAG.Z | FLAG.H)
    const m = run('ld hl,$C000\nld [hl],$0F\nset 7,[hl]\nres 0,[hl]\nld a,[hl]\nbit 1,[hl]\nhalt')
    expect(m.getRegisters().A).toBe(0x8e)
    expect(m.getRegisters().F & FLAG.Z).toBe(0)
    expect(run('ld hl,$C000\nld [hl],$7F\ninc [hl]\nhalt').memory[0xc000]).toBe(0x80)
    expect(run('ld hl,$C000\ndec [hl]\nhalt').memory[0xc000]).toBe(0xff)
  })
  it('does the accumulator odds and ends: CPL, SCF, CCF and DAA after a subtraction', () => {
    expect(regs('ld a,$55\ncpl\nhalt')).toMatchObject({ A: 0xaa, F: FLAG.N | FLAG.H })
    expect(regs('scf\nhalt').F).toBe(FLAG.C)
    expect(regs('scf\nccf\nhalt').F).toBe(0)
    expect(regs('ccf\nhalt').F).toBe(FLAG.C)
    expect(regs('ld a,$45\nsub $19\ndaa\nhalt').A).toBe(0x26)
    expect(regs('ld a,$99\nadd a,1\ndaa\nhalt')).toMatchObject({ A: 0, F: FLAG.Z | FLAG.C })
  })
  it('loads through every addressing mode', () => {
    const m = run('ld bc,$C000\nld de,$C001\nld hl,$C002\nld a,1\nld [bc],a\nld a,2\nld [de],a\nld a,3\nld [hl+],a\nld a,4\nld [hl-],a\nld a,[bc]\nld b,a\nld a,[de]\nld c,a\nld a,[$C002]\nhalt')
    expect(m.memory[0xc000]).toBe(1)
    expect(m.memory[0xc002]).toBe(3)
    expect(m.memory[0xc003]).toBe(4)
    expect(m.getRegisters()).toMatchObject({ B: 1, C: 2, A: 3, HL: 0xc002 })
    expect(run('ld hl,$C000\nld a,7\nld [hl+],a\nld [hl+],a\nld a,[hl-]\nld a,[hl+]\nhalt').getRegisters().HL).toBe(0xc002)
    expect(run('ld a,9\nld [$C123],a\nld sp,$ABCD\nld [$C200],sp\nhalt').memory[0xc200]).toBe(0xcd)
    expect(run('ld a,5\nldh [$FF90],a\nld c,$91\nld a,6\nldh [c],a\nldh a,[$FF90]\nld b,a\nldh a,[c]\nhalt').getRegisters()).toMatchObject({ B: 5, A: 6 })
  })
  it('jumps, calls and returns, taken and not taken', () => {
    expect(regs('ld a,1\ncp 1\njr z,ok\nld b,9\nok: halt').B).toBe(0)
    expect(regs('ld a,1\ncp 2\njr z,ok\nld b,9\nok: halt').B).toBe(9)
    expect(regs('xor a\njp nz,x\nld b,1\nx: scf\njp c,y\nld b,2\ny: halt').B).toBe(1)
    expect(regs('ld hl,there\njp hl\nld b,1\nthere: ld c,2\nhalt').C).toBe(2)
    expect(regs('call nz,f\nld b,1\nhalt\nf: ld c,7\nret').C).toBe(7)
    expect(regs('xor a\ncall nz,f\nld b,1\nhalt\nf: ld c,7\nret').C).toBe(0)
    expect(regs('call f\nhalt\nf: scf\nret nc\nld b,3\nret c').B).toBe(3)
    expect(regs('ld sp,$C100\nld bc,$1234\npush bc\npop de\nhalt').DE).toBe(0x1234)
    expect(regs('ld sp,$C100\nld a,$5A\nscf\npush af\npop bc\nhalt').BC).toBe(0x5a10)
    expect(regs('ld sp,$C100\nld bc,$12FF\npush bc\npop af\nhalt').F).toBe(0xf0)
  })
  it('RST pushes the return address and jumps to the restart vector', () => {
    const cpu = new Sm83Cpu()
    cpu.mem[0x150] = 0xff // RST $38
    cpu.pc = 0x150
    cpu.step()
    expect(cpu.pc).toBe(0x38)
    expect(cpu.read16(cpu.sp)).toBe(0x151)
  })
  it('tracks the interrupt master switch and STOP', () => {
    const cpu = new Sm83Cpu()
    cpu.mem.set([0xfb, 0x00, 0x00], 0x150)
    cpu.pc = 0x150
    cpu.step()
    expect(cpu.ime).toBe(false) // EI takes effect after the next instruction
    cpu.step()
    expect(cpu.ime).toBe(true)
    cpu.mem.set([0xf3, 0xd9], 0x153)
    cpu.pc = 0x153
    cpu.step()
    expect(cpu.ime).toBe(false)
    cpu.sp = 0xc000
    cpu.write16(0xc000, 0x0200)
    cpu.step() // RETI
    expect(cpu.pc).toBe(0x0200)
    expect(cpu.ime).toBe(true)
    expect(runProgram('stop').halted).toBe(true)
  })
  it('refuses the opcodes the Game Boy does not have', () => {
    for (const op of [0xd3, 0xdb, 0xdd, 0xe3, 0xe4, 0xeb, 0xec, 0xed, 0xf4, 0xfc, 0xfd]) {
      const cpu = new Sm83Cpu()
      cpu.mem[0x150] = op
      cpu.pc = 0x150
      expect(() => cpu.step()).toThrow(/not a Game Boy instruction/)
    }
  })
  it('counts the cycles each instruction takes', () => {
    const cpu = new Sm83Cpu()
    const cycles = (bytes) => { cpu.mem.set(bytes, 0x150); cpu.pc = 0x150; cpu.f = 0; cpu.step(); return cpu.cycles }
    expect(cycles([0x00])).toBe(1)
    expect(cycles([0x3e, 5])).toBe(2)
    expect(cycles([0xcd, 0x00, 0x02])).toBe(6)
    expect(cycles([0x20, 0x05])).toBe(3) // JR NZ taken
    cpu.f = FLAG.Z
    cpu.mem.set([0x20, 0x05], 0x150); cpu.pc = 0x150; cpu.step()
    expect(cpu.cycles).toBe(2) // not taken
    expect(cycles([0xcb, 0x36])).toBe(4) // SWAP [HL]
  })
})
