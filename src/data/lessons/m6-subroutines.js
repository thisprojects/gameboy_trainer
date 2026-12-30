import { startWith, startWithText, hints, PUTC } from './helpers.js'

const withPutc = (code) => `${code}\n\n${PUTC}`

const DIGIT = `; digit: prints A / B as one digit and leaves the remainder in A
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
        RET`

export default [
  {
    id: 'subroutine',
    title: 'CALL and RET',
    module: 'Subroutines',
    intro: 'A subroutine is a named block of code you can run again and again.',
    content: [
      { type: 'text', text: 'It saves you writing the same lines twice. You have used `putc`, and now you write your own. `RET` goes back to the line after the `CALL`.' },
      { type: 'text', text: '1. Write the block after `HALT`, under a label.\n2. End the block with `RET`.\n3. Run it with `CALL` and the label.' },
      {
        type: 'code',
        code: withPutc(`        CALL bang
        CALL bang
        HALT            ; the main program ends here
bang:   LD A,'!'        ; a subroutine
        CALL putc       ; a subroutine can call another
        RET             ; back to just after the CALL`),
        prints: '!!',
      },
      { type: 'tip', text: 'Keep subroutines after `HALT`, so the main program does not run into them.' },
    ],
    task: ['Write a subroutine `double` that doubles A.', 'Call it three times.'],
    starterCode: startWith('A contains a number up to 31'),
    requires: { call: { label: 'double', min: 3 } },
    hints: hints(
      ['ADD A,A doubles A.', 'The subroutine ends with its own RET.'],
      'One subroutine, three calls.',
      `        CALL double
        CALL double
        CALL double
        HALT

double: ADD A,A         ; A = A * 2
        RET`,
    ),
    tests: [1, 3, 31].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a } }, expect: { registers: { A: a * 8 } } })),
  },
  {
    id: 'conditional-call',
    title: 'Conditional calls and returns',
    module: 'Subroutines',
    intro: '`CALL` and `RET` can test a flag first, just as a jump can.',
    requires: { call: { label: 'floor', min: 1 } },
    content: [
      { type: 'text', text: 'This saves you jumping around a `CALL`, and lets a subroutine leave as soon as it has nothing more to do. If the condition is false, the program carries on to the next line.' },
      {
        type: 'table',
        head: ['Call', 'Return', 'Happens when'],
        rows: [
          ['`CALL Z` ("call if zero")', '`RET Z` ("return if zero")', 'Zero is set'],
          ['`CALL NZ` ("call if not zero")', '`RET NZ` ("return if not zero")', 'Zero is clear'],
          ['`CALL C` ("call if carry")', '`RET C` ("return if carry")', 'Carry is set'],
          ['`CALL NC` ("call if no carry")', '`RET NC` ("return if no carry")', 'Carry is clear'],
        ],
      },
      { type: 'text', text: '1. Set the flags, for example with `CP`.\n2. Choose the condition that means "do it".\n3. Write it after `CALL` or `RET`, such as `CALL NC,cap` or `RET C`.' },
      {
        type: 'code',
        code: `        LD B,0          ; counts the values cut down
        LD A,150
        CP 101          ; Carry is set if A is under 101
        CALL NC,cap     ; 150 is not, so cap is called
        HALT            ; A = 100, B = 1
cap:    LD A,100
        INC B
        RET`,
      },
      { type: 'text', text: 'The same limit can be checked inside the subroutine. Here `RET C` leaves early when there is nothing to change.' },
      {
        type: 'code',
        code: `        LD A,30
        CALL limit      ; A stays 30
        HALT
limit:  CP 101
        RET C           ; under 101: go straight back
        LD A,100
        RET`,
      },
      { type: 'tip', text: 'A subroutine may change the flags. Compare again before a second conditional `CALL`.' },
    ],
    task: ['Write a subroutine `floor` that raises A to 10 if it is under 10.', 'Use `RET NC` to leave A alone otherwise.', 'Call it once.'],
    starterCode: startWith('A already holds a number'),
    hints: hints(
      ['Turn the second example round: the value to compare with and to load is 10.', 'After CP 10, Carry is clear when A is 10 or more. Return then with RET NC.'],
      'Compare, return early, or load 10.',
      `        CALL floor
        HALT

floor:  CP 10
        RET NC          ; 10 or more: leave it
        LD A,10
        RET`,
    ),
    tests: [[0, 10], [9, 10], [10, 10], [11, 11], [200, 200]].map(([a, want]) => ({
      name: `A = ${a}`,
      setup: { registers: { A: a } },
      expect: { registers: { A: want } },
    })),
  },
  {
    id: 'parameters',
    title: 'Passing values in and out',
    module: 'Subroutines',
    intro: 'Registers carry values into and out of a subroutine.',
    content: [
      { type: 'text', text: 'You choose which registers hold the inputs and which holds the answer. Write your choice in a comment.' },
      { type: 'text', text: '1. Choose the registers.\n2. Load the inputs.\n3. Run the subroutine with `CALL`.\n4. Read the answer.' },
      {
        type: 'code',
        code: `        LD A,10
        LD B,3
        CALL add_twice  ; A = 10 + 3 + 3
        HALT

; add_twice: A = A + B + B
add_twice:
        ADD A,B
        ADD A,B
        RET`,
      },
    ],
    task: ['A and B hold numbers that add up to 255 or less.', 'Write `average`, which leaves (A + B) / 2 in A.', 'Call it once.'],
    starterCode: startWith('A and B contain numbers'),
    requires: { call: { label: 'average', min: 1 } },
    hints: hints(
      ['Add first, then halve.', 'Halving is a shift to the right.'],
      'Two instructions and a RET.',
      `        CALL average
        HALT

; average: A = (A + B) / 2
average:
        ADD A,B
        SRL A
        RET`,
    ),
    tests: [[10, 20], [0, 0], [100, 101], [200, 55]].map(([a, b]) => ({ name: `${a} and ${b}`, setup: { registers: { A: a, B: b } }, expect: { registers: { A: (a + b) >> 1 } } })),
  },
  {
    id: 'stack',
    title: 'The stack',
    module: 'Subroutines',
    intro: '`PUSH` ("push") saves a register pair and `POP` ("pop") gets it back.',
    content: [
      { type: 'text', text: 'The stack is a pile of 16-bit values in memory. The last value pushed is the first one popped.' },
      { type: 'text', text: '1. Save a pair with `PUSH BC`.\n2. Use BC for something else.\n3. Get the value back with `POP BC`.' },
      {
        type: 'code',
        code: `        LD BC,$1234
        PUSH BC         ; save it
        LD BC,0         ; BC is free to use for something else
        POP BC          ; BC is $1234 again
        HALT`,
      },
      { type: 'tip', text: 'Push BC then DE, and you must pop DE then BC. Inside a subroutine, pop everything you push before `RET`.' },
    ],
    task: ['Swap the values in BC and DE.', 'Use the stack.'],
    starterCode: startWith('BC and DE hold 16-bit values'),
    hints: hints(
      ['Push both pairs, then pop them into each other.', 'The first pop gets the last pair pushed.'],
      'Push BC then DE, and pop into BC first.',
      `        PUSH BC
        PUSH DE
        POP BC          ; BC gets the old DE
        POP DE          ; DE gets the old BC
        HALT`,
    ),
    tests: [[4660, 43981], [0, 65535]].map(([bc, de]) => ({ name: `${bc} and ${de}`, setup: { registers: { BC: bc, DE: de } }, expect: { registers: { BC: de, DE: bc } } })),
  },
  {
    id: 'preserving',
    title: 'Keeping registers safe',
    module: 'Subroutines',
    intro: 'A subroutine should not change registers its caller still needs.',
    content: [
      { type: 'text', text: 'The main program and the subroutine share the same registers.' },
      { type: 'text', text: '1. At the start, `PUSH` each pair you will change.\n2. Do the work.\n3. `POP` them in reverse order.\n4. End with `RET`.' },
      {
        type: 'code',
        code: withPutc(`        LD B,7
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
        RET`),
        prints: '...7',
      },
    ],
    task: ['Write `stars`, which prints B stars.', 'Call it, then print B as a digit.', 'B must come back unchanged.'],
    starterCode: startWithText('B contains a number from 1 to 5'),
    requires: { call: { label: 'stars', min: 1 } },
    hints: hints(
      ['Save BC at the start of stars and restore it at the end.', 'To print B as a digit, copy it to A and add the code for 0.'],
      'Save BC, count B down, restore it.',
      withPutc(`        CALL stars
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
        RET`),
    ),
    tests: [3, 1, 5].map((b) => ({ name: `B = ${b}`, setup: { registers: { B: b } }, expect: { output: `${'*'.repeat(b)}${b}` } })),
  },
  {
    id: 'print-decimal',
    title: 'Printing a decimal number',
    module: 'Subroutines',
    intro: 'No instruction prints a number in decimal, so you divide it into digits.',
    content: [
      { type: 'text', text: 'The digits of 47 are how many tens (4) and what is left over (7). Count the tens by taking 10 away until you cannot.' },
      { type: 'text', text: 'The subroutine `digit` prints A divided by B as one digit, and leaves the remainder in A.\n1. Put the number in A.\n2. Load B with 10 and run `CALL digit`.\n3. Load B with 1 and run `CALL digit` again.' },
      {
        type: 'code',
        code: withPutc(`        LD A,47
        LD B,10
        CALL digit      ; prints 4, leaves 7 in A
        LD B,1
        CALL digit      ; prints 7
        HALT

${DIGIT}`),
        prints: '47',
      },
      { type: 'tip', text: 'This prints leading zeros, so 5 comes out as `05`.' },
    ],
    task: ['A holds a number from 0 to 255.', 'Print it as exactly three digits, such as `007`.'],
    starterCode: `        ; A holds a number from 0 to 255\n\n        HALT\n\n${DIGIT}\n\n${PUTC}\n`,
    requires: { call: { label: 'digit', min: 3 } },
    hints: hints(
      ['Three digits need three calls.', 'B is 100 first, then 10, then 1.'],
      'Hundreds, tens, then units.',
      withPutc(`        LD B,100
        CALL digit      ; hundreds
        LD B,10
        CALL digit      ; tens
        LD B,1
        CALL digit      ; units
        HALT

${DIGIT}`),
    ),
    tests: [7, 42, 255, 100, 0].map((a) => ({ name: String(a), setup: { registers: { A: a } }, expect: { output: String(a).padStart(3, '0') } })),
  },
]
