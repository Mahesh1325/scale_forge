'use client'

import { useState, type FormEvent } from 'react'
import type { Node, Pricing, RunInput } from '@/domain/models'
import { defaultPrices, monthlyCents, monthlyPricing } from '@/cost/provisioned'
import { cloudPlans, cloudPricing, monthlyVmUsd, quotesSchema, type Quote } from '@/cost/cloud-quotes'
import { nodeLabels } from './canvas-model'

type Props = { input: RunInput; onApply: (pricing: Pricing) => void; onEdit: () => void }

export function PricingForm({ input, onApply, onEdit }: Props) {
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const { source } = input.pricing

  async function refresh() {
    setLoading(true)
    setQuotes([])
    setMessage('')
    try {
      const response = await fetch('/api/pricing', { cache: 'no-store', signal: AbortSignal.timeout(12_000) })
      if (!response.ok) throw new Error()
      setQuotes(quotesSchema.parse(await response.json()))
    } catch {
      setMessage('Cloud prices could not be loaded. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return <>
    <div className="editor-fields price-form">
      <h3>Live cloud prices</h3>
      <p>Compare on-demand Linux list prices for one 2-vCPU, 8-GiB VM per node in US regions. Estimates cover compute for 730 hours per month.</p>
      <button className="editor-action" type="button" disabled={loading} onClick={refresh}>
        {loading ? 'Fetching cloud prices…' : quotes.length ? 'Refresh cloud prices' : 'Fetch cloud prices'}
      </button>
      {quotes.map(quote => {
        const plan = cloudPlans[quote.provider]
        return <div key={quote.provider}>
          <a href={plan.source} target="_blank" rel="noreferrer">{plan.name}</a>
          <p>{plan.sku} · {plan.region}</p>
          {quote.status === 'available' ? <>
            <p>${quote.hourlyUsd} / hour · ${monthlyVmUsd(quote.hourlyUsd)} / VM-month</p>
            <button className="editor-action" type="button" onClick={() => {
              onApply(cloudPricing(input.graph, quote))
              setMessage('Applied ' + plan.name + ' prices. Run the simulation to update estimates.')
            }}>Apply {plan.name} prices</button>
          </> : <p>{quote.status === 'notConfigured' ? 'Google Cloud pricing needs a server API key.' : 'Provider price unavailable. Refresh to retry.'}</p>}
        </div>
      })}
      {source && <p>Applied {cloudPlans[source.provider].name} snapshot · <time dateTime={source.fetchedAt}>{source.fetchedAt}</time></p>}
      <p role="status">{message}</p>
    </div>
    <ManualPricing key={source ? source.provider + source.fetchedAt : 'manual'} input={input} onEdit={onEdit}
      onApply={pricing => { setMessage(''); onApply(pricing) }} />
  </>
}

function ManualPricing({ input, onApply, onEdit }: Props) {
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
    <h3>Manual monthly prices</h3>
    <p>USD per instance for custom estimates and the guided demo. Leave unknown rates blank. Enter 0 for a free component.</p>
    {kinds.map(kind => <label key={kind}>{nodeLabels[kind]} (USD/month)
      <input name={kind} inputMode="decimal" defaultValue={prices[kind] ?? ''} />
    </label>)}
    <button className="editor-action" type="submit">Apply prices</button>
    <p role="status">{message}</p>
  </form>
}
