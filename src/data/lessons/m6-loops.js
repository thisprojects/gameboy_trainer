import { startWith, startWithText, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'loop-counter',
    title: 'Loops with a counter',
    module: 'Loops',
    intro: 'Jump backwards to repeat code. A counter and a compare decide when to stop.',
    content: [
      { type: 'text', text: 'A loop is a conditional jump that goes backwards. Keep a counter in a register, do the work, change the counter, then compare it and jump back to the label if you are not finished.' },
      { type: 'compare', high: 'for i in range(5):\n    show(\'*\')', asm: "        LD B,0\nloop:   LD A,'*'\n        CALL putc\n        INC B\n        LD A,B\n        CP 5\n        JR NZ,loop" },
      {
        type: 'code',
        code: `        LD B,0          ; counter
loop:   LD A,'*'
        CALL putc       ; the body: print a star
        INC B
        LD A,B
        CP 5            ; done five?
        JR NZ,loop      ; no: go round again
        HALT

${PUTC}`,
        prints: '*****',
      },
      { type: 'tip', text: 'Check your loop at both ends. This one runs the body for counter values 0 to 4, exactly 5 times. Starting at 1 or comparing with a different number would give a different count.' },
    ],
    task: ['Print the digits 1 to 9, one per line.'],
    starterCode: startWithText('digit: ADD A,\'0\' turns 0 to 9 into a character', 'newline: LD A,10 / CALL putc', 'putc changes A, so keep the counter in D'),
    hints: hints(
      ['Start a counter at 1. Print it as a digit, then print a newline, add 1, and decide whether to go round again.', 'You must stop after printing 9, so the loop must end when the counter reaches 10.', 'putc overwrites A, so keep your counter in another register such as D.'],
      'A counter from 1 to 9 with a compare against 10.',
      `        LD D,1          ; counter
loop:   LD A,D
        ADD A,'0'       ; make it a character
        CALL putc
        LD A,10
        CALL putc       ; then a newline
        INC D
        LD A,D
        CP 10           ; passed 9?
        JR NZ,loop
        HALT

${PUTC}`,
    ),
    tests: [{ name: 'prints 1 to 9', expect: { output: '1\n2\n3\n4\n5\n6\n7\n8\n9' } }],
  },
  {
    id: 'dec-jr',
    title: 'Counting down: DEC and JR NZ',
    module: 'Loops',
    intro: 'Counting a number of repeats is so common that there is a short pattern for it: count down to zero.',
    content: [
      { type: 'text', text: '`DEC B` takes one off B, and like most arithmetic it sets the Zero flag when the result is 0. So a loop can count down: load B with the number of repeats, put the body at a label, then finish with `DEC B` and `JR NZ,label`. B takes the values n, n-1, ... 1 inside the body and the loop stops when it reaches 0. There is no compare and no `INC`.' },
      {
        type: 'code',
        code: `        LD B,5          ; repeat five times
loop:   LD A,'*'
        CALL putc       ; the body (putc does not touch B)
        DEC B           ; B = B - 1, and Z is set when B reaches 0
        JR NZ,loop      ; repeat while B is not 0
        HALT

${PUTC}`,
        caption: 'The same output as the previous loop, with no compare.',
        prints: '*****',
      },
      { type: 'text', text: 'The Z80 has a single `DJNZ` instruction that does the `DEC B` and the jump together. The Game Boy\'s processor left it out, so you write the two instructions. Any register can be the counter now, not just B.' },
      { type: 'tip', text: 'Beware a counter of 0 on entry. `DEC` subtracts first, so 0 becomes 255 and the loop runs 256 times. Make sure the count is at least 1, or check for 0 first.' },
    ],
    task: ['Print twelve # characters on the first line.', 'Then print the digits 3, 2, 1, one per line, using the counter B itself as the digit to print.'],
    starterCode: startWithText('CALL putc prints the character in A', 'newline: LD A,10 / CALL putc', 'digit: ADD A,\'0\' turns 0 to 9 into a character'),
    hints: hints(
      ['Two loops, one after the other. Each loads B with its own count and ends with DEC B and JR NZ.', 'In the second loop B takes the values 3, 2, 1, which is what you want to print. Copy it into A, add \'0\' to make it a character, and print it. putc does not change B.'],
      'One counting-down loop for the hashes and one for the countdown.',
      `        LD B,12
hash:   LD A,'#'
        CALL putc
        DEC B
        JR NZ,hash
        LD A,10
        CALL putc       ; new line
        LD B,3
count:  LD A,B
        ADD A,'0'       ; digit to character
        CALL putc       ; 3, 2, 1
        LD A,10
        CALL putc
        DEC B
        JR NZ,count
        HALT

${PUTC}`,
    ),
    tests: [{ name: 'hashes then a countdown', expect: { output: '############\n3\n2\n1' } }],
  },
  {
    id: 'while-loops',
    title: 'While loops: test first',
    module: 'Loops',
    intro: 'Sometimes you do not know in advance how many times to repeat. Test at the top and stop when the test fails.',
    content: [
      { type: 'text', text: 'A `while` loop checks its condition before every pass, so the body may run zero times. Put the test at the top of the loop with a conditional jump out, and a plain `JR` back to the top at the bottom.' },
      { type: 'text', text: '`OR A` is the handy test for "is A zero?": it leaves A unchanged and sets the Zero flag if A is 0. Here is a loop that counts how many times a number can be halved before nothing is left:' },
      { type: 'compare', high: 'n = 20\ncount = 0\nwhile n != 0:\n    n = n // 2\n    count += 1', asm: 'while:  OR A\n        JR Z,done\n        SRL A\n        INC B\n        JR while\ndone:' },
      {
        type: 'code',
        code: `        LD A,20
        LD B,0          ; B counts the halvings
while:  OR A            ; is A zero?
        JR Z,done       ; yes: leave the loop
        SRL A           ; A = A / 2
        INC B
        JR while        ; test again
done:   LD A,B
        ADD A,'0'
        CALL putc       ; prints 5
        HALT

${PUTC}`,
        prints: '5',
      },
    ],
    task: ['Divide A by 7 using repeated subtraction.', 'Put the whole-number answer (the quotient) in B and leave the remainder in A.'],
    starterCode: startWith('A contains a number to divide by 7'),
    hints: hints(
      ['There is no divide instruction. Keep taking 7 away while A is at least 7, and count how many times you did it.', 'Compare A with 7 at the top of the loop. CP 7 sets carry when A < 7, which is when you stop.'],
      'A while loop that subtracts 7 and counts.',
      `        LD B,0          ; quotient
loop:   CP 7
        JR C,done       ; A < 7: finished
        SUB 7
        INC B
        JR loop
done:   HALT`,
    ),
    tests: [
      { name: '50 / 7', setup: { registers: { A: 50 } }, expect: { registers: { A: 1, B: 7 } } },
      { name: '6 / 7', setup: { registers: { A: 6 } }, expect: { registers: { A: 6, B: 0 } } },
      { name: '7 / 7', setup: { registers: { A: 7 } }, expect: { registers: { A: 0, B: 1 } } },
      { name: '255 / 7', setup: { registers: { A: 255 } }, expect: { registers: { A: 3, B: 36 } } },
    ],
  },
  {
    id: 'accumulate',
    title: 'Building up a result in a loop',
    module: 'Loops',
    intro: 'Many loops exist to build one answer: a total, a product, a power.',
    content: [
      { type: 'text', text: 'Start a variable at its identity value (0 for a total, 1 for a product), then change it once on each pass. Powers are repeated multiplication, and doubling is a single `ADD A,A`:' },
      { type: 'compare', high: 'result = 1\nfor i in range(3):\n    result = result * 2', asm: '        LD A,1\n        LD B,3\nloop:   ADD A,A\n        DEC B\n        JR NZ,loop' },
      {
        type: 'code',
        code: `        LD A,1
        LD B,3          ; the exponent
loop:   ADD A,A         ; double
        DEC B
        JR NZ,loop      ; ...B times
        ADD A,'0'
        CALL putc       ; 2 to the power 3 = 8
        HALT

${PUTC}`,
        prints: '8',
      },
      { type: 'tip', text: 'Tripling is "double, then add the original once more", so you need a spare register to remember the original value.' },
    ],
    task: ['Register B holds an exponent from 1 to 5.', 'Put 3 to the power B in register A (3, 9, 27, 81 or 243).'],
    starterCode: startWith('B contains a number from 1 to 5'),
    hints: hints(
      ['Start A at 1 and multiply it by 3 once for every count in B.', 'To triple A, copy it to C, double A, then add C.'],
      'A loop of B passes, each one tripling A.',
      `        LD A,1
loop:   LD C,A          ; remember the old value
        ADD A,A         ; x2
        ADD A,C         ; x3
        DEC B
        JR NZ,loop
        HALT`,
    ),
    tests: [
      { name: '3^1', setup: { registers: { B: 1 } }, expect: { registers: { A: 3 } } },
      { name: '3^2', setup: { registers: { B: 2 } }, expect: { registers: { A: 9 } } },
      { name: '3^4', setup: { registers: { B: 4 } }, expect: { registers: { A: 81 } } },
      { name: '3^5', setup: { registers: { B: 5 } }, expect: { registers: { A: 243 } } },
    ],
  },
  {
    id: 'nested-loops',
    title: 'Loops inside loops',
    module: 'Loops',
    intro: 'Put one loop in the body of another. Each needs its own counter register.',
    content: [
      { type: 'text', text: 'To draw a grid you repeat a row several times, and a row is itself a repeat of one character. The inner loop runs completely for every pass of the outer loop. Give each loop its own register: here `B` counts the stars in a row and `C` counts the rows.' },
      {
        type: 'code',
        code: `        LD C,2          ; 2 rows
row:    LD B,3          ; 3 stars in each row
col:    LD A,'*'
        CALL putc
        DEC B
        JR NZ,col       ; inner loop
        LD A,10
        CALL putc       ; end of the row
        DEC C
        JR NZ,row       ; outer loop
        HALT

${PUTC}`,
        prints: '***\n***\n',
      },
      { type: 'tip', text: 'Reset the inner counter at the top of the outer loop (`LD B,3` is inside `row`), because the inner loop leaves it at 0 after each row.' },
    ],
    task: ['Print a triangle of stars with four rows.', 'The first row has one star, the second two, and so on up to four.'],
    starterCode: startWithText('CALL putc prints the character in A', 'newline: LD A,10 / CALL putc'),
    hints: hints(
      ['The number of stars in a row is the number of that row, so the inner count changes every time.', 'Keep the row number in C, and copy it into B at the start of each row.'],
      'The outer loop counts rows 1 to 4; B takes the row number.',
      `        LD C,1          ; row number
row:    LD B,C          ; stars in this row = row number
col:    LD A,'*'
        CALL putc
        DEC B
        JR NZ,col
        LD A,10
        CALL putc       ; new line
        INC C
        LD A,C
        CP 5            ; after row 4?
        JR NZ,row
        HALT

${PUTC}`,
    ),
    tests: [{ name: 'four-row triangle', expect: { output: '*\n**\n***\n****' } }],
  },
]
