import { startWithText, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'print-char',
    title: 'Printing a character',
    module: 'Input and output',
    intro: 'The Game Boy has no print command. Test programs print by sending characters out of the serial port, which is just two hardware registers.',
    content: [
      { type: 'text', text: 'A Game Boy has no text console and no built-in print routine. The hardware is controlled by special bytes in memory called hardware registers, and one pair of them is the serial port, which was designed for the link cable. Programs that need to show text while they are being developed (test ROMs, for example) send it out of the serial port, and an emulator or a debugger shows it. That is what the trainer\'s output box shows.' },
      { type: 'text', text: 'Sending a character takes three steps. Put the character in `A`, store it in the serial data register `rSB` with `LDH [rSB],A`, then start the transfer by storing the value `$81` in the serial control register `rSC`. `LDH` ("load high") is a short instruction for the hardware registers, which all live at addresses `$FF00` and above. Square brackets mean "the memory at this address".' },
      { type: 'text', text: 'Those three steps are the same for every character, so they are written once as a routine called `putc` and the program runs it with `CALL putc`. `CALL` jumps to a routine and `RET` at the end of it comes back to the instruction after the `CALL`. The starter code already contains `putc` after the `HALT`; Module 8 explains how routines work.' },
      { type: 'compare', high: 'print(\'H\')', asm: 'LD A,\'H\'\nCALL putc\nHALT\nputc:   LDH [rSB],A\n        LD A,$81\n        LDH [rSC],A\n        RET' },
      {
        type: 'code',
        code: `        LD A,'H'
        CALL putc       ; prints H
        LD A,'i'
        CALL putc       ; prints i
        HALT

${PUTC}`,
        prints: 'Hi',
        caption: 'Put `putc` after the `HALT` so the program does not run into it by accident.',
      },
      { type: 'tip', text: '`putc` leaves a different value in A (it uses A to hold `$81`), so load the next character into A before each `CALL putc`.' },
    ],
    task: ['Print the text GB on the output (two characters, no spaces).'],
    starterCode: startWithText('CALL putc prints the character in A'),
    hints: hints(
      ['CALL putc prints the character in A.', 'Load each character into A in single quotes, for example LD A,\'G\'.'],
      'Two loads and two calls to putc.',
      `        LD A,'G'
        CALL putc
        LD A,'B'
        CALL putc
        HALT

${PUTC}`,
    ),
    tests: [{ name: 'prints GB', expect: { output: 'GB' } }],
  },
  {
    id: 'print-digit',
    title: 'Printing a digit',
    module: 'Input and output',
    intro: 'A character is a code. The digit characters are the codes that start at \'0\', so adding \'0\' to a number from 0 to 9 gives the character to print.',
    content: [
      { type: 'text', text: '`putc` prints a character, so printing the number 5 as \'5\' is not the same as printing the code 5. The characters for the digits are in order: \'0\' is code 48, \'1\' is 49, and so on up to \'9\'. So to print a number from 0 to 9, add the code for \'0\' to it first.' },
      { type: 'text', text: '`ADD A,\'0\'` adds the code for the character \'0\' to A. Only a single digit works this way. Printing numbers of two or more digits needs a loop, which comes later in the course.' },
      {
        type: 'code',
        code: `        LD A,7
        ADD A,'0'       ; 7 becomes the character '7'
        CALL putc       ; prints 7
        HALT

${PUTC}`,
        prints: '7',
      },
      { type: 'tip', text: 'If you forget the `ADD A,\'0\'` you print the control code with that number, which the trainer shows as `?`.' },
    ],
    task: ['Register C holds a number from 0 to 9. Print it as a digit.'],
    starterCode: startWithText('C holds a number from 0 to 9'),
    hints: hints(
      ['Copy C into A, then turn the number into a character.', 'ADD A,\'0\' turns 0 to 9 into the characters \'0\' to \'9\'.'],
      'Copy C to A, add \'0\' and print.',
      `        LD A,C          ; the number
        ADD A,'0'       ; make it a character
        CALL putc
        HALT

${PUTC}`,
    ),
    tests: [
      { name: 'C = 4', setup: { registers: { C: 4 } }, expect: { output: '4' } },
      { name: 'C = 0', setup: { registers: { C: 0 } }, expect: { output: '0' } },
      { name: 'C = 9', setup: { registers: { C: 9 } }, expect: { output: '9' } },
    ],
  },
  {
    id: 'newlines',
    title: 'Building up output',
    module: 'Input and output',
    intro: 'Character 10 starts a new line, so a program can print several lines of results.',
    content: [
      { type: 'text', text: 'Print character code 10 with `putc` and the output moves to the start of the next line. Together with characters and digits you can build up readable output a piece at a time: text, then a digit, then a new line.' },
      {
        type: 'code',
        code: `        LD A,'1'
        CALL putc
        LD A,10
        CALL putc       ; new line
        LD A,'2'
        CALL putc
        HALT

${PUTC}`,
        prints: '1\n2',
      },
      { type: 'tip', text: 'The trainer ignores blank space at the very end of the output when it checks your answer, but newlines in the middle matter.' },
    ],
    task: ['Print the letters OK on the first line.', 'Then print the digit held in register C (a number from 0 to 9) on the second line.'],
    starterCode: startWithText('C holds a number from 0 to 9'),
    hints: hints(
      ['Print O, then K with putc. Then print character 10 to start the next line.', 'putc changes A but not C, so C is still there when you need it.'],
      'Text, newline, then the digit.',
      `        LD A,'O'
        CALL putc
        LD A,'K'
        CALL putc
        LD A,10
        CALL putc       ; new line
        LD A,C
        ADD A,'0'
        CALL putc
        HALT

${PUTC}`,
    ),
    tests: [
      { name: 'C = 3', setup: { registers: { C: 3 } }, expect: { output: 'OK\n3' } },
      { name: 'C = 8', setup: { registers: { C: 8 } }, expect: { output: 'OK\n8' } },
    ],
  },
]
