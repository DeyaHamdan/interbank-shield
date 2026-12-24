import { useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls as FlowControls,
  MarkerType,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Siren,
  Snowflake,
  CircleCheck,
  ShieldBan,
  Landmark,
  ListFilter,
  Radio,
  Workflow,
  CircleDollarSign,
  Users,
  Layers3,
} from 'lucide-react'
import { useApp } from '../context'
import {
  BANKS,
  LABEL,
  bank,
  formatN,
  type Local,
  type Risk,
} from '../model/data'
import { FRAUD_NET, NET_ROLES, TYPOLOGIES } from '../model/crime'
import { scenarioInput } from '../model/store'
import { Badge, Button, Panel } from '../components/Common'

const roleOrder: { role: keyof typeof NET_ROLES; x: number; y: number }[] = [
  { role: 'victim', x: 0, y: 40 },
  { role: 'mule', x: 300, y: 10 },
  { role: 'hub', x: 620, y: 210 },
  { role: 'cashout', x: 910, y: 120 },
]
export function FraudNetworks() {
  const { state, t, l, lang, dispatch, setInput, show } = useApp(),
    [sel, setSel] = useState('HRZ-6602')
  const frozen = state.disrupted.includes(FRAUD_NET.id)
  const { nodes, edges } = useMemo(() => {
    const counts: Record<string, number> = {}
    FRAUD_NET.nodes.forEach((n) => (counts[n.role] = 0))
    const pos = new Map<string, { x: number; y: number }>()
    FRAUD_NET.nodes.forEach((n) => {
      const anchor = roleOrder.find((r) => r.role === n.role)!,
        i = counts[n.role]++
      pos.set(n.id, {
        x: anchor.x,
        y: n.role === 'hub' ? anchor.y : anchor.y + i * (n.role === 'victim' ? 92 : 112),
      })
    })
    const nodes: Node[] = FRAUD_NET.nodes.map((n) => ({
      id: n.id,
      position: pos.get(n.id)!,
      draggable: false,
      connectable: false,
      className:
        'net-node role-' + n.role + (n.watch ? ' watch' : '') + (frozen ? ' frozen' : ''),
      data: {
        label: (
          <>
            <b>{l(n.label)}</b>
            <small>{l(bank(n.bank).short)}</small>
          </>
        ),
      },
    }))
    const palette: Record<string, string> = {
      victim: '#73adff',
      mule: '#edb55e',
      hub: '#f07383',
      cashout: '#ad99f5',
    }
    const edges: Edge[] = FRAUD_NET.edges.map((e) => ({
      id: e.id,
      source: e.from,
      target: e.to,
      label: formatN(e.amount, lang, 0) + ' JOD',
      className: frozen ? 'net-edge frozen' : 'net-edge',
      animated: !frozen,
      style: {
        stroke: palette[FRAUD_NET.nodes.find((n) => n.id === e.to)!.role] + (frozen ? '55' : 'cc'),
        strokeWidth: 1.6 + Math.min(2.6, e.amount / 2600),
      },
      labelStyle: { fill: '#c8d6e2', fontSize: 10, fontFamily: 'inherit' },
      labelBgStyle: { fill: '#0b1723', fillOpacity: 0.9 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: '#c8d6e2' },
    }))
    return { nodes, edges }
  }, [frozen, lang, l])
  const node = FRAUD_NET.nodes.find((n) => n.id === sel),
    inflow = FRAUD_NET.edges.filter((e) => e.to === sel),
    outflow = FRAUD_NET.edges.filter((e) => e.from === sel),
    volume = FRAUD_NET.edges.reduce((s, e) => s + e.amount, 0),
    blocked = state.txs.filter((x) => x.outcome === 'blocked'),
    blockedVolume = blocked.reduce((s, x) => s + x.amount, 0),
    activeMules = state.watchlist.filter((w) => w.type === 'account' && w.active).length
  const kpis = [
    {
      icon: Siren,
      c: '#f07383',
      label: t('Networks detected', 'شبكات احتيال مرصودة'),
      v: t('3 · 1 active', '3 · واحدة نشطة'),
    },
    {
      icon: Users,
      c: '#edb55e',
      label: t('Mule accounts flagged', 'حسابات وسيطة مُبلّغ عنها'),
      v: formatN(activeMules + 5, lang),
    },
    {
      icon: CircleDollarSign,
      c: '#4cdbc5',
      label: t('Blocked volume', 'الحجم المحظور'),
      v: formatN(blockedVolume, lang, 0) + ' JOD',
    },
    {
      icon: ShieldBan,
      c: '#ad99f5',
      label: t('Networks disrupted', 'شبكات عُطّلت'),
      v: formatN(state.disrupted.length, lang),
    },
  ]
  return (
    <div className="stack">
      <div className="kpi-grid crime-kpis">
        {kpis.map(({ icon: I, c, label, v }) => (
          <section className="kpi" key={label}>
            <div className="kpi-label">
              <span style={{ color: c, background: c + '14' }}>
                <I size={17} />
              </span>
              {label}
            </div>
            <div className="kpi-body">
              <strong>{v}</strong>
            </div>
          </section>
        ))}
      </div>
      <div className="typo-grid">
        {TYPOLOGIES.map((tp) => {
          const count = state.txs.filter((x) => x.scenario === tp.scenario).length
          return (
            <button
              className="typo-card"
              key={tp.id}
              onClick={() => {
                setInput(scenarioInput(tp.scenario))
                show({ kind: 'controls' })
              }}
              title={t('Load this scenario into the simulator', 'تحميل هذا النمط في المحاكاة')}
            >
              <div className="typo-top">
                <Badge value={tp.severity as Risk} />
                <span className="count-pill">{formatN(count, lang)}</span>
              </div>
              <h3>{l(tp.name)}</h3>
              <p>{l(tp.desc)}</p>
              <span className="typo-foot">
                {t('Simulate this pattern', 'محاكاة هذا النمط')}
                <Workflow size={13} />
              </span>
            </button>
          )
        })}
      </div>
      <div className="net-layout">
        <Panel
          className="net-panel"
          title={
            <>
              <Radio size={16} />
              {t('Active network', 'الشبكة النشطة')} · {FRAUD_NET.id}
            </>
          }
          action={
            <span className={'net-status ' + (frozen ? 'frozen' : 'live')}>
              <i />
              {frozen ? t('Disrupted', 'معطّلة') : t('Live · under surveillance', 'نشطة · تحت المراقبة')}
            </span>
          }
        >
          {frozen && (
            <div className="freeze-banner">
              <Snowflake size={15} />
              {t(
                'Disruption order executed: all network accounts restricted across the six banks, victim banks notified, and an STR package prepared for the Financial Intelligence Unit.',
                'نُفذ أمر التعطيل: قُيّدت جميع حسابات الشبكة في البنوك الستة، وأُخطرت بنوك الضحايا، وأُعدّت حزمة بلاغات معاملات مشبوهة لوحدة التحريات المالية.',
              )}
            </div>
          )}
          <div className="flow-wrap net-flow" dir="ltr">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              fitView
              fitViewOptions={{ padding: 0.15, maxZoom: 1.05 }}
              minZoom={0.2}
              maxZoom={2.4}
              nodesConnectable={false}
              edgesReconnectable={false}
              deleteKeyCode={null}
              proOptions={{ hideAttribution: true }}
              onNodeClick={(_, n) => setSel(n.id)}
            >
              <Background variant={BackgroundVariant.Dots} color="#315160" gap={16} />
              <FlowControls showInteractive={false} />
            </ReactFlow>
          </div>
          <div className="net-legend">
            {(Object.keys(NET_ROLES) as (keyof typeof NET_ROLES)[]).map((r) => (
              <span key={r}>
                <i style={{ background: NET_ROLES[r].color }} />
                {l(NET_ROLES[r].label)}
              </span>
            ))}
            <span className="muted">
              {t('Total routed volume', 'إجمالي الحجم الموجّه')} ·{' '}
              <b dir="ltr">{formatN(volume, lang, 0)} JOD</b>
            </span>
          </div>
        </Panel>
        <div className="stack net-side">
          <Panel
            title={t('Node dossier', 'ملف العقدة')}
            icon={<Landmark size={16} />}
            action={node?.watch ? <span className="micro purple">WL</span> : null}
          >
            {node && (
              <div className="stack">
                <div>
                  <div className="eyeline">{l(NET_ROLES[node.role].label)}</div>
                  <h3 className="mono">{node.id}</h3>
                  <div className="button-row">
                    <Badge value={node.risk} />
                    {node.watch && <span className="micro purple">{t('WATCHLIST', 'قائمة المراقبة')}</span>}
                  </div>
                </div>
                <p className="muted">{l(node.detail)}</p>
                <div>
                  <h4 className="sub-head">{t('Inbound flows', 'التدفقات الواردة')}</h4>
                  {inflow.length ? (
                    inflow.map((e) => (
                      <button className="flow-line" key={e.id} onClick={() => setSel(e.from)}>
                        <span>{e.from}</span>
                        <b dir="ltr">{formatN(e.amount, lang, 0)} JOD</b>
                      </button>
                    ))
                  ) : (
                    <p className="muted small">{t('None recorded.', 'لا يوجد.')}</p>
                  )}
                  <h4 className="sub-head">{t('Outbound flows', 'التدفقات الصادرة')}</h4>
                  {outflow.length ? (
                    outflow.map((e) => (
                      <button className="flow-line" key={e.id} onClick={() => setSel(e.to)}>
                        <span>{e.to}</span>
                        <b dir="ltr">{formatN(e.amount, lang, 0)} JOD</b>
                      </button>
                    ))
                  ) : (
                    <p className="muted small">{t('None recorded.', 'لا يوجد.')}</p>
                  )}
                </div>
              </div>
            )}
          </Panel>
          <Panel title={t('Enforcement', 'إجراءات الإيقاف')} icon={<ShieldBan size={16} />}>
            <div className="stack">
              <p className="muted">
                {t(
                  'Issue a joint disruption order through the central bank: freeze every account in the network, notify the victims’ banks, and prepare suspicious-transaction reports for the FIU.',
                  'أصدر أمر تعطيل مشترك عبر البنك المركزي: جمّد كل حسابات الشبكة، وأخطِر بنوك الضحايا، وأعدّ بلاغات معاملات مشبوهة لوحدة التحريات المالية.',
                )}
              </p>
              <Button
                variant={frozen ? 'ghost' : 'danger'}
                disabled={frozen}
                onClick={() => dispatch({ type: 'disrupt', id: FRAUD_NET.id })}
              >
                {frozen ? <CircleCheck size={15} /> : <Snowflake size={15} />}
                {frozen ? t('Network disrupted', 'تم تعطيل الشبكة') : t('Disrupt network NET-07', 'تعطيل الشبكة NET-07')}
              </Button>
              {frozen && (
                <p className="ok-note">
                  <CircleCheck size={14} />
                  {t('Recorded in the audit timeline.', 'سُجّل الإجراء في سجل التدقيق.')}
                </p>
              )}
            </div>
          </Panel>
        </div>
      </div>
      <Panel
        title={t('Blocked scam transfers', 'حوالات النصب المحظورة')}
        icon={<ListFilter size={16} />}
        action={<span className="count-pill">{blocked.length}</span>}
      >
        {blocked.length ? (
          <div className="blocked-list">
            {blocked.slice(0, 6).map((x) => (
              <button className="flow-line" key={x.id} onClick={() => show({ kind: 'case', id: x.id })}>
                <span className="mono">{x.id}</span>
                <span>
                  {l(bank(x.from).short)} → {l(bank(x.to).short)}
                </span>
                <b dir="ltr">{formatN(x.amount, lang, 2)} JOD</b>
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">{t('No blocked transfers in this session.', 'لا توجد حوالات محظورة في هذه الجلسة.')}</p>
        )}
      </Panel>
    </div>
  )
}
