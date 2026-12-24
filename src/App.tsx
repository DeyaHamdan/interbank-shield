import { useCallback, useEffect, useReducer, useState } from 'react'
import { motion, MotionConfig } from 'framer-motion'
import {
  Bell,
  BookOpenCheck,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  Clock3,
  Globe2,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Menu,
  Network,
  Pause,
  Play,
  Radio,
  ScanLine,
  ShieldCheck,
  Siren,
  SlidersHorizontal,
  Waypoints,
  Layers3,
  Signal,
} from 'lucide-react'
import { Context, pages, useApp, type Page, type Detail } from './context'
import { local, clock, type Lang, type Local } from './model/data'
import { initial, reducer, scenarioInput } from './model/store'
import { Button } from './components/Common'
import { ResetButton } from './components/Simulation'
import { Details } from './components/Details'
import { BrandLockup } from './components/Brand'
import { Dashboard } from './views/Dashboard'
import { NetworkView, Screening } from './views/Screening'
import { InvestigationLab } from './views/Investigation'
import { FraudNetworks } from './views/Networks'
import { Watchlist } from './views/Watchlist'
import { Cases, Banks, Analytics, AuditView } from './views/Oversight'
const navIcons = {
  command: LayoutDashboard,
  network: Network,
  screening: ScanLine,
  lab: Waypoints,
  cases: ClipboardList,
  networks: Siren,
  watchlist: ListChecks,
  banks: Landmark,
  analytics: ChartNoAxesCombined,
  audit: BookOpenCheck,
}
const subs: Record<Page, Local> = {
  command: [
    'Follow a payment request across banks, see what triggered a check, and how much reached the recipient.',
    'تتبّع طلب التحويل بين البنوك، واعرف ما استدعى الفحص وكم وصل إلى المستفيد.',
  ],
  network: [
    'Follow simulated transfers between six banks named in the Jordanian banking directory.',
    'تتبّع الحوالات التجريبية بين 6 بنوك من دليل القطاع المصرفي الأردني.',
  ],
  screening: [
    'Inspect progressive screening checks, risk scores, and simulated advisory findings.',
    'افحص مراحل التحقق ودرجات المخاطر ونتائج التحقيق الاستشارية المحاكاة.',
  ],
  lab: [
    'Trace account relationships and replay the evidence behind each simulated case.',
    'تتبّع علاقات الحسابات وأعد تشغيل الأدلة لكل قضية محاكاة.',
  ],
  cases: [
    'Review alerts, record analyst decisions, and manage investigation cases.',
    'راجع التنبيهات وسجّل قرارات المحللين وأدر قضايا التحقيق.',
  ],
  networks: [
    'Map scam and money-mule networks, trace typologies, and execute disruption orders.',
    'ارسم شبكات النصب والحسابات الوسيطة وتتبّع الأنماط ونفّذ أوامر التعطيل.',
  ],
  watchlist: [
    'Manage the national fraud watchlist shared with all participating banks.',
    'أدر قائمة الاحتيال الوطنية المشتركة بين جميع البنوك المشاركة.',
  ],
  banks: [
    'The bank names are real. Accounts, transfers and alerts shown here are simulated.',
    'أسماء البنوك حقيقية. الحسابات والحوالات والتنبيهات المعروضة هنا ضمن المحاكاة.',
  ],
  analytics: [
    'Explore transaction patterns and screening outcomes across the simulated network.',
    'استكشف أنماط الحوالات ونتائج الفحص عبر الشبكة المحاكاة.',
  ],
  audit: [
    'Trace screening, investigation, and analyst decisions in chronological order.',
    'تتبّع الفحص والتحقيق وقرارات المحللين حسب ترتيبها الزمني.',
  ],
}
const parsePage = (): Page => {
  const key = window.location.hash.slice(1)
  return Object.hasOwn(pages, key) ? (key as Page) : 'command'
}
function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  const { page, go, t, l } = useApp()
  const groups: { title: Local; items: Page[] }[] = [
    { title: ['OPERATIONS', 'العمليات'], items: ['command', 'network', 'screening'] },
    { title: ['INTELLIGENCE', 'الاستخبارات'], items: ['lab', 'cases', 'networks', 'watchlist'] },
    { title: ['OVERSIGHT', 'الرقابة'], items: ['banks', 'analytics', 'audit'] },
  ]
  return (
    <>
      {open && (
        <button
          className="mobile-scrim"
          onClick={close}
          aria-label={t('Close navigation', 'إغلاق التنقل')}
        />
      )}
      <aside className={'sidebar ' + (open ? 'open' : '')}>
        <button className="brand" onClick={() => go('command')} aria-label="InterBank Shield">
          <BrandLockup />
        </button>
        <div className="sidebar-scroll">
          <nav>
            {groups.map((g) => (
              <div className="nav-group" key={g.title[0]}>
                <h3>{l(g.title)}</h3>
                {g.items.map((k) => {
                  const I = navIcons[k]
                  return (
                    <button
                      aria-current={page === k ? 'page' : undefined}
                      className={page === k ? 'active' : ''}
                      key={k}
                      onClick={() => {
                        go(k)
                        close()
                      }}
                    >
                      <I size={17} strokeWidth={1.7} />
                      <span>{l(pages[k])}</span>
                      {page === k && <i />}
                    </button>
                  )
                })}
              </div>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="side-network">
            <span className="side-radio">
              <Radio size={18} />
            </span>
            <div>
              <b>{t('Simulated network', 'الشبكة المحاكاة')}</b>
              <small>
                <i />
                {t('6 banks in simulation', '6 بنوك في المحاكاة')}
              </small>
            </div>
            <Signal size={15} />
          </div>
        </div>
      </aside>
    </>
  )
}
function Shell() {
  const { page, lang, setLang, state: s, t, l, show, dispatch, input, select } = useApp(),
    [open, O] = useState(false),
    [langMenu, L] = useState(false)
  useEffect(() => {
    O(false)
    L(false)
  }, [page])
  useEffect(() => {
    if (!langMenu) return
    const hide = () => L(false)
    window.addEventListener('click', hide)
    return () => window.removeEventListener('click', hide)
  }, [langMenu])
  const busy = !!s.active || (!!s.replay && !s.replay.done)
  const Views = {
      command: Dashboard,
      network: NetworkView,
      screening: Screening,
      lab: InvestigationLab,
      cases: Cases,
      networks: FraudNetworks,
      watchlist: Watchlist,
      banks: Banks,
      analytics: Analytics,
      audit: AuditView,
    },
    View = Views[page]
  return (
    <div className="app">
      <Sidebar open={open} close={() => O(false)} />
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-btn"
              aria-label={t('Open navigation', 'فتح التنقل')}
              onClick={() => O(true)}
            >
              <Menu size={19} />
            </button>
            <Layers3 size={15} />
            <span>{t('Workspace', 'مساحة العمل')}</span>
            <i>/</i>
            <b>{page === 'command' ? t('Overview', 'نظرة عامة') : l(pages[page])}</b>
          </div>
          <div className="top-tools">
            <span className="sandbox-chip">
              <span />
              {t('Sandbox mode', 'وضع المحاكاة')}
            </span>
            <span className="toolbar-divider" />
            <div className="top-reset">
              <ResetButton small />
            </div>
            <div className="sim-time" title={t('Simulation time · Amman', 'وقت المحاكاة · عمّان')}>
              <Clock3 size={14} />
              <span dir="ltr">{clock(s.now, lang)}</span>
              <small>UTC+3</small>
            </div>
            <div className="language">
              <button
                title={t('Change language', 'تغيير اللغة')}
                aria-haspopup="menu"
                aria-expanded={langMenu}
                onClick={(e) => {
                  e.stopPropagation()
                  L(!langMenu)
                }}
              >
                <Globe2 size={15} />
                <b>{lang === 'en' ? 'EN' : 'ع'}</b>
                <ChevronDown size={11} />
              </button>
              {langMenu && (
                <div className="lang-menu" role="menu">
                  {(['en', 'ar'] as Lang[]).map((k) => (
                    <button
                      role="menuitem"
                      key={k}
                      onClick={() => {
                        setLang(k)
                        L(false)
                      }}
                    >
                      {k === 'en' ? 'English' : 'العربية'} {lang === k ? '✓' : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              className="notification"
              aria-label={t('Notifications', 'الإشعارات')}
              onClick={() => show({ kind: 'notifications' })}
            >
              <Bell size={17} />
              {s.txs.some((x) => x.caseStatus && x.caseStatus !== 'resolved') && <i />}
            </button>
          </div>
        </header>
        <div className="page">
          <div className="page-heading">
            <div>
              <h1>{l(pages[page])}</h1>
              <p>{l(subs[page])}</p>
            </div>
            <div className="heading-tools">
              <Button
                className="quick-start"
                title={t('Start or pause simulation', 'بدء المحاكاة أو إيقافها مؤقتاً')}
                onClick={() => {
                  if (busy) dispatch({ type: 'toggle' })
                  else {
                    show({ kind: 'controls' })
                    if (Number.isFinite(input.amount) && input.amount > 0) {
                      select('TX-' + s.next)
                      dispatch({ type: 'start', input })
                    }
                  }
                }}
              >
                {s.running ? <Pause size={14} /> : <Play size={14} />}
                {s.running
                  ? t('Pause', 'إيقاف مؤقت')
                  : busy
                    ? t('Resume', 'استئناف')
                    : t('Start', 'بدء')}
              </Button>
              <Button variant="primary" onClick={() => show({ kind: 'controls' })}>
                <SlidersHorizontal size={15} />
                {t('Simulation controls', 'أدوات المحاكاة')}
              </Button>
            </div>
          </div>
          <motion.div
            key={page}
            initial={{ opacity: 0.6, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <View />
          </motion.div>
          <footer>
            <span>
              <ShieldCheck size={13} />
              {t('PROPOSED SYSTEM • SANDBOX SIMULATION', 'نظام مقترح • محاكاة تجريبية')}
            </span>
            <b>{t('InterBank Shield', 'الدرع المشترك بين البنوك')}</b>
          </footer>
        </div>
      </main>
      <Details />
    </div>
  )
}
function initialLanguage(): Lang {
  const query = new URLSearchParams(location.search).get('lang')
  if (query === 'ar' || query === 'en') return query
  try {
    if (localStorage.getItem('interbank-language') === 'ar') return 'ar'
  } catch {
    /* Storage is optional when the offline file is opened. */
  }
  return document.documentElement.lang === 'ar' ? 'ar' : 'en'
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, initial),
    [lang, updateLang] = useState<Lang>(initialLanguage),
    [page, P] = useState<Page>(parsePage),
    [detail, show] = useState<Detail | null>(null),
    [input, setInput] = useState(scenarioInput('rapid')),
    [selected, select] = useState('')
  const setLang = (next: Lang) => {
    updateLang(next)
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    try {
      window.history.replaceState(null, '', url)
    } catch {
      /* Some local-file origins restrict history. */
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem('interbank-language', lang)
    } catch {
      /* The current session still works. */
    }
  }, [lang])
  const l = useCallback((v: Local) => local(v, lang), [lang]),
    t = useCallback((en: string, ar: string) => (lang === 'ar' ? ar : en), [lang])
  const focus =
    state.txs.find((x) => x.id === selected) ??
    state.txs.find((x) => x.id === state.active) ??
    state.txs.find((x) => x.scenario === 'rapid' && x.caseStatus) ??
    state.txs[0]
  const go = useCallback((p: Page) => {
    show(null)
    P(p)
    if (location.hash !== '#' + p) location.hash = p
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])
  const inspect = (id: string, p: Page) => {
    select(id)
    go(p)
  }
  useEffect(() => {
    const handler = () => {
      P(parsePage())
      show(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.lang = lang
    document.title = 'InterBank Shield · ' + l(pages[page])
  }, [lang, page, l])
  useEffect(() => {
    if (!state.running) return
    const timer = window.setInterval(
      () => dispatch({ type: 'tick' }),
      Math.round(900 / state.speed),
    )
    return () => clearInterval(timer)
  }, [state.running, state.speed])
  return (
    <MotionConfig reducedMotion="user">
      <Context.Provider
        value={{
          state,
          dispatch,
          lang,
          setLang,
          l,
          t,
          page,
          go,
          detail,
          show,
          input,
          setInput,
          focus,
          select,
          inspect,
        }}
      >
        <Shell />
      </Context.Provider>
    </MotionConfig>
  )
}
