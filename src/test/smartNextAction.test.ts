import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '@/db/db';
import { getSmartNextAction } from '@/services/smartNextAction';
import type { Project } from '@/types';

describe('Smart Next-Action Selection Engine', () => {
  beforeEach(async () => {
    await db.workSessions.clear();
    await db.missions.clear();
    await db.projects.clear();
    await db.tasks.clear();
  });

  it('returns null when no tasks or missions exist', async () => {
    const action = await getSmartNextAction();
    expect(action).toBeNull();
  });

  it('prioritizes an active uncompleted work session above everything else', async () => {
    const now = new Date().toISOString();
    const todayStr = now.split('T')[0];

    // Add a mission
    await db.missions.put({
      id: 'm1',
      dateStr: todayStr,
      title: 'Mission 1',
      desiredOutcome: 'Done',
      nextPhysicalAction: 'Physical action 1',
      estimatedMinutes: 25,
      status: 'not_started',
      order: 0,
      createdAt: now,
      updatedAt: now,
    });

    // Add an active session
    await db.workSessions.put({
      id: 'sess1',
      taskTitle: 'Active Task Alpha',
      nextPhysicalAction: 'Write code for Alpha',
      startedAt: now,
      activeElapsedMs: 5000,
      isPaused: true,
      isCompleted: false,
      interruptionsCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    const recommendation = await getSmartNextAction();
    expect(recommendation).not.toBeNull();
    expect(recommendation?.type).toBe('active_session');
    expect(recommendation?.title).toBe('Active Task Alpha');
  });

  it('prioritizes today incomplete missions when no active session is running', async () => {
    const now = new Date().toISOString();
    const todayStr = now.split('T')[0];

    await db.missions.bulkPut([
      {
        id: 'm1',
        dateStr: todayStr,
        title: 'Mission 01 (Done)',
        desiredOutcome: 'Done',
        nextPhysicalAction: 'Action 1',
        estimatedMinutes: 25,
        status: 'done',
        order: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'm2',
        dateStr: todayStr,
        title: 'Mission 02 (Actionable)',
        desiredOutcome: 'Done',
        nextPhysicalAction: 'Open editor and implement feature',
        estimatedMinutes: 25,
        status: 'not_started',
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const recommendation = await getSmartNextAction();
    expect(recommendation).not.toBeNull();
    expect(recommendation?.type).toBe('today_mission');
    expect(recommendation?.title).toBe('Mission 02 (Actionable)');
  });

  it('filters out blocked, parked, and dead project tasks', async () => {
    const now = new Date().toISOString();

    const deadProject: Project = {
      id: 'proj_dead',
      name: 'Dead Project',
      description: 'Desc',
      desiredOutcome: 'Out',
      whyItMatters: 'Why',
      mustHaveOutcomes: [],
      niceToHaveOutcomes: [],
      fantasyFeatures: [],
      currentPhase: 'dead',
      nextPhysicalAction: 'Action',
      createdAt: now,
      updatedAt: now,
    };
    await db.projects.put(deadProject);

    await db.tasks.bulkPut([
      {
        id: 't_dead',
        projectId: 'proj_dead',
        title: 'Dead Task',
        nextPhysicalAction: 'Action in dead project',
        estimatedMinutes: 25,
        status: 'todo',
        priority: 1,
        order: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't_blocked',
        title: 'Blocked Task',
        nextPhysicalAction: 'Action blocked',
        estimatedMinutes: 25,
        status: 'blocked',
        priority: 1,
        order: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't_parked',
        title: 'Parked Task',
        nextPhysicalAction: 'Action parked',
        estimatedMinutes: 25,
        status: 'parked',
        priority: 1,
        order: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 't_valid',
        title: 'Valid Actionable Task',
        nextPhysicalAction: 'Valid physical step',
        estimatedMinutes: 25,
        status: 'todo',
        priority: 2,
        order: 3,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const recommendation = await getSmartNextAction();
    expect(recommendation).not.toBeNull();
    expect(recommendation?.title).toBe('Valid Actionable Task');
  });
});
