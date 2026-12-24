import { useId, useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeftRight,
  ShieldCheck,
  ScanLine,
  TriangleAlert,
  Files,
  ChevronRight,
  ArrowRight,
  BellRing,
  Workflow,
  Fingerprint,
  Split,
  ShieldAlert,
  ListFilter,
  NotebookText,
  ChartPie,
  Waypoints,
  Siren,
  MessageSquareWarning,
  ListChecks,
  Snowflake,
} from 'lucide-react'
import { useApp } from '../context'
import { bank, SCENARIOS, formatN, clock, type Outcome, type Risk, LABEL } from '../model/data'
import { caseId, complete, type Tx } from '../model/store'
import { Badge, Panel, LinkButton, BankIcon, RowLink, Empty } from '../components/Common'
import { NetworkMap } from '../components/NetworkMap'
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
const alertIcons = {
  normal: ScanLine,
  rapid: Workflow,
  cross: ShieldAlert,
  split: Split,
  merchant: Fingerprint,
  scam: MessageSquareWarning,
}
export function AlertList({ limit = 4 }: { limit?: number }) {
  const { state, l, t, show, lang } = useApp()
  const cases = state.txs.filter((x) => x.caseStatus && x.caseStatus !== 'resolved').slice(0, limit)
  return (
    <div className="alert-list">
      {cases.length ? (
        cases.map((x) => {
          const I = alertIcons[x.scenario]
          return (
            <button
              key={x.id}
              className="alert-row"
              onClick={() => show({ kind: 'case', id: x.id })}
            >
              <span className={'alert-icon ' + x.assessment.risk}>
                <I size={17} />
              </span>
              <span className="alert-copy">
                <span className={'alert-risk ' + x.assessment.risk}>
                  {l(LABEL[x.assessment.risk])} <b>·</b> <em>{clock(x.started, lang, false)}</em>
                </span>
                <strong>{l(SCENARIOS[x.scenario].name)}</strong>
                <small>
                  {l(bank(x.from).short)} <span>→</span> {l(bank(x.to).short)}
                </small>
              </span>
              <ChevronRight size={14} className="flip" />
            </button>
          )
        })
      ) : (
        <Empty text={t('No active alerts', 'لا توجد تنبيهات نشطة')} />
      )}
    </div>
  )
}
function Spark({ values, color }: { values: number[]; color: string }) {
  const id = useId().replace(/:/g, ''),
    max = Math.max(1, ...values),
    min = Math.min(...values)
  const points = values.map((n, i) => [
    (i * 92) / (values.length - 1),
    29 - ((n - min) / (max - min || 1)) * 22,
  ])
  const d = points.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ')
  return (
    <svg className="spark" viewBox="0 0 94 34" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={color} stopOpacity=".24" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={d + 'L92 34H0Z'} fill={'url(#' + id + ')'} />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
export function KPIs() {
  const { state: s, t, lang } = useApp()
  const cards = useMemo(() => {
    const txs = s.txs,
      screened = txs.filter((x) => complete(x, 'risk')),
      flagged = screened.filter((x) => x.assessment.investigate),
      active = txs.filter((x) => x.caseStatus && x.caseStatus !== 'resolved')
    const trend = (items: Tx[]) => {
      const b = Array<number>(16).fill(0)
      items.forEach((x) => {
        const k = 15 - Math.floor((s.now - x.started) / 5400000)
        if (k >= 0 && k <= 15) b[k]++
      })
      return b
    }
    return [
      {
        label: t('Total transfers', 'إجمالي الحوالات'),
        v: txs.length,
        meta:
          formatN(screened.length - flagged.length, lang) + ' ' + t('low risk', 'منخفضة المخاطر'),
        icon: ArrowLeftRight,
        c: '#4cdbc5',
        data: trend(txs),
      },
      {
        label: t('Screened transfers', 'الحوالات المفحوصة'),
        v: screened.length,
        meta:
          formatN(screened.reduce((n, x) => n + x.duration, 0) / (screened.length || 1), lang) +
          ' ' +
          t('ms avg. screening', 'مللي ثانية متوسط الفحص'),
        icon: ShieldCheck,
        c: '#73adff',
        data: trend(screened),
      },
      {
        label: t('Suspicious transfers', 'الحوالات المشبوهة'),
        v: flagged.length,
        meta:
          formatN(txs.filter((x) => x.outcome === 'held').length, lang) +
          ' ' +
          t('currently held', 'معلّقة حالياً'),
        icon: TriangleAlert,
        c: '#edb55e',
        data: trend(flagged),
      },
      {
        label: t('Active cases', 'القضايا النشطة'),
        v: active.length,
        meta:
          formatN(txs.filter((x) => x.outcome === 'blocked').length, lang) +
          ' ' +
          t('blocked transfers', 'حوالة محظورة'),
        icon: Files,
        c: '#ad99f5',
        data: trend(active),
      },
    ]
  }, [s.txs, s.now, lang, t])
  return (
    <div className="kpi-grid">
      {cards.map(({ label, v, meta, icon: I, c, data }) => (
        <section className="kpi" key={label}>
          <div className="kpi-label">
            <span style={{ color: c, background: c + '14' }}>
              <I size={17} />
            </span>
            {label}
          </div>
          <div className="kpi-body">
            <strong>{formatN(v, lang)}</strong>
            <Spark values={data} color={c} />
          </div>
          <small>{meta}</small>
        </section>
      ))}
    </div>
  )
}
export function TransferTable({ records, compact = false }: { records: Tx[]; compact?: boolean }) {
  const { l, t, lang, show } = useApp()
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{t('Transfer ID', 'معرّف الحوالة')}</th>
            <th>{t('Bank route', 'مسار الحوالة')}</th>
            <th className="number">
              {t('Amount', 'المبلغ')} <small>JOD</small>
            </th>
            <th>{t('Status', 'الحالة')}</th>
            {!compact && <th>{t('Time', 'الوقت')}</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((x) => (
            <tr key={x.id} onClick={() => show({ kind: 'tx', id: x.id })}>
              <td>
                <button
                  className="table-id"
                  onClick={(e) => {
                    e.stopPropagation()
                    show({ kind: 'tx', id: x.id })
                  }}
                >
                  {x.id}
                </button>
                {compact && <small className="cell-sub mono">{clock(x.started, lang)}</small>}
              </td>
              <td>
                <span
                  className="bank-route"
                  title={l(bank(x.from).name) + ' → ' + l(bank(x.to).name)}
                >
                  <BankIcon id={x.from} size={13} />
                  {l(bank(x.from).short)}
                  <ArrowRight size={12} />
                  {l(bank(x.to).short)}
                </span>
              </td>
              <td className="number money">{formatN(x.amount, lang, 2)}</td>
              <td>
                <Badge value={x.outcome} />
              </td>
              {!compact && <td className="mono muted">{clock(x.started, lang)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export const riskColors: Record<Risk, string> = {
  low: '#40c9ad',
  elevated: '#ebbe66',
  high: '#ed9567',
  critical: '#f07383',
}
export function RiskDistribution({ records }: { records: Tx[] }) {
  const { t, l, lang } = useApp(),
    screened = records.filter((x) => complete(x, 'risk'))
  const data = (Object.keys(riskColors) as Risk[]).map((k) => ({
    k,
    name: l(LABEL[k]),
    value: screened.filter((x) => x.assessment.risk === k).length,
  }))
  return (
    <div className="risk-block">
      <div className="donut">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              innerRadius="72%"
              outerRadius="94%"
              paddingAngle={1.1}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
              stroke="none"
            >
              {data.map((d) => (
                <Cell key={d.k} fill={riskColors[d.k]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <span>
          <b>{formatN(screened.length, lang)}</b>
          <small>{t('SCREENED', 'مفحوصة')}</small>
        </span>
      </div>
      <div className="risk-key">
        {data.map((d) => (
          <div key={d.k}>
            <i style={{ background: riskColors[d.k] }} />
            <span>{d.name}</span>
            <b>{formatN(d.value, lang)}</b>
            <small dir="ltr">
              {screened.length ? formatN((d.value * 100) / screened.length, lang, 1) + '%' : '—'}
            </small>
          </div>
        ))}
      </div>
    </div>
  )
}
export function Dashboard() {
  const { state, t, go, inspect, l, lang } = useApp(),
    [filter, setFilter] = useState('all')
  const cases = state.txs.filter((x) => x.caseStatus && x.caseStatus !== 'resolved')
  return (
    <>
      <KPIs />
      <NetworkMap />
      <div className="dash-grid dashboard-detail">
        <Panel
          className="alerts-panel"
          title={t('Active fraud alerts', 'تنبيهات الاحتيال النشطة')}
          icon={<BellRing size={16} />}
          action={<span className="count-pill">{cases.length}</span>}
        >
          <AlertList limit={3} />
          <button className="panel-foot" onClick={() => go('cases')}>
            {t('View all alerts', 'عرض جميع التنبيهات')}
            <ChevronRight className="flip" size={14} />
          </button>
        </Panel>
        <Panel
          className="feed-panel"
          title={t('Live transfer feed', 'سجل الحوالات المباشر')}
          icon={<Activity size={17} />}
          action={
            <label className="mini-select">
              <ListFilter size={13} />
              <select
                aria-label={t('Filter transfers', 'تصفية الحوالات')}
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">{t('All statuses', 'كل الحالات')}</option>
                {(['executed', 'held', 'blocked', 'pending'] as Outcome[]).map((k) => (
                  <option key={k} value={k}>
                    {l(LABEL[k])}
                  </option>
                ))}
              </select>
            </label>
          }
        >
          <TransferTable
            compact
            records={state.txs.filter((x) => filter === 'all' || x.outcome === filter).slice(0, 6)}
          />
          {!state.txs.some((x) => filter === 'all' || x.outcome === filter) && (
            <Empty text={t('No matching transfers', 'لا توجد حوالات مطابقة')} />
          )}
        </Panel>
        <div className="stack">
          <Panel title={t('Risk distribution', 'توزيع المخاطر')} icon={<ChartPie size={16} />}>
            <RiskDistribution records={state.txs} />
          </Panel>
          <Panel
            title={t('Recent investigations', 'أحدث التحقيقات')}
            icon={<Waypoints size={16} />}
            action={<LinkButton onClick={() => go('lab')}>{t('Lab', 'المختبر')}</LinkButton>}
          >
            {state.txs
              .filter((x) => x.caseStatus)
              .slice(0, 2)
              .map((x) => (
                <RowLink
                  key={x.id}
                  title={caseId(x)}
                  subtitle={l(SCENARIOS[x.scenario].name)}
                  leading={<NotebookText size={16} />}
                  onClick={() => inspect(x.id, 'lab')}
                />
              ))}
          </Panel>
          <Panel title={t('Financial crime defense', 'الدفاع عن الجريمة المالية')} icon={<Siren size={16} />}>
            <RowLink
              title={t('Fraud networks', 'شبكات الاحتيال')}
              subtitle={
                t('Active ring under surveillance', 'شبكة نشطة تحت المراقبة') +
                ' · NET-07' +
                (state.disrupted.includes('NET-07')
                  ? t(' · disrupted', ' · معطّلة')
                  : '')
              }
              leading={<Siren size={16} />}
              onClick={() => go('networks')}
            />
            <RowLink
              title={t('National watchlist', 'القائمة الوطنية')}
              subtitle={
                formatN(
                  state.watchlist.filter((w) => w.active).length,
                  lang,
                ) +
                ' / ' +
                formatN(state.watchlist.length, lang) +
                ' ' +
                t('entries active', 'إدخالات نشطة')
              }
              leading={<ListChecks size={16} />}
              onClick={() => go('watchlist')}
            />
            <RowLink
              title={t('Enforcement actions', 'إجراءات الإيقاف')}
              subtitle={
                formatN(state.txs.filter((x) => x.outcome === 'blocked').length, lang) +
                ' ' +
                t('transfers blocked · freeze orders & STRs filed', 'حوالة محظورة · أوامر تجميد وبلاغات مشبوهة')
              }
              leading={<Snowflake size={16} />}
              onClick={() => go('cases')}
            />
          </Panel>
        </div>
      </div>
    </>
  )
}
