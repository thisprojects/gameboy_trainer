import { describe, it, expect } from 'vitest'
import { PARADIGMS, MNEMONICS } from './cheatsheet.js'
import { runProgram } from '../sm83/runner.js'

// What each example prints, so the comments on the page are checked too.
const OUTPUT = {
  'counted-loop': '54321', 'count-up': '12345', while: '5', nested: '****\n****\n****\n',
  'loop-16': '', 'if-else': 'L', equal: '=', max: '9', 'bit-test': '1', array: '8',
  string: 'Hello', subroutine: '6', stack: '', copy: 'H', multiply: '',
  search: 'Y', record: '7', bcd: '', vblank: '',
  'tile-load': '', 'text-tiles': '', sprite: '', joypad: '', 'frame-loop': '', 'vblank-irq': '', 'timer-irq': '',
}

describe('cheat sheet data', () => {
  it('has an expected output for every example', () => {
    expect(Object.keys(OUTPUT).sort()).toEqual(PARADIGMS.map((p) => p.id).sort())
  })

  it.each(PARADIGMS.map((p) => [p.title, p]))('example "%s" runs to HALT with the documented output', (_t, p) => {
    const run = runProgram(p.code)
    expect(run.halted).toBe(true)
    expect(run.output).toBe(OUTPUT[p.id])
  })

  it('leaves the registers the comments promise', () => {
    const regs = (id) => runProgram(PARADIGMS.find((p) => p.id === id).code).machine.getRegisters()
    expect(regs('loop-16').HL).toBe(300)
    expect(regs('stack').BC).toBe(0x0509)
    expect(regs('multiply').A).toBe(42)
    expect(regs('vblank').A).toBe(144)
  })

  it('leaves BCD addition corrected', () => {
    expect(runProgram(PARADIGMS.find((p) => p.id === 'bcd').code).machine.getRegisters().A).toBe(0x47)
  })

  it('has non-empty mnemonic groups', () => {
    for (const g of MNEMONICS) expect(g.rows.length).toBeGreaterThan(0)
  })

  it('names the Z80 instructions that are missing, and does not list them as supported', () => {
    const missing = MNEMONICS.find((g) => g.title === 'Missing from the Z80')
    expect(missing.rows.map((r) => r[0]).join(' ')).toContain('DJNZ')
    const supported = MNEMONICS.filter((g) => g !== missing).flatMap((g) => g.rows.map((r) => r[0])).join(' ')
    for (const gone of ['DJNZ', 'LDIR', 'CPIR', 'NEG', 'EXX', 'IX']) expect(supported).not.toMatch(new RegExp(`\\b${gone}\\b`))
  })
})
