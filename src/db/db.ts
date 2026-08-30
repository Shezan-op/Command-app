import Dexie, { type Table } from 'dexie';
import type {
  UserSettings,
  DailyPlan,
  Mission,
  Project,
  Task,
  WorkSession,
  Interruption,
  ParkedIdea,
  DecisionLog,
  ReferenceSession,
  ReferenceItem,
  ContentItem,
  ShipRecord,
  LearningItem,
  LearningSession,
} from '@/types';

export const DEFAULT_SETTINGS: UserSettings = {
  id: 'commander_settings',
  commanderName: 'Commander',
  workHoursStart: '09:00',
  workHoursEnd: '18:00',
  defaultSessionDuration: 25, // 25 min default focused block
  maxDailyMissions: 3, // strictly 3
  referenceLimit: 5, // strictly 5
  referenceUnlockWorkMinutes: 30, // 30 min active work unlocks 5 more
  accentColor: '#F59E0B',
  themeMode: 'dark',
  weekStartsOnMonday: true,
  dailyMinimumLabels: {
    work: 'Deep Work (1+ session)',
    learning: 'Daily Lesson Output',
    body: 'Physical Training',
    mindfulness: 'Prayer / Stillness',
    personal: 'Personal Logistics',
  },
  keyboardShortcutsEnabled: true,
  hasCompletedOnboarding: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export class CommanderDatabase extends Dexie {
  settings!: Table<UserSettings, string>;
  dailyPlans!: Table<DailyPlan, string>;
  missions!: Table<Mission, string>;
  projects!: Table<Project, string>;
  tasks!: Table<Task, string>;
  workSessions!: Table<WorkSession, string>;
  interruptions!: Table<Interruption, string>;
  ideas!: Table<ParkedIdea, string>;
  decisions!: Table<DecisionLog, string>;
  referenceSessions!: Table<ReferenceSession, string>;
  references!: Table<ReferenceItem, string>;
  contentItems!: Table<ContentItem, string>;
  shipRecords!: Table<ShipRecord, string>;
  learningItems!: Table<LearningItem, string>;
  learningSessions!: Table<LearningSession, string>;

  constructor() {
    super('CommanderExecutionDB');

    // Schema Version 1
    this.version(1).stores({
      settings: 'id',
      dailyPlans: 'id, dateStr',
      missions: 'id, dateStr, projectId, status, order, createdAt',
      projects: 'id, name, currentPhase, isArchived, killDate, createdAt',
      tasks: 'id, projectId, status, priority, order, createdAt',
      workSessions: 'id, taskId, missionId, projectId, startedAt, isCompleted',
      interruptions: 'id, sessionId, timestamp, reason',
      ideas: 'id, status, createdAt',
      decisions: 'id, projectId, isLocked, createdAt',
      referenceSessions: 'id, status, createdAt',
      references: 'id, sessionId, createdAt',
      contentItems: 'id, status, format, readyDate, scheduledDate, createdAt',
      shipRecords: 'id, projectId, shippedAt',
      learningItems: 'id, status, createdAt',
      learningSessions: 'id, learningItemId, startedAt',
    });
  }
}

export const db = new CommanderDatabase();

// Initialize default settings singleton if missing
export async function ensureSettings(): Promise<UserSettings> {
  const existing = await db.settings.get(DEFAULT_SETTINGS.id);
  if (!existing) {
    await db.settings.put(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
  return existing;
}
