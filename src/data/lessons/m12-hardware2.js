import { startWith, hints, PUTC, BOX, db } from './helpers.js'
import { headerChecksum } from '../../sm83/rom.js'

// A glyph is eight rows of one bit per pixel; as a tile it is drawn in the darkest colour (both bit planes equal).
const glyph = (rows) => rows.flatMap((r) => [r, r])
const BLANK = new Array(16).fill(0)
const FONT = [
  ...BLANK,
  ...glyph([0x42, 0x42, 0x42, 0x7e, 0x42, 0x42, 0x42, 0x00]), // tile 1: H
  ...glyph([0x3c, 0x18, 0x18, 0x18, 0x18, 0x18, 0x3c, 0x00]), // tile 2: I
  ...glyph([0x18, 0x18, 0x18, 0x18, 0x18, 0x00, 0x18, 0x00]), // tile 3: !
]
const FONT_DB = db(FONT)
// Four rows of colours 0, 1, 2 and 3 (twice): a ramp that shows what a palette does.
const RAMP = [0x00, 0x00, 0xff, 0x00, 0x00, 0xff, 0xff, 0xff, 0x00, 0x00, 0xff, 0x00, 0x00, 0xff, 0xff, 0xff]

const WAIT = `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; wait for vertical blank`

export default [
  {
    id: 'palettes',
    title: 'Palettes: choosing the shades',
    module: 'More Game Boy hardware',
    intro: 'A tile only says which of four colours each pixel is. A palette register says which shade each colour becomes.',
    content: [
      { type: 'text', text: 'Three registers hold palettes: `rBGP` (`$FF47`) for the background and window, and `rOBP0` (`$FF48`) and `rOBP1` (`$FF49`) for sprites. Each is one byte holding four 2-bit shades. Colour 0 takes bits 1-0, colour 1 takes bits 3-2, colour 2 takes bits 5-4 and colour 3 takes bits 7-6. A shade is 0 (lightest) to 3 (darkest).' },
      {
        type: 'table',
        head: ['Value', 'Binary', 'Colours 0, 1, 2, 3 become'],
        rows: [['$E4', '11 10 01 00', 'shades 0, 1, 2, 3: light to dark, unchanged'], ['$1B', '00 01 10 11', 'shades 3, 2, 1, 0: the picture inverted'], ['$FC', '11 11 11 00', 'shades 0, 3, 3, 3: the starting value'], ['$00', '00 00 00 00', 'every colour the lightest: a blank screen']],
      },
      { type: 'text', text: 'Changing a palette changes every pixel of that kind at once, with no need to touch the tiles, which makes fades and flashes cheap. A sprite\'s colour 0 is always transparent whatever its palette says. Unlike video memory, the palette registers can be written at any time.' },
      {
        type: 'code',
        code: `${WAIT}
        XOR A
        LDH [rLCDC],A   ; LCD off
        LD HL,ramp
        LD DE,$8010     ; tile 1
        LD B,16
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD A,1
        LD [$9800],A    ; tile 1 at the top-left
        LD A,$1B
        LDH [rBGP],A    ; inverted: the ramp now runs dark to light
        LD A,$91
        LDH [rLCDC],A
        HALT
ramp:
${db(RAMP)}`,
        caption: 'Rows of colours 0, 1, 2 and 3. Try $E4 and $FC to see how the shades change.',
      },
    ],
    task: ['Set the background palette so that colour 0 is the darkest shade (3), colour 1 the lightest (0), colour 2 shade 2 and colour 3 shade 1.', 'Leave the value in rBGP.'],
    starterCode: startWith('rBGP is $FF47: colour 0 in bits 1-0, colour 1 in bits 3-2, colour 2 in bits 5-4, colour 3 in bits 7-6'),
    hints: hints(
      ['Write each colour\'s shade as two bits: colour 0 = 11, colour 1 = 00, colour 2 = 10, colour 3 = 01. Put colour 3 on the left: %01100011.', 'Load the byte into A and store it with LDH [rBGP],A.'],
      'Colours 3, 2, 1, 0 are shades 1, 2, 0, 3: %01100011 is $63.',
      `        LD A,%01100011  ; colour 3 -> 1, colour 2 -> 2, colour 1 -> 0, colour 0 -> 3
        LDH [rBGP],A
        HALT`,
    ),
    tests: [{ name: 'rBGP is $63', expect: { memory: { 0xff47: [0x63] } } }],
  },
  {
    id: 'text-on-screen',
    title: 'Putting text on the screen',
    module: 'More Game Boy hardware',
    intro: 'The Game Boy has no text mode. To show a letter you draw a tile that looks like it, and text is a row of map entries.',
    content: [
      { type: 'text', text: 'A letter is just a tile whose pixels form the shape, so a **font** is a set of tiles loaded into video memory, one per character. A line of text is then a run of tile numbers in the background map. Programs usually keep the tile numbers in the same order as the characters in the font, so the character code minus a start value is the tile number.' },
      { type: 'text', text: 'Here a font of four tiles (blank, H, I and !) is copied to `$8000`, and the message `H I ! blank H` is copied to the map on the second row, starting at the third column. The address is `$9800 + 1 x 32 + 2 = $9822`.' },
      {
        type: 'code',
        code: `${WAIT}
        XOR A
        LDH [rLCDC],A   ; LCD off while loading
        LD HL,font
        LD DE,$8000     ; tile 0 onwards
        LD B,64         ; four tiles of 16 bytes
copy1:  LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy1
        LD HL,message
        LD DE,$9822     ; map row 1, column 2
        LD B,5
copy2:  LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy2
        LD A,$E4
        LDH [rBGP],A
        LD A,$91
        LDH [rLCDC],A   ; LCD on
        HALT
message: DB 1,2,3,0,1   ; H I ! (blank) H
font:
${FONT_DB}`,
        caption: 'Each glyph is eight rows; a row byte is written twice (both bit planes) so the pixels use the darkest colour.',
      },
      { type: 'tip', text: 'RGBDS has a `CHARMAP` directive to turn text in your source into tile numbers automatically. The trainer does not, so here the message is written as tile numbers.' },
    ],
    task: ['The font (blank, H, I, !) is already loaded as tiles 0 to 3.', 'Create a message called message in ROM holding the tile numbers 1, 2, 3 (the word HI!), and copy it to the second row of the background map, starting at the third column ($9822). Do it in vertical blank.'],
    starterCode: startWith('define message (3 tile numbers) after HALT', 'the second map row, third column is $9822', 'change the map only in vertical blank'),
    hints: hints(
      ['The message is three bytes: DB 1,2,3. Copy them with a loop (HL source, DE = $9822, B = 3).', 'Wait for vertical blank first. Three bytes are copied well within it.'],
      'Wait for vertical blank, then copy three bytes to $9822.',
      `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        LD HL,message
        LD DE,$9822     ; row 1, column 2
        LD B,3
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        HALT
message: DB 1,2,3`,
    ),
    tests: [{ name: 'HI! is on the second row', setup: { memory: { 0x8000: FONT } }, expect: { memory: { message: [1, 2, 3], 0x9821: [0], 0x9822: [1, 2, 3], 0x9825: [0] } } }],
  },
  {
    id: 'window-layer',
    title: 'The window: a second background',
    module: 'More Game Boy hardware',
    intro: 'The window is a separate layer that does not scroll. It is how games draw a fixed score bar over a scrolling world.',
    content: [
      { type: 'text', text: 'The window has its own map and covers part of the background from a chosen point to the bottom-right corner. `rWY` (`$FF4A`) is the top line of the window, and `rWX` (`$FF4B`) is its left edge **plus 7**, so `rWX` = 7 puts it at the left of the screen. It ignores `rSCX` and `rSCY`.' },
      { type: 'text', text: 'Two bits of `rLCDC` control it: bit 5 turns the window on, and bit 6 chooses its map, `$9C00` when set and `$9800` when clear. With the window on and its map at `$9C00`, `$91` becomes `$F1`: LCD on, window map at `$9C00`, window on, tiles from `$8000`, background on.' },
      {
        type: 'code',
        code: `${WAIT}
        XOR A
        LDH [rLCDC],A   ; LCD off
        LD HL,box
        LD DE,$8010     ; tile 1
        LD B,16
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD HL,$9C00     ; the window map
        LD B,20
        LD A,1
fill:   LD [HL+],A      ; a row of boxes
        DEC B
        JR NZ,fill
        LD A,136
        LDH [rWY],A     ; the window starts at the last tile row
        LD A,7
        LDH [rWX],A     ; at the left edge
        LD A,$E4
        LDH [rBGP],A
        LD A,$F1
        LDH [rLCDC],A   ; LCD on, window map at $9C00, window on
        HALT
box:
${db(BOX)}`,
        caption: 'A bar of boxes along the bottom of the screen that would stay put however the background scrolled.',
      },
    ],
    task: ['Make the window cover the bottom 8 lines of the screen from the left edge: rWY = 136 and rWX = 7.', 'Turn the window on, using the map at $9800 (so bit 6 stays clear): rLCDC must end as $B1.'],
    starterCode: startWith('rWY is $FF4A and rWX is $FF4B (the left edge plus 7)', 'rLCDC bit 5 turns the window on, bit 6 chooses its map'),
    hints: hints(
      ['Store 136 in rWY and 7 in rWX with LDH.', 'The window bit is bit 5 ($20). The starting rLCDC is $91, so $91 + $20 = $B1. Do not set bit 6 ($40).'],
      'Three register writes.',
      `        LD A,136
        LDH [rWY],A     ; start at line 136
        LD A,7
        LDH [rWX],A     ; at the left edge
        LD A,$B1        ; LCD on, window on (map $9800), tiles $8000, background on
        LDH [rLCDC],A
        HALT`,
    ),
    tests: [{ name: 'window at (7, 136), on', expect: { memory: { 0xff4a: [136], 0xff4b: [7], 0xff40: [0xb1] } } }],
  },
  {
    id: 'sprite-flip-tall',
    title: 'Sprite flips and tall sprites',
    module: 'More Game Boy hardware',
    intro: 'The flag byte can mirror a sprite for free, and a bit in `rLCDC` makes every sprite two tiles tall.',
    content: [
      { type: 'text', text: 'Facing left or right is the same picture mirrored, so a sprite needs only one tile. In the flag byte (the fourth byte of a sprite), bit 5 flips it left to right, bit 6 flips it upside down, bit 4 picks `rOBP1` instead of `rOBP0` and bit 7 hides it behind background colours 1 to 3.' },
      { type: 'text', text: 'Bit 2 of `rLCDC` makes all sprites 8x16 pixels: each uses two tiles, the number you give and the next one, so the lowest bit of the tile number is ignored and the tile is treated as an even number. Tall sprites need fewer sprites for a character. Setting bit 2 on top of `$93` gives `$97`.' },
      {
        type: 'code',
        code: `${WAIT}
        LD HL,$FE00     ; sprite 0, then sprite 1
        LD A,56         ; y 40 + 16
        LD [HL+],A
        LD A,32         ; x 24 + 8
        LD [HL+],A
        LD A,2          ; tile 2
        LD [HL+],A
        XOR A           ; facing right: no flags
        LD [HL+],A
        LD A,56
        LD [HL+],A
        LD A,40         ; x 32 + 8
        LD [HL+],A
        LD A,2          ; the same tile...
        LD [HL+],A
        LD A,%00100000  ; ...flipped left-right
        LD [HL],A
        LD A,$97
        LDH [rLCDC],A   ; LCD, background, 8x16 sprites on
        HALT`,
        caption: 'The two sprites are mirror images, made from one tile pair.',
      },
    ],
    task: ['Sprite 0 is at x = 24, y = 40 using tile 2 with no flags. Sprite 1 is at x = 32, y = 40 using the same tile, flipped left to right.', 'Make the sprites 8x16 and turn them on: rLCDC must end as $97.'],
    starterCode: startWith('sprite 0 is $FE00-$FE03 and sprite 1 is $FE04-$FE07: Y+16, X+8, tile, flags', 'bit 5 of the flags flips left-right; rLCDC bit 2 makes sprites 8x16', 'change sprite memory only in vertical blank'),
    hints: hints(
      ['Sprite 0 is the bytes 56, 32, 2, 0. Sprite 1 is 56, 40, 2, %00100000.', 'LD [HL+],A stores a byte and moves on, so eight stores fill both sprites. Write $97 to rLCDC at the end.'],
      'Wait for vertical blank, store eight bytes, set rLCDC.',
      `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        LD HL,$FE00
        LD A,56         ; sprite 0: y 40 + 16
        LD [HL+],A
        LD A,32         ; x 24 + 8
        LD [HL+],A
        LD A,2          ; tile 2
        LD [HL+],A
        XOR A           ; no flags
        LD [HL+],A
        LD A,56         ; sprite 1: same row
        LD [HL+],A
        LD A,40         ; x 32 + 8
        LD [HL+],A
        LD A,2
        LD [HL+],A
        LD A,%00100000  ; flipped left-right
        LD [HL],A
        LD A,$97        ; sprites on, 8x16
        LDH [rLCDC],A
        HALT`,
    ),
    tests: [{ name: 'two mirrored tall sprites', expect: { memory: { 0xfe00: [56, 32, 2, 0, 56, 40, 2, 0x20], 0xff40: [0x97] } } }],
  },
  {
    id: 'stat-interrupt',
    title: 'Interrupting on a chosen line',
    module: 'More Game Boy hardware',
    intro: 'The screen can interrupt you when it reaches a line you pick, which is how games change the picture part-way down the screen.',
    content: [
      { type: 'text', text: '`rSTAT` (`$FF41`) and `rLYC` (`$FF45`) let the picture processor raise an interrupt. `rLYC` holds a line number, and when `rLY` reaches it the "LY = LYC" condition becomes true. Bits 3 to 6 of `rSTAT` choose which conditions raise the interrupt: bit 3 when drawing a line finishes, bit 4 at vertical blank, bit 5 at the start of a line, and bit 6 when `LY` = `LYC`. Reading the low bits tells you the screen\'s mode (bits 1-0: 0 resting, 1 vertical blank, 2 scanning sprites, 3 drawing) and bit 2 is the `LY` = `LYC` flag.' },
      { type: 'text', text: 'The interrupt itself works as in the vertical-blank lesson, with bit 1 of `rIE` and the vector at `$48`. A classic use: scroll the top of the screen one way and the rest another by changing `rSCX` in the handler. Here the handler just counts how often line 72 is reached.' },
      {
        type: 'code',
        code: `SECTION "stat vector", ROM0[$48]
        JP on_line

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A
        LDH [hHits],A
        LD A,72
        LDH [rLYC],A    ; interrupt at line 72...
        LD A,%01000000
        LDH [rSTAT],A   ; ...when LY = LYC
        LD A,%00000010
        LDH [rIE],A     ; the STAT interrupt (bit 1)
        EI
wait:   LDH A,[hHits]
        CP 3
        JR NZ,wait
        DI
        ADD A,'0'
        CALL putc       ; prints 3
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

on_line:
        PUSH AF
        LDH A,[hHits]
        INC A
        LDH [hHits],A
        POP AF
        RETI

${PUTC}

SECTION "fast", HRAM
hHits:  DS 1`,
        prints: '3',
      },
    ],
    task: ['Use the LY = LYC interrupt to count how many times the screen reaches line 100, in a variable in high RAM called hits (one byte).', 'The main program waits until it has counted 4, then turns interrupts off and stops.'],
    starterCode: startWith('STAT vector at $48: SECTION "stat vector", ROM0[$48]', 'main code at SECTION "main", ROM0[$150]', 'hits is one byte of high RAM', 'rLYC = 100, rSTAT bit 6, rIE bit 1'),
    hints: hints(
      ['You need a vector at $48 that jumps to a handler, a handler that adds 1 to hits and ends with RETI, and a main program that sets rLYC to 100, rSTAT to %01000000 and rIE to 2.', 'Clear rIF first, then EI. Wait in a loop until hits is 4, then DI and HALT.'],
      'Like the vertical-blank counter, with rLYC, rSTAT and the STAT vector.',
      `SECTION "stat vector", ROM0[$48]
        JP on_line

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A
        LDH [hits],A
        LD A,100
        LDH [rLYC],A    ; line 100
        LD A,%01000000
        LDH [rSTAT],A   ; interrupt when LY = LYC
        LD A,2
        LDH [rIE],A     ; STAT interrupt on
        EI
wait:   LDH A,[hits]
        CP 4
        JR NZ,wait
        DI
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

on_line:
        PUSH AF
        LDH A,[hits]
        INC A
        LDH [hits],A
        POP AF
        RETI

SECTION "fast", HRAM
hits:   DS 1`,
    ),
    tests: [{ name: 'four frames counted', expect: { memory: { hits: [4] }, minFrames: 3 } }],
  },
  {
    id: 'timer',
    title: 'The timer',
    module: 'More Game Boy hardware',
    intro: 'A counter that ticks at a rate you choose and interrupts when it wraps round, independent of the screen.',
    content: [
      { type: 'text', text: 'Besides the screen clock there is a timer. `rTIMA` (`$FF05`) is a counter that counts up at a rate chosen by `rTAC` (`$FF07`). When it counts past 255 it reloads from `rTMA` (`$FF06`) and raises the timer interrupt (bit 2 of `rIF` and `rIE`, vector `$50`). `rTAC` bit 2 turns it on and bits 1-0 choose the speed:' },
      {
        type: 'table',
        head: ['rTAC bits 1-0', 'rTIMA counts at', 'Ticks per count'],
        rows: [['00', '4,096 Hz', '1024'], ['01', '262,144 Hz', '16'], ['10', '65,536 Hz', '64'], ['11', '16,384 Hz', '256']],
      },
      { type: 'text', text: 'To get an interrupt every N counts, set `rTMA` to 256 - N. With `rTAC` = `$05` (on, 262,144 Hz) and `rTMA` = 0 the interrupt comes every 256 x 16 = 4096 ticks. `rDIV` (`$FF04`) is a separate counter that always runs at 16,384 Hz; writing any value to it resets it.' },
      {
        type: 'code',
        code: `SECTION "timer vector", ROM0[$50]
        JP on_timer

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A
        LDH [hCount],A
        LDH [rTMA],A    ; reload with 0: 256 counts per interrupt
        LD A,%00000101
        LDH [rTAC],A    ; on, 262,144 Hz
        LD A,%00000100
        LDH [rIE],A     ; the timer interrupt (bit 2)
        EI
wait:   LDH A,[hCount]
        CP 3
        JR NZ,wait
        DI
        ADD A,'0'
        CALL putc       ; prints 3
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

on_timer:
        PUSH AF
        LDH A,[hCount]
        INC A
        LDH [hCount],A
        POP AF
        RETI

${PUTC}

SECTION "fast", HRAM
hCount: DS 1`,
        prints: '3',
      },
    ],
    task: ['Make the timer interrupt every 16,384 ticks: count at 65,536 Hz (rTAC = %110) with rTMA = 0 (256 counts of 64 ticks).', 'Use the timer interrupt to count 5 interrupts in a variable in high RAM called ticks (one byte). When it reaches 5, turn interrupts off and stop.'],
    starterCode: startWith('timer vector at $50: SECTION "timer vector", ROM0[$50]', 'main code at SECTION "main", ROM0[$150]', 'ticks is one byte of high RAM', 'rTAC bit 2 = on, bits 1-0 = speed; rIE bit 2 = timer'),
    hints: hints(
      ['65,536 Hz is the speed code 10, so rTAC = %00000110. Write 0 to rTMA.', 'A vector at $50, a handler that adds 1 to ticks and ends with RETI, rIE = 4, then EI. The main loop waits for 5.'],
      'A timer vector, a counting handler, and a loop that waits for 5.',
      `SECTION "timer vector", ROM0[$50]
        JP on_timer

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A
        LDH [ticks],A
        LDH [rTMA],A    ; reload with 0
        LD A,%00000110
        LDH [rTAC],A    ; on, 65,536 Hz
        LD A,4
        LDH [rIE],A     ; timer interrupt on
        EI
wait:   LDH A,[ticks]
        CP 5
        JR NZ,wait
        DI
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

on_timer:
        PUSH AF
        LDH A,[ticks]
        INC A
        LDH [ticks],A
        POP AF
        RETI

SECTION "fast", HRAM
ticks:  DS 1`,
    ),
    tests: [{ name: 'five timer interrupts', expect: { memory: { ticks: [5], 0xff07: [6], 0xff06: [0] }, minFrames: 1 } }],
  },
  {
    id: 'oam-dma',
    title: 'OAM DMA: copying sprite data quickly',
    module: 'More Game Boy hardware',
    intro: 'Sprite memory can only be filled during vertical blank, so games build their sprites in ordinary RAM and have the hardware copy them across in one go.',
    content: [
      { type: 'text', text: 'Updating 40 sprites a byte at a time would use up all of vertical blank. Instead, a game keeps a copy of the sprite table in work RAM, aligned to a page (a 256-byte boundary such as `$C100`), changes that freely, and then asks the hardware to copy all 160 bytes into sprite memory by writing the page number, the high byte of the address, to `rDMA` (`$FF46`). That is OAM DMA.' },
      { type: 'text', text: 'There is a catch. The copy takes 160 cycles, and while it runs the CPU can only use high RAM (`$FF80`-`$FFFE`): everything else is cut off, including the ROM the program is running from. So the instructions that start the DMA and wait for it must be **in high RAM**. The usual routine is stored in ROM, copied into HRAM once at start-up, and called from there. The trainer stops the program with an explanation if it uses anything else during a DMA.' },
      { type: 'text', text: '`HIGH(x)` is the high byte of an address, so `HIGH($C100)` is `$C1`, and `LOW(x)` is the low byte. This example copies the routine, puts one byte in the table, runs the DMA and then reads sprite memory (which, like writing it, only works in vertical blank):' },
      {
        type: 'code',
        code: `        LD HL,dma_code
        LD DE,$FF80     ; into high RAM
        LD B,dma_end-dma_code
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD HL,$C100     ; the sprite table in work RAM
        LD A,'S'
        LD [HL],A       ; first byte of sprite 0
        LD A,HIGH($C100)
        CALL $FF80      ; run the routine in high RAM
wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; sprite memory can only be read in vertical blank
        LD A,[$FE00]    ; sprite memory now has it
        CALL putc       ; prints S
        HALT

; runs from high RAM: starts the DMA and waits for it to finish
dma_code:
        LDH [rDMA],A
        LD A,40
dma_wait:
        DEC A
        JR NZ,dma_wait  ; 40 passes of 4 cycles: more than 160
        RET
dma_end:

${PUTC}`,
        prints: 'S',
      },
    ],
    task: ['Sprite data is already prepared in work RAM at $C100 (160 bytes).', 'Copy the DMA routine into high RAM, call it from there, and have it copy page $C1 to sprite memory.'],
    starterCode: startWith('sprite data is at $C100', 'copy a routine to $FF80, then call it', 'the routine writes the page number to rDMA ($FF46) and waits 160 cycles'),
    hints: hints(
      ['Put the routine after HALT as a block of code between two labels, and copy it to $FF80 with a loop. B can be dma_end - dma_code.', 'The routine does LDH [rDMA],A with A = $C1, then waits with a short DEC/JR NZ loop (40 passes is enough) and RETs. Load A with HIGH($C100) before the CALL $FF80.'],
      'Copy the routine to $FF80, then CALL it with A = $C1.',
      `        LD HL,dma_code
        LD DE,$FF80     ; into high RAM
        LD B,dma_end-dma_code
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD A,HIGH($C100)
        CALL $FF80      ; start the DMA from high RAM
        HALT

dma_code:
        LDH [rDMA],A    ; start the copy
        LD A,40
dma_wait:
        DEC A
        JR NZ,dma_wait  ; wait for it to finish
        RET
dma_end:`,
    ),
    tests: [
      {
        name: 'sprite memory matches the table',
        setup: { memory: { 0xc100: Array.from({ length: 160 }, (_, i) => (i * 7 + 3) & 0xff) } },
        expect: { memory: { 0xfe00: Array.from({ length: 160 }, (_, i) => (i * 7 + 3) & 0xff) } },
      },
    ],
  },
  {
    id: 'cartridge-header',
    title: 'The cartridge header',
    module: 'More Game Boy hardware',
    intro: 'Every cartridge starts with a header that the console checks. The trainer has been supplying it for you.',
    content: [
      { type: 'text', text: 'The first `$150` bytes of a cartridge are not your code. A real Game Boy runs the instruction at `$0100`, which is normally a `NOP` and a `JP` to your program at `$0150`, and in between sits the header. When you press **Download .gb** in the sandbox, the trainer builds exactly this around your program.' },
      {
        type: 'table',
        head: ['Address', 'What is there'],
        rows: [
          ['$0000-$00FF', 'restart and interrupt vectors (your handlers go here)'],
          ['$0100-$0103', 'the entry point: NOP, then JP to your code'],
          ['$0104-$0133', 'the Nintendo logo, which the boot ROM compares and refuses to start without'],
          ['$0134-$0143', 'the game title'],
          ['$0147', 'the cartridge type (0 = ROM only, others add banking and battery RAM)'],
          ['$0148-$0149', 'the ROM size and RAM size'],
          ['$014D', 'the header checksum, also checked by the boot ROM'],
          ['$014E-$014F', 'the global checksum (not checked)'],
        ],
      },
      { type: 'text', text: 'The header checksum is worked out from the bytes `$0134` to `$014C`: start with 0, and for every byte subtract the byte and then subtract 1 more. The result is kept as one byte. If it does not match `$014D`, the real console will not run the game. In practice the `rgbfix` tool fills it in, but it is a nice little loop: this program checks 25 bytes of zeros, whose checksum is $E7.' },
      {
        type: 'code',
        code: `        LD HL,bytes
        LD B,25         ; $0134 to $014C is 25 bytes
        XOR A           ; the checksum starts at 0
sum:    SUB [HL]        ; subtract the byte...
        DEC A           ; ...and one more
        INC HL
        DEC B
        JR NZ,sum
        CP $E7
        LD A,'Y'
        JR Z,show
        LD A,'N'
show:   CALL putc       ; prints Y
        HALT

${PUTC}

bytes:  DS 25           ; stand-in header bytes (all zero)`,
        prints: 'Y',
      },
      { type: 'tip', text: 'You can check the trainer\'s work: save a ROM with Download .gb and run `rgbfix -v` on it. The header is already correct, so it changes nothing.' },
    ],
    task: ['HL points at the 25 header bytes ($0134 to $014C) of a cartridge.', 'Work out the header checksum and leave it in register A.'],
    starterCode: startWith('HL = address of the 25 header bytes', 'checksum: start at 0; for each byte subtract it and then subtract 1'),
    hints: hints(
      ['Loop 25 times. Each pass: A = A - [HL] - 1.', 'SUB [HL] subtracts the byte, DEC A takes off the extra 1, INC HL moves on. Count with B and DEC B / JR NZ.'],
      'A loop of SUB [HL] and DEC A, 25 times.',
      `        LD B,25         ; 25 bytes
        XOR A           ; checksum = 0
sum:    SUB [HL]        ; minus the byte
        DEC A           ; minus 1 more
        INC HL
        DEC B
        JR NZ,sum
        HALT`,
    ),
    tests: (() => {
      const fake = (bytes) => { const rom = new Uint8Array(0x8000); rom.set(bytes, 0x134); return rom }
      const cases = [['all zeros', new Array(25).fill(0)], ['a title', [...'HELLO'].map((c) => c.charCodeAt(0)).concat(new Array(20).fill(0))], ['all $FF', new Array(25).fill(0xff)], ['a mixed header', Array.from({ length: 25 }, (_, i) => (i * 37 + 11) & 0xff)]]
      return cases.map(([name, bytes]) => ({ name, setup: { registers: { HL: 0xc000 }, memory: { 0xc000: bytes } }, expect: { registers: { A: headerChecksum(fake(bytes)) } } }))
    })(),
  },
]
