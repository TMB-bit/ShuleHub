import { getPasswordStrength } from '../../lib/passwordStrength'
import '../../styles/auth/password-strength.css'

type Language = 'sw' | 'en'

const labels = {
  sw: {
    weak: 'Dhaifu',
    medium: 'Wastani',
    strong: 'Imara',
  },
  en: {
    weak: 'Weak',
    medium: 'Medium',
    strong: 'Strong',
  },
} as const

export default function PasswordStrength({
  value,
  language,
}: {
  value: string
  language: Language
}) {
  const strength = getPasswordStrength(value)
  if (strength === 'empty') return null

  const t = labels[language]
  const activeCount =
    strength === 'weak' ? 1 : strength === 'medium' ? 2 : 3

  return (
    <div className="sh-auth-strength" aria-live="polite">
      <div className="sh-auth-strength__bars">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`sh-auth-strength__bar ${
              i < activeCount
                ? `sh-auth-strength__bar--active sh-auth-strength__bar--${strength}`
                : ''
            }`}
          />
        ))}
      </div>
      <span className={`sh-auth-strength__label sh-auth-strength__label--${strength}`}>
        {t[strength]}
      </span>
    </div>
  )
}
