export type PasswordStrength = 'weak' | 'medium' | 'strong' | 'empty'

/**
 * Inahesabu nguvu ya password kwa mwongozo tu (haizuii).
 * - empty: hakuna kitu
 * - weak: < 8 herufi
 * - medium: >= 8 herufi, lakini haina mchanganyiko wa kutosha
 * - strong: >= 8 herufi + angalau aina 3 za herufi (kubwa, ndogo, namba, symbol)
 */
export function getPasswordStrength(value: string): PasswordStrength {
  if (!value) return 'empty'
  if (value.length < 8) return 'weak'

  const hasLower = /[a-z]/.test(value)
  const hasUpper = /[A-Z]/.test(value)
  const hasNumber = /[0-9]/.test(value)
  const hasSymbol = /[^A-Za-z0-9]/.test(value)

  const variety = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length

  if (variety >= 3) return 'strong'
  return 'medium'
}
