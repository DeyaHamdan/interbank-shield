import { useMemo, useState } from 'react'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  FileStack,
  ChartColumn,
  ListTree,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { useApp } from '../context'
import {
  BANKS,
  clock,
  date,
  LABEL,
  SCENARIOS,
  formatN,
  type CaseStatus,
  type Risk,
  type Local,
  type Outcome,
} from '../model/data'
import { getChecks } from '../model/screening'
import { caseId, complete, toolsDone, type Audit, type EventKind, type Tx } from '../model/store'
import { Panel, Badge, Empty, IconButton, BankIcon } from '../components/Common'
import { RiskDistribution } from './Dashboard'
function Pager({
  n,
  page,
  set,
  size = 12,
}: {
  n: number
  page: number
  set: (i: number) => void
  size?: number
}) {
  const { t, lang } = useApp(),
    pages = Math.max(1, Math.ceil(n / size))
  return (
    <div className="pager">
      <span>
        {formatN(n ? (page - 1) * size + 1 : 0, lang)}–{formatN(Math.min(page * size, n), lang)} /{' '}
        {formatN(n, lang)}
      </span>
      <div>
        <IconButton
          disabled={page <= 1}
          title={t('Previous page', 'الصفحة السابقة')}
          onClick={() => set(page - 1)}
        >
          <ChevronLeft size={14} className="flip" />
        </IconButton>
        <span>
          {page} / {pages}
        </span>
        <IconButton
          disabled={page >= pages}
          title={t('Next page', 'الصفحة التالية')}
          onClick={() => set(page + 1)}
        >
          <ChevronRight size={14} className="flip" />
        </IconButton>
      </div>
    </div>
  )
}
export function Cases() {
  const { state, t, l, show } = useApp(),
    [q, Q] = useState(''),
    [risk, R] = useState('all'),
    [status, S] = useState('all'),
    [p, P] = useState(1)
  const items = state.txs.filter(
      (x) =>
        x.caseStatus &&
        (risk === 'all' || x.assessment.risk === risk) &&
        (status === 'all' || x.caseStatus === status) &&
        [caseId(x), x.id, l(SCENARIOS[x.scenario].name), x.analyst, x.from, x.to]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase()),
    ),
    page = Math.min(p, Math.max(1, Math.ceil(items.length / 12)))
  return (
    <Panel
      title={t('Case register', 'سجل القضايا')}
      icon={<FileStack size={17} />}
      action={<span className="count-pill">{items.length}</span>}
    >
      <div className="filters">
        <label className="search">
          <Search size={15} />
          <input
            placeholder={t('Search cases, transfers, analysts…', 'ابحث عن قضية أو حوالة أو محلل…')}
            value={q}
            onChange={(e) => {
              Q(e.target.value)
              P(1)
            }}
          />
        </label>
        <select
          aria-label={t('Risk level', 'مستوى المخاطر')}
          value={risk}
          onChange={(e) => {
            R(e.target.value)
            P(1)
          }}
        >
          <option value="all">{t('All risk levels', 'كل المخاطر')}</option>
          {(['elevated', 'high', 'critical'] as Risk[]).map((k) => (
            <option key={k} value={k}>
              {l(LABEL[k])}
            </option>
          ))}
        </select>
        <select
          aria-label={t('Case status', 'حالة القضية')}
          value={status}
          onChange={(e) => {
            S(e.target.value)
            P(1)
          }}
        >
          <option value="all">{t('All statuses', 'كل الحالات')}</option>
          {(['open', 'review', 'resolved'] as CaseStatus[]).map((k) => (
            <option key={k} value={k}>
              {l(LABEL[k])}
            </option>
          ))}
        </select>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {[
                t('Case / transfer', 'قضية / حوالة'),
                t('Scenario', 'السيناريو'),
                t('Priority', 'الأولوية'),
                t('Status', 'الحالة'),
                t('Analyst', 'المحلل'),
                t('Evidence', 'الأدلة'),
              ].map((v) => (
                <th key={v}>{v}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.slice((page - 1) * 12, page * 12).map((x) => (
              <tr key={x.id} onClick={() => show({ kind: 'case', id: x.id })}>
                <td>
                  <button
                    className="table-id"
                    onClick={(e) => {
                      e.stopPropagation()
                      show({ kind: 'case', id: x.id })
                    }}
                  >
                    {caseId(x)}
                  </button>
                  <small className="cell-sub">{x.id}</small>
                </td>
                <td>{l(SCENARIOS[x.scenario].name)}</td>
                <td>
                  <Badge value={x.assessment.risk} />
                </td>
                <td>
                  <Badge value={x.caseStatus!} />
                </td>
                <td>{x.analyst}</td>
                <td>
                  {getChecks(x).filter((c) => c.status === 'flagged').length + toolsDone(x).length}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!items.length && <Empty text={t('No matching cases.', 'لا توجد قضايا مطابقة.')} />}
      <Pager n={items.length} page={page} set={P} />
    </Panel>
  )
}
export function Banks() {
  const { state, t, l, show, lang } = useApp()
  return (
    <div className="bank-grid">
      {BANKS.map((b) => {
        const records = state.txs.filter((x) => x.from === b.id || x.to === b.id),
          volume = records
            .filter((x) => x.outcome === 'executed')
            .reduce((n, x) => n + x.amount, 0),
          alerts = records.filter((x) => x.caseStatus && x.caseStatus !== 'resolved'),
          intel = records.filter(
            (x) => x.to === b.id && x.scenario === 'cross' && complete(x, 'risk'),
          )
        return (
          <button key={b.id} className="bank-card" onClick={() => show({ kind: 'bank', id: b.id })}>
            <div className="bank-card-top">
              <BankIcon id={b.id} size={22} />
              <span className="online-pill">
                <i />
                {t('Simulated connection', 'اتصال تجريبي')}
              </span>
            </div>
            <h2>{l(b.name)}</h2>
            <p className="mono muted">{t('Simulation ID', 'رمز المحاكاة')} · {b.id}</p>
            <div className="bank-stats">
              <span>
                {t('Executed volume', 'الحجم المنفذ')}
                <b>
                  {formatN(volume, lang, 2)} <small>JOD</small>
                </b>
              </span>
              <span>
                {t('Active alerts', 'تنبيهات نشطة')}
                <b>{alerts.length}</b>
              </span>
              <span>
                {t('Shared reports', 'بلاغات مشتركة')}
                <b>{intel.length}</b>
              </span>
            </div>
            <div className="bank-foot">
              {t('Inspect bank', 'تفاصيل البنك')}
              <ArrowUpRight size={15} />
            </div>
          </button>
        )
      })}
    </div>
  )
}
type Datum = { name: string; value: number; interval?: string }
function Chart({
  data,
  color = '#4bd7be',
  area = false,
  horizontal = false,
  unit,
}: {
  data: Datum[]
  color?: string
  area?: boolean
  horizontal?: boolean
  unit?: string
}) {
  const { t, lang } = useApp(),
    quantity = unit ?? t('Transfers', 'حوالات'),
    axis = { fill: '#91a3b2', fontSize: 11 },
    tip = { background: '#112436', border: '1px solid #385066', borderRadius: 6, color: '#edf5f7' }
  return (
    <>
      <p className="chart-unit">{quantity}</p>
      <div className="chart" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          {area ? (
            <AreaChart data={data} margin={{ top: 10, right: 9, left: -21, bottom: 3 }}>
              <CartesianGrid stroke="#233342" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} minTickGap={20} />
              <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={tip}
                labelFormatter={(label, items) => items?.[0]?.payload?.interval ?? label}
              />
              <Area
                name={quantity}
                type="linear"
                dataKey="value"
                stroke={color}
                fill={color}
                fillOpacity={0.13}
                strokeWidth={2.2}
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <BarChart
              layout={horizontal ? 'vertical' : 'horizontal'}
              data={data}
              margin={{ top: 9, right: 12, left: horizontal ? 0 : -19, bottom: 3 }}
            >
              <CartesianGrid stroke="#233342" strokeDasharray="3 5" vertical={false} />
              <XAxis
                type={horizontal ? 'number' : 'category'}
                dataKey={horizontal ? undefined : 'name'}
                tick={axis}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type={horizontal ? 'category' : 'number'}
                dataKey={horizontal ? 'name' : undefined}
                width={horizontal ? 142 : 50}
                tick={axis}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip contentStyle={tip} cursor={{ fill: '#233649' }} />
              <Bar
                name={quantity}
                dataKey="value"
                fill={color}
                maxBarSize={31}
                radius={[3, 3, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <details className="chart-values">
        <summary>{t('View exact values', 'عرض القيم الدقيقة')}</summary>
        {data.length ? (
          data.map((d, i) => (
            <div key={i}>
              <span>{d.interval ?? d.name}</span>
              <strong>
                {formatN(d.value, lang)} {quantity}
              </strong>
            </div>
          ))
        ) : (
          <p>{t('No observations in this period.', 'لم تُسجّل مشاهدات خلال الفترة.')}</p>
        )}
      </details>
    </>
  )
}
export function Analytics() {
  const { state, t, l, lang } = useApp(),
    [range, R] = useState(24),
    span = range * 3600000,
    from = state.now - span
  const records = state.txs.filter((x) => x.started >= from),
    screened = records.filter((x) => complete(x, 'risk')),
    cases = records.filter((x) => x.caseStatus)
  const buckets = (items: Tx[]) =>
    Array.from({ length: 12 }, (_, j) => {
      const lo = from + (j * span) / 12
      return {
        name: range <= 24 ? clock(lo, lang, false) : date(lo, lang),
        interval:
          date(lo, lang) +
          ' ' +
          clock(lo, lang, false) +
          ' – ' +
          date(lo + span / 12, lang) +
          ' ' +
          clock(lo + span / 12, lang, false),
        value: items.filter(
          (x) =>
            x.started >= lo && (j === 11 ? x.started <= state.now : x.started < lo + span / 12),
        ).length,
      }
    })
  const flags = new Map<string, number>()
  screened.forEach((x) =>
    getChecks(x)
      .filter((c) => c.status === 'flagged')
      .forEach((c) => {
        const k = l(c.name)
        flags.set(k, (flags.get(k) ?? 0) + 1)
      }),
  )
  const bucketMinutes = (range * 60) / 12
  const bucketLabel =
    bucketMinutes < 60
      ? t(bucketMinutes + ' min', bucketMinutes + ' دقائق')
      : t(
          bucketMinutes / 60 + ' hours',
          bucketMinutes === 120 ? 'ساعتين' : bucketMinutes / 60 + ' ساعة',
        )
  const n = (v: number) => formatN(v, lang)
  const executed = records.filter((x) => x.outcome === 'executed').length
  const topFlag = [...flags].sort((a, b) => b[1] - a[1])[0]
  const busiest = BANKS.map((b) => ({
    b,
    count: records.filter((x) => x.from === b.id).length,
  })).sort((a, b) => b.count - a.count)[0]
  const open = cases.filter((x) => x.caseStatus !== 'resolved').length
  const average = screened.length
    ? n(Math.round(screened.reduce((sum, x) => sum + x.duration, 0) / screened.length))
    : '—'
  const panels = [
    {
      title: t('Transactions over time', 'الحوالات عبر الزمن'),
      caption: t(
        n(records.length) +
          ' requests in the selected period. Each point covers ' +
          bucketLabel +
          '.',
        'عدد الطلبات في الفترة ' + n(records.length) + '. تغطّي كل نقطة ' + bucketLabel + '.',
      ),
      content: <Chart data={buckets(records)} area />,
    },
    {
      title: t('Risk distribution', 'توزيع المخاطر'),
      caption: t(
        'Share of ' + n(screened.length) + ' scored transfers in each risk band.',
        'حصة كل مستوى خطر من أصل ' + n(screened.length) + ' حوالة اكتمل احتساب درجتها.',
      ),
      content: <RiskDistribution records={records} />,
    },
    {
      title: t('Frequent triggered indicators', 'أبرز المؤشرات المرصودة'),
      caption: topFlag
        ? t('Most frequent signal: ', 'الإشارة الأكثر تكراراً هي ') +
          topFlag[0] +
          t(
            ' · ' + n(topFlag[1]) + ' matching transfers.',
            '، وظهرت في ' + n(topFlag[1]) + ' حوالة.',
          )
        : t('No flags recorded.', 'لا توجد مؤشرات مرصودة.'),
      content: (
        <Chart
          horizontal
          unit={t('Matches', 'مطابقات')}
          data={[...flags]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([name, value]) => ({ name, value }))}
          color="#edb665"
        />
      ),
    },
    {
      title: t('Outgoing activity by bank', 'الحوالات الصادرة حسب البنك'),
      caption: records.length
        ? t('Most requests originated at ', 'أكبر عدد من الطلبات صدر عن ') +
          l(busiest.b.name) +
          ' · ' +
          n(busiest.count) +
          '.'
        : t('No outgoing requests in this period.', 'لا توجد طلبات صادرة خلال الفترة.'),
      content: (
        <Chart
          data={BANKS.map((b) => ({
            name: l(b.short),
            value: records.filter((x) => x.from === b.id).length,
          }))}
          color="#7ca9ef"
        />
      ),
    },
    {
      title: t('Transfer outcomes', 'نتائج الحوالات'),
      caption: t(
        n(executed) + ' of ' + n(records.length) + ' requests credited the receiving account.',
        'وصل مبلغ ' + n(executed) + ' من أصل ' + n(records.length) + ' حوالة إلى حساب المستفيد.',
      ),
      content: (
        <Chart
          data={(['executed', 'held', 'blocked', 'pending'] as Outcome[]).map((k) => ({
            name: l(LABEL[k]),
            value: records.filter((x) => x.outcome === k).length,
          }))}
        />
      ),
    },
    {
      title: t('Fraud alert trend', 'اتجاه تنبيهات الاحتيال'),
      caption: t(
        n(cases.length) +
          ' flagged transfers, grouped by the time of the original request (' +
          bucketLabel +
          ' per point).',
        'فُتح ملف لـ ' +
          n(cases.length) +
          ' حوالة. تُجمّع حسب وقت الطلب بواقع ' +
          bucketLabel +
          ' لكل نقطة.',
      ),
      content: <Chart data={buckets(cases)} unit={t('Alerts', 'تنبيهات')} area color="#ee956d" />,
    },
    {
      title: t('Investigation workload', 'عبء التحقيقات'),
      caption: t(
        n(open) + ' cases remain open or under review.',
        'عدد القضايا التي ما زالت مفتوحة أو قيد المراجعة ' + n(open) + '.',
      ),
      content: (
        <Chart
          unit={t('Cases', 'قضايا')}
          data={(['open', 'review', 'resolved'] as CaseStatus[]).map((k) => ({
            name: l(LABEL[k]),
            value: cases.filter((x) => x.caseStatus === k).length,
          }))}
          color="#ac94e5"
        />
      ),
    },
    {
      title: t('Screening duration (ms)', 'مدة الفحص (مللي ثانية)'),
      caption: t(
        'Average modeled screening time: ' +
          average +
          ' ms. Each bar counts transfers in that duration range.',
        'متوسط زمن الفحص في المحاكاة ' +
          average +
          ' مللي ثانية. يمثّل كل عمود عدد الحوالات ضمن فئته الزمنية.',
      ),
      content: (
        <Chart
          data={[
            [0, 199],
            [200, 249],
            [250, 299],
            [300, 349],
            [350, 999],
          ].map(([a, b]) => ({
            name: b === 999 ? '350+' : a + '–' + b,
            value: screened.filter((x) => x.duration >= a && x.duration <= b).length,
          }))}
          color="#69c1db"
        />
      ),
    },
  ]
  return (
    <div className="stack">
      <div className="selection-bar">
        <span>
          <ChartColumn size={16} />
          {t('Simulated metrics', 'مؤشرات المحاكاة')}
        </span>
        <div className="segmented">
          {[
            [1, t('1 hour', 'ساعة')],
            [24, t('24 hours', '24 ساعة')],
            [168, t('7 days', '7 أيام')],
            [720, t('30 days', '30 يوماً')],
          ].map(([k, name]) => (
            <button key={k} className={range === k ? 'selected' : ''} onClick={() => R(Number(k))}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="two-col">
        {panels.map((p) => (
          <Panel title={p.title} key={p.title}>
            {p.content}
            <p className="chart-note">{p.caption}</p>
          </Panel>
        ))}
      </div>
    </div>
  )
}
export const eventNames: Record<EventKind, Local> = {
  init: ['Transfer initiated', 'بُدئت الحوالة'],
  check: ['Layer 1 check completed', 'اكتمل فحص الطبقة الأولى'],
  risk: ['Risk score assigned', 'تعيين درجة المخاطر'],
  case: ['Investigation created', 'إنشاء تحقيق'],
  context: ['Case context loaded', 'تحميل سياق القضية'],
  tool: ['Simulated tool executed', 'تشغيل أداة محاكاة'],
  report: ['Advisory report generated', 'إصدار تقرير استشاري'],
  policy: ['Bank policy decision', 'قرار سياسة البنك'],
  outcome: ['Transfer outcome', 'نتيجة الحوالة'],
  analyst: ['Analyst decision recorded', 'تسجيل قرار المحلل'],
  note: ['Analyst note added', 'إضافة ملاحظة المحلل'],
  replay: ['Investigation playback', 'إعادة تشغيل التحقيق'],
  freeze: ['Enforcement action', 'إجراء إيقاف تنفيذي'],
  watch: ['Watchlist update', 'تحديث قائمة المراقبة'],
}
export function auditDetail(e: Audit, tx: Tx | undefined, l: (v: Local) => string) {
  if (e.kind === 'check' && tx) {
    const c = getChecks(tx).find((c) => c.key === e.detail)
    return c ? l(c.name) + ' · ' + l(LABEL[c.status]) : e.detail
  }
  if (e.detail in LABEL) return l(LABEL[e.detail as keyof typeof LABEL])
  if (e.detail in eventNames) return l(eventNames[e.detail as EventKind])
  return e.detail
}
export function AuditView() {
  const { state, t, l, lang, show } = useApp(),
    [q, Q] = useState(''),
    [kind, K] = useState('all'),
    [p, P] = useState(1)
  const filtered = useMemo(
    () =>
      state.events.filter(
        (e) =>
          (kind === 'all' || e.kind === kind) &&
          e.id.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [state.events, q, kind],
  )
  const page = Math.min(p, Math.max(1, Math.ceil(filtered.length / 18))),
    txs = useMemo(() => new Map(state.txs.map((x) => [x.id, x])), [state.txs])
  return (
    <Panel
      title={t('Audit events', 'أحداث التدقيق')}
      icon={<ListTree size={16} />}
      action={<span className="count-pill">{formatN(filtered.length, lang)}</span>}
    >
      <div className="filters">
        <label className="search">
          <Search size={15} />
          <input
            placeholder={t('Filter by transfer ID…', 'تصفية بمعرّف الحوالة…')}
            value={q}
            onChange={(e) => {
              Q(e.target.value)
              P(1)
            }}
          />
        </label>
        <select
          aria-label={t('Event type', 'نوع الحدث')}
          value={kind}
          onChange={(e) => {
            K(e.target.value)
            P(1)
          }}
        >
          <option value="all">{t('All events', 'جميع الأحداث')}</option>
          {Object.entries(eventNames).map(([k, v]) => (
            <option key={k} value={k}>
              {l(v)}
            </option>
          ))}
        </select>
      </div>
      <div className="timeline">
        {filtered.slice((page - 1) * 18, page * 18).map((e, i) => (
          <button key={i} onClick={() => show({ kind: 'tx', id: e.id })}>
            <time>
              {clock(e.time, lang)}
              <small>{date(e.time, lang)}</small>
            </time>
            <i />
            <span>
              <b>{l(eventNames[e.kind])}</b>
              <small>{auditDetail(e, txs.get(e.id), l)}</small>
            </span>
            <code>{e.id}</code>
          </button>
        ))}
      </div>
      {!filtered.length && <Empty text={t('No matching events.', 'لا توجد أحداث مطابقة.')} />}
      <Pager n={filtered.length} page={page} set={P} size={18} />
    </Panel>
  )
}
