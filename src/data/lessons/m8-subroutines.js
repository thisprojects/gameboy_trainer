import { startWith, startWithText, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'subroutine',
    title: 'Subroutines: CALL and RET',
    module: 'Subroutines',
    intro: 'A subroutine is a named piece of code you can run from anywhere and return from, like a function.',
    content: [
      { type: 'text', text: 'You have already used one: `putc`. Give a block of code a label and end it with `RET`. `CALL label` runs it, and when it reaches `RET` the processor comes back to the instruction after the `CALL`. Write each subroutine once and call it as often as you like.' },
      { type: 'compare', high: 'def bang():\n    show(\'!\')\n\nbang()\nbang()', asm: '        CALL bang\n        CALL bang\n        HALT\nbang:   LD A,\'!\'\n        CALL putc\n        RET' },
      {
        type: 'code',
        code: `        CALL bang
        CALL bang
        HALT            ; the main program ends here
bang:   LD A,'!'        ; a subroutine
        CALL putc       ; a subroutine can call another one
        RET             ; back to just after the CALL

${PUTC}`,
        prints: '!!',
      },
      { type: 'tip', text: 'Put subroutines after the `HALT`. If you put one in the middle of your main program, the processor will run into it by accident.' },
      { type: 'text', text: '`RET` can also be conditional, like a jump: `RET Z` returns only if the Zero flag is set, and `RET NZ`, `RET C` and `RET NC` work the same way. `CALL Z,label` and the rest are conditional too. A subroutine that can stop early often begins with a test and a `RET cc`.' },
    ],
    task: ['Write a subroutine called double that doubles the value in register A.', 'Your main program must use it three times on register A, so that A ends up eight times larger than it started.', 'A is at most 31.'],
    starterCode: '        ; main program\n\n        HALT\n\n        ; subroutines go after HALT\n',
    requires: { call: { label: 'double', min: 3 } },
    hints: hints(
      ['Doubling is the same as adding a number to itself.', 'Define the subroutine after HALT, with a label named double and a RET at the end. Then CALL double from the main program.'],
      'Three CALLs and one two-instruction subroutine.',
      `        CALL double
        CALL double
        CALL double
        HALT

double: ADD A,A         ; A = A * 2
        RET`,
    ),
    tests: [
      { name: 'A = 1', setup: { registers: { A: 1 } }, expect: { registers: { A: 8 } } },
      { name: 'A = 3', setup: { registers: { A: 3 } }, expect: { registers: { A: 24 } } },
      { name: 'A = 31', setup: { registers: { A: 31 } }, expect: { registers: { A: 248 } } },
    ],
  },
  {
    id: 'parameters',
    title: 'Parameters and return values',
    module: 'Subroutines',
    intro: 'Subroutines take their inputs and give their answers in registers. Agree on which, and write it down.',
    content: [
      { type: 'text', text: 'Assembly has no parameter lists. Instead you decide which registers carry the inputs and which carries the answer, and describe that in a comment above the subroutine. A common habit is inputs in `A` and `B`, answer in `A`.' },
      {
        type: 'code',
        code: `        LD A,3
        LD B,2
        CALL add_twice  ; A = 3 + 2 + 2
        ADD A,'0'
        CALL putc       ; prints 7
        HALT

; add_twice: A = A + B + B
add_twice:
        ADD A,B
        ADD A,B
        RET

${PUTC}`,
        prints: '7',
      },
      { type: 'tip', text: 'To call a subroutine on a different pair of values, move them into the agreed registers first. If you need an earlier result later, park it in a register the subroutine does not use.' },
    ],
    task: ['A, B, C and D hold four numbers.', 'Write a subroutine called average that leaves the average of A and B, (A + B) / 2 rounded down, in A. A + B is at most 255.', 'Use it to find the average of (the average of A and B) and (the average of C and D), leaving the result in A. You must call average at least twice.'],
    starterCode: startWith('A, B, C and D contain numbers', 'subroutines go after HALT'),
    requires: { call: { label: 'average', min: 2 } },
    hints: hints(
      ['average is an add followed by a halve (a right shift).', 'Call it once for A and B, save the answer in E, then call it for C and D, and finally for the two answers.'],
      'average(A,B), average(C,D), then average of those.',
      `        CALL average    ; A = average of A and B
        LD E,A          ; keep it
        LD A,C
        LD B,D
        CALL average    ; A = average of C and D
        LD B,E
        CALL average    ; average of the two averages
        HALT

; average: A = (A + B) / 2
average:
        ADD A,B
        SRL A
        RET`,
    ),
    tests: [
      { name: '10, 20, 30, 40', setup: { registers: { A: 10, B: 20, C: 30, D: 40 } }, expect: { registers: { A: 25 } } },
      { name: 'all zero', setup: { registers: { A: 0, B: 0, C: 0, D: 0 } }, expect: { registers: { A: 0 } } },
      { name: '100, 100, 50, 50', setup: { registers: { A: 100, B: 100, C: 50, D: 50 } }, expect: { registers: { A: 75 } } },
      { name: 'rounding', setup: { registers: { A: 7, B: 8, C: 9, D: 10 } }, expect: { registers: { A: 8 } } },
    ],
  },
  {
    id: 'stack',
    title: 'The stack: PUSH and POP',
    module: 'Subroutines',
    intro: 'The stack is a pile of 16-bit values in memory. Push to save a register pair, pop to get it back.',
    content: [
      { type: 'text', text: 'The processor keeps a pile of 16-bit values in memory called the stack. `PUSH rr` puts a register pair on top and `POP rr` takes the top one off into a pair. It is last in, first out, like a stack of plates. `PUSH` and `POP` work on `BC`, `DE`, `HL` and `AF` (A and the flags). The stack lives in RAM, and on a Game Boy it starts at the top of high RAM, `$FFFE`, and grows downwards.' },
      { type: 'text', text: '`CALL` uses the same stack to remember where to return to, and `RET` pops it. That is why your pushes and pops must balance inside a subroutine: a stray extra push makes `RET` jump to the wrong place.' },
      {
        type: 'code',
        code: `        LD BC,$1234
        PUSH BC         ; save it
        LD BC,0         ; BC is free to use for something else
        POP BC          ; BC is $1234 again
        HALT`,
      },
      { type: 'tip', text: 'Pop in the reverse order you pushed. Push BC then DE, and you must pop DE first, then BC.' },
    ],
    task: ['BC and DE hold 16-bit values. Swap them.', 'Registers A, H and L must end with the values they started with.'],
    starterCode: startWith('BC and DE hold 16-bit values'),
    hints: hints(
      ['The last pair pushed is the first pair popped. PUSH BC then POP DE moves a value between pairs.', 'Push both pairs, then pop them back in the opposite order.'],
      'Push BC and DE, then pop them into each other.',
      `        PUSH BC
        PUSH DE
        POP BC          ; BC gets the old DE
        POP DE          ; DE gets the old BC
        HALT`,
    ),
    tests: [
      { name: 'distinct values', setup: { registers: { BC: 0x1234, DE: 0xabcd, A: 9, HL: 0x5566 } }, expect: { registers: { BC: 0xabcd, DE: 0x1234, A: 9, HL: 0x5566 } } },
      { name: 'one is zero', setup: { registers: { BC: 0, DE: 0xffff, A: 1, HL: 0x0102 } }, expect: { registers: { BC: 0xffff, DE: 0, A: 1, HL: 0x0102 } } },
    ],
  },
  {
    id: 'preserving',
    title: 'Keeping the caller\'s registers safe',
    module: 'Subroutines',
    intro: 'A subroutine shares its registers with the program that called it. Save what you change, restore it before `RET`.',
    content: [
      { type: 'text', text: 'There are only a few registers, so a subroutine often needs the same ones its caller is using. If it changes one without saying so, the caller finds a different value afterwards and the bug is hard to see. The polite fix: `PUSH` the registers you will change at the top, and `POP` them (in reverse) just before `RET`.' },
      {
        type: 'code',
        code: `        LD B,7
        CALL noisy      ; uses B as a counter inside
        LD A,B
        ADD A,'0'
        CALL putc       ; still 7, because noisy saved it
        HALT

noisy:  PUSH BC         ; save the caller's B and C
        LD B,3
again:  LD A,'.'
        CALL putc
        DEC B
        JR NZ,again
        POP BC          ; give them back
        RET

${PUTC}`,
        prints: '...7',
      },
      { type: 'tip', text: 'Decide a policy and document it in a comment: either the subroutine preserves everything except its answer, or it lists the registers it destroys. Either is fine if the caller knows.' },
    ],
    task: ['B holds a count from 1 to 5.', 'Write a subroutine called stars that prints that many * characters, using B as its loop counter.', 'After calling stars once, the main program prints the number in B as a digit, so the subroutine must give B back unchanged.'],
    starterCode: startWithText('B contains a count from 1 to 5', 'subroutines go after HALT'),
    requires: { call: { label: 'stars', min: 1 } },
    hints: hints(
      ['The counting loop will change B, but the main program needs the original value afterwards.', 'PUSH BC at the start of the subroutine and POP BC just before RET.'],
      'The subroutine saves BC around its loop.',
      `        CALL stars
        LD A,B
        ADD A,'0'
        CALL putc       ; B must still be the count
        HALT

stars:  PUSH BC         ; save the caller's B
more:   LD A,'*'
        CALL putc
        DEC B           ; this changes B
        JR NZ,more
        POP BC          ; restore it
        RET

${PUTC}`,
    ),
    tests: [
      { name: 'B = 3', setup: { registers: { B: 3 } }, expect: { output: '***3' } },
      { name: 'B = 1', setup: { registers: { B: 1 } }, expect: { output: '*1' } },
      { name: 'B = 5', setup: { registers: { B: 5 } }, expect: { output: '*****5' } },
    ],
  },
  {
    id: 'print-decimal',
    title: 'Printing a decimal number',
    module: 'Subroutines',
    intro: 'Put it all together: a subroutine that prints one digit of a number, called once for each digit.',
    content: [
      { type: 'text', text: 'There is no instruction to print a number in decimal, but you have all the pieces. The digits of 47 are "how many tens" (4) and what is left over (7). Divide by repeated subtraction, as you did in the divide-by-7 lesson, print the quotient as a digit, and carry on with the remainder.' },
      { type: 'text', text: 'That is the same job for every digit, so it is a subroutine: `digit` prints A divided by B as one digit and leaves the remainder in A. Call it with B = 10 for the tens, then with B = 1 for the units. Notice that `digit` calls `putc`: subroutines can call other subroutines, because each `CALL` pushes its own return address on the stack.' },
      {
        type: 'code',
        code: `        LD A,47
        LD B,10
        CALL digit      ; prints 4, leaves 7 in A
        LD B,1
        CALL digit      ; prints 7, leaves 0 in A
        HALT

; digit: prints A / B as one digit and leaves the remainder in A
digit:  LD C,0          ; the quotient
dsub:   CP B
        JR C,ddone      ; A < B: finished subtracting
        SUB B
        INC C
        JR dsub
ddone:  LD D,A          ; putc overwrites A, so save the remainder
        LD A,C
        ADD A,'0'
        CALL putc       ; print the quotient as a digit
        LD A,D          ; the remainder goes back in A
        RET

${PUTC}`,
        prints: '47',
      },
      { type: 'tip', text: 'This prints every digit, including leading zeros, so 5 comes out as `05`. Skipping leading zeros takes one extra register to remember whether a digit has been printed yet.' },
    ],
    task: ['Register A holds a number from 0 to 255.', 'Print it as exactly three digits, with leading zeros (7 prints as 007). The starter code already has the digit subroutine.'],
    starterCode: `        ; A holds a number from 0 to 255
        ; digit prints A / B as one digit and leaves the remainder in A

        HALT

; digit: prints A / B as one digit and leaves the remainder in A
digit:  LD C,0          ; the quotient
dsub:   CP B
        JR C,ddone      ; A < B: finished subtracting
        SUB B
        INC C
        JR dsub
ddone:  LD D,A          ; putc overwrites A, so save the remainder
        LD A,C
        ADD A,'0'
        CALL putc       ; print the quotient as a digit
        LD A,D          ; the remainder goes back in A
        RET

${PUTC}
`,
    requires: { call: { label: 'digit', min: 3 } },
    hints: hints(
      ['Three digits means three calls: the hundreds, the tens and the units.', 'Load B with 100, then 10, then 1 before each CALL digit. The remainder carries from one call to the next in A.'],
      'CALL digit with B = 100, 10 and 1.',
      `        LD B,100
        CALL digit      ; hundreds
        LD B,10
        CALL digit      ; tens
        LD B,1
        CALL digit      ; units
        HALT

; digit: prints A / B as one digit and leaves the remainder in A
digit:  LD C,0          ; the quotient
dsub:   CP B
        JR C,ddone      ; A < B: finished subtracting
        SUB B
        INC C
        JR dsub
ddone:  LD D,A          ; putc overwrites A, so save the remainder
        LD A,C
        ADD A,'0'
        CALL putc       ; print the quotient as a digit
        LD A,D          ; the remainder goes back in A
        RET

${PUTC}`,
    ),
    tests: [
      { name: '7', setup: { registers: { A: 7 } }, expect: { output: '007' } },
      { name: '42', setup: { registers: { A: 42 } }, expect: { output: '042' } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { output: '255' } },
      { name: '100', setup: { registers: { A: 100 } }, expect: { output: '100' } },
      { name: '0', setup: { registers: { A: 0 } }, expect: { output: '000' } },
    ],
  },
  {
    id: 'inline-data',
    title: 'Data after the CALL',
    module: 'Subroutines',
    intro: 'A subroutine can read data written straight after the `CALL`, because the return address points at it.',
    content: [
      { type: 'text', text: '`CALL` pushes the address of whatever comes next. Usually that is the next instruction, but you can put data there instead. The subroutine pops that address with `POP HL`, reads the data through HL, and must then carry on after the data, not in it. `JP HL` jumps to the address held in HL.' },
      {
        type: 'code',
        code: `        CALL say
        DB "Hi ",0      ; the text sits right after the CALL
        CALL say
        DB "there",0
        HALT

say:    POP HL          ; HL = where the text starts
next:   LD A,[HL+]
        OR A
        JR Z,done       ; HL is now just past the 0
        CALL putc
        JR next
done:   JP HL           ; carry on after the data

putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
        prints: 'Hi there',
      },
      { type: 'tip', text: 'Move HL past every byte of the data. Leave it one short and the processor runs a byte of your data as an instruction.' },
    ],
    task: ['Write a subroutine called total. After each CALL to it comes a count byte, then that many numbers. It returns their sum in A and carries on after the last number. It must not change BC.', 'Call it with the numbers 10, 20 and 30 and copy the answer to B. Then call it with 5 and 6, leaving that answer in A.', 'Give the first DB line after a CALL the label first, and the other the label second, so that the tests can try other numbers.'],
    starterCode: startWith('CALL total, then a labelled DB count,numbers...', 'subroutines go after HALT'),
    requires: { call: { label: 'total', min: 2 } },
    hints: hints(
      ['The first call is followed by first: DB 3,10,20,30 and the second by second: DB 2,5,6.', 'Start with POP HL, read the count into B, step HL on, and add [HL] that many times.', 'B is your loop counter, so PUSH BC straight after the POP HL and POP BC before you jump back.'],
      'Pop the address, save BC, add up, restore BC, jump past the data.',
      `        CALL total
first:  DB 3,10,20,30
        LD B,A          ; first answer
        CALL total
second: DB 2,5,6
        HALT

total:  POP HL          ; HL = the count byte
        PUSH BC
        LD B,[HL]
        INC HL
        XOR A
more:   ADD A,[HL]
        INC HL          ; ends just past the last number
        DEC B
        JR NZ,more
        POP BC
        JP HL`,
    ),
    tests: [
      { name: '60 and 11; BC kept', setup: { registers: { C: 0x5a } }, expect: { registers: { A: 11, B: 60, C: 0x5a } } },
      { name: 'other numbers in the same places', setup: { registers: { C: 0xc3 }, memory: { first: [3, 1, 2, 3], second: [2, 100, 50] } }, expect: { registers: { A: 150, B: 6, C: 0xc3 } } },
    ],
  },
]
