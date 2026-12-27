import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, GraduationCap, Languages, School, ShieldCheck } from 'lucide-react'
import './OverviewBase.css'
import './OverviewHeader.css'
import './OverviewHero.css'
import './OverviewFeatures.css'
import './OverviewFooter.css'
import './OverviewAuth.css'
import AuthShell from './components/auth/AuthShell'
import RegisterOptions from './components/auth/RegisterOptions'
import EmailRegisterForm from './components/auth/EmailRegisterForm'
import LoginForm from './components/auth/LoginForm'
import ForgotForm from './components/auth/ForgotForm'

type Language = 'sw' | 'en'
type AuthPage = 'home' | 'register' | 'email-register' | 'login' | 'forgot'

const copy = {
  sw: {
    login: 'Ingia',
    register: 'Jisajili',
    badge: 'MFUMO WA USIMAMIZI WA SHULE',
    headline: 'Msingi imara wa shule ya kisasa.',
    description: 'ShuleHub inaweka msingi wa kidijitali unaoiwezesha shule yako kufanya kazi kwa mpangilio, urahisi na usalama.',
    registerSchool: 'Sajili Shule Yako',
    footer: 'Haki zote zimehifadhiwa.',
    chooseRegister: 'Chagua njia ya kujisajili',
    returnHome: 'Rudi mwanzo',
  },
  en: {
    login: 'Login',
    register: 'Register',
    badge: 'SCHOOL MANAGEMENT PLATFORM',
    headline: 'A stronger foundation for modern schools.',
    description: 'ShuleHub provides a connected digital foundation designed to make your school experience clearer, simpler and more secure.',
    registerSchool: 'Register Your School',
    footer: 'All rights reserved.',
    chooseRegister: 'Choose how to register',
    returnHome: 'Back to home',
  },
} as const

type Props = {
  onSignIn: () => void
  onEmailAuth: (email: string, password: string, createAccount: boolean, captchaToken: string) => Promise<void>
  onForgotPassword: (email: string, captchaToken: string) => Promise<void>
  busy: boolean
  error: string
}

