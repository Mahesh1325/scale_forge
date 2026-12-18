import type { Page } from '@playwright/test'
import type { RunInput, RunResult } from '../domain/models'

type Capture = Window & { lastRun?: { input: RunInput; result: RunResult } }

// Observe actual worker messages without changing execution or replies.
export async function captureWorkerExchange(page: Page) {
  await page.addInitScript(() => {
    Worker.prototype.postMessage = new Proxy(Worker.prototype.postMessage, {
      apply(post, worker: Worker, args) {
        const request = args[0]
        if (request?.type === 'start') {
          worker.addEventListener('message', ({ data }) => {
            if (data.type === 'completed' && data.runId === request.runId) {
              const capture = window as Capture
              capture.lastRun = { input: request.input, result: data.result }
            }
          })
        }
        return Reflect.apply(post, worker, args)
      },
    })
  })
  return () => page.evaluate(() => {
    const run = (window as Capture).lastRun
    if (!run) throw new Error('Missing real worker output')
    return run
  })
}

export const rate = (result: RunResult, from: number, to: number) => {
  const at = (seconds: number) => result.samples.find(row => row.window.endMs === seconds * 1000)!.system.succeeded
  return (at(to) - at(from)) / (to - from)
}
