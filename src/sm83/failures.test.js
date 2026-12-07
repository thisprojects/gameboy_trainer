import { describe, it, expect } from 'vitest'
import { runChallenge } from './runner.js'

const one = (expect_, source) => runChallenge({ tests: [{ name: 't', expect: expect_ }] }, source).results[0].failures[0]

describe('long failures', () => {
  it('report only the first wrong byte of a long memory check', () => {
    const failure = one({ memory: { 0xc100: Array(20).fill(0) } }, 'LD A,1\nLD [$C103],A\nHALT')
    expect(failure.what).toMatch(/\(byte 4 of 20 checked from /)
    expect(failure).toMatchObject({ expected: '0', actual: '1' })
  })
  it('show the part of a long output around the first difference', () => {
    const failure = one({ output: '*'.repeat(600) }, "LD A,'*'\nLDH [rSB],A\nLD A,$81\nLDH [rSC],A\nHALT")
    expect(failure.what).toBe('output (first difference at character 2)')
    expect(failure.expected).toBe(`${'*'.repeat(60)}… (600 characters)`)
  })
})
