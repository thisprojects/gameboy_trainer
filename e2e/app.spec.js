import { test, expect } from './fixtures.js'
import challenges from '../src/data/challenges.js'
import lessons from '../src/data/lessons.js'
import solutions, { challengeSolutions } from '../src/data/solutions.js'
import { setCode, run, results, choose, editor, menu, openChallenges, openLessons } from './helpers.js'

// Most tests below exercise the challenges, so start on that tab. The lessons have their own section.
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await openChallenges(page)
})

test.describe('layout', () => {
  test('instructions take about 30% and the editor about 70%, and the editor has real height', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop layout only')
    const pane = await page.getByRole('complementary', { name: 'Instructions' }).boundingBox()
    const editorBox = await page.getByRole('region', { name: 'Code editor' }).boundingBox()
    const total = pane.width + editorBox.width
    expect(pane.width / total).toBeCloseTo(0.3, 1)
    expect(editorBox.height).toBeGreaterThan(200) // guards against CodeMirror collapsing to 0 height
    await expect(editor(page)).toBeVisible()
  })

  for (const [width, height] of [[390, 740], [390, 600], [320, 568]]) {
    test(`leaves the editor usable on a ${width}x${height} phone`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      const box = await page.getByRole('region', { name: 'Code editor' }).boundingBox()
      expect(box.height).toBeGreaterThanOrEqual(150) // it used to shrink to 45-150px
      const results = await page.getByRole('region', { name: 'Results' }).boundingBox()
      expect(results.height).toBeLessThan(box.height)
    })
  }

  test('has no horizontal scrolling on a phone-sized screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    await expect(page.getByRole('button', { name: 'Run' })).toBeVisible()
  })
})

