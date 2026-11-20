// Checks the CPU core (src/sm83/cpu.js) against the SingleStepTests SM83 data set: for every opcode
// 1000 random starting states with the exact registers, flags, memory and cycle count each instruction must give.
//
//   npm run check:cpu            (downloads ~170 MB into tools/sm83-tests/ the first time, then reuses it)
//   npm run check:cpu -- 27 cb   (only those opcodes; "cb" means the whole CB-prefix set)
//
// Source of the data: https://github.com/SingleStepTests/sm83 (MIT licence).
// Not compared: STOP and HALT (the trainer ends the program there instead of waiting for an interrupt),
// and interrupt handling (not emulated).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Sm83Cpu } from '../src/sm83/cpu.js'

const BASE = 'https://raw.githubusercontent.com/SingleStepTests/sm83/main/v1/'
const dir = new URL('./sm83-tests/', import.meta.url)
mkdirSync(dir, { recursive: true })

const hex2 = (n) => n.toString(16).padStart(2, '0')
const SKIP = new Set(['10', '76', 'cb']) // cb is the prefix, tested as the 'cb xx' set
const INVALID = new Set(['d3', 'db', 'dd', 'e3', 'e4', 'eb', 'ec', 'ed', 'f4', 'fc', 'fd'])
const all = []
for (let i = 0; i < 256; i++) if (!SKIP.has(hex2(i)) && !INVALID.has(hex2(i))) all.push(hex2(i))
for (let i = 0; i < 256; i++) all.push(`cb ${hex2(i)}`)

const wanted = process.argv.slice(2)
const names = wanted.length
  ? all.filter((n) => wanted.some((w) => (w === 'cb' ? n.startsWith('cb') : n === w)))
  : all

async function load(name) {
  const file = new URL(`${name.replace(' ', '_')}.json`, dir)
  if (!existsSync(file)) {
    const res = await fetch(`${BASE}${encodeURIComponent(name)}.json`)
    if (!res.ok) throw new Error(`could not download ${name}: HTTP ${res.status}`)
    writeFileSync(file, Buffer.from(await res.arrayBuffer()))
  }
  return JSON.parse(readFileSync(file))
}

function runCase(c) {
  const mem = new Uint8Array(0x10000)
  for (const [addr, v] of c.initial.ram) mem[addr] = v
  const cpu = new Sm83Cpu({ memory: mem })
  const i = c.initial
  cpu.pc = i.pc; cpu.sp = i.sp; cpu.a = i.a; cpu.f = i.f
  cpu.r[0] = i.b; cpu.r[1] = i.c; cpu.r[2] = i.d; cpu.r[3] = i.e; cpu.r[4] = i.h; cpu.r[5] = i.l
  cpu.ime = !!i.ime
  cpu.step()
  const f = c.final
  const wantCycles = c.cycles.length
  const got = { a: cpu.a, b: cpu.r[0], c: cpu.r[1], d: cpu.r[2], e: cpu.r[3], f: cpu.f, h: cpu.r[4], l: cpu.r[5], pc: cpu.pc, sp: cpu.sp }
  const bad = []
  for (const k of Object.keys(got)) if (got[k] !== f[k]) bad.push(`${k.toUpperCase()}: got ${got[k].toString(16)} want ${f[k].toString(16)}`)
  if (cpu.cycles !== wantCycles) bad.push(`cycles: got ${cpu.cycles} want ${wantCycles}`)
  for (const [addr, v] of f.ram) if (mem[addr] !== v) bad.push(`[${addr.toString(16)}]: got ${mem[addr].toString(16)} want ${v.toString(16)}`)
  return bad
}

let total = 0
let failedCases = 0
const failedOps = []
for (let start = 0; start < names.length; start += 8) {
  const chunk = await Promise.all(names.slice(start, start + 8).map(async (n) => [n, await load(n)]))
  for (const [name, cases] of chunk) {
    let bad = 0
    let example = ''
    for (const c of cases) {
      total++
      const problems = runCase(c)
      if (problems.length) { bad++; failedCases++; example ||= `${c.name} -> ${problems.join('; ')}` }
    }
    if (bad) failedOps.push(`${name}: ${bad}/${cases.length} differ, e.g. ${example}`)
  }
}
console.log(`${total - failedCases}/${total} cases match across ${names.length} opcodes`)
for (const line of failedOps) console.log(`  DIFFERENT ${line}`)
process.exit(failedCases ? 1 : 0)
