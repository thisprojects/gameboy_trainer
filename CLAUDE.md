# Game Boy Trainer

Interactive Game Boy (Sharp SM83) assembly trainer: React + Vite + Tailwind, CodeMirror 6 editor, 30% instruction pane and 70% editor. Three tabs in the top bar: **Learn** (lessons: a topic is explained in the left pane, then a coding task is set) and **Challenges** (harder tasks that combine what the lessons taught), each with a dropdown, and **Sandbox** (free-form: cheat sheet on the left, editor on the right, program output in a box beneath it; `SandboxPane.jsx`, `useSandbox` in `useActivity.js`). Code is assembled and run in the browser by a built-in RGBDS-style assembler and SM83 emulator (no boot ROM, no external emulator libraries). `README.md` has the commands and layout; `docs/` has the details. It was started as a copy of the sibling Z80 trainer (`../z80_trainer`), so the UI and workflow match.

## Commands
`npm run dev`, `npm test`, `npm run lint`, `npm run e2e`, `npm run e2e:coverage`, `npm run build`, `npm run check:assembler`, `npm run check:cpu`, `npm run check:roms` (see the README). Run `npm test`, `npm run lint` and `npm run e2e` before finishing a change. `check:assembler` needs RGBDS (`brew install rgbds`); `check:cpu` downloads the SingleStepTests SM83 data into `tools/sm83-tests/` and `check:roms` downloads test ROMs into `tools/test-roms/` (both gitignored). CI is `.github/workflows/ci.yml` (lint/test/build, CPU reference, assembler reference, e2e).

## Writing lessons
Readability comes first: a beginner reading a lesson once, top to bottom, must understand it. These rules are for writing and editing lessons; `docs/lessons.md` covers the structure, schema and tests. `src/data/style.test.js` enforces the lengths, punctuation, intros, step lists, hint formatting and code line width. The rest needs a careful read.

**Teaching**
- The Z80 trainer (`../z80_trainer`) sets the topics, order and task style. The code must be idiomatic Game Boy: never carry over a Z80 habit that the SM83 does not have. The hardware modules at the end are Game Boy only.
- One idea per lesson. If the title needs "and" to join two unrelated things, split it.
- Every lesson breaks its method down step by step, as a numbered list with one step to a line. Name the instruction used in each step, and keep the wording plain.
- Order: what it is for, how it works, a worked example, then any traps (as tips).
- Explain every term, instruction, flag and hardware register before using it. If something is explained later, say so in words ("in the control flow lessons"), never by lesson number.
- Give the long form of every mnemonic and assembler directive at its first occurrence in the course, counting the intro: `LD` ("load"), `LDH` ("load high"). Jump conditions count too: `JR NZ` ("jump relative if not zero"), and the same for `Z`, `C` and `NC`. An example's code counts as an occurrence. After adding or moving a lesson, check that the long form is still at the first occurrence.
- Say why as well as what. A rule the learner cannot see a reason for gets forgotten.
- Where values change step by step (bits, flags, the stack, a loop), show one worked case with real numbers, in a table if there are several steps.
- Do not repeat an earlier lesson. Refer back to it in a few words.
- Where the trainer behaves differently from a real Game Boy, tell the learner.
- Limits never justify cutting a reason. If a lesson cannot fit them and still explain why, split it.

**Language**
- Plain British English, speaking to the learner as "you". No contractions.
- Short sentences (30 words at most) and short paragraphs (80 words at most). Aim for under 200 words of text and tips in a lesson, and at most two tips.
- Split a sentence in two rather than joining it with a semicolon.
- Never call anything easy, obvious or simple to do.
- Use one word for one thing throughout (Carry, Zero, "subroutine", "register pair", VBlank).
- Three or more steps done in order are a numbered list, one step to a line (`\n` in the string).
- Every lesson has an `intro`: one or two sentences, at most 25 words.

**Formatting**
- Put instructions, labels, numbers in code form and addresses in `backticks` in intros, text, tips, captions, table cells and tasks. A register named on its own ("register A", "in HL") needs none. Hints are shown as plain text, so use no backticks there.
- Use straight quotes and apostrophes. Every table column has a heading.

**Code (examples, starter code and spoilers)**
- Upper-case mnemonics and registers, lower-case `snake_case` labels, `$` for hex and `%` for binary (RGBDS syntax).
- Constant data goes after the final `HALT`. Anything the program changes goes in work RAM, under `SECTION "vars", WRAM0` with `DS`.
- Instructions start in column 9, labels in column 1. Comments say what a line achieves or what values result, not what the mnemonic means. Keep lines to 70 characters.
- Examples are complete programs, short enough to take in at once (aim for 20 lines or fewer). Use `fragment: true` only when a whole program would hide the point.

**Task, hints and tests**
- The task is as simple as the example: the same technique with one small change. The learner is a beginner, so add no extra steps and no new topics.
- Tasks must differ slightly from the examples: use different label and variable names, different values and different constants or amounts, not those of the worked example. The technique stays the same.
- The task must not be passed by copying the example. Change something the learner has to think about, and check that the example code fails the tests.
- **Explain the task properly.** The learner must be able to do it from the task points alone, without guessing or opening a hint. Each point says what to make or change, and gives every name and value it needs:
  - every constant: its name, its value and how to define it;
  - every label: its name, what it holds and in what order, and what each value means;
  - every field or variable changed: by name, not only by position ("the second field"), with the amount.
