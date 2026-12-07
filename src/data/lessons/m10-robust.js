import { startWithText, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'guard-loops',
    title: 'Guarding against bad input',
    module: 'Errors and debugging',
    intro: 'Check for the awkward cases before the code can go wrong. The classic one: a counting-down loop entered with 0.',
    content: [
      { type: 'text', text: 'Most bugs live at the edges: an empty list, a count of zero, a value at its maximum. A loop that ends with `DEC B` and `JR NZ` subtracts first, so entering it with B = 0 wraps to 255 and repeats 256 times instead of none. If a count might be zero, test it before the loop and jump past it.' },
      { type: 'compare', high: 'for i in range(n):\n    show(\'*\')', asm: '        INC B\n        DEC B\n        JR Z,done\nloop:   LD A,\'*\'\n        CALL putc\n        DEC B\n        JR NZ,loop\ndone:' },
      {
        type: 'code',
        code: `        LD B,3          ; try 0 here: nothing is printed
        INC B
        DEC B           ; sets Z if B is 0, leaves B alone
        JR Z,done       ; nothing to do
loop:   LD A,'*'
        CALL putc
        DEC B
        JR NZ,loop
done:   HALT

${PUTC}`,
        prints: '***',
      },
      { type: 'tip', text: '`INC B` then `DEC B` is a small trick to test B without changing it. `LD A,B` followed by `OR A` does the same job through A.' },
    ],
    task: ['Register B holds a count from 0 to 5.', 'Print that many * characters. For a count of 0 print nothing at all.'],
    starterCode: startWithText('B contains a count from 0 to 5'),
    hints: hints(
      ['A DEC B and JR NZ loop entered with B = 0 would print 256 stars. Check for zero first.', 'INC B / DEC B sets the Zero flag if B was 0 without changing B.'],
      'Skip the loop if B is zero.',
      `        INC B
        DEC B           ; Z set if B = 0
        JR Z,done       ; nothing to print
loop:   LD A,'*'
        CALL putc
        DEC B
        JR NZ,loop
done:   HALT

${PUTC}`,
    ),
    tests: [
      { name: 'zero stars', setup: { registers: { B: 0 } }, expect: { output: '' } },
      { name: 'one star', setup: { registers: { B: 1 } }, expect: { output: '*' } },
      { name: 'three stars', setup: { registers: { B: 3 } }, expect: { output: '***' } },
    ],
  },
  {
    id: 'carry-errors',
    title: 'Reporting errors with the carry flag',
    module: 'Errors and debugging',
    intro: 'Assembly has no exceptions. A common convention is for a subroutine to return an error in the Carry flag.',
    content: [
      { type: 'text', text: 'What should a subroutine do if it cannot finish, for example when asked to divide by zero? Many assembly programs use the Carry flag as a success/failure signal: carry clear means OK, carry set means error. The subroutine sets or clears carry just before `RET`, and the caller checks it with `JR C`.' },
      { type: 'text', text: '`SCF` sets the carry flag. To clear it, use `OR A` (or `AND A`), which also leaves A unchanged. `CCF` flips it, for when a comparison has left the answer the wrong way round.' },
      { type: 'compare', high: 'try:\n    r = divide(a, b)\nexcept ZeroDivisionError:\n    show(\'E\')', asm: '        CALL divide\n        JR C,error\n        ; use A\nerror:  ; handle it\ndivide: RET' },
      {
        type: 'code',
        code: `        LD A,0
        CALL check_not_zero
        JR C,failed     ; carry set means error
        LD A,'k'
        JR show
failed: LD A,'E'
show:   CALL putc       ; prints E
        HALT

; check_not_zero: carry set if A is zero
check_not_zero:
        OR A            ; Z set if A is 0 (and clears carry)
        RET NZ          ; fine: carry is clear
        SCF             ; it was zero: set carry
        RET

${PUTC}`,
        prints: 'E',
      },
      { type: 'tip', text: 'Decide which flag value means error and use it everywhere. Document it above each subroutine so callers know to check.' },
    ],
    task: ['The starter program already calls a subroutine called divide and prints the answer as a digit, or the letter E if carry is set.', 'Write divide: it divides A by B (repeated subtraction), leaves the quotient in A and clears carry. If B is 0 it must set carry instead.'],
    starterCode: `        ; A and B hold the dividend and the divisor
        CALL divide
        JR C,error
        ADD A,'0'       ; the quotient is a digit
        CALL putc
        HALT
error:  LD A,'E'
        CALL putc
        HALT

; divide: A = A / B, carry clear on success. Carry set if B is 0.
divide:
        RET

${PUTC}
`,
    requires: { call: { label: 'divide', min: 1 } },
    hints: hints(
      ['Test B for zero first. INC B then DEC B leaves B alone but sets the Zero flag if B was 0.', 'Then divide by repeated subtraction, like the earlier divide-by-7 lesson. OR A before RET clears carry, and SCF sets it.'],
      'Zero check, a subtraction loop, and carry set or cleared before RET.',
      `        CALL divide
        JR C,error
        ADD A,'0'
        CALL putc
        HALT
error:  LD A,'E'
        CALL putc
        HALT

divide:
        INC B
        DEC B           ; is B zero? (B unchanged)
        JR Z,bad_divisor
        LD C,0          ; quotient
again:  CP B
        JR C,finished   ; A < B: done
        SUB B
        INC C
        JR again
finished:
        LD A,C
        OR A            ; clear carry
        RET
bad_divisor: SCF    ; report the error
        RET

${PUTC}`,
    ),
    tests: [
      { name: '20 / 4', setup: { registers: { A: 20, B: 4 } }, expect: { output: '5' } },
      { name: '9 / 2', setup: { registers: { A: 9, B: 2 } }, expect: { output: '4' } },
      { name: '0 / 5', setup: { registers: { A: 0, B: 5 } }, expect: { output: '0' } },
      { name: '8 / 1', setup: { registers: { A: 8, B: 1 } }, expect: { output: '8' } },
      { name: 'divide by zero', setup: { registers: { A: 7, B: 0 } }, expect: { output: 'E' } },
    ],
  },
  {
    id: 'debugging',
    title: 'Finding bugs',
    module: 'Errors and debugging',
    intro: 'Programs rarely work first time. Learn the usual suspects and how to see what the program is really doing.',
    content: [
      { type: 'text', text: 'The processor does exactly what you wrote, which is sometimes not what you meant. Most assembly bugs come from a short list:' },
      {
        type: 'table',
        head: ['Bug', 'Symptom'],
        rows: [
          ['Off by one', 'a loop runs one time too many or too few'],
          ['Value never initialised', 'a total starts from a leftover number'],
          ['Pointer not advanced', 'the same element is used again and again'],
          ['Register overwritten', 'a value you needed has changed'],
          ['Unbalanced PUSH/POP', 'RET jumps somewhere strange'],
          ['Counting-down loop entered with 0', 'the loop runs 256 times'],
        ],
      },
      { type: 'text', text: 'To see what is happening, print! Add a print of the value inside the loop to show how it changes, run it, and compare with what you expected. `putc` overwrites A, so wrap the print in `PUSH`/`POP` to keep what you need. Remove the extra prints once it works.' },
      {
        type: 'code',
        code: `        LD B,3
        XOR A
loop:   ADD A,B
        PUSH AF         ; save the total...
        ADD A,'0'
        CALL putc       ; debug: show the running total
        LD A,10
        CALL putc
        POP AF          ; ...and put it back
        DEC B
        JR NZ,loop
        HALT

${PUTC}`,
        caption: 'The totals printed are 3, 5 and 6. If you expected something else, you have found where it goes wrong.',
        prints: '3\n5\n6\n',
      },
    ],
    task: ['This program should print the sum of the four numbers in data (8) but it prints something else.', 'Find the two bugs and fix them. Edit the starter code; do not rewrite it from scratch.'],
    starterCode: `        ; should print the sum of the four numbers in data
        LD HL,data
        LD B,3
        LD A,10
sum:    ADD A,[HL]
        INC HL
        DEC B
        JR NZ,sum
        ADD A,'0'
        CALL putc
        HALT

${PUTC}

data:   DB 1,2,3,2
`,
    hints: hints(
      ['Print the total inside the loop (saving AF with PUSH/POP) to watch it. What does it look like before the first number is added?', 'Count the numbers in data. Does the loop go round that many times?'],
      'The total must start at 0 and the loop must run four times.',
      `        LD HL,data
        LD B,4          ; bug 1: there are four numbers, not three
        XOR A           ; bug 2: the total must start at 0, not 10
sum:    ADD A,[HL]
        INC HL
        DEC B
        JR NZ,sum
        ADD A,'0'
        CALL putc
        HALT

${PUTC}

data:   DB 1,2,3,2`,
    ),
    tests: [{ name: 'prints 8', expect: { output: '8' } }],
  },
]
