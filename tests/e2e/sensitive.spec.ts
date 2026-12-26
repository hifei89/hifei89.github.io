import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const fixtureEmail = 'fixture.person@example.test'
const fixturePhone = '+86 155 0000 1234'
const fixtureSalary = 'fixture-salary-value'
const fixtureRoleId = 'inspur-hcm-2023'

const settingsRow = {
  default_theme: 'classic',
  default_color_mode: 'light',
  enabled_themes: ['classic', 'modern', 'minimal'],
  email_visibility: 'show',
  phone_visibility: 'show',
  salary_visibility: 'show',
}

const shown = {
  contacts: {
    email: { value: fixtureEmail, masked: false },
    phone: { value: fixturePhone, masked: false },
  },
  compensation: {
    [fixtureRoleId]: { value: fixtureSalary, masked: false },
  },
}

const masked = {
  contacts: {
    email: { value: 'f***@example.test', masked: true },
    phone: { value: '+86 *** **** 1234', masked: true },
  },
  compensation: {
    [fixtureRoleId]: { value: '•••', masked: true },
  },
}

const hidden = {
  contacts: {},
  compensation: {},
}

async function mockSettings(page: Page) {
  await page.route('**/rest/v1/site_settings*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(settingsRow),
    })
  })
}

async function mockSensitive(page: Page, body: unknown, status = 200) {
  await page.route('**/functions/v1/public-sensitive*', async (route) => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  })
}

const themes = ['classic', 'modern', 'minimal'] as const
const colorModes = ['light', 'dark'] as const
const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

for (const theme of themes) {
  for (const colorMode of colorModes) {
    test(`${theme} ${colorMode} renders full contacts and salary only in show state`, async ({ page }) => {
      await page.addInitScript(({ selectedTheme, mode }) => {
        localStorage.setItem('resume.theme', selectedTheme)
        localStorage.setItem('resume.color-mode', mode)
      }, { selectedTheme: theme, mode: colorMode })
      await mockSettings(page)
      await mockSensitive(page, shown)

      await page.goto('/')

      const emailLink = page.locator('.contact-channels a[href^="mailto:"]')
      const phoneLink = page.locator('.contact-channels a[href^="tel:"]')
      await expect(emailLink).toHaveCount(1)
      await expect(emailLink).toContainText(fixtureEmail)
      await expect(emailLink).toHaveAttribute('href', `mailto:${fixtureEmail}`)
      await expect(phoneLink).toHaveCount(1)
      await expect(phoneLink).toContainText(fixturePhone)
      await expect(phoneLink).toHaveAttribute('href', 'tel:+8615500001234')
      await expect(page.locator('.compensation')).toContainText(fixtureSalary)
    })

    test(`${theme} ${colorMode} renders masks as non-link text without original values`, async ({ page }) => {
      await page.addInitScript(({ selectedTheme, mode }) => {
        localStorage.setItem('resume.theme', selectedTheme)
        localStorage.setItem('resume.color-mode', mode)
      }, { selectedTheme: theme, mode: colorMode })
      await mockSettings(page)
      await mockSensitive(page, masked)

      await page.goto('/')

      await expect(page.locator('.contact-channels')).toBeVisible()
      await expect(page.locator('.contact-channels a')).toHaveCount(0)
      await expect(page.locator('.contact-channels')).toContainText('f***@example.test')
      await expect(page.locator('.contact-channels')).toContainText('+86 *** **** 1234')
      await expect(page.locator('.compensation')).toContainText('•••')

      const pageHtml = await page.content()
      expect(pageHtml).not.toContain(fixtureEmail)
      expect(pageHtml).not.toContain(fixturePhone)
      expect(pageHtml).not.toContain(fixtureSalary)
      await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
      await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
    })

    test(`${theme} ${colorMode} omits hidden contacts and salary from the DOM`, async ({ page }) => {
      await page.addInitScript(({ selectedTheme, mode }) => {
        localStorage.setItem('resume.theme', selectedTheme)
        localStorage.setItem('resume.color-mode', mode)
      }, { selectedTheme: theme, mode: colorMode })
      await mockSettings(page)
      await mockSensitive(page, hidden)

      await page.goto('/')

      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator('.contact-channels')).toHaveCount(0)
      await expect(page.locator('.compensation')).toHaveCount(0)
      const pageHtml = await page.content()
      expect(pageHtml).not.toContain(fixtureEmail)
      expect(pageHtml).not.toContain(fixturePhone)
      expect(pageHtml).not.toContain(fixtureSalary)
    })

    test(`${theme} ${colorMode} passes automated accessibility checks with shown contacts`, async ({ page }) => {
      await page.addInitScript(({ selectedTheme, mode }) => {
        localStorage.setItem('resume.theme', selectedTheme)
        localStorage.setItem('resume.color-mode', mode)
      }, { selectedTheme: theme, mode: colorMode })
      await mockSettings(page)
      await mockSensitive(page, shown)
      await page.goto('/')

      const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
      expect(results.violations).toEqual([])
    })
  }
}

test('an unavailable function leaves the public resume intact and shows no sensitive fields', async ({ page }) => {
  await mockSettings(page)
  await mockSensitive(page, { error: 'unavailable' }, 503)

  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('.contact-channels')).toHaveCount(0)
  await expect(page.locator('.compensation')).toHaveCount(0)
  const pageHtml = await page.content()
  expect(pageHtml).not.toContain(fixtureEmail)
  expect(pageHtml).not.toContain(fixturePhone)
  expect(pageHtml).not.toContain(fixtureSalary)
})

test('an invalid function response is rejected and leaves no sensitive fields', async ({ page }) => {
  await mockSettings(page)
  await mockSensitive(page, {
    contacts: {
      email: { value: fixtureEmail },
    },
  })

  await page.goto('/')

  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('.contact-channels')).toHaveCount(0)
  await expect(page.locator('.compensation')).toHaveCount(0)
  expect(await page.content()).not.toContain(fixtureEmail)
})

test('show state fits at 320px across all themes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await mockSettings(page)
  await mockSensitive(page, shown)
  await page.goto('/')

  for (const theme of themes) {
    for (const colorMode of colorModes) {
      await page.evaluate(({ selectedTheme, mode }) => {
        localStorage.setItem('resume.theme', selectedTheme)
        localStorage.setItem('resume.color-mode', mode)
      }, { selectedTheme: theme, mode: colorMode })
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await expect(page.locator('html')).toHaveAttribute('data-color-mode', colorMode)
      await expect(page.locator('.contact-channels')).toBeVisible()
      const sizes = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }))
      expect(sizes.content).toBeLessThanOrEqual(sizes.viewport)
    }
  }
})
