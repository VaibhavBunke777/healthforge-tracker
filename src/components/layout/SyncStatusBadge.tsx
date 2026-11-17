import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { RefreshCw, Wifi, WifiOff, Check, AlertCircle } from 'lucide-react';

export const SyncStatusBadge: React.FC = () => {
  const { syncStatus, triggerSync, setActiveTab } = useApp();
  const [isHovered, setIsHovered] = useState(false);

  const handleBadgeClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!syncStatus.isConnected) {
      setActiveTab('settings');
    } else {
      await triggerSync();
    }
  };

  return (
    <button
      onClick={handleBadgeClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title={
        syncStatus.isConnected
          ? `Mac ↔ Android Sync Active (v${syncStatus.version}) - Click to sync now`
          : 'Sync Hub offline - Click to configure sync in Settings'
      }
      className={`relative flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border transition-all select-none ${
        syncStatus.isSyncing
          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
          : syncStatus.isConnected
          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 hover:border-emerald-300'
          : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:border-slate-300'
      }`}
    >
      {syncStatus.isSyncing ? (
        <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-500" />
      ) : syncStatus.isConnected ? (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
      ) : (
        <WifiOff className="w-3.5 h-3.5 text-slate-400" />
      )}

      <span className="hidden xl:inline text-[11px] font-bold">
        {syncStatus.isSyncing
          ? 'Syncing...'
          : syncStatus.isConnected
          ? 'Mac Synced'
          : 'Offline'}
      </span>
    </button>
  );
};
