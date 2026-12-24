import {
  AMMAN_START,
  BANKS,
  SCENARIOS,
  type BankId,
  type CaseStatus,
  type Outcome,
  type ToolName,
} from './data.ts'
import { assess, getChecks, type Input, type Subject } from './screening.ts'
import { watchSeed, type WatchEntry, type WatchSource, type WatchType } from './crime.ts'
export type EventKind =
  | 'init'
  | 'check'
  | 'risk'
  | 'case'
  | 'context'
  | 'tool'
  | 'report'
  | 'policy'
  | 'outcome'
  | 'analyst'
  | 'note'
  | 'replay'
  | 'freeze'
  | 'watch'
export interface Audit {
  kind: EventKind
  id: string
  time: number
  detail: string
}
export type Step = { kind: EventKind; detail: string }
export interface Tx extends Subject {
  step: number
  phase: Step[]
  outcome: Outcome
  finished?: number
  duration: number
  caseStatus?: CaseStatus
  notes: string[]
  analyst: string
  assessment: ReturnType<typeof assess>
}
export interface State {
  txs: Tx[]
  events: Audit[]
  now: number
  running: boolean
  active: string | null
  replay: { id: string; index: number; done: boolean } | null
  speed: number
  next: number
  error: string
  watchlist: WatchEntry[]
  disrupted: string[]
}
export const scenarioInput = (scenario: Input['scenario']): Input => {
  const { amount, from, to } = SCENARIOS[scenario]
  return { scenario, amount, from, to }
}
export function phases(i: Input): Step[] {
  const a = assess(i),
    plan: Step[] = [
      { kind: 'init', detail: '' },
      ...getChecks(i).map((c) => ({ kind: 'check' as const, detail: c.key })),
      { kind: 'risk', detail: String(a.score) },
    ]
  if (a.investigate)
    plan.push(
      { kind: 'case', detail: '' },
      { kind: 'context', detail: '' },
      ...SCENARIOS[i.scenario].tools.map((tool) => ({ kind: 'tool' as const, detail: tool })),
      { kind: 'report', detail: '' },
    )
  plan.push({ kind: 'policy', detail: a.decision }, { kind: 'outcome', detail: a.decision })
  return plan
}
export function makeTx(input: Input, id: string, started: number): Tx {
  return {
    ...input,
    id,
    started,
    phase: phases(input),
    step: 0,
    outcome: 'pending',
    duration: Math.round(
      135 +
        Math.log10(input.amount + 1) * 26 +
        getChecks(input).filter((c) => c.status === 'flagged').length * 19,
    ),
    assessment: assess(input),
    notes: [],
    analyst: ['M. Haddad', 'R. Saleh', 'N. Khalil'][Number(id.slice(-3)) % 3],
  }
}
const log = (tx: Tx, time: number, step: Step): Audit => ({ id: tx.id, time, ...step })
export const caseId = (tx: Tx) => tx.id.replace('TX-', 'CS-')
export const complete = (t: Tx, k: EventKind) =>
  t.phase.findIndex((p) => p.kind === k) >= 0 && t.phase.findIndex((p) => p.kind === k) <= t.step
export const checked = (t: Tx) =>
  t.phase.slice(0, t.step + 1).filter((p) => p.kind === 'check').length
export const toolsDone = (t: Tx) =>
  t.phase
    .slice(0, t.step + 1)
    .filter((p) => p.kind === 'tool')
    .map((p) => p.detail as ToolName)
export const balance = (txs: Tx[], id: BankId) =>
  Math.round(
    txs.reduce(
      (sum, t) =>
        sum +
        (t.outcome === 'executed' ? (t.from === id ? -t.amount : t.to === id ? t.amount : 0) : 0),
      10000000,
    ) * 100,
  ) / 100
