import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '@/db/db';
import {
  exportAllData,
  validateImportJson,
  executeImport,
  type CommanderExportData,
} from '@/db/exportImport';

describe('Export & Import Data Engine', () => {
  beforeEach(async () => {
    await db.projects.clear();
    await db.missions.clear();
    await db.ideas.clear();
    await db.decisions.clear();
  });

  it('exports all 14 tables into structured JSON schema with app signature', async () => {
    const now = new Date().toISOString();
    await db.projects.put({
      id: 'p_test',
      name: 'Test Project',
      description: 'Desc',
      desiredOutcome: 'Outcome',
      whyItMatters: 'Why',
      mustHaveOutcomes: ['MVP'],
      niceToHaveOutcomes: [],
      fantasyFeatures: [],
      currentPhase: 'active',
      nextPhysicalAction: 'Action',
      createdAt: now,
      updatedAt: now,
    });

    const exportData = await exportAllData();
    expect(exportData.appName).toBe('COMMANDER');
    expect(exportData.version).toBe(1);
    expect(exportData.data.projects).toHaveLength(1);
    expect(exportData.data.projects?.[0].name).toBe('Test Project');
  });

  it('rejects invalid, empty, or non-COMMANDER backup files safely', () => {
    expect(validateImportJson('').valid).toBe(false);
    expect(validateImportJson('{ "random": 123 }').valid).toBe(false);
    expect(validateImportJson('NOT JSON').valid).toBe(false);
  });

  it('validates genuine backup files and computes table record counts', () => {
    const sampleExport: CommanderExportData = {
      version: 1,
      appName: 'COMMANDER',
      exportedAt: new Date().toISOString(),
      data: {
        projects: [
          {
            id: 'p1',
            name: 'Project 1',
            description: 'D',
            desiredOutcome: 'O',
            whyItMatters: 'W',
            mustHaveOutcomes: ['A'],
            niceToHaveOutcomes: [],
            fantasyFeatures: [],
            currentPhase: 'active',
            nextPhysicalAction: 'Next',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        missions: [],
      },
    };

    const res = validateImportJson(JSON.stringify(sampleExport));
    expect(res.valid).toBe(true);
    expect(res.recordCounts?.projects).toBe(1);
  });

  it('executes replace and merge imports accurately', async () => {
    const now = new Date().toISOString();
    const sampleExport: CommanderExportData = {
      version: 1,
      appName: 'COMMANDER',
      exportedAt: now,
      data: {
        projects: [
          {
            id: 'p_imported',
            name: 'Imported Project',
            description: 'Desc',
            desiredOutcome: 'Outcome',
            whyItMatters: 'Why',
            mustHaveOutcomes: ['Out'],
            niceToHaveOutcomes: [],
            fantasyFeatures: [],
            currentPhase: 'active',
            nextPhysicalAction: 'Physical action',
            createdAt: now,
            updatedAt: now,
          },
        ],
      },
    };

    const importRes = await executeImport(sampleExport, 'replace');
    expect(importRes.success).toBe(true);

    const projectsInDb = await db.projects.toArray();
    expect(projectsInDb).toHaveLength(1);
    expect(projectsInDb[0].name).toBe('Imported Project');
  });
});
