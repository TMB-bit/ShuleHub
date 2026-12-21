import { useState } from 'react'
import './Overview.css'

const services = [
  { icon: '🎓', title: 'Usimamizi wa Wanafunzi', desc: 'Sajili wanafunzi, simamia taarifa zao, madarasa na mahudhurio.', color: 'blue' },
  { icon: '👨‍🏫', title: 'Usimamizi wa Walimu', desc: 'Sajili walimu, wapangie masomo na madarasa wanayofundisha.', color: 'green' },
  { icon: '📚', title: 'Masomo na Madarasa', desc: 'Panga ngazi za elimu, madarasa na masomo ya shule yako.', color: 'purple' },
  { icon: '📝', title: 'Mitihani na Matokeo', desc: 'Rekodi alama, hesabu wastani na andaa taarifa za matokeo.', color: 'orange' },
  { icon: '📊', title: 'Ripoti za Shule', desc: 'Fuatilia maendeleo, mahudhurio na taarifa muhimu za shule.', color: 'cyan' },
  { icon: '🏫', title: 'Usimamizi wa Kampasi', desc: 'Simamia matawi ya shule na makatibu wa kila kampasi.', color: 'pink' },
]

const benefits = [
  { icon: '👑', title: 'Mmiliki wa Shule', desc: 'Simamia shule na kampasi, angalia taarifa na fuatilia maendeleo.' },
  { icon: '🧑‍💼', title: 'Katibu', desc: 'Sajili wanafunzi na walimu, simamia taarifa za kampasi yako.' },
  { icon: '👨‍🏫', title: 'Mwalimu', desc: 'Pata taarifa za madarasa na masomo uliyopangiwa.' },
]

