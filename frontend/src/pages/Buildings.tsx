import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type Building } from '../api'
import Field from '../Field'
import { useLoad } from '../useLoad'

export default function Buildings() {
  const { data: buildings, error, reload } = useLoad<Building[]>('/buildings')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    if (!window.confirm(`¿Registrar «${data.name}»? Por ahora no se podrá editar ni eliminar.`)) return
    setSaving(true)
    try {
      await api('/buildings', { ...data, num_units: Number(data.num_units) })
      form.reset()
      setFormError('')
      reload()
    } catch (e) {
      setFormError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <h1>Edificios</h1>
      {error && <p className="error">{error}</p>}
      {buildings?.length === 0 && <p>Todavía no hay edificios registrados.</p>}
      <ul className="cards">
        {buildings?.map((b) => (
          <li key={b.id}>
            <Link to={`/edificios/${b.id}`}>{b.name}</Link>
            <div>{b.address}</div>
            <small>
              {b.units_created} de {b.num_units} departamentos
            </small>
          </li>
        ))}
      </ul>

      <form onSubmit={submit}>
        <h2>Registrar edificio</h2>
        <fieldset>
          <legend>Datos generales</legend>
          <Field label="Nombre" name="name" maxLength={150} placeholder="Ej. Condominio Las Palmas" />
          <Field label="Dirección" name="address" maxLength={250} placeholder="Ej. Av. Principal 123" />
          <Field label="N° de departamentos (1 a 30)" name="num_units" type="number" min={1} max={30} />
        </fieldset>
        <fieldset>
          <legend>Instrucciones de pago (facturación)</legend>
          <Field label="Banco" name="bank" maxLength={100} placeholder="Ej. BCP" />
          <Field label="N° de cuenta" name="account_number" maxLength={40} />
          <Field label="CCI" name="cci" maxLength={40} />
          <Field label="Titular / Razón social" name="account_holder" maxLength={150} />
          <Field label="Correo de contacto" name="contact_email" type="email" />
        </fieldset>
        {formError && <p className="error">{formError}</p>}
        <button disabled={saving}>Registrar edificio</button>
      </form>
    </>
  )
}
