import { expect, test } from '@playwright/test'

for (const [starter, successes, failures, pending, duringOutage] of [
  ['single-api', '24,000', '17,700', '300', '0'],
  ['replicated-api', '39,300', '2,700', '0', '600'],
] as const) {
  test(`${starter} reopens a fault schedule and shows the worker outage and recovery`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/simulator')
    await page.locator('.editor-toolbar select').selectOption(starter)
    await page.getByRole('button', { name: 'Open starter' }).click()
    await page.getByRole('button', { name: 'Chaos Lab', exact: true }).click()
    const faults = page.getByRole('region', { name: 'Fault schedule' })
    await faults.getByLabel('Affected node').selectOption('a')
    await faults.getByLabel('Fault start (ms)').fill('40001')
    await faults.getByLabel('Fault duration (ms)').fill('10000')
    await faults.getByRole('button', { name: 'Schedule fault' }).click()
    await expect(faults.getByRole('status')).toContainText('line up with simulation steps')
    await faults.getByLabel('Fault start (ms)').fill('40000')
    await faults.getByRole('button', { name: 'Schedule fault' }).click()
    await expect(faults.getByText('a · 40000–50000 ms · Outage')).toBeVisible()
    await page.getByRole('button', { name: 'Save design' }).click()
    await page.reload()
    await page.getByRole('button', { name: 'Reopen saved design' }).click()
    await page.getByRole('button', { name: 'Chaos Lab', exact: true }).click()
    await expect(faults.getByText('a · 40000–50000 ms · Outage')).toBeVisible()
    const results = page.getByRole('region', { name: 'Simulation results' })
    const summary = results.locator('dl')
    const timeline = page.getByRole('region', { name: 'Simulation timeline' })
    for (let run = 0; run < 2; run++) {
      await results.getByRole('button', { name: 'Run simulation' }).click()
      await expect(results.getByRole('status')).toHaveText('Simulation completed.')
      await expect(summary.getByText(successes, { exact: true })).toBeVisible()
      await expect(summary.getByText(failures, { exact: true })).toBeVisible()
      await expect(summary.locator('div').filter({ hasText: 'Pending requests' }).locator('dd')).toHaveText(pending)
      await timeline.getByLabel('Metric', { exact: true }).selectOption('throughput')
      await timeline.getByText('Fault events', { exact: true }).click()
      await timeline.getByRole('button', { name: '40 s · a · outage' }).click()
      await expect(page.locator('.react-flow__node[data-id="a"] .infrastructure-node')).toHaveAttribute('data-availability', 'outage')
      await expect(timeline.getByText(`40–40.1 s · ${duringOutage}`, { exact: true })).toBeVisible()
      await timeline.getByRole('button', { name: '50 s · a · recovery' }).click()
      await expect(page.locator('.react-flow__node[data-id="a"] .infrastructure-node')).toHaveAttribute('data-availability', 'available')
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
