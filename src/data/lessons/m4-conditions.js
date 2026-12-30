import { startWith, hints, PUTC } from './helpers.js'

const withPutc = (code) => `${code}\n\n${PUTC}`

export default [
  {
    id: 'jumps',
    title: 'Labels and jumps',
    module: 'Conditional logic',
    intro: 'A jump makes the program carry on from somewhere else.',
    content: [
      { type: 'text', text: 'Instructions run from top to bottom. A label names a line, and a jump goes to that line.' },
      { type: 'text', text: '1. Put a label on the line to go to, such as `skip:`.\n2. Write `JR skip` ("jump relative") where the jump should happen.\n3. The lines in between do not run.' },
      {
        type: 'code',
        code: `        LD A,1
        JR skip         ; jump over the next line
        LD A,99         ; never runs
skip:   LD B,2
        HALT`,
      },
      { type: 'tip', text: '`JP` ("jump") works like `JR` and can reach further. `JR` is shorter but only reaches nearby lines.' },
    ],
    task: ['Add one jump so that `LD A,99` never runs.'],
    starterCode: '        LD A,5\n        LD A,99\n        HALT\n',
    hints: hints(
      ['Put a label on the HALT line.', 'Jump to that label just before LD A,99.'],
      'Jump over the unwanted load.',
      `        LD A,5
        JR done
        LD A,99
done:   HALT`,
    ),
    tests: [{ name: '99 is skipped', expect: { registers: { A: 5 } } }],
  },
  {
    id: 'if-equal',
    title: 'If',
    module: 'Conditional logic',
    intro: 'An "if" runs some lines only when a test is true.',
    content: [
      { type: 'text', text: '`CP` ("compare") compares A with a value without changing A. It records the result in flags, which are yes or no bits. The Zero flag means "equal".' },
      { type: 'text', text: '1. Compare with `CP 5`.\n2. Jump past the block with `JR NZ,skip` ("jump relative if not zero"). It jumps if the values differ.\n3. Write the lines to run when A is 5.\n4. Put `skip:` after them.' },
      {
        type: 'code',
        code: withPutc(`        LD A,5
        CP 5            ; is A equal to 5?
        JR NZ,skip      ; no: jump over the body
        LD A,'='
        CALL putc       ; the body: prints =
skip:   HALT`),
        prints: '=',
      },
      { type: 'tip', text: '`CP`, `ADD`, `SUB`, and `INC` or `DEC` on one register, set the Zero flag. `LD` does not change it.' },
    ],
    task: ['Register B starts at 0.', 'If A equals 10, set B to 1.'],
    starterCode: startWith('B starts at 0, A contains a number'),
    hints: hints(
      ['Compare A with 10, then jump past the load if they differ.', 'JR NZ jumps when the two are not equal.'],
      'Skip the load unless A is 10.',
      `        CP 10           ; is A equal to 10?
        JR NZ,done      ; no: leave B alone
        LD B,1
done:   HALT`,
    ),
    tests: [10, 11, 0, 255].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a, B: 0 } }, expect: { registers: { B: a === 10 ? 1 : 0 } } })),
  },
  {
    id: 'if-else',
    title: 'If / else and less than',
    module: 'Conditional logic',
    intro: 'An "if / else" runs one of two blocks.',
    content: [
      { type: 'text', text: 'After `CP`, the Carry flag is set when A is smaller than the value. `JR C` ("jump relative if carry") jumps then, and `JR NC` ("jump relative if no carry") jumps otherwise.' },
      { type: 'text', text: '1. Compare with `CP 50`.\n2. If A is 50 or more, `JR NC,big` jumps to the second block.\n3. Otherwise, do the first block.\n4. Jump past the second block with `JR show`.\n5. Write the second block at `big:`.\n6. Carry on at `show:`.' },
      {
        type: 'code',
        code: withPutc(`        LD A,20
        CP 50
        JR NC,big       ; 50 or more
        LD A,'S'        ; smaller than 50
        JR show
big:    LD A,'B'
show:   CALL putc       ; prints S
        HALT`),
        prints: 'S',
      },
    ],
    task: ['If A is less than 100, put 1 in B.', 'Otherwise put 2 in B.'],
    starterCode: startWith('A contains a number'),
    hints: hints(
      ['Carry is set after CP 100 when A is below 100.', 'Use JR C to pick a block, and another JR to skip the other one.'],
      'Two blocks, one jump between them.',
      `        CP 100          ; carry set if A < 100
        JR C,less
        LD B,2          ; 100 or more
        JR done
less:   LD B,1          ; below 100
done:   HALT`,
    ),
    tests: [5, 99, 100, 255].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a } }, expect: { registers: { B: a < 100 ? 1 : 2 } } })),
  },
  {
    id: 'ranges',
    title: 'And, or',
    module: 'Conditional logic',
    intro: 'You can join two tests with "and" or "or".',
    content: [
      { type: 'text', text: '`CP` leaves A unchanged, so you can test A again straight away. This example prints Y when A is 3 or 5.' },
      { type: 'text', text: '1. For "or", jump to the block with `JR Z` ("jump relative if zero") as soon as one test passes.\n2. If the last test fails too, jump past the block.\n3. For "and", jump past the block as soon as one test fails.\n4. The block runs only if every test passes.' },
      {
        type: 'code',
        code: withPutc(`        LD A,5
        CP 3
        JR Z,yes        ; 3 is good enough
        CP 5
        JR NZ,no        ; neither 3 nor 5
yes:    LD A,'Y'
        CALL putc       ; prints Y
no:     HALT`),
        prints: 'Y',
      },
      { type: 'tip', text: 'To test "20 or less", compare with 21 and jump past with `JR NC`.' },
    ],
    task: ['Register B starts at 0.', 'If A is from 10 to 20, including both, put 1 in B.'],
    starterCode: startWith('B starts at 0, A contains a number'),
    hints: hints(
      ['This is an "and": jump past as soon as one test fails.', 'JR C leaves when A is below 10. JR NC after CP 21 leaves when A is above 20.'],
      'Two tests, each able to leave.',
      `        CP 10
        JR C,done       ; A < 10: out of range
        CP 21
        JR NC,done      ; A >= 21: out of range
        LD B,1
done:   HALT`,
    ),
    tests: [9, 10, 15, 20, 21].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a, B: 0 } }, expect: { registers: { B: a >= 10 && a <= 20 ? 1 : 0 } } })),
  },
  {
    id: 'testing-bits',
    title: 'Single bits as true or false',
    module: 'Conditional logic',
    intro: 'One bit can record a yes or no answer.',
    content: [
      { type: 'text', text: 'The bits of a byte are numbered 0 on the right to 7 on the left. One byte can hold eight yes or no answers.' },
      { type: 'text', text: '1. Turn a bit on with `SET 0,C` ("set"), or off with `RES 0,C` ("reset").\n2. Test it with `BIT 0,C` ("bit test").\n3. Use `JR Z` to jump if the bit is 0.\n4. Use `JR NZ` to jump if the bit is 1.' },
      {
        type: 'code',
        code: withPutc(`        LD C,0
        SET 0,C         ; turn bit 0 on
        BIT 0,C         ; is it on?
        JR Z,done       ; no: skip
        LD A,'*'
        CALL putc       ; prints *
done:   HALT`),
        prints: '*',
      },
    ],
    task: ['Register B starts at 0.', 'If bit 7 of A is 1, set bit 0 of B.'],
    starterCode: startWith('B starts at 0, A contains a byte'),
    hints: hints(
      ['BIT 7,A tests the top bit of A.', 'Jump past the SET when the bit is 0.'],
      'Test one bit, set another.',
      `        BIT 7,A
        JR Z,done       ; bit 7 is 0
        SET 0,B
done:   HALT`,
    ),
    tests: [0x80, 0x7f, 0xff, 0].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a, B: 0 } }, expect: { registers: { B: a >> 7 } } })),
  },
]
