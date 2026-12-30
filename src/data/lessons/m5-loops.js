import { startWith, startWithText, hints, PUTC } from './helpers.js'

const withPutc = (code) => `${code}\n\n${PUTC}`

export default [
  {
    id: 'loop-counter',
    title: 'Counted loops',
    module: 'Loops',
    intro: 'A loop repeats lines by jumping back to them.',
    content: [
      { type: 'text', text: 'A counter records how many times the loop has run. `putc` leaves B unchanged, so B makes a good counter.' },
      { type: 'text', text: '1. Set the counter with `LD B,0`.\n2. Label the first line to repeat.\n3. Do the work.\n4. Add 1 with `INC B`.\n5. Compare with `LD A,B` and `CP 5`.\n6. Jump back with `JR NZ,loop`.' },
      {
        type: 'code',
        code: withPutc(`        LD B,0          ; counter
loop:   LD A,'*'
        CALL putc       ; the body: print a star
        INC B
        LD A,B
        CP 5            ; done five?
        JR NZ,loop      ; no: go round again
        HALT`),
        prints: '*****',
      },
    ],
    task: ['Print `=` ten times.', 'Count in B, starting at 0.'],
    starterCode: startWithText('print = ten times, counting in B'),
    hints: hints(
      ['Change the character and the number the counter is compared with.', 'The loop stops when B reaches 10.'],
      'Ten passes of the loop.',
      withPutc(`        LD B,0
loop:   LD A,'='
        CALL putc
        INC B
        LD A,B
        CP 10
        JR NZ,loop
        HALT`),
    ),
    tests: [{ name: 'ten of them', expect: { output: '==========' } }],
  },
  {
    id: 'dec-jr',
    title: 'Counting down',
    module: 'Loops',
    intro: 'Counting down to zero needs no compare.',
    content: [
      { type: 'text', text: '`DEC B` sets the Zero flag when B reaches 0, so `JR NZ` can follow it directly. This is the most common loop on the Game Boy.' },
      { type: 'text', text: '1. Put the number of repeats in B.\n2. Label the first line to repeat.\n3. Do the work without changing B.\n4. Take 1 away with `DEC B`.\n5. Jump back with `JR NZ,loop`.' },
      {
        type: 'code',
        code: withPutc(`        LD B,5          ; repeat five times
loop:   LD A,'*'
        CALL putc       ; the body
        DEC B           ; one fewer to go
        JR NZ,loop      ; repeat while B is not 0
        HALT`),
        prints: '*****',
      },
      { type: 'tip', text: 'Start with B at 1 or more. A start of 0 runs the loop 256 times.' },
    ],
    task: ['Print `#` twelve times, counting down in B.'],
    starterCode: startWithText('print # twelve times'),
    hints: hints(
      ['Load B with the number of repeats.', 'DEC B and JR NZ go at the end of the loop.'],
      'Count down from 12.',
      withPutc(`        LD B,12
loop:   LD A,'#'
        CALL putc
        DEC B
        JR NZ,loop
        HALT`),
    ),
    tests: [{ name: 'twelve of them', expect: { output: '############' } }],
  },
  {
    id: 'while-loops',
    title: 'While loops',
    module: 'Loops',
    intro: 'A while loop tests first, so it can run zero times.',
    content: [
      { type: 'text', text: 'Use one when you do not know how many repeats you need. This example counts how often A can be halved before it is 0. `OR A` sets the Zero flag if A is 0.' },
      { type: 'text', text: '1. Label the top of the loop.\n2. Test at the top.\n3. Leave the loop if the test fails.\n4. Do the work.\n5. Jump back to the top with `JR`.' },
      {
        type: 'code',
        code: withPutc(`        LD A,20
        LD B,0          ; B counts the halvings
loop:   OR A            ; is A zero?
        JR Z,done       ; yes: leave the loop
        SRL A           ; A = A / 2
        INC B
        JR loop         ; test again
done:   LD A,B
        ADD A,'0'
        CALL putc       ; prints 5
        HALT`),
        prints: '5',
      },
    ],
    task: ['A holds a number from 1 to 255.', 'Count in B how many times you must double A before it is 100 or more.'],
    starterCode: startWith('A holds a number from 1 to 255', 'count the doublings in B'),
    hints: hints(
      ['Start B at 0. The test at the top and the work inside the loop both change.', 'JR NC after CP 100 leaves when A is 100 or more. SLA A doubles A.'],
      'Test with CP 100, double, count.',
      `        LD B,0
loop:   CP 100
        JR NC,done      ; 100 or more: stop
        SLA A           ; double
        INC B
        JR loop
done:   HALT`,
    ),
    tests: [[1, 7], [50, 1], [99, 1], [100, 0], [200, 0]].map(([a, b]) => ({ name: `A = ${a}`, setup: { registers: { A: a } }, expect: { registers: { B: b } } })),
  },
  {
    id: 'accumulate',
    title: 'Building a total',
    module: 'Loops',
    intro: 'A loop can build up one answer, a step at a time.',
    content: [
      { type: 'text', text: 'The example doubles A four times. `ADD A,A` adds A to itself. It is shorter and faster than `SLA A`.' },
      { type: 'text', text: '1. Set the starting value, such as 0 for a sum or 1 for a product.\n2. Put the number of repeats in B.\n3. Change the answer once in the loop.\n4. Repeat with `DEC B` and `JR NZ`.' },
      {
        type: 'code',
        code: `        LD A,1
        LD B,4          ; four passes
loop:   ADD A,A         ; multiply by 2
        DEC B
        JR NZ,loop
        HALT            ; A = 16`,
      },
      { type: 'tip', text: 'To multiply A by 3, copy A to C, double A, then add C.' },
    ],
    task: ['B holds a number from 1 to 5.', 'Start A at 1.', 'Multiply A by 3, B times.'],
    starterCode: startWith('B contains a number from 1 to 5'),
    hints: hints(
      ['Each pass needs a copy of the answer so far.', 'LD C,A then ADD A,A then ADD A,C makes three times the answer.'],
      'Three times the answer on each pass.',
      `        LD A,1
loop:   LD C,A          ; keep a copy
        ADD A,A         ; x2
        ADD A,C         ; x3
        DEC B
        JR NZ,loop
        HALT`,
    ),
    tests: [1, 2, 4, 5].map((b) => ({ name: `3 to the power ${b}`, setup: { registers: { B: b } }, expect: { registers: { A: 3 ** b } } })),
  },
  {
    id: 'nested-loops',
    title: 'Loops inside loops',
    module: 'Loops',
    intro: 'A loop can sit inside another loop.',
    content: [
      { type: 'text', text: 'The inner loop finishes all its repeats for each repeat of the outer one. This draws rows of stars.' },
      { type: 'text', text: '1. Put the number of rows in C.\n2. Label the start of a row and load B with its length.\n3. Print one star and repeat with `DEC B` and `JR NZ`.\n4. Print character 10 to end the row.\n5. Count the row with `DEC C` and jump back with `JR NZ`.' },
      {
        type: 'code',
        code: withPutc(`        LD C,2          ; 2 rows
row:    LD B,3          ; 3 stars in each row
col:    LD A,'*'
        CALL putc
        DEC B
        JR NZ,col       ; inner loop
        LD A,10
        CALL putc       ; end of the row
        DEC C
        JR NZ,row       ; outer loop
        HALT`),
        prints: '***\n***\n',
      },
      { type: 'tip', text: 'Load B inside the outer loop, because the inner loop leaves it at 0.' },
    ],
    task: ['Print five rows of stars: 5 stars on the first row, then one fewer on each row, down to 1.'],
    starterCode: startWithText('CALL putc prints the character in A (10 = new line)'),
    hints: hints(
      ['There are five rows, so C starts at 5. Look at what C holds on each row.', 'C holds the number of stars each row needs. Copy it to B.'],
      'C counts the rows and also sets the length of each one.',
      withPutc(`        LD C,5          ; rows, and stars in the first row
row:    LD B,C          ; one star fewer on each row
col:    LD A,'*'
        CALL putc
        DEC B
        JR NZ,col
        LD A,10
        CALL putc
        DEC C
        JR NZ,row
        HALT`),
    ),
    tests: [{ name: 'rows of 5 down to 1', expect: { output: '*****\n****\n***\n**\n*' } }],
  },
]
