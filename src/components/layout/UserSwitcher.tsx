import React from 'react';
import { useApp } from '../../context/AppContext';
import { ActiveUserId, USERS } from '../../types/goals';
import { User, Check } from 'lucide-react';

interface UserSwitcherProps {
  variant?: 'pill' | 'compact' | 'card';
  className?: string;
}

export const UserSwitcher: React.FC<UserSwitcherProps> = ({ variant = 'pill', className = '' }) => {
  const { activeUser, setActiveUser } = useApp();

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 ${className}`}>
        {USERS.map((user) => {
          const isActive = activeUser === user.id;
          return (
            <button
              key={user.id}
              type="button"
              onClick={() => setActiveUser(user.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black transition-all ${
                isActive
                  ? user.id === 'vaibhav'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                    : 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
              title={`Switch workspace to ${user.name}`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black ${
                  isActive ? 'bg-white/20 text-white' : user.id === 'vaibhav' ? 'bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {user.name.charAt(0)}
              </span>
              <span>{user.name}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className={`p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 space-y-2 ${className}`}>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Active Space
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
            2 Distinct Spaces
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {USERS.map((user) => {
            const isActive = activeUser === user.id;
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => setActiveUser(user.id)}
                className={`p-2.5 rounded-xl border-2 text-left transition-all relative flex flex-col justify-between ${
                  isActive
                    ? user.id === 'vaibhav'
                      ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/40 shadow-sm'
                      : 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black text-white ${
                      user.id === 'vaibhav' ? 'bg-blue-600' : 'bg-emerald-600'
                    }`}
                  >
                    {user.name.charAt(0)}
                  </div>
                  {isActive && (
                    <span className="w-4 h-4 rounded-full bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <div className="font-extrabold text-xs text-slate-900 dark:text-slate-100">
                  {user.name}
                </div>
                <div className="text-[10px] text-slate-400 line-clamp-1">
                  {user.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Default 'pill' variant
  return (
    <div className={`inline-flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-inner ${className}`}>
      {USERS.map((user) => {
        const isActive = activeUser === user.id;
        return (
          <button
            key={user.id}
            type="button"
            onClick={() => setActiveUser(user.id)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
              isActive
                ? user.id === 'vaibhav'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.02]'
                  : 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25 scale-[1.02]'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black shadow-sm ${
                isActive
                  ? 'bg-white/20 text-white'
                  : user.id === 'vaibhav'
                  ? 'bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400'
                  : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {user.name.charAt(0)}
            </span>
            <span>{user.name}</span>
            {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
          </button>
        );
      })}
    </div>
  );
};
