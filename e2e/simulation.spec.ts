import { expect, test } from '@playwright/test'
import type { RunResult } from '../domain/models'
import { simulate } from '../simulation/engine'

import { captureWorkerExchange } from './worker-exchange'

test('edit, validate, save, reload and replay using actual browser workers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const readExchange = await captureWorkerExchange(page)
  await page.goto('/simulator')
  const run = page.getByRole('button', { name: 'Run simulation' })
  const result = page.getByRole('region', { name: 'Simulation results' })
  const workerUrls: string[] = []
  page.on('worker', worker => workerUrls.push(worker.url()))
  await page.getByRole('button', { name: 'API server', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Add API server' }).click()
  await expect(run).toBeDisabled()
  await page.getByRole('button', { name: 'Remove node' }).click()
  await page.locator('.editor-toolbar select').selectOption('replicated-api')
  await page.getByRole('button', { name: 'Open starter' }).click()
  await expect(page.locator('.react-flow__node')).toHaveCount(4)
  await page.locator('.react-flow__node[data-id="a"]').click()
  await page.getByLabel('Capacity (ops/s)', { exact: true }).fill('100')
  await page.getByRole('button', { name: 'Apply changes' }).click()
  await page.getByRole('button', { name: 'Save design' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Reopen saved design' }).click()
  await page.locator('.react-flow__node[data-id="a"]').click()
  await expect(page.getByLabel('Capacity (ops/s)', { exact: true })).toHaveValue('100')
  await run.click()
  await expect(result.getByRole('status')).toHaveText('Simulation completed.')
  const summary = result.locator('dl')
  // Equal routing offers half to each API. A serves 100/s for 60s, B serves all 21,000.
  await expect(summary.getByText('27,000', { exact: true })).toBeVisible()
  await expect(summary.getByText('14,700', { exact: true })).toBeVisible()
  const capture = await readExchange()
  expect(capture.result).toEqual(simulate(capture.input))
  const first = await summary.innerText()
  await run.click()
  await expect(result.getByRole('status')).toHaveText('Simulation completed.')
  expect(await summary.innerText()).toBe(first)
  expect(workerUrls.length).toBeGreaterThanOrEqual(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('apply a timed spike, reopen it and replay the same workload', async ({ page }) => {
  const readExchange = await captureWorkerExchange(page)
  await page.goto('/simulator')
  await page.getByRole('button', { name: 'Simulation Lab', exact: true }).click()
  const workload = page.getByRole('form', { name: 'Traffic workload' })
  const spike = workload.getByRole('group', { name: 'Interval 2' })
  await spike.getByLabel('Start (ms)').fill('19000')
  await workload.getByRole('button', { name: 'Apply workload' }).click()
  await expect(workload.getByRole('status')).toContainText('non-overlapping')
  await expect(page.getByRole('button', { name: 'Run simulation' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Save design' })).toBeDisabled()
  await spike.getByLabel('Start (ms)').fill('20000')
  await spike.getByLabel('Start rate (requests/s)').fill('700')
  await spike.getByLabel('End rate (requests/s)').fill('700')
  await workload.getByRole('button', { name: 'Apply workload' }).click()
  await expect(workload.getByRole('status')).toHaveText('Applied workload.')
  await page.getByRole('button', { name: 'Save design' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Reopen saved design' }).click()
  await page.getByRole('button', { name: 'Simulation Lab', exact: true }).click()
  await expect(spike.getByLabel('End rate (requests/s)')).toHaveValue('700')

  const result = page.getByRole('region', { name: 'Simulation results' })
  const summary = result.locator('dl')
  let first: RunResult | undefined
  for (let attempt = 0; attempt < 3; attempt++) {
    await result.getByRole('button', { name: 'Run simulation' }).click()
    await expect(result.getByRole('status')).toHaveText('Simulation completed.')
    // 20 seconds at 300/s plus 40 seconds at 700/s.
    await expect(summary.getByText('34,000', { exact: true })).toBeVisible()
    await expect(summary.getByText('30,000', { exact: true })).toBeVisible()
    const exchange = await readExchange()
    first ??= exchange.result
    expect(exchange.result).toEqual(first)
    await result.getByRole('button', { name: 'Reset results' }).click()
    await expect(summary).toHaveCount(0)
  }
})
