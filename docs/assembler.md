# Assembler and emulator reference

The trainer assembles your code in the browser (`src/sm83/assembler.js`) and runs it on a built-in SM83 core (`src/sm83/cpu.js`), the Game Boy's processor. The syntax follows RGBDS 1.0. The output is real SM83 machine code: `npm run check:assembler` compares it byte-for-byte with `rgbasm` and `rgblink`, and `npm run check:cpu` compares the CPU with the SingleStepTests SM83 data.

## Source format

```
        LD A,5              ; comments start with a semicolon
start:  ADD A,B             ; a label ends with ':' (the colon is optional in column 0)
        JR NZ,start
        HALT
msg:    DB "Hi",0
```

- Mnemonics, registers and directives are not case-sensitive. (Labels are lower-cased internally, but RGBDS is case-sensitive about them, so keep your own spelling consistent.)
- One instruction per line. Indented lines need a colon on any label. An un-indented word that is not an instruction is read as a label, except that a Z80-only instruction on its own (`LDIR`, `DJNZ`, `EXX`...) is an error with a hint, so it is never silently read as a label.
- Labels cannot be named like a register, a condition, an instruction or a directive: `A B C D E H L AF BC DE HL SP NZ Z NC`, `swap`, `fail`, `section`... (RGBDS rejects them too).
- A label can only be defined once. `EQU` constants share the same namespace. There are no local `.labels`; every label is global.

## Numbers, characters and expressions

| Form | Examples |
| --- | --- |
| Decimal | `42` |
| Hexadecimal | `$2A`, `0x2A` |
| Binary | `%101010`, `0b101010` |
| Character | `'A'` (one character; escapes `\n \r \t \0 \\ \' \"`). `"A"` is also accepted, but RGBDS 1.0 calls that obsolete. |
| Current address | `@` |

Operators, lowest to highest precedence: `|`, `^`, `&`, `<<` `>>`, `+` `-`, `*` `/`, then unary `- + ~` and parentheses. Division truncates. Shift counts must be 0-31 and dividing by zero is an error. There is no modulo operator (`%` introduces a binary number).

A memory operand is written in square brackets: `LD A,[$C000]` reads memory, while `LD A,(1+2)*3` is the number 9 (parentheses only group).

## Predefined names

The hardware register names from RGBDS's `hardware.inc` are predefined: `rP1 rSB rSC rDIV rTIMA rTMA rTAC rIF rLCDC rSTAT rSCY rSCX rLY rLYC rDMA rBGP rOBP0 rOBP1 rWY rWX rIE`. You may define a label with one of these names; yours wins.

## Directives and sections

| Directive | Meaning |
| --- | --- |
| `SECTION "name", ROM0[addr]` | Code and constant data in the cartridge. The address is optional; use `$00`-`$FF` for restart and interrupt vectors and `$0150` or more for code. `$0100`-`$014F` is the header, which the trainer supplies. |
| `SECTION "name", WRAM0` | Work RAM, from `$C000`. Only `DS` is allowed, because RAM starts out empty. |
| `SECTION "name", HRAM` | High RAM, from `$FF80`, for `LDH`. Only `DS`. |
| `DEF name EQU expr` | Define a constant. (`name EQU expr` is still accepted, but RGBDS 1.0 rejects it.) Resolved immediately when possible. |
| `DB a,b,...` | Bytes (-128..255) and `"strings"`. ROM only. |
| `DW a,b,...` | 16-bit words (-32768..65535), stored little-endian. ROM only. |
| `DS n[,fill]` | `n` bytes (0-65536) of `fill` (default 0) in ROM; `n` bytes of space in RAM. |

Rules worth knowing:
- The trainer supplies the cartridge header, so ROM code starts at `$0150`. `SECTION` is optional for ROM code. Re-entering a `ROM0` section continues where the last one stopped, and likewise for `WRAM0` and `HRAM`.
- The program starts at its **first instruction at `$0150` or above**, not at data that comes before it. A `ROM0` section placed below `$0100` holds the restart and interrupt vectors, and does not move the main code. Place your main section with `ROM0[$150]` when you also use vector sections (RGBDS would otherwise put a floating section anywhere).
- A section that runs past the end of its region (`ROM0` ends at `$3FFF`, `WRAM0` at `$CFFF`, `HRAM` at `$FFFE`) is an error, and so are bytes that overlap.
- `DS` and `SECTION` addresses need their value straight away, so they can use an `EQU` only if it was defined earlier and does not depend on a later definition (the error message says so). `BIT` and `RST` accept constants defined later.
- Relative jumps (`JR`) must reach their target within -128..127 bytes.
- Not supported: macros, `INCLUDE`, `ROMX` and banking, local labels, `LOAD`/`UNION`. There is one flat 64 KB space.

