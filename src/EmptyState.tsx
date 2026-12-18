import type { ReactNode } from 'react'
import { Icon, type IconName } from './icons'

/** What to show instead of a blank screen: say what is missing, and offer the next step. */
export default function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: IconName
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={26} />
      </div>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}
