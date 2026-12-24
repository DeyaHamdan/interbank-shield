import { useEffect, useRef, useId, type ReactNode } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  X,
  Building2,
  CircleDot,
  CheckCheck,
  Pause,
  ShieldBan,
  SearchX,
} from 'lucide-react'
import { useApp } from '../context'
import { LABEL, bank, type Outcome, type Risk, type CaseStatus, type BankId } from '../model/data'
export { Button } from './ui/button'
export function Badge({ value }: { value: Outcome | Risk | CaseStatus }) {
  const { l } = useApp()
  return (
    <span className={'badge ' + value}>
      <i />
      {l(LABEL[value])}
    </span>
  )
}
export function BankIcon({ id, size = 16 }: { id: BankId; size?: number }) {
  return (
    <span
      className="bank-icon"
      style={{ color: bank(id).color, background: bank(id).color + '12' }}
    >
      <Building2 size={size} />
    </span>
  )
}
export function Panel({
  title,
  icon,
  action,
  children,
  className = '',
}: {
  title: ReactNode
  icon?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={'panel ' + className}>
      <div className="panel-head">
        <h2>
          {icon && <span className="panel-symbol">{icon}</span>}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
export function LinkButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="text-btn" onClick={onClick}>
      {children}
      <ArrowUpRight size={14} />
    </button>
  )
}
export function IconButton({
  title,
  onClick,
  children,
  disabled,
}: {
  title: string
  onClick: () => void
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <button
      className="icon-btn"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
export function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <SearchX size={23} />
      <p>{text}</p>
    </div>
  )
}
export function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  )
}
export function OutcomeIcon({ outcome }: { outcome: Outcome }) {
  const I = { executed: CheckCheck, held: Pause, blocked: ShieldBan, pending: CircleDot }[outcome]
  return <I size={15} />
}
export function Drawer({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null),
    id = useId(),
    close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const parent = document.activeElement as HTMLElement,
      overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab') return
      const nodes = ref.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]',
      )
      if (!nodes?.length) return
      const first = nodes[0],
        last = nodes[nodes.length - 1]
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === ref.current)
      ) {
        e.preventDefault()
        last.focus()
      } else if (
        !e.shiftKey &&
        (document.activeElement === last || document.activeElement === ref.current)
      ) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handle)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', handle)
      parent?.focus()
    }
  }, [])
  const { t } = useApp()
  return (
    <div
      className="drawer-back"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        ref={ref}
      >
        <div className="drawer-title">
          <h2 id={id}>{title}</h2>
          <IconButton title={t('Close', 'إغلاق')} onClick={onClose}>
            <X size={19} />
          </IconButton>
        </div>
        <div className="drawer-content">{children}</div>
      </div>
    </div>
  )
}
export function RowLink({
  title,
  subtitle,
  onClick,
  leading,
}: {
  title: ReactNode
  subtitle: ReactNode
  onClick: () => void
  leading?: ReactNode
}) {
  return (
    <button className="row-link" onClick={onClick}>
      {leading}
      <span>
        <b>{title}</b>
        <small>{subtitle}</small>
      </span>
      <ChevronRight className="flip" size={16} />
    </button>
  )
}
