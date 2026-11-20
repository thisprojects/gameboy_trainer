// Draws the Game Boy's screen from video memory, the way the DMG picture processor would: the background layer
// (tile map + tile data + scrolling + BGP palette), the window layer (a second map that can cover the right and
// bottom of the screen) and the sprites (OAM + OBP palettes). A picture is 160 x 144 shades, 0 (lightest) to 3.
//
//   LCDC ($FF40): bit 7 LCD on, bit 6 window map at $9C00 (else $9800), bit 5 window on,
//                 bit 4 tile data at $8000 (else $8800 with signed numbers), bit 3 background map at $9C00 (else $9800),
//                 bit 2 sprites 8x16 (else 8x8), bit 1 sprites on, bit 0 background and window on.
//
// renderLine draws one line, which is what the machine does as the screen is drawn (so changes made between lines
// show up); renderFrame draws all 144 lines from the current state, for showing a program's final picture.
import { IO } from './registers.js'

export const WIDTH = 160
export const HEIGHT = 144

const { LCDC, SCY, SCX, BGP, OBP0, OBP1, WY, WX } = IO
const OAM = 0xfe00

// The colour number (0-3) of pixel `col` (0-7, left to right) in row `row` of a tile at `addr`.
function tilePixel(mem, addr, row, col) {
  const lo = mem[addr + row * 2]
  const hi = mem[addr + row * 2 + 1]
  const bit = 7 - col
  return (((hi >> bit) & 1) << 1) | ((lo >> bit) & 1)
}

// The address of a background or window tile's data, given its number from the map.
const tileAddress = (lcdc, id) => (lcdc & 0x10 ? 0x8000 + id * 16 : 0x9000 + ((id << 24) >> 24) * 16)

// True when the program has put anything in video memory or sprite memory, so a picture is worth showing.
export function usesVideo(mem) {
  for (let a = 0x8000; a < 0xa000; a++) if (mem[a]) return true
  for (let a = OAM; a < OAM + 0xa0; a++) if (mem[a]) return true
  return false
}

// Draws line `y` into `pixels` (a WIDTH x HEIGHT array of shades). `state.windowLine` counts the lines of the window
// drawn so far this frame (the window has its own line counter); start each frame with { windowLine: 0 }.
export function renderLine(mem, y, state, pixels) {
  const lcdc = mem[LCDC]
  const base = y * WIDTH
  const bgColour = new Uint8Array(WIDTH) // colour numbers, needed for sprite priority
  if (!(lcdc & 0x80)) { pixels.fill(0, base, base + WIDTH); return }

  if (lcdc & 0x01) {
    const bgp = mem[BGP]
    const mapBase = lcdc & 0x08 ? 0x9c00 : 0x9800
    const by = (y + mem[SCY]) & 0xff
    const scx = mem[SCX]
    for (let x = 0; x < WIDTH; x++) {
      const bx = (x + scx) & 0xff
      const id = mem[mapBase + (by >> 3) * 32 + (bx >> 3)]
      const c = tilePixel(mem, tileAddress(lcdc, id), by & 7, bx & 7)
      bgColour[x] = c
      pixels[base + x] = (bgp >> (c * 2)) & 3
    }
    // the window: a second map, drawn from (WX - 7, WY) to the bottom right corner
    const wx = mem[WX] - 7
    if ((lcdc & 0x20) && y >= mem[WY] && wx < WIDTH) {
      const winMap = lcdc & 0x40 ? 0x9c00 : 0x9800
      const row = state.windowLine
      for (let x = Math.max(wx, 0); x < WIDTH; x++) {
        const wxIn = x - wx
        const id = mem[winMap + (row >> 3) * 32 + (wxIn >> 3)]
        const c = tilePixel(mem, tileAddress(lcdc, id), row & 7, wxIn & 7)
        bgColour[x] = c
        pixels[base + x] = (bgp >> (c * 2)) & 3
      }
      state.windowLine++
    }
  } else {
    pixels.fill(0, base, base + WIDTH) // the background is off: blank
  }

  if (lcdc & 0x02) {
    const tall = (lcdc & 0x04) !== 0
    const height = tall ? 16 : 8
    // At most ten sprites are drawn on a line (the first ten in sprite memory), and where they overlap
    // the one with the smaller X (then the earlier entry) is in front.
    const onLine = []
    for (let i = 0; i < 40 && onLine.length < 10; i++) {
      const top = mem[OAM + i * 4] - 16
      if (y >= top && y < top + height) onLine.push(i)
    }
    onLine.sort((a, b) => mem[OAM + b * 4 + 1] - mem[OAM + a * 4 + 1] || b - a) // back to front
    for (const i of onLine) {
      const top = mem[OAM + i * 4] - 16
      const left = mem[OAM + i * 4 + 1] - 8
      let tile = mem[OAM + i * 4 + 2]
      const attr = mem[OAM + i * 4 + 3]
      const palette = mem[attr & 0x10 ? OBP1 : OBP0]
      let row = y - top
      if (attr & 0x40) row = height - 1 - row // flipped upside down
      if (tall) tile &= 0xfe
      const addr = 0x8000 + tile * 16
      for (let col = 0; col < 8; col++) {
        const x = left + col
        if (x < 0 || x >= WIDTH) continue
        const c = tilePixel(mem, addr, row, attr & 0x20 ? 7 - col : col)
        if (c === 0) continue // colour 0 is transparent
        if ((attr & 0x80) && bgColour[x] !== 0) continue // behind the background
        pixels[base + x] = (palette >> (c * 2)) & 3
      }
    }
  }
}

export function renderFrame(mem) {
  const pixels = new Uint8Array(WIDTH * HEIGHT)
  if (!(mem[LCDC] & 0x80)) return { on: false, pixels } // the LCD is off: a blank screen
  const state = { windowLine: 0 }
  for (let y = 0; y < HEIGHT; y++) renderLine(mem, y, state, pixels)
  return { on: true, pixels }
}
