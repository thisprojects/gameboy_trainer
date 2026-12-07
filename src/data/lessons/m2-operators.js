import { START, startWith, hints } from './helpers.js'

export default [
  {
    id: 'adding',
    title: 'Adding numbers',
    module: 'Arithmetic and bits',
    intro: 'Arithmetic is done in the accumulator, register A, with `ADD`.',
    content: [
      { type: 'text', text: 'Most arithmetic works on register A, the accumulator. `ADD A,x` adds `x` to A and leaves the answer in A. The `x` can be another register or a plain number.' },
      { type: 'compare', high: 'a = a + b', asm: 'ADD A,B' },
      {
        type: 'code',
        code: `        LD A,20
        LD B,22
        ADD A,B         ; A = 20 + 22 = 42
        ADD A,8         ; A = 42 + 8 = 50
        HALT`,
      },
      { type: 'tip', text: 'A is both an input and the place the answer lands, so the old value of A is gone after an ADD. Copy it elsewhere first if you still need it.' },
    ],
    task: ['Registers A and B hold numbers. Add B to A, then add 10 more.', 'Leave the total in A. You may assume it is no more than 255.'],
    starterCode: startWith('A and B contain numbers'),
    hints: hints(
      ['ADD A,B adds B to A.', 'A second ADD can add a plain number.'],
      'One ADD with a register, one with a number.',
      `        ADD A,B         ; A = A + B
        ADD A,10        ; A = A + 10
        HALT`,
    ),
    tests: [
      { name: '3 + 4 + 10', setup: { registers: { A: 3, B: 4 } }, expect: { registers: { A: 17 } } },
      { name: '100 + 55 + 10', setup: { registers: { A: 100, B: 55 } }, expect: { registers: { A: 165 } } },
      { name: '0 + 0 + 10', setup: { registers: { A: 0, B: 0 } }, expect: { registers: { A: 10 } } },
    ],
  },
  {
    id: 'subtracting',
    title: 'Subtracting numbers',
    module: 'Arithmetic and bits',
    intro: '`SUB` takes a value away from A.',
    content: [
      { type: 'text', text: 'Subtraction also works on A. `SUB x` takes `x` away from A. Unlike ADD there is no `A,` in front: the accumulator is understood.' },
      { type: 'compare', high: 'a = a - b', asm: 'SUB B' },
      {
        type: 'code',
        code: `        LD A,50
        LD B,8
        SUB B           ; A = 50 - 8 = 42
        SUB 2           ; A = 42 - 2 = 40
        HALT`,
      },
      { type: 'tip', text: 'The order matters: `SUB B` means A minus B, never B minus A. If the answer would be below zero, the byte wraps around to the top of the range.' },
    ],
    task: ['Subtract B from A, then subtract 1 more, leaving the answer in A.', 'A is always at least B + 1.'],
    starterCode: startWith('A and B contain numbers, A > B'),
    hints: hints(
      ['SUB B subtracts register B from A.', 'A second SUB takes away the extra 1.'],
      'One SUB with a register and one with a number.',
      `        SUB B           ; A = A - B
        SUB 1           ; A = A - 1
        HALT`,
    ),
    tests: [
      { name: '10 - 3 - 1', setup: { registers: { A: 10, B: 3 } }, expect: { registers: { A: 6 } } },
      { name: '50 - 49 - 1', setup: { registers: { A: 50, B: 49 } }, expect: { registers: { A: 0 } } },
      { name: '200 - 100 - 1', setup: { registers: { A: 200, B: 100 } }, expect: { registers: { A: 99 } } },
    ],
  },
  {
    id: 'inc-dec',
    title: 'Adding and taking away one',
    module: 'Arithmetic and bits',
    intro: '`INC` and `DEC` add or take away exactly one, on any register.',
    content: [
      { type: 'text', text: 'Adding or removing one is so common that it has its own instructions. Unlike ADD and SUB they work on any register, not just A, and they change the register in place.' },
      { type: 'compare', high: 'b = b + 1\nb = b - 1', asm: 'INC B\nDEC B' },
      {
        type: 'code',
        code: `        LD B,5
        INC B           ; B = 6
        INC B           ; B = 7
        DEC B           ; B = 6
        HALT`,
      },
      { type: 'tip', text: 'INC and DEC change the register itself, so copy it first (with LD) if you need the original value as well.' },
    ],
    task: ['Register B holds a number from 1 to 254.', 'Put B + 1 into register C and B - 1 into register D.', 'Register B must keep its original value.'],
    starterCode: startWith('B contains a number from 1 to 254'),
    hints: hints(
      ['INC and DEC change the register in place, so copy B first.', 'Copy B into C and into D, then change the copies.'],
      'Copy first, then adjust each copy.',
      `        LD C,B
        INC C           ; C = B + 1
        LD D,B
        DEC D           ; D = B - 1
        HALT`,
    ),
    tests: [
      { name: 'B = 5', setup: { registers: { B: 5 } }, expect: { registers: { B: 5, C: 6, D: 4 } } },
      { name: 'B = 100', setup: { registers: { B: 100 } }, expect: { registers: { B: 100, C: 101, D: 99 } } },
    ],
  },
  {
    id: 'wraparound',
    title: 'Bytes, wraparound and negative numbers',
    module: 'Arithmetic and bits',
    intro: 'A byte has 256 possible values. The processor treats exactly half of them as non-negative numbers (0 to 127) and the other half as negative numbers (-128 to -1).',
    content: [
      { type: 'text', text: 'The processor can read a byte in two ways. As unsigned numbers they mean 0 to 255. As signed numbers they are divided exactly in half: 128 values for zero and the positive numbers (0 to 127), and 128 values for the negative numbers (-128 to -1).' },
      { type: 'text', text: 'Think of the 256 values as a circle, like a clock face. Start at 0 and count up to 127: those are the positive numbers. One more step and you land on 128, which signed arithmetic reads as -128, the most negative number. Keep counting up through 129, 130 ... 254, 255 and the signed meaning climbs from -127 back towards -1. One more step after 255 and you are back at 0.' },
      { type: 'text', text: 'That last step is called wraparound, like a car odometer rolling over. It is normal behaviour, not an error.' },
      {
        type: 'table',
        head: ['Written as', 'Same byte as', 'Meaning if signed'],
        rows: [['-1', '255  $FF', '-1'], ['-2', '254  $FE', '-2'], ['-128', '128  $80', '-128'], ['127', '127  $7F', '127']],
      },
      {
        type: 'code',
        code: `        LD A,-1         ; the assembler turns -1 into 255
        LD B,255        ; exactly the same byte
        LD C,-100       ; 156
        LD A,5
        CPL             ; flip every bit: 250
        INC A           ; add one: 251, which is -5
        HALT`,
      },
      { type: 'text', text: 'To negate a number, flip every bit with `CPL` and then add one with `INC A`: that turns 5 into -5 (251), and doing it again turns -5 back into 5. The Z80 has a `NEG` instruction for this, but the Game Boy\'s processor does not, so it takes these two instructions.' },
    ],
    task: ['Put -3 in register A.', 'Put -128 in register B.', 'Put the same byte as 200 in register C, but write it as a negative number.'],
    starterCode: START,
    hints: hints(
      ['LD accepts a negative number directly, for example LD A,-1.', 'A byte of 200 is 256 - 200 = 56 below the top of the range.'],
      '-3 is 253, -128 is 128, and 200 written negatively is -56.',
      `        LD A,-3         ; 253
        LD B,-128       ; 128
        LD C,-56        ; 200
        HALT`,
    ),
    tests: [{ name: 'A = 253, B = 128, C = 200', expect: { registers: { A: 253, B: 128, C: 200 } } }],
  },
  {
    id: 'doubling-halving',
    title: 'Doubling and halving: shifts',
    module: 'Arithmetic and bits',
    intro: 'There is no multiply instruction. Shifting the bits left or right doubles or halves a number.',
    content: [
      { type: 'text', text: 'Binary works like decimal: shift every digit one place left and the number grows by its base. In decimal that is times 10; in binary it is times 2. `SLA r` ("shift left") doubles a register, and `SRL r` ("shift right") halves it, dropping the remainder.' },
      { type: 'compare', high: 'x = x * 2\nx = x // 2', asm: 'SLA A\nSRL A' },
      {
        type: 'code',
        code: `        LD A,5
        SLA A           ; 10
        SLA A           ; 20
        SRL A           ; 10
        HALT`,
      },
      { type: 'text', text: 'Because every shift is a doubling, a multiply by 2, 4, 8 and so on is just that many shifts. Other multiplications mix shifting with adding, which you will meet later.' },
      { type: 'tip', text: 'A shift that pushes a 1 out of the top (or bottom) leaves it in the Carry flag. You will use that in the next lessons.' },
    ],
    task: ['Register A holds a number from 0 to 31.', 'Put A divided by 4 (rounded down) into register B.', 'Then multiply A by 8, leaving the answer in A.'],
    starterCode: startWith('A contains a number from 0 to 31'),
    hints: hints(
      ['Divide first, while A still holds the original number: copy A to B, then shift B.', 'Dividing by 4 is two right shifts; multiplying by 8 is three left shifts.'],
      'Copy to B and halve it twice, then double A three times.',
      `        LD B,A
        SRL B           ; B = A / 2
        SRL B           ; B = A / 4
        SLA A           ; A * 2
        SLA A           ; A * 4
        SLA A           ; A * 8
        HALT`,
    ),
    tests: [
      { name: 'A = 5', setup: { registers: { A: 5 } }, expect: { registers: { A: 40, B: 1 } } },
      { name: 'A = 31', setup: { registers: { A: 31 } }, expect: { registers: { A: 248, B: 7 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0, B: 0 } } },
    ],
  },
  {
    id: 'masks',
    title: 'AND, OR, XOR and flipping bits',
    module: 'Arithmetic and bits',
    intro: 'Bitwise instructions change individual bits of A. They are the tool for flags, masks and switches.',
    content: [
      { type: 'text', text: 'These instructions combine A with another value one bit at a time. Pair them with a "mask": a value whose 1 bits pick out the bits you care about.' },
      {
        type: 'table',
        head: ['Instruction', 'Effect', 'Use it to'],
        rows: [['AND x', '1 only where both are 1', 'keep some bits, clear the rest'], ['OR x', '1 where either is 1', 'switch bits on'], ['XOR x', '1 where they differ', 'toggle bits'], ['CPL', 'flips every bit of A', 'invert']],
      },
      {
        type: 'code',
        code: `        LD A,%11001010
        AND %00001111   ; keep the low 4 bits:  00001010
        OR  %10000000   ; switch bit 7 on:      10001010
        XOR %00000010   ; toggle bit 1:         10001000
        CPL             ; flip everything:      01110111
        HALT`,
      },
      { type: 'tip', text: '`XOR A` makes A zero (every bit differs from itself), which is the usual quick way to clear it. `AND x`, `OR x` and `XOR x` only ever work on A.' },
    ],
    task: ['Register A holds a byte.', 'Keep only its low four bits (clear the high four).', 'Then switch bit 7 on, and finally flip every bit. Leave the result in A.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['A mask of %00001111 with AND keeps the low four bits.', 'OR with %10000000 switches bit 7 on. CPL flips all the bits.'],
      'AND, then OR, then CPL.',
      `        AND %00001111   ; keep the low four bits
        OR  %10000000   ; bit 7 on
        CPL             ; flip every bit
        HALT`,
    ),
    tests: [
      { name: 'A = 0xA5', setup: { registers: { A: 0xa5 } }, expect: { registers: { A: 0x7a } } },
      { name: 'A = 0xFF', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0x70 } } },
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0x7f } } },
    ],
  },
  {
    id: 'bit-twiddle',
    title: 'Setting and clearing single bits',
    module: 'Arithmetic and bits',
    intro: '`SET`, `RES` and `BIT` work on one named bit of any register.',
    content: [
      { type: 'text', text: 'A byte is eight bits, numbered 0 (the right-hand, least significant bit) to 7. When you only want one bit you do not need a mask: `SET b,r` turns bit `b` on, `RES b,r` turns it off, and `BIT b,r` tests it. They work on any register.' },
      {
        type: 'code',
        code: `        LD C,0
        SET 3,C         ; C = %00001000 = 8
        SET 0,C         ; C = %00001001 = 9
        RES 3,C         ; C = %00000001 = 1
        HALT`,
      },
      { type: 'text', text: '`BIT b,r` changes nothing in the register. It sets the Zero flag if the bit is 0, and you will use that to make decisions in the control flow lessons.' },
    ],
    task: ['Register A holds a byte.', 'Set bit 7 of A to 1 and clear bit 0 to 0.', 'Leave all other bits as they were.'],
    starterCode: startWith('A contains a byte'),
    hints: hints(
      ['SET b,r turns a bit on. RES b,r turns it off.', 'You need one of each.'],
      'One SET and one RES.',
      `        SET 7,A         ; bit 7 on
        RES 0,A         ; bit 0 off
        HALT`,
    ),
    tests: [
      { name: 'A = 0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0x80 } } },
      { name: 'A = 255', setup: { registers: { A: 0xff } }, expect: { registers: { A: 0xfe } } },
      { name: 'A = 0x55', setup: { registers: { A: 0x55 } }, expect: { registers: { A: 0xd4 } } },
    ],
  },
  {
    id: 'swap-nibbles',
    title: 'SWAP: exchanging the two halves of a byte',
    module: 'Arithmetic and bits',
    intro: '`SWAP` exchanges the high four bits of a register with the low four. It is new on the Game Boy and handy for packed digits.',
    content: [
      { type: 'text', text: 'Half a byte is called a nibble: four bits, which is exactly one hexadecimal digit. `SWAP r` exchanges the two nibbles of any register, so `$47` becomes `$74`. (The Z80 has no such instruction; the Game Boy has it in the slot where the Z80 keeps `SLL`.)' },
      { type: 'text', text: 'Swapping is the quick way to get at the high nibble. Swap the register, then keep the low four bits with `AND $0F`, and the old high nibble is now a plain number from 0 to 15.' },
      {
        type: 'code',
        code: `        LD A,$47
        SWAP A          ; $74
        AND $0F         ; keep the low nibble: 4
        LD B,A          ; B = 4, the high digit of $47
        HALT`,
      },
      { type: 'tip', text: 'A shift right four times would also do it, but `SWAP` is a single two-byte instruction.' },
    ],
    task: ['Register A holds two decimal digits packed into one byte (BCD), such as $47.', 'Put the tens digit in register B and the units digit in register C. The value of A afterwards does not matter.'],
    starterCode: startWith('A contains a packed BCD byte, e.g. $47 is the digits 4 and 7'),
    hints: hints(
      ['The units digit is the low nibble, which AND $0F keeps. The tens digit is the high nibble.', 'Copy A before you change it. Use SWAP to bring the high nibble down into the low half.'],
      'Mask for the units, SWAP and mask for the tens.',
      `        LD B,A          ; keep a copy
        AND $0F
        LD C,A          ; units digit
        LD A,B
        SWAP A          ; high nibble now in the low half
        AND $0F
        LD B,A          ; tens digit
        HALT`,
    ),
    tests: [
      { name: '$47', setup: { registers: { A: 0x47 } }, expect: { registers: { B: 4, C: 7 } } },
      { name: '$09', setup: { registers: { A: 0x09 } }, expect: { registers: { B: 0, C: 9 } } },
      { name: '$90', setup: { registers: { A: 0x90 } }, expect: { registers: { B: 9, C: 0 } } },
    ],
  },
  {
    id: 'sixteen-bit',
    title: '16-bit numbers: register pairs',
    module: 'Arithmetic and bits',
    intro: 'Pair up registers to hold numbers up to 65535: `BC`, `DE` and `HL`.',
    content: [
      { type: 'text', text: 'Eight bits is not always enough. `B` and `C` together form a 16-bit register `BC`, and likewise `D` and `E` make `DE` and `H` and `L` make `HL`. A pair holds 0 to 65535. You load it with `LD HL,1000`, and `INC` and `DEC` work on pairs too.' },
      { type: 'text', text: 'Adding is more limited: `ADD HL,rr` adds BC, DE or HL to HL, and HL is the only pair that can receive the answer.' },
      {
        type: 'code',
        code: `        LD HL,1000
        LD DE,234
        ADD HL,DE       ; HL = 1234
        INC HL          ; HL = 1235
        LD B,H          ; copy HL into BC, one half at a time
        LD C,L
        HALT`,
      },
      { type: 'tip', text: 'Changing `B` changes `BC` and vice versa: they are the same storage. You cannot copy one of these pairs straight into another (there is no `LD HL,BC` or `LD BC,HL`), so use two 8-bit loads: `LD H,B` and `LD L,C` copy BC into HL.' },
    ],
    task: ['Registers BC and DE hold 16-bit numbers.', 'Put BC + DE + 1000 into register HL. The total fits in 16 bits.'],
    starterCode: startWith('BC and DE contain 16-bit numbers'),
    hints: hints(
      ['Only HL can receive the result of ADD HL,rr.', 'Start HL at 1000 with LD HL,1000, then add BC and DE to it.'],
      'Load 1000 into HL, then add the two pairs.',
      `        LD HL,1000
        ADD HL,BC
        ADD HL,DE
        HALT`,
    ),
    tests: [
      { name: '0 + 0 + 1000', setup: { registers: { BC: 0, DE: 0 } }, expect: { registers: { HL: 1000 } } },
      { name: '1234 + 4321 + 1000', setup: { registers: { BC: 1234, DE: 4321 } }, expect: { registers: { HL: 6555 } } },
      { name: '30000 + 2000 + 1000', setup: { registers: { BC: 30000, DE: 2000 } }, expect: { registers: { HL: 33000 } } },
    ],
  },
  {
    id: 'carry',
    title: 'The carry flag and bigger sums',
    module: 'Arithmetic and bits',
    intro: 'A byte only holds 0 to 255. The Carry flag lets you add bigger numbers by working on one byte at a time.',
    content: [
      { type: 'text', text: 'The processor keeps a few one-bit flags. After `ADD`, the Carry flag is set if the answer went past 255 and wrapped. `200 + 100` leaves 44 in A and Carry set; `20 + 30` leaves Carry clear. The carry is the overflow: the 256 that did not fit in the byte.' },
      { type: 'text', text: 'That lets you add numbers bigger than 255 one byte at a time, like adding on paper and carrying a 1 into the next column. In a pair such as `BC`, B is the high byte and C the low byte, so `BC = B x 256 + C`: 496 is B = 1 and C = 240. Add the low bytes first with `ADD`, because nothing has been carried into them yet. Then add the high bytes with `ADC A,x` ("add with carry"), which also adds the carry from the low bytes.' },
      { type: 'text', text: 'Here is 496 + 288. A is the only register that can do the sum, so each pair of bytes goes through A and the answer is built up in HL:' },
      {
        type: 'code',
        code: `        LD BC,496       ; B = 1, C = 240
        LD DE,288       ; D = 1, E = 32
        LD A,C          ; low byte of BC
        ADD A,E         ; + low byte of DE: 240 + 32 = 272, too big, so A = 16 and carry is set
        LD L,A          ; low byte of the answer
        LD A,B          ; high byte of BC
        ADC A,D         ; + high byte of DE + carry: 1 + 1 + 1 = 3
        LD H,A          ; high byte of the answer
        HALT            ; HL = 3 x 256 + 16 = 784`,
        caption: 'H = 3 and L = 16, which is 3 x 256 + 16 = 784, or 496 + 288.',
      },
      { type: 'tip', text: 'If you used `ADC` on the low byte, it would add whatever Carry was left over from earlier code, and the answer could be one too big. `LD` never touches the flags, so the carry survives the loads in between.' },
      { type: 'tip', text: 'For 16 bits `ADD HL,rr` does all this in one step. The carry matters again for numbers bigger than 16 bits: a later lesson chains `ADD` and `ADC` to add 32-bit numbers.' },
    ],
    task: ['BC and DE hold 16-bit numbers (B and D are the high bytes).', 'Add DE to BC using 8-bit instructions, so that the carry passes from the low byte to the high byte.', 'Leave the sum in BC.'],
    starterCode: startWith('BC and DE contain 16-bit numbers', 'use ADD and ADC on A, not ADD HL'),
    hints: hints(
      ['Add the low bytes first: C and E.', 'Add the high bytes second with ADC, which includes the carry from the low bytes. A is the only register that can do the sum.'],
      'Low bytes with ADD, high bytes with ADC.',
      `        LD A,C
        ADD A,E         ; low bytes, may set carry
        LD C,A
        LD A,B
        ADC A,D         ; high bytes plus the carry
        LD B,A
        HALT`,
    ),
    tests: [
      { name: '496 + 288', setup: { registers: { BC: 496, DE: 288 } }, expect: { registers: { BC: 784 } } },
      { name: '255 + 1', setup: { registers: { BC: 255, DE: 1 } }, expect: { registers: { BC: 256 } } },
      { name: '4660 + 4369', setup: { registers: { BC: 4660, DE: 4369 } }, expect: { registers: { BC: 9029 } } },
    ],
  },
  {
    id: 'sixteen-bit-sub',
    title: '16-bit subtraction with SUB and SBC',
    module: 'Arithmetic and bits',
    intro: 'There is no 16-bit subtract. Subtract the low bytes with `SUB`, then the high bytes with `SBC`, which also takes away the borrow.',
    content: [
      { type: 'text', text: 'Subtracting on paper, you borrow from the next column when a digit is too small. The Carry flag records the borrow: after `SUB`, Carry is set if the answer went below zero and wrapped. `SBC A,x` ("subtract with carry") subtracts `x` and also that borrow. So a 16-bit subtraction subtracts the low bytes with `SUB`, then the high bytes with `SBC`, the mirror image of `ADD` and `ADC` for sums.' },
      { type: 'text', text: 'The Game Boy has `ADD HL,rr` for 16-bit adds but nothing for 16-bit subtraction (the Z80\'s `SBC HL,rr` does not exist here), so it is always done a byte at a time. Do the low bytes first with `SUB`, because nothing has been borrowed yet.' },
      {
        type: 'code',
        code: `        LD HL,5000
        LD DE,1234
        LD A,L
        SUB E           ; low bytes; a borrow sets carry
        LD L,A
        LD A,H
        SBC A,D         ; high bytes, minus the borrow
        LD H,A          ; HL = 5000 - 1234 = 3766
        HALT`,
      },
      { type: 'tip', text: '`LD` does not change the flags, so the borrow survives the loads in between. `OR A` clears the carry (every logical instruction clears it), which is useful if you need `SBC` with a known starting carry.' },
    ],
    task: ['HL and DE hold 16-bit numbers, and HL is at least as large as DE.', 'Subtract DE from HL, leaving the answer in HL.'],
    starterCode: startWith('HL >= DE, both are 16-bit numbers', 'use SUB and SBC on A'),
    hints: hints(
      ['Subtract the low bytes first: L and E.', 'Subtract the high bytes second with SBC, which includes the borrow from the low bytes. A is the only register that can do the subtraction.'],
      'Low bytes with SUB, high bytes with SBC.',
      `        LD A,L
        SUB E           ; low bytes, may set carry
        LD L,A
        LD A,H
        SBC A,D         ; high bytes minus the borrow
        LD H,A
        HALT`,
    ),
    tests: [
      { name: '1000 - 1', setup: { registers: { HL: 1000, DE: 1 } }, expect: { registers: { HL: 999 } } },
      { name: '0x1000 - 0x0001 (borrow)', setup: { registers: { HL: 0x1000, DE: 1 } }, expect: { registers: { HL: 0x0fff } } },
      { name: '5 - 5', setup: { registers: { HL: 5, DE: 5 } }, expect: { registers: { HL: 0 } } },
      { name: '0x0100 - 0x00FF', setup: { registers: { HL: 0x0100, DE: 0xff } }, expect: { registers: { HL: 1 } } },
    ],
  },
  {
    id: 'bcd',
    title: 'Decimal arithmetic with DAA',
    module: 'Arithmetic and bits',
    intro: 'Binary-coded decimal keeps one decimal digit in each half of a byte. `DAA` repairs the result of adding two of them.',
    content: [
      { type: 'text', text: 'Scores, clocks and money are shown to people in decimal. To print an ordinary binary number the program first has to work out its digits, which is slow on a processor with no divide instruction. Binary-coded decimal (BCD) avoids that: each half of a byte (4 bits, called a nibble) holds one digit from 0 to 9, so the digits are always ready to read.' },
      { type: 'text', text: 'Hex is the handy way to write a BCD byte, because each hex digit is one nibble. The number 47 in BCD is the byte `$47` (`0100 0111`: a 4, then a 7). It is not the ordinary binary number 47.' },
      { type: 'text', text: 'The catch is that `ADD` does not know about BCD. It adds in binary, where a nibble counts up to 15 before it carries, not 9. So 19 + 28, written `$19 + $28`, gives `$41`, which reads as 41. The right answer is 47.' },
      { type: 'text', text: 'That is the point of `DAA` ("decimal adjust accumulator"): it corrects A so that it is valid BCD again. It adds 6 to a nibble that went past 9 or carried, skipping the six values (10 to 15) that decimal does not use. Here 9 + 8 = 17 carried out of the low nibble, so `DAA` adds 6 and `$41` becomes `$47`. Use it straight after `ADD` or `SUB`; it works only on A.' },
      {
        type: 'code',
        code: `        LD A,$19        ; BCD 19
        ADD A,$28       ; A = $41: wrong in decimal
        DAA             ; A = $47: BCD 47, correct
        HALT`,
      },
      { type: 'tip', text: 'DAA also sets the Carry flag when the decimal result passes 99, so you can chain it across bytes with `ADC` just like binary arithmetic.' },
    ],
    task: ['A and B each hold a two-digit BCD number.', 'Add them as decimal numbers, leaving the BCD result in A. The sum is at most 99.'],
    starterCode: startWith('A and B hold BCD numbers, e.g. $25 means 25'),
    hints: hints(
      ['Add as normal.', 'Then run the adjustment instruction straight away, before anything changes the flags.'],
      'ADD then DAA.',
      `        ADD A,B         ; binary add
        DAA             ; fix it up as decimal
        HALT`,
    ),
    tests: [
      { name: '19 + 28', setup: { registers: { A: 0x19, B: 0x28 } }, expect: { registers: { A: 0x47 } } },
      { name: '45 + 37', setup: { registers: { A: 0x45, B: 0x37 } }, expect: { registers: { A: 0x82 } } },
      { name: '09 + 01', setup: { registers: { A: 0x09, B: 0x01 } }, expect: { registers: { A: 0x10 } } },
      { name: '50 + 49', setup: { registers: { A: 0x50, B: 0x49 } }, expect: { registers: { A: 0x99 } } },
    ],
  },
]
