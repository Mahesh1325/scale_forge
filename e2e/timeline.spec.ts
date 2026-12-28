import { expect, test } from '@playwright/test'

test('plots real live samples and compares incoming and completed traffic in the playback window', async ({ page }) => {
  await page.addInitScript(() => {
    // Keep the real completion message queued until the test has observed the live chart.
    const accessor = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage')
    if (!accessor?.set) throw new Error('Worker message handler is unavailable')
    let released = false
    window.addEventListener('release-simulation-result', () => { released = true }, { once: true })
    Object.defineProperty(Worker.prototype, 'onmessage', {
      ...accessor,
      set(handler: Worker['onmessage']) {
        const worker = this as Worker
        accessor.set!.call(worker, handler && ((event: MessageEvent) => {
          if (!released && event.data?.type === 'completed') {
            window.addEventListener('release-simulation-result', () => handler.call(worker, event), { once: true })
          } else {
            handler.call(worker, event)
          }
        }))
      },
    })
  })
  await page.goto('/simulator')
  await page.getByRole('button', { name: 'Run simulation' }).click()
  const live = page.getByRole('region', { name: 'Live simulation samples' })
  await expect(live.locator('svg path[d]:not([d=""])')).toHaveCount(2)
  await expect(page.getByText(/600 samples completed/)).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('release-simulation-result')))
  await expect(live).toHaveCount(0)

  const timeline = page.getByRole('region', { name: 'Simulation timeline' })
  const slider = timeline.getByRole('slider')
  await timeline.getByLabel('Time window').selectOption('last')
  await slider.press('End')
  await expect(timeline.locator('.sample-reading')).toContainText('Incoming 900 · Successful 600')
  await expect(slider).toHaveAttribute('aria-valuetext', /Incoming 900.*Successful 600.*requests\/s/)
  await timeline.getByLabel('Metric', { exact: true }).selectOption('database')
  await expect(timeline.getByLabel('Metrics node')).toHaveValue('db')
  await expect(timeline.locator('.sample-reading')).toContainText('Processed by database 60')
  await timeline.getByLabel('Metric', { exact: true }).selectOption('cache')
  await expect(timeline.getByText('No samples are available for this metric in the selected window.')).toBeVisible()
})

test('play, scrub and reset a real worker timeline with canvas overload feedback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/simulator')
  await page.getByRole('button', { name: 'Run simulation' }).click()
  const timeline = page.getByRole('region', { name: 'Simulation timeline' })
  const slider = timeline.getByRole('slider')
  await expect(slider).toHaveValue('0')
  await timeline.getByRole('button', { name: 'Play timeline' }).click()
  await expect(slider).not.toHaveValue('0')
  await timeline.getByRole('button', { name: 'Pause playback' }).click()
  await slider.focus()
  await page.keyboard.press('End')
  await expect(page.locator('.infrastructure-node[data-health="overloaded"]')).toContainText('overloaded')
  await timeline.getByLabel('Metrics node').selectOption('a')
  await expect(timeline.getByText('300 queued operations', { exact: false })).toBeVisible()
  await timeline.getByLabel('Metric', { exact: true }).selectOption('throughput')
  await expect(timeline.getByText('59.9–60 s · 600', { exact: true })).toBeVisible()
  await timeline.getByRole('button', { name: 'Reset timeline' }).click()
  await expect(slider).toHaveValue('0')
  await expect(page.locator('.infrastructure-node[data-health="overloaded"]')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
