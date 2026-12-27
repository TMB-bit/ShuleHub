import { Mail } from 'lucide-react'
import '../../styles/auth/register-options.css'

type Language = 'sw' | 'en'

const copy = {
  sw: {
    intro: 'Unaweza kutumia akaunti yako ya Google au kusajili kwa barua pepe.',
    google: 'Endelea na Google',
    or: 'AU',
    email: 'Jisajili kwa Email',
  },
  en: {
    intro: 'Use your Google account or register with your email.',
    google: 'Continue with Google',
    or: 'OR',
    email: 'Register with Email',
  },
} as const

type RegisterOptionsProps = {
  language: Language
  onGoogle: () => void
  onEmail: () => void
  busy: boolean
}

export default function RegisterOptions({
  language,
  onGoogle,
  onEmail,
  busy,
}: RegisterOptionsProps) {
  const t = copy[language]

  return (
    <div className="sh-auth-options">
      <button
        type="button"
        className="sh-auth-options__google"
        onClick={onGoogle}
        disabled={busy}
      >
        <b>G</b>
        <span>{t.google}</span>
      </button>

      <div className="sh-auth-divider">{t.or}</div>

      <button
        type="button"
        className="sh-auth-options__email"
        onClick={onEmail}
        disabled={busy}
      >
        <Mail size={17} />
        <span>{t.email}</span>
      </button>
    </div>
  )
}