## Supported instructions

| Group | Forms |
| --- | --- |
| Load | `LD r,r'` `LD r,n` `LD r,[HL]` `LD [HL],r` `LD [HL],n` `LD rr,nn` `LD SP,HL` `LD A,[BC]` `LD A,[DE]` `LD [BC],A` `LD [DE],A` `LD A,[nn]` `LD [nn],A` `LD [nn],SP` `LD HL,SP+e` |
| Auto-step | `LD A,[HL+]` `LD [HL+],A` `LD A,[HL-]` `LD [HL-],A` (also spelled `LDI` and `LDD`) |
| High page | `LDH A,[n]` `LDH [n],A` (n is `$FF00`-`$FFFF`, or just the low byte) `LDH A,[C]` `LDH [C],A` |
| Stack | `PUSH` / `POP` with `BC DE HL AF`, `ADD SP,e` |
| 8-bit arithmetic and logic | `ADD ADC SUB SBC AND XOR OR CP` with `r`, `n` or `[HL]`; `ADD A,x` and the short form `SUB x` both work |
| 16-bit arithmetic | `ADD HL,rr` `INC rr` `DEC rr` (`rr` = `BC DE HL SP`) |
| Increment | `INC r` `DEC r` including `[HL]` |
| Accumulator | `RLCA RRCA RLA RRA CPL SCF CCF DAA` |
| Rotate, shift, swap | `RLC RRC RL RR SLA SRA SWAP SRL` on `r` or `[HL]` |
| Bits | `BIT b,r` `SET b,r` `RES b,r` |
| Jumps | `JP nn` `JP cc,nn` `JP HL` `JR e` `JR cc,e` (cc = `NZ Z NC C`) |
| Calls | `CALL nn` `CALL cc,nn` `RET` `RET cc` `RETI` `RST n` (n = 0, 8, ... 56) |
| Control | `NOP` `HALT` `STOP` `DI` `EI` |

`r` is `A B C D E H L` (or `[HL]` where noted). `STOP` assembles as `$10 $00`, as in RGBDS, and `HALT` as the single byte `$76` (RGBDS 1.0 adds no `NOP` unless asked).

## Not on the Game Boy (clear errors)

The SM83 is not a Z80. These Z80 instructions do not exist, and the assembler says so and suggests the replacement: `DJNZ`, `LDIR` `LDDR` `CPIR` `CPDR` `CPI` `CPD`, `NEG`, `EXX`, `EX`, `IN`, `OUT`, `IM`, `RETN`, `RLD`, `RRD`, `SLL`, the other block I/O instructions, `IX` and `IY`, `ADC HL,rr`, `SBC HL,rr`, `LD HL,[nn]` and `LD [nn],HL`, and the `PO PE P M` conditions. `LD [C],A` and `LD A,[C]` are written `LDH` in RGBDS 1.0 and are errors here too.

## Running a program

