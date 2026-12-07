// All trainer challenges. To add one, append an object that follows the schema documented in
// challengeSchema.js. Every challenge needs a reference solution in solutions.js (tests only,
// keyed by challenge id); the unit tests run it, so a new challenge is proven solvable.
//
// Output uses the Game Boy serial port, as in the lessons: the putc routine from helpers.js sends a
// character, and print_num (also in helpers.js) prints a number. Character code 10 is a newline.

import { PUTC, PRINT_NUM } from './lessons/helpers.js'

const checkerRow = (y) => Array.from({ length: 21 }, (_, x) => (x < 20 && (x + y) % 2 === 0 ? 1 : 0))

const bytesOf = (s) => [...s].map((ch) => ch.charCodeAt(0))
const lines = (items) => items.join('\n')
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const fizzbuzz = (n) =>
  lines(range(1, n).map((i) => (i % 15 === 0 ? 'FizzBuzz' : i % 3 === 0 ? 'Fizz' : i % 5 === 0 ? 'Buzz' : String(i))))

const challenges = [
  {
    id: 'sum-to-n',
    title: 'Gauss Would Be Proud',
    difficulty: 'beginner',
    category: 'loops',
    description: 'Register B holds a number N between 1 and 20.',
    task: ['Leave the sum 1 + 2 + ... + N in register A.'],
    explanation: 'Accumulating a running total inside a loop is one of the most common patterns in programming.',
    starterCode: '        ; B = N\n\n        HALT\n',
    uses: ['dec-jr', 'accumulate'],
    hints: [
      { title: 'Hint 1', body: 'Start with a running total of zero. XOR A is a quick way to zero A.' },
      { title: 'Hint 2', body: 'The Game Boy has no DJNZ: count B down with DEC B and JR NZ. B itself is also the number you want to add.' },
      { title: 'Hint 3', body: 'In outline: clear A to 0. Each time round, add B to A, then DEC B and repeat while B is not 0, so you add N, N-1, ... 1.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'B counts down from N to 1 and is added to the total each time round.',
        code: `        XOR A           ; A = 0, the running total
loop:   ADD A,B         ; add the current B
        DEC B           ; B = B - 1
        JR NZ,loop      ; repeat while B != 0
        HALT
`,
      },
    ],
    tests: [
      { name: "N = 1", setup: { registers: {B: 1} }, expect: { registers: {A: 1} } },
      { name: "N = 5", setup: { registers: {B: 5} }, expect: { registers: {A: 15} } },
      { name: "N = 10", setup: { registers: {B: 10} }, expect: { registers: {A: 55} } },
      { name: "N = 20", setup: { registers: {B: 20} }, expect: { registers: {A: 210} } },
    ],
  },
  {
    id: 'max-of-two',
    title: 'Bigger Wins',
    difficulty: 'beginner',
    category: 'conditionals',
    description: 'Registers A and B hold two unsigned numbers.',
    task: ['Make sure register A ends up holding the larger of the two.'],
    explanation: 'Decisions are made with flags, the processor\'s record of what the last operation did. This is the assembly version of an if statement.',
    starterCode: '        ; A and B contain numbers\n\n        HALT\n',
    uses: ['if-else'],
    hints: [
      { title: 'Hint 1', body: 'A comparison sets the flags and a conditional jump reads them. CP B compares A with B without changing either register.' },
      { title: 'Hint 2', body: 'After CP B, the Carry flag is set when A is less than B.' },
      { title: 'Hint 3', body: 'JR C and JR NC jump depending on the Carry flag.' },
      { title: 'Hint 4', body: 'In outline: compare A with B. If A is not smaller (no carry) you are done; otherwise copy B into A.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'CP B sets Carry when A < B. If Carry is clear, A is already the larger value and the copy is skipped.',
        code: `        CP B            ; compare A with B (Carry set if A < B)
        JR NC,done      ; A >= B: A is already the larger
        LD A,B          ; otherwise take B
done:   HALT
`,
      },
    ],
    tests: [
      { name: "A smaller", setup: { registers: {A: 3, B: 9} }, expect: { registers: {A: 9} } },
      { name: "A larger", setup: { registers: {A: 9, B: 3} }, expect: { registers: {A: 9} } },
      { name: "equal", setup: { registers: {A: 5, B: 5} }, expect: { registers: {A: 5} } },
      { name: "large values", setup: { registers: {A: 200, B: 100} }, expect: { registers: {A: 200} } },
    ],
  },
  {
    id: 'swap-registers',
    title: 'Switcheroo',
    difficulty: 'beginner',
    category: 'basics',
    description: 'Registers B and C hold different values.',
    task: ['Swap the values of B and C.', 'You may use A as scratch space.'],
    explanation: 'Overwriting a register destroys what it held, so the order of your copies matters.',
    starterCode: '        ; B and C contain values\n\n        HALT\n',
    uses: ['copying-registers'],
    hints: [
      { title: 'Hint 1', body: 'If you copy B over C straight away, the old value of C is lost.' },
      { title: 'Hint 2', body: 'Park one value in A first. Swapping needs a third place to hold one value temporarily, like swapping two glasses of water.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'A is used as a temporary place to hold one value while the other is moved.',
        code: `        LD A,B          ; park B
        LD B,C          ; B = old C
        LD C,A          ; C = old B
        HALT
`,
      },
    ],
    tests: [
      { name: "1 and 2", setup: { registers: {B: 1, C: 2} }, expect: { registers: {B: 2, C: 1} } },
      { name: "255 and 0", setup: { registers: {B: 255, C: 0} }, expect: { registers: {B: 0, C: 255} } },
    ],
  },
  {
    id: 'string-length',
    title: 'How Long Is a String?',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'A string is stored in memory, ending with a zero byte.',
    task: ['HL holds the address of the first character.', 'Leave the length of the string (not counting the zero byte) in register B.'],
    explanation: 'Strings in memory have no stored length, so a program has to discover it for itself.',
    starterCode: '        ; HL = string address, terminated by a 0 byte\n\n        HALT\n',
    uses: ['strings', 'array-terminator'],
    hints: [
      { title: 'Hint 1', body: 'Step along the string one byte at a time until you find the terminator.' },
      { title: 'Hint 2', body: 'Count the steps in B.' },
      { title: 'Hint 3', body: 'In outline: set B to 0. Then loop: read the byte at HL and move on, stop if it was 0, otherwise add 1 to B.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'B counts characters until the 0 terminator is found.',
        code: `        LD B,0          ; length so far
loop:   LD A,[HL+]      ; read a character, step on
        OR A            ; reached the 0 terminator?
        JR Z,done
        INC B
        JR loop
done:   HALT
`,
      },
    ],
    tests: [
      { name: 'Hello', setup: { registers: { HL: 0xc000 }, memory: { 0xc000: [...bytesOf('Hello'), 0] } }, expect: { registers: { B: 5 } } },
      { name: 'empty', setup: { registers: { HL: 0xc000 }, memory: { 0xc000: [0] } }, expect: { registers: { B: 0 } } },
      { name: 'Game Boy', setup: { registers: { HL: 0xc000 }, memory: { 0xc000: [...bytesOf('Game Boy'), 0] } }, expect: { registers: { B: 8 } } },
    ],
  },
  {
    id: 'countdown',
    title: 'Liftoff',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'Count backwards and finish with a message.',
    task: ['Print the digits 9 down to 1, one per line.', 'Then print the word Liftoff! on its own line.'],
    explanation: 'Counting down is just as common as counting up, and loops often finish when a counter reaches zero.',
    starterCode: `        ; putc prints the character in A (10 = newline)
        ; digit: ADD A,'0'

        HALT

${PUTC}
`,
    uses: ['dec-jr', 'strings', 'print-digit', 'newlines'],
    hints: [
      { title: 'Hint 1', body: 'The Game Boy has no DJNZ: count with DEC and JR NZ.' },
      { title: 'Hint 2', body: 'putc overwrites A but not B, so B can be the counter and the digit to print.' },
      { title: 'Hint 3', body: 'In outline: put 9 in B. Each time round, copy B to A, add \'0\', print it and a newline, then DEC B and repeat until B is 0. Afterwards print the word with a loop over a 0-terminated string.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'B counts down from 9, printing each value, then a string loop prints the message.',
        code: `        LD B,9          ; counter
loop:   LD A,B
        ADD A,'0'       ; digit to character
        CALL putc
        LD A,10
        CALL putc       ; newline
        DEC B
        JR NZ,loop
        LD HL,msg
next:   LD A,[HL+]      ; read a character
        OR A            ; the 0 terminator?
        JR Z,done
        CALL putc
        JR next
done:   HALT

${PUTC}

msg:    DB "Liftoff!",0
`,
      },
    ],
    tests: [
      { name: 'counts down and launches', expect: { output: "9\n8\n7\n6\n5\n4\n3\n2\n1\nLiftoff!" } },
    ],
  },
  {
    id: 'multiply',
    title: 'Multiply the Hard Way',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'The Game Boy has no multiply instruction. Registers B and C hold two numbers.',
    task: ['Leave B x C in register A.', 'Either number may be zero.', 'The product is never more than 255.'],
    explanation: 'The Game Boy gives you only addition, so multiplication has to be built from simpler steps. Watch out for edge cases: either input may be zero.',
    starterCode: `        ; B and C contain numbers

        HALT
`,
    uses: ['dec-jr', 'accumulate', 'guard-loops'],
    hints: [
      { title: 'Hint 1', body: 'Multiplying is repeated addition: add C to a total B times.' },
      { title: 'Hint 2', body: 'A counting-down loop entered with 0 runs 256 times, so handle B = 0 first.' },
      { title: 'Hint 3', body: 'In outline: clear A. If B is 0, finish. Otherwise add C to A, DEC B, and repeat until B is 0.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Add C to the total B times, skipping the loop when B is zero.',
        code: `        XOR A           ; total = 0
        INC B
        DEC B           ; is B zero?
        JR Z,done       ; yes: the answer is 0
loop:   ADD A,C         ; add C to the total
        DEC B
        JR NZ,loop      ; ... B times
done:   HALT
`,
      },
    ],
    tests: [
      { name: '3 x 4', setup: { registers: { B: 3, C: 4 } }, expect: { registers: { A: 12 } } },
      { name: '7 x 9', setup: { registers: { B: 7, C: 9 } }, expect: { registers: { A: 63 } } },
      { name: '0 x 5', setup: { registers: { B: 0, C: 5 } }, expect: { registers: { A: 0 } } },
      { name: '5 x 0', setup: { registers: { B: 5, C: 0 } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'even-odd',
    title: 'Odd One Out',
    difficulty: 'beginner',
    category: 'conditionals',
    description: 'Register A holds a number. Decide whether it is even.',
    task: ['Set register B to 1 if A is even.', 'Set register B to 0 if A is odd.'],
    explanation: 'Even and odd numbers differ in their binary representation.',
    starterCode: `        ; A contains a number

        HALT
`,
    uses: ['testing-bits', 'if-else'],
    hints: [
      { title: 'Hint 1', body: 'Look at the lowest bit of the number.' },
      { title: 'Hint 2', body: 'BIT 0,A sets the Zero flag when bit 0 is clear, which is when the number is even.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Bit 0 is 0 for every even number.',
        code: `        LD B,1          ; assume even
        BIT 0,A         ; Z set if bit 0 is 0 (even)
        JR Z,done
        LD B,0          ; odd
done:   HALT
`,
      },
    ],
    tests: [
      { name: '4 is even', setup: { registers: { A: 4 } }, expect: { registers: { B: 1 } } },
      { name: '7 is odd', setup: { registers: { A: 7 } }, expect: { registers: { B: 0 } } },
      { name: '0 is even', setup: { registers: { A: 0 } }, expect: { registers: { B: 1 } } },
      { name: '255 is odd', setup: { registers: { A: 255 } }, expect: { registers: { B: 0 } } },
    ],
  },
  {
    id: 'absolute-value',
    title: 'Stay Positive',
    difficulty: 'beginner',
    category: 'conditionals',
    description: 'Register A holds a signed 8-bit number in two\'s complement form (so 251 means -5).',
    task: ['Replace A with its absolute value.', 'Positive numbers and zero must not change.'],
    explanation: 'Negative numbers are stored in two\'s complement, so the same byte can mean different values depending on how you read it.',
    starterCode: `        ; A is a signed number

        HALT
`,
    uses: ['testing-bits', 'wraparound'],
    hints: [
      { title: 'Hint 1', body: 'A negative number has bit 7 set.' },
      { title: 'Hint 2', body: 'Negate by flipping every bit and adding one. The Game Boy has no NEG instruction.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'If bit 7 is set, negate with CPL then INC A.',
        code: `        BIT 7,A         ; Z set if the number is not negative
        JR Z,done
        CPL             ; flip every bit...
        INC A           ; ...and add one: negated
done:   HALT
`,
      },
    ],
    tests: [
      { name: '-5 becomes 5', setup: { registers: { A: 251 } }, expect: { registers: { A: 5 } } },
      { name: '5 stays 5', setup: { registers: { A: 5 } }, expect: { registers: { A: 5 } } },
      { name: '0 stays 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
      { name: '-1 becomes 1', setup: { registers: { A: 255 } }, expect: { registers: { A: 1 } } },
    ],
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    difficulty: 'advanced',
    category: 'loops',
    description: 'The classic interview question. Register H holds the number N to count up to.',
    task: ['For every number from 1 to N (inclusive), print one line.', 'If the number is divisible by 3, print Fizz.', 'If it is divisible by 5, print Buzz.', 'If both, print FizzBuzz.', 'Otherwise print the number itself.'],
    explanation: 'FizzBuzz combines loops, conditionals and output. There is no divide instruction, which makes spotting multiples an interesting puzzle.',
    starterCode: `        ; H = N
        ; print_num prints A in decimal and keeps BC, DE and HL
        ; putc prints the character in A (10 = newline)

        HALT

${PRINT_NUM}

${PUTC}
`,
    uses: ['dec-jr', 'if-equal', 'subroutine', 'strings', 'newlines', 'preserving', 'print-decimal'],
    hints: [
      { title: 'Hint 1', body: 'Keep two down-counters, one that reaches 0 every 3rd number and one every 5th, instead of dividing.' },
      { title: 'Hint 2', body: 'Remember N somewhere safe at the start: you will need HL for printing the words. A variable in work RAM works.' },
      { title: 'Hint 3', body: 'In outline: loop from 1 to N. Decrement both counters; when one hits 0, print its word and reload it. If neither word was printed, print the number with print_num. End every pass with a newline.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Two down-counters find the multiples; a flag in E says whether a word was printed.',
        code: `        LD A,H
        LD [limit],A    ; remember N
        LD B,1          ; the current number
        LD C,3          ; counts down to the next multiple of 3
        LD D,5          ; counts down to the next multiple of 5
loop:   LD E,0          ; E remembers whether a word was printed
        DEC C
        JR NZ,not3
        LD C,3
        SET 0,E
        LD HL,fizz
        CALL puts
not3:   DEC D
        JR NZ,not5
        LD D,5
        SET 1,E
        LD HL,buzz
        CALL puts
not5:   LD A,E
        OR A
        JR NZ,eol       ; a word was printed
        LD A,B
        CALL print_num  ; otherwise the number
eol:    LD A,10
        CALL putc
        LD A,[limit]
        CP B            ; was that N?
        JR Z,finish
        INC B
        JR loop
finish: HALT

; puts: prints the 0-terminated string at HL
puts:   LD A,[HL+]
        OR A
        RET Z
        CALL putc
        JR puts

${PRINT_NUM}

${PUTC}

fizz:   DB "Fizz",0
buzz:   DB "Buzz",0

SECTION "vars", WRAM0
limit:  DS 1
`,
      },
    ],
    tests: [
      { name: 'N = 15', setup: { registers: { H: 15 } }, expect: { output: fizzbuzz(15) } },
      { name: 'N = 5', setup: { registers: { H: 5 } }, expect: { output: fizzbuzz(5) } },
      { name: 'N = 30', setup: { registers: { H: 30 } }, expect: { output: fizzbuzz(30) } },
      { name: 'N = 1', setup: { registers: { H: 1 } }, expect: { output: fizzbuzz(1) } },
      { name: 'N = 3', setup: { registers: { H: 3 } }, expect: { output: fizzbuzz(3) } },
      { name: 'N = 100', setup: { registers: { H: 100 } }, expect: { output: fizzbuzz(100) } },
    ],
  },
  {
    id: 'fill-memory',
    title: 'Paint the Memory',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Memory is a long row of bytes, each with an address.',
    task: ['HL holds an address in work RAM, B holds a count (at least 1) and A holds a value.', 'Write the value into B consecutive bytes of memory, starting at the address in HL.', 'Do not touch any byte beyond those.'],
    explanation: 'A register pair like HL can act as a pointer. The notation [HL] means "the byte of memory that HL points to".',
    starterCode: `        ; HL = address, B = count, A = value

        HALT
`,
    uses: ['pointers', 'array-loop'],
    hints: [
      { title: 'Hint 1', body: 'Store through the pointer, then step it on.' },
      { title: 'Hint 2', body: 'LD [HL+],A stores A and moves HL to the next byte in one instruction.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'A store and step, repeated B times.',
        code: `loop:   LD [HL+],A      ; store, then step on
        DEC B
        JR NZ,loop      ; B bytes in all
        HALT
`,
      },
    ],
    tests: [
      { name: 'fill 5 bytes', setup: { registers: { HL: 49152, B: 5, A: 170 } }, expect: { memory: { 0xc000: [170, 170, 170, 170, 170, 0] } } },
      { name: 'fill 1 byte', setup: { registers: { HL: 49408, B: 1, A: 7 } }, expect: { memory: { 0xc100: [7, 0] } } },
    ],
  },
  {
    id: 'sum-array',
    title: 'Array Total',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'An array of bytes is stored in memory.',
    task: ['HL holds the address of the first element and B holds the number of elements (at least 1).', 'Leave the sum of all the elements in register A.', 'The total never exceeds 255.'],
    explanation: 'Arrays are just consecutive bytes in memory, and a program reaches them through addresses held in registers.',
    starterCode: `        ; HL = array address, B = length

        HALT
`,
    uses: ['array-loop', 'accumulate'],
    hints: [
      { title: 'Hint 1', body: 'Start the total at 0 (XOR A) and add each element.' },
      { title: 'Hint 2', body: 'ADD A,[HL] adds the byte HL points at.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'A running total in A, adding [HL] and stepping on.',
        code: `        XOR A           ; total = 0
loop:   ADD A,[HL]      ; add this element
        INC HL
        DEC B
        JR NZ,loop
        HALT
`,
      },
    ],
    tests: [
      { name: 'five numbers', setup: { registers: { HL: 49152, B: 5 }, memory: { 0xc000: [1, 2, 3, 4, 5] } }, expect: { registers: { A: 15 } } },
      { name: 'three numbers', setup: { registers: { HL: 49152, B: 3 }, memory: { 0xc000: [10, 20, 30] } }, expect: { registers: { A: 60 } } },
      { name: 'one number', setup: { registers: { HL: 49152, B: 1 }, memory: { 0xc000: [99] } }, expect: { registers: { A: 99 } } },
    ],
  },
  {
    id: 'largest-in-array',
    title: 'King of the Array',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'An array of unsigned bytes is stored in memory.',
    task: ['HL holds the address of the first element and B holds the number of elements (at least 1).', 'Leave the largest element in register A.'],
    explanation: 'Searching an array for an extreme value combines a loop over memory with a comparison on every element.',
    starterCode: `        ; HL = array address, B = length

        HALT
`,
    uses: ['array-loop', 'if-else'],
    hints: [
      { title: 'Hint 1', body: 'Start with the first element as the largest so far.' },
      { title: 'Hint 2', body: 'CP [HL] compares A with the next element; Carry is set when A is smaller.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Keep the largest so far in A and compare each remaining element.',
        code: `        LD A,[HL+]      ; the first element is the largest so far
        DEC B
        JR Z,done       ; only one element
loop:   CP [HL]         ; carry set if A < element
        JR NC,skip
        LD A,[HL]       ; a new largest
skip:   INC HL
        DEC B
        JR NZ,loop
done:   HALT
`,
      },
    ],
    tests: [
      { name: 'mixed values', setup: { registers: { HL: 49152, B: 4 }, memory: { 0xc000: [3, 9, 2, 7] } }, expect: { registers: { A: 9 } } },
      { name: 'single value', setup: { registers: { HL: 49152, B: 1 }, memory: { 0xc000: [5] } }, expect: { registers: { A: 5 } } },
      { name: 'large value', setup: { registers: { HL: 49152, B: 3 }, memory: { 0xc000: [1, 200, 3] } }, expect: { registers: { A: 200 } } },
      { name: 'largest last', setup: { registers: { HL: 49152, B: 3 }, memory: { 0xc000: [1, 2, 250] } }, expect: { registers: { A: 250 } } },
    ],
  },
  {
    id: 'count-zeros',
    title: 'Zero Hunt',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'An array of bytes is stored in memory. Some elements are zero.',
    task: ['HL holds the address of the first element and B holds the number of elements (at least 1).', 'Leave the number of elements equal to zero in register C.'],
    explanation: 'Counting items that match a condition is a common task once data lives in memory.',
    starterCode: `        ; HL = array address, B = length

        HALT
`,
    uses: ['array-loop', 'if-equal'],
    hints: [
      { title: 'Hint 1', body: 'Keep the count in C, starting at 0.' },
      { title: 'Hint 2', body: 'OR A sets the Zero flag when A is 0.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Read each element, and add one to C when it is zero.',
        code: `        LD C,0          ; count
loop:   LD A,[HL+]
        OR A            ; is it zero?
        JR NZ,skip
        INC C           ; yes: count it
skip:   DEC B
        JR NZ,loop
        HALT
`,
      },
    ],
    tests: [
      { name: 'three zeros', setup: { registers: { HL: 49152, B: 5 }, memory: { 0xc000: [0, 1, 0, 2, 0] } }, expect: { registers: { C: 3 } } },
      { name: 'no zeros', setup: { registers: { HL: 49152, B: 3 }, memory: { 0xc000: [1, 2, 3] } }, expect: { registers: { C: 0 } } },
      { name: 'all zeros', setup: { registers: { HL: 49152, B: 2 }, memory: { 0xc000: [0, 0] } }, expect: { registers: { C: 2 } } },
    ],
  },
  {
    id: 'reverse-string',
    title: 'Mirror, Mirror',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'A row of bytes is stored in memory. Turn it back to front.',
    task: ['HL holds the address of the first byte and B holds the number of bytes (at least 1).', 'Reverse the order of those bytes in memory.', 'Do not touch any byte outside them.'],
    explanation: 'Memory can be read and written in any order, and two addresses can be tracked at once.',
    starterCode: `        ; HL = address of the bytes, B = how many

        HALT
`,
    uses: ['array-loop', 'strings', 'sixteen-bit', 'pointers'],
    hints: [
      { title: 'Hint 1', body: 'Use two pointers: one at the first byte (DE) and one at the last (HL), swapping and moving them towards each other.' },
      { title: 'Hint 2', body: 'The last byte is at HL + B - 1. Stop when the pointers meet or cross: compare the high bytes, then the low bytes.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Swap the bytes at the two ends and move the pointers inwards until they meet.',
        code: `        LD D,H
        LD E,L          ; DE = first byte
        LD C,B
        LD B,0
        ADD HL,BC
        DEC HL          ; HL = last byte
loop:   LD A,H
        CP D
        JR C,done       ; HL is below DE: finished
        JR NZ,exchange
        LD A,L
        CP E
        JR C,done
        JR Z,done       ; they met in the middle
exchange: LD A,[DE]
        LD C,[HL]
        LD [HL],A
        LD A,C
        LD [DE],A       ; swapped the two bytes
        INC DE
        DEC HL
        JR loop
done:   HALT
`,
      },
    ],
    tests: [
      { name: 'five bytes', setup: { registers: { HL: 49152, B: 5 }, memory: { 0xc000: [72, 101, 108, 108, 111, 238] } }, expect: { memory: { 0xc000: [111, 108, 108, 101, 72, 238] } } },
      { name: 'four bytes', setup: { registers: { HL: 49408, B: 4 }, memory: { 0xc100: [1, 2, 3, 4] } }, expect: { memory: { 0xc100: [4, 3, 2, 1] } } },
      { name: 'one byte', setup: { registers: { HL: 49664, B: 1 }, memory: { 0xc200: [7, 238] } }, expect: { memory: { 0xc200: [7, 238] } } },
      { name: 'across a page boundary', setup: { registers: { HL: 49406, B: 4 }, memory: { 0xc0fe: [10, 20, 30, 40] } }, expect: { memory: { 0xc0fe: [40, 30, 20, 10] } } },
    ],
  },
  {
    id: 'gcd',
    title: 'Greatest Common Divisor',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'Two numbers can often be divided by a larger number without a remainder. Find the largest one that works for both.',
    task: ['A and B each hold a number from 1 to 255.', 'Leave the greatest common divisor of A and B in register A.'],
    explanation: 'The greatest common divisor of 12 and 18 is 6. There is no divide or remainder instruction, so the method has to be built from the operations you do have.',
    starterCode: `        ; A and B contain numbers from 1 to 255

        HALT
`,
    uses: ['loop-counter', 'while-loops', 'if-else'],
    hints: [
      { title: 'Hint 1', body: 'Euclid\'s method: keep subtracting the smaller number from the larger until they are equal.' },
      { title: 'Hint 2', body: 'CP B tells you which is larger: Zero means equal, Carry means A is smaller.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Subtract the smaller from the larger until the two are equal.',
        code: `loop:   CP B
        JR Z,done       ; equal: A is the answer
        JR C,less       ; A < B
        SUB B           ; A > B: A = A - B
        JR loop
less:   LD C,A          ; swap so that B can be reduced
        LD A,B
        SUB C           ; B - A
        LD B,A
        LD A,C
        JR loop
done:   HALT
`,
      },
    ],
    tests: [
      { name: '12 and 18', setup: { registers: { A: 12, B: 18 } }, expect: { registers: { A: 6 } } },
      { name: 'coprime 7 and 13', setup: { registers: { A: 7, B: 13 } }, expect: { registers: { A: 1 } } },
      { name: '100 and 75', setup: { registers: { A: 100, B: 75 } }, expect: { registers: { A: 25 } } },
      { name: 'equal', setup: { registers: { A: 9, B: 9 } }, expect: { registers: { A: 9 } } },
      { name: '1 and 200', setup: { registers: { A: 1, B: 200 } }, expect: { registers: { A: 1 } } },
      { name: '255 and 255', setup: { registers: { A: 255, B: 255 } }, expect: { registers: { A: 255 } } },
    ],
  },
  {
    id: 'big-multiply',
    title: 'Big Multiply',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Multiplying two bytes can give an answer that needs sixteen bits.',
    task: ['B and C each hold a number from 0 to 255.', 'Leave B multiplied by C in the 16-bit register HL.'],
    explanation: 'The largest answer is 255 * 255 = 65025, which does not fit in a byte. There is no multiply instruction.',
    starterCode: `        ; B and C contain numbers from 0 to 255

        HALT
`,
    uses: ['sixteen-bit', 'dec-jr', 'guard-loops'],
    hints: [
      { title: 'Hint 1', body: 'Add C to a 16-bit total B times. ADD HL,DE can do the adding.' },
      { title: 'Hint 2', body: 'Put C in DE (with D = 0) and handle B = 0 before the loop.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'A 16-bit total that has DE (a copy of C) added B times.',
        code: `        LD HL,0         ; total
        LD D,0
        LD E,C          ; DE = C
        INC B
        DEC B           ; is B zero?
        JR Z,done
loop:   ADD HL,DE       ; 16-bit total
        DEC B
        JR NZ,loop
done:   HALT
`,
      },
    ],
    tests: [
      { name: '3 * 4', setup: { registers: { B: 3, C: 4 } }, expect: { registers: { HL: 12 } } },
      { name: '200 * 200', setup: { registers: { B: 200, C: 200 } }, expect: { registers: { HL: 40000 } } },
      { name: '255 * 255', setup: { registers: { B: 255, C: 255 } }, expect: { registers: { HL: 65025 } } },
      { name: 'zero multiplier', setup: { registers: { B: 0, C: 77 } }, expect: { registers: { HL: 0 } } },
      { name: 'zero multiplicand', setup: { registers: { B: 9, C: 0 } }, expect: { registers: { HL: 0 } } },
      { name: '1 * 255', setup: { registers: { B: 1, C: 255 } }, expect: { registers: { HL: 255 } } },
    ],
  },
  {
    id: 'popcount',
    title: 'Count the Ones',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'Every byte is eight bits, each either 0 or 1. How many are 1?',
    task: ['Register A holds a byte.', 'Put the number of bits in A that are 1 into register B.'],
    explanation: 'This "population count" is used in parity checks and bitmaps.',
    starterCode: `        ; A contains a byte

        HALT
`,
    uses: ['doubling-halving', 'if-else', 'loop-counter'],
    hints: [
      { title: 'Hint 1', body: 'Shift the bits out one at a time; each shift leaves the bit that fell off in the Carry flag.' },
      { title: 'Hint 2', body: 'SRL A shifts right. JR NC skips the count when the bit was 0. Do it eight times.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Shift right eight times, counting the times carry is set.',
        code: `        LD B,0          ; the count
        LD C,8          ; eight bits
loop:   SRL A           ; the low bit goes into carry
        JR NC,skip
        INC B           ; it was a 1
skip:   DEC C
        JR NZ,loop
        HALT
`,
      },
    ],
    tests: [
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { B: 0 } } },
      { name: '255', setup: { registers: { A: 255 } }, expect: { registers: { B: 8 } } },
      { name: '$A5', setup: { registers: { A: 165 } }, expect: { registers: { B: 4 } } },
      { name: '$80', setup: { registers: { A: 128 } }, expect: { registers: { B: 1 } } },
      { name: '$7F', setup: { registers: { A: 127 } }, expect: { registers: { B: 7 } } },
      { name: '1', setup: { registers: { A: 1 } }, expect: { registers: { B: 1 } } },
    ],
  },
  {
    id: 'string-compare',
    title: 'Same Text?',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Two pieces of text are the same only if every character matches and they end together.',
    task: ['Create two zero-terminated strings called first and second, each holding the text stone.', 'Put 1 in register B if the two strings are identical, otherwise 0.'],
    explanation: 'Strings in memory end with a zero byte. Equal strings have the same characters and the same length.',
    starterCode: `        ; define first and second (each ends with 0) after HALT

        HALT
`,
    uses: ['strings', 'pointers', 'if-equal'],
    hints: [
      { title: 'Hint 1', body: 'Walk both strings together with two pointers.' },
      { title: 'Hint 2', body: 'Stop with "different" at the first mismatch. Stop with "same" when you reach the 0 of both together.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Compare character by character; reaching the matching 0 means the strings are equal.',
        code: `        LD HL,first
        LD DE,second
        LD B,0          ; assume different
loop:   LD A,[DE]
        CP [HL]         ; same character?
        JR NZ,done      ; no: different
        OR A            ; both are the 0 terminator?
        JR Z,same
        INC HL
        INC DE
        JR loop
same:   LD B,1
done:   HALT
first:  DB "stone",0
second: DB "stone",0
`,
      },
    ],
    tests: [
      { name: 'stone, stone', expect: { registers: { B: 1 } } },
      { name: 'stone, stove', setup: { memory: { second: [115, 116, 111, 118, 101, 0] } }, expect: { registers: { B: 0 } } },
      { name: 'stone, ston', setup: { memory: { second: [115, 116, 111, 110, 0] } }, expect: { registers: { B: 0 } } },
      { name: 'ston, stone', setup: { memory: { first: [115, 116, 111, 110, 0] } }, expect: { registers: { B: 0 } } },
      { name: 'both empty', setup: { memory: { first: [0], second: [0] } }, expect: { registers: { B: 1 } } },
    ],
  },
  {
    id: 'bubble-sort',
    title: 'Sort It Out',
    difficulty: 'advanced',
    category: 'memory',
    description: 'Put a list of numbers in order, smallest first.',
    task: ['HL points at an array of bytes in work RAM and B holds how many there are (at least 2).', 'Sort the array in place so it is in ascending order.'],
    explanation: 'Sorting is a classic exercise, needed wherever data has to be put in order.',
    starterCode: `        ; HL = start of the array, B = number of elements (>= 2)

        HALT
`,
    uses: ['array-loop', 'if-else', 'nested-loops', 'stack'],
    hints: [
      { title: 'Hint 1', body: 'Bubble sort: compare each neighbouring pair and swap them if they are out of order. One pass moves the largest to the end; repeat.' },
      { title: 'Hint 2', body: 'You need an outer loop of N-1 passes and an inner loop over the pairs. PUSH HL so each pass can start from the beginning again.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Compare neighbours and swap, repeating N-1 passes that each restart from the beginning.',
        code: `        LD C,B
        DEC C           ; N-1 passes
outer:  PUSH HL         ; remember the start
        LD B,C          ; N-1 pairs... shrinking each pass
inner:  LD A,[HL+]      ; the left element
        CP [HL]         ; compare with the right
        JR C,ok
        JR Z,ok         ; already in order
        LD D,[HL]
        LD [HL],A       ; right := left
        DEC HL
        LD [HL],D       ; left := right
        INC HL
ok:     DEC B
        JR NZ,inner
        POP HL          ; back to the start
        DEC C
        JR NZ,outer
        HALT
`,
      },
    ],
    tests: [
      { name: 'mixed six', setup: { registers: { HL: 49152, B: 6 }, memory: { 0xc000: [5, 3, 8, 1, 9, 2] } }, expect: { memory: { 0xc000: [1, 2, 3, 5, 8, 9] } } },
      { name: 'already sorted', setup: { registers: { HL: 49408, B: 3 }, memory: { 0xc100: [1, 2, 3] } }, expect: { memory: { 0xc100: [1, 2, 3] } } },
      { name: 'reversed', setup: { registers: { HL: 49664, B: 4 }, memory: { 0xc200: [9, 7, 4, 1] } }, expect: { memory: { 0xc200: [1, 4, 7, 9] } } },
      { name: 'duplicates and a neighbour', setup: { registers: { HL: 49920, B: 4 }, memory: { 0xc300: [7, 7, 0, 7, 55] } }, expect: { memory: { 0xc300: [0, 7, 7, 7, 55] } } },
      { name: 'two items', setup: { registers: { HL: 50176, B: 2 }, memory: { 0xc400: [2, 1] } }, expect: { memory: { 0xc400: [1, 2] } } },
    ],
  },
  {
    id: 'fibonacci',
    title: 'Rabbit Numbers',
    difficulty: 'intermediate',
    category: 'loops',
    description: 'Each number in the Fibonacci sequence is the sum of the two before it.',
    task: ['Print the first ten Fibonacci numbers, starting 1 1 2 3 5 and so on.', 'Separate them with single spaces, all on one line.'],
    explanation: 'The sequence goes 1, 1, 2, 3, 5, 8 ...',
    starterCode: `        ; print_num prints A in decimal and keeps BC, DE and HL
        ; putc prints the character in A

        HALT

${PRINT_NUM}

${PUTC}
`,
    uses: ['dec-jr', 'accumulate', 'print-decimal', 'print-char'],
    hints: [
      { title: 'Hint 1', body: 'Keep the last two numbers in two registers and add them to get the next.' },
      { title: 'Hint 2', body: 'Each time round: print the newer number, a space, then slide the pair along. print_num keeps BC and DE for you.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Print E, then slide the pair: D takes E and E takes D + E.',
        code: `        LD B,10         ; how many numbers
        LD D,0          ; the number before
        LD E,1          ; the current number
loop:   LD A,E
        CALL print_num  ; print the current number
        LD A,' '
        CALL putc
        LD A,E
        ADD A,D         ; the next number
        LD D,E          ; slide along
        LD E,A
        DEC B
        JR NZ,loop
        HALT

${PRINT_NUM}

${PUTC}
`,
      },
    ],
    tests: [
      { name: 'first ten', expect: { output: "1 1 2 3 5 8 13 21 34 55" } },
    ],
  },
  {
    id: 'prime-check',
    title: 'Is It Prime?',
    difficulty: 'advanced',
    category: 'conditionals',
    description: 'A prime number has no divisors except one and itself.',
    task: ['Register A holds a number from 2 to 100.', 'Put 1 in register B if it is prime, otherwise 0.'],
    explanation: '2, 3, 5, 7, 11 are prime; 4, 9 and 91 (7 x 13) are not. There is no divide or remainder instruction.',
    starterCode: `        ; A contains a number from 2 to 100

        HALT
`,
    uses: ['while-loops', 'nested-loops', 'if-equal', 'if-else'],
    hints: [
      { title: 'Hint 1', body: 'Try every divisor from 2 up to one below the number; if one divides it exactly, it is not prime.' },
      { title: 'Hint 2', body: 'Find the remainder by repeated subtraction (like the divide-by-7 lesson). A remainder of 0 means it divides exactly.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Test every divisor with a repeated-subtraction remainder.',
        code: `        LD B,1          ; assume prime
        LD C,A          ; the number
        LD D,2          ; first divisor to try
try:    LD A,D
        CP C
        JR Z,done       ; tried them all: prime
        LD A,C
rem:    CP D
        JR C,remdone    ; remainder found
        SUB D
        JR rem
remdone: OR A
        JR Z,composite  ; remainder 0: it divides exactly
        INC D
        JR try
composite: LD B,0
done:   HALT
`,
      },
    ],
    tests: [
      { name: '2', setup: { registers: { A: 2 } }, expect: { registers: { B: 1 } } },
      { name: '3', setup: { registers: { A: 3 } }, expect: { registers: { B: 1 } } },
      { name: '4', setup: { registers: { A: 4 } }, expect: { registers: { B: 0 } } },
      { name: '17', setup: { registers: { A: 17 } }, expect: { registers: { B: 1 } } },
      { name: '25', setup: { registers: { A: 25 } }, expect: { registers: { B: 0 } } },
      { name: '91', setup: { registers: { A: 91 } }, expect: { registers: { B: 0 } } },
      { name: '97', setup: { registers: { A: 97 } }, expect: { registers: { B: 1 } } },
      { name: '100', setup: { registers: { A: 100 } }, expect: { registers: { B: 0 } } },
    ],
  },
  {
    id: 'bcd-total',
    title: 'Decimal Total',
    difficulty: 'intermediate',
    category: 'arithmetic',
    description: 'A till adds up prices stored with one decimal digit per half-byte.',
    task: ['HL points at an array of two-digit decimal (BCD) numbers in work RAM and B holds how many there are (at least 1).', 'Add them up as decimal numbers, leaving the BCD total in A. The total is at most 99.'],
    explanation: 'In BCD the byte $47 means forty-seven. Plain binary addition of such bytes gives the wrong digits.',
    starterCode: `        ; HL = array of BCD numbers, B = how many

        HALT
`,
    uses: ['bcd', 'array-loop', 'accumulate'],
    hints: [
      { title: 'Hint 1', body: 'Add each element to a running total in A.' },
      { title: 'Hint 2', body: 'Run DAA straight after each ADD, before anything else changes the flags.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'ADD then DAA for every element.',
        code: `        XOR A           ; total = 0
loop:   ADD A,[HL]      ; binary add
        DAA             ; fix it up as decimal
        INC HL
        DEC B
        JR NZ,loop
        HALT
`,
      },
    ],
    tests: [
      { name: '12 + 34 + 25', setup: { registers: { HL: 49152, B: 3 }, memory: { 0xc000: [18, 52, 37] } }, expect: { registers: { A: 113 } } },
      { name: '9 + 9 + 9', setup: { registers: { HL: 49152, B: 3 }, memory: { 0xc000: [9, 9, 9] } }, expect: { registers: { A: 39 } } },
      { name: 'one number', setup: { registers: { HL: 49152, B: 1 }, memory: { 0xc000: [153] } }, expect: { registers: { A: 153 } } },
      { name: '45 + 54', setup: { registers: { HL: 49152, B: 2 }, memory: { 0xc000: [69, 84] } }, expect: { registers: { A: 153 } } },
    ],
  },
  {
    id: 'record-total',
    title: 'Stock Take',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'A shop stores each item as three bytes: an id, a quantity and a price.',
    task: ['A shop has three stock records, each three bytes: an id, a quantity and a price. Create them in a block called stock in ROM: (1, 5, 100), (2, 7, 50) and (3, 0, 10).', 'Put the sum of all the quantities (the second byte of each record) into register A. The total fits in a byte.'],
    explanation: 'Records follow each other in memory, one after another.',
    starterCode: `        ; define the block stock (id, quantity, price) after HALT

        HALT
`,
    uses: ['field-addresses', 'record-lists', 'array-loop', 'records'],
    hints: [
      { title: 'Hint 1', body: 'Point HL at the first quantity (stock+1) and step by the record size, 3.' },
      { title: 'Hint 2', body: 'ADD HL,DE steps by the amount in DE.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'HL steps through the quantity fields three bytes at a time.',
        code: `        LD HL,stock+1   ; the first quantity
        LD DE,3         ; size of a record
        LD B,3          ; three records
        XOR A           ; total = 0
loop:   ADD A,[HL]      ; add this quantity
        ADD HL,DE       ; on to the next record
        DEC B
        JR NZ,loop
        HALT
stock:  DB 1,5,100
        DB 2,7,50
        DB 3,0,10
`,
      },
    ],
    tests: [
      { name: 'the shop stock', expect: { registers: { A: 12 } } },
      { name: 'one of each', setup: { memory: { stock: [1, 1, 9, 2, 1, 9, 3, 1, 9] } }, expect: { registers: { A: 3 } } },
      { name: 'empty shelves', setup: { memory: { stock: [1, 0, 9, 2, 0, 9, 3, 0, 9] } }, expect: { registers: { A: 0 } } },
      { name: 'total of 255', setup: { memory: { stock: [1, 100, 0, 2, 100, 0, 3, 55, 0] } }, expect: { registers: { A: 255 } } },
    ],
  },
  {
    id: 'insert-gap',
    title: 'Make Some Room',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'Sometimes you need to open a gap at the start of a block of data.',
    task: ['HL points at the start of a block in work RAM and BC holds its length in bytes (at least 1). The byte just after the block is free to use.', 'Move every byte of the block up one address, and put a 0 in the first position.'],
    explanation: 'The old and new positions of the data overlap, so the order you copy in matters.',
    starterCode: `        ; HL = start of the block, BC = its length

        HALT
`,
    uses: ['block-copy', 'sixteen-bit', 'pointers', 'stack'],
    hints: [
      { title: 'Hint 1', body: 'Copying from the start would overwrite bytes you have not copied yet. Start at the last byte and work backwards.' },
      { title: 'Hint 2', body: 'LD A,[HL-] reads and steps backwards. Count BC down; DEC BC does not set Zero, so test LD A,B then OR C.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Copy backwards from the end so nothing is overwritten, then clear the first byte.',
        code: `        PUSH HL         ; remember the start
        ADD HL,BC
        DEC HL          ; HL = last byte
        LD D,H
        LD E,L
        INC DE          ; DE = the byte after it
loop:   LD A,[HL-]      ; read, step back
        LD [DE],A       ; write one place higher
        DEC DE
        DEC BC
        LD A,B
        OR C            ; zero only when BC is zero
        JR NZ,loop
        POP HL
        XOR A
        LD [HL],A       ; the gap at the start
        HALT
`,
      },
    ],
    tests: [
      { name: 'four bytes', setup: { registers: { HL: 49152, BC: 4 }, memory: { 0xc000: [1, 2, 3, 4, 9] } }, expect: { memory: { 0xc000: [0, 1, 2, 3, 4] } } },
      { name: 'one byte', setup: { registers: { HL: 49408, BC: 1 }, memory: { 0xc100: [7, 255] } }, expect: { memory: { 0xc100: [0, 7] } } },
      { name: 'ten bytes', setup: { registers: { HL: 49664, BC: 10 }, memory: { 0xc200: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 77] } }, expect: { memory: { 0xc200: [0, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] } } },
    ],
  },
  {
    id: 'screen-centre',
    title: 'Dead Centre',
    difficulty: 'beginner',
    category: 'hardware',
    description: 'Tile 1 already holds a solid black square. The background map is all zeros, so the screen is blank.',
    task: ['Make the pixel at x = 80, y = 72 (the centre of the 160 by 144 screen) black by putting tile 1 in the background map.', 'Change only the one map entry that is needed.'],
    explanation: 'The screen shows a 20 by 18 window onto the background map, one byte per 8 by 8 pixel tile. Video memory can only be changed while the screen is not being drawn.',
    starterCode: `        ; tile 1 is a solid black square
        ; the map is at $9800, 32 bytes per row

        HALT
`,
    uses: ['background-map', 'vblank-wait'],
    hints: [
      { title: 'Hint 1', body: 'Pixel (80, 72) is inside tile column 10, row 9 (each tile is 8 pixels).' },
      { title: 'Hint 2', body: 'The map entry for column x, row y is at $9800 + y x 32 + x, which is $992A here. Wait for vertical blank before writing it.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Pixel (80, 72) is in tile (10, 9), so tile 1 goes at $9800 + 9 x 32 + 10.',
        code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        LD A,1          ; tile 1
        LD [$992A],A    ; column 10, row 9: $9800 + 9 x 32 + 10
        HALT
`,
      },
    ],
    tests: [
      { name: 'tile 1 is at the centre', setup: { memory: { 0x8010: [255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255] } }, expect: { memory: { 0x992a: [1], 0x9929: [0], 0x992b: [0] }, screen: [{ x: 80, y: 72, shade: 3 }, { x: 87, y: 79, shade: 3 }, { x: 79, y: 72, shade: 0 }, { x: 88, y: 72, shade: 0 }, { x: 80, y: 71, shade: 0 }, { x: 80, y: 80, shade: 0 }] } },
    ],
  },
  {
    id: 'move-sprite',
    title: 'Sprite Steering',
    difficulty: 'intermediate',
    category: 'hardware',
    description: 'Sprite 0 is already set up in sprite memory at $FE00: its X position is the second byte, at $FE01.',
    task: ['Read the directional pad once.', 'If Right is held, add 2 to the sprite\'s X position. If Left is held, subtract 2. Otherwise leave it alone.'],
    explanation: 'A game reads the pad every frame and changes sprite positions to match. Sprite memory can only be changed while the screen is not being drawn.',
    starterCode: `        ; sprite 0 is at $FE00: Y+16, X+8, tile, flags
        ; the directional pad is read through rP1 ($FF00)

        HALT
`,
    uses: ['sprites', 'joypad', 'vblank-wait'],
    hints: [
      { title: 'Hint 1', body: 'Select the directional pad by writing $20 to rP1, then read it. A 0 bit means held: Right is bit 0, Left is bit 1.' },
      { title: 'Hint 2', body: 'Wait for vertical blank before reading or writing sprite memory. Read $FE01 into A, add or subtract 2, and store it back.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Read the pad, wait for vertical blank, then change the X byte by 2 depending on the bits.',
        code: `        LD A,$20
        LDH [rP1],A     ; select the directional pad
        LDH A,[rP1]
        LD B,A          ; keep the buttons
wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; sprite memory is free in vertical blank
        LD A,[$FE01]    ; X position
        BIT 0,B         ; Right held?
        JR NZ,not_right
        ADD A,2
        JR store
not_right:
        BIT 1,B         ; Left held?
        JR NZ,store
        SUB 2
store:  LD [$FE01],A
        HALT
`,
      },
    ],
    tests: [
      { name: 'Right', setup: { memory: { 0xfe00: [80, 40, 1, 0] }, buttons: ["RIGHT"] }, expect: { memory: { 0xfe00: [80, 42, 1, 0] } } },
      { name: 'Left', setup: { memory: { 0xfe00: [80, 40, 1, 0] }, buttons: ["LEFT"] }, expect: { memory: { 0xfe00: [80, 38, 1, 0] } } },
      { name: 'nothing held', setup: { memory: { 0xfe00: [80, 40, 1, 0] }, buttons: [] }, expect: { memory: { 0xfe00: [80, 40, 1, 0] } } },
      { name: 'Up only', setup: { memory: { 0xfe00: [80, 40, 1, 0] }, buttons: ["UP"] }, expect: { memory: { 0xfe00: [80, 40, 1, 0] } } },
      { name: 'A is not a direction', setup: { memory: { 0xfe00: [80, 100, 1, 0] }, buttons: ["A"] }, expect: { memory: { 0xfe00: [80, 100, 1, 0] } } },
    ],
  },
  {
    id: 'checkerboard',
    title: 'Checkerboard',
    difficulty: 'advanced',
    category: 'hardware',
    description: 'Tile 1 already holds a solid black square, and tile 0 is blank. The background map is all zeros.',
    task: ['Fill the whole visible background (20 columns by 18 rows) with a checkerboard: tile 1 where the column plus the row is even, tile 0 where it is odd.', 'The top-left tile is tile 1. Leave the LCD on when you finish ($91).'],
    explanation: 'Filling hundreds of map entries takes far longer than vertical blank lasts, so the screen has to be switched off while it is done, and the map is 32 tiles wide although only 20 are visible.',
    starterCode: `        ; tile 1 is a solid square, tile 0 is blank
        ; the visible map is 20 x 18 tiles of the 32 x 32 map at $9800

        HALT
`,
    uses: ['background-map', 'lcd-off', 'nested-loops', 'tile-data'],
    hints: [
      { title: 'Hint 1', body: 'Writing 360 map entries does not fit in vertical blank. Wait for it, switch the LCD off, fill the map, then switch it back on with $91.' },
      { title: 'Hint 2', body: 'Two loops: 18 rows of 20 tiles, then skip the 12 unused entries at the end of each map row. Alternate the tile with XOR 1 after each store, and start each row with the opposite tile to the one before.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Switch the screen off, fill 18 rows of 20 alternating tiles skipping 12 entries per row, switch it on.',
        code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        XOR A
        LDH [rLCDC],A   ; LCD off: free access to the map
        LD HL,$9800
        LD C,18         ; rows
        LD D,1          ; the first tile of the row
row:    LD B,20         ; columns
        LD A,D
col:    LD [HL+],A
        XOR 1           ; the other tile
        DEC B
        JR NZ,col
        LD A,D
        XOR 1
        LD D,A          ; the next row starts with the other tile
        LD A,12         ; skip the 12 map entries that are off screen
        ADD A,L
        LD L,A
        JR NC,same_page
        INC H
same_page:
        DEC C
        JR NZ,row
        LD A,$91
        LDH [rLCDC],A   ; LCD back on
        HALT
`,
      },
    ],
    tests: [
      { name: 'the checkerboard', setup: { memory: { 0x8010: [255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255] } }, expect: { memory: { 0x9800: checkerRow(0), 0x9820: checkerRow(1), 0x9a20: checkerRow(17), 0x9a40: [0, 0], 0xff40: [145] } } },
    ],
  },
  {
    id: 'half-second',
    title: 'Half a Second',
    difficulty: 'intermediate',
    category: 'hardware',
    description: 'The screen is redrawn about 60 times a second, and a program can use that as a clock.',
    task: ['Wait for 30 screen frames (about half a second).', 'Then put 1 in register B.'],
    explanation: 'Games count time in frames. The vertical-blank wait, or the vertical-blank interrupt, gives a steady beat to count.',
    starterCode: `        ; one screen frame is 70,224 clock ticks

        HALT
`,
    uses: ['scrolling', 'vblank-wait', 'dec-jr'],
    hints: [
      { title: 'Hint 1', body: 'Wait for vertical blank 30 times. Each wait must start after the previous vertical blank has ended, or it finishes at once.' },
      { title: 'Hint 2', body: 'A loop counting 30 passes: wait for LY to reach 144, then wait for LY to drop below 144 again.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Count 30 frames by waiting for vertical blank to start and then to end.',
        code: `        LD C,30         ; frames to wait
frame:
wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; wait for vertical blank to start
leave:  LDH A,[rLY]
        CP 144
        JR NC,leave     ; wait for it to end: that is one frame
        DEC C
        JR NZ,frame
        LD B,1
        HALT
`,
      },
    ],
    tests: [
      { name: '30 frames pass', expect: { registers: { B: 1 }, minFrames: 29, maxFrames: 31 } },
    ],
  },
  {
    id: 'xor-checksum',
    title: 'Has It Changed?',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'A checksum boils a block of bytes down to a single byte, so a program can tell later whether the block has changed.',
    task: ['HL holds the address of a block and B its length, from 1 to 255.', 'Leave in A the exclusive OR of all the bytes in the block.'],
    explanation: 'If any one byte of the block changes, the result changes too.',
    starterCode: '        ; HL = block, B = length\n\n        HALT\n',
    uses: ['masks', 'array-loop', 'dec-jr'],
    hints: [
      { title: 'Hint 1', body: 'Keep a running value in A, starting at 0.' },
      { title: 'Hint 2', body: 'XOR works on a byte in memory too: XOR [HL].' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'XOR each byte into A.',
        code: `        XOR A           ; start from 0
next:   XOR [HL]
        INC HL
        DEC B
        JR NZ,next
        HALT
`,
      },
    ],
    tests: [
      { name: 'five bytes', setup: { registers: { A: 0xa9, HL: 0xc100, B: 5 }, memory: { 0xc100: [23, 4, 91, 17, 60] } }, expect: { registers: { A: 101 } } },
      { name: 'one byte', setup: { registers: { HL: 0xc100, B: 1 }, memory: { 0xc100: [200, 99] } }, expect: { registers: { A: 200 } } },
      { name: 'pairs cancel', setup: { registers: { HL: 0xc200, B: 4 }, memory: { 0xc200: [7, 7, 255, 255, 3] } }, expect: { registers: { A: 0 } } },
    ],
  },
  {
    id: 'digit-value',
    title: 'Is That a Digit?',
    difficulty: 'intermediate',
    category: 'subroutines',
    description: 'Typed text arrives as characters. Before doing sums with it, a program must turn digit characters into numbers and reject everything else.',
    task: ['Complete the subroutine to_digit. It is given a character in A.', 'For a digit, 0 to 9, return its value in A with the Carry flag clear.', 'For anything else, return with the Carry flag set. A may then hold anything.', 'Leave the main program as it is: it puts 1 in B when Carry is set.'],
    explanation: 'The character for a digit is not the number it stands for. A flag is a convenient way for a subroutine to say that its input was no good.',
    starterCode: `        CALL to_digit
        LD B,0          ; LD leaves the flags alone
        JR NC,done
        LD B,1          ; carry was set: not a digit
done:   HALT
to_digit:
        ; your code here
        RET
`,
    uses: ['carry-errors', 'ranges', 'subroutine'],
    hints: [
      { title: 'Hint 1', body: "The digit characters are in a row, starting at '0'. Subtracting '0' turns them into 0 to 9." },
      { title: 'Hint 2', body: "A character below '0' wraps round to a large number, so a single test can reject everything that is not a digit." },
      { title: 'Hint 3', body: 'CP 10 sets Carry for a good value, which is the wrong way round. CCF flips it.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: "Subtract '0', compare with 10, then flip the answer.",
        code: `        CALL to_digit
        LD B,0
        JR NC,done
        LD B,1
done:   HALT

to_digit:
        SUB '0'         ; '0' to '9' become 0 to 9
        CP 10           ; carry set for 0 to 9 only (below '0' wrapped round)
        CCF             ; ...so flip it
        RET
`,
      },
    ],
    tests: [
      { name: "'7'", setup: { registers: { A: 55, B: 9 } }, expect: { registers: { A: 7, B: 0 } } },
      { name: "'0'", setup: { registers: { A: 48 } }, expect: { registers: { A: 0, B: 0 } } },
      { name: "'9'", setup: { registers: { A: 57 } }, expect: { registers: { A: 9, B: 0 } } },
      { name: "'/' is just below", setup: { registers: { A: 47 } }, expect: { registers: { B: 1 } } },
      { name: "':' is just above", setup: { registers: { A: 58 } }, expect: { registers: { B: 1 } } },
      { name: "'x'", setup: { registers: { A: 120 } }, expect: { registers: { B: 1 } } },
    ],
  },
  {
    id: 'divide-16',
    title: 'Long Division',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Divide a 16-bit number by an 8-bit one.',
    task: ['HL holds a number and C a divisor from 1 to 255.', 'Leave the whole-number answer in HL and the remainder in A.'],
    explanation: 'The Game Boy has no divide instruction. The answer can need all sixteen bits.',
    starterCode: '        ; HL = number, C = divisor\n\n        HALT\n',
    uses: ['shift-multiply', 'while-loops'],
    hints: [
      { title: 'Hint 1', body: 'Subtracting the divisor over and over and counting works. A much faster way is long division in binary, one bit at a time, sixteen times.' },
      { title: 'Hint 2', body: 'ADD HL,HL pushes the top bit of HL into Carry, and RLA takes it into the remainder in A. The empty bottom bit of HL is where the next bit of the answer goes.' },
      { title: 'Hint 3', body: 'If the remainder passed 255 (Carry set after RLA) or is at least C, take C away and set the bottom bit with INC L.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Sixteen steps of binary long division. The answer builds up in HL as the number is shifted out of it.',
        code: `        XOR A           ; the remainder
        LD B,16         ; one step for each bit
step:   ADD HL,HL       ; top bit of the number into carry...
        RLA             ; ...and into the remainder
        JR C,take       ; past 255: the divisor fits
        CP C
        JR C,next       ; too small: this answer bit is 0
take:   SUB C
        INC L           ; this answer bit is 1
next:   DEC B
        JR NZ,step
        HALT
`,
      },
    ],
    tests: [
      { name: '1000 / 7', setup: { registers: { A: 0xa9, HL: 1000, C: 7 } }, expect: { registers: { HL: 142, A: 6 } } },
      { name: '65535 / 255', setup: { registers: { HL: 65535, C: 255 } }, expect: { registers: { HL: 257, A: 0 } } },
      { name: 'smaller than the divisor', setup: { registers: { HL: 5, C: 9 } }, expect: { registers: { HL: 0, A: 5 } } },
      { name: '65000 / 254', setup: { registers: { HL: 65000, C: 254 } }, expect: { registers: { HL: 255, A: 230 } } },
      { name: '999 / 200', setup: { registers: { HL: 999, C: 200 } }, expect: { registers: { HL: 4, A: 199 } } },
      { name: '40000 / 4', setup: { registers: { HL: 40000, C: 4 } }, expect: { registers: { HL: 10000, A: 0 } } },
    ],
  },
  {
    id: 'add-unique',
    title: 'No Duplicates',
    difficulty: 'advanced',
    category: 'memory',
    description: 'Keep a list in which every value appears only once.',
    task: ['The byte at $C100 is the length of a list, and the entries start at $C101. The list holds at most 8.', 'If the value in A is not in the list, add it to the end and update the length.', 'Put 1 in B if the value is new but the list is full. Otherwise put 0 in B.'],
    explanation: 'A list that grows needs both a length and a limit, and an empty list is worth thinking about on its own.',
    starterCode: '        ; A = value, length at $C100, entries from $C101\n\n        HALT\n',
    uses: ['search', 'guard-loops'],
    hints: [
      { title: 'Hint 1', body: 'Search the list first, and only add if the value is missing.' },
      { title: 'Hint 2', body: 'A counting loop entered with a count of 0 runs 256 times, so skip the search when the list is empty.' },
      { title: 'Hint 3', body: 'The first free slot is at $C101 plus the length. Check the length against 8 before you write there.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Search unless empty, then check for room and append.',
        code: `        LD E,A          ; keep the value
        LD HL,$C100
        LD A,[HL+]      ; the length
        OR A
        JR Z,append     ; empty: nothing to search
        LD B,A
look:   LD A,[HL+]
        CP E
        JR Z,there      ; already in the list
        DEC B
        JR NZ,look
append: LD A,[$C100]
        CP 8
        JR NC,full
        LD C,A
        LD B,0
        LD HL,$C101
        ADD HL,BC       ; the first free slot
        LD [HL],E
        LD HL,$C100
        INC [HL]        ; one more entry
there:  LD B,0
        HALT
full:   LD B,1
        HALT
`,
      },
    ],
    tests: [
      { name: 'new value, with the same byte left just past the list', setup: { registers: { A: 7 }, memory: { 0xc100: [2, 4, 9, 7, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [3, 4, 9, 7, 0] } } },
      { name: 'first entry', setup: { registers: { A: 5, B: 0xc0 }, memory: { 0xc100: [0, 0, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [1, 5, 0] } } },
      { name: 'empty list with an old value left behind', setup: { registers: { A: 5 }, memory: { 0xc100: [0, 5, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [1, 5, 0] } } },
      { name: 'new value', setup: { registers: { A: 7 }, memory: { 0xc100: [2, 4, 9, 0, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [3, 4, 9, 7, 0] } } },
      { name: 'already there, at the front', setup: { registers: { A: 4, B: 9 }, memory: { 0xc100: [2, 4, 9, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [2, 4, 9, 0] } } },
      { name: 'already there', setup: { registers: { A: 9, B: 9 }, memory: { 0xc100: [2, 4, 9, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [2, 4, 9, 0] } } },
      { name: 'full', setup: { registers: { A: 20 }, memory: { 0xc100: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } }, expect: { registers: { B: 1 }, memory: { 0xc100: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } } },
      { name: 'full, but already there', setup: { registers: { A: 8, B: 9 }, memory: { 0xc100: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } }, expect: { registers: { B: 0 }, memory: { 0xc100: [8, 1, 2, 3, 4, 5, 6, 7, 8, 0] } } },
    ],
  },
  {
    id: 'bcd-add',
    title: 'The High Score',
    difficulty: 'advanced',
    category: 'arithmetic',
    description: 'Game scores are often kept as decimal digits, two to a byte, so they can be shown without any division.',
    task: ['HL and DE each hold the address of a decimal number stored two digits per byte, lowest byte first. B holds the number of bytes.', 'Add the number at DE to the number at HL, leaving the result at HL. Do not change the number at DE.'],
    explanation: '1234 is stored as the bytes $34 and $12. A carry out of the last byte is thrown away.',
    starterCode: '        ; HL = total, DE = amount to add, B = bytes\n\n        HALT\n',
    uses: ['bcd', 'carry', 'array-loop', 'flag-rules'],
    hints: [
      { title: 'Hint 1', body: 'Add one byte at a time, lowest first, taking the carry with you.' },
      { title: 'Hint 2', body: 'ADC A,[HL] adds the carry too, and DAA turns the result back into two decimal digits.' },
      { title: 'Hint 3', body: 'Clear the carry once, before the loop. INC of a pair and DEC B leave it alone.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'ADC then DAA for each byte, with the carry passed along.',
        code: `        OR A            ; clear carry before the first byte
next:   LD A,[DE]
        ADC A,[HL]
        DAA
        LD [HL+],A
        INC DE          ; neither INC DE nor DEC B touches the carry
        DEC B
        JR NZ,next
        HALT
`,
      },
    ],
    tests: [
      { name: '089995 + 001238', setup: { registers: { F: 0x10, HL: 0xc100, DE: 0xc200, B: 3 }, memory: { 0xc100: [0x95, 0x99, 0x08, 0], 0xc200: [0x38, 0x12, 0] } }, expect: { memory: { 0xc100: [0x33, 0x12, 0x09, 0], 0xc200: [0x38, 0x12, 0] } } },
      { name: 'one byte', setup: { registers: { HL: 0xc100, DE: 0xc200, B: 1 }, memory: { 0xc100: [0x15, 0x77], 0xc200: [0x27, 0x13] } }, expect: { memory: { 0xc100: [0x42, 0x77] } } },
      { name: 'carry all the way up', setup: { registers: { HL: 0xc100, DE: 0xc200, B: 3 }, memory: { 0xc100: [0x99, 0x99, 0], 0xc200: [0x01, 0, 0] } }, expect: { memory: { 0xc100: [0, 0, 1] } } },
    ],
  },
  {
    id: 'bug-days',
    title: 'Bug Hunt: Days in the Month',
    difficulty: 'intermediate',
    category: 'memory',
    description: 'This program should look up the number of days in a month, in a year that is not a leap year. It gives wrong answers.',
    task: ['A holds a month number from 1 (January) to 12 (December).', 'Fix the program so that A ends up holding the number of days in that month.'],
    explanation: 'A wrong answer from a table can come from the code that reads it or from the table itself. Try every month before you believe a fix.',
    starterCode: `        ; A = month number, 1 to 12
        LD HL,days
        LD E,A
        LD D,0
        ADD HL,DE
        LD A,[HL]       ; A = days in that month
        HALT
days:   DB 31,28,31,30,31,30    ; January to June
        DB 31,31,31,31,30,31    ; July to December
        DB 0
`,
    uses: ['lookup-tables', 'debugging'],
    hints: [
      { title: 'Hint 1', body: 'Work out by hand which byte is read when A is 1.' },
      { title: 'Hint 2', body: 'Fixing the code may not be enough. Compare each entry in the table with a calendar.' },
      {
        title: 'Spoiler: full solution',
        spoiler: true,
        body: 'Month 1 is at offset 0, so subtract 1. September also needs to be 30.',
        code: `        DEC A           ; month 1 is the first entry, at offset 0
        LD HL,days
        LD E,A
        LD D,0
        ADD HL,DE
        LD A,[HL]
        HALT
days:   DB 31,28,31,30,31,30
        DB 31,31,30,31,30,31    ; September has 30
`,
      },
    ],
    tests: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map((days, i) => (
      { name: `month ${i + 1}`, setup: { registers: { A: i + 1, D: 0x5a } }, expect: { registers: { A: days } } }
    )),
  },
]

export default challenges
