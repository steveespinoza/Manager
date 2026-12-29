import Modal from './Modal'

type Props = {
  title: string
  items: [label: string, value: string][]
  saving: boolean
  onConfirm: () => void
  onBack: () => void
}

export default function ConfirmDialog({ title, items, saving, onConfirm, onBack }: Props) {
  return (
    <Modal title={title} busy={saving} onClose={onBack}>
      <dl>
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="note warning">Revisa los datos: por ahora no se podrán editar ni eliminar.</p>
      <div className="actions">
        <button className="secondary" onClick={onBack} disabled={saving}>
          Volver
        </button>
        <button onClick={onConfirm} disabled={saving}>
          {saving ? 'Guardando…' : 'Confirmar'}
        </button>
      </div>
    </Modal>
  )
}
