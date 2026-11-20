import { test as base, expect } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

// The end-to-end tests import `test` from here instead of from Playwright. With E2E_COVERAGE=1 (npm run e2e:coverage)
// every test also records which parts of the app's JavaScript ran in Chromium, and the raw results go to
// coverage-e2e/raw/. tools/e2e_coverage.mjs turns them into a per-file report. Without the variable this is just
// Playwright's own `test`.
const collect = !!process.env.E2E_COVERAGE
const rawDir = new URL('../coverage-e2e/raw/', import.meta.url)

export const test = base.extend({
  page: async ({ page }, provide) => {
    if (!collect) {
      await provide(page)
      return
    }
    // keep counting across a page.reload(), which several tests do
    await page.coverage.startJSCoverage({ resetOnNavigation: false })
    await provide(page)
    const entries = await page.coverage.stopJSCoverage()
    mkdirSync(rawDir, { recursive: true })
    const slim = entries.filter((e) => /\/assets\/.*\.js$/.test(e.url)).map(({ url, functions }) => ({ url, functions }))
    writeFileSync(new URL(`${randomUUID()}.json`, rawDir), JSON.stringify(slim))
  },
})

export { expect }
