# Game Boy Trainer

An interactive trainer for Game Boy assembly (the Sharp SM83 processor), in two parts. **Learn** is a course: each lesson explains one idea (values and variables, changing values, printing, conditional logic, loops, subroutines, data structures and the Game Boy hardware) and sets a small coding task, and **Next** moves to the following lesson. **Challenges** are harder tasks that combine what the lessons taught. In both, write assembly in the editor and press **Run**: your code is assembled and executed in the browser by a built-in RGBDS-style assembler and SM83 emulator, then checked against hidden test cases. Every task has hints that stay hidden until you open them, ending in a clearly labelled spoiler with the full solution. Press Ctrl/Cmd+Enter to run. Progress (your code, the tab you were on and a tick for each finished lesson and challenge) is kept in your browser's local storage. A **Cheat sheet** page lists every supported instruction, the memory map, the hardware registers and common patterns. **Sandbox** is a free-form mode: the cheat sheet sits on the left, and you write and run any program in the editor on the right, with its output (sent over the serial port, the way Game Boy test ROMs print) and the Game Boy screen shown beneath it. **Play** runs the program live with the joypad, **Step** runs one instruction at a time and shows the registers, and **Download .gb** saves a real cartridge image to run anywhere.

Built with React, Vite, Tailwind and CodeMirror 6. No server, no ROM and no external emulator libraries.

This is a sibling of the Z80 trainer, with the same layout and workflow. The processor is different (the SM83 has no `DJNZ`, `LDIR`, index registers or shadow registers, and adds `SWAP`, `LDH` and `[HL+]`), so the lessons, challenges, cheat sheet and sandbox are all Game Boy specific.

## Getting started

Requires Node 22.12 or newer (see `.nvmrc`).

```
npm install
npm run dev        # http://localhost:5173
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server. |
| `npm test` | Unit and component tests (Vitest) with coverage thresholds. |
| `npm run lint` | ESLint. |
| `npm run e2e` | Browser tests (Playwright). Run it from this folder (the one with `package.json`). Builds the app and serves it on port 4174, and stops with a message if that port is busy. Runs Playwright's own headless Chromium (not your installed Chrome). First time on a machine: `npx playwright install chromium`. |
| `npm run e2e:coverage` | The same browser tests with Chromium's JavaScript coverage recorded, then a per-file line coverage report for `src/` (details in `docs/REVIEW.md`). |
| `npm run build` | Production build into `dist/`. |
| `npm run check:assembler` | Compare our assembler's bytes with RGBDS (`rgbasm` and `rgblink`, install with `brew install rgbds`). |
| `npm run check:cpu` | Compare the CPU, including cycle counts, with the SingleStepTests SM83 data (downloads about 170 MB into `tools/sm83-tests/` the first time). |
| `npm run check:roms` | Run Blargg's CPU, timing and `HALT` test ROMs and dmg-acid2 on the emulator (downloads about 1 MB into `tools/test-roms/`). |

## Documentation

- [`docs/assembler.md`](docs/assembler.md): the assembler syntax, supported instructions, the memory map, serial output and limits.
- [`docs/lessons.md`](docs/lessons.md): how to write a lesson, and how the course is organised.
- [`docs/challenges.md`](docs/challenges.md): how to write a challenge.
- [`docs/REVIEW.md`](docs/REVIEW.md): how correctness is verified and how to re-run each check.
- [`CLAUDE.md`](CLAUDE.md): notes for AI coding assistants working in this repo.

## Project layout

```
src/sm83/        assembler.js, cpu.js, machine.js, runner.js, sm83Language.js (editor highlighting)
src/data/        lessons.js + lessons/, challenges.js, the two schemas, cheatsheet.js, solutions.js (tests only, never shipped)
src/components/  UI components      src/hooks/useActivity.js  selection, code, ticks and tab, saved in the browser
e2e/             Playwright tests   tools/  reference checks and samples   docs/  documentation
.github/         CI workflow
```