- Examples of task points that had to be rewritten:
  - Records. Before: "Make `player` holding 100, 5 and 20." / "Take 1 from the second field." / "Add 10 to the third field." This named no constants, did not say what the values meant and copied the example's `player`. After: "Name the offsets `LIVES`, `KEYS` and `COINS` (0, 1 and 2) with `DEF` and `EQU`." / "Make `hero` holding 3, 6 and 40: lives, keys and coins." / "Take 1 from the `KEYS` field and add 15 to the `COINS` field." (In this trainer `hero` already holds values, so the second point says that instead.)
  - Fields by name. Before: "Make `point` holding 3, 4 and 0." / "Set the third field to the sum of the first two." / "Then double the second field." After: "Name the offsets `XPOS`, `YPOS` and `TOTAL` (0, 1 and 2) with `DEF` and `EQU`." / "Make `point` holding 3, 4 and 0: x, y and total." / "Set the `TOTAL` field to x plus y. Then double the y field." The solution then uses the names, such as `[point+XPOS]`, not bare numbers. (In this trainer `point` already holds values.)
- At most three task points. State every input, output, limit and label name the tests rely on.
- One to three hints, each more concrete than the last, then the spoiler.
- Tests include the edge cases the lesson warns about (zero, one item, the limit of a comparison).
- Tests must reject likely wrong answers. Try the obvious mistake (a missed empty-list check, a hard-coded result) and confirm it fails.
- **Do not give away a challenge.** No example or spoiler may solve a challenge, or do so with a small change. Teach the idea on a different problem, and check the challenges that list the lesson in `uses`, and any on the same topic.

**After a change**
- Run every number you quote. Tests check `prints`, not values in comments, tables or text.
- After moving, splitting or renaming a lesson, check what pointed at it: phrases such as "the last lesson", challenge `uses` lists and the course list in `docs/lessons.md`.

## Where things are
- `src/sm83/`: `assembler.js` (two-pass, RGBDS syntax), `cpu.js`, `machine.js` (memory map, the timed screen/timer/interrupt hardware, serial output), `ppu.js` (the picture), `rom.js` (cartridge export), `timing.js` (cycle counts), `runner.js` (runs a challenge's tests), `sm83Language.js` (highlighting).
- `src/data/`: `lessons.js` (the course; one file per module in `lessons/`; `lessons/helpers.js` holds the `putc` and `print_num` routines), `lessonSchema.js`, `challenges.js`, `challengeSchema.js` (document and validate the schemas), `solutions.js` (reference solutions, imported by tests only so they stay out of the bundle; an e2e test enforces this for challenges; the spoiler hints in `lessons/` and `challenges.js` do ship, hidden until opened, and a lesson's reference solution is its spoiler code), `cheatsheet.js`.
- `src/components/`, `src/hooks/useActivity.js` (selection, code, completion ticks and tab, saved in localStorage), `src/App.jsx`: the UI. `e2e/`: Playwright tests. `tools/`: reference checks and samples. `docs/`: documentation.

## Rules for changes
- **Lessons:** teach one idea, then set a task that needs only what has been taught so far (a test checks the instructions). Guide: `docs/lessons.md`. Every worked example must run, and the last hint is a `spoiler: true` hint with the full solution. Follow "Writing lessons" below.
- **Challenges:** every challenge lists the lessons it builds on in `uses`. The instruction pane says what to do, never how; method help goes in `hints`. Full guide: `docs/challenges.md`. Every challenge needs a solution in `solutions.js`, several test cases, and progressive hints ending in a `spoiler: true` hint with the commented full solution.
- **Assembler/CPU/hardware:** keep output byte-identical to RGBDS (`npm run check:assembler`), results and cycle counts identical to the SingleStepTests SM83 data (`npm run check:cpu`), and the test ROMs in `npm run check:roms` passing (it lists the two known failures). Update `docs/assembler.md` when behaviour or the supported instruction set changes.
- **Match the real machine (Game Boy / DMG):** never invent mnemonics, addresses, hardware registers or other machine behaviour. Only use what works on a real Game Boy and in RGBDS 1.0 syntax, and only teach code that is commonly and idiomatically used there. The SM83 is not a Z80: it has no `DJNZ`, `LDIR`, `CPIR`, `NEG`, `EXX`, `IX`/`IY`, `IN`/`OUT`, `LD HL,[nn]` or `SBC HL`, and only the Z, N, H and C flags. ROM is read-only, so mutable data lives in work RAM (`SECTION "x", WRAM0` with `DS`). Text output goes through the serial port (`rSB`, then `$81` to `rSC`), as Game Boy test ROMs do; the trainer has no invented print routines. Syntax follows RGBDS 1.0: `DEF NAME EQU value`, `'A'` character literals, `LDH [C],A`, no labels named like instructions. If you are unsure that something exists or behaves that way on a real Game Boy, say so and check rather than guess.
- **Docs:** don't hard-code test counts or dates in prose; point at the command that prints them.
- Don't import `solutions.js` from app code. Don't install packages outside the project without asking.
- **Git:** never run `git commit` or `git push` (or otherwise publish to the remote). Leave changes uncommitted in the working tree; the owner commits and pushes.
