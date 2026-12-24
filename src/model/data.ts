export type Lang = 'en' | 'ar'
export type Local = readonly [string, string]
export type BankId = 'CDR' | 'PTR' | 'HRZ' | 'AMT' | 'FLC' | 'OAS'
export type ScenarioId = 'normal' | 'rapid' | 'cross' | 'merchant' | 'split' | 'scam'
export type Risk = 'low' | 'elevated' | 'high' | 'critical'
export type Outcome = 'executed' | 'held' | 'blocked' | 'pending'
export type CaseStatus = 'open' | 'review' | 'resolved'
export type ToolName =
  | 'trace_money_flow'
  | 'find_linked_accounts'
  | 'get_account_behavior'
  | 'get_fraud_reports'
  | 'get_device_identity_signals'
  | 'analyze_location_anomalies'
  | 'get_evidence'
export const BANKS: { id: BankId; name: Local; short: Local; color: string }[] = [
  { id: 'CDR', name: ['Arab Bank', 'البنك العربي'], short: ['Arab Bank', 'العربي'], color: '#38d8c0' },
  {
    id: 'PTR',
    name: ['Bank of Jordan', 'بنك الأردن'],
    short: ['Bank of Jordan', 'بنك الأردن'],
    color: '#a496eb',
  },
  { id: 'HRZ', name: ['Cairo Amman Bank', 'بنك القاهرة عمّان'], short: ['Cairo Amman', 'القاهرة عمّان'], color: '#6fafff' },
  {
    id: 'AMT',
    name: ['Housing Bank for Trade and Finance', 'بنك الإسكان للتجارة والتمويل'],
    short: ['Housing Bank', 'الإسكان'],
    color: '#edb96b',
  },
  { id: 'FLC', name: ['Jordan Kuwait Bank', 'البنك الأردني الكويتي'], short: ['Jordan Kuwait', 'الأردني الكويتي'], color: '#f18d96' },
  { id: 'OAS', name: ['Jordan Ahli Bank', 'البنك الأهلي الأردني'], short: ['Jordan Ahli', 'الأهلي الأردني'], color: '#6ac8a3' },
]
export const bank = (id: BankId) => BANKS.find((b) => b.id === id)!
export const SCENARIOS: Record<
  ScenarioId,
  {
    name: Local
    amount: number
    from: BankId
    to: BankId
    tools: ToolName[]
    finding: Local
    alternative: Local
    missing: Local
    action: Local
  }
