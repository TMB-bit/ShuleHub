import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, ChartNoAxesCombined, GraduationCap, Languages, LockKeyhole, Mail, School, ShieldCheck } from 'lucide-react'
import './OverviewBase.css'
import './OverviewHeader.css'
import './OverviewHero.css'
import './OverviewFeatures.css'
import './OverviewFooter.css'
import './OverviewAuth.css'

type Language = 'sw' | 'en'
type AuthPage = 'home' | 'register' | 'email-register' | 'login' | 'forgot'

const copy = {
  sw: {
    login: 'Ingia', register: 'Jisajili', badge: 'MFUMO WA USIMAMIZI WA SHULE',
    welcome: 'Karibu ShuleHub', headline: 'Usimamizi wa shule, kwa urahisi.',
    description: 'Dhibiti shughuli muhimu za shule yako kupitia mfumo mmoja uliounganishwa.',
    registerSchool: 'Sajili Shule Yako', schoolManagement: 'Usimamizi wa Shule',
    academics: 'Taarifa za Kitaaluma', reports: 'Ripoti', security: 'Usalama',
    footer: 'Haki zote zimehifadhiwa.', chooseRegister: 'Chagua njia ya kujisajili',
    registerIntro: 'Unaweza kutumia akaunti yako ya Google au kusajili kwa barua pepe.',
    google: 'Endelea na Google', or: 'AU', emailRegister: 'Jisajili kwa Email',
    createAccount: 'Tengeneza akaunti', email: 'Barua pepe', password: 'Password',
    passwordHint: 'Angalau herufi 8, herufi kubwa, namba na alama maalumu.',
    already: 'Tayari una akaunti? Ingia hapa', backOptions: 'Rudi kwenye njia za usajili',
    welcomeBack: 'Karibu tena', loginTitle: 'Ingia ShuleHub',
    loginIntro: 'Weka taarifa za akaunti yako ili kuendelea.',
    forgot: 'Umesahau password?', noAccount: 'Huna akaunti? Jisajili',
    forgotTitle: 'Umesahau password?', forgotIntro: 'Weka barua pepe uliyotumia kujisajili. Tutakutumia kiungo cha kuweka password mpya.',
    sendReset: 'Tuma kiungo cha password mpya', backLogin: 'Rudi kuingia',
    working: 'Tafadhali subiri…', returnHome: 'Rudi mwanzo',
    emailPlaceholder: 'jina@example.com', passwordPlaceholder: 'Weka password yako',
  },
  en: {
    login: 'Login', register: 'Register', badge: 'SCHOOL MANAGEMENT PLATFORM',
    welcome: 'Welcome to ShuleHub', headline: 'School management, made simple.',
    description: "Manage your school's essential operations through one connected platform.",
    registerSchool: 'Register Your School', schoolManagement: 'School Management',
    academics: 'Academic Records', reports: 'Reports', security: 'Security',
    footer: 'All rights reserved.', chooseRegister: 'Choose how to register',
    registerIntro: 'Use your Google account or create an account with your email.',
    google: 'Continue with Google', or: 'OR', emailRegister: 'Register with Email',
    createAccount: 'Create your account', email: 'Email address', password: 'Password',
    passwordHint: 'At least 8 characters, an uppercase letter, a number and a special character.',
    already: 'Already have an account? Login', backOptions: 'Back to registration options',
    welcomeBack: 'WELCOME BACK', loginTitle: 'Login to ShuleHub',
    loginIntro: 'Enter your account details to continue.',
    forgot: 'Forgot password?', noAccount: "Don't have an account? Register",
    forgotTitle: 'Forgot your password?', forgotIntro: 'Enter the email address you registered with. We will send you a password reset link.',
    sendReset: 'Send password reset link', backLogin: 'Back to login',
    working: 'Please wait…', returnHome: 'Back to home',
    emailPlaceholder: 'name@example.com', passwordPlaceholder: 'Enter your password',
  },
} as const