test.describe('challenge menu', () => {
  for (const [width, height] of [[1280, 720], [390, 740], [320, 568]]) {
    test(`opens below its button, inside the page, at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      const button = menu(page)
      await button.click()
      const list = page.getByRole('listbox')
      await expect(list).toBeVisible()
      const b = await button.boundingBox()
      const l = await list.boundingBox()
      expect(l.y).toBeGreaterThanOrEqual(b.y + b.height - 1)
      expect(l.x).toBeGreaterThanOrEqual(0)
      expect(l.x + l.width).toBeLessThanOrEqual(width)
      expect(l.y + l.height).toBeLessThanOrEqual(height)
    })
  }
})

test.describe('lessons', () => {
  test.beforeEach(async ({ page }) => {
    await openLessons(page)
  })

  test('opens on the first lesson and walks through them with Next and Previous', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 2, name: lessons[0].title })).toBeVisible()
    await expect(page.getByRole('button', { name: /Previous/ })).toBeDisabled()
    await page.getByRole('button', { name: /Next/ }).click()
    await expect(page.getByRole('heading', { level: 2, name: lessons[1].title })).toBeVisible()
    await expect(editor(page)).toContainText('B already holds a number')
    await page.getByRole('button', { name: /Previous/ }).click()
    await expect(page.getByRole('heading', { level: 2, name: lessons[0].title })).toBeVisible()
  })

  test('lists every lesson under its module heading', async ({ page }) => {
    await menu(page).click()
    await expect(page.getByRole('option')).toHaveCount(lessons.length)
    for (const module of new Set(lessons.map((l) => l.module))) await expect(page.getByText(module, { exact: true }).first()).toBeVisible()
  })

  test('ticks a lesson when its task passes, and keeps the tick after a reload', async ({ page }) => {
    await setCode(page, solutions[lessons[0].id])
    await run(page)
    await expect(results(page)).toContainText('All tests passed')
    await expect(page.getByText('✓ Done')).toBeVisible()
    await page.reload()
    await expect(page.getByText('✓ Done')).toBeVisible()
  })

  test('the last lesson leads to the challenges', async ({ page }) => {
    await choose(page, lessons.at(-1).id)
    await page.getByRole('button', { name: 'Go to Challenges →' }).click()
    await expect(page.getByRole('tab', { name: 'Challenges' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('heading', { level: 2, name: challenges[0].title })).toBeVisible()
  })

  test('remembers the tab and the place in each tab after a reload', async ({ page }) => {
    await page.getByRole('button', { name: /Next/ }).click()
    await page.reload()
    await expect(page.getByRole('heading', { level: 2, name: lessons[1].title })).toBeVisible()
  })

  test('keeps the hint hidden and shows the solution only when the spoiler is opened', async ({ page }) => {
    const spoiler = lessons[0].hints.at(-1)
    await expect(page.locator('aside pre', { hasText: spoiler.code.split('\n')[1].trim() })).toHaveCount(0)
    await page.getByRole('button', { name: spoiler.title }).click()
    await expect(page.locator('aside pre', { hasText: spoiler.code.split('\n')[1].trim() })).toBeVisible()
  })

  for (const [width, height] of [[1280, 720], [390, 740], [320, 568]]) {
    test(`fits a ${width}x${height} screen with no sideways scrolling and the menu below its button`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
      await menu(page).click()
      const b = await menu(page).boundingBox()
      const l = await page.getByRole('listbox').boundingBox()
      expect(l.y).toBeGreaterThanOrEqual(b.y + b.height - 1)
      expect(l.x + l.width).toBeLessThanOrEqual(width)
      expect(l.y + l.height).toBeLessThanOrEqual(height)
    })
  }
})

test.describe('instructions', () => {
  test('lists every challenge and switches between them', async ({ page }) => {
    await menu(page).click()
    await expect(page.getByRole('option')).toHaveCount(challenges.length)
    await page.keyboard.press('Escape')
    await choose(page, challenges[3].id)
    await expect(page.getByRole('heading', { level: 2, name: challenges[3].title })).toBeVisible()
  })

  test('keeps hints hidden until they are opened', async ({ page }) => {
    const first = challenges[0].hints[0]
    await expect(page.getByText(first.body)).toHaveCount(0)
    await page.getByRole('button', { name: first.title }).click()
    await expect(page.getByText(first.body)).toBeVisible()
    await page.getByRole('button', { name: first.title }).click()
    await expect(page.getByText(first.body)).toHaveCount(0)
  })

  test('does not bundle the solutions.js reference solutions', async ({ page }) => {
    const urls = await page.evaluate(() => [...document.scripts].map((el) => el.src).filter(Boolean))
    expect(urls.length).toBeGreaterThan(0)
    const bundle = (await Promise.all(urls.map(async (u) => (await page.request.get(u)).text()))).join('\n')
    expect(bundle).toContain('Game Boy') // control: we really did download the app code
    // The annotated code inside each "Spoiler" hint is shipped on purpose (hidden until opened);
    // what must stay out is solutions.js itself, which tests import and app code must not.
    for (const [id, src] of Object.entries(challengeSolutions)) {
      expect(bundle, `solution ${id}`).not.toContain(src)
      expect(bundle, `solution ${id} (escaped)`).not.toContain(JSON.stringify(src).slice(1, -1))
    }
  })

  test('marks the solution hint as a spoiler and hides its code until opened', async ({ page }) => {
    const spoiler = challenges[0].hints.at(-1)
    const button = page.getByRole('button', { name: spoiler.title })
    await expect(button).toBeVisible()
    await expect(page.locator('pre')).toHaveCount(0)
    await button.click()
    await expect(page.locator('pre')).toContainText(spoiler.code.split('\n')[1].trim())
  })

  test('never shows a reference solution on the page', async ({ page }) => {
    const body = await page.locator('body').innerText()
    for (const src of Object.values(solutions)) expect(body).not.toContain(src.trim())
  })
})

// These use the first lesson (a registers exercise: A = 42 and D = 9), whose results are easy to read.
test.describe('running code', () => {
  test.beforeEach(async ({ page }) => {
    await openLessons(page)
  })

  test('fails the starter code, then passes once the program is correct', async ({ page }) => {
    await expect(results(page)).toContainText('Press Run')
    await run(page)
    await expect(results(page)).toContainText('Some tests failed.')
    await setCode(page, solutions[lessons[0].id])
    await run(page)
    await expect(results(page)).toContainText('All tests passed')
  })

  test('shows expected and actual values for a wrong answer', async ({ page }) => {
    await setCode(page, '        LD A,7\n        HALT\n')
    await run(page)
    await expect(results(page)).toContainText('Some tests failed.')
    await expect(results(page)).toContainText('register A')
    await expect(results(page)).toContainText('expected: 42')
    await expect(results(page)).toContainText('actual: 7')
  })

  test('shows assembly errors with a line number', async ({ page }) => {
    await setCode(page, '        FROBNICATE A\n        HALT\n')
    await run(page)
    await expect(page.getByRole('alert')).toContainText(/Line 1.*Unknown instruction/)
  })

  test('reports a program that never halts', async ({ page }) => {
    await setCode(page, 'loop:   JR loop\n')
    await run(page)
    await expect(results(page)).toContainText('did not finish')
  })

  test('clears the old verdict as soon as the code is edited', async ({ page }) => {
    await run(page)
    await expect(results(page)).toContainText('Some tests failed.')
    await editor(page).click()
    await page.keyboard.type(' ')
    await expect(results(page)).toContainText('Press Run')
  })

  test('requires a real subroutine for the subroutine lesson', async ({ page }) => {
    await choose(page, 'subroutine')
    await setCode(page, '        ADD A,A\n        ADD A,A\n        ADD A,A\n        HALT\n')
    await run(page)
    await expect(results(page)).toContainText('subroutine "double"')
    await setCode(page, solutions.subroutine)
    await run(page)
    await expect(results(page)).toContainText('All tests passed')
  })
})

test.describe('keyboard and accessibility', () => {
  test('Ctrl/Cmd+Enter runs the program without adding a line to the editor', async ({ page }) => {
    await openLessons(page)
    await setCode(page, solutions[lessons[0].id])
    const before = await page.locator('.cm-line').count()
    await page.keyboard.press('ControlOrMeta+Enter')
    await expect(results(page)).toContainText('All tests passed')
    expect(await page.locator('.cm-line').count()).toBe(before)
  })

  test('Tab moves only the text after the cursor', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Game Boy assembly code editor' }).click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('one two')
    await page.keyboard.press('Tab')
    const line = page.locator('.cm-line').first()
    expect(await line.textContent()).toBe('one two ')
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Tab')
    expect(await line.textContent()).toBe('one     two ')
  })

  test('the code editor has an accessible name and can be left with Esc then Tab', async ({ page }) => {
    const textbox = page.getByRole('textbox', { name: 'Game Boy assembly code editor' })
    await expect(textbox).toBeVisible()
    await textbox.click()
    await page.keyboard.press('Escape')
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement.closest('.cm-editor'))).toBe(false)
  })

  test('loads and runs without console errors, page errors or failed requests', async ({ page }) => {
    const problems = []
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${m.type()}: ${m.text()}`))
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
    page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`))
    page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()}: ${r.url()}`))
    await page.goto('/')
    await openChallenges(page)
    await choose(page, 'max-of-two')
    await run(page)
    await expect(results(page)).toContainText('Some tests failed.')
    expect(problems).toEqual([])
  })

  test('declares a favicon and a description so browsers do not request /favicon.ico', async ({ page }) => {
    await expect(page.locator('link[rel="icon"]')).toHaveCount(1)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Game Boy/)
  })

  test('text keeps WCAG AA contrast (4.5:1) on the Run button and the empty results panel', async ({ page }) => {
    const ratio = (el) =>
      el.evaluate((node) => {
        // Tailwind v4 reports oklch(); a 1x1 canvas converts any CSS colour to sRGB bytes
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const channels = (c) => {
          ctx.clearRect(0, 0, 1, 1)
          ctx.fillStyle = '#000'
          ctx.fillStyle = c
          ctx.fillRect(0, 0, 1, 1)
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }
        const lum = (rgb) => {
          const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        let bg = node
        while (bg && /rgba\(.*, 0\)|transparent/.test(getComputedStyle(bg).backgroundColor)) bg = bg.parentElement
        const [a, b] = [lum(channels(getComputedStyle(node).color)), lum(channels(getComputedStyle(bg).backgroundColor))]
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      })
    expect(await ratio(page.getByRole('button', { name: 'Run' }))).toBeGreaterThanOrEqual(4.5)
    expect(await ratio(page.getByText('Press Run to test your program.'))).toBeGreaterThanOrEqual(4.5)
  })
})

