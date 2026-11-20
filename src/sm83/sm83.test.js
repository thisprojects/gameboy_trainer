import { describe, it, expect } from 'vitest'
import { assemble } from './assembler.js'
import { runProgram } from './runner.js'

const bytes = (src) => assemble(src).segments.flatMap((s) => s.bytes)

describe('assembler encodings (real SM83 opcodes)', () => {
  it('encodes the Game Boy specific instructions', () => {
    expect(bytes('ld a,[hl+]')).toEqual([0x2a])
    expect(bytes('ld [hl-],a')).toEqual([0x32])
    expect(bytes('ldi a,[hl]')).toEqual([0x2a])
    expect(bytes('ldh [$FF40],a')).toEqual([0xe0, 0x40])
    expect(bytes('ldh a,[rLY]')).toEqual([0xf0, 0x44])
    expect(bytes('ldh [c],a')).toEqual([0xe2])
    expect(bytes('ldh a,[c]')).toEqual([0xf2])
    expect(() => assemble('ld [c],a')).toThrow(/LDH/)
    expect(bytes('ld [$C000],a')).toEqual([0xea, 0x00, 0xc0])
    expect(bytes('ld hl,sp+2')).toEqual([0xf8, 0x02])
    expect(bytes('add sp,-2')).toEqual([0xe8, 0xfe])
    expect(bytes('ld [$C000],sp')).toEqual([0x08, 0x00, 0xc0])
    expect(bytes('swap a')).toEqual([0xcb, 0x37])
    expect(bytes('reti')).toEqual([0xd9])
    expect(bytes('stop')).toEqual([0x10, 0x00])
  })
  it('assembles HALT as a single byte, like rgbasm 1.0', () => {
    expect(bytes('halt')).toEqual([0x76])
  })
  it('accepts RGBDS 1.0 DEF ... EQU, and rejects labels that are instruction names', () => {
    expect(bytes('DEF SIZE EQU 5\nld a,SIZE')).toEqual([0x3e, 0x05])
    expect(() => assemble('swap: nop')).toThrow(/instruction or directive name/)
    expect(() => assemble('fail: nop')).toThrow(/instruction or directive name/)
  })
  it('keeps the shared encodings', () => {
    expect(bytes('ld a,5')).toEqual([0x3e, 0x05])
    expect(bytes('ld b,c')).toEqual([0x41])
    expect(bytes('add a,b\nsub 3\ncp [hl]')).toEqual([0x80, 0xd6, 0x03, 0xbe])
    expect(bytes('top: jr nz,top')).toEqual([0x20, 0xfe])
    expect(bytes('jr c,top\ntop: nop')).toEqual([0x38, 0x00, 0x00])
    expect(bytes('push af\npop bc')).toEqual([0xf5, 0xc1])
    expect(bytes('bit 7,h\nset 0,[hl]')).toEqual([0xcb, 0x7c, 0xcb, 0xc6])
  })
  it('rejects Z80-only instructions with a helpful message', () => {
    expect(() => assemble('ldir')).toThrow(/Z80 instruction/)
    expect(() => assemble('    djnz foo')).toThrow(/DEC B/)
    expect(() => assemble('ld a,[ix+1]')).toThrow()
    expect(() => assemble('jp po,0')).toThrow()
  })
  it('only allows DS in RAM sections', () => {
    expect(() => assemble('SECTION "v", WRAM0\nx: db 1')).toThrow(/RAM/)
    const p = assemble('nop\nSECTION "v", WRAM0\nx: ds 2\ny: ds 1\nSECTION "c", ROM0\nhalt')
    expect(p.symbols.get('x')).toBe(0xc000)
    expect(p.symbols.get('y')).toBe(0xc002)
    expect(p.symbols.get('rly')).toBe(0xff44)
  })
})

describe('CPU and machine', () => {
  it('has only Z N H C flags', () => {
    const { machine } = runProgram('ld a,$FF\nadd a,1\nhalt')
    expect(machine.getRegisters().F).toBe(0xb0) // Z, H, C
  })
  it('walks an array with [HL+] and stops at the 0 terminator', () => {
    const { machine } = runProgram('ld hl,list\nld d,0\nn: ld a,[hl+]\nor a\njr z,done\nadd a,d\nld d,a\njr n\ndone: halt\nlist: db 4,9,15,2,0')
    expect(machine.getRegisters().D).toBe(30)
  })
  it('SWAP exchanges nibbles; RLCA clears Z', () => {
    const { machine } = runProgram('ld a,$A5\nswap a\nld b,a\nxor a\nrlca\nhalt')
    expect(machine.getRegisters().B).toBe(0x5a)
    expect(machine.getRegisters().F & 0x80).toBe(0)
  })
  it('LDH and the stack reach HRAM', () => {
    const { machine } = runProgram('ld a,7\nldh [$FF80],a\nld bc,$1234\npush bc\npop de\nhalt')
    expect(machine.memory[0xff80]).toBe(7)
    expect(machine.getRegisters().DE).toBe(0x1234)
    expect(machine.getRegisters().SP).toBe(0xfffe)
  })
  it('prints through the serial port', () => {
    const { output } = runProgram('ld a,"A"\nldh [rSB],a\nld a,$81\nldh [rSC],a\nld a,10\nldh [rSB],a\nld a,$81\nldh [rSC],a\nhalt')
    expect(output).toBe('A\n')
  })
  it('refuses to write to ROM, and LY reaches vertical blank', () => {
    expect(() => runProgram('ld a,1\nld [data],a\nhalt\ndata: db 0')).toThrow(/ROM/)
    const { machine } = runProgram('w: ldh a,[rLY]\ncp 144\njr c,w\nhalt')
    expect(machine.getRegisters().A).toBe(144)
  })
  it('DAA adjusts BCD', () => {
    const { machine } = runProgram('ld a,$19\nadd a,$28\ndaa\nhalt')
    expect(machine.getRegisters().A).toBe(0x47)
  })
})
