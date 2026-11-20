// Content for the Cheat sheet page. Every instruction listed here is supported by the
// built-in assembler (docs/assembler.md), and every example is assembled and run by
// src/data/cheatsheet.test.js, so the page cannot drift from what the trainer accepts.

export const REGISTERS = [
      ['A', 'Accumulator. Most arithmetic and logic works on A.'],
      ['B C D E H L', '8-bit general registers.'],
      ['BC DE HL', 'The same registers as 16-bit pairs. HL is the usual memory pointer.'],
      ['AF', 'A plus the flags. Only used with PUSH and POP.'],
      ['SP', 'Stack pointer (starts at $FFFE, the top of high RAM, and grows downwards).'],
      ['[HL]', 'The byte in memory at the address held in HL.'],
    ]

export const FLAGS = [
      ['Z', 'Zero. Set when the result was 0 (or a CP found the values equal).'],
      ['C', 'Carry. Set on unsigned overflow or borrow (after CP: A < operand).'],
      ['N, H', 'Subtract and half-carry. Only DAA uses them; jumps cannot test them.'],
    ]

export const CONDITIONS = [
      ['NZ / Z', 'Zero flag clear / set.'],
      ['NC / C', 'Carry flag clear / set.'],
    ]

export const MEMORY_MAP = [
      ['$0000-$7FFF', 'Cartridge ROM: your code and constant data. Read-only.'],
      ['$8000-$9FFF', 'Video RAM: tile data and the background maps.'],
      ['$C000-$DFFF', 'Work RAM (WRAM): your variables.'],
      ['$FE00-$FE9F', 'Sprite attributes (OAM).'],
      ['$FF00-$FF7F', 'Hardware registers (I/O).'],
      ['$FF80-$FFFE', 'High RAM (HRAM), reached with the short LDH instruction.'],
      ['$FFFF', 'Interrupt enable register (rIE).'],
    ]

export const HARDWARE_REGISTERS = [
      ['rSB  $FF01', 'Serial data. Put the character to send here.'],
      ['rSC  $FF02', 'Serial control. Write $81 to send rSB (this is how the trainer prints).'],
      ['rP1  $FF00', 'Joypad.'],
      ['rLCDC  $FF40', 'LCD control: turn the screen and its layers on or off.'],
      ['rSCY rSCX  $FF42-3', 'Background scroll.'],
      ['rLY  $FF44', 'Line being drawn (0-153; 144 and up is vertical blank). Read-only.'],
      ['rSTAT rLYC  $FF41, $FF45', 'Screen status (mode in bits 1-0) and the line to compare LY with. rSTAT bit 6 interrupts when LY = rLYC.'],
      ['rBGP rOBP0 rOBP1  $FF47-9', 'Palettes: colour 0 in bits 1-0 ... colour 3 in bits 7-6, each a shade 0 (light) to 3 (dark).'],
      ['rWY rWX  $FF4A-B', 'Window top line, and its left edge plus 7. Turn it on with rLCDC bit 5.'],
      ['rDMA  $FF46', 'Write a page number to copy 160 bytes from there to sprite memory. Run it from high RAM.'],
      ['rDIV rTIMA rTMA rTAC', 'Timer registers ($FF04-$FF07).'],
      ['rIF  $FF0F', 'Interrupt flags.'],
      ['rIE  $FFFF', 'Interrupt enable.'],
    ]