export function initial(): State {
  const txs: Tx[] = [],
    events: Audit[] = []
  const count = 1284
  for (let i = 0; i < count; i++) {
    const offset = count - 1 - i
    const scenario: Input['scenario'] =
      offset === 0
        ? 'normal'
        : offset === 1
          ? 'cross'
          : offset === 2
            ? 'rapid'
            : offset === 4
              ? 'split'
              : offset === 6
                ? 'merchant'
                : offset === 8
                  ? 'scam'
                  : i % 59 === 0
                    ? 'cross'
                    : i % 41 === 0
                      ? 'rapid'
                      : i % 49 === 0
                        ? 'split'
                        : i % 43 === 0
                          ? 'merchant'
                          : i % 47 === 0
                            ? 'scam'
                            : 'normal'
    const srcIndex = (Math.imul(i + 17, 2654435761) >>> 0) % 6
    const from = BANKS[srcIndex].id,
      to = BANKS[(srcIndex + 1 + ((Math.imul(i + 61, 1597334677) >>> 0) % 5)) % 6].id
    const amount =
      scenario === 'normal'
        ? Math.round((120 + ((i * 907) % 1680) + (i % 4) * 0.25) * 100) / 100
        : SCENARIOS[scenario].amount
    const age =
      offset < 40
        ? offset * 41000 + ((offset * 809) % 8000)
        : offset < 760
          ? 2000000 +
            ((offset - 40) / 720 +
              0.0035 * Math.sin(((offset - 40) / 720) * 76) +
              0.006 * Math.sin(((offset - 40) / 720) * 19)) *
              83000000
          : 87000000 + Math.pow((offset - 760) / 524, 1.4) * 2480000000
    const started = AMMAN_START - Math.round(age) - 42000
    const t = makeTx({ from, to, amount, scenario }, 'TX-' + String(47000 + i), started)
    t.step = t.phase.length - 1
    t.outcome = t.assessment.decision
    t.finished = started + t.step * 1000
    t.phase.forEach((p, j) => events.push(log(t, started + j * 1000, p)))
    if (t.assessment.investigate) {
      t.caseStatus = offset < 120 ? (i % 3 === 0 ? 'review' : 'open') : 'resolved'
      if (t.caseStatus === 'resolved' && t.outcome === 'held') {
        t.outcome = t.scenario === 'merchant' ? 'executed' : 'blocked'
        events.push(
          log(t, t.finished + 1000, { kind: 'analyst', detail: t.outcome }),
          log(t, t.finished + 2000, { kind: 'outcome', detail: t.outcome }),
        )
        t.finished += 2000
      }
      if (t.caseStatus === 'resolved' || t.caseStatus === 'review')
        events.push(log(t, t.finished + 3000, { kind: 'analyst', detail: t.caseStatus }))
    }
    txs.push(t)
  }
  return {
    txs: txs.reverse(),
    events: events.sort((a, b) => b.time - a.time),
    now: AMMAN_START,
    running: false,
    active: null,
    replay: null,
    speed: 1,
    next: 47000 + count,
    error: '',
    watchlist: watchSeed(),
    disrupted: [],
  }
}
export type Action =
  | { type: 'start'; input: Input }
  | { type: 'tick' | 'step' | 'toggle' | 'reset' }
  | { type: 'speed'; speed: number }
  | { type: 'decision'; id: string; allow: boolean }
  | { type: 'status'; id: string }
  | { type: 'note'; id: string; note: string }
  | { type: 'replay'; id: string }
  | { type: 'watchToggle'; id: string }
  | { type: 'watchAdd'; value: string; typeKey: WatchType; source: WatchSource }
  | { type: 'disrupt'; id: string }
