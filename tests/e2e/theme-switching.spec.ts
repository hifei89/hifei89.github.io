import { expect, test } from '@playwright/test'

test('switches color mode immediately and persists it across reloads', async ({ page }) => {
  await page.goto('/')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'classic')
  await expect(root).toHaveAttribute('data-color-mode', 'light')

  const lightButton = page.getByRole('button', { name: '浅色' })
  const darkButton = page.getByRole('button', { name: '深色' })
  await expect(lightButton).toHaveAttribute('aria-pressed', 'true')
  await expect(darkButton).toHaveAttribute('aria-pressed', 'false')

  const lightBackground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  await darkButton.click()

  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(darkButton).toHaveAttribute('aria-pressed', 'true')
  await expect(lightButton).toHaveAttribute('aria-pressed', 'false')
  expect(await page.evaluate(() => localStorage.getItem('resume.color-mode'))).toBe('dark')
  const darkBackground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(darkBackground).not.toBe(lightBackground)

  await page.reload()

  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.getByRole('button', { name: '深色' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: '浅色' }).click()
  await expect(root).toHaveAttribute('data-color-mode', 'light')
})

test('applies a stored color mode before the Vue entry loads', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('resume.theme', 'classic')
    localStorage.setItem('resume.color-mode', 'dark')
  })
  await page.route('**/src/main.ts', (route) => route.abort())

  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'classic')
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark')
})

test('ignores invalid stored appearance values', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('resume.theme', 'not-a-theme')
    localStorage.setItem('resume.color-mode', 'sepia')
  })

  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'classic')
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light')
})

test('theme and mode controls activate with Enter and Space', async ({ page }) => {
  await page.goto('/')

  const root = page.locator('html')
  const modernButton = page.getByRole('button', { name: '现代' })
  const minimalButton = page.getByRole('button', { name: '极简' })
  const darkButton = page.getByRole('button', { name: '深色' })
  const lightButton = page.getByRole('button', { name: '浅色' })

  await modernButton.focus()
  await page.keyboard.press('Enter')
  await expect(root).toHaveAttribute('data-theme', 'modern')

  await minimalButton.focus()
  await page.keyboard.press('Space')
  await expect(root).toHaveAttribute('data-theme', 'minimal')

  await darkButton.focus()
  await page.keyboard.press('Space')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')

  await lightButton.focus()
  await page.keyboard.press('Enter')
  await expect(root).toHaveAttribute('data-color-mode', 'light')
})
