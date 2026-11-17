import { Capacitor } from '@capacitor/core';
import { db } from '../database/db';
import { ActiveUserId } from '../types/goals';

export interface SyncStatus {
  isConnected: boolean;
  isSyncing: boolean;
  lastSyncTime: number | null;
  serverUrl: string;
  error: string | null;
  version: number;
}

const STORAGE_KEY_SERVER_URL = 'healthforge_sync_server_url';
const DEFAULT_MAC_IP = '192.168.8.234';
const DEFAULT_PORT = '4101';

// Unique client ID to prevent echo loops
const CLIENT_ID = `client_${Capacitor.isNativePlatform() ? 'android' : 'mac'}_${Math.random().toString(36).substring(2, 9)}`;

export function getDefaultSyncUrl(): string {
  if (typeof window === 'undefined') return `http://localhost:${DEFAULT_PORT}`;
  
  const saved = localStorage.getItem(STORAGE_KEY_SERVER_URL);
  if (saved) return saved;

  if (Capacitor.isNativePlatform()) {
    return `http://${DEFAULT_MAC_IP}:${DEFAULT_PORT}`;
  }

  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://localhost:${DEFAULT_PORT}`;
  }

  return `http://${hostname}:${DEFAULT_PORT}`;
}

class SyncService {
  private serverUrl: string = getDefaultSyncUrl();
  private eventSource: EventSource | null = null;
  private isConnected: boolean = false;
  private isSyncing: boolean = false;
  private lastSyncTime: number | null = null;
  private error: string | null = null;
  private version: number = 0;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private statusListeners: Set<(status: SyncStatus) => void> = new Set();
  private dataUpdatedListeners: Set<() => void> = new Set();
  private isPaused: boolean = false;

  constructor() {
    this.serverUrl = getDefaultSyncUrl();
  }

  public getStatus(): SyncStatus {
    return {
      isConnected: this.isConnected,
      isSyncing: this.isSyncing,
      lastSyncTime: this.lastSyncTime,
      serverUrl: this.serverUrl,
      error: this.error,
      version: this.version,
    };
  }

