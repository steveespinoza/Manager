import LinkCard from '../LinkCard'
import PageHeader from '../PageHeader'
import PaymentInfo from '../PaymentInfo'
import { useBuilding } from './BuildingLayout'

export default function BuildingPanel() {
  const { building } = useBuilding()

  return (
    <>
      <PageHeader title="Panel de Control" />
      <ul className="cards">
        <LinkCard
          to="unidades"
          icon="unit"
          title="Unidades"
          badge={`${building.units_created} de ${building.num_units} departamentos`}
        >
          Registro de departamentos, datos de sus propietarios y contraseñas.
        </LinkCard>
      </ul>
      <div className="columns">
        <section>
          <h2>Datos del edificio</h2>
          <dl>
            <dt>Nombre</dt>
            <dd>{building.name}</dd>
            <dt>Dirección</dt>
            <dd>{building.address}</dd>
          </dl>
        </section>
        <section>
          <h2>Instrucciones de pago</h2>
          <PaymentInfo building={building} />
        </section>
      </div>
    </>
  )
}
