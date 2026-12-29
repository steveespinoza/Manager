import { type OwnerBuilding } from '../api'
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
          <dl>
            <dt>Banco</dt>
            <dd>{b.bank}</dd>
            <dt>N° de cuenta</dt>
            <dd>{b.account_number}</dd>
            <dt>CCI</dt>
            <dd>{b.cci}</dd>
            <dt>Titular</dt>
            <dd>{b.account_holder}</dd>
            <dt>Correo de contacto</dt>
            <dd>{b.contact_email}</dd>
          </dl>
        </section>
      ))}
    </>
  )
}
