import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import AdminLayout from './AdminLayout'
import { api, SESSION_EXPIRED, type User } from './api'
import Icon from './Icon'
import BuildingLayout from './pages/BuildingLayout'
import BuildingPanel from './pages/BuildingPanel'
import Buildings from './pages/Buildings'
import Consumptions from './pages/Consumptions'
import ExpenseReport from './pages/ExpenseReport'
import Login from './pages/Login'
import MyUnits from './pages/MyUnits'
import Services from './pages/Services'
import UnitPage from './pages/UnitPage'
import Units from './pages/Units'

export default function App() {
  const [user, setUser] = useState<User | null>()
  const navigate = useNavigate()

  useEffect(() => {
    const showLogin = () => setUser(null)
    window.addEventListener(SESSION_EXPIRED, showLogin)
    return () => window.removeEventListener(SESSION_EXPIRED, showLogin)
  }, [])

  useEffect(() => {
    api<User>('/auth/me').then(setUser).catch(() => setUser(null))
  }, [])

  useEffect(() => {
    if (!user) return
    // Se compara la hora en vez de usar un solo temporizador, que se detiene si la computadora se suspende.
    const expires = Date.now() + user.expires_in * 1000
    const timer = setInterval(() => {
      if (Date.now() >= expires) setUser(null)
    }, 1000)
    return () => clearInterval(timer)
  }, [user])

  if (user === undefined) return <main>Cargando…</main>
  if (!user)
    return (
      <Login
        onLogin={(u) => {
          setUser(u)
          navigate('/')
        }}
      />
    )

  async function logout() {
    await api('/auth/logout', undefined, 'POST')
    setUser(null)
  }

  if (user.role === 'admin') {
    const account = { user, onLogout: logout }
    return (
      <Routes>
        <Route
          path="/"
          element={
            <AdminLayout account={account}>
              <Buildings />
            </AdminLayout>
          }
        />
        <Route path="/edificios/:id" element={<BuildingLayout account={account} />}>
          <Route index element={<BuildingPanel />} />
          <Route path="unidades" element={<Units />} />
          <Route path="unidades/:unitId" element={<UnitPage />} />
          <Route path="servicios" element={<Services />} />
          <Route path="consumos" element={<Consumptions />} />
          <Route path="reporte" element={<ExpenseReport />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  return (
    <>
      <header>
        <Link to="/">MANAGER</Link>
        <span>
          {user.full_name}
          <button className="secondary" onClick={logout}>
            <Icon name="exit" />
            Salir
          </button>
        </span>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<MyUnits />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}
