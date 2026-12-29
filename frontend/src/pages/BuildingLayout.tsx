import { useState } from 'react'
import { Outlet, useOutletContext, useParams } from 'react-router-dom'
import AdminLayout, { type Account } from '../AdminLayout'
import type { BuildingDetail } from '../api'
import { useLoad } from '../useLoad'

type Context = {
  building: BuildingDetail
  reload: () => void
  search: string
  setSearch: (search: string) => void
}

export const useBuilding = () => useOutletContext<Context>()

export default function BuildingLayout({ account }: { account: Account }) {
  const { id } = useParams()
  // La clave descarta los datos del edificio anterior al pasar a otro.
  return <LoadedBuilding key={id} id={id!} account={account} />
}

function LoadedBuilding({ id, account }: { id: string; account: Account }) {
  const { data: building, error, reload } = useLoad<BuildingDetail>(`/buildings/${id}`)
  // Vive aquí para conservar la búsqueda al volver de la información de una unidad.
  const [search, setSearch] = useState('')

  return (
    <AdminLayout account={account} building={building}>
      {error ? (
        <p className="error">{error}</p>
      ) : building ? (
        <Outlet context={{ building, reload, search, setSearch } satisfies Context} />
      ) : (
        <p>Cargando…</p>
      )}
    </AdminLayout>
  )
}
