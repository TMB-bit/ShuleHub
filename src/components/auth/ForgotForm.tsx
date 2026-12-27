import { useState } from 'react'
import { MailCheck } from 'lucide-react'
import Turnstile from '../Turnstile'
import '../../styles/auth/forgot-form.css'

type Language = 'sw' | 'en'

const copy = {
  sw: {
    email: 'Barua pepe',
    emailPlaceholder: 'jina@shule.ac.tz',
    submit: 'Tuma kiungo cha password mpya',
    submitting: 'Inatuma…',
    back: 'Rudi kuingia',
  },
  en: {
    email: 'Email address',
    emailPlaceholder: 'name@school.ac.tz',
    submit: 'Send password reset link',
    submitting: 'Sending…',
    back: 'Back to login',
  },
} as const

type ForgotFormProps = {
  language: Language
  onSubmit: (email: string, captchaToken: string) => void
  onBack: () => void
  busy: boolean
  error: string
}

export default function ForgotForm({
  language,
  onSubmit,
  onBack,
  busy,
  error,
}: ForgotFormProps) {
  const t = copy[language]
  const [email, setEmail] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailValid || !captchaToken) return
    onSubmit(email, captchaToken)
    setCaptchaToken('')
    setResetKey((k) => k + 1)
  }

  return (
    <form className="sh-auth-forgot" onSubmit={handleSubmit}>
      {error && (
        <div className="sh-auth-alert sh-auth-alert--error">{error}</div>
      )}

      <div className="sh-auth-field">
        <label htmlFor="forgot-email">{t.email}</label>
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.emailPlaceholder}
        />
      </div>

      {emailValid && (
        <div className="sh-auth-turnstile">
          <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
        </div>
      )}

      <button
        type="submit"
        className="sh-auth-btn sh-auth-btn--primary"
        disabled={busy || !emailValid || !captchaToken}
      >
        <MailCheck size={16} />
        {busy ? t.submitting : t.submit}
      </button>

      <div className="sh-auth-forgot__back">
        <button type="button" className="sh-auth-link" onClick={onBack}>
          {t.back}
        </button>
      </div>
    </form>
  )
}
