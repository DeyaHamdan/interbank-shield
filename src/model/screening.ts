import {
  BANKS,
  SCENARIOS,
  type BankId,
  type Local,
  type Risk,
  type ScenarioId,
  type ToolName,
} from './data.ts'
export interface Input {
  scenario: ScenarioId
  from: BankId
  to: BankId
  amount: number
}
export interface Check {
  key: string
  name: Local
  description: Local
  input: Local
  reference: Local
  status: 'passed' | 'flagged' | 'unavailable'
  reason: Local
  group: string
  weight: number
}
const pair = (v: string): Local => [v, v]
const yes: Local = ['Matched', 'مطابق'],
  no: Local = ['No match', 'لا توجد مطابقة'],
  na: Local = ['Unavailable', 'غير متاح']
export function getChecks(input: Input): Check[] {
  const { scenario: s, amount } = input
  const rapid = s === 'rapid',
    split = s === 'split',
    merchant = s === 'merchant',
    cross = s === 'cross',
    scam = s === 'scam'
  const base = merchant ? 2500 : rapid ? 2900 : cross ? 5800 : scam ? 3000 : 1000
  const count = merchant ? 38 : split ? 7 : scam ? 9 : 2
  const row = (
    key: string,
    name: Local,
    description: Local,
    value: Local,
    reference: Local,
    hit: boolean | null,
    group: string,
    weight: number,
    reason: Local,
  ): Check => ({
    key,
    name,
    description,
    input: value,
    reference,
    status: hit === null ? 'unavailable' : hit ? 'flagged' : 'passed',
    group,
    weight,
    reason:
      hit === null
        ? ['No signal was supplied in this fixture.', 'لم تتوفر إشارة في هذه العينة.']
        : hit
          ? reason
          : ['Within the experimental reference.', 'ضمن المرجع التجريبي.'],
  })
  return [
    row(
      'forward',
      ['Rapid fund forwarding', 'إعادة توجيه سريعة'],
      ['Time since substantial inbound credit', 'الزمن منذ آخر إيداع كبير'],
      rapid ? ['3 min', '3 دقائق'] : ['180 min', '180 دقيقة'],
      ['< 5 min', 'أقل من 5 دقائق'],
      rapid,
      'movement',
      52,
      [
        'An incoming credit precedes this attempt by three minutes.',
        'يسبق إيداع وارد هذه المحاولة بثلاث دقائق.',
      ],
    ),
    row(
      'frequency',
      ['High transaction frequency', 'ارتفاع تكرار الحوالات'],
      ['Debit attempts in the observed hour', 'محاولات الخصم خلال الساعة المرصودة'],
      pair(String(count)),
      pair('≤ 6 / h'),
      count > 6,
      'frequency',
      28,
      ['The observed hourly count exceeds six.', 'تجاوز العدد المرصود ست حوالات في الساعة.'],
    ),
    row(
      'splitting',
      ['Transaction splitting', 'تجزئة الحوالات'],
      ['Similar payments to distinct accounts', 'دفعات متقاربة لحسابات مختلفة'],
      pair(split ? '4' : '0'),
      pair('≥ 3'),
      split,
      'movement',
      39,
      ['Four similar payments were observed.', 'رُصدت أربع دفعات متقاربة.'],
    ),
    row(
      'report',
      ['Verified fraud reports', 'بلاغات احتيال موثقة'],
      ['Recipient match in the fixture report register', 'مطابقة المستلم في سجل البلاغات التجريبي'],
      cross ? yes : no,
      ['Verified account match', 'تطابق حساب موثق'],
      cross,
      'identity',
      83,
      ['A verified report names the recipient account.', 'يذكر بلاغ موثق حساب المستلم.'],
    ),
    row(
      'victim_reports',
      ['Verified victim reports', 'بلاغات ضحايا موثقة'],
      ['Reports referencing inbound credits to this account', 'بلاغات تشير إلى واردات هذا الحساب'],
      scam ? ['3 / 24h', '3 خلال 24 ساعة'] : ['0 / 24h', '0 خلال 24 ساعة'],
      pair('≥ 1 verified'),
      scam,
      'identity',
      46,
      ['Three verified victim reports arrived within 24 hours.', 'استُلمت ثلاثة بلاغات ضحايا موثقة خلال 24 ساعة.'],
    ),
    row(
      'watchlist',
      ['National fraud watchlist', 'قائمة الاحتيال الوطنية'],
      ['Sender match in the shared watchlist register', 'مطابقة المرسل في سجل القائمة الوطنية المشتركة'],
      scam ? yes : no,
      ['Active watchlist entry', 'إدخال نشط في القائمة'],
      scam,
      'identity',
      30,
      ['The sending account matches an active watchlist entry.', 'يطابق الحساب المرسل إدخالاً نشطاً في القائمة.'],
    ),
    row(
      'shared',
      ['Shared fraud indicators', 'مؤشرات مشتركة'],
      ['Partner intelligence match', 'مطابقة في معلومات الشركاء'],
      cross ? yes : no,
      ['Shared account indicator', 'مؤشر حساب مشترك'],
      cross,
      'identity',
      25,
      ['The shared flag refers to the same report.', 'تشير العلامة المشتركة إلى البلاغ نفسه.'],
    ),
    row(
      'device',
      ['Device / identity flags', 'إشارات الجهاز والهوية'],
      ['Availability of identity telemetry', 'توفر بيانات الهوية'],
      na,
      ['Device attestation', 'إثبات الجهاز'],
      null,
      'identity',
      15,
      na,
    ),
    row(
      'location',
      ['Location flags', 'إشارات الموقع'],
      ['Availability of location telemetry', 'توفر بيانات الموقع'],
      na,
      ['Location sample', 'عينة موقع'],
      null,
      'location',
      12,
      na,
    ),
    row(
      'amount',
      ['Amount anomaly', 'شذوذ المبلغ'],
      ['Amount against the account baseline', 'مقارنة المبلغ بمرجع الحساب'],
      pair(amount + ' JOD'),
      pair('≤ ' + base * 2 + ' JOD'),
      amount > base * 2,
      'amount',
      19,
      ['Amount exceeds twice the profile baseline.', 'يتجاوز المبلغ ضعف مرجع الحساب.'],
    ),
    row(
      'rate',
      ['Frequency anomaly', 'شذوذ التكرار'],
      ['Observed activity against past hourly count', 'النشاط المرصود مقابل العدد المعتاد'],
      pair(String(count)),
      pair('≤ 6 / h'),
      count > 6,
      'frequency',
      24,
      ['The account has a higher hourly rate.', 'ارتفع المعدل الساعي للحساب.'],
    ),
    row(
      'time',
      ['Unusual transaction time', 'توقيت غير معتاد'],
      ['Payment time against account activity window', 'توقيت الدفع مقابل نافذة نشاط الحساب'],
      ['Within active window', 'داخل نافذة النشاط'],
      ['24-hour account', 'حساب نشط طوال اليوم'],
      false,
      'time',
      8,
      na,
    ),
    row(
      'income',
      ['Income / activity mismatch', 'تباين الدخل والنشاط'],
      ['Declared income compared with account turnover', 'مقارنة الدخل المعلن بحركة الحساب'],
      na,
      ['Verified income', 'دخل موثق'],
      null,
      'amount',
      15,
      na,
    ),
    row(
      'change',
      ['Sudden behavioral change', 'تغير سلوكي مفاجئ'],
      ['Recent shift in activity profile', 'تغير حديث في نمط النشاط'],
      merchant ? ['Volume surge', 'ارتفاع الحجم'] : ['Stable', 'مستقر'],
      ['Historical activity', 'النشاط التاريخي'],
      merchant,
      'frequency',
      27,
      ['Merchant batch volume increased.', 'ارتفع حجم دفعة تسوية التاجر.'],
    ),
  ]
}
export function strongestFlags(checks: Check[]) {
  const groups = new Map<string, Check>()
  for (const check of checks) {
    if (check.status === 'flagged' && check.weight > (groups.get(check.group)?.weight ?? 0)) {
      groups.set(check.group, check)
    }
  }
  return [...groups.values()].sort((a, b) => b.weight - a.weight)
}
export const baselineScore = 8
export const scoreLimit = 99
export function assess(input: Input) {
  const score = Math.min(
    scoreLimit,
    strongestFlags(getChecks(input)).reduce((sum, c) => sum + c.weight, baselineScore),
  )
  const risk: Risk =
    score >= 85 ? 'critical' : score >= 60 ? 'high' : score >= 35 ? 'elevated' : 'low'
  return {
    score,
    risk,
    investigate: score >= 35,
    decision:
      score >= 85 ? ('blocked' as const) : score >= 35 ? ('held' as const) : ('executed' as const),
  }
}
export interface FlowLeg {
  id: string
  from: BankId
  to: BankId
  source: string
  target: string
  amount: number
  time: number
}
export type Subject = Input & { id: string; started: number }
export const account = (bank: BankId, key: string) => bank + '-' + key
export const sender = (t: Subject) => account(t.from, t.id.slice(-4))
export const receiver = (t: Subject) => account(t.to, '8' + t.id.slice(-3))
export function history(t: Subject): FlowLeg[] {
  const others = BANKS.map((b) => b.id).filter((id) => id !== t.from && id !== t.to)
  const prefix = 'H-' + t.id.slice(3) + '-'
  const leg = (
    i: number,
    from: BankId,
    to: BankId,
    source: string,
    target: string,
    amount: number,
    ago: number,
  ): FlowLeg => ({
    id: prefix + i,
    from,
    to,
    source,
    target,
    amount: Math.max(0.01, Math.round(amount * 100) / 100),
    time: t.started - ago * 60000,
  })
  if (t.scenario === 'split')
    return [0, 1, 2, 3].map((i) =>
      leg(
        i + 1,
        t.from,
        others[i],
        sender(t),
        account(others[i], '31' + i),
        [965, 980, 970, 975][i],
        18 - i * 3,
      ),
    )
  if (t.scenario === 'scam')
    return [0, 1, 2].map((i) =>
      leg(
        i + 1,
        others[i],
        t.from,
        account(others[i], '5' + (110 + i)),
        sender(t),
        [1750, 1800, 1750][i],
        55 - i * 18,
      ),
    )
  const minutes = t.scenario === 'rapid' ? 3 : 180
  return [
    leg(
      1,
      others[1],
      others[0],
      account(others[1], '2140'),
      account(others[0], '3061'),
      t.amount * 1.15,
      minutes + 7,
    ),
    leg(2, others[0], t.from, account(others[0], '3061'), sender(t), t.amount * 1.08, minutes),
  ]
}
export function toolResult(tool: ToolName, t: Subject) {
  const h = history(t),
    checks = getChecks(t),
    ref = 'EV-' + t.id.slice(3) + '-' + (SCENARIOS[t.scenario].tools.indexOf(tool) + 1)
  const args = {
    transfer_id: t.id,
    account: tool === 'get_fraud_reports' ? receiver(t) : sender(t),
  }
  const results: Record<ToolName, object> = {
    trace_money_flow: {
      executed_history: h.map((v) => v.id),
      amounts_jod: h.map((v) => v.amount),
      times: h.map((v) => new Date(v.time).toISOString()),
    },
    find_linked_accounts: {
      account_ids: [...new Set(h.flatMap((v) => [v.source, v.target]))],
      basis: 'executed historical transfers',
    },
    get_account_behavior: {
      observed_hourly_count: Number(checks[1].input[0]),
      baseline_hourly_limit: 6,
      profile:
        t.scenario === 'merchant'
          ? 'registered merchant'
          : t.scenario === 'scam'
            ? 'suspected money mule'
            : 'personal',
      settlement_batch_verified: t.scenario === 'merchant',
    },
    get_fraud_reports: {
      verified_reports:
        t.scenario === 'cross' || t.scenario === 'scam' ? ['RPT-' + t.id.slice(-4)] : [],
      account: receiver(t),
    },
    get_device_identity_signals: { status: 'UNAVAILABLE' },
    analyze_location_anomalies: { status: 'UNAVAILABLE' },
    get_evidence: {
      indicators: checks.filter((c) => c.status === 'flagged').map((c) => evidenceId(t, c.key)),
      source: 'sandbox fixture',
    },
  }
  return { tool: tool + '()', arguments: args, evidence_id: ref, result: results[tool] }
}
export function evidenceId(t: Subject, key: string) {
  return 'EV-' + t.id.slice(3) + '-' + key.toUpperCase()
}
