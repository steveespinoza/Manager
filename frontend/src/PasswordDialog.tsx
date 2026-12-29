import { useState, type FormEvent } from 'react'
import { api, type Owner } from './api'
import Field from './Field'
import Modal from './Modal'

type Props = { owner: Owner; onSaved: () => void; onClose: () => void }

export default function PasswordDialog({ owner, onSaved, onClose }: Props) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = new FormData(event.currentTarget).get('password')
    setSaving(true)
    try {
      await api(`/owners/${owner.id}/password`, { password }, 'PUT')
      onSaved()
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal title="Asignar nueva contraseña" busy={saving} onClose={onClose}>
      <form onSubmit={submit}>
        <p>
          <strong>{owner.full_name}</strong> ({owner.email})
        </p>
        <Field
          label="Nueva contraseña (mínimo 8 caracteres)"
          name="password"
          type="password"
          minLength={8}
          autoComplete="new-password"
        />
        <p className="note warning">
          La contraseña anterior dejará de funcionar y se cerrarán sus sesiones abiertas. El sistema no envía correos:
          comunícale tú la nueva.
        </p>
        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button disabled={saving}>{saving ? 'Guardando…' : 'Cambiar contraseña'}</button>
        </div>
      </form>
    </Modal>
  )
}
