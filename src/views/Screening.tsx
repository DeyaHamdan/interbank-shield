import {
  SlidersHorizontal,
  BrainCircuit,
  Fingerprint,
  Activity,
  ShieldCheck,
  Info,
  ChevronDown,
} from 'lucide-react'
import { useApp } from '../context'
import { SCENARIOS, LABEL, formatN } from '../model/data'
import {
  getChecks,
  evidenceId,
  strongestFlags,
  baselineScore,
  scoreLimit,
} from '../model/screening'
import { checked, complete, type Tx } from '../model/store'
import { Panel, Badge, Button, KV } from '../components/Common'
import { Controls, Progress } from '../components/Simulation'
import { Mechanism } from '../components/Mechanism'
import { NetworkMap } from '../components/NetworkMap'
import { Investigator, MoneyFlow } from './Investigation'
import { TransferTable } from './Dashboard'
export function NetworkView() {
  const { t, state, focus: tx } = useApp()
  return (
    <div className="stack">
      <NetworkMap large />
      <div className="network-layout">
        <Mechanism key={tx.id} tx={tx} />
        <Panel
          title={t('Simulation Control Center', 'مركز التحكم بالمحاكاة')}
          icon={<SlidersHorizontal size={16} />}
        >
          <Controls />
          <div className="inset divider">
            <Progress tx={tx} />
          </div>
        </Panel>
      </div>
      <p className="info-line">
        <Info size={15} />
        {t(
          'The gateway illustrates a proposed screening integration. JoPACC operates CliQ. Production CliQ routing and CBJ approvals are outside this simulation.',
          'توضح البوابة تكاملاً مقترحاً للفحص. تدير جوباك نظام كليك. مسار كليك الفعلي وموافقات البنك المركزي خارج نطاق هذه المحاكاة.',
        )}
      </p>
      <Panel
        title={t('Recent monitored transfers', 'آخر الحوالات المرصودة')}
        icon={<Activity size={16} />}
      >
        <TransferTable records={state.txs.slice(0, 12)} />
      </Panel>
    </div>
  )
}
function CheckGroup({ tx, behavior }: { tx: Tx; behavior: boolean }) {
  const { l, t } = useApp(),
    checks = getChecks(tx),
    n = checked(tx)
  return (
    <Panel
      title={
        behavior
          ? t('Behavioral statistics', 'الإحصاءات السلوكية')
          : t('Rule-based detection', 'الكشف القائم على القواعد')
      }
      icon={behavior ? <Activity size={16} /> : <Fingerprint size={16} />}
      action={<span className="muted mono">{behavior ? '05' : '07'}</span>}
    >
      <div className="check-list">
        {checks.map((c, i) => {
          if (i >= 7 !== behavior) return null
          const status =
            i < n ? c.status : i === n && tx.outcome === 'pending' ? 'running' : 'waiting'
          return (
            <details key={tx.id + c.key} className={'check-row ' + status}>
              <summary>
                <span className={'status-pin ' + status} />
                <b>{l(c.name)}</b>
                <span>{l(LABEL[status])}</span>
                <ChevronDown size={13} />
              </summary>
              <div className="check-info">
                <p>{l(c.description)}</p>
                <KV label={t('Simulated input', 'المدخل التجريبي')}>{l(c.input)}</KV>
                <KV label={t('Reference', 'المرجع')}>{l(c.reference)}</KV>
                <p>{i < n ? l(c.reason) : t('Awaiting this check.', 'بانتظار الفحص.')}</p>
                {i < n && c.status === 'flagged' && <code>{evidenceId(tx, c.key)}</code>}
              </div>
            </details>
          )
        })}
      </div>
    </Panel>
  )
}
export function Screening() {
  const { state, t, l, lang, focus: tx, select, show } = useApp(),
    ready = complete(tx, 'risk'),
    a = tx.assessment
  const choices = state.txs.slice(0, 65)
  if (!choices.some((x) => x.id === tx.id)) choices.push(tx)
  return (
    <div className="stack">
      <div className="selection-bar">
        <label>
          {t('Inspect transfer', 'فحص حوالة')}
          <select value={tx.id} onChange={(e) => select(e.target.value)}>
            {choices.map((x) => (
              <option key={x.id} value={x.id}>
                {x.id} · {l(SCENARIOS[x.scenario].name)}
              </option>
            ))}
          </select>
        </label>
        <span className="mono muted">{formatN(tx.amount, lang, 2)} JOD</span>
        <Badge value={tx.outcome} />
      </div>
      <Mechanism key={tx.id} tx={tx} />
      <div className="layer-heading">
        <span>01</span>
        <div>
          <small>{t('LAYER 1', 'الطبقة الأولى')}</small>
          <h2>{t('Initial fraud screening', 'الفحص الأولي للاحتيال')}</h2>
        </div>
      </div>
      <div className="two-col">
        <CheckGroup tx={tx} behavior={false} />
        <CheckGroup tx={tx} behavior />
      </div>
      <Panel
        title={t('Initial risk assessment', 'تقييم المخاطر الأولي')}
        icon={<ShieldCheck size={16} />}
      >
        <div className="assessment">
          <div
            className="score-dial"
            style={
              {
                '--score': (ready ? a.score : 0) + '%',
                '--dial':
                  a.risk === 'critical'
                    ? '#ed808b'
                    : a.risk === 'high'
                      ? '#eda361'
                      : a.risk === 'elevated'
                        ? '#e4ba6e'
                        : '#42cbb0',
              } as React.CSSProperties
            }
          >
            <strong>
              {ready ? a.score : '—'}
              <small>/ 100</small>
            </strong>
          </div>
          <div>
            <h3>
              {ready
                ? l(LABEL[a.risk]) +
                  ' · ' +
                  (a.investigate
                    ? t('Investigation triggered', 'بدأ التحقيق')
                    : t('Routine screening', 'فحص اعتيادي'))
                : t('Calculating risk', 'جارٍ حساب المخاطر')}
            </h3>
            <p className="muted">
              {t(
                'Experimental thresholds: 0–34 low · 35–59 elevated · 60–84 high · 85–100 critical. Only the strongest flag in each risk group contributes.',
                'الحدود التجريبية: 0–34 منخفض · 35–59 مرتفع نسبياً · 60–84 مرتفع · 85–100 حرج. تُحتسب أقوى إشارة في كل مجموعة فقط.',
              )}
            </p>
            {ready && (
              <div className="score-breakdown">
                <h4>{t('Where the score comes from', 'كيف حُسبت الدرجة؟')}</h4>
                <div>
                  <span>{t('Baseline', 'الدرجة الأساسية')}</span>
                  <bdi>+{baselineScore}</bdi>
                </div>
                {strongestFlags(getChecks(tx)).map((c) => (
                  <div key={c.key}>
                    <span>{l(c.name)}</span>
                    <bdi>+{c.weight}</bdi>
                  </div>
                ))}
                <div className="score-total">
                  <strong>{t('Initial score', 'المجموع الأولي')}</strong>
                  <bdi>{a.score} / 100</bdi>
                </div>
                {baselineScore +
                  strongestFlags(getChecks(tx)).reduce((sum, c) => sum + c.weight, 0) >
                  scoreLimit && (
                  <small>{t('Score capped at 99.', 'الحد الأعلى للدرجة 99 نقطة.')}</small>
                )}
              </div>
            )}
          </div>
        </div>
      </Panel>
      <div className="layer-heading violet">
        <span>02</span>
        <div>
          <small>{t('LAYER 2 · SIMULATED AI', 'الطبقة الثانية · ذكاء اصطناعي محاكى')}</small>
          <h2>{t('AI fraud investigation', 'التحقيق الذكي في الاحتيال')}</h2>
        </div>
      </div>
      {complete(tx, 'case') ? (
        <div className="two-col">
          <Panel title={t('Simulated investigator', 'المحقق المحاكى')}>
            <Investigator tx={tx} />
          </Panel>
          <div className="stack">
            <Panel title={t('Account relationships', 'علاقات الحسابات')}>
              <MoneyFlow tx={tx} />
            </Panel>
            <Panel title={t('Bank policy decision', 'قرار سياسة البنك')}>
              <div className="inset">
                <Badge value={tx.outcome} />
                <p className="muted">
                  {t(
                    'The simulated investigator provides advice. The bank policy or a simulated analyst decides the transfer outcome.',
                    'يقدّم المحقق المحاكى توصية. تحدد سياسة البنك أو المحلل المحاكى نتيجة الحوالة.',
                  )}
                </p>
                <Button onClick={() => show({ kind: 'case', id: tx.id })}>
                  {t('Inspect case', 'فحص القضية')}
                </Button>
              </div>
            </Panel>
          </div>
        </div>
      ) : (
        <div className="notice">
          <BrainCircuit size={20} />
          {ready && !a.investigate
            ? t(
                'The initial score is below the investigation threshold. This transfer skips Layer 2.',
                'النتيجة الأولية أقل من حد التحقيق. تتجاوز هذه الحوالة الطبقة الثانية.',
              )
            : t('Awaiting a qualifying Layer 1 result.', 'بانتظار نتيجة مؤهلة من الطبقة الأولى.')}
        </div>
      )}
    </div>
  )
}
