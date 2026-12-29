import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Consumption, Service } from '../api'
import ConsumptionForm from '../ConsumptionForm'
import { formatDate, formatMoney, formatPeriod } from '../format'
import { useLoad } from '../useLoad'
import { useBuilding } from './BuildingLayout'

export default function Consumptions() {
  const { building } = useBuilding()
  const services = useLoad<Service[]>(`/buildings/${building.id}/services`)
  const consumptions = useLoad<Consumption[]>(`/buildings/${building.id}/consumptions`)
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState(0)

  return (
    // Al empezar otro registro, el aviso del anterior ya no corresponde.
    <div className="narrow" onChange={() => setMessage('')}>
      {services.error && <p className="error">{services.error}</p>}
      {!services.data ? (
        !services.error && <p>Cargando…</p>
      ) : services.data.length === 0 ? (
        <>
          <h1>Registrar consumo</h1>
          <p className="note">
            Este edificio todavía no tiene servicios. <Link to={`/edificios/${building.id}/servicios`}>Crea el primero</Link>{' '}
            para registrar su consumo.
          </p>
        </>
      ) : (
        // La clave vacía el formulario después de cada registro.
        <ConsumptionForm
          key={saved}
          buildingId={building.id}
          numUnits={building.num_units}
          services={services.data}
          onSaved={(text) => {
            setMessage(text)
            setSaved(saved + 1)
            consumptions.reload()
          }}
        />
      )}
      <p role="status" className={message && 'note success'}>
        {message}
      </p>

      <h2>Consumos registrados</h2>
      {consumptions.error && <p className="error">{consumptions.error}</p>}
      {consumptions.data?.length === 0 && <p>Todavía no hay consumos registrados.</p>}
      {!!consumptions.data?.length && (
        <ul className="units">
          {consumptions.data.map((c) => (
            <li key={c.id} className="consumption">
              <div>
                <strong>{c.service_name}</strong> <span className="badge caps">{formatPeriod(c.month, c.year)}</span>
                <div>
                  Del {formatDate(c.issue_date)} al {formatDate(c.due_date)}
                </div>
              </div>
              <div>
                <strong>{formatMoney(c.amount)}</strong>
                <div>{formatMoney(c.amount_per_unit)} por departamento</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
