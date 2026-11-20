import { startWith, startWithText, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'array-loop',
    title: 'Looping over an array',
    module: 'Arrays and strings',
    intro: 'Combine a pointer in HL with a counter in B to visit every element, and let `[HL+]` step the pointer for you.',
    content: [
      { type: 'text', text: 'Point HL at the first element, put the number of elements in B, and loop: work on the byte HL points at, move on, and count the elements with `DEC B` and `JR NZ`. The array is processed one byte at a time, in order.' },
      { type: 'text', text: 'Reading a byte and then stepping on is so common that the Game Boy has a single instruction for it: `LD A,[HL+]` loads A from the byte HL points at and then adds one to HL. Its partner `LD [HL+],A` stores A and then adds one. (Also `LD A,[HL-]` and `LD [HL-],A`, which step backwards.) This replaces an `LD A,[HL]` followed by `INC HL`.' },
      { type: 'compare', high: 'for x in list:\n    show(x)', asm: '        LD HL,list\n        LD B,3\nnext:   LD A,[HL+]\n        ADD A,\'0\'\n        CALL putc\n        DEC B\n        JR NZ,next\nlist:   DB 7,8,9' },
      {
        type: 'code',
        code: `        LD HL,list
        LD B,3          ; three elements
next:   LD A,[HL+]      ; read an element, then move on
        ADD A,'0'       ; turn the digit into its character
        CALL putc       ; print the element
        LD A,10
        CALL putc       ; and a new line
        DEC B
        JR NZ,next
        HALT

${PUTC}

list:   DB 7,8,9`,
        prints: '7\n8\n9\n',
      },
      { type: 'tip', text: 'Constant arrays live in ROM, which cannot be changed. To change the elements, copy them into an array in work RAM as you go. `LD [DE],A` stores A at the address in DE, so keep the destination in DE and step it with `INC DE`.' },
    ],
    task: ['Create an array called values in ROM holding the five bytes 3, 5, 7, 9 and 11, and a five-byte array called doubled in work RAM.', 'Using a loop, store every element of values, doubled, into the matching element of doubled.'],
    starterCode: startWith('define values (DB) after HALT, and doubled (DS 5) in work RAM'),
    hints: hints(
      ['Define values after HALT with DB. Define doubled after it under SECTION "vars", WRAM0 with DS 5.', 'Point HL at values and DE at doubled, and put the length, 5, in B. Read each element into A with LD A,[HL+], double it, store it with LD [DE],A, and step DE on.'],
      'A loop that reads with [HL+], doubles, and writes to [DE].',
      `        LD HL,values
        LD DE,doubled
        LD B,5          ; five elements
loop:   LD A,[HL+]      ; read and step on
        ADD A,A         ; double
        LD [DE],A       ; write to the other array
        INC DE
        DEC B
        JR NZ,loop
        HALT
values: DB 3,5,7,9,11

SECTION "vars", WRAM0
doubled: DS 5`,
    ),
    tests: [
      { name: '3,5,7,9,11', setup: { memory: { doubled: [0, 0, 0, 0, 0] } }, expect: { memory: { doubled: [6, 10, 14, 18, 22] } } },
      { name: 'zeros and big values', setup: { memory: { values: [100, 0, 5, 7, 127], doubled: [1, 1, 1, 1, 1] } }, expect: { memory: { doubled: [200, 0, 10, 14, 254] } } },
      { name: 'the values are left alone', setup: { memory: { values: [1, 2, 3, 4, 5] } }, expect: { memory: { values: [1, 2, 3, 4, 5], doubled: [2, 4, 6, 8, 10] } } },
    ],
  },
  {
    id: 'array-terminator',
    title: 'Ending an array with 0',
    module: 'Arrays and strings',
    intro: 'Put a 0 after the last element, and a loop can find the end by itself, with no counter.',
    content: [
      { type: 'text', text: 'A counter in B works when you know the length in advance. If you add or remove an element you must remember to change the count too. Another way is to end the array with a 0 byte, a "terminator", so the data marks its own end. The loop reads each element and tests it. If it is 0 the array is finished; otherwise it works on the element and moves on.' },
      { type: 'text', text: '`OR A` does not change A, but it sets the Zero flag when A is 0. So `LD A,[HL+]` then `OR A` then `JR Z,done` stops the loop at the terminator. The catch is that 0 can no longer be a real element, because it would end the array early.' },
      { type: 'compare', high: 'i = 0\nwhile list[i] != 0:\n    show(list[i])\n    i += 1', asm: '        LD HL,list\nnext:   LD A,[HL+]\n        OR A\n        JR Z,done\n        ADD A,\'0\'\n        CALL putc\n        JR next\ndone:\nlist:   DB 7,8,9,0' },
      {
        type: 'code',
        code: `        LD HL,list
next:   LD A,[HL+]      ; read an element
        OR A            ; sets Zero if it is 0
        JR Z,done       ; 0 is the end of the array
        ADD A,'0'       ; turn the digit into its character
        CALL putc       ; print it
        JR next
done:   HALT

${PUTC}

list:   DB 7,8,9,0      ; the final 0 marks the end`,
        prints: '789',
      },
      { type: 'tip', text: 'Now you can add or remove elements and the loop needs no change. Just keep the 0 at the end. Forget it and the loop runs on into whatever bytes follow.' },
    ],
    task: ['Create an array called nums in ROM holding the bytes 4, 9, 15 and 2, followed by a 0 to end it.', 'Add up all the elements, without counting them, and leave the total in register D.'],
    starterCode: startWith('define nums with DB after HALT, ending in 0'),
    hints: hints(
      ['Define nums after HALT with DB 4,9,15,2,0. The last 0 is not part of the sum; it marks the end.', 'Keep the running total in D, starting at 0. Loop: read an element into A, use OR A and JR Z to stop at the terminator, otherwise add it to D.', 'ADD A,D leaves the sum in A, so copy it back into D with LD D,A before the next element.'],
      'Clear D, then loop until the terminator, adding each element to D.',
      `        LD HL,nums
        LD D,0          ; running total
next:   LD A,[HL+]      ; read an element
        OR A            ; is it the 0 terminator?
        JR Z,done
        ADD A,D         ; add the total so far
        LD D,A          ; keep the new total
        JR next
done:   HALT
nums:   DB 4,9,15,2,0`,
    ),
    tests: [
      { name: '4,9,15,2 adds up to 30', expect: { registers: { D: 30 } } },
      { name: 'an empty array', setup: { memory: { nums: [0] } }, expect: { registers: { D: 0 } } },
      { name: 'a single element', setup: { memory: { nums: [7, 0] } }, expect: { registers: { D: 7 } } },
      { name: 'a longer array', setup: { memory: { nums: [1, 2, 3, 4, 5, 6, 7, 8, 0] } }, expect: { registers: { D: 36 } } },
      { name: 'stops at the first 0', setup: { memory: { nums: [5, 5, 0, 9, 9, 0] } }, expect: { registers: { D: 10 } } },
    ],
  },
  {
    id: 'strings',
    title: 'Strings: text in memory',
    module: 'Arrays and strings',
    intro: 'A string is an array of characters. Ending it with a 0 byte lets a loop know where it stops.',
    content: [
      { type: 'text', text: '`DB "text"` stores the character codes of the text, one byte each. The processor does not know how long a string is, so the usual convention is the one you have just seen: add a 0 byte at the end. A print loop reads a character, stops if it is 0, otherwise prints it and moves on.' },
      { type: 'compare', high: 'for ch in "Hi!":\n    show(ch)', asm: '        LD HL,msg\nnext:   LD A,[HL+]\n        OR A\n        JR Z,done\n        CALL putc\n        JR next\ndone:\nmsg:    DB "Hi!",0' },
      {
        type: 'code',
        code: `        LD HL,msg
next:   LD A,[HL+]      ; read a character
        OR A            ; is it the 0 terminator?
        JR Z,done
        CALL putc       ; print it
        JR next
done:   HALT

${PUTC}

msg:    DB "Hi!",0`,
        prints: 'Hi!',
      },
      { type: 'tip', text: 'Forgetting the 0 is a classic bug: the loop runs on past the end of your text into whatever bytes follow.' },
    ],
    task: ['Create a string called msg in ROM holding Game Boy and print it.', 'Then start a new line and print how many characters the string has, as a digit (the string is shorter than 10).'],
    starterCode: startWithText('CALL putc prints a character'),
    hints: hints(
      ['Put the text in ROM after HALT with DB "...",0 and give it a label.', 'Point HL at the label, then loop: LD A,[HL+], stop on zero with OR A and JR Z, print. Count the characters in a register as you go.', 'putc overwrites A, so count in D. At the end, LD A,D and add \'0\' to print it as a digit.'],
      'The print loop, plus a counter that goes up once per character.',
      `        LD HL,msg
        LD D,0          ; character count
next:   LD A,[HL+]
        OR A
        JR Z,done
        CALL putc
        INC D           ; one more character
        JR next
done:   LD A,10
        CALL putc       ; new line
        LD A,D
        ADD A,'0'
        CALL putc       ; print the count
        HALT

${PUTC}

msg:    DB "Game Boy",0`,
    ),
    tests: [
      { name: 'Game Boy has 8', expect: { output: 'Game Boy\n8' } },
      { name: 'a shorter string', setup: { memory: { msg: [72, 105, 33, 0] } }, expect: { output: 'Hi!\n3' } },
      { name: 'an empty string', setup: { memory: { msg: [0] } }, expect: { output: '\n0' } },
    ],
  },
  {
    id: 'block-copy',
    title: 'Copying blocks of memory',
    module: 'Arrays and strings',
    intro: 'The Game Boy has no block-copy instruction, so a copy is a loop: read with `[HL+]`, write with `[DE]`.',
    content: [
      { type: 'text', text: 'The Z80 has an `LDIR` instruction that copies a whole block. The Game Boy\'s processor does not, so every copy is a small loop. Set `HL` to the source address, `DE` to the destination and `B` to the number of bytes. Each pass moves one byte: `LD A,[HL+]` reads and steps the source, `LD [DE],A` writes, and `INC DE` steps the destination.' },
      {
        type: 'code',
        code: `        LD HL,src
        LD DE,dst
        LD B,3
copy:   LD A,[HL+]      ; read a byte, step the source
        LD [DE],A       ; write it
        INC DE          ; step the destination
        DEC B
        JR NZ,copy      ; copy 3 bytes from src to dst
        LD A,[dst]
        CALL putc       ; prints H
        HALT

${PUTC}

src:    DB "Hi!"

SECTION "vars", WRAM0
dst:    DS 3            ; three empty bytes of work RAM`,
        prints: 'H',
      },
      { type: 'tip', text: 'A counter in B only reaches 255 bytes. For a longer copy keep the count in `BC` and loop with `DEC BC`, then test both halves for zero with `LD A,B` and `OR C`: `DEC BC` does not set the Zero flag by itself. Copying from RAM to RAM, or into video RAM, is exactly the same loop.' },
    ],
    task: ['Create a six-byte array called source in ROM holding 1, 2, 3, 4, 5 and 6, and an empty six-byte block called target in work RAM.', 'Copy the whole of source into target.'],
    starterCode: startWith('define source (DB) and target (DS 6 in work RAM) after HALT'),
    hints: hints(
      ['Put source after HALT with DB and its six values. Put target under SECTION "vars", WRAM0 with DS 6.', 'Set HL to the source address, DE to the target address and B to the number of bytes. Each pass of the loop moves one byte.'],
      'Define the two blocks, then loop: read, write, step, count.',
      `        LD HL,source
        LD DE,target
        LD B,6
copy:   LD A,[HL+]      ; read, step the source
        LD [DE],A       ; write
        INC DE          ; step the destination
        DEC B
        JR NZ,copy
        HALT
source: DB 1,2,3,4,5,6

SECTION "vars", WRAM0
target: DS 6`,
    ),
    tests: [
      { name: 'copy 1 to 6', setup: { memory: { target: [0, 0, 0, 0, 0, 0] } }, expect: { memory: { source: [1, 2, 3, 4, 5, 6], target: [1, 2, 3, 4, 5, 6] } } },
      { name: 'copy other values', setup: { memory: { source: [9, 8, 7, 6, 5, 4] } }, expect: { memory: { source: [9, 8, 7, 6, 5, 4], target: [9, 8, 7, 6, 5, 4] } } },
      { name: 'zeros and 255', setup: { memory: { source: [0, 255, 0, 255, 0, 255], target: [7, 7, 7, 7, 7, 7] } }, expect: { memory: { target: [0, 255, 0, 255, 0, 255] } } },
    ],
  },
  {
    id: 'search',
    title: 'Searching an array',
    module: 'Arrays and strings',
    intro: 'To find a value, compare it with each element in turn using `CP [HL]`, and stop at the first match.',
    content: [
      { type: 'text', text: 'Put the value to find in `A`, the start of the block in `HL` and the number of bytes to look at in `B`. Loop: `CP [HL]` compares A with the byte HL points at without changing A, so `JR Z,found` jumps if they are equal. If not, `INC HL`, `DEC B`, and go round again until B runs out. (The Z80 has `CPIR` to do all this in one instruction; the Game Boy does not.)' },
      { type: 'compare', high: 'if 30 in data:\n    show(\'Y\')', asm: '        LD A,30\nloop:   CP [HL]\n        JR Z,found\n        INC HL\n        DEC B\n        JR NZ,loop\nfound:' },
      {
        type: 'code',
        code: `        LD HL,data
        LD B,5          ; look at up to 5 bytes
        LD A,30
loop:   CP [HL]         ; equal to this element?
        JR Z,found      ; Z set: found it
        INC HL
        DEC B
        JR NZ,loop
        LD A,'N'        ; ran out of bytes: not found
        JR show
found:  LD A,'Y'
show:   CALL putc       ; prints Y
        HALT

${PUTC}

data:   DB 10,20,30,40,50`,
        prints: 'Y',
      },
      { type: 'tip', text: 'Test the element before you step on, and count the bytes you look at, not the bytes you pass. That way a match in the very last element is still found, and a match just past the end is not.' },
    ],
    task: ['Create a block of text called text in ROM holding the eight characters Hello*GB.', 'If the byte $2A (the star character) appears anywhere in text, put 1 in register D. Otherwise D must be 0.'],
    starterCode: startWith('define text with DB after HALT'),
    hints: hints(
      ['Define text after HALT with DB "Hello*GB". It is eight bytes long and has no zero on the end.', 'Put the value you are searching for in A, then loop over the eight bytes with CP [HL]. The Zero flag is set when A equals the byte.'],
      'Define text, clear D, loop and compare, and set D if found.',
      `        LD HL,text
        LD B,8          ; eight bytes to look at
        LD A,$2A        ; the value to find
        LD D,0
loop:   CP [HL]
        JR Z,found
        INC HL
        DEC B
        JR NZ,loop
        JR done         ; not found
found:  LD D,1
done:   HALT
text:   DB "Hello*GB"`,
    ),
    tests: [
      { name: 'star in the middle', expect: { registers: { D: 1 } } },
      { name: 'not present', setup: { memory: { text: [72, 101, 108, 108, 111, 45, 71, 66] } }, expect: { registers: { D: 0 } } },
      { name: 'star at the very end', setup: { memory: { text: [72, 101, 108, 108, 111, 71, 66, 0x2a] } }, expect: { registers: { D: 1 } } },
      { name: 'star just past the end is not searched', setup: { memory: { text: [72, 101, 108, 108, 111, 71, 66, 49, 0x2a] } }, expect: { registers: { D: 0 } } },
    ],
  },
]
