import { type OwnerBuilding } from '../api'
import PaymentInfo from '../PaymentInfo'
import { useLoad } from '../useLoad'

export default function MyUnits() {
  const { data: buildings, error } = useLoad<OwnerBuilding[]>('/my/buildings')

  return (
    <>
      <h1>Mis departamentos</h1>
      {error && <p className="error">{error}</p>}
      {buildings?.length === 0 && <p>No tienes departamentos registrados.</p>}
      {buildings?.map((b, index) => (
        <section key={index}>
          <h2>{b.name}</h2>
          <p>{b.address}</p>
          <p>
            <strong>Unidades:</strong> {b.units.map((u) => u.number).join(', ')}
          </p>
          <h3>Instrucciones de pago</h3>
          <PaymentInfo building={b} />
        </section>
      ))}
    </>
  )
}
