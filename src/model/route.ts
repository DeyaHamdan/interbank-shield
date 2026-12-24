import { history, sender } from './screening.ts'
import type { Tx } from './store.ts'

export function transferRoute(tx: Tx) {
  const legs = history(tx)
  const incoming = legs.filter((leg) => leg.target === sender(tx)).at(-1)
  return {
    legs,
    incoming,
    minutesSinceCredit: incoming ? Math.round((tx.started - incoming.time) / 60000) : null,
    outgoingCount: legs.filter((leg) => leg.source === sender(tx)).length,
    credited: tx.outcome === 'executed' ? tx.amount : 0,
  }
}
