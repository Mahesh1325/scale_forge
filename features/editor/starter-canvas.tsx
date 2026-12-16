'use client'

import { useEffect, useState } from 'react'
import { templateSchema } from '@/domain/decode'
import single from '@/domain/single-api.json'
import replicated from '@/domain/replicated-api.json'
import type { Graph } from '@/domain/models'

export const templateNames = { 'single-api': 'Single API', 'replicated-api': 'Replicated API' } as const
export type TemplateId = keyof typeof templateNames
type Templates = { graphs: Partial<Record<TemplateId, Graph>>; notice: string }

export function useStarterTemplates(): Templates | null {
  const [templates, setTemplates] = useState<Templates | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const timeout = window.setTimeout(() => controller.abort(), 5000)
    async function load() {
      let results: unknown[] = []
      try {
        const response = await fetch('/api/templates', { signal: controller.signal })
        const payload: unknown = response.ok ? await response.json() : null
        if (Array.isArray(payload)) results = payload
      } catch {
        // Bundled fixtures cover an unavailable or unparseable API response.
      } finally {
        window.clearTimeout(timeout)
      }
      const graphs: Templates['graphs'] = {}
      let usedBundle = false
      for (const raw of [...results, single, replicated]) {
        const parsed = templateSchema.safeParse(raw)
        if (!parsed.success || !Object.hasOwn(templateNames, parsed.data.slug)) continue
        const slug = parsed.data.slug as TemplateId
        if (!graphs[slug]) {
          graphs[slug] = parsed.data.graph
          usedBundle ||= raw === single || raw === replicated
        }
      }
      if (active) setTemplates({ graphs, notice: usedBundle ? 'Using bundled starter data where the template service could not supply it.' : '' })
    }
    void load()
    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [])
  return templates
}
