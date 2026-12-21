import { useState } from 'react'
import {
  Activity, Bell, BookOpen, Building2, ChevronDown,
  ChevronRight, GraduationCap, LayoutDashboard, Menu,
  Search, Settings, ShieldCheck, Users, UserRound,
  X, Plus, ArrowUpRight, School, BookMarked,
  ClipboardList, CircleHelp, LogOut
} from 'lucide-react'

type Page = {
  title: string
  subtitle: string
}

const pages: Record<string, Page> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Muhtasari wa mfumo wako wa ShuleHub.'
  },
  schools: {
    title: 'Shule Zangu',
    subtitle: 'Sajili na simamia shule zako.'
  },
  branches: {
    title: 'Kampasi na Matawi',
    subtitle: 'Simamia kampasi na matawi ya shule.'
  },
  teachers: {
    title: 'Walimu',
    subtitle: 'Usimamizi wa taarifa za walimu.'
  },
  students: {
    title: 'Wanafunzi',
    subtitle: 'Usimamizi wa taarifa za wanafunzi.'
  },
  subjects: {
    title: 'Masomo',
    subtitle: 'Panga masomo kulingana na ngazi za elimu.'
  },
  settings: {
    title: 'Mipangilio',
    subtitle: 'Mipangilio ya akaunti na mfumo.'
  }
}

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')

  const page = pages[activePage]

  const navigate = (id: string) => {
    setActivePage(id)
    setSidebarOpen(false)
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Funga menyu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <GraduationCap size={25} />
          </div>
          <div>
            <div className="brand-name">ShuleHub</div>
            <div className="brand-caption">SCHOOL MANAGEMENT</div>
          </div>
          <button className="mobile-close" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-icon"><Building2 size={18} /></div>
          <div className="workspace-info">
            <span>Workspace</span>
            <strong>ShuleHub Admin</strong>
          </div>
          <ChevronDown size={16} />
        </div>

        <div className="nav-label">MENU KUU</div>
        <nav className="navigation">
          <button
            className={`nav-item ${activePage === 'dashboard' ? 'active' : ''}`}
            onClick={() => navigate('dashboard')}
          >
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </button>

          <div className="nav-label nav-label-spaced">USIMAMIZI WA SHULE</div>

          <button
            className={`nav-item ${activePage === 'schools' ? 'active' : ''}`}
            onClick={() => navigate('schools')}
          >
            <School size={19} />
            <span>Shule Zangu</span>
            <ChevronRight className="nav-arrow" size={15} />
          </button>

          <button
            className={`nav-item ${activePage === 'branches' ? 'active' : ''}`}
            onClick={() => navigate('branches')}
          >
            <Building2 size={19} />
            <span>Kampasi na Matawi</span>
          </button>

          <button
            className={`nav-item ${activePage === 'teachers' ? 'active' : ''}`}
            onClick={() => navigate('teachers')}
          >
            <Users size={19} />
            <span>Walimu</span>
          </button>

          <button
            className={`nav-item ${activePage === 'students' ? 'active' : ''}`}
            onClick={() => navigate('students')}
          >
            <GraduationCap size={19} />
            <span>Wanafunzi</span>
          </button>

          <button
            className={`nav-item ${activePage === 'subjects' ? 'active' : ''}`}
            onClick={() => navigate('subjects')}
          >
            <BookOpen size={19} />
            <span>Masomo</span>
          </button>

          <div className="nav-label nav-label-spaced">MFUMO</div>

          <button
            className={`nav-item ${activePage === 'settings' ? 'active' : ''}`}
            onClick={() => navigate('settings')}
          >
            <Settings size={19} />
            <span>Mipangilio</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={19} /></div>
            <strong>Unahitaji msaada?</strong>
            <p>Tembelea kituo chetu cha msaada.</p>
            <button onClick={() => alert('Kituo cha msaada kitaongezwa hivi karibuni.')}>
              Pata msaada <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="sidebar-user">
            <div className="avatar">SA</div>
            <div className="sidebar-user-info">
              <strong>System Admin</strong>
              <span>Administrator</span>
            </div>
            <button aria-label="Toka"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              aria-label="Fungua menyu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div className="breadcrumb">
              <span>ShuleHub</span>
              <ChevronRight size={15} />
              <strong>{page.title}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <label className="search-box">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tafuta..."
              />
              <kbd>⌘ K</kbd>
            </label>
            <button className="notification-button" aria-label="Taarifa">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
            <div className="top-profile">
              <div className="avatar">SA</div>
              <div>
                <strong>System Admin</strong>
                <span>Administrator</span>
              </div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">SHULEHUB MANAGEMENT</div>
              <h1>{activePage === 'dashboard' ? 'Karibu ShuleHub 👋' : page.title}</h1>
              <p>{activePage === 'dashboard' ? 'Simamia shughuli za shule zako kupitia sehemu moja.' : page.subtitle}</p>
            </div>

            <button className="primary-button" onClick={() => navigate('schools')}>
              <Plus size={18} />
              Sajili shule
            </button>
          </section>

          {activePage === 'dashboard' ? (
            <>
              <section className="stats-grid">
                <StatCard
                  icon={<School size={21} />}
                  label="Jumla ya shule"
                  value="—"
                  note="Shule zilizosajiliwa"
                  tone="blue"
                />
                <StatCard
                  icon={<Building2 size={21} />}
                  label="Kampasi na matawi"
                  value="—"
                  note="Matawi yote"
                  tone="purple"
                />
                <StatCard
                  icon={<Users size={21} />}
                  label="Walimu"
                  value="—"
                  note="Walimu waliosajiliwa"
                  tone="green"
                />
                <StatCard
                  icon={<GraduationCap size={21} />}
                  label="Wanafunzi"
                  value="—"
                  note="Wanafunzi waliosajiliwa"
                  tone="orange"
                />
              </section>

              <section className="dashboard-grid">
                <div className="panel main-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Muhtasari wa shule</h2>
                      <p>Taarifa za usimamizi wa shule zako.</p>
                    </div>
                    <button className="text-button" onClick={() => navigate('schools')}>
                      Angalia zote <ArrowUpRight size={15} />
                    </button>
                  </div>

                  <div className="empty-state">
                    <div className="empty-icon"><School size={29} /></div>
                    <h3>Bado hakuna shule</h3>
                    <p>Anza kwa kusajili shule yako ili uweze kusimamia kampasi, walimu na wanafunzi.</p>
                    <button className="primary-button" onClick={() => navigate('schools')}>
                      <Plus size={17} /> Sajili shule ya kwanza
                    </button>
                  </div>
                </div>

                <div className="right-column">
                  <div className="panel quick-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Vitendo vya haraka</h2>
                        <p>Anza hapa</p>
                      </div>
                    </div>
                    <QuickAction
                      icon={<School size={18} />}
                      title="Sajili shule"
                      description="Ongeza shule mpya"
                      onClick={() => navigate('schools')}
                    />
                    <QuickAction
                      icon={<Building2 size={18} />}
                      title="Ongeza kampasi"
                      description="Simamia matawi"
                      onClick={() => navigate('branches')}
                    />
                    <QuickAction
                      icon={<UserRound size={18} />}
                      title="Usimamizi wa walimu"
                      description="Angalia walimu"
                      onClick={() => navigate('teachers')}
                    />
                    <QuickAction
                      icon={<BookMarked size={18} />}
                      title="Panga masomo"
                      description="Masomo ya shule"
                      onClick={() => navigate('subjects')}
                    />
                  </div>

                  <div className="system-card">
                    <div className="system-card-top">
                      <div className="system-icon"><ShieldCheck size={20} /></div>
                      <span className="system-status"><i /> Mfumo uko tayari</span>
                    </div>
                    <h3>ShuleHub System</h3>
                    <p>Sehemu za mfumo zitaunganishwa na huduma za usajili na hifadhidata.</p>
                    <div className="system-footer">
                      <Activity size={15} /> System dashboard
                    </div>
                  </div>
                </div>
              </section>

              <section className="bottom-grid">
                <div className="panel getting-started">
                  <div className="panel-heading">
                    <div>
                      <h2>Hatua za kuanza</h2>
                      <p>Fuata hatua hizi kuanza kutumia ShuleHub.</p>
                    </div>
                    <ClipboardList size={21} className="muted-icon" />
                  </div>
                  <div className="steps-list">
                    <Step number="01" title="Sajili shule" description="Weka taarifa za msingi za shule." />
                    <Step number="02" title="Ongeza kampasi" description="Sajili matawi na ngazi za elimu." />
                    <Step number="03" title="Mteue secretary" description="Mpe secretary jukumu la kusimamia kampasi." />
                  </div>
                </div>

                <div className="panel info-panel">
                  <div className="info-badge"><BookOpen size={20} /></div>
                  <h2>Usimamizi rahisi wa shule</h2>
                  <p>ShuleHub inaleta usajili na usimamizi wa shule katika mfumo mmoja.</p>
                  <button className="text-button" onClick={() => navigate('schools')}>
                    Anza kutumia <ArrowUpRight size={15} />
                  </button>
                </div>
              </section>
            </>
          ) : (
            <section className="panel section-placeholder">
              <div className="empty-icon"><Settings size={28} /></div>
              <h2>{page.title}</h2>
              <p>Sehemu hii itaandaliwa katika hatua inayofuata ya ujenzi wa ShuleHub.</p>
              <button className="primary-button" onClick={() => navigate('dashboard')}>
                Rudi Dashboard
              </button>
            </section>
          )}

          <footer className="footer">
            <span>© {new Date().getFullYear()} ShuleHub. Haki zote zimehifadhiwa.</span>
            <span>School Management Platform</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

function StatCard({
  icon, label, value, note, tone
}: {
  icon: React.ReactNode
  label: string
  value: string
  note: string
  tone: string
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  )
}

function QuickAction({
  icon, title, description, onClick
}: {
  icon: React.ReactNode
  title: string
  description: string
  onClick: () => void
}) {
  return (
    <button className="quick-action" onClick={onClick}>
      <div className="quick-icon">{icon}</div>
      <div className="quick-copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <ChevronRight size={17} />
    </button>
  )
}

function Step({
  number, title, description
}: {
  number: string
  title: string
  description: string
}) {
  return (
    <div className="step-item">
      <div className="step-number">{number}</div>
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
    </div>
  )
}

export default App
