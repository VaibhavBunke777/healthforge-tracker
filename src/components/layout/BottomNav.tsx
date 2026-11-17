import React, { useState } from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import {
  Home,
  UtensilsCrossed,
  CalendarDays,
  BarChart3,
  MoreHorizontal,
  Scale,
  Pill,
  Database,
  Calendar,
  Settings,
  Sparkles,
  Calculator,
  X,
} from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab } = useApp();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const mainTabs = [
    { id: 'dashboard' as NavTab, label: 'Home', icon: Home },
    { id: 'diary' as NavTab, label: 'Diary', icon: UtensilsCrossed },
    { id: 'menu' as NavTab, label: 'Menu', icon: CalendarDays },
    { id: 'analytics' as NavTab, label: 'Analytics', icon: BarChart3 },
  ];

  const moreTabs = [
    { id: 'calculator' as NavTab, label: 'Deficit Calculator', icon: Calculator },
    { id: 'suggestions' as NavTab, label: 'What to Eat?', icon: Sparkles },
    { id: 'body' as NavTab, label: 'Body & Recomp', icon: Scale },
    { id: 'micros' as NavTab, label: 'Micronutrients', icon: Pill },
    { id: 'database' as NavTab, label: 'Food Database', icon: Database },
    { id: 'calendar' as NavTab, label: 'Calendar View', icon: Calendar },
    { id: 'settings' as NavTab, label: 'App Settings', icon: Settings },
  ];

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setIsMoreOpen(false);
  };

  return (
    <>
      {/* Mobile More Sheet */}
      {isMoreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div
            className="flex-1"
            onClick={() => setIsMoreOpen(false)}
          />
          <div
            className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-3xl p-5 shadow-2xl max-h-[70vh] overflow-y-auto"
            style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="font-bold text-base text-slate-900 dark:text-slate-100">
                More Sections
              </span>
              <button
                onClick={() => setIsMoreOpen(false)}
                className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pb-6">
              {moreTabs.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectTab(item.id)}
                    className={`flex items-center gap-3 p-3 rounded-2xl text-left font-medium text-sm transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Bar with safe-area padding */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center justify-around"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {mainTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleSelectTab(tab.id)}
              className={`flex flex-col items-center py-1 px-3 rounded-xl transition-all ${
                isActive
                  ? 'text-blue-600 dark:text-blue-400 font-bold scale-105'
                  : 'text-slate-500 dark:text-slate-400 font-medium'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">{tab.label}</span>
            </button>
          );
        })}

        <button
          onClick={() => setIsMoreOpen(!isMoreOpen)}
          className={`flex flex-col items-center py-1 px-3 rounded-xl transition-all ${
            isMoreOpen || moreTabs.some((t) => t.id === activeTab)
              ? 'text-blue-600 dark:text-blue-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">More</span>
        </button>
      </nav>
    </>
  );
};
