export type User = { full_name: string; email: string; role: 'admin' | 'propietario'; expires_in: number }

export type Building = {
  id: number
  name: string
  address: string
  num_units: number
  units_created: number
  bank: string
  account_number: string
  cci: string
  account_holder: string
  contact_email: string
}

export type Owner = { id: number; full_name: string; email: string; phone: string }
export type Unit = { id: number; number: string; owner: Owner }
export type Service = { id: number; name: string }
export type Consumption = {
  id: number
  service_name: string
  // La API envía los montos como texto para no perder decimales.
  amount: string
  amount_per_unit: string
  month: number
  year: number
  issue_date: string
  due_date: string
}
export type BuildingDetail = Building & { units: Unit[] }
export type OwnerBuilding = Omit<Building, 'id' | 'num_units' | 'units_created'> & {
  units: { id: number; number: string }[]
}

export const SESSION_EXPIRED = 'session-expired'

export async function api<T>(path: string, body?: unknown, method = body ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    // En el login, 401 significa correo o contraseña incorrectos, no una sesión vencida.
    if (response.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event(SESSION_EXPIRED))
    const detail = (await response.json().catch(() => null))?.detail
    // FastAPI devuelve una lista cuando falla la validación de los campos.
    throw new Error(typeof detail === 'string' ? detail : 'Revisa los datos ingresados')
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
