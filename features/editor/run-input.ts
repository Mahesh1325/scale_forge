import { inputSchema } from '../../domain/decode.ts'
import type { Graph, RunInput } from '../../domain/models.ts'

export type RunScenario = Omit<RunInput, 'graph'>

function freezeSnapshot(value: unknown): void {
  if (typeof value !== 'object' || value === null) return
  for (const entry of Object.values(value)) freezeSnapshot(entry)
  Object.freeze(value)
}

export function prepareRunInput(graph: Graph, scenario: RunScenario): RunInput {
  const input = inputSchema.parse({ ...scenario, graph })
  freezeSnapshot(input)
  return input
}

export function submitRunInput<T>(
  graph: Graph,
  scenario: RunScenario,
  controller: { start(input: RunInput): T },
): T {
  return controller.start(prepareRunInput(graph, scenario))
}
