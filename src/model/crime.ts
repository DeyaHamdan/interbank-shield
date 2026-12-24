import { AMMAN_START, type BankId, type Local, type Risk, type ScenarioId } from './data.ts'

export type WatchType = 'account' | 'phone' | 'device' | 'entity'
export type WatchSource = 'fiu' | 'bank' | 'sanctions' | 'victim'
export interface WatchEntry {
  id: string
  type: WatchType
  value: string
  source: WatchSource
  added: number
  active: boolean
  note: Local
}
export const WATCH_TYPE: Record<WatchType, Local> = {
  account: ['Bank account', 'حساب مصرفي'],
  phone: ['Phone number', 'رقم هاتف'],
  device: ['Device fingerprint', 'بصمة جهاز'],
  entity: ['Entity / beneficiary', 'كيان أو مستفيد'],
}
export const WATCH_SOURCE: Record<WatchSource, Local> = {
  fiu: ['FIU referral', 'إحالة وحدة التحريات'],
  bank: ['Participating bank', 'بنك مشارك'],
  sanctions: ['Sanctions list', 'قائمة عقوبات'],
  victim: ['Verified victim report', 'بلاغ ضحية موثق'],
}
export const watchSeed = (): WatchEntry[] => [
  {
    id: 'WL-0114',
    type: 'account',
    value: 'ACC-PTR-7721',
    source: 'victim',
    added: AMMAN_START - 26 * 3600000,
    active: true,
    note: [
      'Collecting account named in three verified scam reports.',
      'حساب تحصيل ورد في ثلاثة بلاغات نصب موثقة.',
    ],
  },
  {
    id: 'WL-0115',
    type: 'phone',
    value: '+962 7•• ••• 4417',
    source: 'bank',
    added: AMMAN_START - 49 * 3600000,
    active: true,
    note: [
      'SIM used to open six mule accounts across three banks.',
      'شريحة استُخدمت لفتح ستة حسابات وسيطة في ثلاثة بنوك.',
    ],
  },
  {
    id: 'WL-0116',
    type: 'entity',
    value: 'Golden Gate Trading LLC',
    source: 'sanctions',
    added: AMMAN_START - 96 * 3600000,
    active: true,
    note: [
      'Shell entity linked to the Golden Gate scam ring.',
      'كيان وهمي مرتبط بشبكة النصب «البوابة الذهبية».',
    ],
  },
  {
    id: 'WL-0117',
    type: 'device',
    value: 'DEV-9F31-A2',
    source: 'fiu',
    added: AMMAN_START - 31 * 3600000,
    active: true,
    note: [
      'Device fingerprint shared by four suspected mule accounts.',
      'بصمة جهاز مشتركة بين أربعة حسابات وسيطة مشتبه بها.',
    ],
  },
  {
    id: 'WL-0118',
    type: 'account',
    value: 'ACC-OAS-3098',
    source: 'bank',
    added: AMMAN_START - 80 * 3600000,
    active: false,
    note: [
      'Listing suspended pending owner re-verification.',
      'عُلّق الإدراج بانتظار إعادة التحقق من المالك.',
    ],
  },
  {
    id: 'WL-0119',
    type: 'phone',
    value: '+962 7•• ••• 9022',
    source: 'victim',
    added: AMMAN_START - 12 * 3600000,
    active: true,
    note: [
      'Contact number used in an investment-scam campaign.',
      'رقم تواصل استُخدم في حملة نصب استثماري.',
    ],
  },
]
const hash = (s: string) => {
  let h = 7
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0
  return h
}
export const watchMatchCount = (entry: WatchEntry) =>
  entry.active ? 2 + (hash(entry.id + entry.value) % 7) : 0

