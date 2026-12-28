import { expect, test } from '@playwright/test'

test('uses the system scheme and applies a saved override before app hydration', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const theme = page.getByLabel('Color theme')
  const root = page.locator('html')
  const body = page.locator('body')
  const dark = 'rgb(10, 16, 27)'
  const light = 'rgb(244, 247, 252)'
  await expect(theme).toHaveValue('system')
  await expect(body).toHaveCSS('background-color', dark)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(body).toHaveCSS('background-color', light)

  await theme.selectOption('dark')
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await expect(body).toHaveCSS('background-color', dark)
  await theme.selectOption('light')
  await expect(root).toHaveAttribute('data-theme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(body).toHaveCSS('background-color', light)

  const appScripts = '**/_next/static/**/*.js'
  await page.route(appScripts, route => route.abort())
  await page.reload()
  await expect(root).toHaveAttribute('data-theme', 'light')
  await expect(body).toHaveCSS('background-color', light)
  await page.unroute(appScripts)

  await page.reload()
  await expect(theme).toHaveValue('light')
  await theme.selectOption('system')
  await expect(body).toHaveCSS('background-color', dark)
  await page.reload()
  await expect(theme).toHaveValue('system')
})

test('keeps the canvas, chart and supporting routes in the selected theme on a narrow screen', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/simulator')
  const theme = page.getByLabel('Color theme')
  await theme.focus()
  await expect(theme).toBeFocused()
  await theme.selectOption('light')
  const canvas = page.locator('.react-flow')
  await expect(canvas).toHaveClass(/\blight\b/)
  await expect(page.locator('.infrastructure-node').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.getByRole('button', { name: 'Run simulation', exact: true }).click()
  await expect(page.getByText('Simulation completed.', { exact: true })).toBeVisible()
  await expect(page.locator('.simulation-plot')).toHaveCSS('background-color', 'rgb(244, 247, 252)')
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  expect(await fits()).toBe(true)

  if (process.env.SF_CAPTURE_ENHANCEMENTS) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: info.outputPath('light-mobile-studio.png') })
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.locator('.result-columns').screenshot({ path: info.outputPath('light-desktop-results.png') })
    await page.setViewportSize({ width: 320, height: 780 })
  }

  await theme.selectOption('dark')
  await expect(canvas).toHaveClass(/\bdark\b/)
  await expect(page.locator('.simulation-plot')).toHaveCSS('background-color', 'rgb(10, 16, 27)')
  await theme.selectOption('light')
  for (const path of ['/learn', '/designs']) {
    await page.goto(path)
    await expect(theme).toHaveValue('light')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(244, 247, 252)')
    expect(await fits()).toBe(true)
  }
})
