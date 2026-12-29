export const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })
export const formatMoney = (amount: number | string) => soles.format(Number(amount))

export const formatPeriod = (month: number, year: number) => `${MONTHS[month - 1]} ${year}`

// Se reordena el texto: con `Date`, la zona horaria podría cambiar el día.
export const formatDate = (isoDate: string) => isoDate.split('-').reverse().join('/')
