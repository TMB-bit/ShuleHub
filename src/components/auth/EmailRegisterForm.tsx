import { useState } from 'react'
import { Eye, EyeOff, UserPlus } from 'lucide-react'
import Turnstile from '../Turnstile'
import PasswordStrength from './PasswordStrength'
import '../../styles/auth/email-register-form.css'

type Language = 'sw' | 'en'

const copy = {
  sw: {
    email: 'Barua pepe',
    emailPlaceholder: 'jina@shule.ac.tz',
    password: 'Password',
    passwordPlaceholder: 'Weka password yako',
    confirm: 'Thibitisha password',
    confirmPlaceholder: 'Rudia kuandika password',
    hint: 'Angalau herufi 8.',
    mismatch: 'Password hazifanani.',
    submit: 'Tengeneza akaunti',
    submitting: 'Inatengeneza…',
    already: 'Tayari una akaunti? Ingia',
    back: 'Rudi kwenye njia za usajili',
    showPassword: 'Onyesha password',
    hidePassword: 'Ficha password',
  },
  en: {
    email: 'Email address',
    emailPlaceholder: 'name@school.ac.tz',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    confirm: 'Confirm password',
    confirmPlaceholder: 'Re-enter your password',
    hint: 'At least 8 characters.',
    mismatch: 'Passwords do not match.',
    submit: 'Create account',
    submitting: 'Creating…',
    already: 'Already have an account? Login',
    back: 'Back to registration options',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
} as const

type EmailRegisterFormProps = {
  language: Language
  onSubmit: (email: string, password: string, captchaToken: string) => void
  onLogin: () => void
  onBack: () => void
  busy: boolean
  error: string
}

export default function EmailRegisterForm({
  language,
  onSubmit,
  onLogin,
  onBack,
  busy,
  error,
}: EmailRegisterFormProps) {
  const t = copy[language]
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  const passwordValid = password.length >= 8
  const confirmValid = confirm.length > 0 && password === confirm
  const mismatch = confirm.length > 0 && password !== confirm

  // Turnstile inawaka baada ya fields zote muhimu kuwa sahihi
  const showTurnstile = emailValid && passwordValid && confirmValid

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!captchaToken || !showTurnstile) return
    onSubmit(email, password, captchaToken)
    setCaptchaToken('')
    setResetKey((k) => k + 1)
  }

  return (
    <form className="sh-auth-register" onSubmit={handleSubmit}>
      {error && (
        <div className="sh-auth-alert sh-auth-alert--error">{error}</div>
      )}

      <div className="sh-auth-field">
        <label htmlFor="reg-email">{t.email}</label>
        <input
          id="reg-email"
          type="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.emailPlaceholder}
        />
      </div>

      <div className="sh-auth-field">
        <label htmlFor="reg-password">{t.password}</label>
        <div className="sh-auth-password">
          <input
            id="reg-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.passwordPlaceholder}
          />
          <button
            type="button"
            className="sh-auth-password__toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? t.hidePassword : t.showPassword}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <small className="sh-auth-hint">{t.hint}</small>
        <PasswordStrength value={password} language={language} />
      </div>

      <div className="sh-auth-field">
        <label htmlFor="reg-confirm">{t.confirm}</label>
        <div className="sh-auth-password">
          <input
            id="reg-confirm"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={t.confirmPlaceholder}
          />
          <button
            type="button"
            className="sh-auth-password__toggle"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? t.hidePassword : t.showPassword}
          >
            {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {mismatch && (
          <small style={{ color: 'var(--sh-a-error)' }}>{t.mismatch}</small>
        )}
      </div>

      {showTurnstile && (
        <div className="sh-auth-turnstile">
          <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
        </div>
      )}

      <button
        type="submit"
        className="sh-auth-btn sh-auth-btn--primary"
        disabled={busy || !showTurnstile || !captchaToken}
      >
        <UserPlus size={16} />
        {busy ? t.submitting : t.submit}
      </button>

      <div className="sh-auth-register__links">
        <button type="button" className="sh-auth-link" onClick={onLogin}>
          {t.already}
        </button>
        <button type="button" className="sh-auth-link" onClick={onBack}>
          {t.back}
        </button>
      </div>
    </form>
  )
}
