import { startWith, hints } from './helpers.js'

export default [
  {
    id: 'adding',
    title: 'Adding numbers',
    module: 'Changing values',
    intro: '`ADD` ("add") adds a number or a register to A.',
    content: [
      { type: 'text', text: 'Most sums happen in register A. The answer replaces the old value of A.' },
      { type: 'text', text: '1. Put the first number in A with `LD`.\n2. Add the second with `ADD A,B` or `ADD A,8`.\n3. Read the answer from A.' },
      {
        type: 'code',
        code: `        LD A,20
        LD B,22
        ADD A,B         ; A = 20 + 22 = 42
        ADD A,8         ; A = 42 + 8 = 50
        HALT`,
      },
    ],
    task: ['Registers A and B hold numbers.', 'Add B to A, then add 10 more.'],
    starterCode: startWith('A and B hold numbers'),
    hints: hints(
      ['The numbers are already there, so no LD is needed.', 'Use ADD twice.'],
      'Add the register, then the number.',
      `        ADD A,B         ; A = A + B
        ADD A,10        ; A = A + 10
        HALT`,
    ),
    tests: [[3, 4], [100, 55], [0, 0]].map(([a, b]) => ({ name: `${a} + ${b} + 10`, setup: { registers: { A: a, B: b } }, expect: { registers: { A: a + b + 10 } } })),
  },
  {
    id: 'subtracting',
    title: 'Subtracting numbers',
    module: 'Changing values',
    intro: '`SUB` ("subtract") takes a number or a register away from A.',
    content: [
      { type: 'text', text: 'Like adding, this happens in register A. You write only the value to take away.' },
      { type: 'text', text: '1. Put the starting number in A with `LD`.\n2. Take away with `SUB B` or `SUB 2`.\n3. Read the answer from A.' },
      {
        type: 'code',
        code: `        LD A,50
        LD B,8
        SUB B           ; A = 50 - 8 = 42
        SUB 2           ; A = 42 - 2 = 40
        HALT`,
      },
      { type: 'tip', text: 'If the answer would be below 0, the byte wraps round to the top. For example, 0 minus 1 gives 255.' },
    ],
    task: ['Take B away from A.', 'Then take away 1 more.'],
    starterCode: startWith('A and B hold numbers'),
    hints: hints(
      ['SUB takes only the value to remove.', 'Use SUB twice.'],
      'Subtract the register, then the number.',
      `        SUB B           ; A = A - B
        SUB 1           ; A = A - 1
        HALT`,
    ),
    tests: [[10, 3], [50, 49], [200, 100]].map(([a, b]) => ({ name: `${a} - ${b} - 1`, setup: { registers: { A: a, B: b } }, expect: { registers: { A: a - b - 1 } } })),
  },
  {
    id: 'inc-dec',
    title: 'Adding and taking away one',
    module: 'Changing values',
    intro: '`INC` ("increment") adds one and `DEC` ("decrement") takes one away.',
    content: [
      { type: 'text', text: 'Counting by one is very common. These work on any register, not only A.' },
      { type: 'text', text: '1. Choose the register.\n2. Use `INC B` to add 1.\n3. Use `DEC B` to take away 1.' },
      {
        type: 'code',
        code: `        LD B,5
        INC B           ; B = 6
        INC B           ; B = 7
        DEC B           ; B = 6
        HALT`,
      },
      { type: 'tip', text: 'These change the register itself. Copy it first if you still need the old value.' },
    ],
    task: ['Register B holds a number.', 'Put B + 1 in C and B - 1 in D.', 'Keep B unchanged.'],
    starterCode: startWith('B holds a number'),
    hints: hints(
      ['Copy B first, then change the copy.', 'INC C adds one to C.'],
      'Copy, then change the copy.',
      `        LD C,B
        INC C           ; C = B + 1
        LD D,B
        DEC D           ; D = B - 1
        HALT`,
    ),
    tests: [5, 100].map((b) => ({ name: `B = ${b}`, setup: { registers: { B: b } }, expect: { registers: { B: b, C: b + 1, D: b - 1 } } })),
  },
  {
    id: 'doubling-halving',
    title: 'Doubling and halving',
    module: 'Changing values',
    intro: 'Shifting the bits of a register doubles or halves it.',
    content: [
      { type: 'text', text: 'The Game Boy has no multiply or divide instruction. In binary, moving every bit one place left doubles a number.' },
      { type: 'text', text: '1. Put the number in a register.\n2. Double it with `SLA A` ("shift left arithmetic").\n3. Halve it with `SRL A` ("shift right logical"), which drops any remainder.\n4. Repeat to double or halve again.' },
      {
        type: 'code',
        code: `        LD A,5
        SLA A           ; 10
        SLA A           ; 20
        SRL A           ; 10
        HALT`,
      },
    ],
    task: ['Register A holds a number from 0 to 31.', 'Multiply it by 8.'],
    starterCode: startWith('A holds a number from 0 to 31'),
    hints: hints(
      ['Each shift left doubles the number.', '8 is 2 x 2 x 2, so you need three shifts.'],
      'Three doublings.',
      `        SLA A           ; x2
        SLA A           ; x4
        SLA A           ; x8
        HALT`,
    ),
    tests: [5, 31, 0].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a } }, expect: { registers: { A: a * 8 } } })),
  },
  {
    id: 'masks',
    title: 'Keeping bits with a mask',
    module: 'Changing values',
    intro: '`AND` ("logical AND") keeps only the bits of A that you want.',
    content: [
      { type: 'text', text: 'A byte is 8 bits, numbered 7 on the left down to 0 on the right. A mask is a second number that says which bits to keep. A 1 in the mask means keep, and a 0 means switch off.' },
      { type: 'text', text: '`AND` lines up A and the mask. A result bit is 1 only if both bits are 1. The answer goes back into A.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [['A', '`1 1 0 0 1 0 1 0`', '`202`'], ['Mask', '`0 0 0 0 1 1 1 1`', '`15`'], ['New A', '`0 0 0 0 1 0 1 0`', '`10`']],
      },
      { type: 'text', text: '1. Put the byte in A.\n2. Write the mask in binary, with a 1 under each bit you want to keep.\n3. Run `AND` with the mask.' },
      {
        type: 'code',
        code: `        LD A,%11001010  ; the byte to change
        AND %00001111   ; A = %00001010
        HALT`,
      },
    ],
    task: ['Register A holds a byte.', 'Keep its high four bits (bits 7 to 4) and switch off the rest.'],
    starterCode: startWith('A holds a byte'),
    hints: hints(
      ['The mask has a 1 for each bit you keep.', 'The mask is %11110000.'],
      'One AND does it.',
      `        AND %11110000   ; keep bits 7 to 4
        HALT`,
    ),
    tests: [0xa5, 0xff, 0x0f].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a } }, expect: { registers: { A: a & 0xf0 } } })),
  },
  {
    id: 'bit-twiddle',
    title: 'Setting and flipping bits',
    module: 'Changing values',
    intro: '`OR` ("logical OR") switches chosen bits on. `XOR` ("exclusive OR") and `CPL` ("complement") flip bits.',
    content: [
      { type: 'text', text: '`AND` can only switch bits off. To flip a bit means to turn 0 into 1, or 1 into 0.' },
      { type: 'text', text: '`OR` gives 1 if either bit is 1. `XOR` gives 1 only if the two bits differ. `CPL` flips all 8 bits, so it needs no mask.' },
      {
        type: 'table',
        head: ['Row', 'Bits 7 to 0', 'Decimal'],
        rows: [['A', '`0 0 0 0 1 0 1 0`', '`10`'], ['Mask', '`1 0 0 0 0 0 1 0`', '`130`'], ['After `OR`', '`1 0 0 0 1 0 1 0`', '`138`'], ['After `XOR`', '`1 0 0 0 1 0 0 0`', '`136`']],
      },
      { type: 'text', text: '1. Put the byte in A.\n2. Write a mask with a 1 under each bit to change.\n3. Use `OR` to switch those bits on, or `XOR` to flip them.\n4. Use `CPL` to flip every bit.' },
      {
        type: 'code',
        code: `        LD A,%00001010
        OR %10000010    ; A = %10001010
        LD A,%00001010  ; start again
        XOR %10000010   ; A = %10001000
        CPL             ; A = %01110111
        HALT`,
      },
      { type: 'tip', text: '`XOR A` uses A as its own mask, so A becomes 0. You will often see it used that way.' },
    ],
    task: ['Use `AND` to keep the low four bits of A.', 'Then turn bit 7 on.', 'Then flip every bit.'],
    starterCode: startWith('A holds a byte'),
    hints: hints(
      ['Three instructions, one for each step.', 'The mask for bit 7 is %10000000.'],
      'AND, OR, then CPL.',
      `        AND %00001111   ; keep the low four bits
        OR %10000000    ; bit 7 on
        CPL             ; flip every bit
        HALT`,
    ),
    tests: [0xa5, 0xff, 0].map((a) => ({ name: `A = ${a}`, setup: { registers: { A: a } }, expect: { registers: { A: ~((a & 15) | 128) & 255 } } })),
  },
]
