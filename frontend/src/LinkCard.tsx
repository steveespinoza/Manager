import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'

type Props = { to: string; icon: 'building' | 'unit' | 'service' | 'consumption' | 'report'; title: string; badge?: string; children: ReactNode }

export default function LinkCard({ to, icon, title, badge, children }: Props) {
  return (
    <li>
      <span className="tile">
        <Icon name={icon} />
      </span>
      <div>
        <Link to={to}>{title}</Link>
        <p>{children}</p>
        {badge && <span className="badge caps">{badge}</span>}
      </div>
      <Icon name="next" />
    </li>
  )
}