test.describe('saving', () => {
  test.beforeEach(async ({ page }) => {
    await openLessons(page)
  })

  test('remembers code and the selected lesson after a reload', async ({ page }) => {
    await choose(page, 'adding')
    await setCode(page, '        ADD A,B ; my work\n        HALT\n')
    await page.reload()
    await expect(menu(page)).toContainText('Adding numbers')
    await expect(editor(page)).toContainText('my work')
  })

  test('Reset empties the editor even when clicked immediately after typing', async ({ page }) => {
    page.on('dialog', (d) => d.accept())
    await editor(page).click()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.insertText('        NOP ; fast scribble\n')
    await page.getByRole('button', { name: 'Reset' }).click() // no pause on purpose
    // Without remounting the editor, the old text lingered for ~1s after Reset, so the default
    // auto-retry hid it. Demand the update almost immediately instead.
    await expect(editor(page)).not.toContainText('fast scribble', { timeout: 250 })
    await expect(editor(page)).toContainText('your code here', { timeout: 250 })
    await run(page) // what is on screen must be what runs
    await expect(results(page)).toContainText('Some tests failed.')
  })

  test('Reset keeps the work when its question is declined', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss())
    await setCode(page, '        NOP ; keep me\n        HALT\n')
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(editor(page)).toContainText('keep me')
  })

  test('code listings fit their pane without being cut off or squeezed', async ({ page }) => {
    // [cut off, squeezed into a sliver, pushed sideways] among the listings on screen
    const faults = () => page.locator('pre:has(> span)').evaluateAll((all) => {
      const lines = all.flatMap((pre) => [...pre.children])
      const squeezed = lines.filter((line) => {
        const css = getComputedStyle(line)
        const wraps = line.getBoundingClientRect().height > parseFloat(css.lineHeight) * 1.5
        return wraps && line.clientWidth - parseFloat(css.paddingLeft) < 70
      })
      // wrapping must only move what wraps: every line still starts at the left edge of its box
      const shifted = lines.filter((line) => {
        const first = document.createRange()
        first.setStart(line.firstChild, 0)
        first.setEnd(line.firstChild, 1)
        const rect = first.getClientRects()[0]
        return rect && rect.width > 0 && Math.abs(rect.left - line.getBoundingClientRect().left) > 1
      })
      return [all.filter((e) => e.scrollWidth > e.clientWidth + 1).length, squeezed.length, shifted.length]
    })
    // a medium-sized window is the hard case: the pane is only a third of it
    for (const width of [800, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      await openLessons(page)
      for (const id of ['registers-and-ld', 'sixteen-bit', 'linked-queue']) {
        await choose(page, id)
        expect(await faults(), `${id} at ${width}`).toEqual([0, 0, 0])
      }
      await openChallenges(page)
      await choose(page, 'gcd')
      await page.getByRole('button', { name: /Spoiler/ }).click()
      expect(await faults(), `solution at ${width}`).toEqual([0, 0, 0])
    }
  })

  test('Reset restores the starter code and forgets the saved copy', async ({ page }) => {
    page.on('dialog', (d) => d.accept())
    await setCode(page, '        NOP ; scribble\n        HALT\n')
    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(editor(page)).not.toContainText('scribble')
    await expect(editor(page)).toContainText('your code here')
    await page.reload()
    await expect(editor(page)).not.toContainText('scribble')
  })
})

