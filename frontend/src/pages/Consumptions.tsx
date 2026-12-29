import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Service } from '../api'
import ConsumptionForm from '../ConsumptionForm'
import { useLoad } from '../useLoad'
import { useBuilding } from './BuildingLayout'

export default function Consumptions() {
  const { building } = useBuilding()
  const services = useLoad<Service[]>(`/buildings/${building.id}/services`)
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
          }}
        />
      )}
      <p role="status" className={message && 'note success'}>
        {message && (
          <>
            {message} <Link to={`/edificios/${building.id}/reporte`}>Ver el reporte de gastos</Link>
          </>
        )}
      </p>
    </div>
  )
}
