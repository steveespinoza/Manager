import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import type { Building } from './api'

type Props = { building?: Pick<Building, 'id' | 'name'>; children: ReactNode }

export default function AdminLayout({ building, children }: Props) {
  return (
    <div className="layout">
      <nav className="sidebar" aria-label="Menú principal">
        <NavLink to="/" end>
          Edificios
        </NavLink>
        {building && (
          <>
            <strong>{building.name}</strong>
            <NavLink to={`/edificios/${building.id}`} end>
              Panel de Control
            </NavLink>
            <NavLink to={`/edificios/${building.id}/unidades`}>Unidades</NavLink>
          </>
        )}
      </nav>
      <main>{children}</main>
    </div>
  )
}
