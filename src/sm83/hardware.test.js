import { describe, it, expect } from 'vitest'
import { runProgram } from './runner.js'
import { renderFrame, usesVideo, WIDTH } from './ppu.js'
import { TICKS_PER_FRAME } from './machine.js'

describe('the screen clock', () => {
  it('LY counts lines as time passes, and the LCD starts on', () => {
    const { machine } = runProgram('wait: ldh a,[rLY]\ncp 144\njr c,wait\nld b,a\nhalt')
    expect(machine.getRegisters().B).toBe(144)
    // the program starts 90 ticks into line 0, so line 144 begins 90 ticks sooner than 144 whole lines
    expect(machine.clock).toBeGreaterThanOrEqual(144 * 456 - 90)
    expect(machine.clock).toBeLessThan(145 * 456 - 90)
  })
  it('turning the LCD off outside vertical blank is an error; inside it is fine', () => {
    expect(() => runProgram('xor a\nldh [rLCDC],a\nhalt')).toThrow(/vertical blank/)
    const ok = 'w: ldh a,[rLY]\ncp 144\njr c,w\nxor a\nldh [rLCDC],a\nhalt'
    expect(runProgram(ok).machine.memory[0xff40]).toBe(0)
  })
})

describe('interrupts', () => {
  // The vector at $0040 jumps to the handler; the handler counts frames in high RAM.
  const program = (count) => `
SECTION "vblank", ROM0[$40]
        jp handler
SECTION "main", ROM0
        xor a
        ldh [rIF],a
        ldh [hCount],a
        ld a,1
        ldh [rIE],a
        ei
wait:   ldh a,[hCount]
        cp ${count}
        jr nz,wait
        di
        halt
handler: ldh a,[hCount]
        inc a
        ldh [hCount],a
        reti
SECTION "fast", HRAM
hCount: ds 1`
  it('runs the vertical-blank handler once per frame', () => {
    const { machine, halted } = runProgram(program(3))
    expect(halted).toBe(true)
    expect(machine.memory[0xff80]).toBe(3)
    expect(machine.clock).toBeGreaterThan(2 * TICKS_PER_FRAME)
    expect(machine.clock).toBeLessThan(4 * TICKS_PER_FRAME)
  })
  it('HALT with interrupts on sleeps until the handler runs; with them off the program ends', () => {
    const sleeping = `
SECTION "vblank", ROM0[$40]
        jp handler
SECTION "main", ROM0
        xor a
        ldh [rIF],a
        ld a,1
        ldh [rIE],a
        ei
        halt
        ld b,7
        di
        halt
handler: reti`
    const r = runProgram(sleeping)
    expect(r.halted).toBe(true)
    expect(r.machine.getRegisters().B).toBe(7)
    expect(runProgram('halt').machine.clock).toBeLessThan(100)
  })
  it('EI takes effect after the next instruction', () => {
    const { machine } = runProgram(`
SECTION "vblank", ROM0[$40]
        jp handler
SECTION "main", ROM0
        ld a,1
        ldh [rIE],a
        ld a,1
        ldh [rIF],a
        ei
        ld b,5
        ld c,6
        di
        halt
handler: ld d,9
        reti`)
    // IF was already pending, so the handler runs right after the instruction following EI (LD B,5)
    expect(machine.getRegisters().D).toBe(9)
    expect(machine.getRegisters().B).toBe(5)
  })
  it('rejects code in the vector area that spills into the header', () => {
    expect(() => runProgram('SECTION "v", ROM0[$F8]\nnop\nnop\nnop\nnop\nnop\nnop\nnop\nnop\nnop\nnop\nSECTION "m", ROM0\nhalt')).toThrow(/vector area/)
    expect(() => runProgram('SECTION "v", ROM0[$100]\nhalt')).toThrow(/header/)
  })
})

describe('the timer', () => {
  it('TIMA counts at the chosen rate and DIV runs, and DIV resets when written', () => {
    const { machine } = runProgram('ld a,5\nldh [rTAC],a\nxor a\nldh [rTIMA],a\nld b,100\nspin: dec b\njr nz,spin\nldh a,[rTIMA]\nld c,a\nldh [rDIV],a\nldh a,[rDIV]\nld d,a\nhalt')
    expect(machine.getRegisters().C).toBeGreaterThan(10) // about 100 x 4 cycles x 4 ticks / 16
    expect(machine.getRegisters().D).toBe(0)
  })
})

