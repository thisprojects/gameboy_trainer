import { assemble, CODE_START } from './assembler.js'

// Builds a Game Boy cartridge image (a 32 KB ROM with no memory bank controller) from an assembled program, so it
// can be run in any emulator or on a flash cartridge. The trainer supplies the header the lessons skip over:
//   $0100  NOP, JP to your first instruction     $0104  the Nintendo logo (checked by the boot ROM)
//   $0134  the title                              $0147  cartridge type 0 (ROM only), ROM size 0 (32 KB)
//   $014D  the header checksum                    $014E  the global checksum (not checked by the hardware)
export const ROM_SIZE = 0x8000

const LOGO = [
  0xce, 0xed, 0x66, 0x66, 0xcc, 0x0d, 0x00, 0x0b, 0x03, 0x73, 0x00, 0x83, 0x00, 0x0c, 0x00, 0x0d,
  0x00, 0x08, 0x11, 0x1f, 0x88, 0x89, 0x00, 0x0e, 0xdc, 0xcc, 0x6e, 0xe6, 0xdd, 0xdd, 0xd9, 0x99,
  0xbb, 0xbb, 0x67, 0x63, 0x6e, 0x0e, 0xec, 0xcc, 0xdd, 0xdc, 0x99, 0x9f, 0xbb, 0xb9, 0x33, 0x3e,
]

// The header checksum: x = 0; for each byte from $0134 to $014C, x = x - byte - 1.
export function headerChecksum(rom) {
  let x = 0
  for (let i = 0x134; i <= 0x14c; i++) x = (x - rom[i] - 1) & 0xff
  return x
}

// Builds the ROM image for a program returned by assemble(). `title` is up to 15 upper-case letters, digits or spaces.
export function buildRom(program, title = 'TRAINER') {
  const rom = new Uint8Array(ROM_SIZE)
  for (const seg of program.segments) {
    if (seg.addr + seg.bytes.length > ROM_SIZE) throw new Error('The program does not fit in a 32 KB ROM')
    rom.set(seg.bytes, seg.addr)
  }
  rom.set([0x00, 0xc3, program.entry & 0xff, program.entry >> 8], 0x100) // NOP, JP entry
  rom.set(LOGO, 0x104)
  for (let i = 0; i < 15; i++) rom[0x134 + i] = i < title.length ? title.toUpperCase().charCodeAt(i) : 0
  rom[0x14a] = 0x01 // sold outside Japan
  rom[0x14d] = headerChecksum(rom)
  let sum = 0
  for (let i = 0; i < ROM_SIZE; i++) if (i !== 0x14e && i !== 0x14f) sum += rom[i]
  rom[0x14e] = (sum >> 8) & 0xff
  rom[0x14f] = sum & 0xff
  return rom
}

// Assembles source text straight into a ROM image.
export function assembleRom(source, title) {
  const program = assemble(source)
  if (program.entry < CODE_START) throw new Error('The program has no code at $0150 or above to start from')
  return buildRom(program, title)
}
