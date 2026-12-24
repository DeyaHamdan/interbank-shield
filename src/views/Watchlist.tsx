import { useState } from 'react'
import { ListChecks, Plus, Ban, RotateCcw, Phone, Laptop, Building2, UserRound } from 'lucide-react'
import { useApp } from '../context'
import { date, formatN } from '../model/data'
import {
  WATCH_SOURCE,
  WATCH_TYPE,
  watchMatchCount,
  type WatchSource,
  type WatchType,
} from '../model/crime'
import { Panel, Button } from '../components/Common'
const typeIcons: Record<WatchType, typeof Phone> = {
  account: Building2,
  phone: Phone,
  device: Laptop,
  entity: UserRound,
}
export function Watchlist() {
  const { state, dispatch, t, l, lang } = useApp(),
    [value, setValue] = useState(''),
    [typeKey, setTypeKey] = useState<WatchType>('account'),
    [source, setSource] = useState<WatchSource>('bank'),
    [added, setAdded] = useState(false)
  const entries = state.watchlist,
    active = entries.filter((w) => w.active),
    matches = entries.reduce((s, w) => s + watchMatchCount(w), 0),
    blockedAttempts = state.txs.filter(
      (x) => x.outcome === 'blocked' && (x.scenario === 'scam' || x.scenario === 'cross'),
    ).length
  const chips: { label: string; v: string; c: string }[] = [
    { label: t('Total entries', 'إجمالي الإدخالات'), v: formatN(entries.length, lang), c: '#73adff' },
    { label: t('Active', 'نشطة'), v: formatN(active.length, lang), c: '#4cdbc5' },
    { label: t('Suspended', 'معلّقة'), v: formatN(entries.length - active.length, lang), c: '#edb55e' },
    { label: t('Matches this week', 'مطابقات هذا الأسبوع'), v: formatN(matches, lang), c: '#ad99f5' },
    { label: t('Attempts blocked', 'محاولات محظورة'), v: formatN(blockedAttempts, lang), c: '#f07383' },
  ]
  return (
    <div className="stack">
      <div className="kpi-grid crime-kpis">
        {chips.map(({ label, v, c }) => (
          <section className="kpi" key={label}>
            <div className="kpi-label">
              <span style={{ color: c, background: c + '14' }}>
                <ListChecks size={16} />
              </span>
              {label}
            </div>
            <div className="kpi-body">
              <strong>{v}</strong>
            </div>
          </section>
        ))}
      </div>
      <Panel
        title={t('National fraud watchlist', 'قائمة الاحتيال الوطنية')}
        icon={<ListChecks size={16} />}
        action={
          <span className="count-pill">
            {formatN(active.length, lang)} / {formatN(entries.length, lang)}
          </span>
        }
      >
        <p className="muted watch-intro">
          {t(
            'Shared by the central bank with all participating institutions. Active entries feed the Layer-1 screening engine; every match, activation, and suspension is written to the audit timeline.',
            'تشاركها البنوك المشاركة عبر البنك المركزي. تغذّي الإدخالات النشطة محرك فحص الطبقة الأولى، ويُدوَّن كل تطابق وتفعيل وتعليق في سجل التدقيق.',
          )}
        </p>
        <div className="table-scroll">
          <table className="watch-table">
            <thead>
              <tr>
                {[
                  t('Entry', 'الإدخال'),
                  t('Type', 'النوع'),
                  t('Value', 'القيمة'),
                  t('Source', 'المصدر'),
                  t('Added', 'أُضيف'),
                  t('Matches', 'مطابقات'),
                  t('Status', 'الحالة'),
                  '',
                ].map((v, i) => (
                  <th key={i}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((w) => {
                const I = typeIcons[w.type]
                return (
                  <tr key={w.id}>
                    <td className="watch-first">
                      <span className="mono table-id-flat">{w.id}</span>
                      <small className="cell-sub">{l(w.note)}</small>
                    </td>
                    <td>
                      <span className="watch-type">
                        <I size={13} />
                        {l(WATCH_TYPE[w.type])}
                      </span>
                    </td>
                    <td className="mono">{w.value}</td>
                    <td>{l(WATCH_SOURCE[w.source])}</td>
                    <td className="mono muted">{date(w.added, lang)}</td>
                    <td className="number">{formatN(watchMatchCount(w), lang)}</td>
                    <td>
                      <span className={'watch-state ' + (w.active ? 'on' : 'off')}>
                        <i />
                        {w.active ? t('Active', 'نشط') : t('Suspended', 'معلّق')}
                      </span>
                    </td>
                    <td>
                      <Button
                        variant={w.active ? 'ghost' : 'primary'}
                        className="watch-toggle"
                        onClick={() => dispatch({ type: 'watchToggle', id: w.id })}
                      >
                        {w.active ? <Ban size={13} /> : <RotateCcw size={13} />}
                        {w.active ? t('Suspend', 'تعليق') : t('Reactivate', 'إعادة تفعيل')}
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={t('Add entry', 'إضافة إدخال')} icon={<Plus size={16} />}>
        <form
          className="watch-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!value.trim()) return
            dispatch({ type: 'watchAdd', value, typeKey, source })
            setValue('')
            setAdded(true)
            window.setTimeout(() => setAdded(false), 2600)
          }}
        >
          <label>
            {t('Indicator type', 'نوع المؤشر')}
            <select value={typeKey} onChange={(e) => setTypeKey(e.target.value as WatchType)}>
              {(Object.keys(WATCH_TYPE) as WatchType[]).map((k) => (
                <option key={k} value={k}>
                  {l(WATCH_TYPE[k])}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Source', 'المصدر')}
            <select value={source} onChange={(e) => setSource(e.target.value as WatchSource)}>
              {(Object.keys(WATCH_SOURCE) as WatchSource[]).map((k) => (
                <option key={k} value={k}>
                  {l(WATCH_SOURCE[k])}
                </option>
              ))}
            </select>
          </label>
          <label className="grow">
            {t('Value', 'القيمة')}
            <input
              value={value}
              maxLength={60}
              onChange={(e) => setValue(e.target.value)}
              placeholder={t(
                'Account number, phone, device fingerprint, or entity name…',
                'رقم حساب أو هاتف أو بصمة جهاز أو اسم كيان…',
              )}
            />
          </label>
          <Button variant="primary" type="submit" disabled={!value.trim()}>
            <Plus size={14} />
            {t('Add to watchlist', 'إضافة إلى القائمة')}
          </Button>
          {added && (
            <p role="status" className="ok-note">
              {t('Entry added and broadcast to all participating banks.', 'أُضيف الإدخال وبُثّ إلى جميع البنوك المشاركة.')}
            </p>
          )}
        </form>
      </Panel>
    </div>
  )
}
