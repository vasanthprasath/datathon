import { NavLink } from 'react-router-dom'
import { BarChart2, Bell, Brain, DollarSign, Eye, LogOut, Shield, TrendingUp, Search, Compass } from 'lucide-react'

const nav = [
  { to: '/',                 icon: BarChart2,  label: 'Overview' },
  { to: '/discovery',        icon: Search,     label: 'Discovery' },
  { to: '/brand-discovery',  icon: Compass,    label: 'Brands' },
  { to: '/competitors',      icon: Eye,        label: 'Competitors' },
  { to: '/sentiment',        icon: Brain,      label: 'Sentiment' },
  { to: '/predictive',       icon: TrendingUp, label: 'Predictive' },
  { to: '/simulator',        icon: DollarSign, label: 'Simulator' },
  { to: '/alerts',           icon: Bell,       label: 'Alerts' },
]

export default function Sidebar({ user, onSignOut, alertCount }) {
  return (
    <aside className="w-56 bg-surface-800 border-r border-surface-600 flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-surface-600">
        <div className="flex items-center gap-2">
          <Shield className="text-brand-500" size={22} />
          <span className="font-bold text-white text-sm leading-tight">SENTINELIQ<br/>AI</span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-brand-500/20 text-brand-500 font-medium'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-surface-700'
              }`
            }
          >
            <Icon size={16} />
            {label}
            {label === 'Alerts' && alertCount > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {alertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-surface-600">
        <div className="text-xs text-gray-500 truncate mb-2 px-1">{user?.email}</div>
        <button onClick={onSignOut} className="flex items-center gap-2 text-gray-400 hover:text-red-400 text-sm px-3 py-2 w-full rounded-lg hover:bg-surface-700 transition-colors">
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </aside>
  )
}
