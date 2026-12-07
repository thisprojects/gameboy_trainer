# Writing lessons

The trainer has two groups of tasks. **Lessons** (the Learn tab) form a course: each explains one idea in the left pane, then sets a small coding task in the editor. **Challenges** (see [`challenges.md`](challenges.md)) are harder and combine ideas from the course. Lessons live in `src/data/lessons/`, one file per module, gathered in order by `src/data/lessons.js`. The schema is documented, and enforced, in `src/data/lessonSchema.js`.

## The course

The modules run in this order, and a lesson may use anything taught before it:

1. Values and registers: `LD`, copying, number forms, bits and bytes.
2. Arithmetic and bits: add, subtract, increment, bytes and negative numbers (wraparound, negating with `CPL` + `INC`), shifts, masks, `SET`/`RES`, `SWAP`, 16-bit values, carry, 16-bit subtraction with `SUB`/`SBC`, decimal arithmetic (`DAA`).
3. Input and output: printing characters and digits through the serial port (`LDH [rSB],A` then `$81` to `rSC`), wrapped in the `putc` routine the starter code supplies; newline is character 10.
4. Memory and data types: the memory map, ROM versus work RAM (`SECTION`, `DS`), pointers, arrays, words (two bytes through A), 32-bit sums with `ADD`/`ADC`, `EQU`.
5. Control flow: jumps, flags and `CP`, if/else, `BIT`, combined conditions (only Z, NZ, C, NC exist), signed comparison (there is no overflow flag).
6. Loops: counters, counting down with `DEC` + `JR NZ` (there is no `DJNZ`), while loops, accumulating, nesting, which instructions set flags (and counting with a register pair), shift-and-add multiplication.
7. Arrays and strings: looping with `[HL+]`, zero-terminated arrays, strings, copy and search written as loops (there is no `LDIR` or `CPIR`).
8. Subroutines: `CALL`/`RET`, parameters, the stack, preserving registers, printing a decimal number, data written after a `CALL`.
9. Data structures: records, label arithmetic for fields (`player+SCORE`, there is no `IX`), stepping through a list of records, lookup tables, a queue as a linked list.
10. Errors and debugging: guarding loops, the carry flag as an error signal, bug hunting.

11. Game Boy hardware: waiting for vertical blank with `rLY`, switching the LCD off safely, tiles, the background map, scrolling and the frame loop, sprites, the joypad, the vertical-blank interrupt.
12. More Game Boy hardware: palettes, text on the screen (a font of tiles), the window layer, sprite flips and 8x16 sprites, the `STAT`/`LYC` interrupt, the timer, OAM DMA (a routine in high RAM) and the cartridge header (with the header checksum). Hardware tasks are checked by looking at memory (`0x8020: [...]`, `0xfe00: [...]`), by `setup.buttons`, by `expect.minFrames` and `expect.maxFrames` (how many screen frames the program takes) and by `expect.screen` (`[{ x, y, shade }]`, the shade of pixels in the finished picture).

## A lesson's shape

- `content` is a list of blocks shown in order: `text` (with `` `inline code` ``), `code` (a worked example), `compare` (a high-level language beside the assembly version: "in Python you would write this, in assembly you write that"), `tip` and `table`.
- `task` and `starterCode` set the exercise. The task should use the idea just taught but be *slightly different* from the worked example, so it cannot be answered by copying. Say what to do; the lesson text and hints are where the how belongs.
- `tests` are checked exactly as for challenges. Use several cases including edge cases, and set up the registers or memory the task describes.
- **ROM is read-only.** Constant data (`DB`, `DW`) goes in ROM; anything the program changes goes in work RAM under `SECTION "vars", WRAM0` with `DS`, which cannot hold initial values. A task that changes data therefore either reads from a ROM array and writes a RAM array, or says the RAM data "already holds values" and tests it by poking values in `setup` (a test may poke ROM too; only the running program cannot write it).
- **Data-type lessons make the learner create the data.** When a lesson teaches a variable, array, word, record and so on, the task says what to define ("create an array called `scores` holding 10, 20, 30, 40") and the tests look at it by label. A memory key in `setup` or `expect` can be an address (`0x9000`) or the name of a label the learner's program defines (`scores`). In `setup` a label key overwrites the learner's data before the run, so one task can be tested with several data sets; in `expect` it checks the bytes at that label. A missing label fails the test with "no such label". Pick label names that are not register names.
- `hints` go from a pointer, to a more concrete pointer, to a final hint that is a **spoiler** (`spoiler: true`, with `body` and the full commented `code`). Every lesson has one so nobody is stuck.

## What the tests enforce

- Every `code` block is a complete program that runs to `HALT` (and prints what its `prints` says), unless it has `fragment: true`, in which case it must at least assemble. `compare` blocks must assemble.
- The lesson's reference solution is its spoiler code, so the spoiler is proven to pass the tests, and the starter code is proven to fail them.
- Every instruction form the solution needs has been shown in the lesson's own text or examples or an earlier lesson's. A form is the instruction plus the operands that change what it is: `ADD IX,DE` is a different form from `ADD A,B`, and `LD A,(IX+d)` from `LD A,(HL)`. If it fails, teach the instruction first (a sentence or a worked example is enough).
- Ids are unique across lessons and challenges; modules stay together in order.

`npm run e2e` types every solution into the real editor.

## Adding one

1. Add the lesson object to the right module file in `src/data/lessons/` (or start a new module file and add it to `src/data/lessons.js`). Use the helpers in `lessons/helpers.js` for starter code and hints.
2. Run `npm test`, `npm run lint` and `npm run e2e`.
3. If a challenge should now build on it, add its id to that challenge's `uses`.

The spoiler code ships in the app (it is hidden until the learner opens it); `solutions.js` is still tests-only and takes its lesson entries from the spoilers.