describe('the joypad', () => {
  const read = (select, buttons) => runProgram(`ld a,${select}\nldh [rP1],a\nldh a,[rP1]\nld b,a\nhalt`, { buttons }).machine.getRegisters().B
  it('reads buttons and directions as active-low bits', () => {
    expect(read(0x20, ['RIGHT', 'UP'])).toBe(0xc0 | 0x20 | 0b1010) // directions selected: right (bit 0) and up (bit 2) read 0
    expect(read(0x10, ['A', 'START'])).toBe(0xc0 | 0x10 | 0b0110)
    expect(read(0x20, [])).toBe(0xef)
    expect(read(0x30, ['A'])).toBe(0xff)
  })
})

describe('video memory access', () => {
  it('stops a write to VRAM or OAM while the screen is being drawn, and allows it in vertical blank or with the LCD off', () => {
    const burn = 'ld b,6\nspin: dec b\njr nz,spin\n' // about 100 ticks: into the drawing stage of line 0
    expect(() => runProgram(burn + 'ld a,1\nld [$8000],a\nhalt')).toThrow(/video RAM/)
    expect(() => runProgram('ld a,1\nld [$FE00],a\nhalt')).toThrow(/sprite memory/)
    const wait = 'w: ldh a,[rLY]\ncp 144\njr c,w\n'
    expect(runProgram(wait + 'ld a,1\nld [$8000],a\nld [$FE00],a\nhalt').machine.memory[0x8000]).toBe(1)
    expect(runProgram(wait + 'xor a\nldh [rLCDC],a\nld a,2\nld [$9800],a\nhalt').machine.memory[0x9800]).toBe(2)
  })
})

describe('OAM DMA', () => {
  const routine = `
        ld hl,dma_code
        ld de,$FF80
        ld b,dma_end-dma_code
copy:   ld a,[hl+]
        ld [de],a
        inc de
        dec b
        jr nz,copy
        ld hl,$C000
        ld a,7
        ld [hl],a
        ld hl,$C09F
        ld [hl],a
        ld a,$C0
        call $FF80
        halt
dma_code:
        ldh [rDMA],a
        ld a,40
wait:   dec a
        jr nz,wait
        ret
dma_end:`
  it('copies 160 bytes from the page named in rDMA when run from high RAM', () => {
    const { machine } = runProgram(routine)
    expect(machine.memory[0xfe00]).toBe(7)
    expect(machine.memory[0xfe9f]).toBe(7)
  })
  it('stops a program that touches anything but high RAM while the copy is going', () => {
    expect(() => runProgram('ld a,$C0\nldh [rDMA],a\nnop\nhalt')).toThrow(/OAM DMA/)
    expect(() => runProgram('ld hl,$FF80\nld a,$C0\nldh [rDMA],a\nld [$C000],a\nhalt')).toThrow(/OAM DMA|read/)
  })
})

