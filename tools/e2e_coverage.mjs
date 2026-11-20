// Turns the raw Chromium coverage the end-to-end tests recorded (coverage-e2e/raw/, written by e2e/fixtures.js) into a
// per-file line coverage report for the source in src/.
//
//   npm run e2e:coverage            (runs the end-to-end tests with coverage on, then runs this)
//
// How it works: Chromium reports which byte ranges of the built bundle ran. This unions that over every test, then
// uses the build's source map (dist/assets/*.js.map, made when E2E_COVERAGE is set) to ask, for each line of each
// source file, whether any piece of generated code that came from it ran. It is a line measure: a line counts as
// covered if some code on it ran, so it can overstate coverage for a line with several branches. Unit-test coverage
// (npm test) is a separate measurement and also counts branches.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { SourceMapConsumer } from 'source-map-js'

const root = new URL('../', import.meta.url).pathname
const rawDir = join(root, 'coverage-e2e/raw')
const assets = join(root, 'dist/assets')
if (!existsSync(rawDir)) {
  console.error('No coverage-e2e/raw/: run `npm run e2e:coverage` first.')
  process.exit(2)
}

// 1. which characters of each bundle ran in at least one test
const covered = new Map() // bundle file name -> Uint8Array of 0/1 per character
const bundleText = new Map()
const load = (name) => {
  if (!bundleText.has(name)) {
    bundleText.set(name, readFileSync(join(assets, name), 'utf8'))
    covered.set(name, new Uint8Array(bundleText.get(name).length))
  }
  return covered.get(name)
}
let runs = 0
for (const file of readdirSync(rawDir).filter((f) => f.endsWith('.json'))) {
  runs++
  for (const entry of JSON.parse(readFileSync(join(rawDir, file)))) {
    const name = entry.url.split('/').pop()
    if (!existsSync(join(assets, name))) continue
    const total = load(name)
    // within one run, an inner range (a block that did not execute) overrides the function that contains it
    const mine = new Uint8Array(total.length)
    const ranges = entry.functions.flatMap((f) => f.ranges).sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset)
    for (const r of ranges) mine.fill(r.count > 0 ? 1 : 0, r.startOffset, Math.min(r.endOffset, mine.length))
    for (let i = 0; i < mine.length; i++) if (mine[i]) total[i] = 1
  }
}

// 2. which source lines that covers
const lines = new Map() // repo-relative source file -> Map(line -> covered?)
for (const [name, flags] of covered) {
  const mapFile = join(assets, `${name}.map`)
  if (!existsSync(mapFile)) {
    console.error(`No source map for ${name}: the build must be made with E2E_COVERAGE=1 (npm run e2e:coverage does this).`)
    process.exit(2)
  }
  const text = bundleText.get(name)
  const lineStart = [0]
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStart.push(i + 1)
  const consumer = new SourceMapConsumer(JSON.parse(readFileSync(mapFile, 'utf8')))
  consumer.eachMapping((m) => {
    if (!m.source || m.originalLine == null) return
    const file = relative(root, resolve(assets, m.source))
    if (!file.startsWith('src/') || /\.test\.jsx?$/.test(file) || file.startsWith('src/test/')) return
    const offset = lineStart[m.generatedLine - 1] + m.generatedColumn
    const perFile = lines.get(file) ?? new Map()
    lines.set(file, perFile)
    perFile.set(m.originalLine, (perFile.get(m.originalLine) ?? false) || flags[offset] === 1)
  })
}

// 3. report
const ranges = (nums) => {
  const out = []
  for (let i = 0; i < nums.length; i++) {
    let j = i
    while (nums[j + 1] === nums[j] + 1) j++
    out.push(i === j ? `${nums[i]}` : `${nums[i]}-${nums[j]}`)
    i = j
  }
  return out.join(', ')
}
// content files: lesson text, challenge text and the cheat sheet are data that runs when the page loads, so they would
// inflate the figure; the second total leaves them out.
const isData = (f) => /^src\/data\/(lessons\/|challenges\.js|cheatsheet\.js)/.test(f)
const rows = [...lines.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([file, map]) => {
  const all = [...map.keys()].sort((a, b) => a - b)
  const hit = all.filter((l) => map.get(l))
  return { file, lines: all.length, covered: hit.length, missed: all.filter((l) => !map.get(l)) }
})
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : '-').padStart(5)
console.log(`End-to-end line coverage (${runs} tests recorded)\n`)
console.log('File'.padEnd(44), 'Lines'.padStart(6), 'Hit'.padStart(6), '    %', ' Uncovered lines')
for (const r of rows) console.log(r.file.padEnd(44), String(r.lines).padStart(6), String(r.covered).padStart(6), pct(r.covered, r.lines), '', ranges(r.missed).slice(0, 60))
const sum = (list) => list.reduce((t, r) => ({ lines: t.lines + r.lines, covered: t.covered + r.covered }), { lines: 0, covered: 0 })
const all = sum(rows)
const logic = sum(rows.filter((r) => !isData(r.file)))
console.log(`\nAll of src/                      ${String(all.lines).padStart(6)} lines, ${all.covered} hit, ${pct(all.covered, all.lines).trim()}%`)
console.log(`Excluding lesson/challenge text  ${String(logic.lines).padStart(6)} lines, ${logic.covered} hit, ${pct(logic.covered, logic.lines).trim()}%`)

// the source files that never appear in the bundle at all (not loaded by the app, or removed by the build)
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
const missing = walk(join(root, 'src'))
  .map((f) => relative(root, f))
  .filter((f) => /\.jsx?$/.test(f) && !/\.test\.jsx?$/.test(f) && !f.startsWith('src/test/') && !lines.has(f) && f !== 'src/data/solutions.js')
if (missing.length) console.log(`\nIn src/ but not in the bundle: ${missing.join(', ')}`)

mkdirSync(join(root, 'coverage-e2e'), { recursive: true })
writeFileSync(join(root, 'coverage-e2e/summary.json'), JSON.stringify({ tests: runs, all, excludingData: logic, files: rows }, null, 2))
console.log('\nWritten to coverage-e2e/summary.json')