- The address space is 64 KB. The stack pointer starts at `$FFFE`. All registers start at 0 unless a challenge sets them (a real Game Boy's start-up values depend on the boot ROM; do not rely on them). Echo RAM (`$E000`-`$FDFF`) mirrors work RAM.
- A program ends at `HALT` with interrupts off, at `STOP`, or at `HALT` with interrupts on when nothing enabled could ever wake it. A `HALT` with a handler to wait for sleeps until the interrupt fires. After 200,000 instructions it is stopped with "Program did not finish".
- **ROM is read-only.** A write below `$8000` stops the program with an explanation, because a real cartridge would silently ignore it and the data would be lost. Test setups can still put values in ROM labels, so a task can vary constant data.
- **Output is the serial port.** Store a character in `rSB` (`$FF01`), then write `$81` to `rSC` (`$FF02`) to send it; the transfer completes at once (bit 7 of `rSC` clears) and the serial interrupt flag is raised after the 4,096 ticks a real transfer takes. Character code 10 is a newline, 32 to 126 print as themselves and anything else prints `?`. Output is capped at 20,000 characters. The `putc` routine in the starter code does exactly this.
- **Time is real.** Every instruction takes the number of cycles a real SM83 takes (checked against the SingleStepTests data), and the clock drives the screen: 456 ticks a line, 154 lines (70,224 ticks) a frame. `rLY` (`$FF44`, read-only) is the line being drawn (0 to 143, then 144 to 153 in vertical blank), and 0 with the LCD off. `rSTAT` reports the mode (resting 0, vertical blank 1, scanning sprites 2 for the first 80 ticks of a line, drawing 3 for the next 172) and whether `LY` = `rLYC`. A trainer program starts 90 ticks into line 0, while the screen is already drawing it, so it has to wait for vertical blank before touching video memory.
- **The timer** follows a 16-bit internal counter whose top byte is `rDIV` (writing any value to `rDIV` resets it). `rTIMA` counts on the falling edge of the counter bit that `rTAC` selects, reloads from `rTMA` when it wraps, and raises the timer interrupt. The one-cycle reload delay is not modelled.
- **Interrupts work** for all five sources: vertical blank (bit 0, vector `$40`), `STAT` (bit 1, `$48`; modes 0, 1, 2 and `LY` = `LYC`), timer (bit 2, `$50`), serial (bit 3, `$58`) and joypad (bit 4, `$60`, raised when a selected button line goes low). When `IME` is on and an enabled interrupt (`rIE`) is flagged in `rIF`, the CPU pushes the return address and jumps to the vector (5 cycles). `EI` takes effect after the next instruction. A handler ends with `RETI`. A vector is code in `SECTION "x", ROM0[$40]`; it must fit below the header at `$0100`. `rIF` starts as `$E1` (the vertical-blank flag set), as after the boot ROM, so clear it before enabling interrupts.
- **Video memory is protected like the real thing.** With the LCD on, a write to VRAM (`$8000`-`$9FFF`) while a line is being drawn (ticks 80 to 251 of lines 0 to 143), or to sprite memory (`$FE00`-`$FE9F`) in the first 252 ticks, would be ignored by a real Game Boy, so the trainer stops the program and says why. A read at those moments returns `$FF`. In vertical blank or with the LCD off access is free. Turning the LCD off while `LY` is below 144 is also an error (it can damage real hardware). Test setups can still poke video memory.
- **OAM DMA** (`rDMA`, `$FF46`) copies 160 bytes from the page you name to sprite memory, then keeps the bus busy for 160 cycles: during that time only high RAM (`$FF80`-`$FFFE`) can be used, and the trainer stops a program that touches anything else, so the start and the wait must run from high RAM.
- **The picture.** After a run the trainer draws the screen from video memory and shows it above the text output, when the program has put anything in VRAM or OAM. It draws the background (map, tile data, scroll, `rBGP`), the window (`rWY`, `rWX`, its own map and line counter) and the sprites (8x8 or 8x16, flips, priority, `rOBP0` and `rOBP1`, ten per line). The sandbox's **Play** button runs the program live, frame by frame, with the joypad (arrow keys, Z, X, Enter, Backspace, or on-screen buttons) and **Step** runs one instruction and shows the registers.
- **The joypad** is read through `rP1` (`$FF00`): write bit 4 = 0 to select the directional pad or bit 5 = 0 to select the buttons, then read the low four bits (0 = held). Tests choose which buttons are held (`setup: { buttons: ['LEFT'] }`).
- **Cartridge export.** The sandbox's **Download .gb** button builds a 32 KB ROM (no memory bank controller) around the program: `NOP` and `JP` at `$0100`, the Nintendo logo, the title, cartridge type 0, and both checksums. `npm run check:assembler` confirms `rgbfix -v` leaves that header unchanged.
- **Functions:** `HIGH(x)` and `LOW(x)` give the top and bottom byte of a value.
- Not modelled: sound (the sound registers are plain memory), memory bank controllers, the mode-3 length variation and mid-line register timing (the picture is drawn a line at a time when mode 3 starts), OAM and VRAM corruption bugs, the one-cycle timer reload delay, and the `HALT` bug (it is modelled for cartridge ROMs and not for trainer programs, which end at a `HALT` with interrupts off).
- Flags Z, N, H and C follow a real SM83 (checked against the SingleStepTests data, including `DAA`, `ADD SP,e` and the CB-prefix set).

## Cheat sheet

The in-app **Cheat sheet** page (`src/data/cheatsheet.js`) lists the supported instructions, the memory map, the hardware registers and common patterns. When the supported instruction set changes, update it too; `npm test` assembles and runs every example on it.
