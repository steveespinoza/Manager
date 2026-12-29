import type { SelectHTMLAttributes } from 'react'

export default function SelectField({ label, ...select }: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label>
      {label}
      <select required {...select} />
    </label>
  )
}
