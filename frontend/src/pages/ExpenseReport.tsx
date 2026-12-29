import { Link } from 'react-router-dom'
import type { Consumption } from '../api'
import { formatDate, formatMoney, formatPeriod } from '../format'
import Icon from '../Icon'
import PageHeader from '../PageHeader'
import { useLoad } from '../useLoad'
import { useBuilding } from './BuildingLayout'

// La API ya los envía del mes más reciente al más antiguo, y el Map conserva ese orden.
function groupByMonth(consumptions: Consumption[]) {
  const months = new Map<string, Consumption[]>()
  for (const c of consumptions) {
    const period = formatPeriod(c.month, c.year)
    months.set(period, [...(months.get(period) ?? []), c])
  }
  return [...months]
}

// Se suma en céntimos para no arrastrar errores de decimales.
const total = (consumptions: Consumption[]) =>
  consumptions.reduce((sum, c) => sum + Math.round(Number(c.amount) * 100), 0) / 100

export default function ExpenseReport() {
  const { building } = useBuilding()
  const { data, error } = useLoad<Consumption[]>(`/buildings/${building.id}/consumptions`)

  return (
    <>
      <PageHeader title="Reporte de gastos" />
      {error ? <p className="error">{error}</p> : !data && <p>Cargando…</p>}
      {data?.length === 0 && (
        <p className="note">
          Todavía no hay consumos registrados. <Link to={`/edificios/${building.id}/consumos`}>Registra el primero</Link>.
        </p>
      )}
      {data &&
        groupByMonth(data).map(([period, consumptions]) => (
          <details key={period} className="month">
            <summary>
              <Icon name="next" />
              <h2>{period}</h2>
              <span>
                Total: <strong>{formatMoney(total(consumptions))}</strong>
              </span>
            </summary>
            <ul className="units">
              {consumptions.map((c) => (
                <li key={c.id} className="consumption">
                  <div>
                    <strong>{c.service_name}</strong>
                    <div>
                      Del {formatDate(c.issue_date)} al {formatDate(c.due_date)}
                    </div>
                  </div>
                  <div>
                    <strong>{formatMoney(c.amount)}</strong>
                    <div>{formatMoney(c.amount_per_unit)} por departamento</div>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))}
    </>
  )
}
