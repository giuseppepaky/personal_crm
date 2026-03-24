import type { Automation } from '../../shared/types'

interface AutomationListProps {
  automations: Automation[]
}

export function AutomationList({ automations }: AutomationListProps) {
  if (!automations.length) {
    return <p className="text-sm text-gray-400 p-3">No automations configured.</p>
  }
  return (
    <ul className="divide-y divide-gray-100">
      {automations.map(a => (
        <li key={a.id} className="px-3 py-2 flex items-center justify-between text-sm">
          <div>
            <span className="font-medium">{a.trigger_type}</span>
            <span className="text-gray-400 mx-1">→</span>
            <span>{a.action_type}</span>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full ${a.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            {a.enabled ? 'on' : 'off'}
          </span>
        </li>
      ))}
    </ul>
  )
}
