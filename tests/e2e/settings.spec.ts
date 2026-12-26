import { expect, test, type Page } from '@playwright/test'

const baseRow = {
  default_theme: 'modern',
  default_color_mode: 'dark',
  enabled_themes: ['classic', 'modern', 'minimal'],
  email_visibility: 'show',
  phone_visibility: 'mask',
  salary_visibility: 'hide',
}

async function mockSettings(page: Page, response: { status?: number; row?: unknown }) {
  await page.route('**/rest/v1/site_settings*', async (route) => {
    if (response.status && response.status >= 400) {
      await route.fulfill({
        status: response.status,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'unavailable' }),
      })
      return
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response.row ?? baseRow),
    })
  })
}

test('applies Supabase theme defaults and reacts to a changed row on reload without rebuild', async ({ page }) => {
  let row = { ...baseRow }
  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(row),
    })
  })

  await page.goto('/')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'modern')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.locator('.modern-resume')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('resume.theme'))).toBeNull()

  row = { ...row, default_theme: 'minimal', default_color_mode: 'light' }
  await page.reload()

  await expect(root).toHaveAttribute('data-theme', 'minimal')
  await expect(root).toHaveAttribute('data-color-mode', 'light')
  await expect(page.locator('.minimal-resume')).toBeVisible()
})

test('a saved choice wins while enabled, and a disabled saved theme falls back to the default', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('resume.theme', 'minimal')
    localStorage.setItem('resume.color-mode', 'dark')
  })
  await mockSettings(page, {
    row: {
      ...baseRow,
      default_theme: 'classic',
      default_color_mode: 'light',
      enabled_themes: ['classic', 'modern'],
    },
  })

  await page.goto('/')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'classic')
  await expect(root).toHaveAttribute('data-color-mode', 'dark')
  await expect(page.getByRole('button', { name: '极简' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '现代' })).toBeVisible()
  await expect(page.getByRole('button', { name: '经典' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: '深色' })).toHaveAttribute('aria-pressed', 'true')
})

test('invalid settings and network errors fall back to the built-in safe defaults', async ({ page }) => {
  await mockSettings(page, {
    row: { ...baseRow, default_theme: 'neon', email_visibility: 'obscure' },
  })

  await page.goto('/')

  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'classic')
  await expect(root).toHaveAttribute('data-color-mode', 'light')
  await expect(page.locator('.classic-resume')).toBeVisible()
  await expect(page.getByRole('button', { name: '经典' })).toBeVisible()
  await expect(page.getByRole('button', { name: '现代' })).toBeVisible()
  await expect(page.getByRole('button', { name: '极简' })).toBeVisible()

  await page.unroute('**/rest/v1/site_settings*')
  await page.route('**/rest/v1/site_settings*', (route) => route.abort('failed'))
  await page.reload()
  await expect(root).toHaveAttribute('data-theme', 'classic')
  await expect(root).toHaveAttribute('data-color-mode', 'light')
})
