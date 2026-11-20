# Verification and review notes

How the project's correctness is checked, and how to re-run each check. Numbers are deliberately not recorded here; the commands print current ones.

| What | How to re-run | Notes |
| --- | --- | --- |
| Unit and component tests, coverage thresholds | `npm test` | Thresholds are in `vite.config.js`. Includes every lesson and challenge (the solution passes, the starter fails, every worked example runs) and every cheat-sheet pattern. |
| Lint | `npm run lint` | |
| Browser tests | `npm run e2e` | Headless Playwright Chromium. Types every reference solution into the real editor; also checks layout (including phone sizes), keyboard use, accessibility names, contrast, console health, hints, saving, errors and that no solution ships in the bundle. |
| Browser test coverage | `npm run e2e:coverage` | Runs the browser tests with Chromium's JavaScript coverage on and maps it to `src/` through the build's source maps (made only for this run, via `E2E_COVERAGE=1`). Prints a per-file line coverage table with the uncovered lines, and writes `coverage-e2e/summary.json`. It is a line measure (a line counts as covered if any code on it ran), so it can overstate a line with several branches, and it is separate from the unit-test coverage that `npm test` reports. It is a report, not a gate: there is no threshold. Without `E2E_COVERAGE` the tests behave as usual. |
| Assembler against RGBDS | `npm run check:assembler` | Needs `rgbasm` and `rgblink` (`brew install rgbds`). Covers every reference solution, every worked lesson example and `tools/samples/*.asm`, which exercise every instruction form. It found real differences while the course was written: RGBDS 1.0 adds no `NOP` after `HALT`, wants `DEF name EQU`, `'A'` character literals and `LDH [C],A`, and rejects labels named like instructions. The trainer follows RGBDS 1.0.4. |
| CPU against the SingleStepTests SM83 data | `npm run check:cpu` | Downloads about 170 MB into `tools/sm83-tests/` the first time. 1000 random cases per opcode (registers, flags, memory and cycle count) for every valid opcode and the whole CB-prefix set. `STOP` and `HALT` are skipped (the trainer ends the program there). Interrupts, the screen clock, the timer and the picture are checked by the test ROMs below and by `src/sm83/hardware.test.js`. Pass opcodes to check a few, e.g. `npm run check:cpu -- 27 cb`. |
| Test ROMs | `npm run check:roms` | Runs community ROMs on the emulator in cartridge mode (a real 32 KB ROM from `$0100`). Downloads about 1 MB into `tools/test-roms/` the first time. **Passing:** Blargg's `cpu_instrs` (all 11 individual ROMs), `instr_timing` (instruction cycle counts, using the timer), `halt_bug`, and `dmg-acid2` (the picture, compared pixel for pixel with the reference image: background, window, sprites, priorities and `STAT` timing). **Known not to pass:** `interrupt_time` (the exact cycles an interrupt takes to start) and `mem_timing` (the cycle at which each read and write happens inside an instruction; the emulator counts whole instructions). These are printed as "not expected to pass yet". |

CI (`.github/workflows/ci.yml`) runs all of these. Its permissions are read-only, actions are pinned to commit hashes, and Dependabot (`.github/dependabot.yml`) proposes updates; `@playwright/test` is excluded from updates on purpose. It has not been run on GitHub yet (the project has no remote), so the RGBDS download step in particular is untested.

## Known limits

- Programs run on the main thread. Runaway loops stop at the step limit within milliseconds and sizes are capped, so a Web Worker is not needed yet.
- Each test case re-assembles the source.
- What is not emulated (sound, memory bank controllers, the finer points of mode 3, the `interrupt_time` and `mem_timing` details) is listed in `docs/assembler.md`. A program's result picture is drawn from the final state of video memory; use Play in the sandbox to watch a frame-by-frame animation.
- Completion ticks are per browser (local storage); there are no accounts or sync.
- A few tasks have a single test case because their result is fixed (a program that always prints the same text, for example).
- The assembler is case-insensitive about labels but RGBDS is not; keep your own capitalisation consistent.