type Props = {
  onSignIn: () => void
  onEmailAuth: (email: string, password: string, createAccount: boolean) => Promise<void>
  onForgotPassword: (email: string) => Promise<void>
  busy: boolean
  error: string
}

export default function Overview({ onSignIn, onEmailAuth, onForgotPassword, busy, error }: Props) {
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem('shulehub-language') === 'en' ? 'en' : 'sw' } catch { return 'sw' }
  })
  const [authPage, setAuthPage] = useState<AuthPage>('home')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const t = copy[language]

  useEffect(() => {
    try { localStorage.setItem('shulehub-language', language) } catch { /* storage may be unavailable */ }
  }, [language])

  const open = (page: AuthPage) => {
    setAuthPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const toggleLanguage = () => setLanguage(value => value === 'sw' ? 'en' : 'sw')
  const submitEmail = (event: FormEvent, createAccount: boolean) => {
    event.preventDefault()
    void onEmailAuth(email.trim(), password, createAccount)
  }

  if (authPage !== 'home') {
    return (
      <div className="sh-overview sh-overview-auth-shell">
        <section className="sh-overview-auth-card">
          <div className="sh-overview-auth-top">
            <button type="button" className="sh-overview-back" onClick={() => open('home')}><ArrowLeft size={16}/>{t.returnHome}</button>
            <button type="button" className="sh-overview-language" onClick={toggleLanguage} aria-label="Change language">
              <Languages size={16}/>{language === 'sw' ? 'SW 🇹🇿' : 'EN 🇬🇧'}
            </button>
          </div>
          <div className="sh-overview-auth-brand"><span><GraduationCap size={23}/></span><b>ShuleHub</b></div>
          {authPage === 'register' && <>
            <span className="sh-overview-auth-eyebrow">SHULEHUB</span>
            <h1>{t.chooseRegister}</h1><p>{t.registerIntro}</p>
            <button type="button" className="sh-overview-auth-option" onClick={onSignIn} disabled={busy}><b>G</b><span>{t.google}</span><ArrowUpRight size={17}/></button>
            <div className="sh-overview-auth-divider">{t.or}</div>
            <button type="button" className="sh-overview-auth-option" onClick={() => open('email-register')} disabled={busy}><Mail size={19}/><span>{t.emailRegister}</span><ArrowUpRight size={17}/></button>
          </>}
          {authPage === 'email-register' && <>
            <span className="sh-overview-auth-eyebrow">SHULEHUB</span><h1>{t.createAccount}</h1>
            <p>{t.registerIntro}</p>
            <form className="sh-overview-auth-form" onSubmit={event => submitEmail(event, true)}>
              <label>{t.email}<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder={t.emailPlaceholder}/></label>
              <label>{t.password}<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={event => setPassword(event.target.value)} placeholder={t.passwordPlaceholder}/><small>{t.passwordHint}</small></label>
              <button className="sh-overview-auth-submit" disabled={busy}>{busy ? t.working : t.emailRegister}<ArrowUpRight size={17}/></button>
            </form>
            <button type="button" className="sh-overview-auth-text" onClick={() => open('login')}>{t.already}</button>
            <button type="button" className="sh-overview-auth-text" onClick={() => open('register')}>{t.backOptions}</button>
          </>}
          {authPage === 'login' && <>
            <span className="sh-overview-auth-eyebrow">{t.welcomeBack}</span><h1>{t.loginTitle}</h1><p>{t.loginIntro}</p>
            <form className="sh-overview-auth-form" onSubmit={event => submitEmail(event, false)}>
              <label>{t.email}<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder={t.emailPlaceholder}/></label>
              <label>{t.password}<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} placeholder={t.passwordPlaceholder}/></label>
              <button className="sh-overview-auth-submit" disabled={busy}>{busy ? t.working : t.login}<ArrowUpRight size={17}/></button>
            </form>
            <button type="button" className="sh-overview-auth-text" onClick={() => open('forgot')}>{t.forgot}</button>
            <button type="button" className="sh-overview-auth-text" onClick={() => open('email-register')}>{t.noAccount}</button>
            <div className="sh-overview-auth-divider">{t.or}</div>
            <button type="button" className="sh-overview-auth-option" onClick={onSignIn} disabled={busy}><b>G</b><span>{t.google}</span><ArrowUpRight size={17}/></button>
          </>}
          {authPage === 'forgot' && <>
            <span className="sh-overview-auth-eyebrow">SHULEHUB</span><h1>{t.forgotTitle}</h1><p>{t.forgotIntro}</p>
            <form className="sh-overview-auth-form" onSubmit={event => { event.preventDefault(); void onForgotPassword(email.trim()) }}>
              <label>{t.email}<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder={t.emailPlaceholder}/></label>
              <button className="sh-overview-auth-submit" disabled={busy}>{busy ? t.working : t.sendReset}<ArrowUpRight size={17}/></button>
            </form>
            <button type="button" className="sh-overview-auth-text" onClick={() => open('login')}>{t.backLogin}</button>
          </>}
          {error && <p className="sh-overview-auth-error" role="alert">{error}</p>}
        </section>
      </div>
    )
  }

  const features = [
    { icon: School, title: t.schoolManagement, description: language === 'sw' ? 'Shughuli za shule katika mpangilio mmoja.' : 'School operations, clearly organized.' },
    { icon: BookOpen, title: t.academics, description: language === 'sw' ? 'Taarifa za kitaaluma zilizopangwa vizuri.' : 'Academic information, neatly organized.' },
    { icon: ChartNoAxesCombined, title: t.reports, description: language === 'sw' ? 'Pata muhtasari na taarifa za shule.' : 'Access school summaries and reports.' },
    { icon: ShieldCheck, title: t.security, description: language === 'sw' ? 'Taarifa za shule zinalindwa.' : 'School information stays protected.' },
  ]

  return (
    <div className="sh-overview">
      <header className="sh-overview-header">
        <a className="sh-overview-brand" href="#mwanzo" aria-label="ShuleHub home">
          <span className="sh-overview-brand-mark"><GraduationCap size={22}/></span><b>ShuleHub</b>
        </a>
        <div className="sh-overview-header-actions">
          <button type="button" className="sh-overview-language" onClick={toggleLanguage} aria-label="Change language">
            <Languages size={16}/>{language === 'sw' ? 'SW 🇹🇿' : 'EN 🇬🇧'}
          </button>
          <button type="button" className="sh-overview-login" onClick={() => open('login')}>{t.login}</button>
          <button type="button" className="sh-overview-register" onClick={() => open('register')}>{t.register}</button>
        </div>
      </header>

      <main id="mwanzo" className="sh-overview-main">
        <section className="sh-overview-hero">
          <span className="sh-overview-badge">{t.badge}</span>
          <div className="sh-overview-hero-mark"><GraduationCap size={35}/></div>
          <h1>{t.welcome}</h1>
          <h2>{t.headline}</h2>
          <p>{t.description}</p>
          <div className="sh-overview-hero-actions">
            <button type="button" className="sh-overview-hero-primary" onClick={() => open('register')}>{t.registerSchool}<ArrowUpRight size={17}/></button>
            <button type="button" className="sh-overview-hero-secondary" onClick={() => open('login')}>{t.login}</button>
          </div>
        </section>

        <section className="sh-overview-features" aria-label={language === 'sw' ? 'Vipengele vya ShuleHub' : 'ShuleHub features'}>
          {features.map(({ icon: Icon, title, description }) => (
            <article className="sh-overview-feature" key={title}>
              <span className="sh-overview-feature-icon"><Icon size={23}/></span>
              <h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="sh-overview-footer">
        <span className="sh-overview-footer-brand"><GraduationCap size={17}/>ShuleHub</span>
        <p>© {new Date().getFullYear()} ShuleHub. {t.footer}</p>
      </footer>
    </div>
  )
}
