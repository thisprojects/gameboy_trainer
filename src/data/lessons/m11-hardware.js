import { startWith, hints, PUTC, BOX, db } from './helpers.js'

const BOX_DB = db(BOX)

const WAIT_VBLANK = `; waits for vertical blank to start (LY reaches 144)
wait_vblank:
        LDH A,[rLY]
        CP 144
        JR C,wait_vblank
        RET`

export default [
  {
    id: 'vblank-wait',
    title: 'The screen clock: LY and vertical blank',
    module: 'Game Boy hardware',
    intro: 'The screen is drawn one line at a time. `rLY` tells you which line, and lines 144 to 153 are a quiet gap called vertical blank.',
    content: [
      { type: 'text', text: 'Every 1/60 of a second the Game Boy draws a picture, 144 lines from the top to the bottom, then rests for 10 more lines before starting again. That rest is **vertical blank** (VBlank). It is the safe time to change what the screen shows, because nothing is being drawn. The hardware register `rLY` (`$FF44`) holds the line being drawn right now, 0 to 153, so lines 144 to 153 are VBlank.' },
      { type: 'text', text: 'Waiting for VBlank is a small loop: read `rLY` with `LDH`, compare it with 144, and go round again while it is smaller (`JR C`). The trainer\'s screen runs on a real clock of 456 ticks per line, so the loop takes up to a frame to finish.' },
      { type: 'compare', high: 'while ly < 144:\n    ly = read(LY)', asm: 'wait:   LDH A,[rLY]\n        CP 144\n        JR C,wait' },
      {
        type: 'code',
        code: `wait:   LDH A,[rLY]     ; which line is being drawn?
        CP 144
        JR C,wait       ; below 144: still drawing, look again
        LD A,'V'
        CALL putc       ; prints V once vertical blank has begun
        HALT

${PUTC}`,
        prints: 'V',
      },
      { type: 'tip', text: 'Nothing in a Game Boy program happens "on its own": to draw at the right time, a program waits for the screen like this, or asks to be interrupted (a later lesson).' },
    ],
    task: ['Wait until vertical blank begins (the line number reaches 144).', 'Then copy the line number into register B.'],
    starterCode: startWith('rLY ($FF44) is the line being drawn: 0-143 drawing, 144-153 vertical blank'),
    hints: hints(
      ['Read rLY into A with LDH, compare it with 144, and loop back while it is less than 144.', 'JR C jumps when the compare found A smaller. When the loop ends, A holds the line number.'],
      'A wait loop, then LD B,A.',
      `wait:   LDH A,[rLY]     ; the current line
        CP 144
        JR C,wait       ; still drawing
        LD B,A          ; 144: vertical blank has begun
        HALT`,
    ),
    tests: [{ name: 'B = 144, after waiting for vertical blank', expect: { registers: { B: 144 }, minFrames: 0.9 } }],
  },
  {
    id: 'lcd-off',
    title: 'Switching the LCD off and on',
    module: 'Game Boy hardware',
    intro: '`rLCDC` controls the screen. Turn the LCD off only during vertical blank, and while it is off you can change video memory freely.',
    content: [
      { type: 'text', text: '`rLCDC` (`$FF40`) switches the screen and its layers on and off, one bit each. The Game Boy starts with it set to `$91`, which means: LCD on, tile data at `$8000`, background on.' },
      {
        type: 'table',
        head: ['Bit', 'When it is 1'],
        rows: [
          ['7', 'the LCD is on (the whole screen)'],
          ['6', 'the window layer reads its map from $9C00'],
          ['5', 'the window layer is on'],
          ['4', 'background and window tiles come from $8000 (else $8800)'],
          ['3', 'the background map is at $9C00 (else $9800)'],
          ['2', 'sprites are 8x16 pixels (else 8x8)'],
          ['1', 'sprites are on'],
          ['0', 'the background is on'],
        ],
      },
      { type: 'text', text: 'Video memory (`$8000`-`$9FFF`) and sprite memory can only be changed safely while the picture is not being drawn: in VBlank, or with the LCD off. Turning the LCD off while a line is being drawn can damage a real Game Boy, so wait for VBlank first. The trainer stops your program with an explanation if you try it, and if you write to video memory at a bad moment.' },
      {
        type: 'code',
        code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; wait for vertical blank
        XOR A
        LDH [rLCDC],A   ; LCD off: all bits 0
        LD A,'o'
        CALL putc       ; video memory is free to change here
        LD A,$91
        LDH [rLCDC],A   ; LCD back on: the starting value
        HALT

${PUTC}`,
        prints: 'o',
      },
      { type: 'tip', text: 'Programs that load a lot of graphics switch the LCD off at the start, copy everything into video memory, then switch it on again.' },
    ],
    task: ['Turn the LCD off safely, and leave it off (rLCDC must end as 0).'],
    starterCode: startWith('rLCDC is $FF40. Wait for vertical blank before turning the LCD off'),
    hints: hints(
      ['Turning the LCD off while it is drawing is not allowed. First wait until rLY reaches 144.', 'XOR A makes A zero, and LDH [rLCDC],A writes it to the register.'],
      'Wait for vertical blank, then write 0 to rLCDC.',
      `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; wait for vertical blank
        XOR A
        LDH [rLCDC],A   ; switch the LCD off
        HALT`,
    ),
    tests: [{ name: 'the LCD is off', expect: { memory: { 0xff40: [0] } } }],
  },
  {
    id: 'tile-data',
    title: 'Tiles: the pictures the screen is made of',
    module: 'Game Boy hardware',
    intro: 'The screen is built from 8x8-pixel tiles. Each tile is 16 bytes of video memory, with two bytes for each row of pixels.',
    content: [
      { type: 'text', text: 'The Game Boy draws everything from small 8 by 8 pixel pictures called tiles, stored from `$8000` in video memory, 16 bytes each: tile 0 at `$8000`, tile 1 at `$8010`, tile 2 at `$8020` and so on. A pixel has one of four colours (0 to 3), so it needs two bits, and the two bits are stored in separate bytes. Each row of 8 pixels takes two bytes: the first holds the low bit of every pixel in the row, the second the high bit. For pixel number `n` from the left, its colour is `high bit x 2 + low bit`.' },
      { type: 'text', text: 'The palette register `rBGP` (`$FF47`) turns the four colours into four shades. `$E4` makes colour 0 the lightest and 3 the darkest. Here is a square outline, then the program that loads it into tile 1, puts it at the top-left of the screen and turns the LCD back on:' },
      {
        type: 'code',
        code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        XOR A
        LDH [rLCDC],A   ; LCD off
        LD HL,box
        LD DE,$8010     ; tile 1
        LD B,16         ; a tile is 16 bytes
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD A,1
        LD [$9800],A    ; the top-left tile of the screen is now tile 1
        LD A,$E4
        LDH [rBGP],A    ; colours 0-3 become light to dark
        LD A,$91
        LDH [rLCDC],A   ; LCD on
        HALT
box:
${BOX_DB}`,
        caption: 'Every row is two bytes, so `$FF,$FF` is a row of colour 3 and `$81,$81` is colour 3 at both ends and colour 0 between.',
      },
      { type: 'tip', text: 'The picture appears in the results panel after Run. Change a byte of the tile and run again to see what each bit does.' },
    ],
    task: ['Create a tile called stripes in ROM: eight rows, starting with a row of colour 1 (bytes $FF,$00), then a row of colour 2 (bytes $00,$FF), alternating.', 'With the LCD off, copy it into tile 2 (address $8020). Then turn the LCD back on with $91.'],
    starterCode: startWith('define stripes (16 bytes) after HALT', 'copy it to $8020 while the LCD is off'),
    hints: hints(
      ['The tile is 16 bytes: the pair $FF,$00 then the pair $00,$FF, four times each. Put it after HALT with DB.', 'Wait for vertical blank and switch the LCD off, then copy with a loop (HL source, DE = $8020, B = 16), then write $91 to rLCDC.'],
      'Wait, LCD off, copy 16 bytes to $8020, LCD on.',
      `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        XOR A
        LDH [rLCDC],A   ; LCD off
        LD HL,stripes
        LD DE,$8020     ; tile 2
        LD B,16
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD A,$91
        LDH [rLCDC],A   ; LCD on
        HALT
stripes:
        DB $FF,$00,$00,$FF,$FF,$00,$00,$FF
        DB $FF,$00,$00,$FF,$FF,$00,$00,$FF`,
    ),
    tests: [
      {
        name: 'tile 2 holds the stripes and the LCD is on',
        expect: { memory: { 0x8020: [0xff, 0, 0, 0xff, 0xff, 0, 0, 0xff, 0xff, 0, 0, 0xff, 0xff, 0, 0, 0xff], stripes: [0xff, 0, 0, 0xff, 0xff, 0, 0, 0xff, 0xff, 0, 0, 0xff, 0xff, 0, 0, 0xff], 0xff40: [0x91] } },
      },
    ],
  },
  {
    id: 'background-map',
    title: 'The background map',
    module: 'Game Boy hardware',
    intro: 'The background is a grid of tile numbers. Change one byte of the grid and a tile on the screen changes.',
    content: [
      { type: 'text', text: 'The background is described by a map: a grid 32 tiles wide and 32 tall, one byte per tile holding the number of the tile to draw there. The map starts at `$9800` and goes row by row, so the tile at column `x`, row `y` is at address `$9800 + y x 32 + x`. The screen is a window onto the top-left of this map and shows 20 columns by 18 rows, which is 160 by 144 pixels.' },
      { type: 'text', text: 'Because the map is video memory, you change it only in VBlank or with the LCD off. The map starts out all zeros, so every position shows tile 0.' },
      {
        type: 'code',
        code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait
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
        LD HL,$9800     ; the first row of the map
        LD B,20         ; the 20 visible columns
        LD A,1          ; tile 1
row:    LD [HL+],A      ; one tile of the top row
        DEC B
        JR NZ,row
        LD A,$E4
        LDH [rBGP],A
        LD A,$91
        LDH [rLCDC],A
        HALT
box:
${BOX_DB}`,
        caption: 'A line of 20 boxes across the top of the screen.',
      },
      { type: 'tip', text: 'Moving down one row is adding 32 to the address, not 20: the map is 32 tiles wide even though the screen only shows 20 of them.' },
    ],
    task: ['Tile 1 already holds a picture. Put tile 1 on the four corners of the visible screen: (0,0), (19,0), (0,17) and (19,17).', 'Change nothing else in the map.'],
    starterCode: startWith('tile 1 is already defined', 'the map is at $9800, 32 bytes per row', 'change video memory only in vertical blank'),
    hints: hints(
      ['The address of column x, row y is $9800 + y x 32 + x. The four corners are $9800, $9813, $9A20 and $9A33.', 'Wait for vertical blank (the map cannot be changed while the screen is being drawn), then store 1 at each address. LD [$9800],A works with A holding 1.'],
      'Wait for vertical blank, then four stores of tile 1.',
      `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        LD A,1          ; tile 1
        LD [$9800],A    ; (0,0)
        LD [$9813],A    ; (19,0)
        LD [$9A20],A    ; (0,17)
        LD [$9A33],A    ; (19,17)
        HALT`,
    ),
    tests: [
      {
        name: 'tile 1 on the four corners and nowhere else nearby',
        setup: { memory: { 0x8010: BOX } },
        expect: { memory: { 0x9800: [1, 0], 0x9812: [0, 1], 0x9a20: [1, 0], 0x9a32: [0, 1], 0x9a21: [0] } },
      },
    ],
  },
  {
    id: 'scrolling',
    title: 'Scrolling and the frame loop',
    module: 'Game Boy hardware',
    intro: 'Two registers slide the background around, and a loop that waits for each frame lets you move it a little every 1/60 of a second.',
    content: [
      { type: 'text', text: '`rSCX` (`$FF43`) and `rSCY` (`$FF42`) say which pixel of the 256 by 256 pixel map is shown at the top-left of the screen. Raising `rSCX` slides the picture to the left; the map wraps round, so the edges meet. Changing them a little each frame makes smooth scrolling.' },
      { type: 'text', text: 'Games are built around a **frame loop**: wait for VBlank, update things, wait for the next frame, repeat. After the VBlank wait the program is still inside VBlank, so a second wait must first leave it (`LY` back below 144), or the loop would run many times in one frame.' },
      {
        type: 'code',
        code: `        LD B,5          ; five frames
frame:  CALL wait_vblank
        LDH A,[rSCX]
        INC A
        LDH [rSCX],A    ; one pixel further each frame
        CALL wait_frame_end
        DEC B
        JR NZ,frame
        LDH A,[rSCX]
        ADD A,'0'
        CALL putc       ; prints 5
        HALT

${WAIT_VBLANK}

; waits until vertical blank is over (LY back below 144)
wait_frame_end:
        LDH A,[rLY]
        CP 144
        JR NC,wait_frame_end
        RET

${PUTC}`,
        prints: '5',
      },
      { type: 'tip', text: 'A real game would only do the quick work (scroll values, sprites) in VBlank, because video memory is only safe to write there.' },
    ],
    task: ['Scroll the background right by 2 pixels each frame, for 8 frames, so that rSCX ends at 16.', 'Update it once per frame, in vertical blank.'],
    starterCode: startWith('rSCX ($FF43) scrolls the background', 'wait for vertical blank, update, then wait for the frame to end'),
    hints: hints(
      ['A loop of 8 frames. In each, wait for vertical blank, add 2 to rSCX, then wait until LY is below 144 again.', 'If you do not leave vertical blank before the next pass, the loop finishes all 8 passes within one frame.'],
      'A frame loop of 8 passes, adding 2 to rSCX each time.',
      `        LD B,8          ; eight frames
frame:  CALL wait_vblank
        LDH A,[rSCX]
        ADD A,2
        LDH [rSCX],A    ; two pixels further
        CALL wait_frame_end
        DEC B
        JR NZ,frame
        HALT

; waits for vertical blank to start
wait_vblank:
        LDH A,[rLY]
        CP 144
        JR C,wait_vblank
        RET

; waits until vertical blank is over
wait_frame_end:
        LDH A,[rLY]
        CP 144
        JR NC,wait_frame_end
        RET`,
    ),
    tests: [{ name: 'rSCX is 16 and about 8 frames passed', expect: { memory: { 0xff43: [16] }, minFrames: 7 } }],
  },
  {
    id: 'sprites',
    title: 'Sprites: things that move',
    module: 'Game Boy hardware',
    intro: 'A sprite is a tile drawn anywhere on the screen. Each of the 40 sprites is four bytes in sprite memory.',
    content: [
      { type: 'text', text: 'Sprites are tiles that are not tied to the background grid, so they can sit at any pixel and move freely. The sprite attribute table (OAM) lives at `$FE00` and holds 40 sprites, four bytes each:' },
      {
        type: 'table',
        head: ['Byte', 'Holds'],
        rows: [
          ['0', 'the Y position, plus 16'],
          ['1', 'the X position, plus 8'],
          ['2', 'the tile number (sprites always use tiles from $8000)'],
          ['3', 'flags: bit 7 behind the background, bit 6 flip upside down, bit 5 flip left-right, bit 4 use the second palette'],
        ],
      },
      { type: 'text', text: 'The plus 16 and plus 8 let a sprite slide in from off the edge of the screen: a Y of 0 puts it completely above the top. Sprite colour 0 is transparent. Sprites have their own palettes `rOBP0` and `rOBP1`, and they are only drawn once bit 1 of `rLCDC` is set, so `$93` (the starting `$91` plus bit 1). Like all video memory, OAM is only safe to change in VBlank or with the LCD off.' },
      {
        type: 'code',
        code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait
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
        LD A,48         ; screen y 32, plus 16
        LD [$FE00],A
        LD A,24         ; screen x 16, plus 8
        LD [$FE01],A
        LD A,1          ; tile 1
        LD [$FE02],A
        XOR A           ; no flags
        LD [$FE03],A
        LD A,$E4
        LDH [rOBP0],A   ; sprite palette
        LD A,$93
        LDH [rLCDC],A   ; LCD on, background and sprites on
        HALT
box:
${BOX_DB}`,
        caption: 'Sprite 0 appears with its top-left corner at screen position (16, 32).',
      },
    ],
    task: ['Tile 1 already holds a picture. Make sprite 0 appear at screen position x = 40, y = 64, using tile 1 and no flags.', 'Turn the sprite layer on: rLCDC must end as $93 (the LCD is already on when your program starts).'],
    starterCode: startWith('tile 1 is already defined', 'sprite 0 is the four bytes at $FE00: Y+16, X+8, tile, flags', 'change sprite memory only in vertical blank'),
    hints: hints(
      ['Sprite memory stores Y + 16 and X + 8, so you need 80 and 48.', 'Wait for vertical blank first. Then store 80, 48, 1 and 0 at $FE00 to $FE03, and write $93 to rLCDC.'],
      'Wait for vertical blank, store the four bytes, switch sprites on.',
      `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        LD A,80         ; y 64 + 16
        LD [$FE00],A
        LD A,48         ; x 40 + 8
        LD [$FE01],A
        LD A,1          ; tile 1
        LD [$FE02],A
        XOR A           ; no flags
        LD [$FE03],A
        LD A,$93        ; LCD, background and sprites on
        LDH [rLCDC],A
        HALT`,
    ),
    tests: [{ name: 'sprite 0 at (40, 64) and sprites on', setup: { memory: { 0x8010: BOX } }, expect: { memory: { 0xfe00: [80, 48, 1, 0], 0xff40: [0x93] } } }],
  },
  {
    id: 'joypad',
    title: 'Reading the joypad',
    module: 'Game Boy hardware',
    intro: 'The eight buttons share one register. Choose the group you want, then read it back: a 0 bit means pressed.',
    content: [
      { type: 'text', text: 'The buttons are read through `rP1` (`$FF00`). There are two groups of four: the directional pad (Right, Left, Up, Down) and the buttons (A, B, Select, Start). You write to bits 4 and 5 to choose a group, with a **0** selecting it: bit 4 = 0 picks the directional pad and bit 5 = 0 picks the buttons. Then you read the low four bits, where a **0** means the button is held down. In both groups bit 0 is Right or A, bit 1 is Left or B, bit 2 is Up or Select and bit 3 is Down or Start.' },
      { type: 'compare', high: 'if dpad.right_held:\n    show(\'R\')', asm: '        LD A,$20\n        LDH [rP1],A\n        LDH A,[rP1]\n        BIT 0,A\n        JR NZ,not_held\nnot_held:' },
      {
        type: 'code',
        code: `        LD A,$20        ; bit 4 clear: select the directional pad
        LDH [rP1],A
        LDH A,[rP1]     ; read it back
        BIT 0,A         ; bit 0 is Right; 0 means pressed
        LD A,'-'
        JR NZ,show      ; not pressed
        LD A,'R'
show:   CALL putc       ; prints - when nothing is held
        HALT

${PUTC}`,
        prints: '-',
      },
      { type: 'tip', text: 'Real programs read the pad once per frame, usually in VBlank. The trainer tests a program with different buttons held down.' },
    ],
    task: ['Register B starts at 0.', 'Read the directional pad. If Left is held, put 1 in B. If Right is held, put 2 in B. If neither is held, leave B at 0.'],
    starterCode: startWith('B starts at 0', 'write $20 to rP1 ($FF00) to select the directional pad, then read it', 'a 0 bit means pressed: Right is bit 0, Left is bit 1'),
    hints: hints(
      ['Write $20 to rP1 to select the directional pad, then read rP1 into A.', 'BIT 1,A sets Zero when Left is held (the bit is 0). BIT 0,A does the same for Right.'],
      'Select the pad, read, test Left then Right.',
      `        LD A,$20        ; select the directional pad
        LDH [rP1],A
        LDH A,[rP1]     ; 0 bits are pressed buttons
        BIT 1,A         ; Left?
        JR NZ,not_left
        LD B,1
        JR done
not_left:
        BIT 0,A         ; Right?
        JR NZ,done
        LD B,2
done:   HALT`,
    ),
    tests: [
      { name: 'nothing held', setup: { registers: { B: 0 }, buttons: [] }, expect: { registers: { B: 0 } } },
      { name: 'Left', setup: { registers: { B: 0 }, buttons: ['LEFT'] }, expect: { registers: { B: 1 } } },
      { name: 'Right', setup: { registers: { B: 0 }, buttons: ['RIGHT'] }, expect: { registers: { B: 2 } } },
      { name: 'Up and Left', setup: { registers: { B: 0 }, buttons: ['UP', 'LEFT'] }, expect: { registers: { B: 1 } } },
      { name: 'A is not on the directional pad', setup: { registers: { B: 0 }, buttons: ['A'] }, expect: { registers: { B: 0 } } },
    ],
  },
  {
    id: 'vblank-interrupt',
    title: 'Interrupts: being called every frame',
    module: 'Game Boy hardware',
    intro: 'Instead of waiting in a loop, you can ask the hardware to run a routine whenever something happens, such as a frame finishing.',
    content: [
      { type: 'text', text: 'An **interrupt** pauses your program, runs a handler routine, then resumes where it left off. Three things control it. `rIE` (`$FFFF`) chooses which interrupts you want: bit 0 is vertical blank, bit 1 the LCD status, bit 2 the timer, bit 3 serial and bit 4 the joypad. `rIF` (`$FF0F`) records which have happened. And the CPU only obeys them while its master switch is on: `EI` turns it on (after the next instruction), `DI` turns it off.' },
      { type: 'text', text: 'When an interrupt fires, the CPU pushes the return address and jumps to a fixed address, its **vector**: `$40` for vertical blank, `$48`, `$50`, `$58` and `$60` for the others. There is only room for 8 bytes, so a vector is usually just a `JP` to the real handler. The handler ends with `RETI` ("return and enable interrupts") instead of `RET`, and must save any register it changes, such as with `PUSH AF` and `POP AF`.' },
      { type: 'text', text: '`SECTION "name", ROM0[$40]` places code at a fixed address below the cartridge header. Your main program then needs its own section at `ROM0[$150]`, where the trainer\'s code starts. One trap: after the boot ROM `rIF` already has the vertical-blank bit set, so clear `rIF` before you enable interrupts or the handler runs at once. Here the handler counts frames in a variable in high RAM (`LDH` reaches it) and the main program waits for three:' },
      {
        type: 'code',
        code: `SECTION "vblank vector", ROM0[$40]
        JP on_vblank    ; the vertical-blank vector

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A     ; forget the boot ROM's leftover flag
        LDH [hFrames],A ; count = 0
        LD A,1
        LDH [rIE],A     ; vertical blank wanted
        EI
wait:   LDH A,[hFrames]
        CP 3
        JR NZ,wait      ; wait for three frames to be counted
        DI
        ADD A,'0'
        CALL putc       ; prints 3
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

on_vblank:
        PUSH AF         ; save what the handler changes
        LDH A,[hFrames]
        INC A
        LDH [hFrames],A
        POP AF
        RETI

${PUTC}

SECTION "fast", HRAM
hFrames: DS 1`,
        prints: '3',
        caption: 'To stop for good, turn interrupts off, enable nothing, and HALT: it sleeps forever on a real Game Boy, and the trainer ends the program there. (A HALT with an interrupt still enabled and pending does not sleep, so DI alone is not enough.)',
      },
      { type: 'tip', text: 'A `HALT` with interrupts on sleeps until the next interrupt, which saves power. The trainer lets it sleep and then runs the handler, just like the real thing.' },
    ],
    task: ['Use the vertical-blank interrupt to count frames in a variable in high RAM called frames (one byte).', 'The main program waits until 5 frames have been counted, then turns interrupts off and stops.'],
    starterCode: startWith('vector at $40: SECTION "vblank vector", ROM0[$40] then JP to your handler', 'frames is one byte of high RAM: SECTION "fast", HRAM', 'clear rIF, set rIE to 1, then EI'),
    hints: hints(
      ['You need a vector at $40 that jumps to a handler, a handler that adds 1 to frames and ends with RETI, and a main program that enables the interrupt and waits.', 'Clear rIF first (XOR A, LDH [rIF],A). Write 1 to rIE, then EI. The main loop compares frames with 5, then finishes with DI, XOR A and LDH [rIE],A so nothing is enabled, and HALT.'],
      'Vector and handler count frames; the main loop waits for 5.',
      `SECTION "vblank vector", ROM0[$40]
        JP on_vblank

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A     ; clear the boot ROM's leftover flag
        LDH [frames],A  ; count = 0
        LD A,1
        LDH [rIE],A     ; vertical-blank interrupt on
        EI
wait:   LDH A,[frames]
        CP 5
        JR NZ,wait      ; wait for five frames
        DI
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

on_vblank:
        PUSH AF
        LDH A,[frames]
        INC A
        LDH [frames],A  ; one more frame
        POP AF
        RETI

SECTION "fast", HRAM
frames: DS 1`,
    ),
    tests: [{ name: 'five frames counted', expect: { memory: { frames: [5] }, minFrames: 4 } }],
  },
]
