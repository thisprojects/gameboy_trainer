import { startWithText, hints, PUTC } from './helpers.js'

const withPutc = (code) => `${code}\n\n${PUTC}`

export default [
  {
    id: 'print-char',
    title: 'Printing a character',
    module: 'Seeing results',
    intro: 'The serial port can send a character to the output box.',
    content: [
      { type: 'text', text: 'A Game Boy has no print routine of its own. Test programs send characters out of the serial port, and the trainer shows them. `LDH` ("load high") writes to the hardware at `$FF00` and above.' },
      { type: 'text', text: 'The routine `putc` does the sending, and is in your starter code. `CALL` ("call") runs it, and `RET` ("return") at its end comes back.' },
      { type: 'text', text: '1. Put a character in A, such as `LD A,\'H\'`.\n2. Print it with `CALL putc`.\n3. For a new line, load A with 10 and use `CALL putc`.' },
      {
        type: 'code',
        code: withPutc(`        LD A,'H'
        CALL putc
        LD A,10
        CALL putc       ; new line
        LD A,'i'
        CALL putc
        HALT`),
        prints: 'H\ni',
      },
      { type: 'tip', text: '`putc` changes A, so load A again before each call. Inside it, `rSB` is the byte to send and `rSC` starts the sending.' },
    ],
    task: ['Print `OK` on the first line.', 'Print `GO` on the second line.'],
    starterCode: startWithText('CALL putc prints the character in A (10 = new line)'),
    hints: hints(
      ['Each character needs its own load and call.', 'Print character 10 between the two words.'],
      'Five characters, counting the new line.',
      withPutc(`        LD A,'O'
        CALL putc
        LD A,'K'
        CALL putc
        LD A,10
        CALL putc       ; new line
        LD A,'G'
        CALL putc
        LD A,'O'
        CALL putc
        HALT`),
    ),
    tests: [{ name: 'OK then GO', expect: { output: 'OK\nGO' } }],
  },
  {
    id: 'print-digit',
    title: 'Printing a digit',
    module: 'Seeing results',
    intro: 'Add the code for `0` to a number to get its digit character.',
    content: [
      { type: 'text', text: '`putc` prints characters. The number 5 and the character `\'5\'` are different bytes. The digit characters are in order, so `\'0\'` plus 5 is `\'5\'`.' },
      { type: 'text', text: '1. Put a number from 0 to 9 in A.\n2. Add `\'0\'` with `ADD A,\'0\'`.\n3. Print it with `CALL putc`.' },
      {
        type: 'code',
        code: withPutc(`        LD A,7
        ADD A,'0'       ; 7 becomes the character '7'
        CALL putc       ; prints 7
        HALT`),
        prints: '7',
      },
      { type: 'tip', text: 'This works for one digit only. Numbers with more digits are covered in the subroutine lessons.' },
    ],
    task: ['Register C holds a number from 0 to 9.', 'Print it as a digit.'],
    starterCode: startWithText('C holds a number from 0 to 9'),
    hints: hints(
      ['Copy C into A first.', 'Add the code for the character 0 before printing.'],
      'Copy, convert, print.',
      withPutc(`        LD A,C          ; the number
        ADD A,'0'       ; make it a character
        CALL putc
        HALT`),
    ),
    tests: [4, 0, 9].map((c) => ({ name: `C = ${c}`, setup: { registers: { C: c } }, expect: { output: String(c) } })),
  },
]
