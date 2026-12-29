import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, LogOut } from 'lucide-react'
import '../../styles/auth/campus-register-wizard.css'

export type SchoolForm = {
  name: string
  slug: string
  type: string
  ownership: string
  levels: string[]
  logo: File | null
  country: string
  region: string
  district: string
  address: string
  phone: string
  email: string
}

type CampusRegisterWizardProps = {
  userEmail: string
  form: SchoolForm
  setForm: (form: SchoolForm) => void
  baseSlug: (value: string) => string
  onSubmit: (data: SchoolForm) => void
  onSignOut: () => void
  busy: boolean
  error: string
}

const LEVELS: [string, string][] = [
  ['primary', 'Primary'],
  ['secondary', 'Secondary'],
  ['advanced', 'Advanced'],
]

const OWNERSHIPS: [string, string][] = [
  ['government', 'Ya Serikali'],
  ['private', 'Mtu binafsi'],
  ['institution', 'Taasisi'],
]

export default function CampusRegisterWizard({
  userEmail,
  form,
  setForm,
  baseSlug,
  onSubmit,
  onSignOut,
  busy,
  error,
}: CampusRegisterWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)

  const canProceedToStep3 = form.ownership && form.levels.length > 0
  const isSingleLevel = form.levels.length === 1

  const handleNameChange = (value: string) => {
    setForm({
      ...form,
      name: value,
      slug: baseSlug(value),
      type: form.levels.length === 1 ? 'single' : 'group',
    })
  }

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const finalForm: SchoolForm = {
      ...form,
      country: form.country || 'Tanzania',
      type: form.levels.length === 1 ? 'single' : 'group',
    }
    onSubmit(finalForm)
  }

  return (
    <div className="sh-auth-wizard">
      <div className="sh-auth-wizard__steps">
        <div className={`sh-auth-wizard__step${step >= 1 ? ' sh-auth-wizard__step--active' : ''}`} />
        <div className={`sh-auth-wizard__step${step >= 2 ? ' sh-auth-wizard__step--active' : ''}`} />
        <div className={`sh-auth-wizard__step${step >= 3 ? ' sh-auth-wizard__step--active' : ''}`} />
      </div>

      {step === 1 && (
        <>
          <div className="sh-auth-wizard__user">
            Umeingia kama <b>{userEmail}</b>.
          </div>
          <p style={{ fontSize: 14, color: 'var(--sh-a-text-muted)', margin: 0 }}>
            Karibu kwenye usajili wa kampasi yako. Tutakuuliza maswali mawili tu ili kuanza,
            kisha taarifa nyingine utaziweka kwenye Dashboard.
          </p>
          <div className="sh-auth-wizard__actions">
            <button
              type="button"
              className="sh-auth-btn sh-auth-btn--primary"
              onClick={() => setStep(2)}
            >
              Anza
            </button>
            <button
              type="button"
              className="sh-auth-btn sh-auth-btn--ghost"
              onClick={onSignOut}
            >
              <LogOut size={15} /> Toka
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          {error && (
            <div className="sh-auth-alert sh-auth-alert--error">{error}</div>
          )}

          <div className="sh-auth-field">
            <label>Je, shule yako ni ya aina gani?</label>
            <div className="sh-auth-wizard__options">
              {OWNERSHIPS.map(([value, label]) => (
                <label
                  key={value}
                  className={`sh-auth-wizard__option${
                    form.ownership === value ? ' sh-auth-wizard__option--selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="ownership"
                    checked={form.ownership === value}
                    onChange={() => setForm({ ...form, ownership: value })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <div className="sh-auth-field">
            <label>Je, unasajili ngazi zipi za elimu? (chagua moja au zaidi)</label>
            <div className="sh-auth-wizard__levels">
              {LEVELS.map(([value, label]) => {
                const checked = form.levels.includes(value)
                return (
                  <label
                    key={value}
                    className={`sh-auth-wizard__level${
                      checked ? ' sh-auth-wizard__level--selected' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          levels: e.target.checked
                            ? [...form.levels, value]
                            : form.levels.filter((x) => x !== value),
                        })
                      }
                    />
                    {label}
                  </label>
                )
              })}
            </div>
          </div>

          <div className="sh-auth-wizard__actions">
            <button
              type="button"
              className="sh-auth-btn sh-auth-btn--primary"
              onClick={() => canProceedToStep3 && setStep(3)}
              disabled={!canProceedToStep3 || busy}
            >
              Endelea
            </button>
          </div>
          <div className="sh-auth-wizard__back">
            <button type="button" className="sh-auth-link" onClick={() => setStep(1)}>
              <ArrowLeft size={14} /> Rudi nyuma
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <form onSubmit={handleFinalSubmit}>
          {error && (
            <div className="sh-auth-alert sh-auth-alert--error">{error}</div>
          )}

          <div className="sh-auth-field">
            <label htmlFor="wizard-name">
              {isSingleLevel
                ? 'Weka jina la shule yako'
                : 'Weka jina la kampasi / kikundi (litakalotumika kwa domain)'}
            </label>
            <input
              id="wizard-name"
              required
              minLength={2}
              maxLength={180}
              autoFocus
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={
                isSingleLevel ? 'Mfano: SHULE YAKO' : 'Mfano: KIKUNDI CHA SHULE'
              }
            />
            <small className="sh-auth-hint">
              {isSingleLevel
                ? 'Jina hili litatumika kwenye tovuti ya shule yako.'
                : 'Jina hili litatumika kama anwani ya kampasi na kwenye tovuti ya shule.'}
            </small>
          </div>

          <div className="sh-auth-wizard__preview" style={{ marginTop: 12 }}>
            <b>Anwani ya tovuti ya shule</b>
            <span>https://{form.slug || 'jina-la-shule'}.shulehub.us.ci</span>
          </div>

          <div className="sh-auth-wizard__actions" style={{ marginTop: 16 }}>
            <button
              type="submit"
              className="sh-auth-btn sh-auth-btn--primary"
              disabled={busy || !form.name || !form.slug}
            >
              {busy ? 'Inasajili…' : 'Sajili shule na endelea'}
              <ArrowUpRight size={17} />
            </button>
          </div>
          <div className="sh-auth-wizard__back">
            <button type="button" className="sh-auth-link" onClick={() => setStep(2)}>
              <ArrowLeft size={14} /> Rudi nyuma
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
