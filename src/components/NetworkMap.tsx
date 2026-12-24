import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, Expand, Maximize, Minus, Network, Plus, X } from 'lucide-react'
import { useApp } from '../context'
import { BANKS, bank, clock, formatN, LABEL, type BankId } from '../model/data'
import { checked, complete } from '../model/store'
import { getChecks, strongestFlags } from '../model/screening'
import { transferRoute } from '../model/route'
import { IconButton, Panel } from './Common'
import { BankModel, GatewayModel } from './Models'

const outcomeInk = { executed: '#62dec0', held: '#f2c677', blocked: '#ff96a1', pending: '#9dd6f2' }
const requestInk = '#9dd6f2'
function target(action: () => void, label: string) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    onClick: action,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        action()
      }
    },
  }
}
export function NetworkMap({ large = false }: { large?: boolean }) {
  const { state, focus: tx, t, l, lang, select, inspect, show } = useApp()
  const { incoming, minutesSinceCredit, outgoingCount, credited } = transferRoute(tx)
  const signals = complete(tx, 'risk') ? strongestFlags(getChecks(tx)) : []
  const choices = state.txs.slice(0, 40)
  if (!choices.some((v) => v.id === tx.id)) choices.push(tx)
  const peers = BANKS.filter((b) => b.id !== tx.from && b.id !== tx.to).sort(
    (a, b) => Number(b.id === incoming?.from) - Number(a.id === incoming?.from),
  )
  const [full, setFull] = useState(false),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState([0, 0])
  const viewport = useRef<HTMLDivElement>(null),
    drag = useRef<number[] | null>(null)
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    if (!viewport.current) return
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 510))
    observer.observe(viewport.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!full) return
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [full])
  const width = compact ? 400 : 720,
    height = compact ? 302 : 310
  const sx = width * 0.155,
    gx = width * 0.5,
    rx = width - sx,
    level = 190
  const spread = compact ? 0.51 : 0.77,
    edge = compact ? 36 : 54
  const backX = (i: number) => width * (0.13 + i * 0.247)
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const settled = tx.outcome === 'executed',
    ink = outcomeInk[tx.outcome]
  const openRecord = () => show({ kind: 'tx', id: tx.id })
  const money = (value: number) => formatN(value, lang, Number.isInteger(value) ? 0 : 2)
  const title = {
    held: t('Held for review', 'معلّقة بانتظار المراجعة'),
    blocked: t('Transfer blocked', 'حوالة محظورة'),
    executed: t('Recipient credited', 'وصل المبلغ إلى المستفيد'),
    pending: t('Request in progress', 'الطلب قيد المعالجة'),
  }[tx.outcome]
  function bankDetails(id: BankId) {
    const volume = state.txs.filter((v) => v.from === id || v.to === id).length
    return [
      id,
      l(bank(id).name),
      t('Online', 'متصل'),
      t(volume + ' monitored transfers', volume + ' حوالة مرصودة'),
    ].join(' · ')
  }
  function frontNode(x: number, role: 'sender' | 'gateway' | 'recipient') {
    const isHub = role === 'gateway',
      sender = role === 'sender',
      b = bank(sender ? tx.from : tx.to)
    const first = isHub ? t('Shield gateway', 'بوابة الدرع') : l(b.short)
    const second = isHub
      ? t('Screens request', 'تفحص الطلب')
      : sender
        ? t('Sending bank', 'البنك المُرسِل')
        : t('Receiving bank', 'البنك المستلم')
    return (
      <g
        transform={'translate(' + x + ' ' + level + ')'}
        {...target(
          isHub ? () => inspect(tx.id, 'screening') : () => show({ kind: 'bank', id: b.id }),
          isHub ? first : l(b.name),
        )}
      >
        <title>{isHub ? first + ' · ' + second : bankDetails(b.id)}</title>
        <ellipse
          rx={edge + 8}
          ry={edge * 0.49}
          fill="none"
          stroke={isHub ? '#4a8478' : '#395963'}
          strokeDasharray="2 5"
        />
        <g transform={'scale(' + spread + ')'}>
          {isHub ? (
            <GatewayModel />
          ) : (
            <BankModel variant={sender ? 1 : 2} active={sender || settled} />
          )}
        </g>
        <text y={compact ? 41 : 52} className="route-name">
          {first}
        </text>
        <text y={compact ? 59 : 72} className="route-role">
          {second}
        </text>
      </g>
    )
  }
  const cashPath = 'M' + (gx + edge) + ' ' + level + 'H' + (rx - edge - 4)
  const stop = (gx + rx) / 2
  const packetX = settled
    ? rx - edge
    : tx.outcome !== 'pending' || complete(tx, 'policy')
      ? stop
      : complete(tx, 'risk')
        ? gx + edge
        : sx + edge + ((gx - sx - 2 * edge) * checked(tx)) / 12
  return (
    <div className={'trace-panel-wrap' + (full ? ' map-full' : '')}>
      <Panel
        className={'network-panel trace-panel' + (large ? ' trace-large' : '')}
        title={t('Interbank transfer network', 'شبكة الحوالات بين البنوك')}
        icon={<Network size={17} />}
        action={
          <div className="head-actions">
            <span className="net-count">{t('6 banks in simulation', '6 بنوك في المحاكاة')}</span>
            <IconButton
              title={
                full
                  ? t('Close expanded network', 'إغلاق العرض الموسّع')
                  : t('Expand network', 'توسيع الشبكة')
              }
              onClick={() => setFull(!full)}
            >
              {full ? <X size={15} /> : <Expand size={15} />}
            </IconButton>
          </div>
        }
      >
        <div className="trace-layout">
          <div className="trace-drawing">
            <div className="trace-canvas" ref={viewport}>
              <svg
                viewBox={'0 0 ' + width + ' ' + height}
                aria-label={t(
                  'Transfer route from sender through screening to recipient',
                  'مسار الطلب من البنك المُرسِل عبر الفحص إلى البنك المستلم',
                )}
                onPointerDown={(e) => {
                  if ((e.target as Element).closest('[role=button]')) return
                  drag.current = [e.clientX, e.clientY, ...pan]
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerMove={(e) => {
                  if (!drag.current) return
                  const k = width / e.currentTarget.getBoundingClientRect().width
                  setPan([
                    drag.current[2] + (e.clientX - drag.current[0]) * k,
                    drag.current[3] + (e.clientY - drag.current[1]) * k,
                  ])
                }}
                onPointerUp={() => (drag.current = null)}
                onPointerCancel={() => (drag.current = null)}
              >
                <defs>
                  <pattern id={id + 'grid'} width="50" height="25" patternUnits="userSpaceOnUse">
                    <path
                      d="M0 0 50 25M0 25 50 0"
                      stroke="#34505a"
                      strokeWidth=".75"
                      opacity=".42"
                    />
                  </pattern>
                  {[requestInk, outcomeInk.executed].map((color, i) => (
                    <marker
                      key={color}
                      id={id + 'arrow' + i}
                      viewBox="0 0 8 8"
                      refX="6"
                      refY="4"
                      markerWidth="4.5"
                      markerHeight="4.5"
                      orient="auto"
                    >
                      <path d="M0 0 8 4 0 8 2 4Z" fill={color} />
                    </marker>
                  ))}
                </defs>
                <rect width={width} height={height} fill={'url(#' + id + 'grid)'} />
                <g
                  transform={
                    'translate(' +
                    pan.join(' ') +
                    ') translate(' +
                    gx +
                    ' 155) scale(' +
                    zoom +
                    ') translate(' +
                    -gx +
                    ' -155)'
                  }
                >
                  {peers.map((b, i) => (
                    <path
                      key={b.id}
                      d={'M' + backX(i) + ' 68L' + gx + ' ' + level}
                      stroke="#38515c"
                      fill="none"
                      strokeDasharray="2 5"
                    />
                  ))}
                  {incoming && (
                    <g
                      {...target(
                        () => show({ kind: 'history', leg: incoming, tx: tx.id }),
                        t('Open prior credit', 'فتح الإيداع السابق'),
                      )}
                    >
                      <title>
                        {money(incoming.amount)} JOD · {clock(incoming.time, lang, false)}
                      </title>
                      <path
                        d={
                          'M' +
                          backX(0) +
                          ' 98 Q' +
                          (sx - 28) +
                          ' 121 ' +
                          (sx - 12) +
                          ' ' +
                          (level - (compact ? 48 : 65))
                        }
                        stroke={outcomeInk.executed}
                        strokeWidth="2.6"
                        fill="none"
                        markerEnd={'url(#' + id + 'arrow1)'}
                      />
                      <text
                        x={backX(0) + (compact ? 36 : 65)}
                        y={compact ? 119 : 123}
                        className="route-prior"
                        direction="ltr"
                      >
                        {money(incoming.amount)} JOD
                      </text>
                      <rect x={backX(0) - 33} y="96" width="67" height="24" fill="transparent" />
                    </g>
                  )}
                  {peers.map((b, i) => (
                    <g
                      key={b.id}
                      transform={'translate(' + backX(i) + ' 67)'}
                      {...target(() => show({ kind: 'bank', id: b.id }), l(b.name))}
                    >
                      <title>{bankDetails(b.id)}</title>
                      <g
                        opacity={b.id === incoming?.from ? 1 : 0.64}
                        transform={'scale(' + (compact ? 0.36 : 0.41) + ')'}
                      >
                        <BankModel variant={i % 3} active={b.id === incoming?.from} />
                      </g>
                      <text className="route-peer" y="28">
                        {l(b.short)}
                      </text>
                    </g>
                  ))}
                  <g {...target(openRecord, tx.id)}>
                    <title>
                      {tx.id} · {money(tx.amount)} JOD
                    </title>
                    <path
                      d={'M' + (sx + edge) + ' ' + level + 'H' + (gx - edge - 4)}
                      fill="none"
                      stroke={requestInk}
                      strokeWidth="3"
                      markerEnd={'url(#' + id + 'arrow0)'}
                    />
                    <path
                      d={cashPath}
                      stroke={settled ? ink : '#75909c'}
                      strokeDasharray={settled ? undefined : '5 6'}
                      strokeWidth={settled ? 3 : 2}
                      markerEnd={settled ? 'url(#' + id + 'arrow1)' : undefined}
                    />
                    <path
                      d={'M' + (sx + edge) + ' ' + level + 'H' + (rx - edge)}
                      stroke="transparent"
                      strokeWidth="28"
                    />
                    <circle
                      cx={packetX}
                      cy={level}
                      r={settled ? 4 : 3.5}
                      className="request-progress"
                      fill={ink}
                    />
                    <text x={(sx + gx) / 2} y={level - 14} className="route-amount" direction="ltr">
                      {money(tx.amount)} JOD
                    </text>
                    <text
                      x={stop}
                      y={level - 16}
                      className="route-amount"
                      style={{ fill: ink }}
                      direction="ltr"
                    >
                      {money(credited)} JOD
                    </text>
                    {!settled && (
                      <g transform={'translate(' + stop + ' ' + level + ')'}>
                        <circle r="10" fill="#142b34" stroke={ink} strokeWidth="1.6" />
                        <path
                          d={
                            tx.outcome === 'blocked'
                              ? 'M-3 -3 3 3 M3 -3 -3 3'
                              : tx.outcome === 'held'
                                ? 'M-2.6 -4v8 M2.6 -4v8'
                                : 'M0 -5v5l3 2'
                          }
                          stroke={ink}
                          strokeWidth="2"
                        />
                      </g>
                    )}
                  </g>
                  {frontNode(sx, 'sender')}
                  {frontNode(gx, 'gateway')}
                  {frontNode(rx, 'recipient')}
                </g>
              </svg>
              <div className="trace-tools" dir="ltr">
                <IconButton
                  title={t('Zoom in', 'تقريب')}
                  disabled={zoom >= 2.5}
                  onClick={() => setZoom(Math.min(2.5, zoom + 0.25))}
                >
                  <Plus size={14} />
                </IconButton>
                <IconButton
                  title={t('Zoom out', 'تبعيد')}
                  disabled={zoom <= 0.75}
                  onClick={() => setZoom(Math.max(0.75, zoom - 0.25))}
                >
                  <Minus size={14} />
                </IconButton>
                <IconButton
                  title={t('Fit to view', 'ملاءمة العرض')}
                  onClick={() => {
                    setZoom(1)
                    setPan([0, 0])
                  }}
                >
                  <Maximize size={13} />
                </IconButton>
              </div>
            </div>
            <div className="trace-legend">
              <span>
                <i className="request-line" />
                {t('Screening request', 'طلب فحص')}
              </span>
              <span>
                <i className="credit-line" />
                {t('Executed payment', 'دفعة مُنفّذة')}
              </span>
              <span>
                <i className="unpaid-line" />
                {t('Uncredited route', 'مسار غير مُنفّذ')}
              </span>
            </div>
          </div>
          <aside className="trace-inspector">
            <label className="trace-select">
              <span>{t('Selected transfer', 'الحوالة المحددة')}</span>
              <select
                dir="ltr"
                aria-label={t('Select network transfer', 'اختيار حوالة الشبكة')}
                value={tx.id}
                onChange={(e) => select(e.target.value)}
              >
                {choices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} · {l(LABEL[v.outcome])}
                  </option>
                ))}
              </select>
            </label>
            <h3>{title}</h3>
            <div className="receipt-values">
              <div>
                <span>{t('Requested', 'المبلغ المطلوب')}</span>
                <strong dir="ltr">
                  {money(tx.amount)} <small>JOD</small>
                </strong>
              </div>
              <div>
                <span>{t('Credited to recipient', 'المُودَع للمستفيد')}</span>
                <strong dir="ltr" style={{ color: ink }}>
                  {money(credited)} <small>JOD</small>
                </strong>
              </div>
            </div>
            <p className="trace-fact">
              {incoming ? (
                <button onClick={() => show({ kind: 'history', leg: incoming, tx: tx.id })}>
                  {t('Earlier, the sender received', 'استلم المُرسِل')}{' '}
                  <bdi>{money(incoming.amount)} JOD</bdi> {t('from', 'من')}{' '}
                  {l(bank(incoming.from).name)} {t('·', 'قبل')} {minutesSinceCredit}{' '}
                  {t('min earlier.', minutesSinceCredit === 3 ? 'دقائق.' : 'دقيقة.')}{' '}
                  <ArrowUpRight size={12} />
                </button>
              ) : (
                t(
                  'The sender’s statement shows ' + outgoingCount + ' earlier outgoing payments.',
                  'يبيّن سجل المُرسِل ' + outgoingCount + ' دفعات صادرة سابقة.',
                )
              )}
            </p>
            <div className="trace-signal">
              {signals[0] ? (
                <>
                  <span>{t('Strongest signal', 'أقوى مؤشر')}</span>
                  <strong>{l(signals[0].name)}</strong>
                </>
              ) : complete(tx, 'risk') ? (
                <>
                  <span>{t('Screening result', 'نتيجة الفحص')}</span>
                  <strong>{t('No flagged checks', 'لم تُرصد مؤشرات خطر')}</strong>
                </>
              ) : (
                <>
                  <span>{t('Checks completed', 'الفحوصات المكتملة')}</span>
                  <strong dir="ltr">{checked(tx)} / 12</strong>
                </>
              )}
            </div>
            <div className="trace-actions">
              <button onClick={() => inspect(tx.id, 'screening')}>
                {t('Inspect the checks', 'عرض الفحوصات')} <span>{lang === 'ar' ? '←' : '→'}</span>
              </button>
              {tx.caseStatus && (
                <button onClick={() => inspect(tx.id, 'lab')}>
                  {t('Trace the evidence', 'تتبّع الأدلة')}
                </button>
              )}
            </div>
          </aside>
        </div>
      </Panel>
    </div>
  )
}
