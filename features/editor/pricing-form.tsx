'use client'

import { useState, type FormEvent } from 'react'
import type { Node, Pricing, RunInput } from '@/domain/models'
import { defaultPrices, monthlyCents, monthlyPricing } from '@/cost/provisioned'
import { nodeLabels } from './canvas-model'

export function PricingForm({ input, onApply, onEdit }: { input: RunInput; onApply: (pricing: Pricing) => void; onEdit: () => void }) {
  const [message, setMessage] = useState('')
  const kinds = Object.keys(nodeLabels) as Node['kind'][]
  const prices = input.pricing.catalogVersion === 'unpriced-v1'
    ? defaultPrices : Object.fromEntries(input.pricing.rates.map(rate => [rate.key, rate.usdPerBundle]))

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values: Partial<Record<Node['kind'], string>> = {}
    try {
      for (const kind of kinds) {
        const value = String(form.get(kind)).trim()
        if (!value) continue
        monthlyCents(value)
        values[kind] = value
      }
      onApply(monthlyPricing(input.graph, values))
      setMessage('Applied monthly prices. Run the simulation to update estimates.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Check the monthly prices.')
    }
  }

  return <form className="editor-fields price-form" aria-label="Illustrative monthly prices" onSubmit={apply}
    onChange={() => { onEdit(); setMessage('Apply prices to use these edits.') }}>
    <h2>Monthly pricing</h2>
    <p>Illustrative USD per instance. Leave a price blank for an unknown rate. Enter 0 for a free component.</p>
    {kinds.map(kind => <label key={kind}>{nodeLabels[kind]} (USD/month)
      <input name={kind} inputMode="decimal" defaultValue={prices[kind] ?? ''} />
    </label>)}
    <button className="editor-action" type="submit">Apply prices</button>
    <p role="status">{message}</p>
  </form>
}
