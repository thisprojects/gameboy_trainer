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
    intro: 'A palette register says which shade each of the four colours becomes.',
    content: [
      { type: 'text', text: '`rBGP` (`$FF47`) is for the background and window. `rOBP0` and `rOBP1` are for sprites. Each byte holds four shades of two bits, from 0 (lightest) to 3 (darkest).' },
      { type: 'text', text: 'Changing a palette changes every pixel at once without touching the tiles, so fades and flashes are cheap. A palette can be written at any time.' },
      { type: 'text', text: '1. Choose a shade for each colour.\n2. Write each shade as two bits.\n3. Put colour 3 on the left and colour 0 on the right.\n4. Store the byte with `LDH [rBGP],A`.' },
      {
        type: 'table',
        head: ['Value', 'Binary', 'Colours 0, 1, 2, 3 become'],
        rows: [['$E4', '11 10 01 00', 'shades 0, 1, 2, 3: light to dark, unchanged'], ['$1B', '00 01 10 11', 'shades 3, 2, 1, 0: the picture inverted'], ['$FC', '11 11 11 00', 'shades 0, 3, 3, 3: the starting value'], ['$00', '00 00 00 00', 'every colour the lightest: a blank screen']],
      },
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
    task: ['Set `rBGP` so that colour 0 is shade 3 and colour 1 is shade 0.', 'Colour 2 is shade 2 and colour 3 is shade 1.'],
    starterCode: startWith('rBGP is $FF47: colour 0 is in bits 1-0', 'and colour 3 is in bits 7-6'),
    hints: hints(
      ['Colour 0 is 11, colour 1 is 00, colour 2 is 10 and colour 3 is 01, with colour 3 on the left.', 'Load the byte into A and store it in rBGP.'],
      'Colours 3, 2, 1, 0 are shades 1, 2, 0, 3: %01100011 is $63.',
      `        LD A,%01100011  ; shades for colours 3, 2, 1, 0
        LDH [rBGP],A
        HALT`,
    ),
    tests: [{ name: 'rBGP is $63', expect: { memory: { 0xff47: [0x63] } } }],
  },
  {
    id: 'text-on-screen',
    title: 'Putting text on the screen',
    module: 'More Game Boy hardware',
    intro: 'The Game Boy has no text mode. Each letter is a tile, and text is a row of map entries.',
    content: [
      { type: 'text', text: 'A font is a set of tiles in video memory, one for each character. A message is then a list of tile numbers copied into the map.' },
      { type: 'text', text: 'The example loads four tiles (blank, H, I and `!`) and writes on the second row, third column. That address is `$9800 + 32 + 2 = $9822`.' },
      { type: 'text', text: '1. Wait for VBlank and turn the LCD off.\n2. Copy the font to `$8000`.\n3. Copy the tile numbers of the message into the map.\n4. Set `rBGP` and turn the LCD on.' },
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
      { type: 'tip', text: 'The RGBDS assembler has `CHARMAP` to turn text into tile numbers. The trainer does not, so write the numbers.' },
    ],
    task: ['The font is already loaded as tiles 0 to 3.', 'Make `message` in ROM holding tile numbers 1, 2 and 3.', 'In VBlank, copy it to `$9822`.'],
    starterCode: startWith('define message (3 tile numbers) after HALT', 'row 2, column 3 of the map is $9822'),
    hints: hints(
      ['The message is three bytes made with DB.', 'Wait for vertical blank, then copy three bytes with a loop.'],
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
    intro: 'The window is a second layer that does not scroll, often used for a score bar.',
    content: [
      { type: 'text', text: 'The window covers the screen from a chosen point to the bottom-right corner. `rWY` (`$FF4A`) is its top line. `rWX` (`$FF4B`) is its left edge plus 7.' },
      { type: 'text', text: 'Bit 5 of `rLCDC` turns the window on. Bit 6 chooses its map: `$9C00` when set, or `$9800` when clear.' },
      { type: 'text', text: '1. Fill the map that the window will use.\n2. Store the top line in `rWY`.\n3. Store the left edge plus 7 in `rWX`.\n4. Set bit 5 of `rLCDC`.' },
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
      { type: 'tip', text: 'With its map at `$9C00`, `$91` becomes `$F1`.' },
    ],
    task: ['Make the window cover the bottom 8 lines from the left edge.', 'Use the map at `$9800`, so `rLCDC` must end as `$B1`.'],
    starterCode: startWith('rWY is $FF4A and rWX is $FF4B (left edge plus 7)', 'rLCDC bit 5 turns the window on, bit 6 chooses its map'),
    hints: hints(
      ['The top line is 136. The left edge plus 7 is 7.', 'Store both with LDH, then write $B1 to rLCDC.'],
      'Three register writes.',
      `        LD A,136
        LDH [rWY],A     ; start at line 136
        LD A,7
        LDH [rWX],A     ; at the left edge
        LD A,$B1        ; LCD, window (map $9800) and background on
        LDH [rLCDC],A
        HALT`,
    ),
    tests: [{ name: 'window at (7, 136), on', expect: { memory: { 0xff4a: [136], 0xff4b: [7], 0xff40: [0xb1] } } }],
  },
  {
    id: 'sprite-flip-tall',
    title: 'Sprite flips and tall sprites',
    module: 'More Game Boy hardware',
    intro: 'The flags byte can mirror a sprite, and `rLCDC` can make sprites two tiles tall.',
    content: [
      { type: 'text', text: 'A sprite facing the other way is the same picture mirrored, so one tile does for both. In the fourth byte, bit 5 flips left to right and bit 6 flips upside down.' },
      { type: 'text', text: 'Bit 2 of `rLCDC` makes all sprites 8 by 16 pixels. Each then uses two tiles, so give an even tile number. With sprites on, this makes `$97`.' },
      { type: 'text', text: '1. Wait for VBlank.\n2. Store the four bytes of each sprite.\n3. Put `%00100000` in the flags of the mirrored one.\n4. Store `$97` in `rLCDC`.' },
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
    task: ['Put tile 2 at x 24, y 40 as sprite 0.', 'Put it again at x 32, y 40 as sprite 1, flipped left to right.', 'Make sprites 8 by 16, with `rLCDC` ending as `$97`.'],
    starterCode: startWith('sprites 0 and 1 start at $FE00: Y+16, X+8, tile, flags', 'flag bit 5 flips left to right', 'rLCDC bit 2 makes sprites 8x16'),
    hints: hints(
      ['Sprite 0 is 56, 32, 2, 0. Sprite 1 is 56, 40, 2, %00100000.', 'LD [HL+],A stores a byte and moves on.'],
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
    intro: 'The screen can interrupt you when it reaches a line that you choose.',
    content: [
      { type: 'text', text: 'Games use this to change the picture part of the way down. `rLYC` (`$FF45`) holds the line number. Bit 6 of `rSTAT` (`$FF41`) asks for an interrupt when `rLY` reaches it.' },
      { type: 'text', text: 'This interrupt is bit 1 of `rIE`, and its vector is at `$48`. The rest works as it does for VBlank.' },
      { type: 'text', text: '1. At `$48`, write `JP` to the handler.\n2. Store the line in `rLYC`.\n3. Store `%01000000` in `rSTAT`.\n4. Clear `rIF`, set `rIE` to 2, then `EI`.\n5. Wait, then `DI`, clear `rIE` and `HALT`.' },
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
    task: ['Count how often the screen reaches line 100, in a byte of high RAM called `hits`.', 'At 4, turn interrupts off and stop.'],
    starterCode: startWith('STAT vector: SECTION "stat vector", ROM0[$48]', 'main code: SECTION "main", ROM0[$150]', 'hits is one byte of high RAM'),
    hints: hints(
      ['You need a vector at $48, a handler that adds 1 to hits, and a loop that waits.', 'Set rLYC to 100, rSTAT to %01000000 and rIE to 2.'],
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
    intro: 'The timer counts at a rate you choose and interrupts when it wraps round.',
    content: [
      { type: 'text', text: '`rTIMA` (`$FF05`) counts up. After 255 it reloads from `rTMA` (`$FF06`) and raises the timer interrupt, which is bit 2 of `rIE` with its vector at `$50`.' },
      { type: 'text', text: '`rTAC` (`$FF07`) controls it. Bit 2 turns it on, and bits 1 and 0 choose the speed.' },
      { type: 'text', text: '1. At `$50`, write `JP` to the handler.\n2. Store the reload value in `rTMA`. It interrupts every 256 minus that many counts.\n3. Store the speed, with bit 2 set, in `rTAC`.\n4. Clear `rIF`, set `rIE` to 4, then `EI`.\n5. Wait, then `DI`, clear `rIE` and `HALT`.' },
      {
        type: 'table',
        head: ['rTAC bits 1-0', 'rTIMA counts at', 'Ticks per count'],
        rows: [['00', '4,096 Hz', '1024'], ['01', '262,144 Hz', '16'], ['10', '65,536 Hz', '64'], ['11', '16,384 Hz', '256']],
      },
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
      { type: 'tip', text: '`rDIV` (`$FF04`) is a second counter that always runs. Writing to it resets it.' },
    ],
    task: ['Set the timer to 65,536 Hz with `rTMA` at 0.', 'Count interrupts in a byte of high RAM called `ticks`.', 'At 5, turn interrupts off and stop.'],
    starterCode: startWith('timer vector: SECTION "timer vector", ROM0[$50]', 'main code: SECTION "main", ROM0[$150]', 'ticks is one byte of high RAM'),
    hints: hints(
      ['The speed code for 65,536 Hz is 10, so rTAC is %00000110.', 'Set rIE to 4, then EI, and wait until ticks is 5.'],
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
    intro: 'DMA ("direct memory access") copies all the sprites into sprite memory in one go.',
    content: [
      { type: 'text', text: 'Filling sprite memory byte by byte would use up VBlank. Instead, a game keeps a copy in work RAM and writes the high byte of its address to `rDMA` (`$FF46`).' },
      { type: 'text', text: 'During the copy the processor can only use high RAM (`$FF80` to `$FFFE`). So the code that waits must run from there.' },
      { type: 'text', text: '1. Copy the DMA routine from ROM into high RAM.\n2. Put the high byte of the table address in A, using `HIGH`.\n3. Run the routine with `CALL $FF80`.\n4. The routine stores A in `rDMA`.\n5. It waits 160 cycles with a short loop, then returns.' },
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
        JR C,wait       ; sprite memory is readable in VBlank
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
      { type: 'tip', text: 'The table must start at an address ending in `00`, such as `$C100`.' },
    ],
    task: ['Sprite data is ready at `$C100`.', 'Copy the DMA routine into high RAM.', 'Call it there to copy page `$C1` to sprite memory.'],
    starterCode: startWith('sprite data is at $C100', 'copy the routine to $FF80, then call it', 'it writes the page number to rDMA ($FF46) and waits'),
    hints: hints(
      ['Put the routine between two labels, and copy it to $FF80 with a loop.', 'Load A with HIGH($C100) before CALL $FF80. A wait of 40 passes is enough.'],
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
    intro: 'Every cartridge starts with a header that the console checks.',
    content: [
      { type: 'text', text: 'A Game Boy starts at `$0100`, where a `NOP` ("no operation") and a `JP` lead to your program at `$0150`. The header sits between. The trainer adds it when you download a cartridge.' },
      { type: 'text', text: 'The header holds a checksum, and a real console will not run a cartridge if it is wrong. It covers the 25 bytes from `$0134` to `$014C`.' },
      { type: 'text', text: '1. Start the checksum at 0 with `XOR A`.\n2. Subtract a byte with `SUB [HL]`.\n3. Take away 1 more with `DEC A`.\n4. Move on with `INC HL`.\n5. Repeat for all 25 bytes with `DEC B` and `JR NZ`.' },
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
      { type: 'tip', text: 'The `rgbfix` tool normally fills in the checksum. The example checks 25 zeros, whose checksum is `$E7`.' },
    ],
    task: ['HL points at 25 header bytes.', 'Leave their header checksum in A.'],
    starterCode: startWith('HL = address of the 25 header bytes'),
    hints: hints(
      ['Loop 25 times, taking away each byte and then 1 more.', 'SUB [HL] then DEC A does one byte.'],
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
