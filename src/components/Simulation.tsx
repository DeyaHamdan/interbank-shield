import { useState } from 'react'
import { Play, Pause, StepForward, RotateCcw, Check } from 'lucide-react'
import { useApp } from '../context'
import { BANKS, SCENARIOS, formatN, type BankId, type ScenarioId } from '../model/data'
import { balance, scenarioInput, type Tx } from '../model/store'
import { Button, IconButton } from './Common'
export function ResetButton({ small = false }: { small?: boolean }) {
  const { dispatch, t, select } = useApp(),
    [confirm, setConfirm] = useState(false)
  return confirm ? (
    <span className="reset-confirm">
      <Button
        variant="danger"
        onClick={() => {
          dispatch({ type: 'reset' })
          select('')
          setConfirm(false)
        }}
      >
        {t('Reset session?', 'إعادة ضبط الجلسة؟')}
      </Button>
      <Button variant="ghost" onClick={() => setConfirm(false)}>
        {t('Cancel', 'إلغاء')}
      </Button>
    </span>
  ) : small ? (
    <IconButton
      title={t('Reset simulation', 'إعادة ضبط المحاكاة')}
      onClick={() => setConfirm(true)}
    >
      <RotateCcw size={15} />
    </IconButton>
  ) : (
    <Button onClick={() => setConfirm(true)}>
      <RotateCcw size={14} />
      {t('Reset', 'إعادة ضبط')}
    </Button>
  )
}
export function Progress({ tx }: { tx: Tx }) {
  const { t } = useApp()
  const stages = [
    { kind: 'init', label: t('Initiated', 'بدأت') },
    { kind: 'check', label: t('Layer 1 screening', 'فحص الطبقة الأولى') },
    { kind: 'risk', label: t('Risk assessment', 'تقييم المخاطر') },
    ...(tx.assessment.investigate
      ? [{ kind: 'case', label: t('Layer 2 investigation', 'تحقيق الطبقة الثانية') }]
      : []),
    { kind: 'policy', label: t('Bank review', 'مراجعة البنك') },
    { kind: 'outcome', label: t('Final outcome', 'النتيجة النهائية') },
  ]
  const index =
    stages.map((st) => tx.phase.findIndex((p) => p.kind === st.kind)).filter((i) => i <= tx.step)
      .length - 1
  return (
    <ol className="progress-track">
      {stages.map((st, i) => (
        <li className={i < index ? 'done' : i === index ? 'current' : ''} key={st.kind}>
          <span>{i < index ? <Check size={12} /> : i + 1}</span>
          {st.label}
        </li>
      ))}
    </ol>
  )
}
export function Controls() {
  const { state: s, dispatch, input, setInput, t, l, lang, select } = useApp()
  const [error, setError] = useState('')
  const busy = !!s.active || (!!s.replay && !s.replay.done)
  const start = () => {
    if (
      !Number.isFinite(input.amount) ||
      input.amount < 0.01 ||
      input.amount > balance(s.txs, input.from) ||
      Math.abs(input.amount * 100 - Math.round(input.amount * 100)) > 0.0001
    ) {
      setError(
        t(
          'Enter a positive amount within the available balance, with up to two decimals.',
          'أدخل مبلغاً موجباً ضمن الرصيد المتاح، بمنزلتين عشريتين كحد أقصى.',
        ),
      )
      return
    }
    setError('')
    select('TX-' + s.next)
    dispatch({ type: 'start', input })
  }
  const changeBank = (key: 'from' | 'to', v: BankId) => {
    const other = key === 'from' ? 'to' : 'from'
    setInput({ ...input, [key]: v, [other]: v === input[other] ? input[key] : input[other] })
  }
  return (
    <div className="control-body">
      <fieldset disabled={busy}>
        <label>
          {t('Demo scenario', 'سيناريو العرض')}
          <select
            value={input.scenario}
            onChange={(e) => {
              setInput(scenarioInput(e.target.value as ScenarioId))
              setError('')
            }}
          >
            {Object.entries(SCENARIOS).map(([id, sc]) => (
              <option key={id} value={id}>
                {l(sc.name)}
              </option>
            ))}
          </select>
        </label>
        <div className="field-grid">
          {(['from', 'to'] as const).map((key) => (
            <label key={key}>
              {key === 'from'
                ? t('Sending bank', 'البنك المرسل')
                : t('Receiving bank', 'البنك المستلم')}
              <select
                value={input[key]}
                onChange={(e) => changeBank(key, e.target.value as BankId)}
              >
                {BANKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {l(b.name)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <label>
          {t('Transfer amount', 'مبلغ الحوالة')}
          <span className="amount-input">
            <input
              type="number"
              min=".01"
              step=".01"
              value={Number.isFinite(input.amount) ? input.amount : ''}
              onChange={(e) =>
                setInput({ ...input, amount: e.target.value === '' ? NaN : e.target.valueAsNumber })
              }
            />
            <b>JOD</b>
          </span>
        </label>
        <small className="muted">
          {t('Available balance', 'الرصيد المتاح')} · {formatN(balance(s.txs, input.from), lang, 2)}{' '}
          JOD
        </small>
      </fieldset>
      {(error || s.error) && (
        <p role="alert" className="error">
          {error || t('Check the amount and available funds.', 'تحقق من المبلغ والرصيد المتاح.')}
        </p>
      )}
      <div className="speed-row">
        <span>{t('Playback speed', 'سرعة التشغيل')}</span>
        <div className="segmented" dir="ltr">
          {[0.5, 1, 2].map((sp) => (
            <button
              className={s.speed === sp ? 'selected' : ''}
              key={sp}
              onClick={() => dispatch({ type: 'speed', speed: sp })}
            >
              {sp}×
            </button>
          ))}
        </div>
      </div>
      <div className="button-row">
        <Button
          variant="primary"
          className="grow"
          onClick={() => (busy ? dispatch({ type: 'toggle' }) : start())}
        >
          {s.running ? <Pause size={15} /> : <Play size={15} />}
          {busy
            ? s.running
              ? t('Pause', 'إيقاف مؤقت')
              : t('Resume', 'استئناف')
            : t('Initiate simulated transfer', 'بدء حوالة تجريبية')}
        </Button>
        <IconButton
          disabled={!busy}
          title={t('Step forward', 'خطوة للأمام')}
          onClick={() => dispatch({ type: 'step' })}
        >
          <StepForward size={16} />
        </IconButton>
        <ResetButton small />
      </div>
    </div>
  )
}
