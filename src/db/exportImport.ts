import { db, ensureSettings } from './db';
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
import { broadcastSync } from './syncChannel';

export interface CommanderExportData {
  version: number;
  appName: 'COMMANDER';
  exportedAt: string;
  data: {
    settings?: UserSettings[];
    dailyPlans?: DailyPlan[];
    missions?: Mission[];
    projects?: Project[];
    tasks?: Task[];
    workSessions?: WorkSession[];
    interruptions?: Interruption[];
    ideas?: ParkedIdea[];
    decisions?: DecisionLog[];
    referenceSessions?: ReferenceSession[];
    references?: ReferenceItem[];
    contentItems?: ContentItem[];
    shipRecords?: ShipRecord[];
    learningItems?: LearningItem[];
    learningSessions?: LearningSession[];
  };
}

export async function exportAllData(): Promise<CommanderExportData> {
  const settings = await db.settings.toArray();
  const dailyPlans = await db.dailyPlans.toArray();
  const missions = await db.missions.toArray();
  const projects = await db.projects.toArray();
  const tasks = await db.tasks.toArray();
  const workSessions = await db.workSessions.toArray();
  const interruptions = await db.interruptions.toArray();
  const ideas = await db.ideas.toArray();
  const decisions = await db.decisions.toArray();
  const referenceSessions = await db.referenceSessions.toArray();
  const references = await db.references.toArray();
  const contentItems = await db.contentItems.toArray();
  const shipRecords = await db.shipRecords.toArray();
  const learningItems = await db.learningItems.toArray();
  const learningSessions = await db.learningSessions.toArray();

  return {
    version: 1,
    appName: 'COMMANDER',
    exportedAt: new Date().toISOString(),
    data: {
      settings,
      dailyPlans,
      missions,
      projects,
      tasks,
      workSessions,
      interruptions,
      ideas,
      decisions,
      referenceSessions,
      references,
      contentItems,
      shipRecords,
      learningItems,
      learningSessions,
    },
  };
}

