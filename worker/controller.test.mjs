import assert from 'node:assert/strict'
import { test } from 'node:test'
import starter from '../domain/single-api.json' with { type: 'json' }
import { starterInput } from '../domain/starter.ts'
import { RunController } from './controller.ts'

const input = starterInput(starter.graph)

function setup(timeoutMs) {
  const workers = []
  const messages = []
  const controller = new RunController(() => {
    const worker = {
      posted: [],
      stopped: false,
      postMessage(message) { this.posted.push(message) },
      terminate() { this.stopped = true },
      onmessage: null,
      onerror: null,
      onmessageerror: null,
    }
    workers.push(worker)
    return worker
  }, timeoutMs)
  const callbacks = {
    onProgress(samples, runId) { messages.push(['progress', samples, runId]) },
    onResult(result, runId) { messages.push(['result', result, runId]) },
    onError(error, runId) { messages.push(['error', error.code, runId]) },
  }
  return { workers, messages, controller, callbacks }
}

test('cancels the current run and discards messages from cancelled or replaced workers', (t) => {
  const { workers, messages, controller, callbacks } = setup()
  t.after(() => controller.dispose())
  const first = controller.start(input, callbacks)
  const oldReceive = workers[0].onmessage
  assert.equal(controller.cancel(crypto.randomUUID()), false)
  assert.equal(controller.cancel(first), true)
  assert.equal(workers[0].stopped, true)
  assert.equal(controller.cancel(first), false)

  const second = controller.start(input, callbacks)
  const replacedReceive = workers[1].onmessage
  const third = controller.start(input, callbacks)
  assert.equal(workers[1].stopped, true)
  assert.equal(new Set([first, second, third]).size, 3)
  assert.deepEqual(workers[2].posted, [{ type: 'start', runId: third, input }])

  oldReceive({ data: { type: 'progress', runId: first, completedSamples: 1 } })
  replacedReceive({ data: { type: 'progress', runId: third, completedSamples: 1 } })
  workers[2].onmessage({ data: { type: 'progress', runId: second, completedSamples: 1 } })
  workers[2].onmessage({ data: { type: 'progress', runId: third, completedSamples: 2 } })
  assert.deepEqual(messages, [['progress', 2, third]])
})

test('rejects malformed output, retires the worker, and allows a new run', (t) => {
  const { workers, messages, controller, callbacks } = setup()
  t.after(() => controller.dispose())
  const runId = controller.start(input, callbacks)
  const receive = workers[0].onmessage
  receive({ data: { type: 'completed', runId, result: {} } })
  receive({ data: { type: 'progress', runId, completedSamples: 1 } })
  assert.equal(workers[0].stopped, true)
  assert.deepEqual(messages, [['error', 'worker-failed', runId]])
  const next = controller.start(input, callbacks)
  workers[1].onerror()
  assert.equal(workers[1].stopped, true)
  assert.deepEqual(messages[1], ['error', 'worker-failed', next])
})

test('retires timed-out workers before calling the error callback', async (t) => {
  const { workers, controller, callbacks } = setup(10)
  t.after(() => controller.dispose())
  let runId
  await new Promise((resolve, reject) => {
    runId = controller.start(input, {
      ...callbacks,
      onError(error, id) {
        try {
          assert.equal(id, runId)
          assert.equal(error.code, 'timeout')
          assert.equal(workers[0].stopped, true)
          assert.equal(controller.cancel(id), false)
          resolve()
        } catch (cause) {
          reject(cause)
        }
      },
    })
  })
})
