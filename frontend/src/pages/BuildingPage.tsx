import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type BuildingDetail, type Owner } from '../api'
import Field from '../Field'
import { useLoad } from '../useLoad'

export default function BuildingPage() {
  const { id } = useParams()
  const { data: building, error, reload } = useLoad<BuildingDetail>(`/buildings/${id}`)

  if (error) return <p className="error">{error}</p>
  if (!building) return <p>Cargando…</p>

  return (
    <>
      <Link to="/">← Edificios</Link>
      <h1>{building.name}</h1>
      <p>
        {building.address} · {building.units_created} de {building.num_units} departamentos
      </p>

      {building.units.length > 0 && (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Unidad</th>
                <th>Propietario</th>
                <th>Correo</th>
                <th>Celular</th>
              </tr>
            </thead>
            <tbody>
              {building.units.map((unit) => (
                <tr key={unit.id}>
                  <td>{unit.number}</td>
                  <td>{unit.owner.full_name}</td>
                  <td>{unit.owner.email}</td>
                  <td>{unit.owner.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {building.units_created < building.num_units ? (
        <UnitForm buildingId={building.id} onSaved={reload} />
      ) : (
        <p>Ya se registraron todos los departamentos de este edificio.</p>
      )}
    </>
  )
}

function UnitForm({ buildingId, onSaved }: { buildingId: number; onSaved: () => void }) {
  const [email, setEmail] = useState('')
  const [existing, setExisting] = useState<Owner | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function lookup() {
    if (!email.includes('@')) return
    setExisting(await api<Owner | null>(`/owners/lookup?email=${encodeURIComponent(email)}`).catch(() => null))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    if (!window.confirm(`¿Registrar la unidad «${data.number}»? Por ahora no se podrá editar ni eliminar.`)) return
    setSaving(true)
    try {
      await api(`/buildings/${buildingId}/units`, data)
      form.reset()
      setEmail('')
      setExisting(null)
      setError('')
      onSaved()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>Agregar departamento</h2>
      <Field label="Número o nombre de la unidad" name="number" maxLength={50} />
      <Field
        label="Correo del propietario (usuario de ingreso)"
        name="owner_email"
        type="email"
        autoComplete="off"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value)
          setExisting(null)
        }}
        onBlur={lookup}
      />
      {existing ? (
        <p className="note">
          Propietario ya registrado: <strong>{existing.full_name}</strong> ({existing.phone}). Se le asignará esta
          unidad y conserva su contraseña.
        </p>
      ) : (
        <>
          <Field label="Nombre completo del propietario" name="owner_name" maxLength={150} />
          <Field
            label="Contraseña del propietario (mínimo 8 caracteres)"
            name="owner_password"
            type="password"
            minLength={8}
            autoComplete="new-password"
          />
          <Field label="Celular del propietario" name="owner_phone" type="tel" maxLength={30} />
        </>
      )}
      {error && <p className="error">{error}</p>}
      <button disabled={saving}>Agregar departamento</button>
    </form>
  )
}
