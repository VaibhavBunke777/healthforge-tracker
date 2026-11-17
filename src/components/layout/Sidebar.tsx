import React from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import {
  Home,
  UtensilsCrossed,
  CalendarDays,
  Sparkles,
  BarChart3,
  Scale,
  Calculator,
  Pill,
  Database,
  Calendar,
  Settings,
} from 'lucide-react';

import { UserSwitcher } from './UserSwitcher';

interface NavItem {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab } = useApp();

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'diary', label: 'Food Diary', icon: UtensilsCrossed },
    { id: 'suggestions', label: 'Smart Plate Combos', icon: Sparkles, badge: 'New' },
    { id: 'calculator', label: 'Deficit Calculator', icon: Calculator, badge: 'Paces' },
    { id: 'menu', label: 'Hostel Menu', icon: CalendarDays, badge: 'Live' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'body', label: 'Body & Recomp', icon: Scale },
    { id: 'micros', label: 'Micronutrients', icon: Pill },
    { id: 'database', label: 'Food Database', icon: Database },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 min-h-[calc(100vh-57px)] border-r border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 p-4">
      {/* Active User Switcher Card */}
      <UserSwitcher variant="card" className="mb-4" />

      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Main Navigation
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-500'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-auto pt-4 border-t border-slate-200/80 dark:border-slate-800">
        <div className="p-3 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800/60 dark:to-slate-800/30 border border-blue-100/80 dark:border-slate-700/50">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Hostel Food Engine</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Every item calibrated with ladles, bowls, and oil offsets.
          </p>
        </div>
      </div>
    </aside>
  );
};
