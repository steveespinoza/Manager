import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type Service } from './api'
import ConfirmDialog from './ConfirmDialog'
import Field from './Field'
import { formatDate, formatMoney, formatPeriod, MONTHS } from './format'
import SelectField from './SelectField'

const YEARS = [2026, 2027, 2028, 2029]

type NewConsumption = {
  service_id: number
  amount: string
  month: number
  year: number
  issue_date: string
  due_date: string
}
type Props = { buildingId: number; numUnits: number; services: Service[]; onSaved: (message: string) => void }

export default function ConsumptionForm({ buildingId, numUnits, services, onSaved }: Props) {
  const today = new Date()
  const [serviceId, setServiceId] = useState(services[0].id)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState<NewConsumption | null>(null)

  const service = services.find((s) => s.id === serviceId)!.name
  // Solo es una vista previa: la API calcula el valor que se muestra después. Se redondea en céntimos, igual que ella.
  const perUnit = formatMoney(Math.round(Math.round(Number(amount) * 100) / numUnits) / 100)

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = new FormData(event.currentTarget)
    const issue_date = String(input.get('issue_date'))
    const due_date = String(input.get('due_date'))
    // Las fechas AAAA-MM-DD se pueden comparar como texto.
    if (due_date < issue_date) {
      setError('La fecha de vencimiento no puede ser anterior a la de emisión')
      return
    }
    setError('')
    setPending({
      service_id: serviceId,
      amount,
      month: Number(input.get('month')),
      year: Number(input.get('year')),
      issue_date,
      due_date,
    })
  }

  async function save(data: NewConsumption) {
    setSaving(true)
    try {
      await api(`/buildings/${buildingId}/consumptions`, data)
      onSaved(`Se registró el consumo de ${service} de ${formatPeriod(data.month, data.year)}.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
      setPending(null)
    }
  }

  return (
    <>
      <form onSubmit={review}>
        <div className="form-title">
          <Link className="button secondary" to={`/edificios/${buildingId}`} aria-label="Volver al Panel de Control">
            ←
          </Link>
          <h1>Registrar consumo</h1>
        </div>
        <div className="pair">
          <SelectField
            label="Tipo de servicio *"
            value={serviceId}
            onChange={(e) => setServiceId(Number(e.target.value))}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <Field
            label="Monto total a prorratear (S/) *"
            type="number"
            inputMode="decimal"
            min="0.01"
            max="99999999.99"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <p role="status" className={Number(amount) > 0 ? 'note' : undefined}>
          {Number(amount) > 0 && (
            <>
              Por departamento: <strong>{perUnit}</strong> (monto dividido entre {numUnits}, el total del edificio).
            </>
          )}
        </p>
        <fieldset className="period">
          <legend>Periodo contable asignado</legend>
          <div className="pair">
            <SelectField label="Mes de facturación *" name="month" defaultValue={today.getMonth() + 1}>
              {MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Año de facturación *"
              name="year"
              defaultValue={YEARS.includes(today.getFullYear()) ? today.getFullYear() : YEARS[0]}
            >
              {YEARS.map((year) => (
                <option key={year}>{year}</option>
              ))}
            </SelectField>
          </div>
        </fieldset>
        <div className="pair">
          <Field label="Fecha de emisión / inicio del recibo *" name="issue_date" type="date" max="9999-12-31" />
          <Field label="Fecha de vencimiento / fin del recibo *" name="due_date" type="date" max="9999-12-31" />
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="wide">Registrar consumo de {service}</button>
      </form>

      {pending && (
        <ConfirmDialog
          title="¿Registrar este consumo?"
          items={[
            ['Servicio', service],
            ['Monto total', formatMoney(pending.amount)],
            ['Por departamento', `${perUnit} (entre ${numUnits})`],
            ['Periodo', formatPeriod(pending.month, pending.year)],
            ['Emisión / inicio', formatDate(pending.issue_date)],
            ['Vencimiento / fin', formatDate(pending.due_date)],
          ]}
          saving={saving}
          onConfirm={() => save(pending)}
          onBack={() => setPending(null)}
        />
      )}
    </>
  )
}
