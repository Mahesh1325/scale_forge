import { expect, test } from '@playwright/test'
import type { RunInput, RunResult } from '../domain/models'
import { simulate } from '../simulation/engine'

test('edit, validate, save, reload and replay using actual browser workers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  // Observe the bundled worker's transport without replacing execution or its replies.
  await page.addInitScript(() => {
    Worker.prototype.postMessage = new Proxy(Worker.prototype.postMessage, {
      apply(post, worker: Worker, args) {
        if (args[0]?.type === 'start') {
          const capture = window as Window & { replayInput?: RunInput; replayResult?: RunResult }
          capture.replayInput = args[0].input
          worker.addEventListener('message', event => {
            if (event.data.type === 'completed') capture.replayResult = event.data.result
          })
        }
        return Reflect.apply(post, worker, args)
      },
    })
  })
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
  const capture = await page.evaluate(() => {
    const { replayInput, replayResult } = window as Window & { replayInput?: RunInput; replayResult?: RunResult }
    if (!replayInput || !replayResult) throw new Error('Missing browser worker exchange')
    return { replayInput, replayResult }
  })
  expect(capture.replayResult).toEqual(simulate(capture.replayInput))
  const first = await summary.innerText()
  await run.click()
  await expect(result.getByRole('status')).toHaveText('Simulation completed.')
  expect(await summary.innerText()).toBe(first)
  expect(workerUrls.length).toBeGreaterThanOrEqual(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
