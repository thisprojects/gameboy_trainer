// Runs community test ROMs on the emulator in cartridge mode (a real 32 KB ROM, starting at $0100) and reports
// which pass. These are independent checks of the CPU, the timer, the interrupts and the picture processor.
//
//   npm run check:roms             (downloads the ROMs, about 1 MB, into tools/test-roms/ the first time)
//   npm run check:roms -- acid2    (only the ROMs whose name contains "acid2")
//
// Blargg's tests (https://github.com/retrio/gb-test-roms) print "Passed" or "Failed" over the serial port.
// dmg-acid2 (https://github.com/mattcurrie/dmg-acid2, MIT licence) draws a picture that is compared pixel for
// pixel with its reference image. Tests marked `expected: false` are known not to pass yet and are only reported.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { Machine, TICKS_PER_FRAME } from '../src/sm83/machine.js'
import { WIDTH, HEIGHT } from '../src/sm83/ppu.js'

const dir = new URL('./test-roms/', import.meta.url)
mkdirSync(dir, { recursive: true })

const BLARGG = 'https://raw.githubusercontent.com/retrio/gb-test-roms/master/'
const ACID = 'https://github.com/mattcurrie/dmg-acid2/releases/latest/download/dmg-acid2.gb'
const ACID_REF = 'https://raw.githubusercontent.com/mattcurrie/dmg-acid2/master/img/reference-dmg.png'

const cpuInstrs = [
  '01-special', '02-interrupts', '03-op sp,hl', '04-op r,imm', '05-op rp', '06-ld r,r', '07-jr,jp,call,ret,rst',
  '08-misc instrs', '09-op r,r', '10-bit ops', '11-op a,(hl)',
]
const tests = [
  ...cpuInstrs.map((n) => ({ name: `cpu_instrs ${n}`, url: `${BLARGG}cpu_instrs/individual/${encodeURIComponent(`${n}.gb`)}`, kind: 'serial', expected: true })),
  { name: 'instr_timing', url: `${BLARGG}instr_timing/instr_timing.gb`, kind: 'serial', expected: true },
  { name: 'interrupt_time', url: `${BLARGG}interrupt_time/interrupt_time.gb`, kind: 'serial', expected: false },
  { name: 'halt_bug', url: `${BLARGG}halt_bug.gb`, kind: 'serial', expected: true },
  { name: 'mem_timing 01-read_timing', url: `${BLARGG}mem_timing/individual/01-read_timing.gb`, kind: 'serial', expected: false },
  { name: 'mem_timing 02-write_timing', url: `${BLARGG}mem_timing/individual/02-write_timing.gb`, kind: 'serial', expected: false },
  { name: 'dmg-acid2', url: ACID, kind: 'acid2', expected: true },
]

async function download(url, file) {
  const path = new URL(file, dir)
  if (!existsSync(path)) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`could not download ${url}: HTTP ${res.status}`)
    writeFileSync(path, Buffer.from(await res.arrayBuffer()))
  }
  return readFileSync(path)
}

// A small PNG reader (greyscale, palette or colour at 1-8 bits, not interlaced) so the reference image needs no
// packages. Returns grey levels 0-255.
function readPng(buf) {
  let pos = 8
  let header
  let palette = null
  const idat = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    const body = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') header = { w: body.readUInt32BE(0), h: body.readUInt32BE(4), depth: body[8], colour: body[9], interlace: body[12] }
    else if (type === 'PLTE') palette = body
    else if (type === 'IDAT') idat.push(body)
    pos += 12 + len
  }
  if (header.interlace || header.depth > 8) throw new Error('unsupported PNG')
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[header.colour]
  const raw = inflateSync(Buffer.concat(idat))
  const bpp = Math.max(1, (header.depth * channels) >> 3) // bytes per pixel for the filters
  const stride = Math.ceil((header.w * header.depth * channels) / 8)
  const out = Buffer.alloc(stride * header.h)
  for (let y = 0; y < header.h; y++) {
    const filter = raw[y * (stride + 1)]
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i]
      const a = i >= bpp ? out[y * stride + i - bpp] : 0
      const b = y ? out[(y - 1) * stride + i] : 0
      const c = y && i >= bpp ? out[(y - 1) * stride + i - bpp] : 0
      const p = a + b - c
      const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      out[y * stride + i] = (x + [0, a, b, (a + b) >> 1, paeth][filter]) & 0xff
    }
  }
  const grey = new Uint8Array(header.w * header.h)
  const max = (1 << header.depth) - 1
  for (let y = 0; y < header.h; y++) {
    for (let x = 0; x < header.w; x++) {
      let v
      if (header.depth < 8) { // several pixels per byte (greyscale or palette index)
        const bit = x * header.depth
        v = (out[y * stride + (bit >> 3)] >> (8 - header.depth - (bit & 7))) & max
        grey[y * header.w + x] = header.colour === 3 ? Math.round((palette[v * 3] + palette[v * 3 + 1] + palette[v * 3 + 2]) / 3) : Math.round((v * 255) / max)
      } else {
        const p = y * stride + x * channels
        if (header.colour === 3) grey[y * header.w + x] = Math.round((palette[out[p] * 3] + palette[out[p] * 3 + 1] + palette[out[p] * 3 + 2]) / 3)
        else if (channels >= 3) grey[y * header.w + x] = Math.round((out[p] + out[p + 1] + out[p + 2]) / 3)
        else grey[y * header.w + x] = out[p]
      }
    }
  }
  return { w: header.w, h: header.h, grey }
}

