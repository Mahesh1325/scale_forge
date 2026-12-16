import { z } from 'zod'
import { inputSchema } from '../domain/decode.ts'
import type { RunInput } from '../domain/models.ts'

const designKey = 'scaleforge.canvas-design'
const positionSchema = z.object({ x: z.number(), y: z.number() })

type Positions = Readonly<Record<string, z.infer<typeof positionSchema>>>

export type LocalDesign = Readonly<{
  input: RunInput
  positions: Positions
}>

const documentSchema = z.object({
  version: z.literal(1),
  input: inputSchema,
  layout: z.array(z.object({
    nodeId: z.string().min(1).max(256),
    position: positionSchema,
  })).max(64),
}).refine(document => {
  const nodeIds = new Set(document.input.graph.nodes.map(node => node.id))
  const layoutIds = new Set(document.layout.map(entry => entry.nodeId))
  return document.layout.length === nodeIds.size && layoutIds.size === nodeIds.size
    && document.layout.every(entry => nodeIds.has(entry.nodeId))
}, 'Layout must include a position for each node')

export function saveLocalDesign(storage: Pick<Storage, 'setItem'>, design: LocalDesign) {
  const document = documentSchema.safeParse({
    version: 1,
    input: design.input,
    layout: Object.entries(design.positions).map(([nodeId, position]) => ({ nodeId, position })),
  })
  if (!document.success) {
    throw new Error('Cannot save this design. Check the architecture, scenario and node positions.')
  }

  try {
    storage.setItem(designKey, JSON.stringify(document.data))
  } catch (cause) {
    throw new Error('Design could not be saved. Browser storage may be unavailable or full.', { cause })
  }
}

export function loadLocalDesign(storage: Pick<Storage, 'getItem'>): LocalDesign | null {
  let raw: string | null
  try {
    raw = storage.getItem(designKey)
  } catch (cause) {
    throw new Error('Design could not be opened. Browser storage is unavailable.', { cause })
  }
  if (raw === null) return null

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch (cause) {
    throw new Error('The saved design contains invalid JSON.', { cause })
  }

  const document = documentSchema.safeParse(value)
  if (!document.success) {
    throw new Error('The saved design is invalid or uses an unsupported format or engine version.')
  }

  return {
    input: document.data.input,
    positions: Object.fromEntries(document.data.layout.map(({ nodeId, position }) => [nodeId, position])),
  }
}
