import { useState } from 'react'
import type { Service } from '../api'
import PageHeader from '../PageHeader'
import ServiceForm from '../ServiceForm'
import { useLoad } from '../useLoad'
import { useBuilding } from './BuildingLayout'

export default function Services() {
  const { building } = useBuilding()
  const { data: services, error, reload } = useLoad<Service[]>(`/buildings/${building.id}/services`)
  const [adding, setAdding] = useState(false)

  return (
    <>
      <PageHeader title="Servicios">
        <button onClick={() => setAdding(true)}>+ Crear servicio</button>
      </PageHeader>
      <p>El costo de cada servicio se repartirá en partes iguales entre los departamentos.</p>
      {error ? <p className="error">{error}</p> : !services && <p>Cargando…</p>}
      {services?.length === 0 && <p>Todavía no hay servicios creados.</p>}
      {!!services?.length && (
        <ul className="units">
          {services.map((service) => (
            <li key={service.id}>
              <strong>{service.name}</strong>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <ServiceForm
          buildingId={building.id}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            reload()
          }}
        />
      )}
    </>
  )
}
