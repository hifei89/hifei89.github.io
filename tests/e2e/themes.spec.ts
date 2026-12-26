import { expect, test } from '@playwright/test'

for (const width of [320, 390, 768, 1440]) {
  test(`Modern renders without horizontal overflow at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('resume.theme', 'modern')
      localStorage.setItem('resume.color-mode', 'light')
    })
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')

    await expect(page.locator('.modern-resume')).toBeVisible()
    const sizes = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }))
    expect(sizes.content).toBeLessThanOrEqual(sizes.viewport)
  })
}

test('switches to Modern while preserving color mode and persists both choices', async ({ page }) => {
  await page.goto('/')

  const root = page.locator('html')
  await page.getByRole('button', { name: '深色' }).click()
  await page.getByRole('button', { name: '现代' }).click()

  await expect(root).toHaveAttribute('data-theme', 'modern')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.locator('.modern-resume')).toBeVisible()
  await expect(page.locator('.classic-resume')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('resume.theme'))).toBe('modern')
  expect(await page.evaluate(() => localStorage.getItem('resume.color-mode'))).toBe('dark')

  await page.reload()

  await expect(root).toHaveAttribute('data-theme', 'modern')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.getByRole('button', { name: '现代' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: '深色' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: '经典' }).click()
  await expect(root).toHaveAttribute('data-theme', 'classic')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.locator('.classic-resume')).toBeVisible()
})

test('switches to Minimal while preserving color mode and persists both choices', async ({ page }) => {
  await page.goto('/')

  const root = page.locator('html')
  await page.getByRole('button', { name: '深色' }).click()
  await page.getByRole('button', { name: '极简' }).click()

  await expect(root).toHaveAttribute('data-theme', 'minimal')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.locator('.minimal-resume')).toBeVisible()
  await expect(page.locator('.modern-resume')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('resume.theme'))).toBe('minimal')

  await page.reload()

  await expect(root).toHaveAttribute('data-theme', 'minimal')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.getByRole('button', { name: '极简' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: '深色' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: '浅色' }).click()
  await expect(root).toHaveAttribute('data-color-mode', 'light')
  await expect(root).toHaveAttribute('data-theme', 'minimal')
})
