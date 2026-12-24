import { useState } from 'react'
import {
  FileSearch,
  CheckCheck,
  Waypoints,
  NotebookPen,
  ExternalLink,
  Snowflake,
  FileWarning,
  BellRing,
} from 'lucide-react'
import { useApp } from '../context'
import { bank, SCENARIOS, formatN, clock, date, LABEL, type ToolName } from '../model/data'
import { sender, receiver, getChecks, history, toolResult, evidenceId } from '../model/screening'
import { balance, caseId, complete, toolsDone, type Tx } from '../model/store'
import { Drawer, KV, Button, Badge, RowLink, BankIcon } from './Common'
import { Controls, Progress } from './Simulation'
import { AlertList } from '../views/Dashboard'
import { eventNames, auditDetail } from '../views/Oversight'
function CaseFile({ tx }: { tx: Tx }) {
  const { dispatch, state, inspect, t, l, lang, show } = useApp(),
    [note, N] = useState('')
  const sc = SCENARIOS[tx.scenario]
  return (
    <div className="stack">
      <div>
        <div className="eyeline">{caseId(tx)}</div>
        <h2>{l(sc.name)}</h2>
        <div className="button-row">
          <Badge value={tx.assessment.risk} />
          <Badge value={tx.caseStatus!} />
        </div>
      </div>
      <div>
        <KV label={t('Assigned analyst', 'المحلل المكلّف')}>{tx.analyst}</KV>
        <KV label={t('Linked transfer', 'الحوالة المرتبطة')}>
          <button className="text-btn mono" onClick={() => show({ kind: 'tx', id: tx.id })}>
            {tx.id}
            <ExternalLink size={12} />
          </button>
        </KV>
        <KV label={t('Bank outcome', 'قرار البنك')}>
          <Badge value={tx.outcome} />
        </KV>
        <KV label={t('Amount', 'المبلغ')}>{formatN(tx.amount, lang, 2)} JOD</KV>
      </div>
      <Button onClick={() => inspect(tx.id, 'lab')}>
        <Waypoints size={15} />
        {t('Open investigation workspace', 'فتح مساحة التحقيق')}
      </Button>
      <div className="box">
        <h3>{t('Evidence records', 'سجلات الأدلة')}</h3>
        {getChecks(tx)
          .filter((c) => c.status === 'flagged')
          .map((c) => (
            <details className="log" key={c.key}>
              <summary>{l(c.name)}</summary>
              <code>{evidenceId(tx, c.key)}</code>
              <p>{l(c.reason)}</p>
            </details>
          ))}
        {toolsDone(tx).map((tool) => (
          <RowLink
            key={tool}
            title={tool + '()'}
            subtitle={toolResult(tool, tx).evidence_id}
            onClick={() => show({ kind: 'evidence', tx: tx.id, tool })}
          />
        ))}
      </div>
      <div className="box">
        <h3>{t('Analyst decision', 'قرار المحلل')}</h3>
        {tx.outcome === 'pending' ? (
          <p>{t('Screening is in progress.', 'الفحص جارٍ.')}</p>
        ) : tx.caseStatus === 'open' ? (
          <Button onClick={() => dispatch({ type: 'status', id: tx.id })}>
            {t('Begin review', 'بدء المراجعة')}
          </Button>
        ) : tx.caseStatus === 'review' && tx.outcome === 'held' ? (
          <>
            <p>{l(sc.action)}</p>
            <div className="button-row">
              <Button
                variant="primary"
                onClick={() => dispatch({ type: 'decision', id: tx.id, allow: true })}
              >
                <CheckCheck size={15} />
                {t('Release transfer', 'الإفراج عن الحوالة')}
              </Button>
              <Button
                variant="danger"
                onClick={() => dispatch({ type: 'decision', id: tx.id, allow: false })}
              >
                {t('Reject', 'رفض')}
              </Button>
            </div>
          </>
        ) : tx.caseStatus === 'review' ? (
          <Button onClick={() => dispatch({ type: 'status', id: tx.id })}>
            {t('Resolve case', 'إغلاق القضية')}
          </Button>
        ) : (
          <p>
            {t(
              'Case resolved. The decision is recorded in the audit timeline.',
              'أُغلقت القضية وسُجّل القرار في سجل التدقيق.',
            )}
          </p>
        )}
        {state.error === 'funds' && (
          <p role="alert" className="error">
            {t(
              'The available balance is insufficient for release.',
              'الرصيد المتاح غير كافٍ للإفراج عن الحوالة.',
            )}
          </p>
        )}
      </div>
      {tx.caseStatus === 'resolved' && tx.outcome !== 'executed' && (
        <div className="box enforce-box">
          <h3>{t('Enforcement actions executed', 'إجراءات الإيقاف المنفذة')}</h3>
          <div className="enforce-item">
            <Snowflake size={15} />
            <span>
              <b>{'FRZ-' + tx.id.slice(3)}</b>
              <small>
                {t(
                  'Freeze order issued on the sender account across the network.',
                  'صدر أمر تجميد على حساب المرسل عبر الشبكة.',
                )}
              </small>
            </span>
          </div>
          <div className="enforce-item">
            <FileWarning size={15} />
            <span>
              <b>{'STR-' + tx.id.slice(3)}</b>
              <small>
                {t(
                  'Suspicious transaction report filed with the Financial Intelligence Unit.',
                  'قدّم بلاغ معاملة مشبوهة إلى وحدة التحريات المالية.',
                )}
              </small>
            </span>
          </div>
          {tx.scenario === 'scam' && (
            <div className="enforce-item">
              <BellRing size={15} />
              <span>
                <b>{t('Victim banks notified', 'إخطار بنوك الضحايا')}</b>
                <small>
                  {t(
                    'Inbound victim credits traced and beneficiary banks alerted for recall.',
                    'تتبّعت الواردات المرتبطة بالضحايا وأُخطرت بنوك المستفيدين لاسترداد المبالغ.',
                  )}
                </small>
              </span>
            </div>
          )}
        </div>
      )}
      <div className="box">
        <h3>{t('Analyst notes', 'ملاحظات المحلل')}</h3>
        {tx.notes.map((n, i) => (
          <p className="note" key={i}>
            {n}
          </p>
        ))}
        <label className="sr-only" htmlFor="case-note">
          {t('Analyst note', 'ملاحظة المحلل')}
        </label>
        <textarea
          id="case-note"
          value={note}
          maxLength={1000}
          onChange={(e) => N(e.target.value)}
          placeholder={t('Add a note to this case…', 'إضافة ملاحظة إلى القضية…')}
        />
        <Button
          disabled={!note.trim()}
          onClick={() => {
            dispatch({ type: 'note', id: tx.id, note })
            N('')
          }}
        >
          <NotebookPen size={14} />
          {t('Save note', 'حفظ الملاحظة')}
        </Button>
      </div>
    </div>
  )
}
export function Details() {
  const { detail: d, show, state, t, l, lang, inspect, go, focus } = useApp()
  if (!d) return null
  const tx = state.txs.find((x) => x.id === ('tx' in d ? d.tx : 'id' in d ? d.id : '')),
    wrap = (title: string, body: React.ReactNode) => (
      <Drawer title={title} onClose={() => show(null)}>
        {body}
      </Drawer>
    )
  if (d.kind === 'controls') {
    const run = state.txs.find((x) => x.id === state.active) ?? focus
    return wrap(
      t('Simulation Control Center', 'مركز التحكم بالمحاكاة'),
      <>
        <Controls />
        <div className="box">
          <div className="section-line">
            <h3>{t('Transfer progress', 'تقدم الحوالة')}</h3>
            <span className="mono">{run.id}</span>
          </div>
          <Progress tx={run} />
          <div className="button-row">
            <Button onClick={() => inspect(run.id, 'screening')}>
              {t('Inspect screening', 'عرض الفحص')}
            </Button>
            <Button onClick={() => inspect(run.id, 'network')}>
              {t('View route', 'عرض المسار')}
            </Button>
          </div>
        </div>
      </>,
    )
  }
  if (d.kind === 'notifications')
    return wrap(
      t('Notifications', 'الإشعارات'),
      <>
        <AlertList limit={10} />
        <Button className="wide" onClick={() => go('cases')}>
          {t('View case register', 'عرض سجل القضايا')}
        </Button>
      </>,
    )
  if (d.kind === 'bank') {
    const b = bank(d.id),
      records = state.txs.filter((x) => x.from === b.id || x.to === b.id)
    return wrap(
      t('Bank details', 'تفاصيل البنك'),
      <div className="stack">
        <div className="bank-intro">
          <BankIcon id={b.id} size={25} />
          <div>
            <h2>{l(b.name)}</h2>
            <code>{t('Simulation ID', 'رمز المحاكاة')} · {b.id}</code>
          </div>
        </div>
        <div>
          <KV label={t('Connectivity', 'الاتصال')}>
            <span className="online-pill">
              <i />
              {t('Healthy', 'سليم')}
            </span>
          </KV>
          <KV label={t('Monitored transfers', 'الحوالات المرصودة')}>
            {formatN(records.length, lang)}
          </KV>
          <KV label={t('Simulated balance', 'الرصيد التجريبي')}>
            {formatN(balance(state.txs, b.id), lang, 2)} JOD
          </KV>
          <KV label={t('Executed volume', 'الحجم المنفذ')}>
            {formatN(
              records.filter((x) => x.outcome === 'executed').reduce((s, x) => s + x.amount, 0),
              lang,
              2,
            )}{' '}
            JOD
          </KV>
          <KV label={t('Active alerts', 'التنبيهات النشطة')}>
            {records.filter((x) => x.caseStatus && x.caseStatus !== 'resolved').length}
          </KV>
          <KV label={t('Verified reports shared', 'البلاغات الموثقة المشتركة')}>
            {
              records.filter((x) => x.to === b.id && x.scenario === 'cross' && complete(x, 'risk'))
                .length
            }
          </KV>
        </div>
        <div>
          <h3>{t('Recent transfers', 'الحوالات الأخيرة')}</h3>
          {records.slice(0, 6).map((x) => (
            <RowLink
              key={x.id}
              title={x.id}
              subtitle={formatN(x.amount, lang, 2) + ' JOD · ' + clock(x.started, lang)}
              leading={<Badge value={x.outcome} />}
              onClick={() => show({ kind: 'tx', id: x.id })}
            />
          ))}
        </div>
      </div>,
    )
  }
  if (!tx) return null
  if (d.kind === 'case')
    return wrap(t('Case details', 'تفاصيل القضية'), <CaseFile key={tx.id} tx={tx} />)
  if (d.kind === 'evidence') {
    const result = toolResult(d.tool as ToolName, tx)
    return wrap(
      t('Evidence inspector', 'فاحص الأدلة'),
      <div className="stack">
        <span className="eyeline">{result.evidence_id}</span>
        <h3>{d.tool}()</h3>
        <span className="micro purple">{t('SIMULATED TOOL RESPONSE', 'استجابة أداة محاكاة')}</span>
        <pre dir="ltr">{JSON.stringify(result, null, 2)}</pre>
        <Button onClick={() => show({ kind: 'case', id: tx.id })}>
          {t('Return to case', 'العودة إلى القضية')}
        </Button>
      </div>,
    )
  }
  if (d.kind === 'account') {
    const legs = history(tx).filter((h) => h.source === d.id || h.target === d.id)
    return wrap(
      t('Account details', 'تفاصيل الحساب'),
      <>
        <h2 className="mono">{d.id}</h2>
        <KV label={t('Bank', 'البنك')}>{l(bank(d.id.split('-')[0] as typeof tx.from).name)}</KV>
        <KV label={t('Account holder', 'صاحب الحساب')}>{t('Unavailable', 'غير متاح')}</KV>
        <KV label={t('Linked report', 'البلاغ المرتبط')}>
          {d.id === receiver(tx) && tx.scenario === 'cross'
            ? 'RPT-' + tx.id.slice(-4)
            : t('No fixture match', 'لا توجد مطابقة في العينة')}
        </KV>
        {legs.map((h) => (
          <RowLink
            key={h.id}
            title={h.id}
            subtitle={formatN(h.amount, lang, 2) + ' JOD · ' + clock(h.time, lang)}
            onClick={() => show({ kind: 'history', leg: h, tx: tx.id })}
          />
        ))}
        {[sender(tx), receiver(tx)].includes(d.id) && (
          <RowLink
            title={tx.id}
            subtitle={l(LABEL[tx.outcome])}
            onClick={() => show({ kind: 'tx', id: tx.id })}
          />
        )}
      </>,
    )
  }
  if (d.kind === 'history') {
    const h = d.leg
    return wrap(
      t('Historical transfer', 'حوالة تاريخية'),
      <>
        <h2 className="mono">{h.id}</h2>
        <Badge value="executed" />
        <KV label={t('Source account', 'حساب المصدر')}>{h.source}</KV>
        <KV label={t('Recipient account', 'حساب المستلم')}>{h.target}</KV>
        <KV label={t('Amount', 'المبلغ')}>{formatN(h.amount, lang, 2)} JOD</KV>
        <KV label={t('Executed at', 'وقت التنفيذ')}>
          {date(h.time, lang)} · {clock(h.time, lang)}
        </KV>
        <p className="muted">
          {t(
            'Archived statement evidence supplied with this scenario.',
            'دليل من كشف حساب مؤرشف مرفق بهذا السيناريو.',
          )}
        </p>
      </>,
    )
  }
  const latest = state.events.find((e) => e.id === tx.id)!,
    phase = tx.phase[tx.step].kind
  return wrap(
    t('Transfer details', 'تفاصيل الحوالة'),
    <div className="stack">
      <div>
        <span className="eyeline">{tx.id}</span>
        <h2 className="big-money">
          {formatN(tx.amount, lang, 2)} <small>JOD</small>
        </h2>
        <Badge value={tx.outcome} />
      </div>
      <div>
        <KV label={t('Scenario', 'السيناريو')}>{l(SCENARIOS[tx.scenario].name)}</KV>
        <KV label={t('Sending bank', 'البنك المرسل')}>{l(bank(tx.from).name)}</KV>
        <KV label={t('Receiving bank', 'البنك المستلم')}>{l(bank(tx.to).name)}</KV>
        <KV label={t('Initiated', 'وقت البدء')}>
          {date(tx.started, lang)} · {clock(tx.started, lang)}
        </KV>
        <KV label={t('Initial risk', 'المخاطر الأولية')}>
          {complete(tx, 'risk') ? <Badge value={tx.assessment.risk} /> : t('Pending', 'بالانتظار')}
        </KV>
        <KV label={t('Screening stage', 'مرحلة الفحص')}>{l(eventNames[phase])}</KV>
        <KV label={t('Latest simulated event', 'آخر حدث محاكى')}>
          {l(eventNames[latest.kind])} {auditDetail(latest, tx, l)}
        </KV>
      </div>
      <Progress tx={tx} />
      <Button onClick={() => inspect(tx.id, 'command')}>
        {t('Trace on the network', 'تتبّع الحوالة على الشبكة')}
      </Button>
      <Button onClick={() => inspect(tx.id, 'screening')}>
        <FileSearch size={15} />
        {t('Inspect screening results', 'فحص النتائج')}
      </Button>
      {tx.caseStatus && (
        <Button onClick={() => show({ kind: 'case', id: tx.id })}>
          {t('View linked case', 'عرض القضية المرتبطة')}
        </Button>
      )}
    </div>,
  )
}
