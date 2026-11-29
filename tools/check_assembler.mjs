// Assembles every reference solution, every worked lesson example and every file in tools/samples
// with our assembler and with RGBDS (`rgbasm` + `rgblink`), and reports any byte difference in the ROM.
//
//   npm run check:assembler        (needs RGBDS on the PATH: `brew install rgbds`, or https://rgbds.gbdev.io)
//
// Exit codes: 0 = all identical, 1 = a difference, 2 = RGBDS is not installed.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import solutions from '../src/data/solutions.js'
import lessons from '../src/data/lessons.js'
import { assemble, CODE_START } from '../src/sm83/assembler.js'
import { IO } from '../src/sm83/registers.js'
import { buildRom } from '../src/sm83/rom.js'

for (const tool of ['rgbasm', 'rgblink', 'rgbfix']) {
  if (spawnSync(tool, ['--version']).error) {
    console.error(`${tool} is not installed (try \`brew install rgbds\`).`)
    process.exit(2)
  }
}

// What the trainer predefines (RGBDS's hardware.inc names, with their real capitalisation) and where it
// puts your code: just after the cartridge header, which the trainer supplies.
const PRELUDE = Object.entries(IO).map(([name, addr]) => `DEF r${name} EQU $${addr.toString(16).toUpperCase()}\n`).join('')
const START = `SECTION "trainer code", ROM0[$${CODE_START.toString(16)}]\n`

const samplesDir = new URL('./samples/', import.meta.url)
const sources = Object.entries(solutions).map(([id, src]) => [`solution:${id}`, src])
for (const l of lessons) {
  l.content.forEach((b, i) => { if (b.type === 'code' && !b.fragment) sources.push([`lesson:${l.id}#${i}`, b.code]) })
}
for (const f of readdirSync(samplesDir).filter((n) => n.endsWith('.asm'))) {
  sources.push([`sample:${f}`, readFileSync(new URL(f, samplesDir), 'utf8')])
}

const dir = mkdtempSync(join(tmpdir(), 'gb-asm-'))
const file = join(dir, 'x.asm')
const obj = join(dir, 'x.o')
const out = join(dir, 'x.bin')
let bad = 0
let count = 0
try {
  for (const [name, src] of sources) {
    // a program that places its own main section at $0150 (as the interrupt lesson does) needs no START line
    const placed = /SECTION\s+"[^"]*"\s*,\s*ROM0\[\$0*150\]/i.test(src)
    writeFileSync(file, PRELUDE + (placed ? '' : START) + src)
    const asm = spawnSync('rgbasm', ['-o', obj, file], { encoding: 'utf8' })
    const warning = asm.status === 0 && /warning:/.test(asm.stderr)
    const link = asm.status === 0 ? spawnSync('rgblink', ['-t', '-p', '0', '-o', out, obj], { encoding: 'utf8' }) : null
    if (asm.status !== 0 || link.status !== 0) {
      console.log(`REJECTED ${name}: ${((asm.status !== 0 ? asm : link).stderr || '').trim().split('\n')[0]}`)
      bad++
      continue
    }
    if (warning) { console.log(`WARNING ${name}: ${asm.stderr.trim().split('\n')[0]}`); bad++ }
    const program = assemble(src)
    const rom = readFileSync(out)
    // compare each emitted block (code at $0150 and up, and any interrupt vectors) at its own address
    const same = program.segments.every((seg) => Buffer.from(seg.bytes).equals(rom.subarray(seg.addr, seg.addr + seg.bytes.length)))
    // the exported cartridge must already be what `rgbfix -v` (which writes the logo and both checksums) would make
    let headerOk = true
    if (program.entry >= CODE_START) {
      const image = buildRom(program)
      writeFileSync(out, image)
      const fix = spawnSync('rgbfix', ['-v', '-p', '0', out], { encoding: 'utf8' })
      headerOk = fix.status === 0 && Buffer.from(image).equals(readFileSync(out))
    }
    count++
    if (!headerOk) { console.log(`HEADER DIFFERS ${name}`); bad++ } else if (same) console.log(`identical ${name} (${program.size} bytes)`)
    else { console.log(`DIFFERENT ${name}`); bad++ }
  }
} finally {
  for (const f of [file, obj, out]) if (existsSync(f)) unlinkSync(f)
  rmdirSync(dir)
}
console.log(bad ? `${bad} problem(s)` : `all ${count} identical`)
process.exit(bad ? 1 : 0)
