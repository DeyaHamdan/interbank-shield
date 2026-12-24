import { transferRoute } from '../src/model/route.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BANKS, SCENARIOS, clock, date, formatN, type ScenarioId } from '../src/model/data.ts'
import { assess, getChecks, history, toolResult } from '../src/model/screening.ts'
import {
  initial,
  reducer,
  balance,
  scenarioInput,
  toolsDone,
  type State,
} from '../src/model/store.ts'
const seed = initial()
function finish(state: State) {
  let s = state
  for (let i = 0; s.running && i < 50; i++) s = reducer(s, { type: 'tick' })
  return s
}
for (const scenario of Object.keys(SCENARIOS) as ScenarioId[]) {
  test(scenario + ' follows the scenario evidence, policy, and settlement rules', () => {
    const input = scenarioInput(scenario),
      started = reducer(seed, { type: 'start', input }),
      id = started.active!
    assert.equal(started.txs.length, seed.txs.length + 1)
    assert.strictEqual(reducer(started, { type: 'start', input }), started)
    const s = finish(started),
      tx = s.txs[0],
      outcome = scenario === 'normal' ? 'executed' : scenario === 'cross' ? 'blocked' : 'held'
    assert.equal(tx.id, id)
    assert.equal(tx.outcome, outcome)
    assert.equal(transferRoute(started.txs[0]).credited, 0)
    assert.equal(transferRoute(tx).credited, outcome === 'executed' ? tx.amount : 0)
    if (scenario === 'split') {
      assert.equal(transferRoute(tx).incoming, undefined)
      assert.equal(transferRoute(tx).outgoingCount, 4)
    }
    if (scenario === 'rapid') assert.equal(transferRoute(tx).minutesSinceCredit, 3)
    assert.equal(s.running, false)
    assert.equal(tx.assessment.score, assess(input).score)
    assert.deepEqual(toolsDone(tx), SCENARIOS[scenario].tools)
    assert.equal(
      balance(s.txs, input.from),
      balance(seed.txs, input.from) - (outcome === 'executed' ? input.amount : 0),
    )
    assert.equal(
      balance(s.txs, input.to),
      balance(seed.txs, input.to) + (outcome === 'executed' ? input.amount : 0),
    )
    assert.equal(s.events.filter((e) => e.id === id && e.kind === 'check').length, 14)
    assert.equal(s.events.filter((e) => e.id === id && e.kind === 'outcome').length, 1)
    for (const tool of toolsDone(tx)) assert.ok(toolResult(tool, tx).evidence_id.startsWith('EV-'))
    assert.ok(history(tx).every((h) => h.time < tx.started))
    assert.ok(new Set(history(tx).flatMap((h) => [h.from, h.to])).size >= 3)
  })
}
test('unavailable inputs and correlated signals have the documented score contribution', () => {
  const input = { ...scenarioInput('cross'), amount: 100 },
    checks = getChecks(input)
  assert.equal(assess(input).score, 91)
  assert.equal(checks.find((c) => c.key === 'device')?.status, 'unavailable')
  assert.equal(checks.filter((c) => c.group === 'identity' && c.status === 'flagged').length, 2)
})
test('pause and step freeze or advance exactly one event', () => {
  const run = reducer(seed, { type: 'start', input: scenarioInput('normal') }),
    pause = reducer(run, { type: 'toggle' })
  assert.strictEqual(reducer(pause, { type: 'tick' }), pause)
  const next = reducer(pause, { type: 'step' })
  assert.equal(next.txs[0].step, 1)
  assert.equal(next.running, false)
  assert.equal(reducer(next, { type: 'speed', speed: 2 }).speed, 2)
})
test('merchant release requires review, records a note, and settles once', () => {
  const s = finish(reducer(seed, { type: 'start', input: scenarioInput('merchant') })),
    t = s.txs[0]
  assert.strictEqual(reducer(s, { type: 'decision', id: t.id, allow: true }), s)
  const review = reducer(s, { type: 'status', id: t.id }),
    noted = reducer(review, { type: 'note', id: t.id, note: 'Invoice verified in demo.' })
  const done = reducer(noted, { type: 'decision', id: t.id, allow: true })
  assert.equal(done.txs[0].caseStatus, 'resolved')
  assert.equal(done.txs[0].notes.length, 1)
  assert.strictEqual(reducer(done, { type: 'decision', id: t.id, allow: true }), done)
  assert.equal(balance(done.txs, t.to), balance(s.txs, t.to) + t.amount)
  const replay = finish(reducer(done, { type: 'replay', id: t.id }))
  assert.ok(replay.replay?.done)
  assert.deepEqual(replay.txs, done.txs)
  assert.equal(
    replay.events.filter((e) => e.id === t.id && e.kind === 'replay').length,
    SCENARIOS.merchant.tools.length + 3,
  )
})
test('insufficient funds, invalid precision, and a self-transfer are refused', () => {
  for (const amount of [NaN, Infinity, -1, 0, 0.001, 100000000]) {
    const s = reducer(seed, { type: 'start', input: { ...scenarioInput('normal'), amount } })
    assert.equal(s.active, null)
    assert.strictEqual(s.txs, seed.txs)
  }
  const self = reducer(seed, { type: 'start', input: { ...scenarioInput('normal'), to: 'CDR' } })
  assert.equal(self.active, null)
})
test('a concurrent held release respects a live transfer reservation', () => {
  let s = finish(reducer(seed, { type: 'start', input: scenarioInput('merchant') })),
    t = s.txs[0]
  s = reducer(s, { type: 'status', id: t.id })
  s = reducer(s, {
    type: 'start',
    input: { ...scenarioInput('normal'), from: t.from, to: t.to, amount: balance(s.txs, t.from) },
  })
  const denied = reducer(s, { type: 'decision', id: t.id, allow: true })
  assert.equal(denied.error, 'funds')
  assert.ok(BANKS.every((b) => balance(finish(denied).txs, b.id) >= 0))
})
test('seed and reset are reproducible, with unique transfer IDs and ordered audit events', () => {
  assert.equal(new Set(seed.txs.map((t) => t.id)).size, seed.txs.length)
  assert.ok(seed.events.every((e, i) => !i || e.time <= seed.events[i - 1].time))
  assert.deepEqual(reducer(seed, { type: 'reset' }), seed)
  assert.ok(Math.abs(BANKS.reduce((sum, b) => sum + balance(seed.txs, b.id), 0) - 60000000) < 0.01)
})

test('Arabic formatting uses Western digits for amounts, dates and times', () => {
  for (const text of [formatN(8450.25, 'ar', 2), clock(seed.now, 'ar'), date(seed.now, 'ar')]) {
    assert.match(text, /[0-9]/)
    assert.doesNotMatch(text, /[\u0660-\u0669\u06f0-\u06f9]/)
  }
})

test('the selected rapid case links to the prior credit and the original bank hold', () => {
  const tx = seed.txs.find((t) => t.id === 'TX-48281')!
  const last = history(tx).at(-1)!
  assert.equal(tx.scenario, 'rapid')
  assert.equal(last.to, tx.from)
  assert.equal(tx.started - last.time, 180000)
  assert.equal(new Set([last.from, tx.from, tx.to]).size, 3)
  assert.equal(tx.assessment.decision, 'held')
  assert.equal(tx.outcome, 'held')
})
