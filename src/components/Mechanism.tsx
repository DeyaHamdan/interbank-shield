import { useState } from 'react'
import { ChevronDown, Route } from 'lucide-react'
import { useApp } from '../context'
import { bank, formatN, LABEL, SCENARIOS } from '../model/data'
import { getChecks, receiver, sender } from '../model/screening'
import { transferRoute } from '../model/route'
import { complete, checked, toolsDone, type Tx } from '../model/store'
import { BankModel, EvidenceModel, GatewayModel, PolicyModel } from './Models'
import { Panel } from './Common'

export function Mechanism({ tx }: { tx: Tx }) {
  const { t, l, lang } = useApp()
  const [picked, setPicked] = useState<number | null>(null)
  const riskReady = complete(tx, 'risk'),
    reported = complete(tx, 'report'),
    policy = complete(tx, 'policy')
  const skipped = riskReady && !tx.assessment.investigate,
    final = tx.outcome !== 'pending'
  const stage = final
    ? tx.outcome === 'executed'
      ? 4
      : 3
    : policy || reported || skipped
      ? 3
      : riskReady
        ? 2
        : tx.step === 0
          ? 0
          : 1
  const index = picked ?? stage,
    total = getChecks(tx).length,
    amount = formatN(tx.amount, lang, 2)
  const waiting = t('Waiting', 'بالانتظار')
  const steps = [
    {
      title: t('Sending bank', 'البنك المُرسِل'),
      state: t('Submitted', 'أُرسل الطلب'),
      done: true,
      model: <BankModel variant={1} />,
      value: l(bank(tx.from).name),
      detail: t(
        'Account ' + sender(tx) + ' submitted a transfer request for ' + amount + ' JOD.',
        'أرسل الحساب ' + sender(tx) + ' طلب تحويل بقيمة ' + amount + ' دينار.',
      ),
    },
    {
      title: t('Rule checks', 'فحص القواعد'),
      state: checked(tx) + ' / ' + total,
      done: riskReady,
      model: <GatewayModel />,
      value: t('Checks completed', 'الفحوصات المكتملة') + ' · ' + checked(tx) + ' / ' + total,
      detail: riskReady
        ? t(
            'Initial risk score ' + tx.assessment.score + '/100. An investigation opens at 35.',
            'درجة المخاطر الأولية ' + tx.assessment.score + '/100. يُفتح تحقيق عند بلوغ 35 نقطة.',
          )
        : t(
            'The gateway tests transfer rules and account behavior before scoring the request.',
            'تتحقق البوابة من قواعد الحوالة وسلوك الحساب قبل احتساب درجة المخاطر.',
          ),
    },
    {
      title: t('Investigation', 'التحقيق'),
      state: skipped
        ? t('Skipped', 'تم التجاوز')
        : reported
          ? t('Report ready', 'التقرير جاهز')
          : complete(tx, 'case')
            ? t('Collecting records', 'جارٍ جمع الأدلة')
            : waiting,
      done: reported,
      model: <EvidenceModel />,
      value: skipped
        ? t('Routine request', 'طلب اعتيادي')
        : reported
          ? t('Advisory report issued', 'صدر تقرير التحقيق')
          : t('Evidence collection', 'جمع الأدلة'),
      detail: skipped
        ? t(
            'The initial score is below 35. The request proceeds directly to bank policy.',
            'درجة المخاطر أقل من 35. ينتقل الطلب مباشرة إلى سياسة البنك.',
          )
        : reported
          ? l(SCENARIOS[tx.scenario].finding)
          : complete(tx, 'case')
            ? t(
                toolsDone(tx).length +
                  ' evidence queries completed. The report will go to the bank.',
                'اكتمل ' + toolsDone(tx).length + ' من استعلامات الأدلة. سيُرفع التقرير إلى البنك.',
              )
            : t(
                'If the score reaches 35, the investigator gathers records and sends an advisory report to the bank.',
                'إذا بلغت الدرجة 35 نقطة، يجمع المحقق السجلات ويرسل توصيته إلى البنك.',
              ),
    },
    {
      title: t('Bank decision', 'قرار البنك'),
      state: policy ? l(LABEL[tx.assessment.decision]) : waiting,
      done: policy,
      model: <PolicyModel open={tx.outcome === 'executed'} />,
      value: policy
        ? t('Initial policy decision', 'قرار السياسة الأولي') +
          ' · ' +
          l(LABEL[tx.assessment.decision])
        : t('Awaiting bank policy', 'بانتظار قرار البنك'),
      detail:
        policy && final && tx.outcome !== tx.assessment.decision
          ? t('After analyst review, the current outcome is ', 'بعد مراجعة المحلل أصبحت الحوالة ') +
            l(LABEL[tx.outcome]) +
            '.'
          : t(
              'Bank policy applies the decision. A held transfer can be released or rejected during analyst review.',
              'تطبّق سياسة البنك القرار. ويمكن للمحلل الإفراج عن الحوالة المعلّقة أو رفضها بعد المراجعة.',
            ),
    },
    {
      title: t('Receiving bank', 'البنك المستلم'),
      state:
        tx.outcome === 'executed' ? t('Credited', 'تم الإيداع') : t('No credit', 'لم يُودَع المبلغ'),
      done: tx.outcome === 'executed',
      model: <BankModel variant={2} active={tx.outcome === 'executed'} />,
      value: formatN(transferRoute(tx).credited, lang, 2) + ' JOD',
      detail:
        l(bank(tx.to).name) +
        ' · ' +
        receiver(tx) +
        ' · ' +
        (tx.outcome === 'executed'
          ? t('The payment was posted to this account.', 'قُيّد المبلغ في هذا الحساب.')
          : t(
              'The recipient has received no funds from this request.',
              'لم يصل إلى هذا الحساب أي مبلغ من الطلب.',
            )),
    },
  ]
  return (
    <Panel
      className="mechanism-panel"
      title={t('How this transfer is processed', 'كيف يُعالَج طلب الحوالة؟')}
      icon={<Route size={17} />}
      action={<bdi className="diagram-id">{tx.id}</bdi>}
    >
      <div className="mechanism-steps">
        {steps.map((s, i) => (
          <button
            key={s.title}
            aria-pressed={index === i}
            className={
              (index === i ? 'selected ' : '') +
              (s.done ? 'done' : skipped && i === 2 ? 'bypass' : '')
            }
            onClick={() => setPicked(i)}
          >
            <svg viewBox="-86 -95 172 138" aria-hidden="true">
              {s.model}
            </svg>
            <strong>{s.title}</strong>
            <small>{s.state}</small>
          </button>
        ))}
      </div>
      <div className={'mechanism-track ' + tx.outcome} aria-hidden="true">
        <i style={{ insetInlineStart: stage * 25 + '%' }} />
      </div>
      <div className="mechanism-detail" aria-live="polite">
        <ChevronDown size={15} />
        <div>
          <b>
            {steps[index].title} · <bdi>{steps[index].value}</bdi>
          </b>
          <p>{steps[index].detail}</p>
        </div>
        {picked !== null && (
          <button onClick={() => setPicked(null)}>
            {t('Follow current stage', 'تابع المرحلة الحالية')}
          </button>
        )}
      </div>
    </Panel>
  )
}
