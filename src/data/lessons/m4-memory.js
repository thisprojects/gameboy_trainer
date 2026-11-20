import { startWith, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'memory',
    title: 'Memory: numbered boxes',
    module: 'Memory and data types',
    intro: 'Registers are few. Memory is a long row of numbered bytes you can read and write, but only some of it is writable.',
    content: [
      { type: 'text', text: 'The Game Boy can address 65,536 bytes, numbered 0 to 65535 (`$0000` to `$FFFF`). The number of a byte is its address. The addresses are shared between different chips, so the same row of numbers holds the cartridge, the video memory, your variables and the hardware registers.' },
      {
        type: 'table',
        head: ['Addresses', 'What lives there', 'Writable?'],
        rows: [
          ['$0000-$7FFF', 'the cartridge ROM: your program and its constant data', 'no'],
          ['$8000-$9FFF', 'video RAM: tiles and the background map', 'yes'],
          ['$C000-$DFFF', 'work RAM (WRAM): your variables', 'yes'],
          ['$FE00-$FE9F', 'sprite attributes (OAM)', 'yes'],
          ['$FF00-$FF7F', 'hardware registers (the serial port you met, the screen, the buttons)', 'yes'],
          ['$FF80-$FFFE', 'high RAM (HRAM), reached by the short `LDH` instruction', 'yes'],
        ],
      },
      { type: 'text', text: 'Your program is in ROM, which cannot be written to. So a variable, something that changes while the program runs, has to live in work RAM. A `SECTION` line tells the assembler which part of memory comes next: `SECTION "vars", WRAM0` is the start of work RAM, where `DS 1` ("define space") reserves one byte and a label names it. RAM starts out empty (its contents are not defined), so your program must store a value before it relies on one.' },
      { type: 'text', text: 'Square brackets mean "the byte at this address". `LD A,[ammo]` reads memory into A and `LD [ammo],A` writes A out to memory. Without the brackets, a label is just a number: its address. Only A can be loaded from or stored to an address like this. Put the variables after `HALT` so the processor never tries to run them:' },
      { type: 'compare', high: 'score = 3\nscore = score + 4', asm: 'LD A,3\nLD [score],A\nADD A,4\nLD [score],A\nHALT\nSECTION "vars", WRAM0\nscore:  DS 1' },
      {
        type: 'code',
        code: `        LD A,3
        LD [score],A    ; write 3 to the variable
        LD A,[score]    ; read it back
        ADD A,4
        LD [score],A    ; write 7 over it
        ADD A,'0'       ; turn the 7 into a character
        CALL putc       ; prints 7
        HALT

${PUTC}

SECTION "vars", WRAM0
score:  DS 1            ; one byte of work RAM`,
        prints: '7',
      },
      { type: 'tip', text: 'A write to ROM does nothing on a real cartridge (the trainer stops the program and says so, because it is nearly always a mistake). Constant data such as text and tables stays in ROM; anything you change goes in RAM.' },
    ],
    task: ['Create a one-byte variable called ammo in work RAM (after the HALT, under a SECTION line).', 'Register B holds a number. Store it in ammo, then add 4 to the value in ammo.'],
    starterCode: startWith('B holds a starting number', 'define ammo in work RAM after HALT: SECTION "vars", WRAM0 then ammo: DS 1'),
    hints: hints(
      ['Put the variable after HALT: a SECTION line for WRAM0, then a label and DS 1.', 'Only A can be stored to an address, so copy B into A, store it with LD [ammo],A, then read, add and store again.'],
      'Define the variable in WRAM, store B, then read, add and write back.',
      `        LD A,B
        LD [ammo],A     ; start with B
        LD A,[ammo]     ; read
        ADD A,4         ; change
        LD [ammo],A     ; write back
        HALT

SECTION "vars", WRAM0
ammo:   DS 1`,
    ),
    tests: [
      { name: '6 becomes 10', setup: { registers: { B: 6 } }, expect: { memory: { ammo: [10] } } },
      { name: '250 becomes 254', setup: { registers: { B: 250 } }, expect: { memory: { ammo: [254] } } },
      { name: '0 becomes 4', setup: { registers: { B: 0 } }, expect: { memory: { ammo: [4] } } },
    ],
  },
  {
    id: 'pointers',
    title: 'Pointers: HL and [HL]',
    module: 'Memory and data types',
    intro: 'Put an address in HL and `[HL]` becomes the byte it points at. Move HL and you move along memory.',
    content: [
      { type: 'text', text: 'A pointer is a variable that holds an address, such as the address of another variable. On the Game Boy, `HL` is the pointer register. `LD HL,first` puts the address of the variable `first` in HL, and `[HL]` then means "the byte at the address in HL". You can read it with `LD A,[HL]` and write it with `LD [HL],A`.' },
      { type: 'text', text: 'Because HL is a normal 16-bit number, `INC HL` moves the pointer to the next byte and `DEC HL` moves it back. `[HL]` also works as an operand of most arithmetic: `ADD A,[HL]` adds the byte HL points at.' },
      {
        type: 'code',
        code: `        LD HL,first     ; HL = address of the variable first
        LD [HL],10      ; store 10 through the pointer
        INC HL          ; HL now points at the next byte
        LD [HL],20
        DEC HL
        LD A,[HL]       ; A = 10
        INC HL
        ADD A,[HL]      ; A = 10 + 20 = 30
        LD [HL],A       ; store 30 over the 20
        HALT

SECTION "vars", WRAM0
first:  DS 1            ; two byte variables, side by side
second: DS 1`,
      },
      { type: 'text', text: '`INC [HL]` and `DEC [HL]` change the byte HL points at directly, with no need to go through A. `BC` and `DE` can act as pointers too, but only to and from A: `LD A,[DE]` and `LD [BC],A`.' },
      { type: 'tip', text: 'Do not confuse `LD A,[HL]` (the byte HL points at) with `LD A,H` (the top half of the pointer itself).' },
    ],
    task: ['Create two one-byte variables side by side in work RAM: first and second.', 'They already hold values when the program starts. Use HL as a pointer to swap them.', 'You may use A and B as scratch registers.'],
    starterCode: startWith('define first and second in work RAM after HALT (one straight after the other)', 'their values are given: swap them'),
    hints: hints(
      ['Put the variables after HALT under SECTION "vars", WRAM0: first: DS 1, then second: DS 1 on the next line, so they sit in neighbouring bytes.', 'Point HL at first with LD HL,first. Read one byte into A and the other into B before you write anything back.', 'INC HL steps to the second byte and DEC HL steps back.'],
      'Define both variables, read both, then write them back the other way round.',
      `        LD HL,first
        LD A,[HL]       ; first
        INC HL
        LD B,[HL]       ; second
        LD [HL],A       ; second := first
        DEC HL
        LD [HL],B       ; first := second
        HALT

SECTION "vars", WRAM0
first:  DS 1
second: DS 1`,
    ),
    tests: [
      { name: 'swap 5 and 9', setup: { memory: { first: [5, 9] } }, expect: { memory: { first: [9, 5] } } },
      { name: 'swap 0 and 255', setup: { memory: { first: [0, 255] } }, expect: { memory: { first: [255, 0] } } },
      { name: 'equal values', setup: { memory: { first: [7, 7] } }, expect: { memory: { first: [7, 7] } } },
    ],
  },
  {
    id: 'arrays',
    title: 'Arrays: one byte after another',
    module: 'Memory and data types',
    intro: 'An array is just consecutive bytes. The start address plus the index gives you any element.',
    content: [
      { type: 'text', text: '`DB` can list many values, and they are stored side by side in ROM. `DS 4` in RAM reserves four bytes side by side. Either way, element 0 is at the label, element 1 at the label plus 1, and so on. To reach element `i`, put the start in HL and step along with `INC HL` `i` times. For a bigger or variable index, put `i` in DE and use `ADD HL,DE` instead.' },
      { type: 'text', text: 'Data that never changes, such as a table of characters, is best kept in ROM with `DB`. An array you change needs `DS` in work RAM.' },
      {
        type: 'code',
        code: `        LD HL,table
        INC HL
        INC HL          ; HL = table + 2, the third element
        LD A,[HL]       ; A = the character at index 2
        CALL putc       ; print it
        HALT

${PUTC}

table:  DB 'A','B','C','D'`,
        prints: 'C',
      },
      { type: 'tip', text: 'Programmers count from 0, so the first element is index 0 and an array of 4 elements has indexes 0 to 3. `INC HL` is also how you walk along an array one element at a time.' },
    ],
    task: ['Create an array in ROM called scores holding the four bytes 10, 20, 30 and 40.', 'Create a four-byte array called board in work RAM (its values are given when the program starts).', 'Copy element 2 (the third one) of scores into element 3 (the last one) of board. Also leave it in register A.'],
    starterCode: startWith('define scores (DB) and board (DS 4 in work RAM) after HALT'),
    hints: hints(
      ['scores is a label followed by DB and four values. board is under SECTION "vars", WRAM0 with DS 4. Put both after HALT.', 'Point HL at scores and step twice to element 2, then read it. Then point HL at board and step three times to element 3 to write it.'],
      'Define both arrays, read element 2 of one, write element 3 of the other.',
      `        LD HL,scores
        INC HL
        INC HL          ; element 2
        LD A,[HL]       ; read it
        LD HL,board
        INC HL
        INC HL
        INC HL          ; element 3
        LD [HL],A       ; write it
        HALT
scores: DB 10,20,30,40

SECTION "vars", WRAM0
board:  DS 4`,
    ),
    tests: [
      { name: '10,20,30,40', setup: { memory: { board: [0, 0, 0, 0] } }, expect: { registers: { A: 30 }, memory: { scores: [10, 20, 30, 40], board: [0, 0, 0, 30] } } },
      { name: 'other values', setup: { memory: { scores: [1, 2, 3, 4], board: [9, 9, 9, 9] } }, expect: { registers: { A: 3 }, memory: { board: [9, 9, 9, 3] } } },
      { name: 'zero element', setup: { memory: { scores: [9, 8, 0, 6], board: [1, 2, 3, 4] } }, expect: { registers: { A: 0 }, memory: { board: [1, 2, 3, 0] } } },
    ],
  },
  {
    id: 'words',
    title: 'Words: 16-bit values in memory',
    module: 'Memory and data types',
    intro: 'A 16-bit value takes two bytes of memory, low byte first.',
    content: [
      { type: 'text', text: 'Numbers bigger than 255 take two bytes in memory. `DW` ("define word") stores a 16-bit value in ROM, and the Game Boy stores it little-endian: the low byte first, then the high byte. So `DW $1234` puts `$34` at the label and `$12` at the next address. In RAM, `DS 2` reserves the two bytes.' },
      { type: 'text', text: 'Unlike the Z80, the Game Boy has no instruction that loads a whole 16-bit register from an address. You read the two bytes through A, one at a time: the low byte into `L` and the high byte (the next address) into `H`. To write the word back, store `L` then `H` the same way. `[label+1]` is the address one byte after the label.' },
      {
        type: 'code',
        code: `        LD A,$34
        LD [value],A    ; low byte
        LD A,$12
        LD [value+1],A  ; high byte
        LD A,[value]
        LD L,A
        LD A,[value+1]
        LD H,A          ; HL = $1234
        INC HL          ; HL = $1235
        LD A,L
        LD [value],A    ; store it back, low byte first
        LD A,H
        LD [value+1],A
        HALT

SECTION "vars", WRAM0
value:  DS 2            ; a 16-bit variable`,
      },
    ],
    task: ['Create two 16-bit variables in work RAM: count and total (two bytes each). count already holds a value when the program starts.', 'Store count + 1 in total. Leave count where it is.'],
    starterCode: startWith('define the words count and total in work RAM after HALT (DS 2 each)'),
    hints: hints(
      ['Each word is a label followed by DS 2, under SECTION "vars", WRAM0, placed after HALT.', 'Read the low byte of count into L and the high byte into H (through A), then INC HL adds one to all 16 bits. Store L and H into total the same way.'],
      'Read the two bytes into HL, add one, write them to the other word.',
      `        LD A,[count]
        LD L,A          ; low byte
        LD A,[count+1]
        LD H,A          ; high byte
        INC HL
        LD A,L
        LD [total],A
        LD A,H
        LD [total+1],A
        HALT

SECTION "vars", WRAM0
count:  DS 2
total:  DS 2`,
    ),
    tests: [
      { name: '255 + 1 carries into the high byte', setup: { memory: { count: [0xff, 0x00] } }, expect: { memory: { count: [0xff, 0x00], total: [0x00, 0x01] } } },
      { name: '$1234', setup: { memory: { count: [0x34, 0x12] } }, expect: { memory: { count: [0x34, 0x12], total: [0x35, 0x12] } } },
      { name: '$FFFF wraps to 0', setup: { memory: { count: [0xff, 0xff] } }, expect: { memory: { total: [0x00, 0x00] } } },
    ],
  },
  {
    id: 'sum-32',
    title: '32-bit numbers: chaining ADD and ADC',
    module: 'Memory and data types',
    intro: 'For numbers bigger than 65535, store four bytes and add them a byte at a time: `ADD` for the lowest byte, then `ADC` for the others.',
    content: [
      { type: 'text', text: 'Scores, timers and frame counters often outgrow 16 bits (65535). A 32-bit number takes four bytes, stored lowest byte first like any word. 70000 is 1 x 65536 + 4464, which is the bytes `$70 $11 $01 $00`.' },
      { type: 'text', text: 'The Game Boy cannot add 32-bit numbers directly. You add the lowest bytes with `ADD`, then each higher byte with `ADC` ("add with carry"), and the Carry flag passes the overflow along from one byte to the next. `LD` does not change the flags, so the carry survives the loads and stores in between.' },
      { type: 'text', text: 'This example adds a 32-bit amount to a 32-bit total, in place. The amount is built in RAM first, to keep the example short, by storing the bytes of 80000 ($01 $38 $80 as the three low bytes):' },
      {
        type: 'code',
        code: `        LD A,$70
        LD [total],A
        LD A,$11
        LD [total+1],A
        LD A,1
        LD [total+2],A  ; total = 70000
        XOR A
        LD [total+3],A
        LD A,[total]
        ADD A,$80       ; add 80000 = $013880: lowest byte first
        LD [total],A
        LD A,[total+1]
        ADC A,$38       ; next byte, plus the carry
        LD [total+1],A
        LD A,[total+2]
        ADC A,$01       ; and the next
        LD [total+2],A
        LD A,[total+3]
        ADC A,0         ; carry into the top byte
        LD [total+3],A  ; total = 150000
        HALT

SECTION "vars", WRAM0
total:  DS 4`,
      },
      { type: 'tip', text: 'Use `ADD` for the lowest byte and `ADC` for every byte above it, exactly as with 16-bit sums.' },
    ],
    task: ['Create three 32-bit numbers in work RAM (four bytes each): first, second and sum. first and second already hold values.', 'Store first + second in sum. Leave first and second where they are.'],
    starterCode: startWith('define first, second and sum in work RAM after HALT (DS 4 each)'),
    hints: hints(
      ['Each number is a label followed by DS 4, under SECTION "vars", WRAM0. Lowest byte first.', 'For each byte, load first into A, put it in B, load second into A and add B. Use ADD for the lowest byte and ADC for the three above it. Store each answer in sum.'],
      'Define the numbers, then ADD the lowest byte and ADC the other three.',
      `        LD A,[first]
        LD B,A
        LD A,[second]
        ADD A,B         ; lowest byte, may set carry
        LD [sum],A
        LD A,[first+1]
        LD B,A
        LD A,[second+1]
        ADC A,B         ; plus the carry
        LD [sum+1],A
        LD A,[first+2]
        LD B,A
        LD A,[second+2]
        ADC A,B
        LD [sum+2],A
        LD A,[first+3]
        LD B,A
        LD A,[second+3]
        ADC A,B
        LD [sum+3],A
        HALT

SECTION "vars", WRAM0
first:  DS 4
second: DS 4
sum:    DS 4`,
    ),
    tests: [
      { name: '100000 + 200000', setup: { memory: { first: [0xa0, 0x86, 0x01, 0x00], second: [0x40, 0x0d, 0x03, 0x00] } }, expect: { memory: { first: [0xa0, 0x86, 0x01, 0x00], second: [0x40, 0x0d, 0x03, 0x00], sum: [0xe0, 0x93, 0x04, 0x00] } } },
      { name: '70000 + 80000', setup: { memory: { first: [0x70, 0x11, 0x01, 0x00], second: [0x80, 0x38, 0x01, 0x00] } }, expect: { memory: { sum: [0xf0, 0x49, 0x02, 0x00] } } },
      { name: '65535 + 1 carries into the third byte', setup: { memory: { first: [0xff, 0xff, 0x00, 0x00], second: [0x01, 0x00, 0x00, 0x00] } }, expect: { memory: { sum: [0x00, 0x00, 0x01, 0x00] } } },
      { name: '4294967295 + 1 wraps to 0', setup: { memory: { first: [0xff, 0xff, 0xff, 0xff], second: [0x01, 0x00, 0x00, 0x00] } }, expect: { memory: { sum: [0x00, 0x00, 0x00, 0x00] } } },
    ],
  },
  {
    id: 'constants',
    title: 'Named constants with EQU',
    module: 'Memory and data types',
    intro: 'Give numbers names so a program says what it means.',
    content: [
      { type: 'text', text: '`DEF name EQU value` defines a constant. It costs nothing at run time: the assembler replaces the name with the value everywhere. You can do arithmetic on constants, and a single `EQU` at the top lets you change a value in one place. The hardware names you have been using, such as `rSB` (`$FF01`) and `rSC` (`$FF02`), are constants defined exactly like this.' },
      { type: 'compare', high: 'WIDTH = 2\nHEIGHT = 3\narea = WIDTH * HEIGHT', asm: 'DEF WIDTH   EQU 2\nDEF HEIGHT  EQU 3\n        LD A,WIDTH*HEIGHT' },
      {
        type: 'code',
        code: `DEF WIDTH   EQU 2
DEF HEIGHT  EQU 3
        LD A,WIDTH*HEIGHT
        ADD A,'0'
        CALL putc       ; prints 6
        HALT

${PUTC}`,
        prints: '6',
      },
      { type: 'tip', text: 'Constants are for values known when you write the program. They are not registers or memory, so they cannot change while it runs.' },
      { type: 'tip', text: 'The `*` in `WIDTH*HEIGHT` is the assembler multiplying two numbers while it builds your program, and it writes the answer (6) into the instruction. The Game Boy has no multiply instruction, so something like `LD A,B*C` does not work: registers only have values when the program runs.' },
    ],
    task: ['Define a constant PRICE equal to 25 and a constant TAX equal to 3.', 'Load register A with PRICE + TAX and register B with PRICE * 2.'],
    starterCode: '        ; define PRICE and TAX here, then use them\n\n        HALT\n',
    hints: hints(
      ['Write each constant as DEF name EQU value, at the start of the program.', 'In LD you can write an expression such as PRICE*2.'],
      'Two constants and two loads that use them.',
      `DEF PRICE   EQU 25
DEF TAX     EQU 3
        LD A,PRICE+TAX
        LD B,PRICE*2
        HALT`,
    ),
    tests: [{ name: 'A = 28, B = 50', expect: { registers: { A: 28, B: 50 } } }],
  },
]
