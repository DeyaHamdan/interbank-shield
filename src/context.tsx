import { createContext, useContext } from 'react'
import type { Dispatch } from 'react'
import type { Lang, Local, BankId } from './model/data'
import type { Input, FlowLeg } from './model/screening'
import type { State, Action, Tx } from './model/store'
export type Page =
  | 'command'
  | 'network'
  | 'screening'
  | 'lab'
  | 'cases'
  | 'networks'
  | 'watchlist'
  | 'banks'
  | 'analytics'
  | 'audit'
export const pages: Record<Page, Local> = {
  command: ['Command Center', 'مركز القيادة'],
  network: ['Live Transfer Network', 'شبكة الحوالات المباشرة'],
  screening: ['Transfer Screening', 'فحص الحوالات'],
  lab: ['Investigation Lab', 'مختبر التحقيقات'],
  cases: ['Fraud Cases & Alerts', 'القضايا والتنبيهات'],
  networks: ['Fraud Networks', 'شبكات الاحتيال'],
  watchlist: ['Watchlists', 'قوائم المراقبة'],
  banks: ['Bank Network', 'شبكة البنوك'],
  analytics: ['Analytics & Intelligence', 'التحليلات والاستخبارات'],
  audit: ['Audit Timeline', 'سجل التدقيق'],
}
export type Detail =
  | { kind: 'bank'; id: BankId }
  | { kind: 'tx' | 'case'; id: string }
  | { kind: 'controls' | 'notifications' }
  | { kind: 'account'; id: string; tx: string }
  | { kind: 'history'; leg: FlowLeg; tx: string }
  | { kind: 'evidence'; tx: string; tool: string }
export interface Runtime {
  state: State
  dispatch: Dispatch<Action>
  lang: Lang
  setLang: (l: Lang) => void
  l: (v: Local) => string
  t: (en: string, ar: string) => string
  page: Page
  go: (p: Page) => void
  detail: Detail | null
  show: (d: Detail | null) => void
  input: Input
  setInput: (i: Input) => void
  focus: Tx
  select: (id: string) => void
  inspect: (id: string, p: Page) => void
}
export const Context = createContext<Runtime | null>(null)
export const useApp = () => {
  const ctx = useContext(Context)
  if (!ctx) throw Error('Runtime unavailable')
  return ctx
}