// The strongest check: type every reference solution into the real editor and press Run.
test.describe('every lesson can be solved in the browser', () => {
  for (const l of lessons) {
    test(`${l.id}`, async ({ page }) => {
      await openLessons(page)
      await choose(page, l.id)
      await run(page)
      await expect(results(page)).toContainText('Some tests failed.') // the starter code must not pass
      await setCode(page, solutions[l.id])
      await run(page)
      await expect(results(page)).toContainText('All tests passed')
    })
  }
})

test.describe('every challenge can be solved in the browser', () => {
  for (const c of challenges) {
    test(`${c.id}`, async ({ page }) => {
      await choose(page, c.id)
      await run(page)
      await expect(results(page)).toContainText('Some tests failed.') // the starter code must not pass
      await setCode(page, solutions[c.id])
      await run(page)
      await expect(results(page)).toContainText('All tests passed')
    })
  }
})

test.describe('cheat sheet', () => {
  test('opens from the nav bar, shows examples, and returns to the trainer', async ({ page }) => {
    await page.getByRole('button', { name: 'Cheat sheet' }).click()
    await expect(page.getByRole('heading', { name: 'Game Boy cheat sheet' })).toBeVisible()
    await expect(page.getByRole('article', { name: 'If / else' })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(editor(page)).toBeVisible()
  })
})

test.describe('sandbox live mode', () => {
  const waitForRight = [
    '  LD A,$20', '  LDH [rP1],A', 'loop: LDH A,[rP1]', '  BIT 0,A', '  JR NZ,loop', '  LD A,"R"', '  LDH [rSB],A', '  LD A,$81', '  LDH [rSC],A', '  HALT', '',
  ].join('\n')

  test('plays a program in real time, reacts to the joypad and ends at HALT', async ({ page }) => {
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    await setCode(page, waitForRight)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('group', { name: 'Game Boy controls' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await expect(page.getByRole('img', { name: /Serial output/ })).toHaveCount(0) // nothing printed while it waits
    await page.getByRole('button', { name: 'Right button' }).dispatchEvent('pointerdown')
    await expect(page.getByRole('img', { name: 'Serial output: R' })).toBeVisible()
    await expect(page.getByText(/Finished/)).toBeVisible()
  })

  test('steps one instruction at a time and shows the registers', async ({ page }) => {
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    await setCode(page, '  LD A,$12\n  LD B,$34\n  HALT\n')
    await page.getByRole('button', { name: 'Step' }).click()
    await expect(page.getByRole('table', { name: 'CPU registers' })).toContainText('A=$12')
    await page.getByRole('button', { name: 'Step' }).click()
    await expect(page.getByRole('table', { name: 'CPU registers' })).toContainText('BC=$3400')
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(page.getByRole('table', { name: 'CPU registers' })).toHaveCount(0)
  })

  test('reports an assembly error from Download .gb even while the live view is open', async ({ page }) => {
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    await setCode(page, '  LD A,1\n  HALT\n')
    await page.getByRole('button', { name: 'Step' }).click()
    await setCode(page, '  BOGUS\n')
    await page.getByRole('button', { name: 'Download .gb' }).click()
    await expect(page.getByRole('alert')).toContainText(/Unknown instruction/)
  })

  test('downloads the program as a 32 KB cartridge image', async ({ page }) => {
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download .gb' }).click()
    const file = await download
    expect(file.suggestedFilename()).toBe('program.gb')
    const path = await file.path()
    expect((await import('node:fs')).readFileSync(path).length).toBe(32768)
  })
})

test.describe('sandbox', () => {
  test('draws the Game Boy screen when a program writes tiles, and explains a write at the wrong time', async ({ page }) => {
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    const wait = 'w: LDH A,[rLY]\n  CP 144\n  JR C,w\n'
    await setCode(page, `${wait}  LD A,$FF\n  LD [$8010],A\n  LD [$8011],A\n  LD A,1\n  LD [$9800],A\n  LD A,$E4\n  LDH [rBGP],A\n  HALT\n`)
    await run(page)
    await expect(page.getByRole('img', { name: 'Game Boy screen' })).toBeVisible()
    await setCode(page, '  LD B,6\nspin: DEC B\n  JR NZ,spin\n  LD A,1\n  LD [$8000],A\n  HALT\n')
    await run(page)
    await expect(page.getByRole('alert')).toContainText(/video RAM/)
  })


  test('shows the cheat sheet beside the editor and prints program output below it', async ({ page, isMobile }) => {
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    const sheet = page.getByRole('region', { name: 'Cheat sheet' })
    const code = page.getByRole('region', { name: 'Code editor' })
    const output = page.getByRole('region', { name: 'Output' })
    await expect(sheet).toBeVisible()
    await expect(code).toBeVisible()
    const [s, c, o] = await Promise.all([sheet.boundingBox(), code.boundingBox(), output.boundingBox()])
    if (!isMobile) expect(s.x).toBeLessThan(c.x) // cheat sheet on the left
    expect(o.y).toBeGreaterThan(c.y) // output under the editor
    await page.getByRole('button', { name: 'Run' }).click()
    await expect(page.getByRole('img', { name: 'Serial output: Hi' })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    await page.reload()
    await expect(page.getByRole('tab', { name: 'Sandbox' })).toHaveAttribute('aria-selected', 'true')
  })
})

test.describe('sandbox scrolling', () => {
  // A long program makes the editor taller than its pane, so it has to scroll inside the pane.
  const longProgram = `${'        NOP\n'.repeat(120)}        HALT\n`

  async function pageIsPinned(page) {
    const scroll = await page.evaluate(() => ({
      doc: document.documentElement.scrollTop + document.body.scrollTop,
      overflow: document.documentElement.scrollHeight - window.innerHeight,
    }))
    expect(scroll.doc).toBe(0)
    expect(scroll.overflow).toBeLessThanOrEqual(0)
    const nav = await page.getByRole('navigation').boundingBox()
    expect(nav.y).toBeGreaterThanOrEqual(0)
    const output = await page.getByRole('region', { name: 'Output' }).boundingBox()
    const viewport = page.viewportSize()
    expect(output.y + output.height).toBeLessThanOrEqual(viewport.height + 1)
  }

  test('scrolling the editor pane keeps the nav bar and output box on screen', async ({ page, isMobile }) => {
    test.skip(isMobile, 'wheel scrolling is a desktop interaction')
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    await setCode(page, longProgram)
    await run(page)
    const code = page.getByRole('region', { name: 'Code editor' })
    const box = await code.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 3000)
    await expect(page.getByRole('img', { name: /Serial output/ })).toBeVisible()
    await pageIsPinned(page)
    // the editor itself did scroll (the pane or CodeMirror's own scroller)
    const scrolled = await page.evaluate(() => [...document.querySelectorAll('section, .cm-scroller')].some((e) => e.scrollTop > 0))
    expect(scrolled).toBe(true)
  })

  test('scrolling the cheat sheet pane keeps the page in place', async ({ page, isMobile }) => {
    test.skip(isMobile, 'wheel scrolling is a desktop interaction')
    await page.getByRole('tab', { name: 'Sandbox' }).click()
    const sheet = page.getByRole('region', { name: 'Cheat sheet' })
    const box = await sheet.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 3000)
    await expect.poll(() => sheet.evaluate((e) => e.scrollTop)).toBeGreaterThan(0)
    await pageIsPinned(page)
  })
})