export default function Overview({ onSignIn, onEmailAuth, onForgotPassword, busy, error }: Props) {
  const [language, setLanguage] = useState<Language>(() => {
    try { return localStorage.getItem('shulehub-language') === 'en' ? 'en' : 'sw' } catch { return 'sw' }
  })
  const [authPage, setAuthPage] = useState<AuthPage>('home')
  const t = copy[language]

  useEffect(() => {
    try { localStorage.setItem('shulehub-language', language) } catch { /* storage may be unavailable */ }
  }, [language])

  const open = (page: AuthPage) => {
    setAuthPage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const toggleLanguage = () => setLanguage(value => value === 'sw' ? 'en' : 'sw')

  if (authPage !== 'home') {
    const titles: Record<Exclude<AuthPage, 'home'>, { eyebrow: string; title: string; subtitle: string }> = {
      register: {
        eyebrow: 'SHULEHUB',
        title: t.chooseRegister,
        subtitle: language === 'sw'
          ? 'Unaweza kutumia akaunti yako ya Google au kusajili kwa barua pepe.'
          : 'Use your Google account or register with your email.',
      },
      'email-register': {
        eyebrow: 'SHULEHUB',
        title: language === 'sw' ? 'Tengeneza akaunti' : 'Create your account',
        subtitle: language === 'sw'
          ? 'Weka barua pepe na password yako ili kuanza.'
          : 'Enter your email and password to get started.',
      },
      login: {
        eyebrow: language === 'sw' ? 'KARIBU TENa' : 'WELCOME BACK',
        title: language === 'sw' ? 'Ingia ShuleHub' : 'Login to ShuleHub',
        subtitle: language === 'sw'
          ? 'Weka taarifa za akaunti yako ili kuendelea.'
          : 'Enter your account details to continue.',
      },
      forgot: {
        eyebrow: 'SHULEHUB',
        title: language === 'sw' ? 'Umesahau password?' : 'Forgot your password?',
        subtitle: language === 'sw'
          ? 'Weka barua pepe uliyotumia kujisajili. Tutakutumia kiungo cha kuweka password mpya.'
          : 'Enter the email you registered with. We will send you a password reset link.',
      },
    }
    const meta = titles[authPage]
    return (
      <AuthShell
        language={language}
        eyebrow={meta.eyebrow}
        title={meta.title}
        subtitle={meta.subtitle}
        wide={authPage === 'email-register'}
        footer={
          <button type="button" className="sh-auth-link" onClick={() => open('home')}>
            <ArrowLeft size={14} /> {t.returnHome}
          </button>
        }
      >
        {authPage === 'register' && (
          <RegisterOptions
            language={language}
            onGoogle={onSignIn}
            onEmail={() => open('email-register')}
            busy={busy}
          />
        )}
        {authPage === 'email-register' && (
          <EmailRegisterForm
            language={language}
            onSubmit={(email, password, token) => onEmailAuth(email, password, true, token)}
            onLogin={() => open('login')}
            onBack={() => open('register')}
            busy={busy}
            error={error}
          />
        )}
        {authPage === 'login' && (
          <LoginForm
            language={language}
            onSubmit={(email, password, token) => onEmailAuth(email, password, false, token)}
            onGoogle={onSignIn}
            onForgot={() => open('forgot')}
            busy={busy}
            error={error}
          />
        )}
        {authPage === 'forgot' && (
          <ForgotForm
            language={language}
            onSubmit={(email, token) => onForgotPassword(email, token)}
            onBack={() => open('login')}
            busy={busy}
            error={error}
          />
        )}
      </AuthShell>
    )
  }

  const principles = [
    { icon: School, title: language === 'sw' ? 'Mfumo mmoja' : 'One platform', description: language === 'sw' ? 'Msingi wa kidijitali uliounganishwa kwa shule yako.' : 'A connected digital foundation for your school.' },
    { icon: ShieldCheck, title: language === 'sw' ? 'Usalama kwanza' : 'Security first', description: language === 'sw' ? 'Ufikiaji wa mfumo umejengwa kwa kuzingatia usalama.' : 'System access is designed with security in mind.' },
    { icon: GraduationCap, title: language === 'sw' ? 'Rahisi kutumia' : 'Simple to use', description: language === 'sw' ? 'Muonekano safi unaorahisisha kuanza kutumia.' : 'A clear experience that makes getting started simple.' },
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
          <div className="sh-overview-hero-copy">
            <span className="sh-overview-badge">{t.badge}</span>
            <p className="sh-overview-kicker">{language === 'sw' ? 'KARIBU SHULEHUB' : 'WELCOME TO SHULEHUB'}</p>
            <h1>{t.headline}</h1>
            <p className="sh-overview-hero-description">{t.description}</p>
            <div className="sh-overview-hero-actions">
              <button type="button" className="sh-overview-hero-primary" onClick={() => open('register')}>{t.registerSchool}<ArrowUpRight size={17}/></button>
              <button type="button" className="sh-overview-hero-secondary" onClick={() => open('login')}>{t.login}</button>
            </div>
            <div className="sh-overview-hero-note">
              <span className="sh-overview-note-dot"/>{language === 'sw' ? 'Msingi mmoja wa kidijitali kwa shule yako' : 'One digital foundation for your school'}
            </div>
          </div>
          <div className="sh-overview-hero-visual" aria-hidden="true">
            <div className="sh-overview-orbit sh-overview-orbit-one"/>
            <div className="sh-overview-orbit sh-overview-orbit-two"/>
            <div className="sh-overview-visual-card">
              <span className="sh-overview-visual-mark"><GraduationCap size={42}/></span>
              <span className="sh-overview-visual-wordmark">ShuleHub</span>
              <span className="sh-overview-visual-caption">CORE SYSTEM</span>
              <span className="sh-overview-visual-rule"/>
              <span className="sh-overview-visual-subtitle">{language === 'sw' ? 'Teknolojia inayounganisha.' : 'Technology that connects.'}</span>
            </div>
            <span className="sh-overview-visual-spark sh-overview-spark-one"/>
            <span className="sh-overview-visual-spark sh-overview-spark-two"/>
          </div>
        </section>

        <section className="sh-overview-principles" aria-label={language === 'sw' ? 'Misingi ya ShuleHub' : 'ShuleHub principles'}>
          {principles.map(({ icon: Icon, title, description }, index) => (
            <article className="sh-overview-principle" key={title}>
              <span className="sh-overview-principle-number">0{index + 1}</span>
              <span className="sh-overview-principle-icon"><Icon size={21}/></span>
              <h2>{title}</h2><p>{description}</p>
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
