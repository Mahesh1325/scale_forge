import type { Cost, Graph, Node, Pricing, RunInput } from '../domain/models.ts'

export const catalogVersion = 'illustrative-monthly-v1'
export const defaultPrices: Partial<Record<Node['kind'], string>> = {
  loadBalancer: '10.00', api: '20.00', database: '30.00',
}
const monthMs = 730n * 3_600_000n

export function monthlyPricing(graph: Graph, prices = defaultPrices): Pricing {
  return {
    catalogVersion,
    rates: Object.entries(prices).map(([key, usdPerBundle]) => ({
      key, usdPerBundle, bundleSize: '1', unit: 'instance-month',
    })),
    meters: graph.nodes.map(node => ({
      resourceId: node.id, rateKey: node.kind, quantityPerUnit: '1', trigger: 'provisionedMonth',
    })),
  }
}

export function withGraph(input: RunInput, graph: Graph): RunInput {
  const pricing = input.pricing.catalogVersion === catalogVersion
    ? { ...input.pricing, meters: monthlyPricing(graph).meters }
    : input.pricing
  return { ...input, graph, pricing }
}

export function monthlyCents(usd: string): bigint {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(usd)) {
    throw new Error('Enter a nonnegative USD amount with up to 12 whole digits and two decimal places.')
  }
  const [whole, fraction = ''] = usd.split('.')
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
}

function round(numerator: bigint, denominator: bigint) {
  return (2n * numerator + denominator) / (2n * denominator)
}

// Convert the canonical simulated mass (including exponent notation) to a rational.
function perSuccess(monthly: bigint, durationMs: number, successes: number) {
  const [digits, exponent = '0'] = successes.toString().split('e')
  const places = (digits.split('.')[1]?.length ?? 0) - Number(exponent)
  const numerator = monthly * BigInt(durationMs) * 10n ** BigInt(Math.max(0, places))
  const denominator = 100n * monthMs * BigInt(digits.replace('.', '')) * 10n ** BigInt(Math.max(0, -places))
  const precision = 18
  const decimal = round(numerator * 10n ** BigInt(precision), denominator).toString().padStart(precision + 1, '0')
  return decimal.slice(0, -precision) + '.' + decimal.slice(-precision)
}

type Inventory = Pick<RunInput, 'pricing' | 'graph' | 'durationMs'>

export function estimateCost({ pricing, graph, durationMs }: Inventory, successes: number): Cost {
  const legacy = pricing.catalogVersion === 'unpriced-v1' && !pricing.rates.length && !pricing.meters.length
  if (!legacy && pricing.catalogVersion !== catalogVersion) throw new Error('Unsupported pricing catalog.')
  const rates = new Map<string, bigint>()
  for (const rate of pricing.rates) {
    if (rates.has(rate.key) || rate.bundleSize !== '1' || rate.unit !== 'instance-month') {
      throw new Error('Use one monthly USD rate per component type.')
    }
    rates.set(rate.key, monthlyCents(rate.usdPerBundle))
  }
  const meters = new Map(pricing.meters.map(meter => [meter.resourceId, meter]))
  if (!legacy && (meters.size !== graph.nodes.length || meters.size !== pricing.meters.length)) {
    throw new Error('Each node requires one provisioned instance.')
  }
  const missing = new Set<string>()
  let monthly = 0n
  let hourly = 0n
  let horizon = 0n
  const lines = graph.nodes.map(node => {
    const meter = meters.get(node.id)
    if (!legacy && (meter?.rateKey !== node.kind || meter.trigger !== 'provisionedMonth' || meter.quantityPerUnit !== '1')) {
      throw new Error('The monthly catalog supports one provisioned instance per node.')
    }
    const rate = rates.get(node.kind)
    const line = { resourceId: node.id, rateKey: node.kind, quantity: '1', unit: 'instance-month' }
    if (rate === undefined) {
      missing.add(node.kind)
      return { ...line, horizonCents: null, projectedMonthlyCents: null }
    }
    const runCents = round(rate * BigInt(durationMs), monthMs)
    horizon += runCents
    hourly += round(rate, 730n)
    monthly += rate
    return { ...line, horizonCents: runCents.toString(), projectedMonthlyCents: rate.toString() }
  })
  const complete = missing.size === 0
  return {
    catalogVersion: pricing.catalogVersion, currency: 'USD', status: complete ? 'complete' : 'incomplete',
    ...(pricing.source ? { source: pricing.source } : {}),
    lines, missingRateKeys: [...missing].sort(),
    projectedMonthlyCents: complete ? monthly.toString() : null,
    projectedHourlyCents: complete ? hourly.toString() : null,
    horizonCents: complete ? horizon.toString() : null,
    costPerSuccessStatus: successes === 0 ? 'noSuccesses' : complete ? 'available' : 'incomplete',
    costPerSuccessUsd: complete && successes > 0 ? perSuccess(monthly, durationMs, successes) : null,
  }
}
