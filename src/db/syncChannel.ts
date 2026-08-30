// Multi-tab broadcast channel for cross-tab synchronization

type SyncEventType = 
  | 'DB_MUTATION'
  | 'WORK_SESSION_TICK'
  | 'THEME_CHANGE'
  | 'SETTINGS_UPDATE';

interface SyncEvent {
  type: SyncEventType;
  table?: string;
  payload?: unknown;
  senderTabId: string;
}

const TAB_ID = Math.random().toString(36).substring(2, 9);
const CHANNEL_NAME = 'commander_sync_channel';

let channel: BroadcastChannel | null = null;
const listeners = new Set<(event: SyncEvent) => void>();

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (messageEvent) => {
      const data: SyncEvent = messageEvent.data;
      if (data && data.senderTabId !== TAB_ID) {
        listeners.forEach((listener) => listener(data));
      }
    };
  } catch (err) {
    console.warn('BroadcastChannel not supported or failed to initialize', err);
  }
}

export function broadcastSync(type: SyncEventType, table?: string, payload?: unknown) {
  if (channel) {
    try {
      channel.postMessage({
        type,
        table,
        payload,
        senderTabId: TAB_ID,
      });
    } catch {
      // Ignore broadcast errors
    }
  }
}

export function subscribeToSync(listener: (event: SyncEvent) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
