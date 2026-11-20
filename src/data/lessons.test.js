import { describe, it, expect } from 'vitest'
import lessons from './lessons.js'
import challenges from './challenges.js'
import solutions from './solutions.js'
import { validateLessons } from './lessonSchema.js'
import { runChallenge, runProgram } from '../sm83/runner.js'
import { assemble } from '../sm83/assembler.js'
import { PUTC } from './lessons/helpers.js'
import { assembleRom } from '../sm83/rom.js'
import { Machine } from '../sm83/machine.js'

// A snippet is assembled on its own, so give it a HALT, and the putc routine if it calls one it does not define.
const complete = (src) => {
  const withHalt = /\bhalt\b/i.test(src) ? src : `${src}\n        HALT`
  return /\bputc\b/i.test(src) && !/^putc:/im.test(src) ? `${withHalt}\n${PUTC}` : withHalt
}

describe('lessons data', () => {
  it('follows the schema, with ids that are unique across lessons and challenges', () => {
    expect(validateLessons(lessons, challenges)).toEqual([])
  })

  it('has at least one lesson in each module, grouped together in order', () => {
    const modules = lessons.map((l) => l.module)
    const order = [...new Set(modules)]
    expect(modules).toEqual([...modules].sort((a, b) => order.indexOf(a) - order.indexOf(b)))
  })

  describe.each(lessons.map((l) => [l.id, l]))('%s', (_id, lesson) => {
    it('its reference solution passes every test', () => {
      const result = runChallenge(lesson, solutions[lesson.id])
      expect(result.error).toBeUndefined()
      expect(result.results.filter((r) => !r.passed)).toEqual([])
      expect(result.passed).toBe(true)
    })

    it('the starter code does not already pass', () => {
      expect(runChallenge(lesson, lesson.starterCode).passed).toBe(false)
    })

    it('ends with a spoiler hint whose code is a working solution', () => {
      const last = lesson.hints.at(-1)
      expect(last.spoiler).toBe(true)
      expect(lesson.hints.length).toBeGreaterThanOrEqual(2)
      expect(runChallenge(lesson, last.code).passed).toBe(true)
    })

    it('every worked example runs, or at least assembles', () => {
      for (const block of lesson.content.filter((b) => b.type === 'code' || b.type === 'compare')) {
        const source = block.type === 'compare' ? block.asm : block.code
        const fragment = block.type === 'compare' || block.fragment
        if (fragment) {
          expect(() => assemble(complete(source)), source).not.toThrow()
        } else {
          const run = runProgram(source)
          expect(run.halted, source).toBe(true)
          if (block.prints !== undefined) expect(run.output, source).toBe(block.prints)
        }
      }
    })
  })
})

// A worked example must behave the same when saved as a cartridge and run on a console-like machine (real boot
// state, HALT that wakes for a pending interrupt, writes to ROM ignored), or the lesson teaches something that
// only works in the trainer.
describe('worked examples as exported cartridges', () => {
  const examples = lessons.flatMap((l) => l.content.map((b, i) => [`${l.id} #${i}`, b]).filter(([, b]) => b.type === 'code' && !b.fragment && b.prints !== undefined))
  it.each(examples)('%s prints the same output', (_name, block) => {
    const m = new Machine({ cartridge: true })
    m.loadCartridge(assembleRom(block.code))
    m.run(2e6)
    expect(m.output).toBe(block.prints)
  })
})