export function downloadJsonBackup(data: CommanderExportData) {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().split('T')[0];
  const a = document.createElement('a');
  a.href = url;
  a.download = `commander-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type ImportStrategy = 'replace' | 'merge';

export interface ImportValidationResult {
  valid: boolean;
  error?: string;
  recordCounts?: Record<string, number>;
  parsedData?: CommanderExportData;
}

export function validateImportJson(rawText: string): ImportValidationResult {
  if (!rawText || !rawText.trim()) {
    return { valid: false, error: 'The provided file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'Invalid JSON format. Please check the file syntax.' };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { valid: false, error: 'Malformed backup data (not a JSON object).' };
  }

  const exportObj = parsed as Record<string, unknown>;

  // Check signature/structure
  if (exportObj.appName !== 'COMMANDER' && !exportObj.data) {
    return { valid: false, error: 'Unrecognized file format. Not a valid COMMANDER backup.' };
  }

  const data = (exportObj.data || exportObj) as Record<string, unknown[]>;
  const counts: Record<string, number> = {};

  const knownKeys = [
    'settings',
    'dailyPlans',
    'missions',
    'projects',
    'tasks',
    'workSessions',
    'interruptions',
    'ideas',
    'decisions',
    'referenceSessions',
    'references',
    'contentItems',
    'shipRecords',
    'learningItems',
    'learningSessions',
  ];

  let totalItems = 0;
  for (const key of knownKeys) {
    const list = data[key];
    if (Array.isArray(list)) {
      counts[key] = list.length;
      totalItems += list.length;
    } else {
      counts[key] = 0;
    }
  }

  if (totalItems === 0 && !counts.settings) {
    return { valid: false, error: 'The backup file contains no valid COMMANDER data tables.' };
  }

  const sanitizedData: CommanderExportData = {
    version: typeof exportObj.version === 'number' ? exportObj.version : 1,
    appName: 'COMMANDER',
    exportedAt: typeof exportObj.exportedAt === 'string' ? exportObj.exportedAt : new Date().toISOString(),
    data: data as CommanderExportData['data'],
  };

  return {
    valid: true,
    recordCounts: counts,
    parsedData: sanitizedData,
  };
}

export async function executeImport(
  exportData: CommanderExportData,
  strategy: ImportStrategy
): Promise<{ success: boolean; message: string }> {
  try {
    const { data } = exportData;

    await db.transaction(
      'rw',
      [
        db.settings,
        db.dailyPlans,
        db.missions,
        db.projects,
        db.tasks,
        db.workSessions,
        db.interruptions,
        db.ideas,
        db.decisions,
        db.referenceSessions,
        db.references,
        db.contentItems,
        db.shipRecords,
        db.learningItems,
        db.learningSessions,
      ],
      async () => {
        if (strategy === 'replace') {
          // Clear all current tables
          await Promise.all([
            db.settings.clear(),
            db.dailyPlans.clear(),
            db.missions.clear(),
            db.projects.clear(),
            db.tasks.clear(),
            db.workSessions.clear(),
            db.interruptions.clear(),
            db.ideas.clear(),
            db.decisions.clear(),
            db.referenceSessions.clear(),
            db.references.clear(),
            db.contentItems.clear(),
            db.shipRecords.clear(),
            db.learningItems.clear(),
            db.learningSessions.clear(),
          ]);
        }

        // Bulk put entries (handles both new and merged/overwritten IDs safely)
        if (data.settings && data.settings.length > 0) {
          await db.settings.bulkPut(data.settings);
        } else if (strategy === 'replace') {
          await ensureSettings();
        }

        if (data.dailyPlans && data.dailyPlans.length > 0) {
          await db.dailyPlans.bulkPut(data.dailyPlans);
        }
        if (data.missions && data.missions.length > 0) {
          await db.missions.bulkPut(data.missions);
        }
        if (data.projects && data.projects.length > 0) {
          await db.projects.bulkPut(data.projects);
        }
        if (data.tasks && data.tasks.length > 0) {
          await db.tasks.bulkPut(data.tasks);
        }
        if (data.workSessions && data.workSessions.length > 0) {
          await db.workSessions.bulkPut(data.workSessions);
        }
        if (data.interruptions && data.interruptions.length > 0) {
          await db.interruptions.bulkPut(data.interruptions);
        }
        if (data.ideas && data.ideas.length > 0) {
          await db.ideas.bulkPut(data.ideas);
        }
        if (data.decisions && data.decisions.length > 0) {
          await db.decisions.bulkPut(data.decisions);
        }
        if (data.referenceSessions && data.referenceSessions.length > 0) {
          await db.referenceSessions.bulkPut(data.referenceSessions);
        }
        if (data.references && data.references.length > 0) {
          await db.references.bulkPut(data.references);
        }
        if (data.contentItems && data.contentItems.length > 0) {
          await db.contentItems.bulkPut(data.contentItems);
        }
        if (data.shipRecords && data.shipRecords.length > 0) {
          await db.shipRecords.bulkPut(data.shipRecords);
        }
        if (data.learningItems && data.learningItems.length > 0) {
          await db.learningItems.bulkPut(data.learningItems);
        }
        if (data.learningSessions && data.learningSessions.length > 0) {
          await db.learningSessions.bulkPut(data.learningSessions);
        }
      }
    );

    // Make sure default settings exist if somehow missing
    await ensureSettings();

    broadcastSync('DB_MUTATION', 'ALL');

    return {
      success: true,
      message: `Import successful (${strategy === 'replace' ? 'Full Replace' : 'Merged with existing data'}).`,
    };
  } catch (error) {
    console.error('Import failed:', error);
    return {
      success: false,
      message: `Import failed: ${error instanceof Error ? error.message : 'Unknown database error'}`,
    };
  }
}

export async function resetDatabase(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.settings,
      db.dailyPlans,
      db.missions,
      db.projects,
      db.tasks,
      db.workSessions,
      db.interruptions,
      db.ideas,
      db.decisions,
      db.referenceSessions,
      db.references,
      db.contentItems,
      db.shipRecords,
      db.learningItems,
      db.learningSessions,
    ],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.dailyPlans.clear(),
        db.missions.clear(),
        db.projects.clear(),
        db.tasks.clear(),
        db.workSessions.clear(),
        db.interruptions.clear(),
        db.ideas.clear(),
        db.decisions.clear(),
        db.referenceSessions.clear(),
        db.references.clear(),
        db.contentItems.clear(),
        db.shipRecords.clear(),
        db.learningItems.clear(),
        db.learningSessions.clear(),
      ]);
    }
  );

  await ensureSettings();
  broadcastSync('DB_MUTATION', 'ALL');
}
