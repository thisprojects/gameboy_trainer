// The course, in teaching order, one file per module in ./lessons/. To add a lesson, append
// an object that follows the schema documented in lessonSchema.js (guide: docs/lessons.md).
// Every lesson's last hint is a spoiler with the full solution; the unit tests run it, run
// every worked example, and check the starter code fails, so a lesson is proven solvable and
// its examples are proven to work.
//
// Output goes out of the Game Boy serial port (rSB, rSC), the way Game Boy test ROMs print; the
// `putc` routine in lessons/helpers.js wraps it. See docs/assembler.md.

import values from './lessons/m1-values.js'
import changing from './lessons/m2-changing.js'
import output from './lessons/m3-output.js'
import conditions from './lessons/m4-conditions.js'
import loops from './lessons/m5-loops.js'
import subroutines from './lessons/m6-subroutines.js'
import data from './lessons/m7-data.js'
import hardware from './lessons/m8-hardware.js'
import hardware2 from './lessons/m9-hardware2.js'

const lessons = [...values, ...changing, ...output, ...conditions, ...loops, ...subroutines, ...data, ...hardware, ...hardware2]

export default lessons