export interface Typology {
  id: string
  name: Local
  desc: Local
  severity: Risk
  scenario: ScenarioId
}
export const TYPOLOGIES: Typology[] = [
  {
    id: 'scam',
    name: ['Scam proceeds collection', 'تحصيل مردودات النصب'],
    desc: [
      'Victim payments are aggregated in a mule account shortly before onward movement.',
      'تتجمع مدفوعات الضحايا في حساب وسيط قبل تحويلها بوقت قصير.',
    ],
    severity: 'critical',
    scenario: 'scam',
  },
  {
    id: 'mule',
    name: ['Money mule networks', 'شبكات الحسابات الوسيطة'],
    desc: [
      'Recently opened accounts receive and forward funds with no economic rationale.',
      'حسابات حديثة تستلم وتعيد إرسال الأموال دون مسوّغ اقتصادي.',
    ],
    severity: 'critical',
    scenario: 'rapid',
  },
  {
    id: 'layering',
    name: ['Cross-bank layering', 'التعقيد عبر البنوك'],
    desc: [
      'Funds hop between banks to break the audit trail before cash-out.',
      'تتنقل الأموال بين البنوك لقطع أثر التدقيق قبل التصريف.',
    ],
    severity: 'high',
    scenario: 'cross',
  },
  {
    id: 'structuring',
    name: ['Structuring / smurfing', 'التجزئة المتعمدة'],
    desc: [
      'Amounts are split below review thresholds and spread over many accounts.',
      'تُجزّأ المبالغ دون حدود المراجعة وتُوزع على عدة حسابات.',
    ],
    severity: 'high',
    scenario: 'split',
  },
  {
    id: 'velocity',
    name: ['Rapid movement', 'الحركة السريعة للأموال'],
    desc: [
      'Incoming credit and outgoing transfer complete within minutes.',
      'يكتمل الإيداع الوارد والتحويل الصادر خلال دقائق.',
    ],
    severity: 'elevated',
    scenario: 'rapid',
  },
  {
    id: 'merchant',
    name: ['Merchant anomalies', 'شذوذ التاجر'],
    desc: [
      'Declared activity and settlement volume diverge from the registered profile.',
      'يختلف النشاط المعلن وحجم التسوية عن الملف المسجل.',
    ],
    severity: 'elevated',
    scenario: 'merchant',
  },
]

