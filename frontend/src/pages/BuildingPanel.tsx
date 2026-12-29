import { Link } from 'react-router-dom'
import PaymentInfo from '../PaymentInfo'
import { useBuilding } from './BuildingLayout'

export default function BuildingPanel() {
  const { building } = useBuilding()

  return (
    <>
      <h1>Panel de Control</h1>
      <p>
        <strong>{building.name}</strong> · {building.address}
      </p>
      <ul className="cards">
        <li>
          <Link to="unidades">Unidades</Link>
          <div>
            {building.units_created} de {building.num_units} departamentos registrados
          </div>
        </li>
      </ul>
      <section>
        <h2>Instrucciones de pago</h2>
        <PaymentInfo building={building} />
      </section>
    </>
  )
}
