import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Worker } from 'node:worker_threads'
import starter from '../domain/single-api.json' with { type: 'json' }
import { starterInput } from '../domain/starter.ts'
import { simulate } from '../simulation/engine.ts'
import { RunController } from './controller.ts'

// Run the browser entry in a real isolated thread with only its message transport replaced.
function simulationThread() {
  const entry = new URL('./simulation.worker.ts', import.meta.url).href
  const bootstrap = `
    import { parentPort } from 'node:worker_threads'
    globalThis.self = { postMessage: message => parentPort.postMessage(message) }
    await import(${JSON.stringify(entry)})
    parentPort.on('message', data => self.onmessage({ data }))
  `
  return new Worker(new URL('data:text/javascript,' + encodeURIComponent(bootstrap)))
}

function threadAdapter() {
  const worker = simulationThread()
  const adapter = {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(message) { worker.postMessage(message) },
    terminate() { void worker.terminate() },
  }
  worker.on('message', data => adapter.onmessage?.({ data }))
  worker.on('error', error => adapter.onerror?.(error))
  worker.on('messageerror', error => adapter.onmessageerror?.(error))
  return adapter
}

test('matches in-process replay and request accounting in the isolated worker', { timeout: 10000 }, async t => {
  const controller = new RunController(threadAdapter)
  t.after(() => controller.dispose())
  const input = starterInput(starter.graph)
  const expected = simulate(input)

  async function run() {
    const samples = []
    const batches = []
    const result = await new Promise((resolve, reject) => {
      const runId = controller.start(input, {
        onProgress(completed, id, batch) {
          assert.equal(id, runId)
          samples.push(...batch)
          batches.push(batch.length)
          assert.equal(completed, samples.length)
        },
        onResult(result, id) {
          assert.equal(id, runId)
          assert.equal(controller.cancel(id), false)
          resolve(result)
        },
        onError(error) { reject(new Error(error.message)) },
      })
    })
    assert.ok(batches.length > 0 && batches.length <= 20)
    assert.ok(batches.every(size => size <= 30))
    assert.deepEqual(samples, result.samples)
    assert.deepEqual(result, expected)
  }

  await run()
  await run()
})

test('the isolated worker rejects an invalid start message with its run ID', { timeout: 10000 }, async t => {
  const worker = simulationThread()
  t.after(() => worker.terminate())
  const runId = crypto.randomUUID()
  const response = new Promise((resolve, reject) => {
    worker.once('message', resolve)
    worker.once('error', reject)
  })
  worker.postMessage({ type: 'start', runId, input: null })
  assert.deepEqual(await response, {
    type: 'error', runId,
    error: { code: 'invalid-input', message: 'The simulation worker rejected the run input.' },
  })
})
