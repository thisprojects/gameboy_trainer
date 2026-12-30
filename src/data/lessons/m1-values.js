import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'registers-and-ld',
    title: 'Registers and LD',
    module: 'Values and variables',
    intro: 'A register is a small box inside the processor that holds a number. `LD` ("load") puts a number in one.',
    content: [
      { type: 'text', text: 'The registers you will use are `A B C D E H L`. Each holds a whole number from 0 to 255, because it is made of 8 bits.' },
      { type: 'text', text: '1. Write `LD`.\n2. Name the register, such as `B`.\n3. Add a comma and the number, such as `LD B,7`.\n4. End the program with `HALT` ("halt").' },
      {
        type: 'code',
        code: `        LD B,7          ; B = 7
        LD C,200        ; C = 200
        HALT            ; stop the processor`,
      },
      { type: 'tip', text: '`HALT` stops the processor. Without it the processor runs on into whatever bytes come next. Anything after `;` is a comment.' },
    ],
    task: ['Make register A hold 42.', 'Make register D hold 9.'],
    starterCode: START,
    hints: hints(
      ['One LD line sets one register.', 'The register goes first, then the number.'],
      'Two loads and a HALT.',
      `        LD A,42         ; A = 42
        LD D,9          ; D = 9
        HALT`,
    ),
    tests: [{ name: 'A = 42 and D = 9', expect: { registers: { A: 42, D: 9 } } }],
  },
  {
    id: 'copying-registers',
    title: 'Copying between registers',
    module: 'Values and variables',
    intro: '`LD` can also copy one register into another.',
    content: [
      { type: 'text', text: 'You copy a value when you need it in a second place.' },
      { type: 'text', text: '1. Load the first register with a number.\n2. Write `LD` and the register that receives the copy.\n3. Add a comma and the register to copy from, as in `LD C,B`.' },
      {
        type: 'code',
        code: `        LD A,10         ; A = 10
        LD B,A          ; B = A, so B = 10
        LD C,B          ; C = B, so C = 10
        HALT            ; A, B and C all hold 10`,
      },
      { type: 'tip', text: 'It is a copy, not a move. The register you copy from keeps its value.' },
      { type: 'tip', text: 'The tests start with leftover values in the registers. Set every register your program relies on.' },
    ],
    task: ['Register B already holds a number.', 'Copy it into C and into D.'],
    starterCode: startWith('B already holds a number'),
    hints: hints(
      ['Write one LD line for each copy.', 'The register that receives the value goes first.'],
      'Both copies come from B.',
      `        LD C,B          ; C = B
        LD D,B          ; D = B
        HALT`,
    ),
    tests: [7, 200].map((b) => ({ name: `B = ${b}`, setup: { registers: { B: b } }, expect: { registers: { B: b, C: b, D: b } } })),
  },
  {
    id: 'number-forms',
    title: 'Ways to write a number',
    module: 'Values and variables',
    intro: 'You can write the same number in four ways.',
    content: [
      { type: 'text', text: 'Pick the form that is clearest to read. The processor stores the same byte each time. Each row of this table means 65.' },
      { type: 'text', text: '1. Write digits alone for decimal: `65`.\n2. Start with `$` for hexadecimal: `$41`.\n3. Start with `%` for binary: `%01000001`.\n4. Use single quotes for a character: `\'A\'`.' },
      {
        type: 'table',
        head: ['Form', 'How to mark it', 'Example: 65'],
        rows: [
          ['Decimal', 'nothing, just the digits', '`65`'],
          ['Hexadecimal', 'start with `$`', '`$41`'],
          ['Binary', 'start with `%`', '`%01000001`'],
          ['Character', 'one character in single quotes', "`'A'`"],
        ],
      },
      {
        type: 'code',
        code: `        LD A,65         ; decimal
        LD B,$41        ; hexadecimal
        LD C,%01000001  ; binary
        LD D,'A'        ; the character code for A
        HALT            ; all four hold 65`,
      },
    ],
    task: ['Put the hexadecimal number 7F in register A.', 'Put the binary number 10101010 in register B.', 'Put the character Q in register C.'],
    starterCode: START,
    hints: hints(
      ['Each form has its own mark in front of it, or around it.', 'Use $ for hexadecimal, % for binary and quotes for a character.'],
      'One load for each form.',
      `        LD A,$7F        ; hexadecimal
        LD B,%10101010  ; binary
        LD C,'Q'        ; character
        HALT`,
    ),
    tests: [{ name: 'A = $7F, B = %10101010, C = "Q"', expect: { registers: { A: 127, B: 170, C: 81 } } }],
  },
  {
    id: 'memory',
    title: 'Variables in memory',
    module: 'Values and variables',
    intro: 'A variable is a named byte in memory.',
    content: [
      { type: 'text', text: 'Your program is in ROM, which cannot be changed. So a variable lives in work RAM. A label is a name for a place. `DS` ("define space") reserves bytes, and `SECTION` says which memory comes next. Square brackets mean "the byte at this place".' },
      { type: 'text', text: '1. After `HALT`, write `SECTION "vars", WRAM0`.\n2. Make the variable, such as `score: DS 1`.\n3. Store a value from A with `LD [score],A`.\n4. Read it back with `LD A,[score]`.' },
      {
        type: 'code',
        code: `        LD A,10
        LD [score],A    ; score now holds 10
        LD A,[score]    ; A = 10
        LD [copy],A     ; copy now holds 10
        HALT

SECTION "vars", WRAM0
score:  DS 1
copy:   DS 1`,
      },
      { type: 'tip', text: 'Work RAM starts with unknown contents. Store a value before you rely on one. Only A can be loaded from or stored to a label like this.' },
    ],
    task: ['Make two variables in work RAM: `lives` and `saved`.', '`lives` already holds a number. Copy it into `saved`.', 'Then store 5 in `lives`.'],
    starterCode: startWith('make lives and saved in work RAM, after HALT'),
    hints: hints(
      ['Read the old value before you overwrite it.', 'A carries the value from one variable to the other.'],
      'Copy first, then store the new value.',
      `        LD A,[lives]
        LD [saved],A    ; keep the old value
        LD A,5
        LD [lives],A    ; the new value
        HALT

SECTION "vars", WRAM0
lives:  DS 1
saved:  DS 1`,
    ),
    tests: [3, 9].map((n) => ({ name: `lives ${n}`, setup: { memory: { lives: [n] } }, expect: { memory: { lives: [5], saved: [n] } } })),
  },
  {
    id: 'constants',
    title: 'Named constants',
    module: 'Values and variables',
    intro: 'A constant is a name for a number that never changes.',
    content: [
      { type: 'text', text: 'A name such as `LIVES` tells the reader what a number means. The assembler swaps the name for the number before the program runs.' },
      { type: 'text', text: '1. Write `DEF` ("define"), the name, `EQU` ("equate") and the number.\n2. Use the name wherever you would write the number.\n3. To change the value, edit that line only.' },
      {
        type: 'code',
        code: `DEF LIVES EQU 3
        LD A,LIVES      ; A = 3
        LD B,LIVES+1    ; B = 4
        HALT`,
      },
      { type: 'tip', text: '`LIVES+1` is a sum that the assembler works out. The next lesson explains these.' },
    ],
    task: ['Make a constant `PRICE` equal to 25 and a constant `TAX` equal to 3.', 'Load A with `PRICE+TAX`.', 'Load B with `PRICE*2`.'],
    starterCode: START,
    hints: hints(
      ['Write the two DEF lines first.', 'The assembler does the sum, so one LD is enough for each register.'],
      'Two constants and two loads.',
      `DEF PRICE EQU 25
DEF TAX   EQU 3
        LD A,PRICE+TAX
        LD B,PRICE*2
        HALT`,
    ),
    tests: [{ name: 'A = 28, B = 50', expect: { registers: { A: 28, B: 50 } } }],
  },
  {
    id: 'expressions',
    title: 'Constant expressions',
    module: 'Values and variables',
    intro: 'The assembler can do sums for you, using values it knows before the program runs.',
    content: [
      { type: 'text', text: 'A constant expression is a sum such as `LIVES+1`. The assembler works it out at assembly time, which is when it turns your code into bytes. The program only holds the answer.' },
      { type: 'text', text: 'It knows the numbers you write, `EQU` names and labels. A label stands for an address, which is fixed before the program runs. It cannot know what a register or a byte in memory will hold, as those change while the program runs.' },
      { type: 'text', text: '1. Check that every part is a number, an `EQU` name or a label.\n2. Write the sum where the number would go, using `+`, `-` or `*`.\n3. To reach the byte after a label, write `label+1` inside the brackets, as in `LD A,[scores+1]`.' },
      {
        type: 'code',
        code: `DEF STEP EQU 10
        LD A,STEP*3     ; A = 30
        LD [total],A
        LD A,[scores+1] ; A = 20, the second byte
        HALT
scores: DB 10,20,30

SECTION "vars", WRAM0
total:  DS 1`,
        caption: '`DB` ("define byte") puts fixed values in ROM, one after another. You can read them, but not change them.',
      },
      { type: 'tip', text: '`[scores+1]` is the next address. It does not add 1 to the value stored there.' },
      { type: 'tip', text: '`[scores+B]` is not possible, because B only has a value while the program runs. You will use pointers for that later.' },
    ],
    task: ['After `HALT`, make `prices` with `DB`, holding 4, 6 and 9. Make `chosen` in work RAM.', 'Copy the third price into `chosen`.', 'Make a constant `TAX` equal to 2, and load B with `TAX*5`.'],
    starterCode: startWith('make prices after HALT, and chosen in work RAM'),
    hints: hints(
      ['The first price is at prices, so the third is two bytes further on.', 'Read the third price into A and store it in chosen. Then let the assembler work out TAX*5.'],
      'One copy from a label plus an offset, then one load of a sum.',
      `DEF TAX EQU 2
        LD A,[prices+2] ; the third price
        LD [chosen],A
        LD B,TAX*5      ; B = 10
        HALT
prices: DB 4,6,9

SECTION "vars", WRAM0
chosen: DS 1`,
    ),
    tests: [
      { name: 'third price 9', expect: { registers: { B: 10 }, memory: { chosen: [9] } } },
      { name: 'third price 7', setup: { memory: { prices: [1, 2, 7] } }, expect: { registers: { B: 10 }, memory: { chosen: [7] } } },
    ],
  },
  {
    id: 'sixteen-bit',
    title: 'Register pairs',
    module: 'Values and variables',
    intro: 'Two registers joined together hold a number up to 65535.',
    content: [
      { type: 'text', text: 'One register stops at 255. A register pair uses two registers for one bigger number. The pairs are `BC`, `DE` and `HL`.' },
      { type: 'text', text: 'The high byte counts the whole lots of 256. The low byte holds what is left over. The first letter of a pair holds the high byte.' },
      { type: 'text', text: 'To split `1000`:\n1. Count the whole lots of 256 that fit. There are 3, which make `768`.\n2. Take them away: `1000 - 768` leaves `232`.\n3. The high byte 3 goes in H and `232` goes in L.' },
      {
        type: 'table',
        head: ['Number in HL', 'H (high byte)', 'L (low byte)'],
        rows: [['`200`', '`0`', '`200`'], ['`256`', '`1`', '`0`'], ['`1000`', '`3`', '`232`'], ['`65535`', '`255`', '`255`']],
      },
      { type: 'text', text: '`LD HL,1000` does this split for you. No single instruction copies one pair to another, so you copy each half.' },
      {
        type: 'code',
        code: `        LD HL,1000      ; H = 3 and L = 232
        LD B,H          ; copy the high byte
        LD C,L          ; copy the low byte, so BC = 1000
        HALT`,
      },
    ],
    task: ['Load HL with 5000.', 'Copy HL into DE, one half at a time.'],
    starterCode: START,
    hints: hints(
      ['H goes into D.', 'You need two copies, one for each half.'],
      'Copy both halves.',
      `        LD HL,5000
        LD D,H          ; high half
        LD E,L          ; low half
        HALT`,
    ),
    tests: [{ name: 'HL and DE hold 5000', expect: { registers: { HL: 5000, DE: 5000 } } }],
  },
  {
    id: 'words',
    title: '16-bit variables',
    module: 'Values and variables',
    intro: 'A word is a variable made of two bytes, for numbers up to 65535.',
    content: [
      { type: 'text', text: 'The low byte comes first in memory. `DS 2` makes room for a word. A label plus 1, as in `score+1`, is the second byte. The Game Boy moves a word through A, one byte at a time.' },
      { type: 'text', text: '1. Make the word with `DS 2`.\n2. Read the low byte with `LD A,[score]`.\n3. Store it with `LD [best],A`.\n4. Do the same for `score+1` and `best+1`.' },
      {
        type: 'code',
        code: `        LD A,232        ; low byte of 1000
        LD [score],A
        LD A,3          ; high byte
        LD [score+1],A
        LD A,[score]    ; copy score into best
        LD [best],A
        LD A,[score+1]
        LD [best+1],A
        HALT

SECTION "vars", WRAM0
score:  DS 2
best:   DS 2`,
      },
    ],
    task: ['Make two words in work RAM: `count` and `total`.', '`count` already holds a number. Copy it into `total`.'],
    starterCode: startWith('make the words count and total in work RAM, after HALT'),
    hints: hints(
      ['Each word is two bytes.', 'Copy the low byte, then the high byte.'],
      'Two bytes, one after the other.',
      `        LD A,[count]
        LD [total],A    ; low byte
        LD A,[count+1]
        LD [total+1],A  ; high byte
        HALT

SECTION "vars", WRAM0
count:  DS 2
total:  DS 2`,
    ),
    tests: [[44, 1], [52, 18]].map((w) => ({ name: `${w[0] + 256 * w[1]}`, setup: { memory: { count: w } }, expect: { memory: { count: w, total: w } } })),
  },
]
