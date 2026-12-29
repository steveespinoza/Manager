import { useState } from 'react'
import { Link } from 'react-router-dom'
import Field from '../Field'
import PageHeader from '../PageHeader'
import UnitForm from '../UnitForm'
import { useBuilding } from './BuildingLayout'

const MIN_SEARCH = 2

// Separa las tildes de su letra para quitarlas: "José" se compara como "jose".
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

export default function Units() {
  const { building, reload, search, setSearch } = useBuilding()
  const [adding, setAdding] = useState(false)

  const term = normalize(search)
  const searching = term.length >= MIN_SEARCH
  const units = searching
    ? building.units.filter((unit) => [unit.number, unit.owner.full_name].some((text) => normalize(text).includes(term)))
    : building.units

  return (
    <>
      <PageHeader title="Unidades">
        {building.units_created < building.num_units && (
          <button onClick={() => setAdding(true)}>+ Agregar departamento</button>
        )}
      </PageHeader>
      <p>
        {building.units_created} de {building.num_units} departamentos registrados
      </p>

      {building.units.length === 0 ? (
        <p>Todavía no hay departamentos registrados.</p>
      ) : (
        <>
          <Field
            label={`Buscar por propietario o número de unidad (mínimo ${MIN_SEARCH} caracteres)`}
            type="search"
            required={false}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <p role="status">
            {searching &&
              (units.length === 0
                ? `Ninguna unidad coincide con «${search.trim()}».`
                : `Coincidencias: ${units.length} de ${building.units.length}`)}
          </p>
          <ul className="units">
            {units.map((unit) => (
              <li key={unit.id}>
                <strong>{unit.number}</strong>
                <span className="badge">{unit.owner.full_name}</span>
                <Link className="button secondary" to={String(unit.id)} aria-label={`Info de la unidad ${unit.number}`}>
                  Info
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {adding && (
        <UnitForm
          buildingId={building.id}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            setSearch('') // para que el nuevo departamento se vea en la lista
            reload()
          }}
        />
      )}
    </>
  )
}