// Each group: title, rows of [instruction, meaning].
export const MNEMONICS = [
  {
    title: 'Load and store',
    rows: [
      ['LD r,r\'', 'Copy one register into another.'],
      ['LD r,n', 'Load a constant into a register.'],
      ['LD rr,nn', 'Load a 16-bit constant or address into BC, DE, HL or SP.'],
      ['LD r,[HL]', 'Read the byte at the address in HL.'],
      ['LD [HL],r / LD [HL],n', 'Write a register or constant to the address in HL.'],
      ['LD A,[BC] / LD A,[DE]', 'Read the byte at the address in BC or DE into A.'],
      ['LD [BC],A / LD [DE],A', 'Write A to the address in BC or DE.'],
      ['LD A,[nn] / LD [nn],A', 'Read or write A at a fixed address or label. Only A can do this.'],
      ['LD A,[HL+] / LD [HL+],A', 'Read or write A at HL, then add 1 to HL. Also written LDI. Walks an array.'],
      ['LD A,[HL-] / LD [HL-],A', 'The same, then subtract 1 from HL. Also written LDD.'],
      ['LDH A,[n] / LDH [n],A', 'Read or write A at $FF00 + n: the hardware registers and high RAM. Write n as $FF40 or 0x40. Shorter and faster than LD A,[nn].'],
      ['LDH A,[C] / LDH [C],A', 'The same, with the low byte of the address in C ($FF00 + C).'],
      ['LD [nn],SP', 'Store the stack pointer (16 bits, low byte first) at an address.'],
      ['LD SP,HL', 'Point the stack at the address in HL.'],
      ['LD HL,SP+e', 'HL = SP + a signed byte (-128 to 127). Clears Z and N.'],
    ],
  },
  {
    title: 'Stack',
    rows: [
      ['PUSH rr', 'Save BC, DE, HL or AF on the stack.'],
      ['POP rr', 'Restore BC, DE, HL or AF from the stack (last in, first out).'],
      ['ADD SP,e', 'Add a signed byte (-128 to 127) to SP.'],
    ],
  },
  {
    title: '8-bit arithmetic',
    rows: [
      ['ADD A,x', 'A = A + x. x is a register, a constant or [HL].'],
      ['ADC A,x', 'A = A + x + carry. Chains additions across bytes.'],
      ['SUB x', 'A = A - x.'],
      ['SBC A,x', 'A = A - x - carry. Chains subtractions across bytes.'],
      ['CP x', 'Compare: do A - x, set flags, throw the result away. A is unchanged.'],
      ['INC r / DEC r', 'Add or subtract 1 (also on [HL]). Carry is not affected. Z is set when the result is 0.'],
      ['DAA', 'Fix A after adding or subtracting two BCD (one digit per nibble) numbers.'],
    ],
  },
  {
    title: '16-bit arithmetic',
    rows: [
      ['ADD HL,rr', 'HL = HL + BC, DE, HL or SP. Changes C, H and N; Z is left alone.'],
      ['INC rr / DEC rr', 'Add or subtract 1 on a 16-bit pair. No flags change, so test BC for zero with LD A,B then OR C.'],
      ['ADD SP,e', 'Add a signed byte to SP.'],
    ],
  },
  {
    title: 'Logic and bits',
    rows: [
      ['AND x / OR x / XOR x', 'Bitwise AND, OR, exclusive OR with A. XOR A clears A; OR A tests A for zero and clears carry.'],
      ['CPL', 'Flip every bit of A. With INC A it negates a number (there is no NEG).'],
      ['SCF / CCF', 'Set carry / flip carry.'],
      ['BIT b,r', 'Test bit b (0-7). Z is set when the bit is 0.'],
      ['SET b,r / RES b,r', 'Set the bit to 1 / clear it to 0.'],
      ['SWAP r', 'Exchange the high four bits and the low four bits of r.'],
    ],
  },
  {
    title: 'Shifts and rotates',
    rows: [
      ['SLA r', 'Shift left, 0 enters on the right. Multiplies by 2.'],
      ['SRL r', 'Shift right, 0 enters on the left. Unsigned divide by 2.'],
      ['SRA r', 'Shift right keeping the sign bit. Signed divide by 2.'],
      ['RL r / RR r', 'Rotate left / right through the carry flag.'],
      ['RLC r / RRC r', 'Rotate left / right; the bit that falls off also goes into carry.'],
      ['RLA RRA RLCA RRCA', 'Short, faster versions of the above for A. They always clear Z.'],
    ],
  },
  {
    title: 'Jumps, calls and loops',
    rows: [
      ['JP nn / JP cc,nn', 'Jump to an address, optionally if a condition holds. Reaches anywhere.'],
      ['JP HL', 'Jump to the address held in HL.'],
      ['JR e / JR cc,e', 'Relative jump, within about 128 bytes. cc is NZ, Z, NC or C. Smaller than JP.'],
      ['CALL nn / CALL cc,nn', 'Call a subroutine (pushes the return address).'],
      ['RET / RET cc', 'Return from a subroutine, optionally if a condition holds.'],
      ['RETI', 'Return from an interrupt handler and enable interrupts again.'],
      ['RST n', 'One-byte call to address 0, 8, 16 ... 56 (the restart vectors at the start of ROM).'],
    ],
  },
  {
    title: 'CPU control',
    rows: [
      ['NOP / HALT', 'Do nothing / stop the program. Always end with HALT.'],
      ['STOP', 'Stop the CPU and screen until a button is pressed. Ends the program here.'],
      ['DI / EI', 'Disable / enable interrupts (EI takes effect after the next instruction). Vertical-blank and timer interrupts run the handler at $40 / $50; end it with RETI.'],
    ],
  },
  {
    title: 'Assembler directives',
    rows: [
      ['SECTION "name",ROM0', 'Code and constant data in the cartridge. Optional: your code starts at $0150 after the header the trainer supplies.'],
      ['SECTION "name",WRAM0', 'Work RAM at $C000. Only DS can go here, because RAM starts empty.'],
      ['SECTION "name",HRAM', 'High RAM at $FF80, for LDH.'],
      ['DEF label EQU expr', 'Name a constant.'],
      ['DB / DW', 'Store bytes (including "text") / 16-bit words (low byte first) in ROM.'],
      ['DS n[,fill]', 'Reserve n bytes (zero or the fill value in ROM; unspecified in RAM).'],
      ['@', 'The address of the current line, usable in expressions.'],
    ],
  },
  {
    title: 'Missing from the Z80',
    rows: [
      ['DJNZ', 'Use DEC B then JR NZ,label.'],
      ['LDIR / LDDR / CPIR', 'Write the loop with LD A,[HL+] and LD [DE],A (copy) or CP [HL] (search).'],
      ['NEG', 'Use CPL then INC A.'],
      ['EXX / EX AF,AF\' / EX DE,HL', 'Use PUSH and POP, or copy the halves with LD.'],
      ['IX / IY', 'Use HL, or label + offset for fixed records.'],
      ['IN / OUT', 'Hardware is reached with LDH and LD [nn],A.'],
      ['ADC HL,rr / SBC HL,rr', 'Chain ADC / SBC on A, a byte at a time.'],
      ['LD HL,[nn] / LD [nn],HL', 'Load or store the two bytes through A.'],
      ['Sign and parity conditions', 'Only NZ, Z, NC and C exist.'],
    ],
  },
]

