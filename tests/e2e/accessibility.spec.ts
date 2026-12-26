import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const theme of ['classic', 'modern', 'minimal'] as const) {
  for (const colorMode of ['light', 'dark'] as const) {
    test(`${theme} has no automated accessibility violations in ${colorMode} mode`, async ({ page }) => {
      await page.addInitScript(({ selectedTheme, mode }) => {
        localStorage.setItem('resume.theme', selectedTheme)
        localStorage.setItem('resume.color-mode', mode)
      }, { selectedTheme: theme, mode: colorMode })
      await page.goto('/')

      const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()

      expect(results.violations).toEqual([])
    })
  }
}

test('appearance controls remain readable without overlap at 200% text size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/')
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })

  const layout = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll<HTMLElement>('.appearance-option')]
      .map((button) => button.getBoundingClientRect())
    const overlap = buttons.some((first, firstIndex) => buttons.some((second, secondIndex) => (
      secondIndex > firstIndex
      && first.left < second.right
      && first.right > second.left
      && first.top < second.bottom
      && first.bottom > second.top
    )))

    return {
      overlap,
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }
  })

  expect(layout.overlap).toBe(false)
  expect(layout.content).toBeLessThanOrEqual(layout.viewport)
})
