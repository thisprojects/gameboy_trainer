import { startWith, startWithText, hints, PUTC } from './helpers.js'

const withPutc = (code) => `${code}\n\n${PUTC}`

export default [
  {
    id: 'pointers',
    title: 'Pointers',
    module: 'Data structures',
    intro: 'A pointer is an address that tells you where a value is.',
    content: [
      { type: 'text', text: 'Keep the address in HL. Then `[HL]` means the byte at that address. `DB` ("define byte") stores bytes side by side in ROM, such as `DB 10,20,30`.' },
      { type: 'text', text: '1. Point HL at the first byte with `LD HL,numbers`.\n2. Read it with `LD A,[HL]`.\n3. Move to the next byte with `INC HL`.\n4. Use `[HL]` again, such as `ADD A,[HL]`.' },
      {
        type: 'code',
        code: `        LD HL,numbers   ; HL points at the 10
        LD A,[HL]       ; A = 10
        INC HL          ; HL points at the 20
        ADD A,[HL]      ; A = 30
        INC HL          ; HL points at the 30
        ADD A,[HL]      ; A = 60
        HALT
numbers: DB 10,20,30`,
      },
    ],
    task: ['Make `prices` holding 5, 10, 15 and 20.', 'Add them up with HL.', 'Leave the total in A.'],
    starterCode: startWith('make prices with DB after HALT'),
    hints: hints(
      ['Point HL at prices first.', 'Move HL on with INC HL before each further ADD.'],
      'Four reads through HL.',
      `        LD HL,prices
        LD A,[HL]
        INC HL
        ADD A,[HL]      ; 5 + 10
        INC HL
        ADD A,[HL]      ; + 15
        INC HL
        ADD A,[HL]      ; + 20
        HALT
prices: DB 5,10,15,20`,
    ),
    tests: [
      { name: '5,10,15,20 gives 50', expect: { registers: { A: 50 }, memory: { prices: [5, 10, 15, 20] } } },
      { name: '1,2,3,4 gives 10', setup: { memory: { prices: [1, 2, 3, 4] } }, expect: { registers: { A: 10 } } },
    ],
  },
  {
    id: 'arrays',
    title: 'Arrays',
    module: 'Data structures',
    intro: 'An array is a row of values that you reach by position.',
    content: [
      { type: 'text', text: 'Each value is an element, and its index is its position, counting from 0. `ADD HL,DE` adds the pair DE to HL.' },
      { type: 'text', text: '1. Put the index in E and set D to 0.\n2. Point HL at the array.\n3. Add the index with `ADD HL,DE`.\n4. Read or write `[HL]`.' },
      {
        type: 'code',
        code: `        LD E,2
        LD D,0          ; DE = 2, the index we want
        LD HL,table     ; HL = start of the array
        ADD HL,DE       ; HL = table + 2
        LD A,[HL]       ; A = 30
        HALT
table:  DB 10,20,30,40`,
      },
      { type: 'tip', text: 'An array of 4 elements has indexes 0 to 3. A bigger index reads whatever comes after it.' },
    ],
    task: ['`scores` is an array of five bytes in work RAM. It already holds numbers.', 'A holds an index from 0 to 4.', 'Add 5 to that element.'],
    starterCode: startWith('make scores (DS 5) in work RAM, after HALT'),
    hints: hints(
      ['Build DE from the index, then add it to the address of scores.', 'Read [HL], add 5, and store it back with LD [HL],A.'],
      'Find the element, read, add, write.',
      `        LD E,A
        LD D,0          ; DE = the index
        LD HL,scores
        ADD HL,DE
        LD A,[HL]
        ADD A,5
        LD [HL],A       ; write it back
        HALT

SECTION "vars", WRAM0
scores: DS 5`,
    ),
    tests: [0, 2, 4].map((i) => ({
      name: `index ${i}`,
      setup: { registers: { A: i }, memory: { scores: [10, 20, 30, 40, 50] } },
      expect: { memory: { scores: [10, 20, 30, 40, 50].map((v, k) => (k === i ? v + 5 : v)) } },
    })),
  },
  {
    id: 'array-loop',
    title: 'Looping over an array',
    module: 'Data structures',
    intro: 'A loop can visit every element of an array.',
    content: [
      { type: 'text', text: '`LD A,[HL+]` reads the element and then moves HL to the next one. `LD [HL+],A` stores, then moves on.' },
      { type: 'text', text: '`@` means the address of the line it is on. The `count` line comes straight after the list, so there `@` is the address just past its last byte. Subtracting `list`, the address of the first byte, leaves the length of the array.' },
      { type: 'text', text: 'Say `list` is at `$0200`. Its three bytes end just before `$0203`, so `@ - list` is `$0203 - $0200`, which is 3.' },
      { type: 'text', text: '1. Point HL at the first element.\n2. Load B with the number of elements.\n3. Read with `LD A,[HL+]`.\n4. Work on the value.\n5. Repeat with `DEC B` and `JR NZ`.' },
      {
        type: 'code',
        code: withPutc(`        LD HL,list
        LD B,COUNT      ; 3 elements
next:   LD A,[HL+]      ; read, then move on
        ADD A,'0'       ; digit to character
        CALL putc
        DEC B
        JR NZ,next
        HALT
list:   DB 7,8,9
DEF COUNT EQU @ - list  ; counted by the assembler`),
        prints: '789',
      },
    ],
    task: ['`values` is an array of five bytes in work RAM. It already holds numbers.', 'Double every element where it is.'],
    starterCode: startWith('make values (DS 5) in work RAM, after HALT'),
    hints: hints(
      ['Read with LD A,[HL] so that HL stays put until you have stored the answer.', 'After the double, LD [HL+],A stores and moves on.'],
      'Read, double, write, five times.',
      `        LD HL,values
        LD B,5
loop:   LD A,[HL]       ; read
        ADD A,A         ; double
        LD [HL+],A      ; write back and move on
        DEC B
        JR NZ,loop
        HALT

SECTION "vars", WRAM0
values: DS 5`,
    ),
    tests: [[3, 5, 7, 9, 11], [100, 0, 5, 7, 127]].map((v) => ({
      name: v.join(','),
      setup: { memory: { values: v } },
      expect: { memory: { values: v.map((n) => n * 2) } },
    })),
  },
  {
    id: 'array-terminator',
    title: 'End markers',
    module: 'Data structures',
    intro: 'A 0 at the end of an array shows a loop where to stop.',
    content: [
      { type: 'text', text: 'With an end marker you do not need to count the elements. So 0 cannot be an ordinary element.' },
      { type: 'text', text: '1. Point HL at the first element.\n2. Read it with `LD A,[HL+]`.\n3. Test it with `OR A`.\n4. Stop with `JR Z,done` if it is 0.\n5. Otherwise use it and jump back.' },
      {
        type: 'code',
        code: withPutc(`        LD HL,list
next:   LD A,[HL+]      ; read an element
        OR A            ; sets Zero if it is 0
        JR Z,done       ; 0 is the end of the array
        ADD A,'0'
        CALL putc
        JR next
done:   HALT
list:   DB 7,8,9,0`),
        prints: '789',
      },
    ],
    task: ['Make `nums` holding 4, 9, 15, 2 and then 0.', 'Add them up.', 'Leave the total in D.'],
    starterCode: startWith('make nums with DB after HALT'),
    hints: hints(
      ['Start D at 0, and add each element to it.', 'ADD A,D then LD D,A keeps the new total.'],
      'Add until the marker.',
      `        LD HL,nums
        LD D,0          ; running total
next:   LD A,[HL+]
        OR A            ; the marker?
        JR Z,done
        ADD A,D
        LD D,A
        JR next
done:   HALT
nums:   DB 4,9,15,2,0`,
    ),
    tests: [
      { name: '4,9,15,2 adds up to 30', expect: { registers: { D: 30 } } },
      { name: 'an empty array', setup: { memory: { nums: [0] } }, expect: { registers: { D: 0 } } },
      { name: 'stops at the first 0', setup: { memory: { nums: [5, 5, 0, 9, 9] } }, expect: { registers: { D: 10 } } },
    ],
  },
  {
    id: 'strings',
    title: 'Strings',
    module: 'Data structures',
    intro: 'A string is an array of characters that ends with 0.',
    content: [
      { type: 'text', text: 'You write the 0 yourself, after the text. Each byte is already a character, so you can print it as it is.' },
      { type: 'text', text: '1. Point HL at the text.\n2. Read a character with `LD A,[HL+]`.\n3. Stop at 0, using `OR A` and `JR Z`.\n4. Print it with `CALL putc`.\n5. Jump back.' },
      {
        type: 'code',
        code: withPutc(`        LD HL,msg
next:   LD A,[HL+]      ; read a character
        OR A            ; is it the 0 at the end?
        JR Z,done
        CALL putc       ; print it
        JR next
done:   HALT
msg:    DB "Hi!",0`),
        prints: 'Hi!',
      },
    ],
    task: ['Make a string `msg` holding `Hello, Game Boy!`.', 'Print it with a loop.'],
    starterCode: startWithText('make msg with DB after HALT'),
    hints: hints(
      ['Put ,0 after the closing quote.', 'The loop is the same for any length of text.'],
      'The loop from the example with a longer string.',
      withPutc(`        LD HL,msg
next:   LD A,[HL+]
        OR A
        JR Z,done
        CALL putc
        JR next
done:   HALT
msg:    DB "Hello, Game Boy!",0`),
    ),
    tests: [
      { name: 'Hello, Game Boy!', expect: { output: 'Hello, Game Boy!' } },
      { name: 'a shorter string', setup: { memory: { msg: [72, 105, 33, 0] } }, expect: { output: 'Hi!' } },
    ],
  },
  {
    id: 'search',
    title: 'Searching an array',
    module: 'Data structures',
    intro: 'A search looks at each element until it finds the one you want.',
    content: [
      { type: 'text', text: '`CP [HL]` compares A with the element that HL points at.' },
      { type: 'text', text: '1. Put the wanted value in A.\n2. Point HL at the array and put its length in B.\n3. Compare with `CP [HL]`.\n4. Jump out with `JR Z,found` on a match.\n5. Otherwise `INC HL`, `DEC B` and `JR NZ`.\n6. After the loop, nothing matched.' },
      {
        type: 'code',
        code: withPutc(`        LD HL,list
        LD B,5
        LD A,30         ; the value wanted
next:   CP [HL]
        JR Z,found
        INC HL
        DEC B
        JR NZ,next
        LD A,'N'        ; not found
        JR show
found:  LD A,'Y'
show:   CALL putc       ; prints Y
        HALT
list:   DB 10,20,30,40,50`),
        prints: 'Y',
      },
    ],
    task: ['Make `text` holding the characters `Hello*Boy`.', 'If it contains `*`, put 1 in D.', 'Otherwise put 0 in D.'],
    starterCode: startWith('make text with DB after HALT'),
    hints: hints(
      ['There are nine characters to look at. Set D to 0 before the loop.', 'Jump to a block that loads 1 into D.'],
      'Compare each character with a star.',
      `        LD HL,text
        LD B,9
        LD D,0
        LD A,'*'
next:   CP [HL]
        JR Z,found
        INC HL
        DEC B
        JR NZ,next
        HALT
found:  LD D,1
        HALT
text:   DB "Hello*Boy"`,
    ),
    tests: [
      { name: 'star in the middle', expect: { registers: { D: 1 } } },
      { name: 'not present', setup: { memory: { text: [72, 101, 108, 108, 111, 45, 66, 111, 121] } }, expect: { registers: { D: 0 } } },
      { name: 'star at the very end', setup: { memory: { text: [72, 101, 108, 108, 111, 66, 111, 121, 42] } }, expect: { registers: { D: 1 } } },
    ],
  },
  {
    id: 'max-min',
    title: 'Largest and smallest',
    module: 'Data structures',
    intro: 'Keep the best value so far while you loop.',
    content: [
      { type: 'text', text: 'This finds the smallest value. Start with 255, because no byte is bigger. For the largest, start at 0 and turn the test round.' },
      { type: 'text', text: '1. Put 255 in C, the best so far.\n2. Read an element with `LD A,[HL+]`.\n3. Compare it with `CP C`.\n4. Skip with `JR NC` if it is not smaller.\n5. Otherwise keep it with `LD C,A`.\n6. Repeat with `DEC B` and `JR NZ`.' },
      {
        type: 'code',
        code: `        LD HL,list
        LD B,4
        LD C,255        ; the best so far
next:   LD A,[HL+]
        CP C
        JR NC,keep      ; not smaller
        LD C,A          ; a new best
keep:   DEC B
        JR NZ,next
        HALT            ; C = 4
list:   DB 23,4,91,17`,
      },
    ],
    task: ['Make `list` with `DB`, after `HALT`, holding 23, 0, 91, 17 and 4.', 'Put the smallest value in C, ignoring any zeros.', 'At least one value is not 0.'],
    starterCode: startWith('make list with DB after HALT'),
    hints: hints(
      ['Use the loop from the example and start the best at 255.', 'Before comparing, test the element with OR A. If it is 0, jump past the code that keeps it.'],
      'Skip the zeros, then compare as before.',
      `        LD HL,list
        LD B,5
        LD C,255        ; the best so far
next:   LD A,[HL+]
        OR A            ; is it 0?
        JR Z,keep       ; yes: ignore it
        CP C
        JR NC,keep      ; not smaller
        LD C,A
keep:   DEC B
        JR NZ,next
        HALT            ; C = 4
list:   DB 23,0,91,17,4`,
    ),
    tests: [[23, 0, 91, 17, 4], [9, 0, 8, 0, 7], [200, 0, 0, 0, 0], [0, 0, 0, 0, 1], [5, 50, 60, 70, 80]].map((list) => ({
      name: list.join(', '),
      setup: { memory: { list } },
      expect: { registers: { C: Math.min(...list.filter((n) => n)) } },
    })),
  },
  {
    id: 'no-duplicates',
    title: 'Adding to a list',
    module: 'Data structures',
    intro: 'A list keeps its values and a count of how many it has.',
    content: [
      { type: 'text', text: 'Reserve more room than you need, so the list can grow. Nothing stops you writing past the end, so check first. `INC [HL]` adds 1 to the byte at HL.' },
      { type: 'text', text: '1. Read the count with `LD A,[length]`.\n2. Stop if the list is full, using `CP` and `JR NC`.\n3. Add the count to the list address with `ADD HL,DE`.\n4. Store the value there.\n5. Add 1 to the count.' },
      {
        type: 'code',
        code: `        XOR A
        LD [length],A   ; an empty list
        LD A,[length]
        CP 4            ; room for 4
        JR NC,full
        LD E,A
        LD D,0
        LD HL,list
        ADD HL,DE       ; first free place
        LD [HL],50
        LD HL,length
        INC [HL]
full:   HALT

SECTION "vars", WRAM0
length: DS 1
list:   DS 4`,
      },
    ],
    task: ['`list` has room for 6 bytes and `length` says how many are used. Both are in work RAM.', 'Add the value in A to the end of the list, then add 1 to `length`.', 'Do nothing if the list is full.'],
    starterCode: startWith('A = the value to add', 'make length (DS 1) and list (DS 6) in work RAM'),
    hints: hints(
      ['Keep the value in another register while you use A for the count.', 'The list is full when length is 6.'],
      'Check for room, store, count.',
      `        LD C,A          ; keep the value
        LD A,[length]
        CP 6
        JR NC,full
        LD E,A
        LD D,0
        LD HL,list
        ADD HL,DE
        LD [HL],C
        LD HL,length
        INC [HL]
full:   HALT

SECTION "vars", WRAM0
length: DS 1
list:   DS 6`,
    ),
    tests: [
      { name: 'into an empty list', setup: { registers: { A: 9 }, memory: { length: [0] } }, expect: { memory: { length: [1], list: [9] } } },
      { name: 'into a list of two', setup: { registers: { A: 3 }, memory: { length: [2], list: [1, 2] } }, expect: { memory: { length: [3], list: [1, 2, 3] } } },
      { name: 'full list', setup: { registers: { A: 7 }, memory: { length: [6], list: [1, 2, 3, 4, 5, 6] } }, expect: { memory: { length: [6], list: [1, 2, 3, 4, 5, 6] } } },
    ],
  },
  {
    id: 'block-copy',
    title: 'Copying a block',
    module: 'Data structures',
    intro: 'A loop with two pointers copies a row of bytes.',
    content: [
      { type: 'text', text: 'The Game Boy has no instruction that copies a whole block. HL points at the bytes to copy, and DE at the place to copy to.' },
      { type: 'text', text: '1. Point HL at the source and DE at the target.\n2. Put the number of bytes in B.\n3. Read with `LD A,[HL+]`.\n4. Write with `LD [DE],A`.\n5. Move on with `INC DE`, then `DEC B` and `JR NZ`.' },
      {
        type: 'code',
        code: `        LD HL,source
        LD DE,target
        LD B,3
copy:   LD A,[HL+]      ; read, step the source
        LD [DE],A       ; write
        INC DE          ; step the target
        DEC B
        JR NZ,copy
        HALT
source: DB "Hi!"

SECTION "vars", WRAM0
target: DS 3`,
      },
      { type: 'tip', text: 'A count in B reaches 255 bytes at most.' },
    ],
    task: ['Make `source` holding 1, 2, 3, 4, 5 and 6 in ROM, and `target` with `DS 6` in work RAM.', 'Copy `source` into `target`.'],
    starterCode: startWith('make source (DB) and target (DS 6 in work RAM) after HALT'),
    hints: hints(
      ['Only the length differs from the example.', 'Set B to 6.'],
      'Copy six bytes.',
      `        LD HL,source
        LD DE,target
        LD B,6
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        HALT
source: DB 1,2,3,4,5,6

SECTION "vars", WRAM0
target: DS 6`,
    ),
    tests: [
      { name: 'copy 1 to 6', expect: { memory: { source: [1, 2, 3, 4, 5, 6], target: [1, 2, 3, 4, 5, 6] } } },
      { name: 'other values', setup: { memory: { source: [9, 8, 7, 6, 5, 4] } }, expect: { memory: { target: [9, 8, 7, 6, 5, 4] } } },
    ],
  },
  {
    id: 'records',
    title: 'Records',
    module: 'Data structures',
    intro: 'A record keeps values that belong together side by side.',
    content: [
      { type: 'text', text: 'A player might have health, ammo and score. Each is a field, and its offset is how far it is from the start.' },
      { type: 'text', text: 'The record `player` is three bytes, one after another. Each constant is an `EQU` value that holds the offset of one field. It is a position, not the value stored there.' },
      {
        type: 'table',
        head: ['Constant', 'Field it names', 'Where it is', 'Value in `player`'],
        rows: [
          ['`HEALTH`\u00a0=\u00a00', 'health', 'first byte, `player`', '`9`'],
          ['`AMMO`\u00a0=\u00a01', 'ammo', 'one byte on, `player+1`', '`5`'],
          ['`SCORE`\u00a0=\u00a02', 'score', 'two bytes on, `player+2`', '`7`'],
        ],
      },
      { type: 'text', text: '1. Name each offset with `DEF` and `EQU`.\n2. Point HL at the record.\n3. Put the offset in DE.\n4. Add it with `ADD HL,DE`.\n5. Read or write `[HL]`.' },
      {
        type: 'code',
        code: withPutc(`DEF HEALTH EQU 0        ; offsets of each field
DEF AMMO   EQU 1
DEF SCORE  EQU 2
        LD HL,player
        LD DE,SCORE
        ADD HL,DE       ; HL = address of the score
        LD A,[HL]
        ADD A,'0'
        CALL putc       ; prints 7
        HALT
player: DB 9,5,7        ; health, ammo, score`),
        prints: '7',
      },
    ],
    task: ['Name the offsets `LIVES`, `KEYS` and `COINS` (0, 1 and 2) with `DEF` and `EQU`.', '`hero` is a record in work RAM: lives, keys and coins. It already holds values.', 'Take 1 from the `KEYS` field and add 15 to the `COINS` field.'],
    starterCode: startWith('make hero (DS 3) in work RAM, after HALT'),
    hints: hints(
      ['DEC [HL] takes one from the byte at HL.', 'Point HL at hero, put the offset in DE, then use ADD HL,DE to reach the field.'],
      'Reach each field by its offset.',
      `DEF LIVES EQU 0
DEF KEYS  EQU 1
DEF COINS EQU 2
        LD HL,hero
        LD DE,KEYS
        ADD HL,DE       ; HL = address of the keys field
        DEC [HL]
        LD HL,hero
        LD DE,COINS
        ADD HL,DE       ; HL = address of the coins field
        LD A,[HL]
        ADD A,15
        LD [HL],A
        HALT

SECTION "vars", WRAM0
hero: DS 3`,
    ),
    tests: [[[3, 6, 40], [3, 5, 55]], [[2, 1, 0], [2, 0, 15]], [[1, 9, 240], [1, 8, 255]]].map(([before, after]) => ({
      name: before.join(', '),
      setup: { memory: { hero: before } },
      expect: { memory: { hero: after } },
    })),
  },
  {
    id: 'field-addresses',
    title: 'Fields by name',
    module: 'Data structures',
    intro: 'The assembler can work out the address of a field for you.',
    content: [
      { type: 'text', text: 'For a record at a known label, `player+SCORE` is the address of its score. No pointer is needed.' },
      { type: 'text', text: '1. Name the offset with `DEF` and `EQU`.\n2. Read the field with `LD A,[player+SCORE]`.\n3. Change it.\n4. Store it with `LD [player+SCORE],A`.' },
      {
        type: 'code',
        code: `DEF SCORE EQU 2
        LD A,20
        LD [player+SCORE],A
        LD A,[player+SCORE]
        ADD A,5
        LD [player+SCORE],A ; score = 25
        HALT

SECTION "vars", WRAM0
player: DS 3`,
      },
    ],
    task: ['Name the offsets `XPOS`, `YPOS` and `TOTAL` (0, 1 and 2) with `DEF` and `EQU`.', '`point` is three bytes in work RAM: x, y and total. It already holds values.', 'Set the `TOTAL` field to x plus y. Then double the y field.'],
    starterCode: startWith('make point (DS 3) in work RAM, after HALT'),
    hints: hints(
      ['point+XPOS is x, point+YPOS is y and point+TOTAL is the total.', 'Work out the total before you double y.'],
      'Read two fields, write the total, then double y.',
      `DEF XPOS  EQU 0
DEF YPOS  EQU 1
DEF TOTAL EQU 2
        LD A,[point+YPOS]
        LD B,A          ; y
        LD A,[point+XPOS]
        ADD A,B         ; x + y
        LD [point+TOTAL],A
        LD A,B
        ADD A,A         ; y * 2
        LD [point+YPOS],A
        HALT

SECTION "vars", WRAM0
point:  DS 3`,
    ),
    tests: [[[3, 4, 0], [3, 8, 7]], [[10, 20, 99], [10, 40, 30]]].map(([before, after]) => ({
      name: before.join(', '),
      setup: { memory: { point: before } },
      expect: { memory: { point: after } },
    })),
  },
  {
    id: 'record-lists',
    title: 'A list of records',
    module: 'Data structures',
    intro: 'Records of the same shape can sit one after another.',
    content: [
      { type: 'text', text: 'Each record here is three bytes, so adding 3 to the pointer moves to the next one.' },
      { type: 'text', text: '1. Point HL at a field of the first record.\n2. Put the record size in DE.\n3. Read or change the field.\n4. Move on with `ADD HL,DE`.\n5. Count the records in B.' },
      {
        type: 'code',
        code: withPutc(`        LD HL,players+2 ; the first score
        LD DE,3         ; bytes in one record
        ADD HL,DE       ; the second score
        LD A,[HL]
        ADD A,'0'
        CALL putc       ; prints 4
        HALT
players: DB 9,5,2       ; health, ammo, score
         DB 8,3,4`),
        prints: '4',
      },
    ],
    task: ['`players` is three records in work RAM: health, ammo and score each.', 'Set every ammo field to 10.', 'Add 5 to every score field.'],
    starterCode: startWith('make players (DS 9) in work RAM, after HALT'),
    hints: hints(
      ['Point HL at the first ammo field. The score is the next byte.', 'After the score, HL is 2 bytes short of the next ammo field.'],
      'Two fields per record, then move on.',
      `        LD HL,players+1 ; the first ammo field
        LD DE,2
        LD B,3
loop:   LD [HL],10      ; ammo
        INC HL
        LD A,[HL]
        ADD A,5
        LD [HL],A       ; score
        ADD HL,DE       ; the next ammo field
        DEC B
        JR NZ,loop
        HALT

SECTION "vars", WRAM0
players: DS 9`,
    ),
    tests: [[[100, 2, 20, 80, 0, 40, 60, 7, 0], [100, 10, 25, 80, 10, 45, 60, 10, 5]], [[1, 1, 1, 2, 2, 2, 3, 3, 3], [1, 10, 6, 2, 10, 7, 3, 10, 8]]].map(([before, after], i) => ({
      name: `set ${i + 1}`,
      setup: { memory: { players: before } },
      expect: { memory: { players: after } },
    })),
  },
  {
    id: 'lookup-tables',
    title: 'Lookup tables',
    module: 'Data structures',
    intro: 'A lookup table stores answers that you pick by index.',
    content: [
      { type: 'text', text: 'It can be shorter than working each answer out. This table holds powers of 2.' },
      { type: 'text', text: '1. Write the answers in order with `DB`.\n2. Point HL at the table.\n3. Put the index in E and 0 in D.\n4. Add them with `ADD HL,DE`.\n5. Read the answer with `LD A,[HL]`.' },
      {
        type: 'code',
        code: `        LD A,3          ; which entry
        LD HL,powers
        LD E,A
        LD D,0
        ADD HL,DE       ; HL = powers + 3
        LD A,[HL]       ; A = 8
        HALT
powers: DB 1,2,4,8,16`,
      },
      { type: 'tip', text: 'An index past the end reads other bytes. Check the input if it could be too big.' },
    ],
    task: ['A holds a digit from 0 to 9.', 'Replace A with its square, using a table called `squares`.'],
    starterCode: startWith('A contains a digit from 0 to 9'),
    hints: hints(
      ['The table needs ten entries, from 0 to 81.', 'The digit is the index.'],
      'Index the table with the digit.',
      `        LD HL,squares
        LD E,A
        LD D,0
        ADD HL,DE
        LD A,[HL]
        HALT
squares: DB 0,1,4,9,16,25,36,49,64,81`,
    ),
    tests: [0, 3, 7, 9].map((a) => ({ name: String(a), setup: { registers: { A: a } }, expect: { registers: { A: a * a } } })),
  },
  {
    id: 'jump-tables',
    title: 'Jump tables',
    module: 'Data structures',
    intro: 'A jump table lets a number choose which code runs.',
    content: [
      { type: 'text', text: 'It is a table of addresses, made with `DW` ("define word"). `JP HL` jumps to the address held in HL.' },
      { type: 'text', text: '1. Point HL at the table and put the choice in DE.\n2. Use `ADD HL,DE` twice, as each address is 2 bytes.\n3. Read the low byte into E and the high byte into D.\n4. Copy them to H and L.\n5. Jump with `JP HL`.' },
      {
        type: 'code',
        code: withPutc(`        LD DE,1         ; which case: 0 or 1
        LD HL,table
        ADD HL,DE
        ADD HL,DE       ; table + 2 * choice
        LD E,[HL]       ; low byte
        INC HL
        LD D,[HL]       ; high byte
        LD H,D
        LD L,E
        JP HL
table:  DW case0,case1
case0:  LD A,'0'
        JR show
case1:  LD A,'1'
show:   CALL putc       ; prints 1
        HALT`),
        prints: '1',
      },
      { type: 'tip', text: 'A choice past the end jumps to a random place. Check it first if it could be too big.' },
    ],
    task: ['A holds 0, 1 or 2.', 'Use a jump table to put 10, 20 or 30 in B.'],
    starterCode: startWith('A contains 0, 1 or 2'),
    hints: hints(
      ['Move the choice into DE first.', 'Each case loads B and ends with HALT.'],
      'Pick the address, then jump to it.',
      `        LD E,A
        LD D,0
        LD HL,table
        ADD HL,DE
        ADD HL,DE
        LD E,[HL]
        INC HL
        LD D,[HL]
        LD H,D
        LD L,E
        JP HL
table:  DW case0,case1,case2
case0:  LD B,10
        HALT
case1:  LD B,20
        HALT
case2:  LD B,30
        HALT`,
    ),
    tests: [0, 1, 2].map((a) => ({ name: `case ${a}`, setup: { registers: { A: a } }, expect: { registers: { B: (a + 1) * 10 } } })),
  },
  {
    id: 'linked-queue',
    title: 'Linked lists',
    module: 'Data structures',
    intro: 'In a linked list, each item says where the next one is.',
    content: [
      { type: 'text', text: 'Each item is a word holding the next address, then a value. An address of 0 ends the list. `LD A,H` then `OR L` tests whether HL is 0.' },
      { type: 'text', text: '1. Point HL at the first item.\n2. Stop if the address is 0.\n3. Read the next address into DE.\n4. Use the value that follows.\n5. Copy DE into HL and jump back.' },
      {
        type: 'code',
        code: withPutc(`        LD HL,first
next:   LD A,H
        OR L            ; is the address 0?
        JR Z,done
        LD A,[HL+]
        LD E,A
        LD A,[HL+]
        LD D,A          ; DE = the next item
        LD A,[HL]       ; this item's value
        ADD A,'0'
        CALL putc       ; prints 7, then 8
        LD H,D
        LD L,E          ; move on
        JR next
done:   HALT
first:  DW second
        DB 7
second: DW 0            ; the last item
        DB 8`),
        prints: '78',
      },
    ],
    task: ['Add up the values in the list.', 'Leave the total in B.'],
    starterCode: `        ; add up the list, leaving the sum in B

        HALT
first:  DW second
num_a:  DB 7
second: DW third
num_b:  DB 8
third:  DW 0
num_c:  DB 9
`,
    hints: hints(
      ['The walk is the same as the example. Only the use of the value changes.', 'Start B at 0 and add each value to it.'],
      'Walk the list and add.',
      `        LD B,0
        LD HL,first
next:   LD A,H
        OR L
        JR Z,done
        LD A,[HL+]
        LD E,A
        LD A,[HL+]
        LD D,A
        LD A,[HL]
        ADD A,B
        LD B,A
        LD H,D
        LD L,E
        JR next
done:   HALT
first:  DW second
num_a:  DB 7
second: DW third
num_b:  DB 8
third:  DW 0
num_c:  DB 9`,
    ),
    tests: [
      { name: '7 + 8 + 9', expect: { registers: { B: 24 } } },
      { name: 'other values', setup: { memory: { num_a: [1], num_b: [2], num_c: [3] } }, expect: { registers: { B: 6 } } },
    ],
  },
]
