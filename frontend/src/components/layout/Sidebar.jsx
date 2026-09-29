import { NavLink } from 'react-router-dom';
import {
  Home, Camera, History, BarChart3, Utensils, Weight, Ruler,
} from 'lucide-react';

const links = [
  { to: '/',        label: 'Home',         icon: Home },
  { to: '/measure', label: 'Measure',      icon: Camera },
  { to: '/weight',  label: 'Weight',       icon: Weight },
  { to: '/food',    label: 'Food',         icon: Utensils },
  { to: '/history', label: 'History',      icon: History },
  { to: '/analytics', label: 'Analytics',  icon: BarChart3 },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col">
      <div className="p-6 flex items-center gap-2 border-b border-gray-100">
        <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
          <Ruler className="w-4 h-4 text-white" />
        </div>
        <span className="font-semibold text-gray-900">MeasureAI</span>
      </div>
      <nav className="p-4 flex-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm mb-1 transition-colors ${
                isActive
                  ? 'bg-brand-50 text-brand-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}