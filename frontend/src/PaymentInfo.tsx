import type { Building } from './api'

type Props = {
  building: Pick<Building, 'bank' | 'account_number' | 'cci' | 'account_holder' | 'contact_email'>
}

export default function PaymentInfo({ building }: Props) {
  return (
    <dl>
      <dt>Banco</dt>
      <dd>{building.bank}</dd>
      <dt>N° de cuenta</dt>
      <dd>{building.account_number}</dd>
      <dt>CCI</dt>
      <dd>{building.cci}</dd>
      <dt>Titular / Razón social</dt>
      <dd>{building.account_holder}</dd>
      <dt>Correo de contacto</dt>
      <dd>{building.contact_email}</dd>
    </dl>
  )
}
