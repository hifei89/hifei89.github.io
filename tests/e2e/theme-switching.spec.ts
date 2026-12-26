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

test('keeps keyboard focus on the theme switcher after the theme changes', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: '现代' }).focus()
  await page.keyboard.press('Enter')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'modern')
  await expect(page.getByRole('button', { name: '现代' })).toBeFocused()
})

test('never outlines the switches and underlines them only for Tab navigation', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name })
  const expectCue = async (name: string, line: 'none' | 'underline') => {
    await expect(button(name)).toBeFocused()
    await expect(button(name)).toHaveCSS('outline-style', 'none')
    await expect(button(name)).toHaveCSS('text-decoration-line', line)
  }

  for (const name of ['现代', '极简', '经典', '深色', '浅色']) {
    await button(name).focus()
    await page.keyboard.press('Enter')
    await expect(button(name)).toHaveAttribute('aria-pressed', 'true')
    await expectCue(name, 'none')

    // Leaving and re-entering the window fires blur while the option stays active.
    await button(name).evaluate((element) => element.dispatchEvent(new FocusEvent('blur')))
    await expectCue(name, 'none')
  }

  await page.keyboard.press('Tab')
  await expectCue('深色', 'underline')
  await page.keyboard.press('Shift+Tab')
  await expectCue('浅色', 'underline')

  await button('现代').click()
  await expectCue('现代', 'none')
})

for (const { theme, width, align } of [
  { theme: 'modern', width: 1440, align: 'left' },
  { theme: 'modern', width: 768, align: 'center' },
  { theme: 'modern', width: 390, align: 'center' },
  { theme: 'minimal', width: 1440, align: 'center' },
  { theme: 'minimal', width: 390, align: 'center' },
] as const) {
  test(`${theme} controls sit below the name and share its ${align} alignment at ${width}px`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('resume.theme', value), theme)
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')

    const name = await page.locator('#resume-name').boundingBox()
    const controls = await page.getByRole('region', { name: '外观设置' }).boundingBox()
    if (!name || !controls) {
      throw new Error('Expected the name and the appearance controls to be rendered')
    }

    expect(controls.y).toBeGreaterThan(name.y + name.height)
    const anchor = (box: { x: number, width: number }) => (align === 'left' ? box.x : box.x + box.width / 2)
    expect(Math.abs(anchor(controls) - anchor(name))).toBeLessThanOrEqual(2)
  })
}

for (const theme of ['classic', 'modern', 'minimal']) {
  for (const width of [320, 390, 768, 901, 1081, 1440]) {
    test(`${theme} controls sit below the social links at ${width}px`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('resume.theme', value), theme)
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')

      const links = await page.getByRole('list', { name: '社交主页' }).boundingBox()
      const controls = await page.getByRole('region', { name: '外观设置' }).boundingBox()
      if (!links || !controls) {
        throw new Error('Expected the social links and the appearance controls to be rendered')
      }

      expect(controls.y).toBeGreaterThanOrEqual(links.y + links.height)
      if (theme === 'classic') {
        expect(Math.abs(controls.x - links.x)).toBeLessThanOrEqual(1)
      }
    })
  }
}
