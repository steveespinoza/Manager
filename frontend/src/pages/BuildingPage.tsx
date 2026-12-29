import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type BuildingDetail, type Owner } from '../api'
import ConfirmDialog from '../ConfirmDialog'
import Field from '../Field'
import Modal from '../Modal'
import PasswordDialog from '../PasswordDialog'
import PaymentInfo from '../PaymentInfo'
import { useLoad } from '../useLoad'

export default function BuildingPage() {
  const { id } = useParams()
  const { data: building, error, reload } = useLoad<BuildingDetail>(`/buildings/${id}`)
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState<Owner | null>(null)
  const [message, setMessage] = useState('')

  if (error) return <p className="error">{error}</p>
  if (!building) return <p>Cargando…</p>

  return (
    <>
      <Link to="/">← Edificios</Link>
      <h1>{building.name}</h1>
      <p>
        {building.address} · {building.units_created} de {building.num_units} departamentos
      </p>

      <section>
        <h2>Instrucciones de pago</h2>
        <PaymentInfo building={building} />
      </section>

      <p role="status" className={message && 'note'}>
        {message}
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
                <th>Acceso</th>
              </tr>
            </thead>
            <tbody>
              {building.units.map((unit) => (
                <tr key={unit.id}>
                  <td>{unit.number}</td>
                  <td>{unit.owner.full_name}</td>
                  <td>{unit.owner.email}</td>
                  <td>{unit.owner.phone}</td>
                  <td>
                    <button
                      className="secondary"
                      onClick={() => {
                        setMessage('')
                        setSelected(unit.owner)
                      }}
                    >
                      Nueva contraseña
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <PasswordDialog
          owner={selected}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setMessage(`Se cambió la contraseña de ${selected.full_name}.`)
            setSelected(null)
          }}
        />
      )}

      {building.units_created < building.num_units ? (
        <button
          onClick={() => {
            setMessage('')
            setAdding(true)
          }}
        >
          Agregar departamento
        </button>
      ) : (
        <p>Ya se registraron todos los departamentos de este edificio.</p>
      )}

      {adding && (
        <UnitForm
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

type NewUnit = {
  number: string
  owner_email: string
  owner_name?: string
  owner_password?: string
  owner_phone?: string
}

const findOwner = (email: string) => api<Owner | null>(`/owners/lookup?email=${encodeURIComponent(email)}`)

type UnitFormProps = { buildingId: number; onSaved: () => void; onClose: () => void }

function UnitForm({ buildingId, onSaved, onClose }: UnitFormProps) {
  const [email, setEmail] = useState('')
  const [existing, setExisting] = useState<Owner | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ unit: NewUnit; owner: Owner | null } | null>(null)

  async function lookup() {
    if (!email.includes('@')) return
    // Solo adelanta el aviso: si falla, `review` vuelve a buscar y muestra el error.
    setExisting(await findOwner(email).catch(() => null))
  }

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = new FormData(event.currentTarget)
    const value = (name: string) => String(input.get(name) ?? '').trim()
    const unit = { number: value('number'), owner_email: value('owner_email') }
    setBusy(true)
    try {
      const owner = await findOwner(unit.owner_email)
      setExisting(owner)
      const account = {
        owner_name: value('owner_name'),
        owner_password: String(input.get('owner_password') ?? ''),
        owner_phone: value('owner_phone'),
      }
      if (!unit.number || (!owner && Object.values(account).some((v) => !v))) throw new Error('Completa todos los campos')
      setError('')
      setPending({ unit: owner ? unit : { ...unit, ...account }, owner })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function save(unit: NewUnit) {
    setBusy(true)
    try {
      await api(`/buildings/${buildingId}/units`, unit)
      onSaved()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  return (
    <>
      <Modal title="Agregar departamento" busy={busy} onClose={onClose}>
        <form onSubmit={review}>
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
          <div className="actions">
            <button type="button" className="secondary" onClick={onClose} disabled={busy}>
              Cancelar
            </button>
            <button disabled={busy}>Continuar</button>
          </div>
        </form>
      </Modal>

      {pending && (
        <ConfirmDialog
          title="¿Agregar este departamento?"
          items={[
            ['Unidad', pending.unit.number],
            ['Propietario', pending.owner?.full_name ?? pending.unit.owner_name ?? ''],
            ['Cuenta', pending.owner ? 'Ya existe: conserva sus datos y su contraseña' : 'Nueva: se creará al confirmar'],
            ['Correo', pending.owner?.email ?? pending.unit.owner_email],
            ['Celular', pending.owner?.phone ?? pending.unit.owner_phone ?? ''],
          ]}
          saving={busy}
          onConfirm={() => save(pending.unit)}
          onBack={() => setPending(null)}
        />
      )}
    </>
  )
}
