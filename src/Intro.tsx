import './Intro.css'

export default function Intro() {
  return (
    <main className="splash-screen">
      <div className="splash-animation">
        <div className="splash-orbit orbit-one"><i /></div>
        <div className="splash-orbit orbit-two"><i /></div>
        <div className="splash-orbit orbit-three"><i /></div>
        <div className="splash-core" />
      </div>

      <h1 className="splash-title">SHULEHUB</h1>

      <div className="splash-loading">
        <div className="splash-loading-progress" />
      </div>
    </main>
  )
}
