import { resultSchema, runSampleSchema } from '../domain/decode.ts'
import type { RunResult } from '../domain/models.ts'
import { simulate } from '../simulation/engine.ts'
import { runEnvelopeSchema, startRunSchema } from './protocol.ts'
import type { WorkerMessage } from './protocol.ts'

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<unknown>) => void) | null
  postMessage(message: WorkerMessage): void
}

scope.onmessage = ({ data }) => {
  const envelope = runEnvelopeSchema.safeParse(data)
  if (!envelope.success) return
  const { runId } = envelope.data

  const message = startRunSchema.safeParse(data)
  if (!message.success) {
    scope.postMessage({
      type: 'error', runId,
      error: { code: 'invalid-input', message: 'The simulation worker rejected the run input.' },
    })
    return
  }

  try {
    let batch: RunResult['samples'][number][] = []
    const report = (completedSamples: number) => {
      scope.postMessage({
        type: 'progress', runId, completedSamples,
        samples: batch.map(sample => runSampleSchema.parse(sample)),
      })
      batch = []
    }
    const interval = Math.max(1, Math.ceil(message.data.input.settings.maxSamples / 20))
    const result = simulate(message.data.input, (completedSamples, sample) => {
      batch.push(sample)
      if (batch.length === interval) report(completedSamples)
    })
    if (batch.length) report(result.samples.length)
    scope.postMessage({ type: 'completed', runId, result: resultSchema.parse(result) })
  } catch (error) {
    scope.postMessage({
      type: 'error', runId,
      error: {
        code: 'simulation-failed',
        message: error instanceof Error && error.message
          ? error.message.slice(0, 500)
          : 'The simulation could not complete.',
      },
    })
  }
}