  public setServerUrl(url: string) {
    let cleanUrl = url.trim().replace(/\/+$/, '');
    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      cleanUrl = `http://${cleanUrl}`;
    }
    this.serverUrl = cleanUrl;
    localStorage.setItem(STORAGE_KEY_SERVER_URL, cleanUrl);
    this.reconnect();
  }

  public onStatusChange(callback: (status: SyncStatus) => void): () => void {
    this.statusListeners.add(callback);
    callback(this.getStatus());
    return () => this.statusListeners.delete(callback);
  }

  public onDataUpdated(callback: () => void): () => void {
    this.dataUpdatedListeners.add(callback);
    return () => this.dataUpdatedListeners.delete(callback);
  }

  private notifyStatus() {
    const status = this.getStatus();
    for (const listener of this.statusListeners) {
      try {
        listener(status);
      } catch (err) {
        console.error('[SyncService] Status listener error:', err);
      }
    }
  }

  private notifyDataUpdated() {
    for (const listener of this.dataUpdatedListeners) {
      try {
        listener();
      } catch (err) {
        console.error('[SyncService] Data update listener error:', err);
      }
    }
  }

  public async start() {
    this.connectSSE();
    // Do initial sync
    await this.fullSync();
  }

  public reconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.isConnected = false;
    this.notifyStatus();
    this.connectSSE();
    this.fullSync();
  }

  private connectSSE() {
    if (typeof EventSource === 'undefined') return;

    try {
      if (this.eventSource) {
        this.eventSource.close();
      }

      const eventsUrl = `${this.serverUrl}/api/sync/events`;
      this.eventSource = new EventSource(eventsUrl);

      this.eventSource.onopen = () => {
        this.isConnected = true;
        this.error = null;
        this.notifyStatus();
      };

      this.eventSource.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.event === 'connected') {
            this.isConnected = true;
            this.version = msg.version || this.version;
            this.notifyStatus();
          } else if (msg.event === 'updated') {
            // Ignore updates that originated from this specific client instance
            if (msg.source === CLIENT_ID) return;

            console.log('[SyncService] Remote database change detected via SSE, pulling latest...');
            this.version = msg.version;
            await this.pullFromServer();
          }
        } catch {
          // Keep-alive or non-JSON comments
        }
      };

      this.eventSource.onerror = () => {
        this.isConnected = false;
        this.error = 'Unable to reach sync server';
        this.notifyStatus();

        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }

        // Retry connection after 5 seconds
        if (!this.retryTimer) {
          this.retryTimer = setTimeout(() => {
            this.retryTimer = null;
            this.connectSSE();
          }, 5000);
        }
      };
    } catch (err) {
      this.isConnected = false;
      this.error = (err as Error).message;
      this.notifyStatus();
    }
  }

  // Pull latest database state from sync hub
  public async pullFromServer(): Promise<boolean> {
    if (this.isSyncing) return false;
    this.isSyncing = true;
    this.notifyStatus();

    try {
      const res = await fetch(`${this.serverUrl}/api/sync/data`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const serverStore = await res.json();
      if (!serverStore || !serverStore.tables) {
        throw new Error('Invalid response structure from sync server');
      }

      this.version = serverStore.version || this.version;

      // Temporarily pause auto-pushing while applying remote changes
      this.isPaused = true;

      await db.transaction('rw', [
        db.mealLogs,
        db.dailyMetrics,
        db.profile,
        db.targets,
        db.settings,
        db.workouts,
        db.strengthPRs,
        db.foods,
      ], async () => {
        const { tables } = serverStore;

        if (Array.isArray(tables.mealLogs) && tables.mealLogs.length > 0) {
          await db.mealLogs.bulkPut(tables.mealLogs);
        }
        if (Array.isArray(tables.dailyMetrics) && tables.dailyMetrics.length > 0) {
          await db.dailyMetrics.bulkPut(tables.dailyMetrics);
        }
        if (Array.isArray(tables.profile) && tables.profile.length > 0) {
          await db.profile.bulkPut(tables.profile);
        }
        if (Array.isArray(tables.targets) && tables.targets.length > 0) {
          await db.targets.bulkPut(tables.targets);
        }
        if (Array.isArray(tables.settings) && tables.settings.length > 0) {
          await db.settings.bulkPut(tables.settings);
        }
        if (Array.isArray(tables.workouts) && tables.workouts.length > 0) {
          await db.workouts.bulkPut(tables.workouts);
        }
        if (Array.isArray(tables.strengthPRs) && tables.strengthPRs.length > 0) {
          await db.strengthPRs.bulkPut(tables.strengthPRs);
        }
        if (Array.isArray(tables.foods) && tables.foods.length > 0) {
          await db.foods.bulkPut(tables.foods);
        }
      });

      this.isPaused = false;
      this.lastSyncTime = Date.now();
      this.isConnected = true;
      this.error = null;
      this.notifyStatus();
      this.notifyDataUpdated();
      return true;
    } catch (err) {
      console.warn('[SyncService] Pull failed:', err);
      this.error = (err as Error).message;
      this.isConnected = false;
      this.notifyStatus();
      return false;
    } finally {
      this.isPaused = false;
      this.isSyncing = false;
      this.notifyStatus();
    }
  }

  // Push local database changes to the sync hub
  public async pushToServer(): Promise<boolean> {
    if (this.isPaused) return false;

    try {
      // Gather local data
      const [
        mealLogs,
        dailyMetrics,
        profile,
        targets,
        settings,
        workouts,
        strengthPRs,
        customFoods,
      ] = await Promise.all([
        db.mealLogs.toArray(),
        db.dailyMetrics.toArray(),
        db.profile.toArray(),
        db.targets.toArray(),
        db.settings.toArray(),
        db.workouts.toArray(),
        db.strengthPRs.toArray(),
        db.foods.filter((f) => !f.isHostelMenu).toArray(),
      ]);

      const activeUser = (localStorage.getItem('healthforge_active_user') as ActiveUserId) || 'vaibhav';

      const payload = {
        source: CLIENT_ID,
        clientTimestamp: Date.now(),
        tables: {
          mealLogs,
          dailyMetrics,
          profile,
          targets,
          settings,
          workouts,
          strengthPRs,
          foods: customFoods,
          activeUser,
        },
      };

      const res = await fetch(`${this.serverUrl}/api/sync/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Server error HTTP ${res.status}`);
      }

      const result = await res.json();
      if (result.success) {
        this.version = result.version;
        this.lastSyncTime = Date.now();
        this.isConnected = true;
        this.error = null;
        this.notifyStatus();
        return true;
      }
      return false;
    } catch (err) {
      console.warn('[SyncService] Push failed:', err);
      this.isConnected = false;
      this.error = (err as Error).message;
      this.notifyStatus();
      return false;
    }
  }

  // Debounced trigger for local mutations (called by AppContext whenever user modifies data)
  public triggerPush() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.pushToServer();
    }, 400);
  }

  // Two-way sync: push then pull
  public async fullSync(): Promise<boolean> {
    this.isSyncing = true;
    this.notifyStatus();
    try {
      await this.pushToServer();
      await this.pullFromServer();
      return true;
    } finally {
      this.isSyncing = false;
      this.notifyStatus();
    }
  }
}

export const syncService = new SyncService();
