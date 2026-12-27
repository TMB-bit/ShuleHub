import type { ReactNode } from 'react'
import { GraduationCap } from 'lucide-react'
import '../../styles/auth/auth-shared.css'
import '../../styles/auth/auth-shell.css'

type Language = 'sw' | 'en'

type AuthShellProps = {
  language: Language
  eyebrow?: string
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}

export default function AuthShell({
  language,
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: AuthShellProps) {
  return (
    <div className="sh-auth-page" data-lang={language}>
      <div className={`sh-auth-card${wide ? ' sh-auth-card--wide' : ''}`}>
        <div className="sh-auth-shell">
          <div className="sh-auth-shell__topbar">
            <div className="sh-auth-shell__brand">
              <span className="sh-auth-shell__brand-mark">
                <GraduationCap size={22} />
              </span>
              <b>ShuleHub</b>
            </div>
          </div>

          <div className="sh-auth-shell__header">
            {eyebrow && (
              <span className="sh-auth-shell__eyebrow">{eyebrow}</span>
            )}
            <h1 className="sh-auth-shell__title">{title}</h1>
            {subtitle && (
              <p className="sh-auth-shell__subtitle">{subtitle}</p>
            )}
          </div>

          <div className="sh-auth-shell__body">{children}</div>

          {footer && (
            <div className="sh-auth-shell__footer">{footer}</div>
          )}
        </div>
      </div>
    </div>
  )
}
