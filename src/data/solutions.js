// Reference solutions, one per lesson or challenge id. Used by the unit tests only and never
// imported by the app, so they are not included in the shipped bundle.
//
// A lesson's solution is its spoiler hint (that code ships in the app by design, hidden until
// opened). A challenge's solution is its spoiler code with the comments taken out, so the two cannot
// drift apart, and the commented text that ships in the bundle is never the text the tests run.

import lessons from './lessons.js'
import challenges from './challenges.js'

const withoutComments = (code) => code.split('\n').map((line) => line.replace(/\s*;.*$/, '').trimEnd()).join('\n')

export const challengeSolutions = Object.fromEntries(challenges.map((c) => [c.id, withoutComments(c.hints.at(-1).code)]))

export const lessonSolutions = Object.fromEntries(lessons.map((l) => [l.id, l.hints.at(-1).code]))

const solutions = { ...lessonSolutions, ...challengeSolutions }

export default solutions
