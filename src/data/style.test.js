// The measurable rules from "Writing lessons" in CLAUDE.md. The rest of that section needs a reader.
import { describe, it, expect } from 'vitest'
import lessons from './lessons.js'

const words = (text) => text.split(/\s+/).filter(Boolean).length
// A code span counts as one word, and a colon ends a sentence.
const sentences = (text) => text.replace(/`[^`]*`/g, 'X').split(/\n|(?<=[.?!:])\s+/)

export function styleProblems(l) {
  const problems = []
  const check = (ok, message) => { if (!ok) problems.push(message) }
  const blocks = l.content.filter((b) => b.type === 'text' || b.type === 'tip')
  const prose = blocks.map((b) => b.text)
  const hintText = l.hints.map((h) => h.body)
  const written = [l.intro ?? '', ...prose, ...l.task, ...hintText]
  const everything = [l.title, ...written, ...l.content.flatMap((b) => [b.caption ?? '', ...(b.head ?? []), ...(b.rows ?? []).flat()])]
  const code = [...l.content.filter((b) => b.type === 'code').map((b) => b.code), l.starterCode, ...l.hints.map((h) => h.code ?? '')]

  check(l.intro, 'has no intro')
  check(words(l.intro ?? '') <= 25, 'intro is over 25 words')
  check(l.content.some((b) => b.type === 'text' && /(^|\n)1\. .*\n2\. /.test(b.text)), 'has no numbered list of steps')
  // Linked lists may run long: it has to explain why to use one as well as how.
  check(l.id === 'linked-queue' || prose.reduce((n, t) => n + words(t), 0) <= 200, 'text and tips are over 200 words')
  check(blocks.filter((b) => b.type === 'tip').length <= 2, 'has more than two tips')
  check(l.task.length <= 3, 'has more than three task points')
  check(l.hints.length >= 2 && l.hints.length <= 4, 'needs one to three hints and a spoiler')
  for (const t of prose) for (const p of t.split('\n')) check(words(p) <= 80, `paragraph over 80 words: ${p.slice(0, 40)}`)
  for (const t of written) {
    for (const s of sentences(t)) check(words(s) <= 30, `sentence over 30 words: ${s.slice(0, 40)}`)
    check(!/;\s/.test(t.replace(/`[^`]*`/g, '')), `semicolon: ${t.slice(0, 40)}`)
    check(!/\b(easy|easily|obvious|obviously|simply)\b/i.test(t), `calls something easy: ${t.slice(0, 40)}`)
    check(!/\b\w+(n't|'re|'ve|'ll)\b|\b(it|that|there|what)'s\b/i.test(t.replace(/`[^`]*`/g, '')), `contraction: ${t.slice(0, 40)}`)
  }
  for (const t of everything) check(!/[‘’“”]/.test(t), `curly quote: ${t.slice(0, 40)}`)
  for (const t of hintText) check(!t.includes('`'), `backtick in a hint: ${t.slice(0, 40)}`)
  for (const line of code.join('\n').split('\n')) check(line.length <= 70, `code line over 70 characters: ${line.trim().slice(0, 40)}`)
  return problems
}

describe('lesson writing rules', () => {
  it.each(lessons.map((l) => [l.id, l]))('%s', (_, lesson) => {
    expect(styleProblems(lesson)).toEqual([])
  })

  it('notices a broken rule', () => {
    const bad = { title: 'T', content: [{ type: 'text', text: 'It isn’t easy; no.' }], task: [], starterCode: 'x'.repeat(71), hints: [{ body: 'Use `LD`.' }] }
    expect(styleProblems(bad).length).toBeGreaterThanOrEqual(6)
  })
})
