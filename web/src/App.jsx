import { useEffect, useRef } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Desk from './pages/Desk.jsx'
import Evidence from './pages/Evidence.jsx'
import HelpCentre from './pages/HelpCentre.jsx'
import NotFound from './pages/NotFound.jsx'

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <path d="M4 25V12L14 4l10 8v13Z" />
      <path d="M4 15h20M4 20h20M14 4v21M9 8v17M19 8v17" />
    </svg>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const main = useRef(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="masthead">
        <p className="recorded">A recorded run: the replies come from fixed offline rules, not a live language model.</p>
        <div className="wrap masthead__inner">
          <Link to="/" className="masthead__brand"><Mark /> Glasshouse</Link>
          <nav aria-label="Main" className="masthead__nav">
            <NavLink to="/" end>Desk</NavLink>
            <NavLink to="/evidence">Evidence</NavLink>
            <NavLink to="/help-centre">Help centre</NavLink>
          </nav>
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Desk />} />
          <Route path="/evidence" element={<Evidence />} />
          <Route path="/help-centre" element={<HelpCentre />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="wrap footer__inner">
          <p><strong>Glasshouse</strong> is a support desk for an invented appliance shop. The customers and orders are invented; the model results are real.</p>
          <p>Python, FastAPI and MySQL behind; React and SCSS in front. <a href="https://github.com/Atharv1414/ai-support-desk">The code and how it was measured</a></p>
        </div>
      </footer>
    </>
  )
}