// Each paradigm: id, title, blurb, code. Programs are complete and end in HALT.
export const PARADIGMS = [
  {
    id: 'counted-loop',
    title: 'Counting down with DEC and JR NZ',
    blurb: 'Put the repeat count in B. DEC sets the Zero flag when B reaches 0, so JR NZ loops until then and the body runs exactly B times (B counts down 5, 4, 3, 2, 1). The Game Boy has no DJNZ.',
    code: `        LD B,5          ; repeat 5 times
loop:   LD A,B
        ADD A,'0'       ; digit to character
        CALL putc       ; body: print the counter (putc keeps B)
        DEC B           ; B = B - 1, Z set when B reaches 0
        JR NZ,loop      ; repeat while B is not 0
        HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'count-up',
    title: 'Counting up to a limit',
    blurb: 'Use INC with CP and a conditional jump when you need the counter to go upwards or to stop at a value other than zero.',
    code: `        LD D,1          ; counter starts at 1 (putc changes A, so keep it in D)
loop:   LD A,D
        ADD A,'0'
        CALL putc       ; print the counter
        INC D
        LD A,D
        CP 6            ; reached 6?
        JR NZ,loop      ; no: go round again
        HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'while',
    title: 'While loop (test first)',
    blurb: 'Test at the top and jump out when the test fails, so the body may run zero times. OR A tests A for zero without changing it.',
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

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'nested',
    title: 'Nested loops',
    blurb: 'Each loop needs its own counter register, and the inner counter is reset at the top of every outer pass.',
    code: `        LD C,3          ; 3 rows
row:    LD B,4          ; 4 stars in each row
col:    LD A,'*'
        CALL putc
        DEC B
        JR NZ,col       ; inner loop
        LD A,10
        CALL putc       ; end of the row
        DEC C
        JR NZ,row       ; outer loop
        HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'loop-16',
    title: '16-bit loop counter',
    blurb: 'DEC BC does not set the Zero flag, so test both halves: LD A,B then OR C is zero only when BC is zero. Use it for loops longer than 255.',
    code: `        LD HL,0         ; total
        LD DE,3         ; amount to add each time
        LD BC,100       ; repeat 100 times
loop:   ADD HL,DE
        DEC BC
        LD A,B
        OR C            ; zero only when both B and C are zero
        JR NZ,loop
        HALT            ; HL = 300`,
  },
  {
    id: 'if-else',
    title: 'If / else',
    blurb: 'CP sets Carry when A is less than the operand. Jump to the then branch on C, and end the else branch with a JR over it.',
    code: `        LD A,20
        CP 50           ; compare with 50
        JR C,small      ; carry set: A < 50
        LD A,'B'        ; else: big
        JR show
small:  LD A,'L'        ; then: little
show:   CALL putc       ; prints L
        HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'equal',
    title: 'Test for equal / zero',
    blurb: 'CP sets Zero when A equals the operand. Jump over the body when it does not.',
    code: `        LD A,5
        CP 5            ; is A equal to 5?
        JR NZ,skip      ; no: jump over the body
        LD A,'='
        CALL putc       ; the body: prints =
skip:   HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'max',
    title: 'Maximum of two values',
    blurb: 'CP B then NC means A >= B, so A is already the larger. Otherwise copy B into A.',
    code: `        LD A,4
        LD B,9
        CP B            ; A - B: carry if A < B
        JR NC,show      ; A >= B: A is the maximum
        LD A,B          ; otherwise B is
show:   ADD A,'0'
        CALL putc       ; prints 9
        HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'bit-test',
    title: 'Testing a bit',
    blurb: 'BIT b,r sets Zero when the bit is 0. Bit 7 is set exactly when a signed number is negative.',
    code: `        LD A,%10000000
        BIT 7,A         ; Z set if bit 7 is 0
        JR Z,clear
        LD A,'1'
        JR show
clear:  LD A,'0'
show:   CALL putc       ; prints 1
        HALT

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'array',
    title: 'Looping over a zero-terminated array',
    blurb: 'LD A,[HL+] reads an element and steps HL on. A 0 byte at the end marks the end of the data, so no counter is needed. Here the loop adds up 1, 2, 3, 2.',
    code: `        LD HL,list
        LD D,0          ; running total
next:   LD A,[HL+]      ; read, then move on
        OR A            ; is it the 0 terminator?
        JR Z,done
        ADD A,D
        LD D,A
        JR next
done:   LD A,D
        ADD A,'0'
        CALL putc       ; prints 8
        HALT
list:   DB 1,2,3,2,0

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'string',
    title: 'Printing a zero-terminated string',
    blurb: 'The same loop prints text: read a character, stop at 0, print it, repeat.',
    code: `        LD HL,msg
next:   LD A,[HL+]
        OR A
        JR Z,done
        CALL putc
        JR next
done:   HALT
msg:    DB "Hello",0

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'subroutine',
    title: 'Subroutines',
    blurb: 'CALL runs a routine and RET comes back. Agree which registers carry the input and the answer, and say so in a comment.',
    code: `        LD A,3
        CALL double     ; A = 3 * 2
        ADD A,'0'
        CALL putc       ; prints 6
        HALT

; double: A = A * 2
double: ADD A,A
        RET

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'stack',
    title: 'Saving registers with the stack',
    blurb: 'PUSH saves a register pair on the stack and POP restores it. Pop in the reverse order you pushed.',
    code: `        LD BC,$0509
        PUSH BC         ; save it
        LD BC,0         ; BC is free for something else
        POP BC          ; BC is $0509 again
        HALT`,
  },
  {
    id: 'copy',
    title: 'Copying memory with a loop',
    blurb: 'There is no LDIR. Read with [HL+], write with [DE], step DE and count. Constant data lives in ROM; the copy goes to work RAM.',
    code: `        LD HL,src
        LD DE,dst
        LD B,3          ; bytes to copy
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD A,[dst]
        CALL putc       ; prints H
        HALT
src:    DB "Hi!"


; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET

SECTION "vars", WRAM0
dst:    DS 3`,
  },
  {
    id: 'multiply',
    title: 'Multiplying',
    blurb: 'There is no multiply instruction. Add the number to a total as many times as the multiplier says (here 6 x 7).',
    code: `        LD A,0          ; total
        LD B,7          ; multiplier
loop:   ADD A,6         ; multiplicand
        DEC B
        JR NZ,loop
        HALT            ; A = 42`,
  },
  {
    id: 'search',
    title: 'Searching a block',
    blurb: 'CP [HL] compares A with the byte HL points at without changing A. Stop at the first match or when the count runs out.',
    code: `        LD HL,data
        LD B,5          ; look at up to 5 bytes
        LD A,30
loop:   CP [HL]
        JR Z,found
        INC HL
        DEC B
        JR NZ,loop
        LD A,'N'
        JR show
found:  LD A,'Y'
show:   CALL putc       ; prints Y
        HALT
data:   DB 10,20,30,40,50

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'record',
    title: 'Records with label arithmetic',
    blurb: 'A field of a record is label + offset, worked out by the assembler. There is no IX on the Game Boy.',
    code: `DEF HEALTH  EQU 0
DEF AMMO    EQU 1
DEF SCORE   EQU 2
        LD A,[player+SCORE]
        ADD A,'0'
        CALL putc       ; prints 7
        HALT
player: DB 3,5,7        ; health, ammo, score

; putc: sends the character in A to the output (A is overwritten)
putc:   LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET`,
  },
  {
    id: 'bcd',
    title: 'Decimal (BCD) addition',
    blurb: 'Keep one decimal digit per nibble, add, then DAA straight afterwards to fix the result.',
    code: `        LD A,$19
        ADD A,$28       ; binary result $41
        DAA             ; adjusted to $47
        HALT`,
  },
  {
    id: 'vblank',
    title: 'Waiting for vertical blank',
    blurb: 'LY ($FF44, rLY) is the screen line being drawn. Lines 144 to 153 are vertical blank, the safe time to change video memory. In the trainer LY moves on one line each time it is read, so this loop always ends.',
    code: `wait:   LDH A,[rLY]
        CP 144          ; below line 144 means still drawing
        JR C,wait
        HALT            ; A = 144`,
  },
  {
    id: 'tile-load',
    title: 'Loading a tile and showing it',
    blurb: 'Video memory can only be written in vertical blank or with the LCD off. Copy the tile data to $8000 + 16 x its number, put the number in the map at $9800 + y x 32 + x, set the palette and switch the LCD back on.',
    code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank
        XOR A
        LDH [rLCDC],A   ; LCD off
        LD HL,tile
        LD DE,$8010     ; tile 1
        LD B,16
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        LD A,1
        LD [$9800],A    ; map position (0, 0)
        LD A,$E4
        LDH [rBGP],A    ; palette: colours 0-3 light to dark
        LD A,$91
        LDH [rLCDC],A   ; LCD, tiles at $8000, background on
        HALT
tile:   DB $FF,$FF,$81,$81,$81,$81,$81,$81
        DB $81,$81,$81,$81,$81,$81,$FF,$FF`,
  },
  {
    id: 'text-tiles',
    title: 'Text on the background',
    blurb: 'A font is a set of tiles; a message is a row of tile numbers in the map. Here tile 1 is the only glyph and the message repeats it along the second row.',
    code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait
        LD HL,message
        LD DE,$9822     ; row 1, column 2 of the map
        LD B,4
copy:   LD A,[HL+]
        LD [DE],A
        INC DE
        DEC B
        JR NZ,copy
        HALT
message: DB 1,1,1,1     ; tile numbers`,
  },
  {
    id: 'sprite',
    title: 'A sprite',
    blurb: 'A sprite is four bytes at $FE00: Y + 16, X + 8, tile and flags. Set them in vertical blank and turn sprites on with rLCDC bit 1.',
    code: `wait:   LDH A,[rLY]
        CP 144
        JR C,wait
        LD HL,$FE00
        LD A,80         ; y 64 + 16
        LD [HL+],A
        LD A,48         ; x 40 + 8
        LD [HL+],A
        LD A,1          ; tile 1
        LD [HL+],A
        XOR A           ; no flags
        LD [HL],A
        LD A,$93        ; LCD, background and sprites on
        LDH [rLCDC],A
        HALT`,
  },
  {
    id: 'joypad',
    title: 'Reading the directional pad',
    blurb: 'Write $20 to rP1 to select the directional pad ($10 selects the buttons), read it back, and test the low four bits: a 0 means held. Right is bit 0, Left bit 1, Up bit 2, Down bit 3.',
    code: `        LD B,0
        LD A,$20
        LDH [rP1],A     ; select the directional pad
        LDH A,[rP1]
        BIT 1,A         ; Left?
        JR NZ,done
        LD B,1          ; held
done:   HALT`,
  },
  {
    id: 'frame-loop',
    title: 'A frame loop',
    blurb: 'Wait for vertical blank to start, do the frame\'s work, then wait for it to end, so each pass is exactly one screen frame. Here the background scrolls two pixels a frame for four frames.',
    code: `        LD B,4
frame:
wait:   LDH A,[rLY]
        CP 144
        JR C,wait       ; vertical blank has begun
        LDH A,[rSCX]
        ADD A,2
        LDH [rSCX],A    ; the frame's work
leave:  LDH A,[rLY]
        CP 144
        JR NC,leave     ; vertical blank is over
        DEC B
        JR NZ,frame
        HALT`,
  },
  {
    id: 'vblank-irq',
    title: 'The vertical-blank interrupt',
    blurb: 'Enable the interrupt in rIE, clear rIF, EI, and put a JP at the vector ($40 for vertical blank, $48 STAT, $50 timer, $58 serial, $60 joypad). The handler saves what it changes and ends with RETI.',
    code: `SECTION "vblank vector", ROM0[$40]
        JP handler

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A     ; clear the leftover flag
        LDH [hFrames],A
        LD A,1
        LDH [rIE],A     ; vertical blank wanted
        EI
wait:   LDH A,[hFrames]
        CP 3
        JR NZ,wait
        DI
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

handler:
        PUSH AF
        LDH A,[hFrames]
        INC A
        LDH [hFrames],A
        POP AF
        RETI

SECTION "fast", HRAM
hFrames: DS 1`,
  },
  {
    id: 'timer-irq',
    title: 'The timer interrupt',
    blurb: 'rTAC bit 2 turns the timer on and bits 1-0 pick the speed (00: 4096 Hz, 01: 262144 Hz, 10: 65536 Hz, 11: 16384 Hz). rTIMA counts up, reloads from rTMA and raises the interrupt at the $50 vector when it wraps.',
    code: `SECTION "timer vector", ROM0[$50]
        JP handler

SECTION "main", ROM0[$150]
        XOR A
        LDH [rIF],A
        LDH [hCount],A
        LDH [rTMA],A    ; reload with 0: an interrupt every 256 counts
        LD A,%00000110
        LDH [rTAC],A    ; on, 65536 Hz
        LD A,%00000100
        LDH [rIE],A     ; timer interrupt on
        EI
wait:   LDH A,[hCount]
        CP 2
        JR NZ,wait
        DI
        XOR A
        LDH [rIE],A     ; nothing enabled, so HALT sleeps for good
        HALT

handler:
        PUSH AF
        LDH A,[hCount]
        INC A
        LDH [hCount],A
        POP AF
        RETI

SECTION "fast", HRAM
hCount: DS 1`,
  },
]
