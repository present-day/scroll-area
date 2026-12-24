import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { expect, type Page, test } from '@playwright/test'
import {
  centerOf,
  expectNoAxeViolations,
  expectOnScreen,
  finger,
  settled,
  swipe,
} from './helpers'

const area = (page: Page) => page.locator('.sa-root')
const viewport = (page: Page) => page.locator('.sa-viewport')
const top = (page: Page) => viewport(page).evaluate((el) => el.scrollTop)
const left = (page: Page) => viewport(page).evaluate((el) => el.scrollLeft)

async function expectEdges(page: Page, ...edges: string[]) {
  await expect
    .poll(() =>
      area(page).evaluate((el) =>
        ['top', 'right', 'bottom', 'left'].filter((side) =>
          el.hasAttribute(`data-overflow-${side}`),
        ),
      ),
    )
    .toEqual(edges)
}

for (const adapter of ['radix', 'base-ui']) {
  const url = (query = '') => `/?adapter=${adapter}${query}`

  test.describe(adapter, () => {
    test('a wheel scrolls and the edges follow', async ({ page }, {
      project,
    }) => {
      test.skip(project.name === 'touch')
      await page.goto(url())
      await expectEdges(page, 'bottom')
      await viewport(page).hover()
      await page.mouse.wheel(0, 200)
      await expectEdges(page, 'top', 'bottom')
      await page.mouse.wheel(0, 5000)
      await expectEdges(page, 'top')
    })

    test('a swipe scrolls the area and not the page', async ({ page }, {
      project,
    }) => {
      test.skip(project.name !== 'touch')
      await page.goto(url())
      const { x, y } = await centerOf(viewport(page))
      await swipe(page, { x, y: y + 60 }, { x, y: y - 60 })
      await expect.poll(() => top(page)).toBeGreaterThan(60)
      await settled(viewport(page))
      expect(await page.evaluate(() => scrollY)).toBe(0)
    })

    test('a swipe at the end moves on to the page', async ({ page }, {
      project,
    }) => {
      test.skip(project.name !== 'touch')
      await page.goto(url())
      const { x, y } = await centerOf(viewport(page))
      await viewport(page).evaluate((el) => {
        el.scrollTop = el.scrollHeight
      })
      await swipe(page, { x, y: y + 60 }, { x, y: y - 60 })
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(40)
    })

    test('a mouse drags the scrollbar thumb', async ({ page }, { project }) => {
      test.skip(project.name === 'touch')
      await page.goto(url('&always'))
      const thumb = page.locator('.sa-thumb')
      const { x, y } = await centerOf(thumb)
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x, y + 60, { steps: 5 })
      await page.mouse.up()
      expect(await top(page)).toBeGreaterThan(200)
    })

    test('scrolling between the edges writes no attributes', async ({
      page,
    }) => {
      await page.goto(url())
      const written = await viewport(page).evaluate(async (el) => {
        const frame = () => new Promise(requestAnimationFrame)
        el.scrollTop = 20
        for (let i = 0; i < 5; i++) await frame()
        const names: (string | null)[] = []
        const observer = new MutationObserver((records) => {
          for (const { attributeName } of records) names.push(attributeName)
        })
        for (const target of [el, el.parentElement as HTMLElement])
          observer.observe(target, {
            attributeFilter: [
              'tabindex',
              'data-overflow-top',
              'data-overflow-bottom',
            ],
          })
        for (let i = 0; i < 10; i++) {
          el.scrollTop += 5
          await frame()
        }
        await frame()
        return names
      })
      expect(written).toEqual([])
    })

    test('the keyboard reaches and scrolls everything', async ({ page }) => {
      await page.goto(url())
      await expect(viewport(page)).toHaveAttribute('tabindex', '0')
      await page.keyboard.press('Tab')
      await expect(viewport(page)).toBeFocused()
      const outline = await viewport(page).evaluate(
        (el) => getComputedStyle(el).outlineStyle,
      )
      expect(outline).not.toBe('none')
      await page.keyboard.press('ArrowDown')
      await expect.poll(() => top(page)).toBeGreaterThan(0)
      await page.keyboard.press('End')
      await expectEdges(page, 'top')
      await page.keyboard.press('Home')
      await expectEdges(page, 'bottom')
      await page.keyboard.press('PageDown')
      await expect.poll(() => top(page)).toBeGreaterThan(80)
    })

    test('stays out of the tab order when nothing overflows', async ({
      page,
    }) => {
      await page.goto(url('&items=2'))
      await expectEdges(page)
      await expect(viewport(page)).not.toHaveAttribute('tabindex', '0')
      await expectNoAxeViolations(page)
    })

    test('a wheel turns a scroll around midway', async ({ page }, {
      project,
    }) => {
      test.skip(project.name === 'touch')
      await page.goto(url())
      await viewport(page).hover()
      // Chromium lets a wheel interrupt a scroll from the keyboard, but never one
      // from code, on any element.
      const started = viewport(page).evaluate(
        (el) =>
          new Promise<number>((resolve) => {
            el.addEventListener('scroll', () => resolve(el.scrollTop), {
              once: true,
            })
          }),
      )
      const end = await viewport(page).evaluate(
        (el) => el.scrollHeight - el.clientHeight,
      )
      if (project.name === 'chromium') {
        await viewport(page).focus()
        await page.keyboard.press('End')
      } else
        await viewport(page).evaluate((el) =>
          el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }),
        )
      expect(await started).toBeLessThan(end / 2)
      for (let i = 0; i < 5; i++) {
        await page.mouse.wheel(0, -2000)
        await page.waitForTimeout(16)
      }
      await settled(viewport(page))
      // Firefox lets the canceled scroll drift on a little, on any element.
      expect(await top(page)).toBeLessThan(end / 4)
    })

    test('a finger stops a fling', async ({ page }, { project }) => {
      test.skip(project.name !== 'touch')
      await page.goto(url('&items=300'))
      const { x, y } = await centerOf(viewport(page))
      await swipe(page, { x, y: y + 80 }, { x, y: y - 80 }, 4)
      await page.waitForTimeout(50)
      const touch = await finger(page)
      await touch.down({ x, y })
      await page.waitForTimeout(50)
      const held = await top(page)
      await page.waitForTimeout(300)
      expect(Math.abs((await top(page)) - held)).toBeLessThanOrEqual(1)
      await touch.up()
    })

    test('reduced motion switches the edges without a transition', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(url())
      await expectEdges(page, 'bottom')
      const moving = await area(page).evaluate(async (el) => {
        const view = el.querySelector('.sa-viewport') as HTMLElement
        view.scrollTop = view.scrollHeight
        await new Promise((done) => setTimeout(done, 50))
        return el.getAnimations().length
      })
      expect(moving).toBe(0)
      await expectEdges(page, 'top')
    })

    test('right to left starts at the right edge', async ({ page }) => {
      await page.goto(url('&horizontal&dir=rtl'))
      await expectEdges(page, 'left')
      const first = await centerOf(page.getByText('Item 1', { exact: true }))
      const box = await area(page).boundingBox()
      expect(first.x).toBeGreaterThan((box?.x ?? 0) + (box?.width ?? 0) / 2)
      await viewport(page).focus()
      await page.keyboard.press('ArrowLeft')
      await expect.poll(() => left(page)).toBeLessThan(0)
      await expectEdges(page, 'right', 'left')
      await viewport(page).evaluate((el) => {
        el.scrollLeft = -el.scrollWidth
      })
      await expectEdges(page, 'right')
    })

    test('is usable on a 568x320 screen', async ({ page }) => {
      await page.setViewportSize({ width: 568, height: 320 })
      await page.goto(url())
      await expectOnScreen(area(page))
      await viewport(page).focus()
      await page.keyboard.press('End')
      await expectEdges(page, 'top')
      await expectOnScreen(page.getByText('Item 30'))
      await expectNoAxeViolations(page)
    })

    test('reaches the end with text at 200%', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(url('&text=200%25'))
      await viewport(page).focus()
      await page.keyboard.press('End')
      await expectEdges(page, 'top')
      await expectOnScreen(page.getByText('Item 30'))
      expect(
        await viewport(page).evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1)
    })

    for (const query of [
      '',
      '&shadow',
      '&always',
      '&horizontal',
      '&horizontal&dir=rtl',
    ])
      test(`no axe violations (${query || 'default'})`, async ({ page }) => {
        await page.goto(url(query))
        await expect(viewport(page)).toHaveAttribute('tabindex', '0')
        await expectNoAxeViolations(page)
      })

    test('the focusable viewport has a role and the given name', async ({
      page,
    }) => {
      await page.goto(url())
      await expect(viewport(page)).toHaveAttribute('tabindex', '0')
      await expect(page.getByRole('region', { name: 'Songs' })).toHaveClass(
        /sa-viewport/,
      )
    })

    test.describe('server rendering', () => {
      const name = `@present-day/scroll-area/${adapter}`
      const render = (load: string) =>
        execFileSync(
          'node',
          [
            '--input-type=module',
            '-e',
            `import * as React from 'react'
             import { renderToString } from 'react-dom/server'
             import { createRequire } from 'node:module'
             import { ssrTree } from './e2e/app/tree.mjs'
             const require = createRequire(import.meta.url)
             const lib = ${load}
             process.stdout.write(renderToString(ssrTree(React, lib)))`,
          ],
          { cwd: path.join(__dirname, '..'), encoding: 'utf8' },
        )

      test('loads and renders in Node, as ESM and CommonJS', () => {
        const html = render(`await import('${name}')`)
        expect(html).toContain('Item 30')
        expect(render(`require('${name}')`)).toBe(html)
      })

      test('hydrates without a mismatch', async ({ page }) => {
        const problems: string[] = []
        page.on('console', (message) => {
          if (message.type() === 'error') problems.push(message.text())
        })
        page.on('pageerror', (error) => problems.push(error.message))
        const html = render(`await import('${name}')`)
        await page.addInitScript((value) => {
          ;(window as { ssrHtml?: string }).ssrHtml = value
        }, html)
        await page.goto(url())
        await expectEdges(page, 'bottom')
        expect(problems).toEqual([])
      })
    })
  })
}
