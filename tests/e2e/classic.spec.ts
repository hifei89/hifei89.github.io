import { expect, test } from '@playwright/test'

const viewports = [320, 390, 768, 1440]

test.beforeEach(async ({ page }) => {
  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        default_theme: 'classic',
        default_color_mode: 'light',
        enabled_themes: ['classic', 'modern', 'minimal'],
        email_visibility: 'show',
        phone_visibility: 'mask',
        salary_visibility: 'hide',
      }),
    })
  })
  await page.route('**/functions/v1/public-sensitive*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ contacts: {}, compensation: {} }),
    })
  })
})

for (const width of viewports) {
  test(`classic resume renders without horizontal overflow at ${width}px`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text())
      }
    })
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width, height: 900 })

    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('沈飞宏')
    await expect(page.getByRole('heading', { name: '职业概述', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '工作经历', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '教育背景', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '专业能力', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '语言能力', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: '兴趣与关注', level: 2 })).toBeVisible()
    await expect(page.getByText('2015.05')).toBeVisible()
    await expect(page.getByText('2020.08').first()).toBeVisible()

    const sizes = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }))
    expect(sizes.content).toBeLessThanOrEqual(sizes.viewport)
    expect(errors).toEqual([])
  })
}

test('profile image has descriptive alternative text', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('img', { name: '沈飞宏的职业照' })).toBeVisible()
})

test('keyboard focus reaches links with a visible outline', async ({ page }) => {
  await page.goto('/')

  await page.keyboard.press('Tab')

  const focusedControl = await page.evaluate(() => {
    const element = document.activeElement
    return {
      tag: element?.tagName,
      text: element?.textContent?.trim(),
      outline: element ? getComputedStyle(element).outlineStyle : 'none',
    }
  })

  expect(focusedControl.tag).toBe('BUTTON')
  expect(focusedControl.text).toContain('经典')
  expect(focusedControl.outline).not.toBe('none')

  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press('Tab')
    const text = await page.evaluate(() => document.activeElement?.textContent ?? '')
    if (text.includes('GitHub')) {
      break
    }
  }

  const focusedLink = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    text: document.activeElement?.textContent?.trim(),
  }))

  expect(focusedLink.tag).toBe('A')
  expect(focusedLink.text).toContain('GitHub')
})
