import { z } from 'zod'
import { inputSchema, resultSchema, runSampleSchema } from '../domain/decode.ts'

export const runEnvelopeSchema = z.object({ runId: z.uuid() })

export const startRunSchema = runEnvelopeSchema.extend({
  type: z.literal('start'),
  input: inputSchema,
})

const runErrorSchema = z.object({
  code: z.enum(['invalid-input', 'simulation-failed', 'worker-failed', 'timeout']),
  message: z.string().min(1).max(500),
})

export type RunError = z.infer<typeof runErrorSchema>
export type StartRunMessage = z.infer<typeof startRunSchema>

export const workerMessageSchema = z.discriminatedUnion('type', [
  runEnvelopeSchema.extend({
    type: z.literal('progress'), completedSamples: z.int().min(1).max(600),
    samples: z.array(runSampleSchema).min(1).max(30),
  }),
  runEnvelopeSchema.extend({ type: z.literal('completed'), result: resultSchema }),
  runEnvelopeSchema.extend({ type: z.literal('error'), error: runErrorSchema }),
])

export type WorkerMessage = z.infer<typeof workerMessageSchema>