describe('the picture', () => {
  const setup = (code) => runProgram(code).machine.memory
  it('draws background tiles through the map, the palette and scrolling', () => {
    // tile 1 is a left-half-black square: every row $F0,$F0 = colour 3 in the left four pixels
    const mem = new Uint8Array(0x10000)
    mem[0xff40] = 0x91; mem[0xff47] = 0xe4 // identity palette
    for (let r = 0; r < 8; r++) { mem[0x8010 + r * 2] = 0xf0; mem[0x8010 + r * 2 + 1] = 0xf0 }
    mem[0x9800] = 1
    const { on, pixels } = renderFrame(mem)
    expect(on).toBe(true)
    expect([...pixels.slice(0, 8)]).toEqual([3, 3, 3, 3, 0, 0, 0, 0])
    mem[0xff43] = 2 // scroll the background left by two pixels
    expect([...renderFrame(mem).pixels.slice(0, 8)]).toEqual([3, 3, 0, 0, 0, 0, 0, 0])
    mem[0xff43] = 0
    mem[0xff47] = 0x1b // inverted palette
    expect(renderFrame(mem).pixels[0]).toBe(0)
  })
  it('draws sprites at (x-8, y-16) with transparency, flips and the LCD-off blank', () => {
    const mem = new Uint8Array(0x10000)
    mem[0xff40] = 0x93; mem[0xff48] = 0xe4
    for (let r = 0; r < 8; r++) { mem[0x8010 + r * 2] = 0xf0; mem[0x8010 + r * 2 + 1] = 0x00 } // colour 1 on the left
    mem.set([16 + 5, 8 + 3, 1, 0], 0xfe00) // y=5, x=3
    let img = renderFrame(mem).pixels
    expect([...img.slice(5 * WIDTH + 3, 5 * WIDTH + 11)]).toEqual([1, 1, 1, 1, 0, 0, 0, 0])
    expect(img[4 * WIDTH + 3]).toBe(0)
    mem[0xfe03] = 0x20 // flip left-right
    img = renderFrame(mem).pixels
    expect([...img.slice(5 * WIDTH + 3, 5 * WIDTH + 11)]).toEqual([0, 0, 0, 0, 1, 1, 1, 1])
    mem[0xff40] = 0x13
    expect(renderFrame(mem).on).toBe(false)
  })
  it('notices when a program has used video memory', () => {
    expect(usesVideo(setup('halt'))).toBe(false)
    const mem = setup('halt')
    mem[0x9801] = 1 // what a program would have written
    expect(usesVideo(mem)).toBe(true)
    expect(() => setup('ld a,1\nld [$8000],a\nhalt')).toThrow(/video RAM/) // not allowed this early: the screen is drawing
  })
})

describe('ROM export', () => {
  const source = 'ld a,"H"\nldh [rSB],a\nld a,$81\nldh [rSC],a\nld a,"i"\nldh [rSB],a\nld a,$81\nldh [rSC],a\nhalt'
  it('builds a 32 KB cartridge with a valid header and a jump to the program', async () => {
    const { assembleRom, headerChecksum, ROM_SIZE } = await import('./rom.js')
    const rom = assembleRom(source, 'hello')
    expect(rom.length).toBe(ROM_SIZE)
    expect([...rom.slice(0x100, 0x104)]).toEqual([0x00, 0xc3, 0x50, 0x01])
    expect(rom[0x104]).toBe(0xce)
    expect(String.fromCharCode(...rom.slice(0x134, 0x139))).toBe('HELLO')
    expect(rom[0x14d]).toBe(headerChecksum(rom))
    let sum = 0
    for (let i = 0; i < rom.length; i++) if (i !== 0x14e && i !== 0x14f) sum += rom[i]
    expect((rom[0x14e] << 8) | rom[0x14f]).toBe(sum & 0xffff)
  })
  it('runs as a real cartridge: the jump at $0100 reaches the program', async () => {
    const { assembleRom } = await import('./rom.js')
    const { Machine } = await import('./machine.js')
    const m = new Machine({ cartridge: true })
    m.loadCartridge(assembleRom(source))
    m.run(10000)
    expect(m.output).toBe('Hi')
  })
  it('keeps interrupt vectors, and refuses a program that does not fit or has nothing to run', async () => {
    const { assembleRom, buildRom } = await import('./rom.js')
    const rom = assembleRom('SECTION "v", ROM0[$40]\nreti\nSECTION "m", ROM0[$150]\nnop\nhalt')
    expect(rom[0x40]).toBe(0xd9)
    expect(() => buildRom({ segments: [{ addr: 0x7ff0, bytes: new Array(32).fill(0) }], entry: 0x150 })).toThrow(/32 KB/)
    expect(() => assembleRom('SECTION "v", ROM0[$40]\nreti')).toThrow(/no code/)
  })
})

describe('ending a program', () => {
  it('a trainer program ends at HALT with interrupts off, even when an interrupt is enabled and pending', () => {
    const r = runProgram('ld a,1\nldh [rIE],a\nhalt\nld b,9\nhalt')
    expect(r.halted).toBe(true)
    expect(r.machine.getRegisters().B).toBe(0) // it did not run on past the HALT
  })
  it('a real cartridge does run on: HALT does not sleep while an enabled interrupt is pending', async () => {
    const { Machine } = await import('./machine.js')
    const { assembleRom } = await import('./rom.js')
    const m = new Machine({ cartridge: true })
    m.loadCartridge(assembleRom('ld a,1\nldh [rIE],a\nhalt\nnop\nld b,9\nhalt'))
    m.run(2000)
    expect(m.getRegisters().B).toBe(9)
  })
})