function Overview({ onSignIn, onEmailAuth, busy, error }: { onSignIn: () => void; onEmailAuth: (email: string, password: string, createAccount: boolean) => Promise<void>; busy: boolean; error: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const closeMenu = () => setMenuOpen(false)
  const openRegister = () => { setAuthMode('register'); setMenuOpen(false); window.setTimeout(() => document.getElementById('ingia')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0) }
  return (
    <div className="overview">
      <header className="overview-nav">
        <div className="nav-inner">
          <a className="overview-brand" href="#" onClick={closeMenu} aria-label="ShuleHub mwanzo">
            <span className="brand-mark"><span>🎓</span></span>
            <span>Shule<span className="brand-accent">Hub</span></span>
          </a>

          <nav className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Menyu kuu">
            <a href="#huduma" onClick={closeMenu}>Huduma</a>
            <a href="#faida" onClick={closeMenu}>Faida</a>
            <a href="#jinsi-inavyofanya-kazi" onClick={closeMenu}>Jinsi inavyofanya kazi</a>
            <a href="#kuhusu" onClick={closeMenu}>Kuhusu</a>
            <div className="nav-mobile-actions">
              <button type="button" className="login-link" onClick={() => { closeMenu(); onSignIn() }}>Ingia</button>
              <button type="button" className="nav-register" onClick={openRegister}>Jisajili <span>↗</span></button>
            </div>
          </nav>

          <div className="nav-actions">
            <button type="button" className="login-link" onClick={onSignIn}>Ingia</button>
            <button type="button" className="nav-register" onClick={openRegister}>Jisajili <span>↗</span></button>
          </div>
          <button type="button" className="nav-menu-toggle" aria-label={menuOpen ? 'Funga menyu' : 'Fungua menyu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>
            <span /><span /><span />
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-label">
              <span className="label-dot" />
              MFUMO WA USIMAMIZI WA SHULE
            </div>

            <h1>
              Shule yako.
              <span> Usimamizi bora.</span>
              <span className="hero-highlight">Maendeleo zaidi.</span>
            </h1>

            <p>
              ShuleHub inakupa sehemu moja ya kusimamia taarifa za shule,
              wanafunzi, walimu na kampasi zako kwa urahisi na usalama.
            </p>

            <div className="hero-actions">
              <button type="button" onClick={openRegister} className="hero-primary">Jisajili Shule Yako <span>→</span></button>
              <a href="#huduma" className="hero-secondary"><span className="play-icon">▶</span> Gundua huduma</a>
            </div>

            <div className="hero-trust">
              <span className="trust-check">✓</span>
              Mfumo mmoja kwa shule na kampasi zake
            </div>

            <div className="hero-mini-stats">
              <div><strong>01</strong><span>Jisajili</span></div>
              <i />
              <div><strong>02</strong><span>Sanidi shule</span></div>
              <i />
              <div><strong>03</strong><span>Anza kutumia</span></div>
            </div>
          </div>

          <div className="hero-art">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="floating-cap">🎓</div>
            <div className="floating-card floating-card-top">
              <span className="float-icon">✓</span>
              <div><strong>Usimamizi rahisi</strong><small>Shule yako sehemu moja</small></div>
            </div>

            <div className="dashboard-window">
              <div className="dashboard-sidebar">
                <div className="dash-brand"><span>◆</span> ShuleHub</div>
                <div className="dash-menu active">▦ <span>Dashboard</span></div>
                <div className="dash-menu">🏫 <span>Shule Zangu</span></div>
                <div className="dash-menu">▣ <span>Kampasi</span></div>
                <div className="dash-menu">♙ <span>Walimu</span></div>
                <div className="dash-menu">♧ <span>Wanafunzi</span></div>
                <div className="dash-menu">▤ <span>Masomo</span></div>
                <div className="dash-menu">▥ <span>Ripoti</span></div>
                <div className="dash-menu">⚙ <span>Mipangilio</span></div>
              </div>

              <div className="dashboard-main">
                <div className="dash-topbar">
                  <span>Muhtasari wa shule</span>
                  <div className="dash-avatar">SH</div>
                </div>
                <div className="dash-welcome">
                  <div><small>KARIBU SHULEHUB</small><h3>Usimamizi wako kwa urahisi.</h3></div>
                  <span className="welcome-emoji">👋</span>
                </div>

                <div className="dash-stat-grid">
                  <div className="dash-stat"><span className="stat-icon stat-blue">🎓</span><small>Wanafunzi</small><strong>Usimamizi</strong><em>● Taarifa</em></div>
                  <div className="dash-stat"><span className="stat-icon stat-green">👨‍🏫</span><small>Walimu</small><strong>Usimamizi</strong><em>● Taarifa</em></div>
                  <div className="dash-stat"><span className="stat-icon stat-purple">🏫</span><small>Kampasi</small><strong>Usimamizi</strong><em>● Taarifa</em></div>
                  <div className="dash-stat"><span className="stat-icon stat-orange">📚</span><small>Masomo</small><strong>Upangaji</strong><em>● Taarifa</em></div>
                </div>

                <div className="dash-lower">
                  <div className="chart-card">
                    <div className="chart-heading"><strong>Muonekano wa ripoti</strong><span>•••</span></div>
                    <div className="chart">
                      {[35, 55, 43, 72, 58, 88, 68, 96, 76, 90, 65, 82].map((height, i) => (
                        <div className="chart-column" key={i}><i style={{ height: `${height}%` }} /></div>
                      ))}
                    </div>
                    <div className="chart-months"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>Mei</span><span>Jun</span></div>
                  </div>
                  <div className="progress-card">
                    <strong>Muhtasari</strong>
                    <div className="progress-ring"><span>✓</span></div>
                    <small>Ufuatiliaji wa shule</small>
                  </div>
                </div>
              </div>
            </div>

            <div className="floating-card floating-card-bottom">
              <span className="float-icon">🔒</span>
              <div><strong>Taarifa salama</strong><small>Ufikiaji unaodhibitiwa</small></div>
            </div>
          </div>
        </section>

        <section className="trust-strip">
          <div><span>◈</span> Jukwaa moja</div>
          <div><span>ϟ</span> Usimamizi rahisi</div>
          <div><span>♧</span> Shule na kampasi nyingi</div>
          <div><span>♙</span> Ufikiaji salama</div>
        </section>

        <section className="services-section" id="huduma">
          <div className="section-heading">
            <span className="eyebrow">HUDUMA ZA SHULEHUB</span>
            <h2>Kila kitu muhimu.<br /><span>Sehemu moja.</span></h2>
            <p>Zana zinazolenga kurahisisha usimamizi na uendeshaji wa shule yako.</p>
          </div>

          <div className="services-grid">
            {services.map((service) => (
              <article className="service-card" key={service.title}>
                <div className={`service-icon ${service.color}`}>{service.icon}</div>
                <div className="service-card-content">
                  <h3>{service.title}</h3>
                  <p>{service.desc}</p>
                </div>
                <span className="service-arrow">↗</span>
              </article>
            ))}
          </div>
          <p className="roadmap-note">Huduma zinaendelea kujengwa na kuboreshwa kadri mfumo unavyoendelea.</p>
        </section>

        <section className="benefits-section" id="faida">
          <div className="benefits-intro">
            <span className="eyebrow">IMEJENGWA KWA MAHITAJI YAKO</span>
            <h2>Kila mtumiaji ana<br />sehemu yake.</h2>
            <p>ShuleHub inalenga kurahisisha majukumu ya kila mhusika ndani ya shule.</p>
            <a href="#jiunge">Anza na ShuleHub ↗</a>
          </div>
          <div className="benefit-cards">
            {benefits.map((benefit) => (
              <article className="benefit-card" key={benefit.title}>
                <div>{benefit.icon}</div>
                <h3>{benefit.title}</h3>
                <p>{benefit.desc}</p>
                <span>✓ Imeandaliwa kwa jukumu lako</span>
              </article>
            ))}
          </div>
        </section>

        <section className="how-section" id="jinsi-inavyofanya-kazi">
          <div className="section-heading">
            <span className="eyebrow">ANZA KWA URAHISI</span>
            <h2>Hatua chache za kuanza.</h2>
            <p>Jiunge na ShuleHub na uandae mazingira ya usimamizi wa shule yako.</p>
          </div>
          <div className="how-grid">
            <article><b>01</b><div className="step-icon">🏫</div><h3>Sajili shule</h3><p>Weka jina la shule na taarifa muhimu za usajili.</p></article>
            <article><b>02</b><div className="step-icon">⚙️</div><h3>Sanidi mfumo</h3><p>Chagua ngazi za elimu, kampasi na masomo.</p></article>
            <article><b>03</b><div className="step-icon">🚀</div><h3>Anza usimamizi</h3><p>Katibu asajili walimu na wanafunzi wa kampasi yake.</p></article>
          </div>
        </section>

        <section className="join-section" id="jiunge">
          <div className="join-decoration">🎓</div>
          <div>
            <span>SHULEHUB</span>
            <h2>Shule yako inastahili usimamizi bora.</h2>
            <p>Jisajili na uanze kuandaa mfumo wa shule yako.</p>
          </div>
          <button type="button" onClick={openRegister}>Jisajili Shule Sasa <span>→</span></button>
        </section>

        <section className="access-section" id="ingia">
          <div className="access-icon">🔐</div>
          <h2>Karibu ShuleHub</h2>
          <p>Chagua njia unayotaka kutumia kujiunga au kuingia ShuleHub.</p>
          <div className="overview-auth-tabs">
            <button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => setAuthMode('register')}>Jisajili</button>
            <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>Ingia</button>
          </div>
          <form className="overview-email-form" onSubmit={e => { e.preventDefault(); void onEmailAuth(email.trim(), password, authMode === 'register') }}>
            <label>Email<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="jina@example.com" /></label>
            <label>Password<input type="password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="Angalau herufi 6" /></label>
            <button type="submit" className="overview-google-button" disabled={busy}>{busy ? 'Inachakata…' : authMode === 'register' ? 'Jisajili kwa Email' : 'Ingia kwa Email'} <span>↗</span></button>
          </form>
          <div className="overview-auth-divider"><span>AU</span></div>
          <button type="button" className="overview-google-button" onClick={onSignIn} disabled={busy}>{busy ? "Inaelekeza Google..." : "Continue with Google"} <span>↗</span></button>
          {error && <p className="overview-auth-error">{error}</p>}
        </section>
      </main>

{/* MFANO WA RIPOTI NA TIMETABLE */}
<section className="overview-section examples-section" id="mifano">
  <div className="section-heading">
    <span className="section-tag">MIFANO YA MATUMIZI</span>
    <h2>Ripoti na ratiba kwa urahisi</h2>
    <p>Shule inaweza kusimamia taarifa za wanafunzi na ratiba za masomo sehemu moja.</p>
  </div>

  <div className="examples-grid">
    <div className="example-card">
      <h3>Ripoti ya matokeo ya mwanafunzi</h3>
      <p className="example-muted">Muhula wa kwanza · Kidato cha pili</p>
      <div className="student-report">
        <div><span>Jina</span><strong>Amina Juma</strong></div>
        <div><span>Namba</span><strong>SHS/024/2026</strong></div>
        <div><span>Hisabati</span><strong>85</strong></div>
        <div><span>Kiingereza</span><strong>78</strong></div>
        <div><span>Biology</span><strong>82</strong></div>
        <div><span>Kiswahili</span><strong>90</strong></div>
      </div>
      <div className="report-result">
        <span>Wastani: 83.75%</span>
        <strong>Daraja A</strong>
      </div>
      <p className="example-note">Mfano wa ripoti, si taarifa halisi za mwanafunzi.</p>
    </div>

    <div className="example-card">
      <h3>Ratiba ya masomo</h3>
      <p className="example-muted">Kidato cha pili · Mfano wa timetable</p>
      <div className="timetable-wrap">
        <table className="sample-timetable">
          <thead>
            <tr><th>Siku</th><th>08:00</th><th>10:00</th><th>12:00</th></tr>
          </thead>
          <tbody>
            <tr><td>Jumatatu</td><td>Hisabati</td><td>Kiingereza</td><td>Biology</td></tr>
            <tr><td>Jumanne</td><td>Kiswahili</td><td>Historia</td><td>Hisabati</td></tr>
            <tr><td>Jumatano</td><td>Biology</td><td>Jiografia</td><td>Kiingereza</td></tr>
            <tr><td>Alhamisi</td><td>Historia</td><td>Hisabati</td><td>Kiswahili</td></tr>
            <tr><td>Ijumaa</td><td>Jiografia</td><td>Biology</td><td>Historia</td></tr>
          </tbody>
        </table>
      </div>
      <p className="example-note">Mfano wa ratiba ya masomo.</p>
    </div>
  </div>
</section>

{/* ANWANI TATU ZA KILA SHULE */}
<section className="overview-section school-links-section" id="school-links">
  <div className="section-heading">
    <span className="section-tag">MFUMO WA SHULE</span>
    <h2>Shule yako inapata tovuti tatu tofauti</h2>
    <p>Baada ya usajili, ShuleHub itakutengenezea anwani tatu zenye jina la shule yako.</p>
  </div>

  <div className="school-links-card">
    <div className="school-link-item">
      <div className="school-link-icon">🌐</div>
      <div>
        <h3>Tovuti ya shule</h3>
        <code>mwishowashamba-sec-school.pages.dev</code>
        <p>Kwa taarifa za shule na wageni wanaotembelea tovuti.</p>
      </div>
    </div>
    <div className="school-link-item">
      <div className="school-link-icon">🏫</div>
      <div>
        <h3>Secretary Portal</h3>
        <code>mwishowashamba-secretary.pages.dev</code>
        <p>Kwa usajili na usimamizi wa wanafunzi, walimu na taarifa za shule.</p>
      </div>
    </div>
    <div className="school-link-item">
      <div className="school-link-icon">👩‍🏫</div>
      <div>
        <h3>Teachers Portal</h3>
        <code>mwishowashamba-teachers.pages.dev</code>
        <p>Kwa walimu kupata huduma na taarifa zinazohusu kazi zao.</p>
      </div>
    </div>
  </div>
  <p className="school-links-note">
    Haya ni majina ya mfano. Anwani halisi zitatengenezwa kwa kutumia jina la shule wakati wa usajili na kuhakikiwa kuwa hazijatumika.
  </p>
</section>
      <footer className="overview-footer" id="kuhusu">
        <a className="overview-brand" href="#">
          <span className="brand-mark"><span>🎓</span></span>
          <span>Shule<span className="brand-accent">Hub</span></span>
        </a>
        <p>Kurahisisha usimamizi wa shule.</p>
        <div className="footer-links"><a href="#huduma">Huduma</a><a href="#faida">Faida</a><a href="#jinsi-inavyofanya-kazi">Jinsi inavyofanya kazi</a></div>
        <span>© 2026 ShuleHub. Haki zote zimehifadhiwa.</span>
      </footer>
    </div>
  )
}

export default Overview
