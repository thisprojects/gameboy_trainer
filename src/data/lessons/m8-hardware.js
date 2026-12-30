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
    intro: '`rLY` tells you which screen line is being drawn. Lines 144 to 153 are a quiet gap.',
    content: [
      { type: 'text', text: 'The Game Boy draws 144 lines, from top to bottom, then rests for 10 more. It does this about 60 times a second. The rest is called vertical blank, or VBlank.' },
      { type: 'text', text: 'VBlank is the safe time to change the screen, because nothing is being drawn. The hardware register `rLY` (`$FF44`) holds the current line, from 0 to 153.' },
      { type: 'text', text: '1. Read the line with `LDH A,[rLY]`.\n2. Compare it with `CP 144`.\n3. Go back with `JR C` while the line is smaller than 144.\n4. Change the screen after the loop.' },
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
      { type: 'tip', text: 'A program can also ask to be interrupted when VBlank starts. A later lesson shows how.' },
    ],
    task: ['Wait until vertical blank begins.', 'Then copy the line number into register B.'],
    starterCode: startWith('rLY ($FF44) is the line being drawn', '144 to 153 are vertical blank'),
    hints: hints(
      ['Read rLY into A, compare it with 144, and loop back while it is smaller.', 'When the loop ends, A still holds the line number.'],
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
    intro: '`rLCDC` controls the screen. While the LCD is off, you can change video memory freely.',
    content: [
      { type: 'text', text: '`rLCDC` (`$FF40`) turns the screen and its layers on and off, one bit each. It starts as `$91`: LCD on, tile data at `$8000`, background on.' },
      { type: 'text', text: 'Video memory (`$8000` to `$9FFF`) is only safe to change in VBlank or with the LCD off. Turning the LCD off while a line is being drawn can damage a real Game Boy.' },
      { type: 'text', text: '1. Wait for VBlank, so that it is safe.\n2. Turn the LCD off with `XOR A` and `LDH [rLCDC],A`.\n3. Change video memory.\n4. Turn the LCD on by storing `$91` in `rLCDC`.' },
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
      { type: 'tip', text: 'The trainer stops your program and explains why if you break either rule.' },
    ],
    task: ['Turn the LCD off safely, and leave it off.', '`rLCDC` must end as 0.'],
    starterCode: startWith('rLCDC is $FF40', 'wait for vertical blank before turning the LCD off'),
    hints: hints(
      ['First wait until rLY reaches 144.', 'XOR A makes A zero, and LDH writes it to the register.'],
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
    intro: 'The screen is built from tiles, which are pictures 8 pixels wide and 8 tall.',
    content: [
      { type: 'text', text: 'Tiles live in video memory from `$8000`. Each takes 16 bytes, so tile 1 starts at `$8010` and tile 2 at `$8020`.' },
      { type: 'text', text: 'A pixel has one of four colours, 0 to 3, which needs two bits. Each row of pixels takes two bytes. The first holds the low bit of every pixel, and the second holds the high bit.' },
      { type: 'text', text: '`rBGP` (`$FF47`) turns colours into shades. `$E4` makes colour 0 the lightest and 3 the darkest.' },
      { type: 'text', text: '1. Wait for VBlank and turn the LCD off.\n2. Copy the 16 bytes to the tile address with a loop.\n3. Put the tile number at `$9800`, the top-left of the screen.\n4. Set `rBGP`.\n5. Turn the LCD on.' },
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
        LD [$9800],A    ; top-left of the screen now shows tile 1
        LD A,$E4
        LDH [rBGP],A    ; colours 0-3 become light to dark
        LD A,$91
        LDH [rLCDC],A   ; LCD on
        HALT
box:
${BOX_DB}`,
        caption: 'Every row is two bytes, so `$FF,$FF` is a row of colour 3 and `$81,$81` is colour 3 at both ends and colour 0 between.',
      },
      { type: 'tip', text: 'The picture appears in the results panel after Run. Change a byte of the tile to see what each bit does.' },
    ],
    task: ['Make `stripes` in ROM: rows of `$FF,$00` and `$00,$FF` in turn, eight rows in all.', 'With the LCD off, copy it into tile 2 at `$8020`.', 'Turn the LCD back on with `$91`.'],
    starterCode: startWith('define stripes (16 bytes) after HALT', 'copy it to $8020 while the LCD is off'),
    hints: hints(
      ['The tile is 16 bytes: the pair $FF,$00 then the pair $00,$FF, four times. Put them after HALT with DB.', 'Wait, turn the LCD off, copy 16 bytes to $8020 with a loop, then store $91 in rLCDC.'],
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
    intro: 'The background is a grid of tile numbers. Change one byte and a tile on screen changes.',
    content: [
      { type: 'text', text: 'The grid is called the map. It is 32 tiles wide and 32 tall, with one byte for each, and starts at `$9800`. The screen shows the top-left 20 columns and 18 rows.' },
      { type: 'text', text: 'The map goes row by row. A row is 32 bytes, so moving down one row adds 32 to the address.' },
      { type: 'text', text: '1. Work out the address: `$9800 + row x 32 + column`.\n2. Wait for VBlank, or turn the LCD off.\n3. Store the tile number at that address.' },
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
      { type: 'tip', text: 'The map starts as all zeros, so every place shows tile 0.' },
    ],
    task: ['Tile 1 already holds a picture. Put it on the four corners of the visible screen.', 'The corners are (column, row) (0,0), (19,0), (0,17) and (19,17).', 'Change nothing else in the map.'],
    starterCode: startWith('tile 1 is already defined', 'the map is at $9800, 32 bytes per row'),
    hints: hints(
      ['The four corners are at $9800, $9813, $9A20 and $9A33.', 'Wait for vertical blank, put 1 in A, then store it at each address.'],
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
    intro: 'Two registers slide the background around, a little on every frame.',
    content: [
      { type: 'text', text: '`rSCX` (`$FF43`) and `rSCY` (`$FF42`) choose which pixel of the map appears at the top-left. Raising `rSCX` slides the picture left, and the edges wrap round.' },
      { type: 'text', text: 'Games use a frame loop, which updates things once for each picture drawn. After the update you are still inside VBlank. You must wait for it to end, or the loop runs many times in one frame.' },
      { type: 'text', text: '1. Wait for VBlank to start.\n2. Change `rSCX`.\n3. Wait until `rLY` is below 144 again.\n4. Count the frame and repeat.' },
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
      { type: 'tip', text: 'A real game does only quick work in VBlank, because the time is short.' },
    ],
    task: ['Scroll right by 2 pixels on each frame, for 8 frames.', '`rSCX` must end as 16.'],
    starterCode: startWith('rSCX ($FF43) scrolls the background'),
    hints: hints(
      ['In each of 8 passes, wait for vertical blank, add 2 to rSCX, then wait for it to end.', 'Without the second wait, all 8 passes can happen within one frame.'],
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
    intro: 'A sprite is a tile that can be drawn anywhere on the screen.',
    content: [
      { type: 'text', text: 'Sprites are not tied to the background grid, so they can move pixel by pixel. Sprite memory, called OAM, starts at `$FE00`. It holds 40 sprites of four bytes each.' },
      { type: 'text', text: 'Y is stored plus 16 and X plus 8, so that a sprite can slide in from off the screen. Colour 0 of a sprite is see-through.' },
      { type: 'text', text: '1. Wait for VBlank, or turn the LCD off.\n2. Store Y plus 16, X plus 8, the tile number and the flags.\n3. Set the sprite palette `rOBP0`.\n4. Turn sprites on with bit 1 of `rLCDC`, giving `$93`.' },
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
    task: ['Tile 1 already holds a picture. Show it as sprite 0 at x 40, y 64, with no flags.', '`rLCDC` must end as `$93`.'],
    starterCode: startWith('tile 1 is already defined', 'sprite 0 is at $FE00: Y+16, X+8, tile, flags'),
    hints: hints(
      ['Sprite memory holds Y plus 16 and X plus 8, so you need 80 and 48.', 'Wait for vertical blank, store 80, 48, 1 and 0 from $FE00, then write $93 to rLCDC.'],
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
    intro: 'All eight buttons are read through one register. A 0 bit means pressed.',
    content: [
      { type: 'text', text: '`rP1` (`$FF00`) reads two groups of four. The directional pad is Right, Left, Up and Down, in bits 0 to 3. The other group is A, B, Select and Start, in the same bits.' },
      { type: 'text', text: 'You choose a group by writing a 0 to bit 4 (pad) or bit 5 (buttons).' },
      { type: 'text', text: '1. Write `$20` to `rP1` to choose the directional pad.\n2. Read it back with `LDH A,[rP1]`.\n3. Test one button with `BIT`.\n4. Zero set means the bit is 0, so the button is held.' },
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
      { type: 'tip', text: 'Games usually read the buttons once each frame.' },
    ],
    task: ['B starts at 0. Read the directional pad.', 'If Left is held, put 1 in B. If Right is held, put 2 in B.', 'If neither is held, leave B at 0.'],
    starterCode: startWith('B starts at 0', 'write $20 to rP1 ($FF00), then read it', 'a 0 bit means pressed: Right is bit 0, Left is bit 1'),
    hints: hints(
      ['Write $20 to rP1, then read rP1 into A.', 'BIT 1,A tests Left and BIT 0,A tests Right. Zero means held.'],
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
    intro: 'An interrupt runs a routine of yours when something happens, such as a frame finishing.',
    content: [
      { type: 'text', text: 'An interrupt pauses your program, runs a handler, then carries on. `rIE` (`$FFFF`) chooses which events you want, and bit 0 is VBlank. `EI` ("enable interrupts") allows them and `DI` ("disable interrupts") stops them.' },
      { type: 'text', text: 'The processor jumps to a fixed address called a vector, which is `$40` for VBlank. The handler ends with `RETI` ("return from interrupt") and must save what it changes.' },
      { type: 'text', text: '1. At `$40`, write `JP` to the handler, using `SECTION`.\n2. Clear `rIF` (`$FF0F`), which records past events.\n3. Set `rIE`, then `EI`.\n4. Wait for the handler to do its work.\n5. Finish with `DI`, clear `rIE`, and `HALT`.' },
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
      { type: 'tip', text: 'The boot ROM leaves the VBlank flag set in `rIF`, so clear it first. A `HALT` with interrupts on sleeps until the next one.' },
    ],
    task: ['Count VBlank interrupts in a byte of high RAM called `frames`.', 'When 5 have been counted, turn interrupts off and stop.'],
    starterCode: startWith('vector at $40: SECTION "vblank vector", ROM0[$40]', 'main code: SECTION "main", ROM0[$150]', 'frames is one byte: SECTION "fast", HRAM'),
    hints: hints(
      ['You need a vector at $40, a handler that adds 1 and ends with RETI, and a loop that waits.', 'Clear rIF, set rIE to 1, then EI. Wait until frames is 5, then DI, clear rIE and HALT.'],
      'The handler counts frames, and the main loop waits for 5.',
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
