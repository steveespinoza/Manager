import { useEffect, useRef } from 'react'

type Props = {
  title: string
  items: [label: string, value: string][]
  saving: boolean
  onConfirm: () => void
  onBack: () => void
}

export default function ConfirmDialog({ title, items, saving, onConfirm, onBack }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onBack()
      }}
    >
      <h2 id="confirm-title">{title}</h2>
      <dl>
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="note">Revisa los datos: por ahora no se podrán editar ni eliminar.</p>
      <div className="actions">
        <button className="secondary" onClick={onBack} disabled={saving}>
          Volver
        </button>
        <button onClick={onConfirm} disabled={saving}>
          {saving ? 'Guardando…' : 'Confirmar'}
        </button>
      </div>
    </dialog>
  )
}
