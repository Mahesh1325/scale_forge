import { inputSchema } from '../domain/decode.ts'
import type { RunInput, RunResult } from '../domain/models.ts'
import { runEnvelopeSchema, workerMessageSchema } from './protocol.ts'
import type { RunError, StartRunMessage } from './protocol.ts'

type RunCallbacks = Readonly<{
  onProgress(completedSamples: number, runId: string, samples: RunResult['samples']): void
  onResult(result: RunResult, runId: string): void
  onError(error: RunError, runId: string): void
}>

type RunWorker = Pick<Worker, 'onmessage' | 'onerror' | 'onmessageerror' | 'postMessage' | 'terminate'>

type ActiveRun = {
  id: string
  worker: RunWorker
  timeout: ReturnType<typeof setTimeout>
}

function browserWorker(): RunWorker {
  return new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })
}

export class RunController {
  private active: ActiveRun | undefined
  private readonly createWorker: () => RunWorker
  private readonly timeoutMs: number

  constructor(
    createWorker: () => RunWorker = browserWorker,
    timeoutMs = 30_000,
  ) {
    this.createWorker = createWorker
    this.timeoutMs = timeoutMs
  }

  start(input: RunInput, callbacks: RunCallbacks): string {
    const message: StartRunMessage = {
      type: 'start',
      runId: crypto.randomUUID(),
      input: inputSchema.parse(input),
    }
    const worker = this.createWorker()
    this.dispose()

    const run: ActiveRun = {
      id: message.runId,
      worker,
      timeout: setTimeout(() => fail({
        code: 'timeout', message: 'Simulation timed out. Try a shorter run or a smaller graph.',
      }), this.timeoutMs),
    }
    this.active = run
    const { durationMs, settings: { maxSamples } } = message.input
    let sampleCount = 0
    let sampleEndMs = 0

    const fail = (error: RunError) => {
      if (!this.retire(run)) return
      callbacks.onError(error, run.id)
    }
    worker.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (this.active !== run) return

      const envelope = runEnvelopeSchema.safeParse(data)
      if (envelope.success && envelope.data.runId !== run.id) return

      const message = workerMessageSchema.safeParse(data)
      if (!message.success) {
        fail({ code: 'worker-failed', message: 'The simulation worker returned an invalid response.' })
        return
      }

      const value = message.data
      switch (value.type) {
        case 'progress': {
          if (value.completedSamples !== sampleCount + value.samples.length ||
            value.completedSamples > maxSamples ||
            value.samples.some(({ window }, index) =>
              window.startMs !== (index === 0 ? sampleEndMs : value.samples[index - 1].window.endMs) ||
              window.endMs > durationMs)) {
            fail({ code: 'worker-failed', message: 'The simulation worker returned out-of-order samples.' })
            return
          }
          sampleCount = value.completedSamples
          sampleEndMs = value.samples[value.samples.length - 1].window.endMs
          callbacks.onProgress(sampleCount, run.id, value.samples)
          break
        }
        case 'completed':
          this.retire(run)
          callbacks.onResult(value.result, run.id)
          break
        case 'error':
          fail(value.error)
          break
      }
    }
    worker.onerror = () => fail({ code: 'worker-failed', message: 'The simulation worker stopped unexpectedly.' })
    worker.onmessageerror = () => fail({ code: 'worker-failed', message: 'The simulation worker response could not be read.' })

    try {
      worker.postMessage(message)
    } catch (cause) {
      this.retire(run)
      throw new Error('The simulation could not be sent to the worker.', { cause })
    }
    return run.id
  }

  cancel(runId: string): boolean {
    return this.active?.id === runId && this.retire(this.active)
  }

  dispose(): void {
    if (this.active) this.retire(this.active)
  }

  private retire(run: ActiveRun): boolean {
    if (this.active !== run) return false
    // Revoke the run before touching the worker so even queued callbacks lose authority.
    this.active = undefined
    clearTimeout(run.timeout)
    run.worker.onmessage = null
    run.worker.onerror = null
    run.worker.onmessageerror = null
    run.worker.terminate()
    return true
  }
}