> = {
  normal: {
    name: ['Normal transfer', 'حوالة اعتيادية'],
    amount: 420,
    from: 'CDR',
    to: 'PTR',
    tools: [],
    finding: [
      'Routine domestic payment within the account profile.',
      'دفعة محلية اعتيادية ضمن نمط الحساب.',
    ],
    alternative: [
      'A one-off purchase can change the expected amount.',
      'قد يغير شراء استثنائي المبلغ المتوقع.',
    ],
    missing: ['Payment purpose is self-reported.', 'الغرض من الدفع مصرّح به ذاتياً.'],
    action: ['Allow after standard checks.', 'السماح بعد الفحوصات المعتادة.'],
  },
  rapid: {
    name: ['Rapid fund forwarding', 'إعادة توجيه الأموال سريعاً'],
    amount: 8450,
    from: 'PTR',
    to: 'OAS',
    tools: ['trace_money_flow', 'find_linked_accounts', 'get_account_behavior', 'get_evidence'],
    finding: [
      'The sender received funds shortly before the attempted onward payment. The timing supports a forwarding-pattern alert.',
      'استلم المرسل أموالاً قبل محاولة التحويل اللاحقة بقليل. يدعم التوقيت تنبيه إعادة التوجيه.',
    ],
    alternative: [
      'An agent could be settling a documented invoice.',
      'قد يقوم وكيل بتسوية فاتورة موثقة.',
    ],
    missing: [
      'The commercial purpose and beneficial owner are unavailable.',
      'الغرض التجاري والمستفيد الحقيقي غير متاحين.',
    ],
    action: ['Hold pending source-of-funds review.', 'تعليق الحوالة لحين مراجعة مصدر الأموال.'],
  },
  cross: {
    name: ['Cross-bank fraud connection', 'ارتباط ببلاغ عبر البنوك'],
    amount: 12800,
    from: 'FLC',
    to: 'HRZ',
    tools: [
      'get_fraud_reports',
      'find_linked_accounts',
      'trace_money_flow',
      'get_device_identity_signals',
      'get_evidence',
    ],
    finding: [
      'A verified sandbox report references the recipient account. The report documents an account link. Intent remains unverified.',
      'يشير بلاغ تجريبي موثّق إلى حساب المستلم. يثبت البلاغ ارتباط الحساب، وتبقى النية غير مؤكدة.',
    ],
    alternative: [
      'A compromised account may belong to an uninvolved customer.',
      'قد يعود الحساب المخترق إلى عميل غير متورط.',
    ],
    missing: [
      'Independent confirmation of account control is unavailable.',
      'لا يتوفر تأكيد مستقل لهوية الشخص المسيطر على الحساب.',
    ],
    action: [
      'Reject under the experimental report-match policy.',
      'رفض الحوالة وفق سياسة مطابقة البلاغ التجريبية.',
    ],
  },
  merchant: {
    name: ['Legitimate merchant', 'تاجر مشروع'],
    amount: 6700,
    from: 'AMT',
    to: 'CDR',
    tools: [
      'get_account_behavior',
      'trace_money_flow',
      'analyze_location_anomalies',
      'get_evidence',
    ],
    finding: [
      'Volume exceeds the retail baseline. The merchant profile and settlement batch explain the elevated activity.',
      'يتجاوز الحجم المرجع المعتاد. يفسر ملف التاجر ودفعة التسوية النشاط المرتفع.',
    ],
    alternative: [
      'A seasonal sales event can produce a similar surge.',
      'قد يؤدي موسم المبيعات إلى ارتفاع مماثل.',
    ],
    missing: [
      'Independent invoice reconciliation is unavailable.',
      'لا تتوفر مطابقة مستقلة للفواتير.',
    ],
    action: [
      'Review the merchant evidence and consider release.',
      'مراجعة أدلة التاجر والنظر في الإفراج عن الحوالة.',
    ],
  },
  split: {
    name: ['Transaction splitting', 'تجزئة الحوالات'],
    amount: 975,
    from: 'HRZ',
    to: 'AMT',
    tools: ['trace_money_flow', 'find_linked_accounts', 'get_account_behavior', 'get_evidence'],
    finding: [
      'Multiple similar payments went to distinct accounts in a short interval. The pattern warrants review.',
      'أُرسلت دفعات متشابهة إلى حسابات مختلفة خلال فترة قصيرة ويستدعي النمط المراجعة.',
    ],
    alternative: [
      'A payroll batch could explain the distribution.',
      'يمكن أن تفسر دفعة رواتب هذا التوزيع.',
    ],
    missing: [
      'The payroll file and underlying invoices are unavailable.',
      'ملف الرواتب والفواتير الأساسية غير متاحة.',
    ],
    action: [
      'Request the payment schedule before release.',
      'طلب جدول الدفعات قبل الإفراج عن الحوالة.',
    ],
  },
  scam: {
    name: ['Scam proceeds collection', 'تحصيل مردودات نصب'],
    amount: 5300,
    from: 'OAS',
    to: 'PTR',
    tools: [
      'get_fraud_reports',
      'trace_money_flow',
      'find_linked_accounts',
      'get_account_behavior',
      'get_evidence',
    ],
    finding: [
      'Verified victim reports reference inbound credits to this account within the last hour. The aggregated amount matches a scam-proceeds collection pattern, and the sending account appears on the national fraud watchlist.',
      'تشير بلاغات ضحايا موثّقة إلى واردات لهذا الحساب خلال الساعة الأخيرة. يطابق المجموع نمط تحصيل مردودات نصب، ويظهر الحساب المرسل في قائمة الاحتيال الوطنية.',
    ],
    alternative: [
      'A legitimate fundraising collection could produce similar inbound credits.',
      'يمكن أن تنتج حملة تبرعات مشروعة واردات متشابهة.',
    ],
    missing: [
      'Fundraising authorization and the identity of the beneficial owner are unavailable.',
      'لا تتوفر ترخيص جمع التبرعات ولا هوية المستفيد الحقيقي.',
    ],
    action: [
      'Hold and notify the victims’ banks while the source of funds is verified.',
      'تعليق الحوالة وإخطار بنوك الضحايا لحين التحقق من مصدر الأموال.',
    ],
  },
}
export const LABEL = {
  low: ['Low', 'منخفض'],
  elevated: ['Elevated', 'مرتفع نسبياً'],
  high: ['High', 'مرتفع'],
  critical: ['Critical', 'حرج'],
  executed: ['Cleared', 'مُنفّذة'],
  held: ['Held', 'معلّقة'],
  blocked: ['Blocked', 'محظورة'],
  pending: ['In transit', 'قيد المعالجة'],
  open: ['Open', 'مفتوحة'],
  review: ['Under review', 'قيد المراجعة'],
  resolved: ['Resolved', 'محلولة'],
  passed: ['Passed', 'اجتاز'],
  flagged: ['Flagged', 'إشارة خطر'],
  unavailable: ['Unavailable', 'غير متاح'],
  running: ['Running', 'جارٍ'],
  waiting: ['Pending', 'بالانتظار'],
} as const
export const toolsList: ToolName[] = [
  'trace_money_flow',
  'find_linked_accounts',
  'get_account_behavior',
  'get_fraud_reports',
  'get_device_identity_signals',
  'analyze_location_anomalies',
  'get_evidence',
]
export const AMMAN_START = Date.UTC(2026, 10, 27, 11, 32, 18)
export const local = (value: Local, lang: Lang) => value[lang === 'ar' ? 1 : 0]
export const formatN = (v: number, lang: Lang = 'en', digits = 0) =>
  new Intl.NumberFormat(lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', {
    maximumFractionDigits: digits,
  }).format(v)
export const clock = (ts: number, lang: Lang = 'en', seconds = true) =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', {
    timeZone: 'Asia/Amman',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' } : {}),
  }).format(ts)
export const date = (ts: number, lang: Lang = 'en') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', {
    timeZone: 'Asia/Amman',
    day: '2-digit',
    month: 'short',
  }).format(ts)
