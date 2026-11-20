// The Game Boy's hardware registers (RGBDS's hardware.inc names without the leading "r"): the one table the
// machine, the picture renderer, the assembler's predefined names and the checking tools all share.
export const IO = {
  P1: 0xff00, SB: 0xff01, SC: 0xff02, DIV: 0xff04, TIMA: 0xff05, TMA: 0xff06, TAC: 0xff07, IF: 0xff0f,
  LCDC: 0xff40, STAT: 0xff41, SCY: 0xff42, SCX: 0xff43, LY: 0xff44, LYC: 0xff45, DMA: 0xff46,
  BGP: 0xff47, OBP0: 0xff48, OBP1: 0xff49, WY: 0xff4a, WX: 0xff4b, IE: 0xffff,
}

// The assembler's predefined symbols: rP1, rSB, rSC ... in lower case, since labels are case-insensitive.
export const HARDWARE = Object.fromEntries(Object.entries(IO).map(([name, addr]) => [`r${name.toLowerCase()}`, addr]))
