import { useState } from 'react'
import Icon from '../Icon'
import LinkCard from '../LinkCard'
import Modal from '../Modal'
import PageHeader from '../PageHeader'
import PaymentInfo from '../PaymentInfo'
import { useBuilding } from './BuildingLayout'

export default function BuildingPanel() {
  const { building } = useBuilding()
  const [showingInfo, setShowingInfo] = useState(false)

  return (
    <>
      <PageHeader title="Panel de Control" />
      <button className="secondary wide" onClick={() => setShowingInfo(true)}>
        <Icon name="info" />
        Información
      </button>
      <ul className="cards">
        <LinkCard
          to="unidades"
          icon="unit"
          title="Unidades"
          badge={`${building.units_created} de ${building.num_units} departamentos`}
        >
          Registro de departamentos, datos de sus propietarios y contraseñas.
        </LinkCard>
        <LinkCard to="servicios" icon="service" title="Servicios">
          Servicios del edificio cuyo costo se repartirá entre los departamentos.
        </LinkCard>
        <LinkCard to="consumos" icon="consumption" title="Registrar consumo">
          Monto mensual de cada servicio, dividido entre los departamentos.
        </LinkCard>
        <LinkCard to="reporte" icon="report" title="Reporte de gastos">
          Consumos registrados en cada mes, con sus fechas y montos.
        </LinkCard>
      </ul>

      {showingInfo && (
        <Modal title="Información" busy={false} onClose={() => setShowingInfo(false)}>
          <h3>Datos del edificio</h3>
          <dl>
            <dt>Nombre</dt>
            <dd>{building.name}</dd>
            <dt>Dirección</dt>
            <dd>{building.address}</dd>
          </dl>
          <h3>Instrucciones de pago</h3>
          <PaymentInfo building={building} />
          <div className="actions">
            <button className="secondary" onClick={() => setShowingInfo(false)}>
              Cerrar
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
