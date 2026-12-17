import assert from 'node:assert/strict'
import { test } from 'node:test'
import single from '../domain/single-api.json' with { type: 'json' }
import replicated from '../domain/replicated-api.json' with { type: 'json' }
import { starterInput } from '../domain/starter.ts'
import { estimateCost, monthlyPricing, withGraph } from '../cost/provisioned.ts'
import { proposeReplica } from '../optimization/replica.ts'
import { simulate } from './engine.ts'

function storefront(api) {
  const input = starterInput(single.graph)
  input.pricing = monthlyPricing(input.graph, { loadBalancer: '10', api, database: '30' })
  input.failures = [{ id: 'down', nodeId: 'a', startMs: 40000, durationMs: 10000, factor: 0 }]
  return input
}

for (const [rate, original, scaled] of [['20', '6000', '8000'], ['25', '6500', '9000']]) {
  test('V26 itemization and measured replica impact at USD ' + rate + '/API-month', () => {
    const input = storefront(rate)
    const copy = structuredClone(input)
    const baseline = simulate(input)
    const proposal = proposeReplica(input, baseline)
    const candidate = simulate(proposal.input)
    assert.deepEqual(input, copy)
    assert.deepEqual(proposal.input.failures, input.failures)
    assert.deepEqual(proposal.input.traffic, input.traffic)
    assert.equal(proposal.input.seed, input.seed)
    assert.equal(baseline.cost.projectedMonthlyCents, original)
    assert.equal(candidate.cost.projectedMonthlyCents, scaled)
    assert.deepEqual(candidate.cost.lines.map(line => line.projectedMonthlyCents), ['1000', rate + '00', '3000', rate + '00'])
    assert.equal(candidate.cost.lines.at(-1).resourceId, proposal.replicaId)
    assert.equal(BigInt(scaled) - BigInt(original), BigInt(rate) * 100n)
    assert.equal(baseline.summary.succeeded, 24000)
    assert.equal(candidate.summary.succeeded, 39300)
    const reference = simulate(withGraph(input, replicated.graph))
    assert.deepEqual(candidate.samples, reference.samples)
    assert.deepEqual(candidate.events, reference.events)
    for (const result of [baseline, candidate]) {
      const usd = Number(result.cost.projectedMonthlyCents) / 100
      const expected = usd / (730 * 60) / result.summary.succeeded
      assert.ok(Math.abs(Number(result.cost.costPerSuccessUsd) - expected) < 1e-18)
    }
    assert.equal(proposeReplica(proposal.input, candidate), undefined)
    assert.equal(withGraph(proposal.input, single.graph).pricing.meters.length, 3)
  })
}

test('charges the inventory through outages, rounding each line half up before adding', () => {
  const input = storefront('3.65')
  input.pricing = monthlyPricing(input.graph, { loadBalancer: '3.65', api: '3.65', database: '219' })
  const estimate = estimateCost(input, 0)
  // USD 3.65/month is exactly half a cent per hour. USD 219/month is half a cent per minute.
  assert.equal(estimate.projectedHourlyCents, '32')
  assert.equal(estimate.horizonCents, '1')
  assert.equal(estimate.costPerSuccessStatus, 'noSuccesses')
  assert.equal(estimate.costPerSuccessUsd, null)
  assert.equal(estimateCost(input, 0.5).costPerSuccessUsd, '0.010333333333333333')
  input.failures = [{ id: 'all', nodeId: 'a', startMs: 0, durationMs: 60000, factor: 0 }]
  assert.deepEqual(simulate(input).cost, estimate)
})

test('separates absent rates, free nodes, legacy inputs and unsupported billing', () => {
  const input = storefront('0')
  input.pricing = monthlyPricing(input.graph, { api: '0', database: '0' })
  const missing = simulate(input).cost
  assert.deepEqual(missing.missingRateKeys, ['loadBalancer'])
  assert.equal(missing.projectedMonthlyCents, null)
  assert.equal(missing.costPerSuccessUsd, null)
  assert.equal(missing.lines[1].projectedMonthlyCents, '0')
  input.pricing = monthlyPricing(input.graph, { loadBalancer: '0', api: '0', database: '0' })
  assert.equal(simulate(input).cost.projectedMonthlyCents, '0')
  input.pricing = { catalogVersion: 'unpriced-v1', rates: [], meters: [] }
  assert.equal(simulate(input).cost.status, 'incomplete')
  for (const invalid of ['-1', '1.001', '1e5', 'NaN']) assert.throws(() => simulate(storefront(invalid)))
  const unsupported = storefront('10')
  unsupported.pricing.meters[0].trigger = 'processed'
  assert.throws(() => simulate(unsupported), /provisioned/)
})

test('healthy single API produces no scaling recommendation', () => {
  const input = starterInput(single.graph)
  input.traffic.profile.segments[1].startRps = 300
  input.traffic.profile.segments[1].endRps = 300
  assert.equal(proposeReplica(input, simulate(input)), undefined)
})
