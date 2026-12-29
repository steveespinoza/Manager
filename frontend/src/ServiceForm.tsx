import { useState, type FormEvent } from 'react'
import { api } from './api'
import ConfirmDialog from './ConfirmDialog'
import Field from './Field'
import Modal from './Modal'

type Props = { buildingId: number; onSaved: () => void; onClose: () => void }

export default function ServiceForm({ buildingId, onSaved, onClose }: Props) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState('')

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // El navegador acepta un campo obligatorio que solo tiene espacios.
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    setError(name ? '' : 'Escribe el nombre del servicio')
    setPending(name)
  }

  async function save() {
    setSaving(true)
    try {
      await api(`/buildings/${buildingId}/services`, { name: pending })
      onSaved()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
      setPending('')
    }
  }

  return (
    <>
      <Modal title="Crear servicio" busy={saving} onClose={onClose}>
        <form onSubmit={review}>
          <Field label="Nombre del servicio *" name="name" maxLength={100} placeholder="Ej. Limpieza" autoComplete="off" />
          {error && <p className="error">{error}</p>}
          <div className="actions">
            <button type="button" className="secondary" onClick={onClose}>
              Cancelar
            </button>
            <button>Continuar</button>
          </div>
        </form>
      </Modal>

      {pending && (
        <ConfirmDialog
          title="¿Crear este servicio?"
          items={[['Nombre del servicio', pending]]}
          saving={saving}
          onConfirm={save}
          onBack={() => setPending('')}
        />
      )}
    </>
  )
}
