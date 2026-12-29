import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import type { Building, User } from './api'
import Icon from './Icon'

export type Account = { user: User; onLogout: () => void }
type Props = { account: Account; building?: Pick<Building, 'id' | 'name'>; children: ReactNode }

export default function AdminLayout({ account, building, children }: Props) {
  const { user, onLogout } = account
  const { key } = useLocation()
  // Menú del celular: guarda en qué página se abrió, así se cierra solo al pasar a otra.
  const [openedAt, setOpenedAt] = useState<string | null>(null)
  const open = openedAt === key
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeButton.current?.focus()
    return () => menuButton.current?.focus()
  }, [open])

  return (
    <div
      className={open ? 'layout menu-open' : 'layout'}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') setOpenedAt(null)
      }}
    >
      <header className="topbar">
        <Link to="/">MANAGER</Link>
        <button
          ref={menuButton}
          className="secondary"
          aria-label="Abrir menú"
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpenedAt(key)}
        >
          <Icon name="menu" />
        </button>
      </header>
      <aside className="sidebar" id="sidebar">
        <div className="sidebar-top">
          <Link className="brand" to="/">
            MANAGER
          </Link>
          <button ref={closeButton} className="secondary" aria-label="Cerrar menú" onClick={() => setOpenedAt(null)}>
            <Icon name="close" />
          </button>
        </div>
        <div className="account">
          <span className="avatar" aria-hidden="true">
            {user.full_name.charAt(0).toUpperCase()}
          </span>
          <div>
            <strong>{user.full_name}</strong>
            <span className="caps">Admin</span>
          </div>
        </div>
        {building && (
          <div className="current">
            <Link className="button secondary" to="/">
              ← Edificios
            </Link>
            <span className="caps">Edificio</span>
            <strong>{building.name}</strong>
          </div>
        )}
        <nav aria-label="Menú principal">
          {building ? (
            <>
              <NavLink to={`/edificios/${building.id}`} end>
                <Icon name="panel" />
                Panel de Control
              </NavLink>
              <NavLink to={`/edificios/${building.id}/unidades`}>
                <Icon name="unit" />
                Unidades
              </NavLink>
              <NavLink to={`/edificios/${building.id}/servicios`}>
                <Icon name="service" />
                Servicios
              </NavLink>
              <NavLink to={`/edificios/${building.id}/consumos`}>
                <Icon name="consumption" />
                Registrar consumo
              </NavLink>
              <NavLink to={`/edificios/${building.id}/reporte`}>
                <Icon name="report" />
                Reporte de gastos
              </NavLink>
            </>
          ) : (
            <NavLink to="/" end>
              <Icon name="building" />
              Edificios
            </NavLink>
          )}
        </nav>
        <button className="secondary" onClick={onLogout}>
          <Icon name="exit" />
          Salir
        </button>
      </aside>
      <main>{children}</main>
    </div>
  )
}
