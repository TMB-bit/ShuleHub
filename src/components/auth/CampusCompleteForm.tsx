import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import '../../styles/auth/campus-complete-form.css'

export type CampusCompleteData = {
  name: string
  reg_primary: string
  reg_secondary: string
  reg_advanced: string
  contact_phone: string
  contact_email: string
  whatsapp_phone: string
  whatsapp_group_url: string
  facebook_url: string
  tiktok_url: string
  instagram_url: string
  youtube_url: string
  x_url: string
  postal_address: string
}

type CampusCompleteFormProps = {
  schoolName: string
  levels: string[]
  onSubmit: (data: CampusCompleteData) => void
  busy: boolean
  error: string
}

export default function CampusCompleteForm({
  schoolName,
  levels,
  onSubmit,
  busy,
  error,
}: CampusCompleteFormProps) {
  const [form, setForm] = useState<CampusCompleteData>({
    name: schoolName.toUpperCase(),
    reg_primary: '',
    reg_secondary: '',
    reg_advanced: '',
    contact_phone: '',
    contact_email: '',
    whatsapp_phone: '',
    whatsapp_group_url: '',
    facebook_url: '',
    tiktok_url: '',
    instagram_url: '',
    youtube_url: '',
    x_url: '',
    postal_address: '',
  })

  const hasPrimary = levels.includes('primary')
  const hasSecondary = levels.includes('secondary')
  const hasAdvanced = levels.includes('advanced')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({ ...form, name: form.name.toUpperCase() })
  }

  const set = (key: keyof CampusCompleteData, value: string) =>
    setForm((f) => ({ ...f, [key]: value }))

  const SOCIALS: {
    key: keyof CampusCompleteData
    label: string
    icon: string
    placeholder: string
  }[] = [
    { key: 'facebook_url', label: 'Facebook', icon: 'facebook', placeholder: 'https://facebook.com/shule' },
    { key: 'tiktok_url', label: 'TikTok', icon: 'tiktok', placeholder: 'https://tiktok.com/@shule' },
    { key: 'instagram_url', label: 'Instagram', icon: 'instagram', placeholder: 'https://instagram.com/shule' },
    { key: 'youtube_url', label: 'YouTube', icon: 'youtube', placeholder: 'https://youtube.com/@shule' },
    { key: 'x_url', label: 'X', icon: 'x', placeholder: 'https://x.com/shule' },
    { key: 'whatsapp_group_url', label: 'WhatsApp Group', icon: 'whatsapp', placeholder: 'https://chat.whatsapp.com/...' },
  ]

  return (
    <form className="sh-auth-complete" onSubmit={handleSubmit}>
      {error && (
        <div className="sh-auth-alert sh-auth-alert--error">{error}</div>
      )}

      {/* Sehemu 1: Taarifa za shule (rangi ya zambarau) */}
      <h3 className="sh-auth-complete__section sh-auth-complete__section--school">
        Taarifa za Shule
      </h3>

      <div className="sh-auth-field">
        <label htmlFor="complete-name">Jina la shule</label>
        <input
          id="complete-name"
          required
          value={form.name}
          onChange={(e) => set('name', e.target.value.toUpperCase())}
          placeholder="JINA LA SHULE"
          style={{ textTransform: 'uppercase' }}
        />
      </div>

      {hasPrimary && (
        <div className="sh-auth-field">
          <label htmlFor="reg-primary">Namba ya usajili — Primary</label>
          <input
            id="reg-primary"
            required
            value={form.reg_primary}
            onChange={(e) => set('reg_primary', e.target.value)}
            placeholder="Mfano: P0403001"
          />
        </div>
      )}

      {hasSecondary && (
        <div className="sh-auth-field">
          <label htmlFor="reg-secondary">Namba ya usajili — Secondary</label>
          <input
            id="reg-secondary"
            required
            value={form.reg_secondary}
            onChange={(e) => set('reg_secondary', e.target.value)}
            placeholder="Mfano: S3091"
          />
        </div>
      )}

      {hasAdvanced && (
        <div className="sh-auth-field">
          <label htmlFor="reg-advanced">Namba ya usajili — Advanced</label>
          <input
            id="reg-advanced"
            required
            value={form.reg_advanced}
            onChange={(e) => set('reg_advanced', e.target.value)}
            placeholder="Mfano: S3091"
          />
        </div>
      )}

      <div className="sh-auth-field">
        <label htmlFor="complete-postal">Sanduku la Posta (S.L.P)</label>
        <input
          id="complete-postal"
          required
          value={form.postal_address}
          onChange={(e) => set('postal_address', e.target.value)}
          placeholder="Mfano: S.L.P 123, Mwanza"
        />
      </div>

      {/* Sehemu 2: Mawasiliano (rangi ya bluu) */}
      <h3 className="sh-auth-complete__section sh-auth-complete__section--contact">
        Mawasiliano
      </h3>

      <div className="sh-auth-grid-2">
        <div className="sh-auth-field">
          <label htmlFor="complete-phone">Namba ya simu</label>
          <input
            id="complete-phone"
            type="tel"
            required
            value={form.contact_phone}
            onChange={(e) => set('contact_phone', e.target.value)}
            placeholder="+255712345678"
          />
        </div>

        <div className="sh-auth-field">
          <label htmlFor="complete-email">Email <small>Hiari</small></label>
          <input
            id="complete-email"
            type="email"
            value={form.contact_email}
            onChange={(e) => set('contact_email', e.target.value)}
            placeholder="info@shule.ac.tz"
          />
        </div>

        <div className="sh-auth-field">
          <label htmlFor="complete-whatsapp">WhatsApp <small>Hiari</small></label>
          <input
            id="complete-whatsapp"
            type="tel"
            value={form.whatsapp_phone}
            onChange={(e) => set('whatsapp_phone', e.target.value)}
            placeholder="+255712345678"
          />
        </div>
      </div>

      {/* Sehemu 3: Social Media (rangi ya pinki) */}
      <h3 className="sh-auth-complete__section sh-auth-complete__section--social">
        Link za Social Media <small>Hiari</small>
      </h3>

      <div className="sh-socials">
        {SOCIALS.map(({ key, label, icon, placeholder }) => (
          <div className="sh-socials__row" key={key}>
            <span className={`sh-socials__icon sh-socials__icon--${icon}`} title={label}>
              <img
                src={`https://cdn.simpleicons.org/${icon}`}
                alt={label}
                width={20}
                height={20}
              />
            </span>
            <input
              type="url"
              value={form[key]}
              onChange={(e) => set(key, e.target.value)}
              placeholder={placeholder}
              aria-label={label}
            />
          </div>
        ))}
      </div>

      <div className="sh-auth-complete__actions">
        <button
          type="submit"
          className="sh-auth-btn sh-auth-btn--primary"
          disabled={busy}
        >
          {busy ? 'Inahifadhi…' : 'Kamilisha na endelea'}
          <ArrowUpRight size={17} />
        </button>
      </div>
    </form>
  )
}
