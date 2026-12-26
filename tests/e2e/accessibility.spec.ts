import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const theme of ['classic', 'modern'] as const) {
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