// Turns grey levels into shades 0 (lightest) to 3 (darkest) by ranking the distinct levels in the picture.
function toShades(grey) {
  const levels = [...new Set(grey)].sort((a, b) => b - a)
  return Uint8Array.from(grey, (g) => Math.min(3, levels.indexOf(g)))
}

// Newer Blargg ROMs also leave their result in cartridge RAM: a signature at $A001, a status at $A000 (0x80 while
// running, 0 for a pass) and the text from $A004.
function ramResult(m) {
  const mem = m.memory
  if (mem[0xa001] !== 0xde || mem[0xa002] !== 0xb0 || mem[0xa003] !== 0x61) return { done: false, text: '' }
  let text = ''
  for (let a = 0xa004; mem[a] && a < 0xc000; a++) text += String.fromCharCode(mem[a])
  return { done: mem[0xa000] !== 0x80, status: mem[0xa000], text }
}

async function runSerial(rom) {
  const m = new Machine({ cartridge: true })
  m.loadCartridge(rom)
  const started = Date.now()
  let steps = 0
  while (steps < 4e8 && Date.now() - started < 240000) {
    m.run(2e6)
    steps += 2e6
    if (/Passed|Failed/.test(m.output)) break
    if (ramResult(m).done) break
  }
  const ram = ramResult(m)
  const text = (m.output.trim() || ram.text).trim()
  const pass = ram.done ? ram.status === 0 : /Passed/.test(text) && !/Failed/.test(text)
  return { pass, detail: text.replace(/\s+/g, ' ').slice(-120) || '(no result)', ticks: m.clock }
}

async function runAcid(rom) {
  const m = new Machine({ cartridge: true })
  m.loadCartridge(rom)
  while (m.frames < 12) m.run(50000, m.clock + TICKS_PER_FRAME)
  const ref = readPng(await download(ACID_REF, 'reference-dmg.png'))
  const want = toShades(ref.grey)
  const got = m.lastFrame
  let bad = 0
  for (let i = 0; i < WIDTH * HEIGHT; i++) if (got[i] !== want[i]) bad++
  return { pass: ref.w === WIDTH && ref.h === HEIGHT && bad === 0, detail: `${bad} of ${WIDTH * HEIGHT} pixels differ` }
}

const only = process.argv.slice(2)
let unexpected = 0
for (const t of tests) {
  if (only.length && !only.some((o) => t.name.includes(o))) continue
  let result
  try {
    const rom = await download(t.url, `${t.name.replace(/[^a-z0-9]+/gi, '_')}.gb`)
    result = await (t.kind === 'serial' ? runSerial : runAcid)(rom)
  } catch (err) {
    result = { pass: false, detail: `error: ${err.message}` }
  }
  const verdict = result.pass ? 'PASS' : t.expected ? 'FAIL' : 'fail (not expected to pass yet)'
  if (!result.pass && t.expected) unexpected++
  console.log(`${verdict.padEnd(8)} ${t.name}: ${result.detail}`)
}
console.log(unexpected ? `${unexpected} expected-to-pass ROM(s) failed` : 'every expected-to-pass ROM passed')
process.exit(unexpected ? 1 : 0)
