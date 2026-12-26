import { expect, test } from '@playwright/test'

const themes = ['classic', 'modern', 'minimal'] as const
const colorModes = ['light', 'dark'] as const
const widths = [320, 360, 390, 414, 768, 1440] as const

for (const theme of themes) {
  for (const colorMode of colorModes) {
    for (const width of widths) {
      test(`${theme} ${colorMode} has no horizontal overflow at ${width}px`, async ({ page }) => {
        await page.addInitScript(({ selectedTheme, mode }) => {
          localStorage.setItem('resume.theme', selectedTheme)
          localStorage.setItem('resume.color-mode', mode)
        }, { selectedTheme: theme, mode: colorMode })
        await page.setViewportSize({ width, height: 900 })
        await page.goto('/')

        await expect(page.locator('h1')).toHaveCount(1)
        const sizes = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }))
        expect(sizes.content).toBeLessThanOrEqual(sizes.viewport)
      })
    }
  }
}
