// Runs the end-to-end tests with coverage recording on, then prints the report. A fresh coverage-e2e/ folder each time,
// so the figures describe this run only. (Kept as a script so it works the same on every shell.)
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const raw = new URL('../coverage-e2e/raw/', import.meta.url).pathname
if (existsSync(raw)) for (const f of readdirSync(raw)) if (f.endsWith('.json')) unlinkSync(join(raw, f))

const env = { ...process.env, E2E_COVERAGE: '1' }
// a server left over from an ordinary `npm run e2e` would be an unmapped build: the tests must start their own
const test = spawnSync('npx', ['playwright', 'test', ...process.argv.slice(2)], { stdio: 'inherit', env })
const report = spawnSync('node', ['tools/e2e_coverage.mjs'], { stdio: 'inherit', env })
process.exit(test.status || report.status || 0)
