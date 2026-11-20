import { hex } from '../../sm83/format.js'

// Small helpers so the lesson files stay readable.

export const START = '        ; your code here\n\n        HALT\n'

// Starter code with a comment saying what the registers hold.
export const startWith = (...comments) => `${comments.map((c) => `        ; ${c}\n`).join('')}\n        HALT\n`

// The routine every printing program needs: it sends the character in A over the serial port, the way
// Game Boy test ROMs print. Write the character to SB (rSB), then 0x81 to SC (rSC) to start the transfer.
export const PUTC = `; sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`

// Starter code for a task that prints: your code, HALT, then the putc routine from the Printing lesson.
export const startWithText = (...comments) => `${comments.map((c) => `        ; ${c}\n`).join('')}\n        HALT\n\n${PUTC}\n`

// Hints "Hint 1", "Hint 2", ... followed by the closing spoiler with the full solution.
export function hints(pointers, spoilerBody, code) {
  return [
    ...pointers.map((body, i) => ({ title: `Hint ${i + 1}`, body })),
    { title: 'Spoiler: full solution', spoiler: true, body: spoilerBody, code: `${code}\n` },
  ]
}

// A routine for challenges that print numbers: prints A (0 to 255) in decimal with no leading zeros.
// It preserves BC, DE and HL and overwrites A. It is the digit routine from the decimal-printing lesson,
// with a flag in E that skips leading zeros.
export const PRINT_NUM = `; print_num: prints A (0-255) in decimal, no leading zeros. Preserves BC, DE, HL.
print_num:
        PUSH BC
        PUSH DE
        LD E,0          ; E = 1 once a digit has been printed
        LD B,100
        CALL pn_digit
        LD B,10
        CALL pn_digit
        ADD A,'0'       ; the units digit is always printed
        CALL putc
        POP DE
        POP BC
        RET

; pn_digit: prints A / B as a digit unless it is a leading zero; the remainder stays in A
pn_digit:
        LD C,0
pn_sub: CP B
        JR C,pn_done
        SUB B
        INC C
        JR pn_sub
pn_done:
        LD D,A          ; save the remainder
        LD A,C
        OR E            ; non-zero if this digit is, or one was already printed
        JR Z,pn_skip
        LD E,1
        LD A,C
        ADD A,'0'
        CALL putc
pn_skip:
        LD A,D
        RET`

// The 16 bytes of a tile: a square outline in the darkest colour. Used by several lessons.
export const BOX = [0xff, 0xff, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0xff, 0xff]

// Bytes as lines of `DB` (eight to a line), for data blocks inside worked examples.
export const db = (bytes) => bytes.reduce((lines, b, i) => {
  if (i % 8 === 0) lines.push([])
  lines[lines.length - 1].push(hex(b, 2, '$'))
  return lines
}, []).map((row) => `        DB ${row.join(',')}`).join('\n')
