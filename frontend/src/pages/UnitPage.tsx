import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageHeader from '../PageHeader'
import PasswordDialog from '../PasswordDialog'
import { useBuilding } from './BuildingLayout'

export default function UnitPage() {
  const { building } = useBuilding()
  const { unitId } = useParams()
  const [changing, setChanging] = useState(false)
  const [message, setMessage] = useState('')
  const unit = building.units.find((u) => String(u.id) === unitId)

  return (
    <>
      <Link to={`/edificios/${building.id}/unidades`}>← Unidades</Link>
      {unit ? (
        <>
          <PageHeader title={`Unidad ${unit.number}`} />
          <div className="columns">
            <section>
              <h2>Departamento</h2>
              <dl>
                <dt>Unidad</dt>
                <dd>{unit.number}</dd>
                <dt>Edificio</dt>
                <dd>{building.name}</dd>
                <dt>Dirección</dt>
                <dd>{building.address}</dd>
              </dl>
            </section>
            <section>
              <h2>Propietario</h2>
              <dl>
                <dt>Nombre</dt>
                <dd>{unit.owner.full_name}</dd>
                <dt>Correo</dt>
                <dd>{unit.owner.email}</dd>
                <dt>Celular</dt>
                <dd>{unit.owner.phone}</dd>
              </dl>
              <p role="status" className={message && 'note success'}>
                {message}
              </p>
              <button
                onClick={() => {
                  setMessage('')
                  setChanging(true)
                }}
              >
                Nueva contraseña
              </button>
            </section>
          </div>

          {changing && (
            <PasswordDialog
              owner={unit.owner}
              onClose={() => setChanging(false)}
              onSaved={() => {
                setMessage(`Se cambió la contraseña de ${unit.owner.full_name}.`)
                setChanging(false)
              }}
            />
          )}
        </>
      ) : (
        <p className="error">Unidad no encontrada</p>
      )}
    </>
  )
}
