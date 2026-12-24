import { useEffect, useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls as FlowControls,
  MarkerType,
  Position,
  useNodesState,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Cpu,
  Database,
  FileSearch,
  Fingerprint,
  MapPin,
  Waypoints,
  Network,
  FileText,
  ListChecks,
  Play,
  Braces,
  Landmark,
  UserRound,
  Pause,
  StepForward,
  ExternalLink,
} from 'lucide-react'
import { useApp } from '../context'
import {
  SCENARIOS,
  BANKS,
  bank,
  LABEL,
  clock,
  formatN,
  toolsList,
  type Risk,
  type CaseStatus,
} from '../model/data'
import { history, sender, receiver, toolResult, getChecks } from '../model/screening'
import { transferRoute } from '../model/route'
import { caseId, complete, toolsDone, type Tx } from '../model/store'
import { Panel, Button, Badge, Empty, IconButton } from '../components/Common'
const toolIcons = [Waypoints, Network, Database, FileSearch, Fingerprint, MapPin, FileText]
export function MoneyFlow({ tx }: { tx: Tx }) {
  const { l, t, lang, show } = useApp(),
    h = useMemo(() => history(tx), [tx.id, tx.amount, tx.started, tx.from, tx.to, tx.scenario])
  const { initialNodes, edges } = useMemo(() => {
    const accts = [
      ...new Set([...h.flatMap((e) => [e.source, e.target]), sender(tx), receiver(tx)]),
    ]
    const groups = [...new Set(accts.map((a) => a.split('-')[0]))]
    const nodes: Node[] = [],
      edges: Edge[] = []
    const split = tx.scenario === 'split'
    const placements: Record<string, { x: number; y: number }> = {}
    accts.forEach((a, i) => {
      placements[a] = split
        ? i === 0
          ? { x: 0, y: 120 }
          : { x: 255 + (i % 2) * 95, y: (i - 1) * 115 }
        : { x: i * 202, y: i % 2 ? 69 : 18 }
    })
    groups.forEach((g) => {
      const owned = accts.filter((a) => a.startsWith(g + '-')),
        bankId = BANKS.find((b) => b.id === g)!,
        p = placements[owned[0]]
      nodes.push({
        id: 'bank-' + g,
        position: { x: p.x, y: p.y - 50 },
        type: 'default',
        selectable: true,
        className: 'flow-bank',
        draggable: false,
        data: {
          label: (
            <span>
              <Landmark size={12} />
              {l(bankId.name)}
            </span>
          ),
        },
        sourcePosition: Position.Bottom,
        targetPosition: Position.Top,
      })
    })
    accts.forEach((a) => {
      const p = placements[a]
      nodes.push({
        id: a,
        position: p,
        type: 'default',
        className: 'flow-account',
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: (
            <span>
              <UserRound size={13} />
              {a}
              {a === receiver(tx) && tx.scenario === 'cross' && (
                <small>RPT-{tx.id.slice(-4)}</small>
              )}
            </span>
          ),
        },
      })
      edges.push({
        id: 'owns-' + a,
        source: 'bank-' + a.split('-')[0],
        target: a,
        style: { stroke: '#42606d', strokeDasharray: '2 3' },
        type: 'straight',
        selectable: false,
      })
    })
    const makeEdge = (
      id: string,
      source: string,
      target: string,
      amount: number,
      completed: boolean,
      color: string,
    ): Edge => ({
      id,
      source,
      target,
      type: 'default',
      label:
        (id === tx.id ? h.length + 1 : h.findIndex((leg) => leg.id === id) + 1) +
        ' · ' +
        formatN(amount, lang, 2) +
        ' JOD',
      labelStyle: { fill: color, fontSize: 12 },
      labelBgStyle: { fill: '#0c1a27' },
      labelBgPadding: [4, 3],
      style: { stroke: color, strokeWidth: 1.7, strokeDasharray: completed ? undefined : '5 5' },
      markerEnd: completed ? { type: MarkerType.ArrowClosed, color } : undefined,
      interactionWidth: 22,
    })
    h.forEach((e) => edges.push(makeEdge(e.id, e.source, e.target, e.amount, true, '#4cc6ae')))
    edges.push(
      makeEdge(
        tx.id,
        sender(tx),
        receiver(tx),
        tx.amount,
        tx.outcome === 'executed',
        tx.outcome === 'executed'
          ? '#4cc6ae'
          : tx.outcome === 'blocked'
            ? '#ed8190'
            : tx.outcome === 'pending'
              ? '#61cbe5'
              : '#e9b86b',
      ),
    )
    return { initialNodes: nodes, edges }
  }, [h, tx, lang])
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  useEffect(() => setNodes(initialNodes), [initialNodes, setNodes])
  return (
    <>
      <div className="flow-wrap" dir="ltr">
        <ReactFlow
          key={tx.id}
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          fitView
          fitViewOptions={{ padding: 0.18, maxZoom: 1.1 }}
          minZoom={0.18}
          maxZoom={2.5}
          nodesConnectable={false}
          edgesReconnectable={false}
          deleteKeyCode={null}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, n) => {
            if (n.id.startsWith('bank-'))
              show({ kind: 'bank', id: BANKS.find((b) => n.id === 'bank-' + b.id)!.id })
            else show({ kind: 'account', id: n.id, tx: tx.id })
          }}
          onEdgeClick={(_, e) => {
            if (e.id === tx.id) show({ kind: 'tx', id: tx.id })
            else {
              const leg = h.find((v) => v.id === e.id)
              if (leg) show({ kind: 'history', leg, tx: tx.id })
            }
          }}
        >
          <Background variant={BackgroundVariant.Dots} color="#315160" gap={16} />
          <FlowControls showInteractive={false} />
        </ReactFlow>
        <div className="flow-caption">
          <span>
            <i />
            {t('Executed', 'مُنفّذة')}
          </span>
          <span>
            <i />
            {t('Unexecuted attempt', 'محاولة غير منفّذة')}
          </span>
        </div>
      </div>
      <div className="evidence-ledger">
        <h3>{t('Payments in time order', 'الدفعات بحسب وقتها')}</h3>
        <p>
          {tx.scenario === 'rapid'
            ? t(
                'The onward request followed the incoming credit by ' +
                  transferRoute(tx).minutesSinceCredit +
                  ' minutes.',
                'جاء طلب التحويل بعد ' +
                  transferRoute(tx).minutesSinceCredit +
                  ' دقائق من الإيداع في حساب المُرسِل.',
              )
            : tx.scenario === 'split'
              ? t(
                  'The same account paid ' + h.length + ' different accounts before this request.',
                  'أرسل الحساب دفعات إلى ' + h.length + ' حسابات مختلفة قبل هذا الطلب.',
                )
              : t(
                  'Each numbered row opens the payment record shown on the graph.',
                  'يفتح كل صف سجل الدفعة التي تحمل رقمه في الرسم.',
                )}
        </p>
        {h.map((entry, i) => (
          <button key={entry.id} onClick={() => show({ kind: 'history', leg: entry, tx: tx.id })}>
            <span className="entry-no">{i + 1}</span>
            <span className="entry-path">
              <strong>
                {l(bank(entry.from).short)} {t('to', 'إلى')} {l(bank(entry.to).short)}
              </strong>
              <bdi>
                {clock(entry.time, lang, false)} · {entry.id}
              </bdi>
            </span>
            <span className="entry-value">
              <bdi>{formatN(entry.amount, lang, 2)} JOD</bdi>
              <small>{t('Executed', 'مُنفّذة')}</small>
            </span>
          </button>
        ))}
        <button
          className={'current-entry ' + tx.outcome}
          onClick={() => show({ kind: 'tx', id: tx.id })}
        >
          <span className="entry-no">{h.length + 1}</span>
          <span className="entry-path">
            <strong>
              {l(bank(tx.from).short)} {t('to', 'إلى')} {l(bank(tx.to).short)}
            </strong>
            <bdi>
              {clock(tx.started, lang, false)} · {tx.id}
            </bdi>
          </span>
          <span className="entry-value">
            <bdi>{formatN(tx.amount, lang, 2)} JOD</bdi>
            <small>{l(LABEL[tx.outcome])}</small>
          </span>
        </button>
      </div>
    </>
  )
}
export function Investigator({ tx }: { tx: Tx }) {
  const { state, dispatch, t, l, show, lang } = useApp(),
    sc = SCENARIOS[tx.scenario],
    pb = state.replay?.id === tx.id ? state.replay : null
  const sequence = sc.tools,
    done = pb ? sequence.slice(0, Math.max(0, pb.index - 1)) : toolsDone(tx),
    ready = pb ? pb.done : complete(tx, 'report'),
    playing = !!pb && !pb.done
  const selected = playing
    ? sequence[pb.index - 1]
    : tx.outcome === 'pending'
      ? sequence[done.length]
      : undefined
  const context = {
    case_id: caseId(tx),
    transfer_id: tx.id,
    scenario: tx.scenario,
    amount_jod: tx.amount,
    initial_risk: tx.assessment.score,
    policy: 'advisory_only',
  }
  return (
    <div className="investigator">
      <div className="invest-top">
        <span className="micro purple">
          <i />
          {t('SIMULATED AI WORKFLOW', 'سير عمل ذكاء اصطناعي محاكى')}
        </span>
        <span className="mono muted">
          {done.length} / {sequence.length}
        </span>
      </div>
      <div className="tool-visual" dir="ltr">
        <svg viewBox="0 0 360 158" aria-hidden="true">
          <defs>
            <pattern id="tool-grid" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle r=".8" fill="#364457" />
            </pattern>
          </defs>
          <rect width="360" height="158" fill="url(#tool-grid)" />
          {toolsList.map((name, i) => {
            const x = i < 4 ? 46 : 312,
              y = i < 4 ? 22 + i * 36 : 31 + (i - 4) * 48,
              active = done.includes(name) || selected === name
            const I = toolIcons[i]
            return (
              <g key={name} className={selected === name ? 'tool-running' : ''}>
                <title>{name}()</title>
                <path
                  d={'M180 80 Q ' + x + ' 80 ' + x + ' ' + y}
                  stroke={active ? '#9680cf' : '#293748'}
                  strokeDasharray={selected === name ? '3 4' : undefined}
                  fill="none"
                />
                <rect
                  x={x - 13}
                  y={y - 13}
                  width="26"
                  height="26"
                  rx="6"
                  fill={active ? '#2a2340' : '#15202d'}
                  stroke={active ? '#937fc1' : '#344152'}
                />
                <I
                  x={x - 7}
                  y={y - 7}
                  width="14"
                  height="14"
                  color={active ? '#c7a9f5' : '#748295'}
                />
              </g>
            )
          })}
          <circle cx="180" cy="78" r="36" stroke="#665788" fill="#151829" strokeDasharray="3 5" />
          <circle cx="180" cy="78" r="29" fill="#262039" stroke="#a38acb" />
          <Cpu x="166" y="64" width="28" height="28" color="#c5acf5" />
        </svg>
        <b>{t('LLM INVESTIGATOR', 'محقق نموذج اللغة')}</b>
      </div>
      <div className="inset">
        <div className="section-line">
          <h3>{t('Simulated Investigation Playback', 'إعادة تشغيل التحقيق المحاكى')}</h3>
        </div>
        <div className="button-row">
          <Button
            variant="primary"
            disabled={
              !playing &&
              (!complete(tx, 'report') || !!state.active || (!!state.replay && !state.replay.done))
            }
            onClick={() => dispatch(playing ? { type: 'toggle' } : { type: 'replay', id: tx.id })}
          >
            {playing && state.running ? <Pause size={14} /> : <Play size={14} />}
            {playing
              ? state.running
                ? t('Pause playback', 'إيقاف التشغيل مؤقتاً')
                : t('Resume playback', 'استئناف التشغيل')
              : t('Run Investigation Playback', 'تشغيل محاكاة التحقيق')}
          </Button>
          {playing && (
            <IconButton
              title={t('Step forward', 'خطوة للأمام')}
              onClick={() => dispatch({ type: 'step' })}
            >
              <StepForward size={15} />
            </IconButton>
          )}
        </div>
        <details className="log">
          <summary>
            <Braces size={14} />
            {t('Case context JSON', 'سياق القضية JSON')}
          </summary>
          <pre dir="ltr">{JSON.stringify(context, null, 2)}</pre>
        </details>
        <h4>{t('Tool calls & evidence', 'استدعاءات الأدوات والأدلة')}</h4>
        {toolsList.map((tool) => {
          const readyTool = done.includes(tool)
          return (
            <details key={tool} className={'log ' + (readyTool ? 'finished' : '')}>
              <summary>
                <span
                  className={'tool-dot ' + (readyTool ? 'done' : tool === selected ? 'active' : '')}
                />
                <code>{tool}()</code>
                <span className="log-state">
                  {readyTool ? '✓' : tool === selected ? '…' : !sequence.includes(tool) ? '—' : '○'}
                </span>
              </summary>
              {readyTool ? (
                <>
                  <pre dir="ltr">{JSON.stringify(toolResult(tool, tx), null, 2)}</pre>
                  <button
                    className="text-btn"
                    onClick={() => show({ kind: 'evidence', tx: tx.id, tool })}
                  >
                    {t('Inspect evidence', 'فحص الدليل')}
                    <ExternalLink size={12} />
                  </button>
                </>
              ) : (
                <p>
                  {!sequence.includes(tool)
                    ? t(
                        'This scenario does not select this tool.',
                        'لا يستخدم هذا السيناريو هذه الأداة.',
                      )
                    : t('Awaiting simulated tool response.', 'بانتظار استجابة الأداة المحاكاة.')}
                </p>
              )}
            </details>
          )
        })}
        {ready && (
          <details className="report" open key={tx.id + '-' + String(pb?.done)}>
            <summary>
              <FileText size={16} />
              {t('Advisory investigation report', 'تقرير التحقيق الاستشاري')}
            </summary>
            {[
              [t('Executive summary', 'الملخص التنفيذي'), l(sc.finding)],
              [
                t('Key findings', 'النتائج الأساسية'),
                getChecks(tx)
                  .filter((c) => c.status === 'flagged')
                  .map((c) => l(c.name))
                  .join(' · '),
              ],
              [
                t('Transaction timeline', 'التسلسل الزمني'),
                history(tx)
                  .map((h) => clock(h.time, lang) + ' ' + h.id)
                  .join(' → ') +
                  ' → ' +
                  tx.id,
              ],
              [
                t('Linked accounts', 'الحسابات المرتبطة'),
                [...new Set(history(tx).flatMap((h) => [h.source, h.target]))].join(' · '),
              ],
              [
                t('Verified fraud reports', 'بلاغات الاحتيال الموثقة'),
                tx.scenario === 'cross'
                  ? 'RPT-' + tx.id.slice(-4)
                  : t('No matching report in this fixture.', 'لا يوجد بلاغ مطابق في العينة.'),
              ],
              [
                t('Unverified indicators', 'المؤشرات غير المؤكدة'),
                t(
                  'Intent and account control remain unverified.',
                  'تبقى النية والسيطرة على الحساب غير مؤكدتين.',
                ),
              ],
              [t('Alternative explanation', 'تفسير بديل'), l(sc.alternative)],
              [t('Missing evidence', 'الأدلة الناقصة'), l(sc.missing)],
              [t('Suggested analyst action', 'إجراء المحلل المقترح'), l(sc.action)],
            ].map(([title, body]) => (
              <section key={title}>
                <h4>{title}</h4>
                <p>{body}</p>
              </section>
            ))}
          </details>
        )}
      </div>
    </div>
  )
}
export function InvestigationLab() {
  const { state, t, l, focus, select, show } = useApp(),
    [bf, B] = useState('all'),
    [rf, R] = useState('all'),
    [sf, S] = useState('all')
  const all = state.txs.filter((x) => x.caseStatus),
    list = all.filter(
      (x) =>
        (bf === 'all' || x.from === bf || x.to === bf) &&
        (rf === 'all' || x.assessment.risk === rf) &&
        (sf === 'all' || x.caseStatus === sf),
    ),
    chosen = list.find((x) => x.id === focus.id) ?? list[0]
  return (
    <div className="lab-layout">
      <Panel
        title={t('Case queue', 'قائمة القضايا')}
        icon={<ListChecks size={16} />}
        action={<span className="count-pill">{list.length}</span>}
      >
        <div className="filters vertical">
          <select
            aria-label={t('Filter by bank', 'تصفية حسب البنك')}
            value={bf}
            onChange={(e) => B(e.target.value)}
          >
            <option value="all">{t('All banks', 'جميع البنوك')}</option>
            {BANKS.map((b) => (
              <option key={b.id} value={b.id}>
                {l(b.name)}
              </option>
            ))}
          </select>
          <select
            aria-label={t('Risk filter', 'تصفية المخاطر')}
            value={rf}
            onChange={(e) => R(e.target.value)}
          >
            <option value="all">{t('All risk levels', 'جميع مستويات المخاطر')}</option>
            {(['elevated', 'high', 'critical'] as Risk[]).map((k) => (
              <option key={k} value={k}>
                {l(LABEL[k])}
              </option>
            ))}
          </select>
          <select
            aria-label={t('Case status', 'حالة القضية')}
            value={sf}
            onChange={(e) => S(e.target.value)}
          >
            <option value="all">{t('All case statuses', 'جميع الحالات')}</option>
            {(['open', 'review', 'resolved'] as CaseStatus[]).map((k) => (
              <option key={k} value={k}>
                {l(LABEL[k])}
              </option>
            ))}
          </select>
        </div>
        <div className="case-queue">
          {list.map((x) => (
            <button
              key={x.id}
              className={chosen?.id === x.id ? 'selected' : ''}
              onClick={() => select(x.id)}
            >
              <span className="mono">{caseId(x)}</span>
              <b>{l(SCENARIOS[x.scenario].name)}</b>
              <Badge value={x.assessment.risk} />
            </button>
          ))}
        </div>
      </Panel>
      {chosen ? (
        <>
          <div className="stack">
            <Panel title={t('Money flow graph', 'رسم حركة الأموال')} icon={<Waypoints size={16} />}>
              <MoneyFlow tx={chosen} />
            </Panel>
            <Panel title={caseId(chosen)} action={<Badge value={chosen.caseStatus!} />}>
              <div className="inset">
                <h3>{l(SCENARIOS[chosen.scenario].name)}</h3>
                <p className="muted">
                  {l(bank(chosen.from).name)} → {l(bank(chosen.to).name)}
                </p>
                <p className="money">{formatN(chosen.amount)} JOD</p>
                <Button onClick={() => show({ kind: 'case', id: chosen.id })}>
                  {t('Open case file', 'فتح ملف القضية')}
                </Button>
              </div>
            </Panel>
          </div>
          <Panel title={t('Investigator console', 'وحدة المحقق')} icon={<Cpu size={16} />}>
            <Investigator tx={chosen} />
          </Panel>
        </>
      ) : (
        <Empty text={t('No cases match these filters.', 'لا توجد قضايا مطابقة للتصفية.')} />
      )}
    </div>
  )
}
