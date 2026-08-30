import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { db } from '@/db/db';
import { subscribeToSync } from '@/db/syncChannel';
import type { UserSettings } from '@/types';

export function useSettings(): { settings: UserSettings | undefined; updateSettings: (partial: Partial<UserSettings>) => Promise<void> } {
  // Trigger update tick on multi-tab sync
  const [, setSyncTick] = useState(0);

  useEffect(() => {
    return subscribeToSync((event) => {
      if (event.type === 'DB_MUTATION' || event.type === 'SETTINGS_UPDATE') {
        setSyncTick((prev) => prev + 1);
      }
    });
  }, []);

  const settings = useLiveQuery(async () => {
    const existing = await db.settings.get('commander_settings');
    return existing || undefined;
  }, []);

  const updateSettings = async (partial: Partial<UserSettings>) => {
    const current = (await db.settings.get('commander_settings')) || ({} as UserSettings);
    const updated: UserSettings = {
      ...current,
      ...partial,
      id: 'commander_settings',
      updatedAt: new Date().toISOString(),
    };
    await db.settings.put(updated);
  };

  return { settings, updateSettings };
}

export function useDailyPlan(dateStr: string) {
  return useLiveQuery(async () => {
    const plan = await db.dailyPlans.get(dateStr);
    if (!plan) {
      return {
        id: dateStr,
        dateStr,
        minimums: {
          work: false,
          learning: false,
          body: false,
          mindfulness: false,
          personal: false,
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
    return plan;
  }, [dateStr]);
}

export function useTodayMissions(dateStr: string) {
  return useLiveQuery(async () => {
    return await db.missions
      .where('dateStr')
      .equals(dateStr)
      .sortBy('order');
  }, [dateStr]);
}

export function useProjects(includeArchived = false) {
  return useLiveQuery(async () => {
    if (includeArchived) {
      return await db.projects.toArray();
    }
    return await db.projects.filter((p) => !p.isArchived).toArray();
  }, [includeArchived]);
}

export function useActiveWorkSession() {
  return useLiveQuery(async () => {
    const sessions = await db.workSessions
      .filter((s) => !s.isCompleted)
      .reverse()
      .sortBy('startedAt');
    return sessions[0] || null;
  }, []);
}
