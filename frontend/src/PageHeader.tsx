import type { ReactNode } from 'react'

const formatDate = () =>
  new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export default function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p className="date">{formatDate()}</p>
      </div>
      {children}
    </div>
  )
}
