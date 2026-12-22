import assert from 'node:assert/strict'
import { test } from 'node:test'
import { proposeReplica } from '../../optimization/replica.ts'
import { simulate } from '../../simulation/engine.ts'
import { experimentInput, experiments } from './experiments.ts'

const predictions = {
  saturation: [30000, 11700, 300, '6000'],
  balance: [42000, 0, 0, '8000'],
  outage: [24000, 17700, 300, '6000'],
  replica: [24000, 17700, 300, '6000'],
  tradeoff: [24000, 17700, 300, '6500'],
  replay: [39300, 2700, 0, '8000'],
}

test('each lesson opens the advertised starter and reproduces its predictions', () => {
  assert.deepEqual(experiments.map(item => item.id), Object.keys(predictions))
  for (const lesson of experiments) {
    const input = experimentInput(lesson)
    const result = simulate(input)
    const { offered, succeeded, failed, pendingAtEnd } = result.summary
    assert.equal(offered, 42000)
    assert.deepEqual([succeeded, failed, pendingAtEnd, result.cost.projectedMonthlyCents], predictions[lesson.id], lesson.id)
    const rate = at => {
      const row = result.samples.find(item => item.window.startMs === at * 1000)
      return row.interval.succeeded * 1000 / (row.window.endMs - row.window.startMs)
    }
    if (lesson.id === 'balance') {
      const sample = result.samples.find(item => item.window.startMs === 35000)
      for (const id of ['a', 'b']) assert.equal(sample.nodes.find(item => item.nodeId === id).utilization, 0.75)
    }
    if (lesson.id === 'saturation') assert.equal(rate(30), 600)
    if (lesson.id === 'outage') assert.deepEqual([rate(40), rate(50)], [0, 600])
    if (lesson.id === 'replay') {
      assert.equal(rate(50), 1050)
      assert.deepEqual(simulate(structuredClone(input)), result)
    }
    if (lesson.id === 'replica' || lesson.id === 'tradeoff') {
      const candidate = simulate(proposeReplica(input, result).input)
      assert.equal(candidate.summary.succeeded, 39300)
      assert.equal(candidate.cost.projectedMonthlyCents, lesson.id === 'tradeoff' ? '9000' : '8000')
    }
  }
})