function advance(s: State): State {
  const now = s.now + 1000
  if (s.replay && !s.replay.done) {
    const { id, index } = s.replay,
      t = s.txs.find((x) => x.id === id)!
    const sequence = t.phase.filter((p) => ['context', 'tool', 'report'].includes(p.kind))
    const p = sequence[index],
      done = index + 1 >= sequence.length
    return {
      ...s,
      now,
      running: !done && s.running,
      replay: { id, index: index + 1, done },
      events: [
        log(t, now, { kind: 'replay', detail: p.kind === 'tool' ? p.detail : p.kind }),
        ...s.events,
      ],
    }
  }
  const t = s.txs.find((t) => t.id === s.active)
  if (!t || t.outcome !== 'pending') return { ...s, running: false }
  const step = t.step + 1,
    p = t.phase[step]
  let updated: Tx = { ...t, step }
  if (p.kind === 'case') updated.caseStatus = 'open'
  const done = p.kind === 'outcome'
  if (done) updated = { ...updated, outcome: t.assessment.decision, finished: now }
  return {
    ...s,
    now,
    txs: s.txs.map((x) => (x === t ? updated : x)),
    active: done ? null : t.id,
    running: s.running && !done,
    events: [log(t, now, p), ...s.events],
  }
}
export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'reset':
      return initial()
    case 'speed':
      return [0.5, 1, 2].includes(a.speed) ? { ...s, speed: a.speed } : s
    case 'toggle':
      return s.active || (s.replay && !s.replay.done) ? { ...s, running: !s.running } : s
    case 'step':
      return advance({ ...s, running: false })
    case 'tick':
      return s.running ? advance(s) : s
    case 'start': {
      if (s.active || (s.replay && !s.replay.done)) return s
      const i = a.input
      if (
        !BANKS.some((b) => b.id === i.from) ||
        !BANKS.some((b) => b.id === i.to) ||
        i.from === i.to ||
        !Number.isFinite(i.amount) ||
        i.amount < 0.01 ||
        Math.abs(i.amount * 100 - Math.round(i.amount * 100)) > 0.0001 ||
        i.amount > balance(s.txs, i.from)
      )
        return { ...s, error: 'invalid' }
      const t = makeTx(i, 'TX-' + s.next, s.now)
      return {
        ...s,
        error: '',
        next: s.next + 1,
        active: t.id,
        running: true,
        replay: null,
        txs: [t, ...s.txs],
        events: [log(t, s.now, t.phase[0]), ...s.events],
      }
    }
    case 'replay': {
      const t = s.txs.find((t) => t.id === a.id)
      if (!t || !complete(t, 'report') || s.active || (s.replay && !s.replay.done)) return s
      return {
        ...s,
        running: true,
        replay: { id: t.id, index: 0, done: false },
        events: [log(t, s.now, { kind: 'replay', detail: 'case' }), ...s.events],
      }
    }
    case 'watchToggle': {
      const entry = s.watchlist.find((w) => w.id === a.id)
      if (!entry) return s
      const updated = { ...entry, active: !entry.active },
        stamp: Audit = {
          id: updated.id,
          time: s.now,
          kind: 'watch',
          detail: (updated.active ? 'activated ' : 'suspended ') + updated.value,
        }
      return {
        ...s,
        watchlist: s.watchlist.map((w) => (w === entry ? updated : w)),
        events: [stamp, ...s.events],
      }
    }
    case 'watchAdd': {
      const value = a.value.trim().slice(0, 60)
      if (!value) return s
      const id = 'WL-' + String(120 + s.watchlist.length),
        entry: WatchEntry = {
          id,
          type: a.typeKey,
          value,
          source: a.source,
          added: s.now,
          active: true,
          note: [
            'Manually added from the central bank console.',
            'أُضيف يدوياً من وحدة تحكم البنك المركزي.',
          ],
        },
        stamp: Audit = { id, time: s.now, kind: 'watch', detail: 'added ' + value }
      return { ...s, watchlist: [...s.watchlist, entry], events: [stamp, ...s.events] }
    }
    case 'disrupt': {
      if (s.disrupted.includes(a.id)) return s
      const now = s.now,
        events: Audit[] = [
          { id: a.id, time: now, kind: 'freeze', detail: 'network ' + a.id + ' freeze order issued' },
          {
            id: a.id,
            time: now + 1000,
            kind: 'freeze',
            detail: 'network ' + a.id + ' accounts restricted across all banks',
          },
          {
            id: a.id,
            time: now + 2000,
            kind: 'freeze',
            detail: 'victim banks notified · STR package prepared for the FIU',
          },
        ]
      return { ...s, disrupted: [...s.disrupted, a.id], events: [...events.reverse(), ...s.events] }
    }
    default: {
      const t = s.txs.find((t) => t.id === a.id)
      if (!t || !t.caseStatus) return s
      let u = { ...t }
      const additions: Step[] = []
      if (a.type === 'note') {
        const note = a.note.trim().slice(0, 1000)
        if (!note) return s
        u.notes = [...u.notes, note]
        additions.push({ kind: 'note', detail: note })
      }
      if (a.type === 'status') {
        if (
          t.caseStatus === 'resolved' ||
          t.outcome === 'pending' ||
          (t.caseStatus === 'review' && t.outcome === 'held')
        )
          return s
        u.caseStatus = t.caseStatus === 'open' ? 'review' : 'resolved'
        additions.push({ kind: 'analyst', detail: u.caseStatus })
      }
      if (a.type === 'decision') {
        if (t.outcome !== 'held' || t.caseStatus !== 'review') return s
        if (
          a.allow &&
          balance(s.txs, t.from) -
            s.txs
              .filter((x) => x.from === t.from && x.outcome === 'pending')
              .reduce((n, x) => n + x.amount, 0) <
            t.amount
        )
          return { ...s, error: 'funds' }
        u.outcome = a.allow ? 'executed' : 'blocked'
        u.caseStatus = 'resolved'
        u.finished = s.now
        additions.push(
          { kind: 'analyst', detail: u.outcome },
          { kind: 'outcome', detail: u.outcome },
        )
      }
      return {
        ...s,
        error: '',
        txs: s.txs.map((x) => (x === t ? u : x)),
        events: [...additions.reverse().map((p) => log(t, s.now, p)), ...s.events],
      }
    }
  }
}
