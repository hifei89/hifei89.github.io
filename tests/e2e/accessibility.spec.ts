import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const colorMode of ['light', 'dark'] as const) {
  test(`Classic has no automated accessibility violations in ${colorMode} mode`, async ({ page }) => {
    await page.addInitScript((mode) => {
      localStorage.setItem('resume.theme', 'classic')
      localStorage.setItem('resume.color-mode', mode)
    }, colorMode)
    await page.goto('/')

    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()

    expect(results.violations).toEqual([])
  })
}
