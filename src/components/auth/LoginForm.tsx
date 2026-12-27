import { useState } from 'react'
import { Eye, EyeOff, LogIn, Mail } from 'lucide-react'
import Turnstile from '../Turnstile'
import '../../styles/auth/login-form.css'

type Language = 'sw' | 'en'

const copy = {
  sw: {
    email: 'Barua pepe',
    emailPlaceholder: 'jina@shule.ac.tz',
    password: 'Password',
    passwordPlaceholder: 'Weka password yako',
    forgot: 'Umesahau password?',
    submit: 'Ingia',
    submitting: 'Inaingia…',
    or: 'au',
    google: 'Endelea na Google',
    showPassword: 'Onyesha password',
    hidePassword: 'Ficha password',
  },
  en: {
    email: 'Email address',
    emailPlaceholder: 'name@school.ac.tz',
    password: 'Password',
    passwordPlaceholder: 'Enter your password',
    forgot: 'Forgot password?',
    submit: 'Login',
    submitting: 'Logging in…',
    or: 'or',
    google: 'Continue with Google',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
} as const

type LoginFormProps = {
  language: Language
  onSubmit: (email: string, password: string, captchaToken: string) => void
  onGoogle: () => void
  onForgot: () => void
  busy: boolean
  error: string
}

export default function LoginForm({
  language,
  onSubmit,
  onGoogle,
  onForgot,
  busy,
  error,
}: LoginFormProps) {
  const t = copy[language]
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  const showTurnstile = emailValid && password.length >= 8

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!captchaToken) return
    onSubmit(email, password, captchaToken)
    setCaptchaToken('')
    setResetKey((k) => k + 1)
  }

  return (
    <form className="sh-auth-login" onSubmit={handleSubmit}>
      {error && (
        <div className="sh-auth-alert sh-auth-alert--error">{error}</div>
      )}

      <div className="sh-auth-field">
        <label htmlFor="login-email">{t.email}</label>
        <input
          id="login-email"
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
        <label htmlFor="login-password">{t.password}</label>
        <div className="sh-auth-password">
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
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
      </div>

      <div className="sh-auth-login__forgot">
        <button
          type="button"
          className="sh-auth-link"
          onClick={onForgot}
          disabled={busy}
        >
          {t.forgot}
        </button>
      </div>

      {showTurnstile && (
        <div className="sh-auth-turnstile">
          <Turnstile onToken={setCaptchaToken} resetKey={resetKey} />
        </div>
      )}

      <button
        type="submit"
        className="sh-auth-btn sh-auth-btn--primary"
        disabled={
          busy ||
          !emailValid ||
          password.length < 8 ||
          (showTurnstile && !captchaToken)
        }
      >
        <LogIn size={16} />
        {busy ? t.submitting : t.submit}
      </button>

      <div className="sh-auth-divider">{t.or}</div>

      <button
        type="button"
        className="sh-auth-google"
        onClick={onGoogle}
        disabled={busy}
      >
        <Mail size={16} />
        {t.google}
      </button>
    </form>
  )
}