export type NetRole = 'hub' | 'mule' | 'victim' | 'cashout'
export interface NetNode {
  id: string
  label: Local
  role: NetRole
  bank: BankId
  risk: Risk
  watch: boolean
  detail: Local
}
export interface NetEdge {
  id: string
  from: string
  to: string
  amount: number
}
export const NET_ROLES: Record<NetRole, { label: Local; color: string }> = {
  hub: { label: ['Collection hub', 'مركز التحصيل'], color: '#f07383' },
  mule: { label: ['Money mule', 'حساب وسيط'], color: '#edb55e' },
  victim: { label: ['Victim account', 'حساب ضحية'], color: '#73adff' },
  cashout: { label: ['Cash-out point', 'نقطة تصريف'], color: '#ad99f5' },
}
export const FRAUD_NET: { id: string; name: Local; nodes: NetNode[]; edges: NetEdge[] } = {
  id: 'NET-07',
  name: ['Golden Gate scam ring', 'شبكة النصب «البوابة الذهبية»'],
  nodes: [
    {
      id: 'HRZ-6602',
      label: ['Hub · HRZ-6602', 'المركز · HRZ-6602'],
      role: 'hub',
      bank: 'HRZ',
      risk: 'critical',
      watch: true,
      detail: [
        'Aggregates victim proceeds and issues onward instructions within minutes.',
        'يجمع مردودات الضحايا ويصدر أوامر التحويل خلال دقائق.',
      ],
    },
    {
      id: 'PTR-7721',
      label: ['Mule · PTR-7721', 'وسيط · PTR-7721'],
      role: 'mule',
      bank: 'PTR',
      risk: 'critical',
      watch: true,
      detail: [
        'Watchlist entry WL-0114. Account opened 19 days ago; volume 41× the national median.',
        'الإدخال WL-0114 في القائمة. فُتح الحساب قبل 19 يوماً وحجمه 41 ضعف المتوسط الوطني.',
      ],
    },
    {
      id: 'OAS-3098',
      label: ['Mule · OAS-3098', 'وسيط · OAS-3098'],
      role: 'mule',
      bank: 'OAS',
      risk: 'high',
      watch: true,
      detail: [
        'Watchlist entry WL-0118 (suspended). Shares device DEV-9F31-A2 with three other mules.',
        'الإدخال WL-0118 (معلّق). يشارك الجهاز DEV-9F31-A2 مع ثلاثة وسطاء آخرين.',
      ],
    },
    {
      id: 'FLC-5510',
      label: ['Mule · FLC-5510', 'وسيط · FLC-5510'],
      role: 'mule',
      bank: 'FLC',
      risk: 'high',
      watch: false,
      detail: [
        'Receives split amounts below the 1,000 JOD review threshold.',
        'يستلم مبالغ مجزأة دون حد المراجعة البالغ 1,000 دينار.',
      ],
    },
    {
      id: 'CDR-8834',
      label: ['Mule · CDR-8834', 'وسيط · CDR-8834'],
      role: 'mule',
      bank: 'CDR',
      risk: 'high',
      watch: false,
      detail: [
        'Activated by phone number +962 7•• ••• 4417 (WL-0115).',
        'فُعل عبر الرقم +962 7•• ••• 4417 (WL-0115).',
      ],
    },
    {
      id: 'AMT-2271',
      label: ['Mule · AMT-2271', 'وسيط · AMT-2271'],
      role: 'mule',
      bank: 'AMT',
      risk: 'elevated',
      watch: false,
      detail: [
        'Dormant for 14 months, reactivated the day the campaign started.',
        'خامل لمدة 14 شهراً وأُعيد تفعيله في يوم انطلاق الحملة.',
      ],
    },
    {
      id: 'OAS-9105',
      label: ['Cash-out · OAS-9105', 'تصريف · OAS-9105'],
      role: 'cashout',
      bank: 'OAS',
      risk: 'critical',
      watch: true,
      detail: [
        'Golden Gate Trading LLC settlement account (WL-0116, sanctions list).',
        'حساب تسوية شركة البوابة الذهبية (WL-0116، قائمة العقوبات).',
      ],
    },
    {
      id: 'PTR-4418',
      label: ['Cash-out · PTR-4418', 'تصريف · PTR-4418'],
      role: 'cashout',
      bank: 'PTR',
      risk: 'high',
      watch: false,
      detail: [
        'Converts balances to instant-payment vouchers within an hour of receipt.',
        'يحول الرصيد إلى قسائم دفع فوري خلال ساعة من الاستلام.',
      ],
    },
    {
      id: 'V-01',
      label: ['Victim · V-01', 'ضحية · V-01'],
      role: 'victim',
      bank: 'AMT',
      risk: 'low',
      watch: false,
      detail: [
        'Filed a verified romance-scam report (RPT-2201).',
        'قدّم بلاغ نصب عاطفي موثق (RPT-2201).',
      ],
    },
    {
      id: 'V-02',
      label: ['Victim · V-02', 'ضحية · V-02'],
      role: 'victim',
      bank: 'CDR',
      risk: 'low',
      watch: false,
      detail: [
        'Filed a verified investment-scam report (RPT-2202).',
        'قدّم بلاغ نصب استثماري موثق (RPT-2202).',
      ],
    },
    {
      id: 'V-03',
      label: ['Victim · V-03', 'ضحية · V-03'],
      role: 'victim',
      bank: 'FLC',
      risk: 'low',
      watch: false,
      detail: [
        'Filed a verified phishing report (RPT-2203).',
        'قدّم بلاغ تصيّد موثق (RPT-2203).',
      ],
    },
    {
      id: 'V-04',
      label: ['Victim · V-04', 'ضحية · V-04'],
      role: 'victim',
      bank: 'HRZ',
      risk: 'low',
      watch: false,
      detail: [
        'Filed a verified marketplace-scam report (RPT-2204).',
        'قدّم بلاغ نصب عبر منصة بيع موثق (RPT-2204).',
      ],
    },
  ],
  edges: [
    { id: 'e1', from: 'V-01', to: 'PTR-7721', amount: 1750 },
    { id: 'e2', from: 'V-02', to: 'PTR-7721', amount: 1800 },
    { id: 'e3', from: 'V-03', to: 'PTR-7721', amount: 1750 },
    { id: 'e4', from: 'V-04', to: 'FLC-5510', amount: 940 },
    { id: 'e5', from: 'V-02', to: 'AMT-2271', amount: 975 },
    { id: 'e6', from: 'V-03', to: 'CDR-8834', amount: 960 },
    { id: 'e7', from: 'V-01', to: 'OAS-3098', amount: 1830 },
    { id: 'e8', from: 'PTR-7721', to: 'HRZ-6602', amount: 5120 },
    { id: 'e9', from: 'FLC-5510', to: 'HRZ-6602', amount: 940 },
    { id: 'e10', from: 'AMT-2271', to: 'HRZ-6602', amount: 975 },
    { id: 'e11', from: 'CDR-8834', to: 'HRZ-6602', amount: 960 },
    { id: 'e12', from: 'OAS-3098', to: 'HRZ-6602', amount: 1830 },
    { id: 'e13', from: 'HRZ-6602', to: 'OAS-9105', amount: 7200 },
    { id: 'e14', from: 'HRZ-6602', to: 'PTR-4418', amount: 2625 },
  ],
}
